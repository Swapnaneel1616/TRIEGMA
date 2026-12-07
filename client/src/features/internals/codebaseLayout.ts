import type { Edge, Node } from '@xyflow/react'
import type { MicroserviceAttachment, MicroserviceDef, MicroserviceTreeItem } from '@triegma/shared'
import type { CodeNodeData } from './flowNodes'

function countTree(items: MicroserviceTreeItem[]): { folders: number; files: number } {
  let folders = 0
  let files = 0
  const walk = (list: MicroserviceTreeItem[]) => {
    for (const item of list) {
      if (item.type === 'folder') {
        folders += 1
        if (item.children?.length) walk(item.children)
      } else {
        files += 1
      }
    }
  }
  walk(items)
  return { folders, files }
}

export function serviceStats(service: MicroserviceDef) {
  const { folders, files } = countTree(service.tree)
  return {
    classCount: service.classes.length,
    folderCount: folders,
    fileCount: files,
    attachmentCount: service.attachments?.length ?? 0,
    dbEngine: service.database?.engine,
  }
}

/** Build a codebase-style React Flow graph for one microservice (IntelliJ-ish layout). */
export function buildCodebaseGraph(service: MicroserviceDef): {
  nodes: Node[]
  edges: Edge[]
} {
  const nodes: Node[] = []
  const edges: Edge[] = []
  const rootId = `root-${service.id}`

  nodes.push({
    id: rootId,
    type: 'codeUnit',
    position: { x: 280, y: 24 },
    data: {
      kind: 'root',
      name: service.name || 'Service',
      meta: service.database?.engine ? `db · ${service.database.engine}` : 'application root',
      dropAccepts: ['folder', 'file', 'class'],
    } satisfies CodeNodeData,
  })

  let classX = 40
  service.classes.forEach((cls, i) => {
    const id = `class-${service.id}-${i}`
    nodes.push({
      id,
      type: 'codeUnit',
      position: { x: classX, y: 140 },
      data: { kind: 'class', name: cls, meta: 'class' } satisfies CodeNodeData,
    })
    edges.push({
      id: `e-${rootId}-${id}`,
      source: rootId,
      target: id,
      type: 'internals',
      label: 'owns',
      data: { kind: 'owns', editable: true },
    })
    classX += 150
  })

  let attachX = 40
  ;(service.attachments ?? []).forEach((a: MicroserviceAttachment, i) => {
    const id = `attach-${a.id}`
    nodes.push({
      id,
      type: 'codeUnit',
      position: { x: 520 + attachX, y: 140 },
      data: {
        kind: 'attachment',
        name: a.label ?? a.kind,
        meta: a.kind,
      } satisfies CodeNodeData,
    })
    edges.push({
      id: `e-${rootId}-${id}`,
      source: rootId,
      target: id,
      type: 'internals',
      label: a.kind === 'redis' || a.kind === 'cache' ? 'cache' : 'wires',
      data: {
        kind: a.kind === 'redis' || a.kind === 'cache' ? 'cache' : 'calls',
        editable: true,
      },
    })
    attachX += 160
    void i
  })

  const walk = (
    items: MicroserviceTreeItem[],
    parentId: string,
    depth: number,
    startX: number,
  ): number => {
    let x = startX
    const y = 140 + depth * 130
    for (const item of items) {
      const id = `tree-${item.id}`
      nodes.push({
        id,
        type: 'codeUnit',
        position: { x, y },
        data: {
          kind: item.type,
          name: item.name,
          meta: item.type === 'folder' ? 'package' : 'source',
          treeItemId: item.id,
          dropAccepts: item.type === 'folder' ? ['folder', 'file'] : undefined,
        } satisfies CodeNodeData,
      })
      edges.push({
        id: `e-${parentId}-${id}`,
        source: parentId,
        target: id,
        type: 'internals',
        label: item.type === 'folder' ? 'contains' : 'file',
        data: {
          kind: item.type === 'folder' ? 'contains' : 'file',
          editable: true,
        },
      })

      if (item.type === 'file' && item.attachments?.length) {
        item.attachments.forEach((a, ai) => {
          const aid = `file-attach-${a.id}`
          nodes.push({
            id: aid,
            type: 'codeUnit',
            position: { x: x + 20 + ai * 20, y: y + 100 },
            data: {
              kind: 'attachment',
              name: a.label ?? a.kind,
              meta: `on ${item.name}`,
            } satisfies CodeNodeData,
          })
          edges.push({
            id: `e-${id}-${aid}`,
            source: id,
            target: aid,
            type: 'internals',
            label: a.kind,
            data: {
              kind: a.kind === 'redis' || a.kind === 'cache' ? 'cache' : 'async',
              editable: true,
            },
          })
        })
      }

      if (item.type === 'folder' && item.children?.length) {
        x = walk(item.children, id, depth + 1, x)
      } else {
        x += 170
      }
    }
    return x
  }

  walk(service.tree, rootId, 1, 80)

  return { nodes, edges }
}
