import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { getActiveVersion, type ArchitectureNodeData, type Workspace } from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { Toast } from '@/components/ui/Toast'
import { BoardCallbacksProvider } from '@/features/board/BoardCallbacks'
import { boardDefaultEdgeOptions, boardEdgeTypes } from '@/features/board/BoardEdge'
import { ServiceNode } from '@/features/board/ServiceNode'
import { VersionBar } from '@/features/board/VersionBar'
import { usePaletteResize } from '@/features/board/usePaletteResize'
import { InternalsStudio } from '@/features/internals/InternalsStudio'
import { ConfigDrawer } from '@/features/node-config/ConfigDrawer'
import { isDesignableNode } from '@/features/node-config/serviceGuides'
import { Palette } from '@/features/palette/Palette'
import { ThemeToggle } from '@/features/theme/ThemeToggle'
import { useTheme } from '@/features/theme/ThemeProvider'
import { getCatalogItem, type CatalogItem } from '@/lib/catalog/icons'
import {
  addVersion,
  getWorkspace,
  renameVersion,
  saveActiveGraph,
  setActiveVersion,
} from '@/lib/storage/workspaces'
import './board-page.css'

const nodeTypes = { service: ServiceNode }

function toFlowNodes(raw: Node[]): Node[] {
  return raw.map((n) => ({ ...n, type: 'service' }))
}

function toFlowEdges(raw: Edge[]): Edge[] {
  return raw.map((e) => ({
    ...e,
    type: 'board',
    label: typeof e.label === 'string' && e.label ? e.label : 'http',
  }))
}

function graphFromWorkspace(ws: Workspace) {
  const active = getActiveVersion(ws)
  return {
    nodes: toFlowNodes((active?.graph.nodes ?? []) as Node[]),
    edges: toFlowEdges((active?.graph.edges ?? []) as Edge[]),
  }
}

function nodeIsDesignable(data: ArchitectureNodeData) {
  const catalog = getCatalogItem(data.catalogId)
  return isDesignableNode({
    catalogId: data.catalogId,
    label: data.label,
    kind: catalog?.kind,
    topic: catalog?.topic ?? data.topic,
    subtopic: catalog?.subtopic ?? data.subtopic,
    provider: catalog?.provider ?? data.provider,
  })
}

export function BoardPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const { resolved: themeResolved } = useTheme()
  const [workspace, setWorkspace] = useState<Workspace | undefined>(() => getWorkspace(id))
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drillId, setDrillId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { width: paletteWidth, startResize } = usePaletteResize()
  const canvasDot =
    themeResolved === 'dark' ? 'rgba(232,234,237,0.09)' : 'rgba(18,21,28,0.1)'

  const reloadWorkspace = useCallback(() => {
    const ws = getWorkspace(id)
    setWorkspace(ws)
    return ws
  }, [id])

  useEffect(() => {
    const ws = reloadWorkspace()
    if (!ws) {
      navigate('/workspaces', { replace: true })
      return
    }
    const g = graphFromWorkspace(ws)
    setNodes(g.nodes)
    setEdges(g.edges)
    setSelectedId(null)
    setDrillId(null)
  }, [id, navigate, reloadWorkspace, setNodes, setEdges])

  const selectedNode = nodes.find((n) => n.id === selectedId)
  const selectedData = selectedNode?.data as ArchitectureNodeData | undefined
  const selectedCatalog = selectedData ? getCatalogItem(selectedData.catalogId) : undefined
  const selectedDesignable = selectedData ? nodeIsDesignable(selectedData) : false
  const showInfraDrawer = Boolean(selectedData && !selectedDesignable && !drillId)

  const drillNode = drillId ? nodes.find((n) => n.id === drillId) : undefined
  const drillData = drillNode?.data as ArchitectureNodeData | undefined

  const updateNodeData = useCallback(
    (nodeId: string, data: ArchitectureNodeData) => {
      setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, data } : n)))
    },
    [setNodes],
  )

  const goInside = useCallback((nodeId: string) => {
    setSelectedId(nodeId)
    setDrillId(nodeId)
    setPaletteOpen(false)
  }, [])

  const boardCallbacks = useMemo(
    () => ({ updateNodeData, goInside }),
    [updateNodeData, goInside],
  )

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: 'board',
            label: 'http',
          },
          eds,
        ),
      )
    },
    [setEdges],
  )

  const addCatalogItem = (item: CatalogItem) => {
    const offset = nodes.length * 24
    const isCustom = item.provider === 'custom' || item.id.includes('custom')
    const data: ArchitectureNodeData = {
      catalogId: item.id,
      label: item.label,
      category: item.topic,
      topic: item.topic,
      subtopic: item.subtopic,
      provider: item.provider,
      mono: item.mono,
      icon: item.icon || undefined,
      badge: item.defaultBadge,
    }

    if (item.kind === 'load_balancer') {
      const isNlb = /nlb|network load/i.test(item.label) || item.id.includes('network-load')
      data.loadBalancer = {
        provider: isCustom ? 'custom' : isNlb ? 'aws_nlb' : 'aws_alb',
        layer: isNlb ? 'L4' : 'L7',
        algorithm: isCustom ? 'least_conn' : undefined,
      }
    }
    if (item.kind === 'database') {
      data.database = {
        engine: isCustom ? 'custom' : 'postgres',
        partitioning: 'none',
        replication: 'none',
      }
    }
    if (item.kind === 'rate_limiter') {
      data.rateLimiter = { strategy: 'token_bucket' }
      data.badge = 'token_bucket'
    }
    if (item.kind === 'circuit_breaker') {
      data.circuitBreaker = { failureThreshold: 5 }
    }

    const node: Node = {
      id: crypto.randomUUID(),
      type: 'service',
      position: { x: 180 + offset, y: 160 + (offset % 120) },
      data,
    }
    setNodes((prev) => [...prev, node])
    setSelectedId(node.id)
    setPaletteOpen(false)
  }

  const currentGraph = useMemo(
    () => ({
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.type ?? 'service',
        position: n.position,
        data: n.data as ArchitectureNodeData,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: typeof e.label === 'string' ? e.label : undefined,
      })),
    }),
    [nodes, edges],
  )

  const save = () => {
    saveActiveGraph(id, currentGraph)
    setWorkspace(getWorkspace(id))
    setToast('Saved')
    window.setTimeout(() => setToast(null), 1800)
  }

  const exportJson = () => {
    const payload = {
      workspace: workspace?.name,
      version: getActiveVersion(workspace!)?.name,
      ...currentGraph,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${workspace?.name ?? 'triegma'}-${getActiveVersion(workspace!)?.name ?? 'version'}.json`
    a.click()
    URL.revokeObjectURL(url)
    setToast('Exported')
    window.setTimeout(() => setToast(null), 1800)
  }

  const switchVersion = (versionId: string) => {
    saveActiveGraph(id, currentGraph)
    const ws = setActiveVersion(id, versionId)
    if (!ws) return
    setWorkspace(ws)
    const g = graphFromWorkspace(ws)
    setNodes(g.nodes)
    setEdges(g.edges)
    setSelectedId(null)
    setDrillId(null)
  }

  const exitDrill = () => {
    setDrillId(null)
    setToast('Back on the board')
    window.setTimeout(() => setToast(null), 1400)
  }

  if (!workspace) return null

  return (
    <BoardCallbacksProvider value={boardCallbacks}>
      <main
        className={`board-page${showInfraDrawer ? ' board-page--drawer' : ''}${
          paletteOpen ? ' board-page--palette-open' : ''
        }${drillId ? ' board-page--drill' : ''}`}
        style={
          {
            '--palette-width': `${paletteWidth}px`,
          } as CSSProperties
        }
      >
        <header className="board-page__top" data-app-nav>
          <div className="board-page__top-left">
            <Link to="/workspaces" className="board-page__crumb">
              ← Workspaces
            </Link>
            <h1>
              {workspace.name}
              {workspace.isDemo ? <span className="board-page__demo-pill">Demo</span> : null}
            </h1>
          </div>

          <div className="board-page__top-right">
            {!drillId ? (
              <VersionBar
                workspace={workspace}
                onSelect={switchVersion}
                onAdd={(name) => {
                  saveActiveGraph(id, currentGraph)
                  const ws = addVersion(id, name, { cloneActive: true })
                  if (!ws) return
                  setWorkspace(ws)
                  const g = graphFromWorkspace(ws)
                  setNodes(g.nodes)
                  setEdges(g.edges)
                  setToast(`Created ${name}`)
                  window.setTimeout(() => setToast(null), 1600)
                }}
                onRename={(versionId, name) => {
                  const ws = renameVersion(id, versionId, name)
                  if (ws) setWorkspace(ws)
                }}
              />
            ) : (
              <p className="board-page__drill-hint">Designing inside the selected API node</p>
            )}
            <div className="board-page__actions">
              <ThemeToggle compact />
              {!drillId ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="board-page__palette-toggle"
                    onClick={() => setPaletteOpen((v) => !v)}
                  >
                    Services
                  </Button>
                  <Button variant="ghost" size="sm" onClick={exportJson}>
                    Export
                  </Button>
                </>
              ) : null}
              <Button size="sm" onClick={save}>
                Save
              </Button>
            </div>
          </div>
        </header>

        <div className="board-page__main">
          {!drillId ? (
            <div className="board-page__palette-shell">
              <Palette onAdd={addCatalogItem} />
              <button
                type="button"
                className="board-page__resize"
                aria-label="Resize services panel"
                onPointerDown={startResize}
              />
            </div>
          ) : null}

          {paletteOpen && !drillId ? (
            <button
              type="button"
              className="board-page__palette-backdrop"
              aria-label="Close services"
              onClick={() => setPaletteOpen(false)}
            />
          ) : null}

          <div className="board-page__canvas">
            {/* Unmount board React Flow while drilled-in — avoids dual RF stores / white-screen crashes */}
            <AnimatePresence mode="wait">
              {drillId && drillData ? (
                <InternalsStudio
                  key={`drill-${drillId}`}
                  nodeLabel={drillData.label}
                  data={drillData}
                  onChange={(next) => updateNodeData(drillId, next)}
                  onExit={exitDrill}
                />
              ) : (
                <motion.div
                  key="board-flow"
                  className="board-page__flow-wrap"
                  initial={reduceMotion ? false : { opacity: 0.85, scale: 0.985 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                  {nodes.length === 0 && (
                    <div className="board-page__hint">
                      Add a service from the palette · click a name to rename · Go inside on APIs
                    </div>
                  )}
                  <ReactFlow
                    nodes={nodes}
                    edges={edges}
                    onNodesChange={onNodesChange}
                    onEdgesChange={onEdgesChange}
                    onConnect={onConnect}
                    nodeTypes={nodeTypes}
                    edgeTypes={boardEdgeTypes}
                    defaultEdgeOptions={boardDefaultEdgeOptions}
                    onNodeClick={(_, node) => setSelectedId(node.id)}
                    onNodeDoubleClick={(_, node) => {
                      const data = node.data as ArchitectureNodeData
                      if (nodeIsDesignable(data)) goInside(node.id)
                    }}
                    onPaneClick={() => setSelectedId(null)}
                    onNodesDelete={(deleted) => {
                      if (deleted.some((n) => n.id === selectedId)) setSelectedId(null)
                    }}
                    deleteKeyCode={['Backspace', 'Delete']}
                    fitView
                    proOptions={{ hideAttribution: true }}
                  >
                    <Background
                      variant={BackgroundVariant.Dots}
                      gap={24}
                      size={1}
                      color={canvasDot}
                    />
                    <Controls />
                    <MiniMap pannable zoomable />
                  </ReactFlow>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {showInfraDrawer && selectedData ? (
            <ConfigDrawer
              data={selectedData}
              catalogItem={selectedCatalog}
              onClose={() => setSelectedId(null)}
              onChange={(next) => {
                if (selectedId) updateNodeData(selectedId, next)
              }}
            />
          ) : null}
        </div>

        {toast ? <Toast message={toast} /> : null}
      </main>
    </BoardCallbacksProvider>
  )
}
