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
import { getActiveVersion, type ArchitectureNodeData, type Workspace } from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { Toast } from '@/components/ui/Toast'
import { ServiceNode } from '@/features/board/ServiceNode'
import { VersionBar } from '@/features/board/VersionBar'
import { usePaletteResize } from '@/features/board/usePaletteResize'
import { Palette } from '@/features/palette/Palette'
import { ConfigDrawer } from '@/features/node-config/ConfigDrawer'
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

function graphFromWorkspace(ws: Workspace) {
  const active = getActiveVersion(ws)
  return {
    nodes: toFlowNodes((active?.graph.nodes ?? []) as Node[]),
    edges: (active?.graph.edges ?? []) as Edge[],
  }
}

export function BoardPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [workspace, setWorkspace] = useState<Workspace | undefined>(() => getWorkspace(id))
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([])
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const { width: paletteWidth, startResize } = usePaletteResize()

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
  }, [id, navigate, reloadWorkspace, setNodes, setEdges])

  const selectedNode = nodes.find((n) => n.id === selectedId)
  const selectedData = selectedNode?.data as ArchitectureNodeData | undefined
  const selectedCatalog = selectedData ? getCatalogItem(selectedData.catalogId) : undefined

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            label: 'http',
            style: { stroke: 'rgba(168,173,182,0.55)' },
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
  }

  if (!workspace) return null

  return (
    <main
      className={`board-page${selectedId ? ' board-page--drawer' : ''}${
        paletteOpen ? ' board-page--palette-open' : ''
      }`}
      style={
        {
          '--palette-width': `${paletteWidth}px`,
        } as CSSProperties
      }
    >
      <header className="board-page__top">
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
          <div className="board-page__actions">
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
            <Button size="sm" onClick={save}>
              Save
            </Button>
          </div>
        </div>
      </header>

      <div className="board-page__main">
        <div className="board-page__palette-shell">
          <Palette onAdd={addCatalogItem} />
          <button
            type="button"
            className="board-page__resize"
            aria-label="Resize services panel"
            onPointerDown={startResize}
          />
        </div>

        {paletteOpen && (
          <button
            type="button"
            className="board-page__palette-backdrop"
            aria-label="Close services"
            onClick={() => setPaletteOpen(false)}
          />
        )}

        <div className="board-page__canvas">
          {nodes.length === 0 && (
            <div className="board-page__hint">Add a service from the palette</div>
          )}
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, node) => setSelectedId(node.id)}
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
              color="rgba(232,234,237,0.08)"
            />
            <Controls />
            <MiniMap pannable zoomable />
          </ReactFlow>
        </div>

        {selectedData && (
          <ConfigDrawer
            data={selectedData}
            catalogItem={selectedCatalog}
            onClose={() => setSelectedId(null)}
            onChange={(next) => {
              setNodes((prev) =>
                prev.map((n) => (n.id === selectedId ? { ...n, data: next } : n)),
              )
            }}
          />
        )}
      </div>

      {toast ? <Toast message={toast} /> : null}
    </main>
  )
}
