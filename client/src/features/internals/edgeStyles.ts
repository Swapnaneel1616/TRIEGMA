import type { InternalsEdgeKind } from '@triegma/shared'

export const EDGE_KIND_OPTIONS: Array<{ kind: InternalsEdgeKind; label: string; hint: string }> = [
  { kind: 'http', label: 'HTTP', hint: 'REST / sync request' },
  { kind: 'grpc', label: 'gRPC', hint: 'Typed RPC' },
  { kind: 'async', label: 'Async', hint: 'Queue / event' },
  { kind: 'sql', label: 'SQL', hint: 'DB access' },
  { kind: 'cache', label: 'Cache', hint: 'Redis / cache' },
  { kind: 'calls', label: 'Calls', hint: 'In-process call' },
  { kind: 'depends', label: 'Depends', hint: 'Module dependency' },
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
  }
  return map[kind]
}
