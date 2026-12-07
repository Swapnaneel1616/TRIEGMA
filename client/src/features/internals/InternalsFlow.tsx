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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { MicroserviceDesigner } from '@/features/node-config/MicroserviceDesigner'
import { createService } from '@/features/node-config/microserviceHelpers'
import { useTheme } from '@/features/theme/ThemeProvider'
import { AnimatedInternalsEdge } from './AnimatedInternalsEdge'
import { CodePalette } from './CodePalette'
import { buildCodebaseGraph, serviceStats } from './codebaseLayout'
import { CODEBASE_EDGE_OPTIONS, SERVICE_EDGE_OPTIONS } from './edgeStyles'
import { InternalsFlowProvider } from './InternalsFlowContext'
import { resolveConnectEdge } from './inferEdge'
import { internalsNodeTypes, type MsNodeData } from './flowNodes'
import { MS_STEP_X, MS_STEP_Y, pickHandles } from './serviceLayout'
import { placeUnitOnService, type StagedCodeUnit } from './treeOps'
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
      data: {
        kind: e.kind,
        editable: true,
        context: 'service',
        allowedKinds: ['http', 'grpc', 'async', 'sql', 'cache', 'calls', 'depends'],
      },
      sourceHandle: handles.sourceHandle,
      targetHandle: handles.targetHandle,
      markerEnd: { type: MarkerType.ArrowClosed, width: 18, height: 18 },
    }
  })
}

function InternalsFlowCanvas({ data, onChange }: Props) {
  const { resolved } = useTheme()
  const internals = readInternals(data)
  const [serviceEdgeKind, setServiceEdgeKind] = useState<InternalsEdgeKind>('http')
  const [codeEdgeKind, setCodeEdgeKind] = useState<InternalsEdgeKind>('calls')
  const [codeServiceId, setCodeServiceId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [showEditor, setShowEditor] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)
  const draggingRef = useRef(false)
  const nodesRef = useRef<Node[]>([])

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

  const requestDeleteService = useCallback((serviceId: string, name: string) => {
    setPendingDelete({ id: serviceId, name })
  }, [])

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(buildServiceNodes(internals))
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(buildServiceEdges(internals))
  nodesRef.current = nodes

  const changeEdgeKind = useCallback(
    (edgeId: string, kind: InternalsEdgeKind) => {
      if (codeServiceId) {
        setEdges((eds) =>
          eds.map((e) =>
            e.id === edgeId
              ? {
                  ...e,
                  label: kind,
                  data: { ...(e.data as object), kind, label: kind },
                }
              : e,
          ),
        )
        return
      }
      const nextEdges = (internals.edges ?? []).map((e) =>
        e.id === edgeId ? { ...e, kind, label: kind } : e,
      )
      setInternals({ ...internals, edges: nextEdges })
    },
    [codeServiceId, internals, setInternals, setEdges],
  )

  const placeCodeUnit = useCallback(
    (unit: StagedCodeUnit, target: 'root' | { folderId: string }) => {
      if (!codeServiceId) return
      setInternals({
        ...internals,
        services: internals.services.map((s) =>
          s.id === codeServiceId ? placeUnitOnService(s, unit, target) : s,
        ),
      })
    },
    [codeServiceId, internals, setInternals],
  )

  const confirmDeleteService = useCallback(() => {
    if (!pendingDelete) return
    const id = pendingDelete.id
    setInternals({
      ...internals,
      services: internals.services.filter((s) => s.id !== id),
      edges: (internals.edges ?? []).filter((e) => e.source !== id && e.target !== id),
      positions: Object.fromEntries(
        Object.entries(internals.positions ?? {}).filter(([key]) => key !== id),
      ),
    })
    if (codeServiceId === id) setCodeServiceId(null)
    setPendingDelete(null)
  }, [pendingDelete, internals, setInternals, codeServiceId])

  const flowCtx = useMemo(
    () => ({ openCodebase, requestDeleteService, changeEdgeKind, placeCodeUnit }),
    [openCodebase, requestDeleteService, changeEdgeKind, placeCodeUnit],
  )

  const servicesKey = internals.services
    .map(
      (s) =>
        `${s.id}:${s.name}:${s.classes.join(',')}:${s.tree.map((t) => t.id + t.name).join(',')}`,
    )
    .join('|')
  const edgesKey = (internals.edges ?? []).map((e) => `${e.id}:${e.kind}`).join('|')
  const fingerprint = `${servicesKey}::${edgesKey}`

  const codeService = internals.services.find((s) => s.id === codeServiceId) ?? null

  useEffect(() => {
    if (codeServiceId || draggingRef.current) return
    setNodes(buildServiceNodes(internals))
    setEdges(buildServiceEdges(internals))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint gates meaningful updates
  }, [fingerprint, codeServiceId, setNodes, setEdges])

  useEffect(() => {
    if (!codeServiceId || !codeService) return
    const g = buildCodebaseGraph(codeService)
    setNodes(g.nodes)
    setEdges(
      g.edges.map((e) => ({
        ...e,
        markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
        data: {
          ...(e.data as object),
          editable: true,
          context: 'codebase' as const,
          allowedKinds: [
            'contains',
            'file',
            'owns',
            'calls',
            'depends',
            'cache',
            'async',
          ] satisfies InternalsEdgeKind[],
        },
      })),
    )
  }, [codeServiceId, codeService, setNodes, setEdges])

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
      const mode = codeServiceId ? 'codebase' : 'service'
      const preferred = mode === 'codebase' ? codeEdgeKind : serviceEdgeKind
      const resolved = resolveConnectEdge(
        mode,
        nodesRef.current,
        connection.source,
        connection.target,
        preferred,
      )

      if (codeServiceId) {
        setEdges((eds) =>
          addEdge(
            {
              ...connection,
              type: 'internals',
              label: resolved.label,
              data: {
                kind: resolved.kind,
                editable: resolved.editable,
                context: 'codebase',
                allowedKinds: resolved.allowedKinds,
              },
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
        kind: resolved.kind,
        label: resolved.label,
      }
      setInternals({
        ...internals,
        edges: [...(internals.edges ?? []), edge],
      })
    },
    [codeServiceId, codeEdgeKind, serviceEdgeKind, internals, setInternals, setEdges],
  )

  const addMicroservice = (nameHint?: string) => {
    const name = (nameHint ?? draftName).trim() || `Service-${internals.services.length + 1}`
    const service = createService(name)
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

  const seedStarter = () => {
    if (internals.services.length) return
    const names = ['Service-A', 'Service-B', 'Service-C']
    const services = names.map((name) => createService(name))
    const positions: Record<string, { x: number; y: number }> = {}
    services.forEach((s, i) => {
      positions[s.id] = { x: 48 + i * MS_STEP_X, y: 72 }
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
        kind: 'async',
        label: 'async',
      },
    ]
    setInternals({ designed: true, services, edges, positions })
  }

  const canvasDot = resolved === 'dark' ? 'rgba(232,234,237,0.09)' : 'rgba(18,21,28,0.1)'
  const inCodebase = Boolean(codeServiceId && codeService)

  return (
    <InternalsFlowProvider value={flowCtx}>
      <div
        className={`internals-flow${inCodebase ? ' internals-flow--code' : ''}${
          showEditor ? ' internals-flow--editor' : ''
        }`}
      >
        <aside className="internals-flow__nav" aria-label="Inside playground tools">
          {inCodebase && codeService ? (
            <>
              <div className="internals-flow__nav-head">
                <button
                  type="button"
                  className="internals-flow__back"
                  onClick={() => {
                    setCodeServiceId(null)
                    setShowEditor(false)
                  }}
                >
                  ← Microservices
                </button>
                <p className="internals-flow__nav-title">{codeService.name}</p>
                <p className="internals-flow__nav-copy">
                  Stage Folder / File / Class on the left, then drag onto root or a folder.
                </p>
              </div>

              <div className="internals-flow__nav-section">
                <CodePalette
                  service={codeService}
                  onPlaceRoot={(unit) => placeCodeUnit(unit, 'root')}
                />
              </div>

              <div className="internals-flow__nav-section">
                <p className="internals-flow__nav-label">Tools</p>
                <Button size="sm" variant="ghost" onClick={() => setShowEditor((v) => !v)}>
                  {showEditor ? 'Hide structure editor' : 'Edit structure'}
                </Button>
              </div>

              <div className="internals-flow__nav-section">
                <p className="internals-flow__nav-label">Edge style</p>
                <label className="internals-flow__kind internals-flow__kind--stack">
                  <span className="internals-flow__sr">Fallback edge style</span>
                  <select
                    value={codeEdgeKind}
                    onChange={(e) => setCodeEdgeKind(e.target.value as InternalsEdgeKind)}
                  >
                    {CODEBASE_EDGE_OPTIONS.map((o) => (
                      <option key={o.kind} value={o.kind}>
                        {o.label} — {o.hint}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="internals-flow__legend internals-flow__legend--nav">
                  {CODEBASE_EDGE_OPTIONS.map((o) => (
                    <span
                      key={o.kind}
                      className={`internals-flow__legend-item internals-flow__legend-item--${o.kind}`}
                    >
                      {o.label}
                    </span>
                  ))}
                </div>
                <p className="internals-flow__nav-hint">
                  New wires infer contains / file / owns from the endpoints. This is only the
                  fallback for ambiguous links — click a label to change it.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="internals-flow__nav-head">
                <p className="internals-flow__nav-title">Microservices</p>
                <p className="internals-flow__nav-copy">
                  Add services here, pick how they talk, then connect them on the canvas.
                </p>
              </div>

              <div className="internals-flow__nav-section">
                <p className="internals-flow__nav-label">Add microservice</p>
                <form
                  className="internals-flow__add internals-flow__add--stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    addMicroservice()
                  }}
                >
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder="Name this service…"
                    aria-label="New microservice name"
                  />
                  <Button size="sm" type="submit">
                    Add microservice
                  </Button>
                </form>
                {internals.services.length === 0 ? (
                  <Button size="sm" variant="ghost" type="button" onClick={seedStarter}>
                    Optional: 3 empty services
                  </Button>
                ) : null}
              </div>

              <div className="internals-flow__nav-section">
                <p className="internals-flow__nav-label">Edge style</p>
                <label className="internals-flow__kind internals-flow__kind--stack">
                  <span className="internals-flow__sr">Edge style for new wires</span>
                  <select
                    value={serviceEdgeKind}
                    onChange={(e) => setServiceEdgeKind(e.target.value as InternalsEdgeKind)}
                  >
                    {SERVICE_EDGE_OPTIONS.map((o) => (
                      <option key={o.kind} value={o.kind}>
                        {o.label} — {o.hint}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="internals-flow__legend internals-flow__legend--nav">
                  {SERVICE_EDGE_OPTIONS.map((o) => (
                    <span
                      key={o.kind}
                      className={`internals-flow__legend-item internals-flow__legend-item--${o.kind}`}
                    >
                      {o.label}
                    </span>
                  ))}
                </div>
                <p className="internals-flow__nav-hint">
                  Applies to the next service wire. Click an edge label to change it later.
                </p>
              </div>

              <div className="internals-flow__nav-section">
                <p className="internals-flow__nav-label">List editor</p>
                <Button size="sm" variant="ghost" onClick={() => setShowEditor((v) => !v)}>
                  {showEditor ? 'Hide list editor' : 'Open list editor'}
                </Button>
              </div>
            </>
          )}

          {showEditor ? (
            <div className="internals-flow__nav-editor">
              <MicroserviceDesigner data={data} onChange={onChange} />
            </div>
          ) : null}
        </aside>

        <div className="internals-flow__stage">
          <div className="internals-flow__canvas">
            {internals.services.length === 0 && !inCodebase ? (
              <div className="internals-flow__empty">
                <strong>Empty playground</strong>
                <p>Use the left navbar to add a microservice, then connect services on the canvas.</p>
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
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete service?"
        description={
          pendingDelete ? (
            <>
              You are about to delete <strong>{pendingDelete.name}</strong> and its connections.
              This cannot be undone from here.
            </>
          ) : null
        }
        confirmLabel="Delete"
        cancelLabel="Keep it"
        danger
        onConfirm={confirmDeleteService}
        onCancel={() => setPendingDelete(null)}
      />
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
