import type {
  ArchitectureGraph,
  ArchitectureNodeData,
  InternalsEdge,
  MicroserviceDef,
  NodeInternals,
} from '@triegma/shared'
import { createAttachment, createTreeItem, newId } from '@/features/node-config/microserviceHelpers'
import {
  layoutServicePositions,
  toInternalsEdges,
} from '@/features/internals/serviceLayout'

function springService(
  name: string,
  opts?: {
    packages?: string[]
    extraFiles?: Array<{ folder: string; file: string }>
    withRedis?: boolean
    withRetry?: boolean
  },
): MicroserviceDef {
  const short = name.replace(/-Service$/i, '').replace(/\s+/g, '')
  const packages = opts?.packages ?? ['controller', 'service', 'repository', 'config']
  const tree = packages.map((pkg) => {
    const folder = createTreeItem('folder', pkg)
    const defaultFile =
      pkg === 'controller'
        ? `${short}Controller.java`
        : pkg === 'service'
          ? `${short}Service.java`
          : pkg === 'repository'
            ? `${short}Repository.java`
            : pkg === 'config'
              ? `${short}Config.java`
              : pkg === 'security'
                ? `SecurityConfig.java`
                : `${short}${pkg[0].toUpperCase()}${pkg.slice(1)}.java`
    folder.children = [createTreeItem('file', defaultFile)]
    for (const extra of opts?.extraFiles ?? []) {
      if (extra.folder === pkg) folder.children!.push(createTreeItem('file', extra.file))
    }
    return folder
  })

  const attachments = []
  if (opts?.withRedis) attachments.push(createAttachment('redis'))
  if (opts?.withRetry) attachments.push(createAttachment('retry'))

  return {
    id: newId(),
    name,
    classes: [`${short}Controller`, `${short}Service`, `${short}Repository`],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments,
  }
}

function layoutServices(
  services: MicroserviceDef[],
  edgePairs: Array<{ from: number; to: number; kind: InternalsEdge['kind'] }>,
): NodeInternals {
  const coords = layoutServicePositions(services.length, edgePairs)
  const positions: Record<string, { x: number; y: number }> = {}
  services.forEach((s, i) => {
    positions[s.id] = coords[i]
  })
  return {
    designed: true,
    services,
    edges: toInternalsEdges(services, edgePairs, newId),
    positions,
  }
}

/** Pre-built LLDs keyed by demo key — attached to the API node when seeding demos */
export function buildDemoLld(demoKey: string): NodeInternals | undefined {
  switch (demoKey) {
    case 'url-shortener': {
      const services = [
        springService('Redirect-Service', { withRedis: true }),
        springService('Link-Service'),
        springService('Analytics-Service', { withRetry: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'async' },
        { from: 1, to: 2, kind: 'async' },
      ])
    }
    case 'uber-clone': {
      const services = [
        springService('Matching-Service', { withRedis: true }),
        springService('Location-Service', { withRedis: true }),
        springService('Trip-Service'),
        springService('Payments-Service', {
          packages: ['controller', 'service', 'repository', 'config', 'security'],
          withRetry: true,
        }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'async' },
        { from: 2, to: 3, kind: 'http' },
      ])
    }
    case 'whatsapp': {
      const services = [
        springService('Chat-Service', { withRedis: true }),
        springService('Presence-Service', { withRedis: true }),
        springService('Media-Service', { withRetry: true }),
        springService('Fanout-Service'),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'cache' },
        { from: 0, to: 3, kind: 'async' },
        { from: 0, to: 2, kind: 'async' },
      ])
    }
    case 'twitter-feed': {
      const services = [
        springService('Timeline-Service', { withRedis: true }),
        springService('Post-Service'),
        springService('Fanout-Service', { withRetry: true }),
        springService('Ranking-Service'),
      ]
      return layoutServices(services, [
        { from: 1, to: 2, kind: 'async' },
        { from: 2, to: 0, kind: 'async' },
        { from: 0, to: 3, kind: 'http' },
      ])
    }
    case 'netflix': {
      const services = [
        springService('Catalog-Service', { withRedis: true }),
        springService('Playback-Service'),
        springService('Entitlement-Service', {
          packages: ['controller', 'service', 'repository', 'config', 'security'],
        }),
      ]
      return layoutServices(services, [
        { from: 1, to: 0, kind: 'http' },
        { from: 1, to: 2, kind: 'http' },
      ])
    }
    case 'ecommerce': {
      const services = [
        springService('Cart-Service', { withRedis: true }),
        springService('Order-Service'),
        springService('Payment-Service', {
          packages: ['controller', 'service', 'repository', 'config', 'security'],
          extraFiles: [{ folder: 'security', file: 'AuthSecurity.java' }],
          withRetry: true,
        }),
        springService('Inventory-Service'),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 1, to: 2, kind: 'http' },
        { from: 1, to: 3, kind: 'async' },
      ])
    }
    case 'pastebin': {
      const services = [
        springService('Paste-Service'),
        springService('Metadata-Service'),
        springService('Blob-Service', { withRetry: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'async' },
      ])
    }
    case 'public-api': {
      const services = [
        springService('Gateway-Service', {
          packages: ['controller', 'service', 'config', 'security'],
          withRedis: true,
          withRetry: true,
        }),
        springService('Auth-Service', {
          packages: ['controller', 'service', 'repository', 'config', 'security'],
        }),
        springService('Quota-Service', { withRedis: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'cache' },
      ])
    }
    case 'notifications': {
      const services = [
        springService('Notifier-Service'),
        springService('Email-Worker', { withRetry: true }),
        springService('Push-Worker', { withRetry: true }),
        springService('Sms-Worker', { withRetry: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'async' },
        { from: 0, to: 2, kind: 'async' },
        { from: 0, to: 3, kind: 'async' },
      ])
    }
    default:
      return undefined
  }
}

/** Attach LLD internals onto the primary API node of a demo graph */
export function attachDemoLld(graph: ArchitectureGraph, demoKey: string): ArchitectureGraph {
  const lld = buildDemoLld(demoKey)
  if (!lld) return graph
  const hasApiId = graph.nodes.some((n) => n.id === 'api')
  const nodes = graph.nodes.map((n) => {
    const label = (n.data?.label ?? '').toLowerCase()
    const isPrimaryApi =
      n.id === 'api' ||
      (!hasApiId &&
        (label.includes('api') ||
          label.includes('shortener') ||
          label.includes('matching') ||
          label.includes('checkout') ||
          label.includes('playback') ||
          label.includes('notifier')))
    if (!isPrimaryApi) return n
    const data: ArchitectureNodeData = {
      ...n.data,
      internals: structuredClone(lld),
    }
    return { ...n, data }
  })
  return { ...graph, nodes }
}
