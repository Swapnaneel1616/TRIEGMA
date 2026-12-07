import type {
  ArchitectureGraph,
  ArchitectureNodeData,
  InternalsEdge,
  MicroserviceDef,
  MicroserviceTreeItem,
  NodeInternals,
} from '@triegma/shared'
import { createAttachment, createTreeItem, newId } from '@/features/node-config/microserviceHelpers'
import {
  layoutServicePositions,
  toInternalsEdges,
} from '@/features/internals/serviceLayout'

type FolderSpec = {
  folder: string
  files: string[]
}

function folders(specs: FolderSpec[]) {
  return specs.map((spec) => {
    const folder = createTreeItem('folder', spec.folder)
    folder.children = spec.files.map((f) => createTreeItem('file', f))
    return folder
  })
}

function withAttachments(opts?: { withRedis?: boolean; withRetry?: boolean }) {
  const attachments = []
  if (opts?.withRedis) attachments.push(createAttachment('redis'))
  if (opts?.withRetry) attachments.push(createAttachment('retry'))
  return attachments
}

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

  return {
    id: newId(),
    name,
    classes: [`${short}Controller`, `${short}Service`, `${short}Repository`],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments: withAttachments(opts),
  }
}

type ServiceOpts = {
  tree?: MicroserviceTreeItem[]
  withRedis?: boolean
  withRetry?: boolean
  classes?: string[]
}

/** Idiomatic Go module layout */
function goService(name: string, opts?: ServiceOpts): MicroserviceDef {
  const short = name.replace(/-Service$/i, '').replace(/\s+/g, '')
  const tree =
    opts?.tree ??
    folders([
      { folder: 'cmd', files: ['main.go'] },
      { folder: 'internal/handler', files: [`${short.toLowerCase()}_handler.go`] },
      { folder: 'internal/service', files: [`${short.toLowerCase()}_service.go`] },
      { folder: 'internal/store', files: [`${short.toLowerCase()}_store.go`] },
      { folder: 'internal/config', files: ['config.go'] },
    ])

  return {
    id: newId(),
    name,
    classes: opts?.classes ?? [`${short}Handler`, `${short}Service`, `${short}Store`],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments: withAttachments(opts),
  }
}

/** FastAPI / Python service layout */
function pythonService(name: string, opts?: ServiceOpts): MicroserviceDef {
  const short = name.replace(/-Service$/i, '').replace(/-Worker$/i, '').replace(/\s+/g, '')
  const snake = short
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase()
  const tree =
    opts?.tree ??
    folders([
      { folder: 'app/routers', files: [`${snake}.py`] },
      { folder: 'app/services', files: [`${snake}_service.py`] },
      { folder: 'app/models', files: [`${snake}.py`] },
      { folder: 'app/core', files: ['config.py', 'deps.py'] },
    ])

  return {
    id: newId(),
    name,
    classes: opts?.classes ?? [`${short}Router`, `${short}Service`, `${short}Model`],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments: withAttachments(opts),
  }
}

/** NestJS / Node service layout */
function nestService(name: string, opts?: ServiceOpts): MicroserviceDef {
  const short = name.replace(/-Service$/i, '').replace(/\s+/g, '')
  const kebab = short
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/\s+/g, '-')
    .toLowerCase()
  const tree =
    opts?.tree ??
    folders([
      {
        folder: `src/${kebab}`,
        files: [
          `${kebab}.controller.ts`,
          `${kebab}.service.ts`,
          `${kebab}.module.ts`,
          `${kebab}.entity.ts`,
        ],
      },
      { folder: 'src/config', files: ['app.config.ts'] },
    ])

  return {
    id: newId(),
    name,
    classes: opts?.classes ?? [`${short}Controller`, `${short}Service`, `${short}Module`],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments: withAttachments(opts),
  }
}

/** Agentic Python layout — agents / tools / prompts */
function agentService(name: string, opts?: ServiceOpts): MicroserviceDef {
  const short = name.replace(/-Agent$/i, '').replace(/-Tool$/i, '').replace(/\s+/g, '')
  const snake = short
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase()
  const tree =
    opts?.tree ??
    folders([
      { folder: 'agents', files: [`${snake}_agent.py`] },
      { folder: 'tools', files: [`${snake}_tools.py`] },
      { folder: 'prompts', files: [`${snake}.md`] },
      { folder: 'memory', files: ['session_store.py'] },
      { folder: 'guards', files: ['policy.py'] },
    ])

  return {
    id: newId(),
    name,
    classes: opts?.classes ?? [`${short}Agent`, `${short}Tools`, 'PolicyGuard'],
    database: { engine: 'postgres', partitioning: 'none', replication: 'none' },
    tree,
    attachments: withAttachments(opts),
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
        goService('Redirect-Service', { withRedis: true }),
        goService('Link-Service'),
        goService('Analytics-Service', { withRetry: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'async' },
        { from: 1, to: 2, kind: 'async' },
      ])
    }
    case 'uber-clone': {
      const services = [
        goService('Matching-Service', {
          withRedis: true,
          tree: folders([
            { folder: 'cmd', files: ['main.go'] },
            { folder: 'internal/match', files: ['matcher.go', 'surge.go'] },
            { folder: 'internal/geo', files: ['h3_index.go', 'nearby.go'] },
            { folder: 'internal/store', files: ['redis_geo.go', 'trips.go'] },
          ]),
        }),
        goService('Location-Service', { withRedis: true }),
        goService('Trip-Service'),
        goService('Payments-Service', {
          withRetry: true,
          tree: folders([
            { folder: 'cmd', files: ['main.go'] },
            { folder: 'internal/handler', files: ['payments_handler.go'] },
            { folder: 'internal/service', files: ['payments_service.go'] },
            { folder: 'internal/auth', files: ['middleware.go'] },
          ]),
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
        nestService('Chat-Service', { withRedis: true }),
        nestService('Presence-Service', { withRedis: true }),
        nestService('Media-Service', { withRetry: true }),
        nestService('Fanout-Service', {
          tree: folders([
            { folder: 'src/fanout', files: ['fanout.gateway.ts', 'fanout.service.ts', 'fanout.module.ts'] },
            { folder: 'src/queue', files: ['outbound.processor.ts'] },
          ]),
        }),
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
        pythonService('Cart-Service', { withRedis: true }),
        pythonService('Order-Service'),
        pythonService('Payment-Service', {
          withRetry: true,
          tree: folders([
            { folder: 'app/routers', files: ['payments.py'] },
            { folder: 'app/services', files: ['payments_service.py', 'idempotency.py'] },
            { folder: 'app/models', files: ['payment.py'] },
            { folder: 'app/core', files: ['config.py', 'security.py'] },
          ]),
        }),
        pythonService('Inventory-Service'),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 1, to: 2, kind: 'http' },
        { from: 1, to: 3, kind: 'async' },
      ])
    }
    case 'pastebin': {
      const services = [
        pythonService('Paste-Service'),
        pythonService('Metadata-Service'),
        pythonService('Blob-Service', { withRetry: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'async' },
      ])
    }
    case 'public-api': {
      const services = [
        goService('Gateway-Service', {
          withRedis: true,
          withRetry: true,
          tree: folders([
            { folder: 'cmd', files: ['main.go'] },
            { folder: 'internal/gateway', files: ['router.go', 'auth_mw.go', 'quota_mw.go'] },
            { folder: 'internal/limiter', files: ['token_bucket.go'] },
            { folder: 'internal/config', files: ['config.go'] },
          ]),
        }),
        goService('Auth-Service', {
          tree: folders([
            { folder: 'cmd', files: ['main.go'] },
            { folder: 'internal/handler', files: ['auth_handler.go'] },
            { folder: 'internal/service', files: ['jwt_service.go'] },
            { folder: 'internal/store', files: ['keys.go'] },
          ]),
        }),
        goService('Quota-Service', { withRedis: true }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'cache' },
      ])
    }
    case 'notifications': {
      const services = [
        pythonService('Notifier-Service', {
          tree: folders([
            { folder: 'app/routers', files: ['notify.py'] },
            { folder: 'app/services', files: ['dispatcher.py'] },
            { folder: 'app/core', files: ['config.py', 'celery_app.py'] },
          ]),
        }),
        pythonService('Email-Worker', {
          withRetry: true,
          tree: folders([
            { folder: 'workers', files: ['email_worker.py'] },
            { folder: 'templates', files: ['receipt.html'] },
          ]),
          classes: ['EmailWorker', 'TemplateRenderer'],
        }),
        pythonService('Push-Worker', {
          withRetry: true,
          tree: folders([
            { folder: 'workers', files: ['push_worker.py'] },
            { folder: 'providers', files: ['apns.py', 'fcm.py'] },
          ]),
          classes: ['PushWorker', 'ApnsClient', 'FcmClient'],
        }),
        pythonService('Sms-Worker', {
          withRetry: true,
          tree: folders([
            { folder: 'workers', files: ['sms_worker.py'] },
            { folder: 'providers', files: ['twilio_client.py'] },
          ]),
          classes: ['SmsWorker', 'TwilioClient'],
        }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'async' },
        { from: 0, to: 2, kind: 'async' },
        { from: 0, to: 3, kind: 'async' },
      ])
    }
    case 'agentic-support': {
      const services = [
        agentService('Orchestrator-Agent', {
          withRedis: true,
          tree: folders([
            { folder: 'agents', files: ['orchestrator.py', 'planner.py'] },
            { folder: 'tools', files: ['registry.py'] },
            { folder: 'prompts', files: ['system.md', 'handoff.md'] },
            { folder: 'memory', files: ['session_store.py', 'scratchpad.py'] },
            { folder: 'guards', files: ['policy.py', 'pii_redact.py'] },
          ]),
          classes: ['OrchestratorAgent', 'Planner', 'PolicyGuard'],
        }),
        agentService('CRM-Tool', {
          tree: folders([
            { folder: 'tools', files: ['crm_lookup.py', 'account_notes.py'] },
            { folder: 'schemas', files: ['crm.py'] },
          ]),
          classes: ['CrmLookup', 'AccountNotes'],
        }),
        agentService('KB-Search-Tool', {
          tree: folders([
            { folder: 'tools', files: ['kb_search.py'] },
            { folder: 'retrievers', files: ['hybrid.py'] },
          ]),
          classes: ['KbSearch', 'HybridRetriever'],
        }),
        agentService('Ticket-Writer', {
          withRetry: true,
          tree: folders([
            { folder: 'tools', files: ['create_ticket.py', 'update_ticket.py'] },
            { folder: 'schemas', files: ['ticket.py'] },
          ]),
          classes: ['CreateTicket', 'UpdateTicket'],
        }),
        pythonService('Handoff-Queue', {
          tree: folders([
            { folder: 'workers', files: ['human_handoff.py'] },
            { folder: 'app/core', files: ['queue.py'] },
          ]),
          classes: ['HumanHandoffWorker'],
        }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'http' },
        { from: 0, to: 2, kind: 'http' },
        { from: 0, to: 3, kind: 'async' },
        { from: 0, to: 4, kind: 'async' },
      ])
    }
    case 'rag-copilot': {
      const services = [
        pythonService('Ingest-Service', {
          tree: folders([
            { folder: 'app/routers', files: ['ingest.py'] },
            { folder: 'app/services', files: ['loader.py', 'parser.py'] },
            { folder: 'app/models', files: ['document.py'] },
          ]),
          classes: ['IngestRouter', 'Loader', 'Parser'],
        }),
        pythonService('Chunker-Service', {
          tree: folders([
            { folder: 'app/services', files: ['chunker.py', 'embedder.py'] },
            { folder: 'app/core', files: ['config.py'] },
          ]),
          classes: ['Chunker', 'Embedder'],
        }),
        agentService('Retriever-Agent', {
          withRedis: true,
          tree: folders([
            { folder: 'agents', files: ['retriever_agent.py'] },
            { folder: 'retrievers', files: ['vector.py', 'rerank.py'] },
            { folder: 'prompts', files: ['retrieve.md'] },
          ]),
          classes: ['RetrieverAgent', 'VectorStore', 'Reranker'],
        }),
        agentService('Answer-Agent', {
          tree: folders([
            { folder: 'agents', files: ['answer_agent.py'] },
            { folder: 'prompts', files: ['answer.md', 'cite.md'] },
            { folder: 'guards', files: ['grounding.py'] },
          ]),
          classes: ['AnswerAgent', 'GroundingGuard'],
        }),
        pythonService('Feedback-Service', {
          tree: folders([
            { folder: 'app/routers', files: ['feedback.py'] },
            { folder: 'app/services', files: ['eval_loop.py'] },
            { folder: 'evals', files: ['faithfulness.py'] },
          ]),
          classes: ['FeedbackRouter', 'EvalLoop'],
        }),
      ]
      return layoutServices(services, [
        { from: 0, to: 1, kind: 'async' },
        { from: 1, to: 2, kind: 'async' },
        { from: 2, to: 3, kind: 'http' },
        { from: 3, to: 4, kind: 'async' },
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
          label.includes('notifier') ||
          label.includes('orchestrator') ||
          label.includes('copilot') ||
          label.includes('rag')))
    if (!isPrimaryApi) return n
    const data: ArchitectureNodeData = {
      ...n.data,
      internals: structuredClone(lld),
    }
    return { ...n, data }
  })
  return { ...graph, nodes }
}
