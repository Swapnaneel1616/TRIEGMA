import type { InternalsEdgeKind } from '@triegma/shared'

export type EdgeKindOption = { kind: InternalsEdgeKind; label: string; hint: string }

/** Service ↔ service communication */
export const SERVICE_EDGE_OPTIONS: EdgeKindOption[] = [
  { kind: 'http', label: 'HTTP', hint: 'REST / sync request' },
  { kind: 'grpc', label: 'gRPC', hint: 'Typed RPC' },
  { kind: 'async', label: 'Async', hint: 'Queue / event' },
  { kind: 'sql', label: 'SQL', hint: 'DB access' },
  { kind: 'cache', label: 'Cache', hint: 'Redis / cache' },
  { kind: 'calls', label: 'Calls', hint: 'In-process call' },
  { kind: 'depends', label: 'Depends', hint: 'Module dependency' },
]

/** Codebase structure + light wiring */
export const CODEBASE_EDGE_OPTIONS: EdgeKindOption[] = [
  { kind: 'contains', label: 'Contains', hint: 'Folder / package' },
  { kind: 'file', label: 'File', hint: 'Source under folder' },
  { kind: 'owns', label: 'Owns', hint: 'Class ownership' },
  { kind: 'calls', label: 'Calls', hint: 'In-process call' },
  { kind: 'depends', label: 'Depends', hint: 'Module dependency' },
  { kind: 'cache', label: 'Cache', hint: 'Cache attachment' },
  { kind: 'async', label: 'Async', hint: 'Event / queue wire' },
]

/** Full list (menus that need everything) */
export const EDGE_KIND_OPTIONS: EdgeKindOption[] = [
  ...SERVICE_EDGE_OPTIONS,
  { kind: 'contains', label: 'Contains', hint: 'Folder / package' },
  { kind: 'owns', label: 'Owns', hint: 'Class ownership' },
  { kind: 'file', label: 'File', hint: 'Source under folder' },
]

export type EdgeVisual = {
  stroke: string
  strokeWidth: number
  dash?: string
  animated: boolean
  label: string
}

/** Theme-agnostic-ish accents; CSS can still override via currentColor on labels */
export function edgeVisual(kind: InternalsEdgeKind, dark: boolean): EdgeVisual {
  const map: Record<InternalsEdgeKind, EdgeVisual> = {
    http: {
      stroke: dark ? '#7eb6ff' : '#3b6ea5',
      strokeWidth: 2,
      animated: true,
      label: 'http',
    },
    grpc: {
      stroke: dark ? '#8fd4c2' : '#2a7a68',
      strokeWidth: 2,
      animated: true,
      label: 'grpc',
    },
    async: {
      stroke: dark ? '#e0b46a' : '#b07a28',
      strokeWidth: 2,
      dash: '8 6',
      animated: true,
      label: 'async',
    },
    sql: {
      stroke: dark ? '#9dba9a' : '#3d7a4a',
      strokeWidth: 2.25,
      animated: true,
      label: 'sql',
    },
    cache: {
      stroke: dark ? '#d4a574' : '#c2783a',
      strokeWidth: 2,
      dash: '2 4',
      animated: true,
      label: 'cache',
    },
    calls: {
      stroke: dark ? '#a8adb6' : '#5c6570',
      strokeWidth: 1.75,
      animated: true,
      label: 'calls',
    },
    depends: {
      stroke: dark ? '#9aa3b5' : '#6b7380',
      strokeWidth: 1.5,
      dash: '4 4',
      animated: false,
      label: 'depends',
    },
    contains: {
      stroke: dark ? '#8b9cff' : '#4c5fd7',
      strokeWidth: 1.75,
      dash: '5 5',
      animated: false,
      label: 'contains',
    },
    owns: {
      stroke: dark ? '#c4a8e8' : '#7c5cbf',
      strokeWidth: 1.75,
      dash: '3 5',
      animated: false,
      label: 'owns',
    },
    file: {
      stroke: dark ? '#9ec5e8' : '#3d6f99',
      strokeWidth: 1.75,
      animated: true,
      label: 'file',
    },
  }
  return map[kind]
}

export type CodeUnitKindName = 'root' | 'folder' | 'file' | 'attachment' | 'class'

/**
 * Segregated defaults for codebase wires — never force HTTP from Config/folder to a child.
 */
export function inferCodebaseEdge(
  sourceKind: CodeUnitKindName | undefined,
  targetKind: CodeUnitKindName | undefined,
  preferred: InternalsEdgeKind,
): { kind: InternalsEdgeKind; label: string } {
  const s = sourceKind ?? 'root'
  const t = targetKind ?? 'file'

  if (s === 'root' && t === 'class') return { kind: 'owns', label: 'owns' }
  if (t === 'class' && (s === 'folder' || s === 'file')) return { kind: 'owns', label: 'owns' }

  if ((s === 'root' || s === 'folder') && t === 'folder') {
    return { kind: 'contains', label: 'contains' }
  }
  if ((s === 'root' || s === 'folder') && t === 'file') {
    return { kind: 'file', label: 'file' }
  }

  if (s === 'attachment' || t === 'attachment') {
    if (preferred === 'cache' || preferred === 'async') {
      return { kind: preferred, label: preferred }
    }
    return { kind: 'calls', label: 'wires' }
  }

  if (s === 'class' && (t === 'file' || t === 'folder' || t === 'class')) {
    return { kind: 'calls', label: 'calls' }
  }

  if (s === 'file' && t === 'file') return { kind: 'depends', label: 'depends' }

  // Ambiguous peer link — honor toolbar, but swap bare HTTP default to calls
  if (preferred === 'http') return { kind: 'calls', label: 'calls' }
  return { kind: preferred, label: preferred }
}

export function optionsForEdgeContext(
  context: 'service' | 'codebase',
  allowed?: InternalsEdgeKind[],
): EdgeKindOption[] {
  const base = context === 'codebase' ? CODEBASE_EDGE_OPTIONS : SERVICE_EDGE_OPTIONS
  if (!allowed?.length) return base
  const allow = new Set(allowed)
  return base.filter((o) => allow.has(o.kind))
}
