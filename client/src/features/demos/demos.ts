import type { ArchitectureGraph } from '@triegma/shared'
import { attachDemoLld } from './demoLlds'
import { buildGraph, I, type NodeSpec } from './graphKit'

/** Bump when demo graphs / LLDs change so localStorage demos refresh */
export const DEMO_REVISION = 6

export type DemoStack = 'go' | 'python' | 'nest' | 'spring' | 'agentic'

function demoGraph(demoKey: string, graph: ArchitectureGraph): ArchitectureGraph {
  return attachDemoLld(graph, demoKey)
}

export type DemoDefinition = {
  key: string
  name: string
  description: string
  /** Real-world problem this demo models */
  problem: string
  /** What you practice on this board */
  teaches: string
  /** Backend / paradigm chip on cards */
  stack: DemoStack
  stackLabel: string
  versions: Array<{ name: string; description: string; graph: ArchitectureGraph }>
}

function localApi(name: string, icon = I.spring): ArchitectureGraph {
  return buildGraph(
    [
      { id: 'client', label: 'Client', x: 40, y: 160, topic: 'frontend' },
      {
        id: 'api',
        label: `${name} API`,
        x: 260,
        y: 160,
        icon,
        topic: 'backend',
        badge: 'local',
      },
      {
        id: 'db',
        label: 'SQLite / Memory',
        x: 500,
        y: 160,
        icon: I.pg,
        topic: 'backend',
        badge: 'local',
      },
    ],
    [
      { from: 'client', to: 'api', label: 'http' },
      { from: 'api', to: 'db', label: 'sql' },
    ],
  )
}

function dockerStack(
  service: string,
  icon = I.spring,
  withCache = true,
  withQueue = false,
): ArchitectureGraph {
  const nodes: NodeSpec[] = [
    { id: 'client', label: 'Client', x: 40, y: 180, topic: 'frontend' },
    {
      id: 'proxy',
      label: 'Nginx',
      x: 220,
      y: 180,
      icon: I.nginx,
      topic: 'backend',
      badge: 'proxy',
    },
    {
      id: 'api',
      label: service,
      x: 420,
      y: 180,
      icon,
      topic: 'backend',
      badge: 'container',
    },
    { id: 'db', label: 'Postgres', x: 640, y: 100, icon: I.pg, topic: 'backend' },
    {
      id: 'docker',
      label: 'Docker Compose',
      x: 420,
      y: 340,
      icon: I.docker,
      topic: 'devops',
      badge: 'local-k8s-lite',
    },
  ]
  const edges = [
    { from: 'client', to: 'proxy', label: 'http' },
    { from: 'proxy', to: 'api', label: 'http' },
    { from: 'api', to: 'db', label: 'sql' },
    { from: 'api', to: 'docker', label: 'runs-on' },
  ]
  if (withCache) {
    nodes.push({
      id: 'cache',
      label: 'Redis',
      x: 640,
      y: 260,
      icon: I.redis,
      topic: 'backend',
    })
    edges.push({ from: 'api', to: 'cache', label: 'cache' })
  }
  if (withQueue) {
    nodes.push({
      id: 'queue',
      label: 'Kafka',
      x: 640,
      y: 380,
      icon: I.kafka,
      topic: 'backend',
    })
    edges.push({ from: 'api', to: 'queue', label: 'async' })
  }
  return buildGraph(nodes, edges)
}

function cloudWeb(
  service: string,
  icon = I.spring,
  extras: 'rides' | 'feed' | 'media' | 'chat' | 'shop' | 'notify' | 'api' | 'agent' | 'rag' = 'api',
): ArchitectureGraph {
  const nodes: NodeSpec[] = [
    { id: 'client', label: 'Client', x: 40, y: 200, topic: 'frontend' },
    { id: 'dns', label: 'Route 53', x: 200, y: 80, icon: I.awsCloud, topic: 'frontend' },
    { id: 'cdn', label: 'CloudFront', x: 200, y: 200, icon: I.cloudfront, topic: 'frontend' },
    { id: 'alb', label: 'ALB', x: 380, y: 200, icon: I.awsCloud, topic: 'backend', badge: 'L7' },
    { id: 'api', label: service, x: 560, y: 200, icon, topic: 'backend' },
    {
      id: 'cache',
      label: 'ElastiCache',
      x: 760,
      y: 80,
      icon: I.redis,
      topic: 'backend',
    },
    {
      id: 'db',
      label: 'Aurora / RDS',
      x: 760,
      y: 200,
      icon: I.pg,
      topic: 'backend',
      badge: 'Multi-AZ',
    },
    {
      id: 'k8s',
      label: 'EKS / ECS',
      x: 560,
      y: 360,
      icon: I.k8s,
      topic: 'devops',
    },
  ]
  const edges = [
    { from: 'client', to: 'dns', label: 'dns' },
    { from: 'dns', to: 'cdn', label: 'cdn' },
    { from: 'cdn', to: 'alb', label: 'http' },
    { from: 'alb', to: 'api', label: 'http' },
    { from: 'api', to: 'cache', label: 'cache' },
    { from: 'api', to: 'db', label: 'sql' },
    { from: 'api', to: 'k8s', label: 'runs-on' },
  ]

  if (
    extras === 'rides' ||
    extras === 'feed' ||
    extras === 'chat' ||
    extras === 'notify' ||
    extras === 'agent'
  ) {
    nodes.push({
      id: 'queue',
      label: 'SQS / Kafka',
      x: 760,
      y: 340,
      icon: I.kafka,
      topic: 'backend',
    })
    edges.push({ from: 'api', to: 'queue', label: 'async' })
  }
  if (extras === 'media' || extras === 'rag') {
    nodes.push({
      id: 's3',
      label: 'S3 / Blob',
      x: 380,
      y: 360,
      icon: I.awsCloud,
      topic: 'cloud',
      badge: 'objects',
    })
    edges.push({ from: 'api', to: 's3', label: 'store' })
  }
  if (extras === 'shop') {
    nodes.push({
      id: 'pay',
      label: 'Payments',
      x: 560,
      y: 80,
      icon: I.azure,
      topic: 'backend',
      badge: 'strong-C',
    })
    edges.push({ from: 'api', to: 'pay', label: 'http' })
  }
  if (extras === 'agent' || extras === 'rag') {
    nodes.push({
      id: 'llm',
      label: 'LLM Gateway',
      x: 940,
      y: extras === 'agent' ? 200 : 80,
      icon: I.openai,
      topic: 'backend',
      badge: 'model',
    })
    edges.push({ from: 'api', to: 'llm', label: 'infer' })
  }
  if (extras === 'rag') {
    nodes.push({
      id: 'vectors',
      label: 'Vector Store',
      x: 760,
      y: 340,
      icon: I.redis,
      topic: 'backend',
      badge: 'embeddings',
    })
    edges.push({ from: 'api', to: 'vectors', label: 'retrieve' })
  }

  return buildGraph(nodes, edges)
}

export const DEMO_DEFINITIONS: DemoDefinition[] = [
  {
    key: 'url-shortener',
    name: 'URL Shortener',
    description: 'Short links, redirects, and click analytics',
    problem:
      'Turn long URLs into short codes that redirect fast, survive spikes, and track clicks without melting a single database.',
    teaches: 'Go hot-path handlers, caching hot keys, and growing from a local API to CDN + managed DB.',
    stack: 'go',
    stackLabel: 'Go',
    versions: [
      {
        name: 'Local',
        description: 'Single process + local store — no Docker',
        graph: demoGraph('url-shortener', localApi('Shortener', I.go)),
      },
      {
        name: 'Dockerized',
        description: 'Nginx + Go API + Postgres + Redis via Compose',
        graph: demoGraph('url-shortener', dockerStack('Shortener API', I.go, true, false)),
      },
      {
        name: 'Cloud',
        description: 'DNS, CDN, ALB, managed DB/cache, containers',
        graph: demoGraph('url-shortener', cloudWeb('Shortener API', I.go, 'api')),
      },
    ],
  },
  {
    key: 'uber-clone',
    name: 'Uber Clone',
    description: 'Ride matching, realtime location, payments sketch',
    problem:
      'Match riders and drivers in near real time while location updates, surge, and payments stay consistent.',
    teaches: 'Go geo indexing, realtime matching, queues for dispatch, Multi-AZ data + async work.',
    stack: 'go',
    stackLabel: 'Go',
    versions: [
      {
        name: 'Local',
        description: 'Monolith matching + in-memory state',
        graph: demoGraph('uber-clone', localApi('Matching', I.go)),
      },
      {
        name: 'Dockerized',
        description: 'Go services + Redis + Postgres + Kafka locally',
        graph: demoGraph('uber-clone', dockerStack('Matching API', I.go, true, true)),
      },
      {
        name: 'Cloud',
        description: 'Multi-AZ cloud with queues for dispatch',
        graph: demoGraph('uber-clone', cloudWeb('Matching API', I.go, 'rides')),
      },
    ],
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp-ish',
    description: 'Messaging, presence, and media fan-out',
    problem:
      'Deliver chats and presence to millions of devices with ordering, fan-out, and media that must not block the hot path.',
    teaches: 'NestJS gateways, WebSockets vs queues, presence stores, and edge delivery for chat-scale systems.',
    stack: 'nest',
    stackLabel: 'NestJS',
    versions: [
      {
        name: 'Local',
        description: 'WebSocket server + memory',
        graph: demoGraph('whatsapp', localApi('Chat', I.nest)),
      },
      {
        name: 'Dockerized',
        description: 'Chat API + Redis presence + Postgres',
        graph: demoGraph('whatsapp', dockerStack('Chat API', I.nest, true, true)),
      },
      {
        name: 'Cloud',
        description: 'Edge + realtime services + async fan-out',
        graph: demoGraph('whatsapp', cloudWeb('Chat API', I.nest, 'chat')),
      },
    ],
  },
  {
    key: 'twitter-feed',
    name: 'Twitter / News Feed',
    description: 'Timelines, fan-out, and ranking sketch',
    problem:
      'Build personalized timelines where writes are rare but reads are enormous — fan-out on write vs read becomes a design choice.',
    teaches: 'Spring fan-out workers, caching timelines, and async ranking / push.',
    stack: 'spring',
    stackLabel: 'Spring',
    versions: [
      {
        name: 'Local',
        description: 'Single feed API',
        graph: demoGraph('twitter-feed', localApi('Feed', I.spring)),
      },
      {
        name: 'Dockerized',
        description: 'Feed + cache + queue workers',
        graph: demoGraph('twitter-feed', dockerStack('Feed API', I.spring, true, true)),
      },
      {
        name: 'Cloud',
        description: 'CDN + timeline services + async fan-out',
        graph: demoGraph('twitter-feed', cloudWeb('Feed API', I.spring, 'feed')),
      },
    ],
  },
  {
    key: 'netflix',
    name: 'Netflix Lite',
    description: 'Catalog, CDN, and streaming path',
    problem:
      'Serve a media catalog and stream bytes worldwide without your origin API becoming the bandwidth bottleneck.',
    teaches: 'Spring catalog/entitlements, CDN vs origin, object storage for media.',
    stack: 'spring',
    stackLabel: 'Spring',
    versions: [
      {
        name: 'Local',
        description: 'Catalog API + local files',
        graph: demoGraph('netflix', localApi('Catalog', I.spring)),
      },
      {
        name: 'Dockerized',
        description: 'API + object store mock + Redis',
        graph: demoGraph('netflix', dockerStack('Catalog API', I.spring, true, false)),
      },
      {
        name: 'Cloud',
        description: 'Global CDN + object storage + playback API',
        graph: demoGraph('netflix', cloudWeb('Playback API', I.spring, 'media')),
      },
    ],
  },
  {
    key: 'ecommerce',
    name: 'E-commerce Checkout',
    description: 'Cart, inventory, and payment consistency',
    problem:
      'Checkout must reserve inventory and charge payments without double-selling — consistency beats naive microservice splits.',
    teaches:
      'FastAPI cart/order/payment modules, per-service DBs, and strong consistency around payments.',
    stack: 'python',
    stackLabel: 'Python',
    versions: [
      {
        name: 'Local',
        description: 'Checkout monolith',
        graph: demoGraph('ecommerce', localApi('Checkout', I.fastapi)),
      },
      {
        name: 'Dockerized',
        description: 'Checkout + Postgres + Redis cart',
        graph: demoGraph('ecommerce', dockerStack('Checkout API', I.fastapi, true, false)),
      },
      {
        name: 'Cloud',
        description: 'Cloud checkout with payments + queues',
        graph: demoGraph('ecommerce', cloudWeb('Checkout API', I.fastapi, 'shop')),
      },
    ],
  },
  {
    key: 'pastebin',
    name: 'Pastebin / File Share',
    description: 'Paste storage, expiry, and downloads',
    problem:
      'Store short-lived blobs and text with expiry, while downloads stay cheap and metadata stays queryable.',
    teaches: 'FastAPI metadata vs object storage, TTL/expiry, and CDN for download-heavy traffic.',
    stack: 'python',
    stackLabel: 'Python',
    versions: [
      {
        name: 'Local',
        description: 'File on disk + API',
        graph: demoGraph('pastebin', localApi('Paste', I.fastapi)),
      },
      {
        name: 'Dockerized',
        description: 'API + Postgres metadata + volume',
        graph: demoGraph('pastebin', dockerStack('Paste API', I.fastapi, true, false)),
      },
      {
        name: 'Cloud',
        description: 'Object storage + CDN downloads',
        graph: demoGraph('pastebin', cloudWeb('Paste API', I.fastapi, 'media')),
      },
    ],
  },
  {
    key: 'public-api',
    name: 'Public API Gateway',
    description: 'Rate-limited public API with auth',
    problem:
      'Expose a public API that stays fair under abuse — auth, quotas, and rate limits before your core services feel the load.',
    teaches: 'Go middleware gateways, edge vs app rate limiting, Redis counters protecting downstream.',
    stack: 'go',
    stackLabel: 'Go',
    versions: [
      {
        name: 'Local',
        description: 'API + in-process limiter',
        graph: demoGraph('public-api', localApi('Public API', I.go)),
      },
      {
        name: 'Dockerized',
        description: 'Nginx + Go API + Redis limiter',
        graph: demoGraph('public-api', dockerStack('Public API', I.go, true, false)),
      },
      {
        name: 'Cloud',
        description: 'Edge WAF + ALB + managed cache',
        graph: demoGraph('public-api', cloudWeb('Public API', I.go, 'api')),
      },
    ],
  },
  {
    key: 'notifications',
    name: 'Notification System',
    description: 'Push, email, and SMS fan-out',
    problem:
      'Fan out notifications across channels without blocking the request that triggered them — retries and failure isolation matter.',
    teaches: 'Python Celery-style workers, sync vs async notifiers, and channel isolation.',
    stack: 'python',
    stackLabel: 'Python',
    versions: [
      {
        name: 'Local',
        description: 'Sync notifier process',
        graph: demoGraph('notifications', localApi('Notifier', I.fastapi)),
      },
      {
        name: 'Dockerized',
        description: 'API + workers + Kafka',
        graph: demoGraph('notifications', dockerStack('Notifier API', I.fastapi, true, true)),
      },
      {
        name: 'Cloud',
        description: 'Async cloud notification pipeline',
        graph: demoGraph('notifications', cloudWeb('Notifier API', I.fastapi, 'notify')),
      },
    ],
  },
  {
    key: 'agentic-support',
    name: 'Agentic Support Desk',
    description: 'Orchestrator agent with tools + human handoff',
    problem:
      'Automate tier-1 support with an orchestrator that calls CRM/KB tools safely — and escalates to a human when confidence drops.',
    teaches:
      'Agent + tool calling, guardrails/PII, memory, and handoff queues — not just CRUD microservices.',
    stack: 'agentic',
    stackLabel: 'Agentic',
    versions: [
      {
        name: 'Local',
        description: 'Orchestrator + mock tools in-process',
        graph: demoGraph('agentic-support', localApi('Orchestrator', I.fastapi)),
      },
      {
        name: 'Dockerized',
        description: 'Agent API + Redis memory + worker handoff',
        graph: demoGraph('agentic-support', dockerStack('Orchestrator API', I.fastapi, true, true)),
      },
      {
        name: 'Cloud',
        description: 'LLM gateway + queues + Multi-AZ memory',
        graph: demoGraph('agentic-support', cloudWeb('Orchestrator API', I.openai, 'agent')),
      },
    ],
  },
  {
    key: 'rag-copilot',
    name: 'RAG Knowledge Copilot',
    description: 'Ingest → embed → retrieve → grounded answers',
    problem:
      'Answer questions from your docs without hallucinating — ingest, chunk, retrieve, cite, and learn from feedback.',
    teaches:
      'RAG pipeline stages, vector retrieval vs generation, grounding guards, and an eval/feedback loop.',
    stack: 'agentic',
    stackLabel: 'Agentic',
    versions: [
      {
        name: 'Local',
        description: 'Ingest + local embeddings + answer API',
        graph: demoGraph('rag-copilot', localApi('Copilot', I.fastapi)),
      },
      {
        name: 'Dockerized',
        description: 'Ingest/chunk workers + Redis + Postgres',
        graph: demoGraph('rag-copilot', dockerStack('Copilot API', I.fastapi, true, true)),
      },
      {
        name: 'Cloud',
        description: 'Object store + vector DB + LLM gateway',
        graph: demoGraph('rag-copilot', cloudWeb('Copilot API', I.openai, 'rag')),
      },
    ],
  },
]
