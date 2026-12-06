import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  MarkerType,
  type Connection,
  type Edge,
  type Node,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import type {
  ArchitectureNodeData,
  InternalsEdge,
  InternalsEdgeKind,
  NodeInternals,
} from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { MicroserviceDesigner } from '@/features/node-config/MicroserviceDesigner'
import { createService, createTreeItem } from '@/features/node-config/microserviceHelpers'
import { useTheme } from '@/features/theme/ThemeProvider'
import { AnimatedInternalsEdge } from './AnimatedInternalsEdge'
import { buildCodebaseGraph, serviceStats } from './codebaseLayout'
import { EDGE_KIND_OPTIONS } from './edgeStyles'
import { InternalsFlowProvider } from './InternalsFlowContext'
import { internalsNodeTypes, type MsNodeData } from './flowNodes'
import { MS_STEP_X, MS_STEP_Y, pickHandles } from './serviceLayout'
import './internals-flow.css'

const edgeTypes = { internals: AnimatedInternalsEdge }

const EMPTY_INTERNALS: NodeInternals = {
  designed: true,
  services: [],
  edges: [],
  positions: {},
}

type Props = {
  data: ArchitectureNodeData
  onChange: (next: ArchitectureNodeData) => void
}

function readInternals(data: ArchitectureNodeData): NodeInternals {
  return data.internals ?? EMPTY_INTERNALS
}

function buildServiceNodes(internals: NodeInternals): Node[] {
  return internals.services.map((s, i) => {
    const pos = internals.positions?.[s.id] ?? {
      x: 80 + (i % 3) * 240,
      y: 80 + Math.floor(i / 3) * 180,
    }
    const stats = serviceStats(s)
    return {
      id: s.id,
      type: 'msService',
      position: pos,
      data: {
        name: s.name,
        serviceId: s.id,
        ...stats,
      } satisfies MsNodeData,
    }
  })
}

function buildServiceEdges(internals: NodeInternals): Edge[] {
  const pos = internals.positions ?? {}
  return (internals.edges ?? []).map((e) => {
    const sourcePos = pos[e.source] ?? { x: 0, y: 0 }
    const targetPos = pos[e.target] ?? { x: 280, y: 0 }
    const handles = pickHandles(sourcePos, targetPos, e.kind)
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      type: 'internals',
      label: e.label ?? e.kind,
      data: { kind: e.kind },
      sourceHandle: handles.sourceHandle,
      targetHandle: handles.targetHandle,
      markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
    }
  })
}

function InternalsFlowCanvas({ data, onChange }: Props) {
  const { resolved } = useTheme()
  const internals = readInternals(data)
  const [edgeKind, setEdgeKind] = useState<InternalsEdgeKind>('http')
  const [codeServiceId, setCodeServiceId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [showEditor, setShowEditor] = useState(false)
  const draggingRef = useRef(false)

  const setInternals = useCallback(
    (next: NodeInternals) => {
      onChange({ ...data, internals: { ...next, designed: true } })
    },
    [data, onChange],
  )

  const openCodebase = useCallback((serviceId: string) => {
    setCodeServiceId(serviceId)
    setShowEditor(false)
  }, [])

  const flowCtx = useMemo(() => ({ openCodebase }), [openCodebase])

  const servicesKey = internals.services.map((s) => `${s.id}:${s.name}`).join('|')
  const edgesKey = (internals.edges ?? []).map((e) => e.id).join('|')
  const fingerprint = `${servicesKey}::${edgesKey}`

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(buildServiceNodes(internals))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(buildServiceEdges(internals))

  const codeService = internals.services.find((s) => s.id === codeServiceId) ?? null

  // Sync microservice graph from persisted internals (not while dragging / in codebase view)
  useEffect(() => {
    if (codeServiceId || draggingRef.current) return
    setNodes(buildServiceNodes(internals))
    setEdges(buildServiceEdges(internals))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint gates meaningful updates
  }, [fingerprint, codeServiceId, setNodes, setEdges])

  // Enter codebase view for one service
  useEffect(() => {
    if (!codeServiceId || !codeService) return
    const g = buildCodebaseGraph(codeService)
    setNodes(g.nodes)
    setEdges(
      g.edges.map((e) => ({
        ...e,
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
      })),
    )
  }, [codeServiceId, codeService, setNodes, setEdges])

  // Leave codebase when service deleted
  useEffect(() => {
    if (codeServiceId && !codeService) setCodeServiceId(null)
  }, [codeServiceId, codeService])

  const onNodeDragStart = useCallback(() => {
    draggingRef.current = true
  }, [])

  const onNodeDragStop = useCallback(
    (_event: unknown, node: Node) => {
      draggingRef.current = false
      if (codeServiceId) return
      if (!internals.services.some((s) => s.id === node.id)) return
      setInternals({
        ...internals,
        positions: {
          ...(internals.positions ?? {}),
          [node.id]: { x: node.position.x, y: node.position.y },
        },
      })
    },
    [codeServiceId, internals, setInternals],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return
      if (codeServiceId) {
        setEdges((eds) =>
          addEdge(
            {
              ...connection,
              type: 'internals',
              label: edgeKind,
              data: { kind: edgeKind },
              markerEnd: { type: MarkerType.ArrowClosed },
            },
            eds,
          ),
        )
        return
      }
      const edge: InternalsEdge = {
        id: crypto.randomUUID(),
        source: connection.source,
        target: connection.target,
        kind: edgeKind,
        label: edgeKind,
      }
      // Clear stale positions for the pair so handles recompute from layout coords
      setInternals({
        ...internals,
        edges: [...(internals.edges ?? []), edge],
      })
    },
    [codeServiceId, edgeKind, internals, setInternals, setEdges],
  )

  const addMicroservice = (nameHint?: string) => {
    const name = (nameHint ?? draftName).trim() || `Service-${internals.services.length + 1}`
    const service = createService(name)
    // Seed a small IntelliJ-like tree so codebase view isn't empty
    service.classes = ['Application', `${name.replace(/-Service$/i, '')}Controller`]
    service.tree = [
      {
        ...createTreeItem('folder', 'controller'),
        children: [createTreeItem('file', `${name.replace(/-Service$/i, '')}Controller.java`)],
      },
      {
        ...createTreeItem('folder', 'service'),
        children: [createTreeItem('file', `${name.replace(/-Service$/i, '')}Service.java`)],
      },
      {
        ...createTreeItem('folder', 'repository'),
        children: [createTreeItem('file', `${name.replace(/-Service$/i, '')}Repository.java`)],
      },
    ]
    const positions = {
      ...(internals.positions ?? {}),
      [service.id]: {
        x: 48 + (internals.services.length % 4) * MS_STEP_X,
        y: 72 + Math.floor(internals.services.length / 4) * MS_STEP_Y,
      },
    }
    setInternals({
      designed: true,
      services: [...internals.services, service],
      edges: internals.edges ?? [],
      positions,
    })
    setDraftName('')
  }

  const seedEcommerce = () => {
    const names = ['Cart-Service', 'Order-Service', 'Payment-Service']
    let next = { ...readInternals(data) }
    if (next.services.length) return
    const created = names.map((name, i) => {
      const s = createService(name)
      const short = name.replace(/-Service$/i, '')
      s.classes = [`${short}Controller`, `${short}Service`]
      s.tree = [
        {
          ...createTreeItem('folder', 'controller'),
          children: [createTreeItem('file', `${short}Controller.java`)],
        },
        {
          ...createTreeItem('folder', 'service'),
          children: [createTreeItem('file', `${short}Service.java`)],
        },
        {
          ...createTreeItem('folder', 'repository'),
          children: [createTreeItem('file', `${short}Repository.java`)],
        },
      ]
      return { s, i }
    })
    const positions: Record<string, { x: number; y: number }> = {}
    const services = created.map(({ s, i }) => {
      positions[s.id] = { x: 48 + i * MS_STEP_X, y: 72 }
      return s
    })
    const edges: InternalsEdge[] = [
      {
        id: crypto.randomUUID(),
        source: services[0].id,
        target: services[1].id,
        kind: 'http',
        label: 'http',
      },
      {
        id: crypto.randomUUID(),
        source: services[1].id,
        target: services[2].id,
        kind: 'http',
        label: 'http',
      },
    ]
    setInternals({ designed: true, services, edges, positions })
  }

  const canvasDot =
    resolved === 'dark' ? 'rgba(232,234,237,0.09)' : 'rgba(18,21,28,0.1)'

  return (
    <InternalsFlowProvider value={flowCtx}>
      <div className={`internals-flow${codeServiceId ? ' internals-flow--code' : ''}`}>
        <div className="internals-flow__toolbar">
          {codeServiceId && codeService ? (
            <>
              <button
                type="button"
                className="internals-flow__back"
                onClick={() => setCodeServiceId(null)}
              >
                ← Microservices
              </button>
              <strong className="internals-flow__focus">{codeService.name} codebase</strong>
              <Button size="sm" variant="ghost" onClick={() => setShowEditor((v) => !v)}>
                {showEditor ? 'Hide editor' : 'Edit structure'}
              </Button>
            </>
          ) : (
            <>
              <form
                className="internals-flow__add"
                onSubmit={(e) => {
                  e.preventDefault()
                  addMicroservice()
                }}
              >
                <input
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Cart-Service"
                  aria-label="New microservice name"
                />
                <Button size="sm" type="submit">
                  Add microservice
                </Button>
              </form>
              {internals.services.length === 0 ? (
                <Button size="sm" variant="ghost" type="button" onClick={seedEcommerce}>
                  Optional: Cart · Order · Payment
                </Button>
              ) : null}
              <label className="internals-flow__kind">
                Edge style
                <select
                  value={edgeKind}
                  onChange={(e) => setEdgeKind(e.target.value as InternalsEdgeKind)}
                >
                  {EDGE_KIND_OPTIONS.map((o) => (
                    <option key={o.kind} value={o.kind}>
                      {o.label} — {o.hint}
                    </option>
                  ))}
                </select>
              </label>
              <Button size="sm" variant="ghost" onClick={() => setShowEditor((v) => !v)}>
                {showEditor ? 'Hide list editor' : 'List editor'}
              </Button>
            </>
          )}
        </div>

        <div className="internals-flow__workspace">
          {showEditor ? (
            <aside className="internals-flow__editor">
              <MicroserviceDesigner data={data} onChange={onChange} />
            </aside>
          ) : null}

          <div className="internals-flow__canvas">
            {internals.services.length === 0 && !codeServiceId ? (
              <div className="internals-flow__empty">
                <strong>Codebase playground</strong>
                <p>
                  Add microservices, connect them with animated edges, then open a service for its
                  folder · file · class flow.
                </p>
              </div>
            ) : null}
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeDragStart={onNodeDragStart}
              onNodeDragStop={onNodeDragStop}
              nodeTypes={internalsNodeTypes}
              edgeTypes={edgeTypes}
              fitView
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{
                type: 'internals',
                markerEnd: { type: MarkerType.ArrowClosed },
              }}
            >
              <Background variant={BackgroundVariant.Dots} gap={22} size={1} color={canvasDot} />
              <Controls />
              <MiniMap pannable zoomable />
            </ReactFlow>
          </div>
        </div>

        <div className="internals-flow__legend">
          {EDGE_KIND_OPTIONS.map((o) => (
            <span
              key={o.kind}
              className={`internals-flow__legend-item internals-flow__legend-item--${o.kind}`}
            >
              {o.label}
            </span>
          ))}
        </div>
      </div>
    </InternalsFlowProvider>
  )
}

/** Isolated provider so inner flow never fights the board React Flow store */
export function InternalsFlow(props: Props) {
  return (
    <ReactFlowProvider>
      <InternalsFlowCanvas {...props} />
    </ReactFlowProvider>
  )
}
