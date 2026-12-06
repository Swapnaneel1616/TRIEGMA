import type { InternalsEdge, InternalsEdgeKind } from '@triegma/shared'

export const MS_NODE_WIDTH = 176
export const MS_COL_GAP = 112
export const MS_ROW_GAP = 72
export const MS_STEP_X = MS_NODE_WIDTH + MS_COL_GAP
export const MS_STEP_Y = 168

const MAIN_KINDS = new Set<InternalsEdgeKind>(['http', 'grpc', 'calls', 'sql'])

type EdgeRef = { from: number; to: number; kind: InternalsEdgeKind }

/**
 * Layered left→right for sync edges; async/cache/depends drop to a lower rail
 * so paths don't cut through sibling nodes.
 */
export function layoutServicePositions(
  count: number,
  edgePairs: EdgeRef[],
): Array<{ x: number; y: number }> {
  if (count <= 0) return []

  const mainOut = new Map<number, number[]>()
  const sideOut = new Map<number, number[]>()
  const indegree = Array.from({ length: count }, () => 0)

  for (const e of edgePairs) {
    if (e.from < 0 || e.to < 0 || e.from >= count || e.to >= count) continue
    indegree[e.to] += 1
    const bag = MAIN_KINDS.has(e.kind) ? mainOut : sideOut
    const list = bag.get(e.from) ?? []
    list.push(e.to)
    bag.set(e.from, list)
  }

  const layer = Array.from({ length: count }, () => -1)
  const queue: number[] = []
  for (let i = 0; i < count; i++) {
    if (indegree[i] === 0) {
      layer[i] = 0
      queue.push(i)
    }
  }
  if (queue.length === 0) {
    layer[0] = 0
    queue.push(0)
  }

  while (queue.length) {
    const cur = queue.shift()!
    for (const next of mainOut.get(cur) ?? []) {
      const nextLayer = layer[cur] + 1
      if (layer[next] < nextLayer) {
        layer[next] = nextLayer
        queue.push(next)
      }
    }
  }

  // Unreached nodes (side-only targets, isolates) — park on main row after max layer
  let maxLayer = Math.max(0, ...layer)
  for (let i = 0; i < count; i++) {
    if (layer[i] < 0) {
      maxLayer += 1
      layer[i] = maxLayer
    }
  }

  // Primary row occupancy per layer
  const primaryInLayer = new Map<number, number[]>()
  for (let i = 0; i < count; i++) {
    const isSideOnlyTarget = edgePairs.some(
      (e) => e.to === i && !MAIN_KINDS.has(e.kind),
    ) && !edgePairs.some((e) => e.to === i && MAIN_KINDS.has(e.kind))

    if (isSideOnlyTarget) continue
    const list = primaryInLayer.get(layer[i]) ?? []
    list.push(i)
    primaryInLayer.set(layer[i], list)
  }

  const positions: Array<{ x: number; y: number }> = Array.from({ length: count }, () => ({
    x: 40,
    y: 80,
  }))

  for (const [L, nodes] of primaryInLayer) {
    nodes.forEach((id, row) => {
      positions[id] = {
        x: 48 + L * MS_STEP_X,
        y: 72 + row * MS_STEP_Y,
      }
    })
  }

  // Side targets: sit under their source, offset if several
  const sideSlot = new Map<number, number>()
  for (const e of edgePairs) {
    if (MAIN_KINDS.has(e.kind)) continue
    const slot = sideSlot.get(e.from) ?? 0
    sideSlot.set(e.from, slot + 1)
    const parent = positions[e.from]
    positions[e.to] = {
      x: parent.x + slot * (MS_NODE_WIDTH * 0.35),
      y: parent.y + MS_STEP_Y + MS_ROW_GAP,
    }
  }

  // Any node still at default that wasn't placed
  let orphanCol = maxLayer + 1
  for (let i = 0; i < count; i++) {
    const placed =
      primaryInLayer.get(layer[i])?.includes(i) ||
      edgePairs.some((e) => e.to === i && !MAIN_KINDS.has(e.kind))
    if (!placed && positions[i].x === 40 && positions[i].y === 80 && i !== 0) {
      positions[i] = { x: 48 + orphanCol * MS_STEP_X, y: 72 }
      orphanCol += 1
    }
  }

  return positions
}

/**
 * Handle ids must match flowNodes:
 * source: s-right | s-left | s-top | s-bottom
 * target: t-right | t-left | t-top | t-bottom
 */
export function pickHandles(
  source: { x: number; y: number },
  target: { x: number; y: number },
  kind: InternalsEdgeKind,
): { sourceHandle: string; targetHandle: string } {
  const dx = target.x - source.x
  const dy = target.y - source.y

  // Async / side traffic prefers vertical rails when mostly below/above
  if (!MAIN_KINDS.has(kind) && Math.abs(dy) > 40) {
    if (dy > 0) return { sourceHandle: 's-bottom', targetHandle: 't-top' }
    return { sourceHandle: 's-top', targetHandle: 't-bottom' }
  }

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (dx >= 0) return { sourceHandle: 's-right', targetHandle: 't-left' }
    return { sourceHandle: 's-left', targetHandle: 't-right' }
  }
  if (dy >= 0) return { sourceHandle: 's-bottom', targetHandle: 't-top' }
  return { sourceHandle: 's-top', targetHandle: 't-bottom' }
}

export function edgePathOffset(kind: InternalsEdgeKind): number {
  return MAIN_KINDS.has(kind) ? 18 : 36
}

export function toInternalsEdges(
  services: Array<{ id: string }>,
  edgePairs: EdgeRef[],
  newId: () => string,
): InternalsEdge[] {
  return edgePairs.map((p) => ({
    id: newId(),
    source: services[p.from].id,
    target: services[p.to].id,
    kind: p.kind,
    label: p.kind,
  }))
}
