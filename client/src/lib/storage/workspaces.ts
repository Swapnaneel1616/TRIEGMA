import {
  emptyGraph,
  getActiveVersion,
  type ArchitectureGraph,
  type Workspace,
  type WorkspaceVersion,
} from '@triegma/shared'
import { DEMO_DEFINITIONS, DEMO_REVISION } from '@/features/demos/demos'

const STORAGE_KEY = 'triegma.workspaces.v2'
const LEGACY_KEY = 'triegma.workspaces.v1'
const PALETTE_WIDTH_KEY = 'triegma.paletteWidth'

function nowIso() {
  return new Date().toISOString()
}

function makeVersion(
  name: string,
  graph: ArchitectureGraph,
  description?: string,
): WorkspaceVersion {
  const ts = nowIso()
  return {
    id: crypto.randomUUID(),
    name,
    description,
    graph,
    createdAt: ts,
    updatedAt: ts,
  }
}

function normalizeWorkspace(raw: Workspace & { graph?: ArchitectureGraph }): Workspace {
  if (raw.versions?.length) {
    return {
      ...raw,
      activeVersionId: raw.activeVersionId || raw.versions[0].id,
      versions: raw.versions,
    }
  }

  const version = makeVersion('Version 1', raw.graph ?? emptyGraph())
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    isDemo: raw.isDemo,
    demoKey: raw.demoKey,
    versions: [version],
    activeVersionId: version.id,
  }
}

function migrateLegacy(): Workspace[] {
  try {
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (!legacy) return []
    const parsed = JSON.parse(legacy) as Workspace[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((w) => normalizeWorkspace(w))
  } catch {
    return []
  }
}

function readAll(): Workspace[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const migrated = migrateLegacy()
      if (migrated.length) {
        writeAll(migrated)
        return migrated
      }
      return []
    }
    const parsed = JSON.parse(raw) as Workspace[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((w) => normalizeWorkspace(w))
  } catch {
    return []
  }
}

function writeAll(workspaces: Workspace[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(workspaces))
}

export function listUserWorkspaces(): Workspace[] {
  return readAll()
    .filter((w) => !w.isDemo)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function listWorkspaces(): Workspace[] {
  return listUserWorkspaces()
}

export function getWorkspace(id: string): Workspace | undefined {
  ensureDemosSeeded()
  return readAll().find((w) => w.id === id)
}

export function createWorkspace(name: string, description: string): Workspace {
  const version = makeVersion('Version 1', emptyGraph(), 'Initial version')
  const ts = nowIso()
  const workspace: Workspace = {
    id: crypto.randomUUID(),
    name: name.trim() || 'Untitled',
    description: description.trim(),
    createdAt: ts,
    updatedAt: ts,
    versions: [version],
    activeVersionId: version.id,
  }
  const all = readAll()
  all.push(workspace)
  writeAll(all)
  return workspace
}

export function saveActiveGraph(id: string, graph: ArchitectureGraph): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === id)
  if (idx < 0) return undefined
  const ws = normalizeWorkspace(all[idx])
  const versions = ws.versions.map((v) =>
    v.id === ws.activeVersionId
      ? { ...v, graph, updatedAt: nowIso() }
      : v,
  )
  all[idx] = { ...ws, versions, updatedAt: nowIso() }
  writeAll(all)
  return all[idx]
}

/** @deprecated use saveActiveGraph */
export function saveWorkspaceGraph(id: string, graph: ArchitectureGraph) {
  return saveActiveGraph(id, graph)
}

export function setActiveVersion(workspaceId: string, versionId: string): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === workspaceId)
  if (idx < 0) return undefined
  const ws = normalizeWorkspace(all[idx])
  if (!ws.versions.some((v) => v.id === versionId)) return ws
  all[idx] = { ...ws, activeVersionId: versionId, updatedAt: nowIso() }
  writeAll(all)
  return all[idx]
}

export function addVersion(
  workspaceId: string,
  name: string,
  options?: { cloneActive?: boolean; description?: string },
): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === workspaceId)
  if (idx < 0) return undefined
  const ws = normalizeWorkspace(all[idx])
  const active = getActiveVersion(ws)
  const graph =
    options?.cloneActive !== false
      ? structuredClone(active?.graph ?? emptyGraph())
      : emptyGraph()
  const version = makeVersion(name.trim() || `Version ${ws.versions.length + 1}`, graph, options?.description)
  const versions = [...ws.versions, version]
  all[idx] = {
    ...ws,
    versions,
    activeVersionId: version.id,
    updatedAt: nowIso(),
  }
  writeAll(all)
  return all[idx]
}

export function renameVersion(
  workspaceId: string,
  versionId: string,
  name: string,
): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === workspaceId)
  if (idx < 0) return undefined
  const ws = normalizeWorkspace(all[idx])
  const versions = ws.versions.map((v) =>
    v.id === versionId ? { ...v, name: name.trim() || v.name, updatedAt: nowIso() } : v,
  )
  all[idx] = { ...ws, versions, updatedAt: nowIso() }
  writeAll(all)
  return all[idx]
}

export function deleteVersion(workspaceId: string, versionId: string): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === workspaceId)
  if (idx < 0) return undefined
  const ws = normalizeWorkspace(all[idx])
  if (ws.versions.length <= 1) return ws
  const versions = ws.versions.filter((v) => v.id !== versionId)
  const activeVersionId =
    ws.activeVersionId === versionId ? versions[0].id : ws.activeVersionId
  all[idx] = { ...ws, versions, activeVersionId, updatedAt: nowIso() }
  writeAll(all)
  return all[idx]
}

export function updateWorkspaceMeta(
  id: string,
  patch: Partial<Pick<Workspace, 'name' | 'description'>>,
): Workspace | undefined {
  const all = readAll()
  const idx = all.findIndex((w) => w.id === id)
  if (idx < 0) return undefined
  all[idx] = {
    ...normalizeWorkspace(all[idx]),
    ...patch,
    updatedAt: nowIso(),
  }
  writeAll(all)
  return all[idx]
}

export function deleteWorkspace(id: string) {
  writeAll(readAll().filter((w) => w.id !== id || w.isDemo))
}

export function ensureDemosSeeded(): Workspace[] {
  const all = readAll()
  let changed = false
  for (const demo of DEMO_DEFINITIONS) {
    const versions = demo.versions.map((v) =>
      makeVersion(v.name, structuredClone(v.graph), v.description),
    )
    const idx = all.findIndex((w) => w.isDemo && w.demoKey === demo.key)
    if (idx < 0) {
      const ts = nowIso()
      all.push({
        id: `demo-${demo.key}`,
        name: demo.name,
        description: demo.description,
        createdAt: ts,
        updatedAt: ts,
        isDemo: true,
        demoKey: demo.key,
        demoRevision: DEMO_REVISION,
        versions,
        activeVersionId: versions[0].id,
      })
      changed = true
      continue
    }
    // Refresh demo boards when LLD / graph definitions bump (user boards untouched)
    if (all[idx].demoRevision !== DEMO_REVISION) {
      const prevActiveName =
        all[idx].versions.find((v) => v.id === all[idx].activeVersionId)?.name ?? versions[0].name
      const active =
        versions.find((v) => v.name === prevActiveName)?.id ?? versions[0].id
      all[idx] = {
        ...all[idx],
        name: demo.name,
        description: demo.description,
        demoRevision: DEMO_REVISION,
        versions,
        activeVersionId: active,
        updatedAt: nowIso(),
      }
      changed = true
    }
  }
  if (changed) writeAll(all)
  return all.filter((w) => w.isDemo)
}

export function listDemoWorkspaces(): Workspace[] {
  return ensureDemosSeeded().sort((a, b) => a.name.localeCompare(b.name))
}

export function openDemoWorkspace(demoKey: string): Workspace | undefined {
  ensureDemosSeeded()
  const all = readAll()
  return all.find((w) => w.isDemo && w.demoKey === demoKey)
}

export function getPaletteWidth(defaultWidth = 300): number {
  const raw = localStorage.getItem(PALETTE_WIDTH_KEY)
  const n = raw ? Number(raw) : defaultWidth
  if (Number.isFinite(n)) return Math.min(480, Math.max(220, n))
  return defaultWidth
}

export function setPaletteWidth(width: number) {
  localStorage.setItem(PALETTE_WIDTH_KEY, String(Math.min(480, Math.max(220, width))))
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}
