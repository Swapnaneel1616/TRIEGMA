import type { Node } from '@xyflow/react'
import type { InternalsEdgeKind } from '@triegma/shared'
import { inferCodebaseEdge, type CodeUnitKindName } from './edgeStyles'
import type { CodeNodeData } from './flowNodes'

export function nodeCodeKind(nodes: Node[], id: string | null | undefined): CodeUnitKindName | undefined {
  if (!id) return undefined
  const node = nodes.find((n) => n.id === id)
  if (!node || node.type !== 'codeUnit') return undefined
  return (node.data as CodeNodeData | undefined)?.kind
}

export function resolveConnectEdge(
  mode: 'service' | 'codebase',
  nodes: Node[],
  source: string,
  target: string,
  preferred: InternalsEdgeKind,
): { kind: InternalsEdgeKind; label: string; editable: boolean; allowedKinds: InternalsEdgeKind[] } {
  if (mode === 'service') {
    return {
      kind: preferred,
      label: preferred,
      editable: true,
      allowedKinds: ['http', 'grpc', 'async', 'sql', 'cache', 'calls', 'depends'],
    }
  }

  const inferred = inferCodebaseEdge(nodeCodeKind(nodes, source), nodeCodeKind(nodes, target), preferred)
  return {
    kind: inferred.kind,
    label: inferred.label,
    editable: true,
    allowedKinds: [
      'contains',
      'file',
      'owns',
      'calls',
      'depends',
      'cache',
      'async',
    ],
  }
}
