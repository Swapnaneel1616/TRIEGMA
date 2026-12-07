import type { MicroserviceDef, MicroserviceTreeItem } from '@triegma/shared'
import { createTreeItem } from '@/features/node-config/microserviceHelpers'

export type CodeUnitKind = 'folder' | 'file' | 'class'

export type StagedCodeUnit = {
  kind: CodeUnitKind
  name: string
}

export function updateTreeItem(
  items: MicroserviceTreeItem[],
  id: string,
  fn: (item: MicroserviceTreeItem) => MicroserviceTreeItem,
): MicroserviceTreeItem[] {
  return items.map((item) => {
    if (item.id === id) return fn(item)
    if (item.children?.length) {
      return { ...item, children: updateTreeItem(item.children, id, fn) }
    }
    return item
  })
}

export function addChildToFolder(
  tree: MicroserviceTreeItem[],
  folderId: string,
  child: MicroserviceTreeItem,
): MicroserviceTreeItem[] {
  return updateTreeItem(tree, folderId, (item) => {
    if (item.type !== 'folder') return item
    return { ...item, children: [...(item.children ?? []), child] }
  })
}

export function placeUnitOnService(
  service: MicroserviceDef,
  unit: StagedCodeUnit,
  target: 'root' | { folderId: string },
): MicroserviceDef {
  const name = unit.name.trim()
  if (!name) return service

  if (unit.kind === 'class') {
    if (service.classes.includes(name)) return service
    return { ...service, classes: [...service.classes, name] }
  }

  const node = createTreeItem(unit.kind, name)

  if (target === 'root') {
    return { ...service, tree: [...service.tree, node] }
  }

  if (unit.kind === 'file' || unit.kind === 'folder') {
    return {
      ...service,
      tree: addChildToFolder(service.tree, target.folderId, node),
    }
  }

  return service
}

export function flattenTreePreview(
  items: MicroserviceTreeItem[],
  depth = 0,
): Array<{ id: string; type: 'folder' | 'file'; name: string; depth: number }> {
  const out: Array<{ id: string; type: 'folder' | 'file'; name: string; depth: number }> = []
  for (const item of items) {
    out.push({ id: item.id, type: item.type, name: item.name, depth })
    if (item.type === 'folder' && item.children?.length) {
      out.push(...flattenTreePreview(item.children, depth + 1))
    }
  }
  return out
}
