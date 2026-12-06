import type { ArchitectureGraph } from '@triegma/shared'
import { attachDemoLld } from './demoLlds'
import { buildGraph, I, type NodeSpec } from './graphKit'

/** Bump when demo graphs / LLDs change so localStorage demos refresh */
export const DEMO_REVISION = 4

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
  versions: Array<{ name: string; description: string; graph: ArchitectureGraph }>
}

function localApi(name: string): ArchitectureGraph {
  return buildGraph(
    [
      { id: 'client', label: 'Client', x: 40, y: 160, topic: 'frontend', mono: true },
      {
        id: 'api',
        label: `${name} API`,
        x: 260,
        y: 160,
        icon: I.spring,
        mono: true,
        topic: 'backend',
        badge: 'local',
      },
      {
        id: 'db',
        label: 'SQLite / Memory',
        x: 500,
        y: 160,
        icon: I.pg,
        mono: true,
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

function dockerStack(service: string, withCache = true, withQueue = false): ArchitectureGraph {
  const nodes: NodeSpec[] = [
    { id: 'client', label: 'Client', x: 40, y: 180, topic: 'frontend', mono: true },
    {
      id: 'proxy',
      label: 'Nginx',
      x: 220,
      y: 180,
      icon: I.nginx,
      mono: true,
      topic: 'backend',
      badge: 'proxy',
    },
    {
      id: 'api',
      label: service,
      x: 420,
      y: 180,
      icon: I.spring,
      mono: true,
      topic: 'backend',
      badge: 'container',
    },
    { id: 'db', label: 'Postgres', x: 640, y: 100, icon: I.pg, mono: true, topic: 'backend' },
    {
      id: 'docker',
      label: 'Docker Compose',
      x: 420,
      y: 340,
      icon: I.docker,
      mono: true,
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
      mono: true,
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
      mono: true,
      topic: 'backend',
    })
    edges.push({ from: 'api', to: 'queue', label: 'async' })
  }
  return buildGraph(nodes, edges)
}

function cloudWeb(
  service: string,
  extras: 'rides' | 'feed' | 'media' | 'chat' | 'shop' | 'notify' | 'api' = 'api',
): ArchitectureGraph {
  const nodes: NodeSpec[] = [
    { id: 'client', label: 'Client', x: 40, y: 200, topic: 'frontend', mono: true },
    { id: 'dns', label: 'Route 53', x: 200, y: 80, icon: I.awsCloud, topic: 'frontend' },
    { id: 'cdn', label: 'CloudFront', x: 200, y: 200, icon: I.cloudfront, topic: 'frontend' },
    { id: 'alb', label: 'ALB', x: 380, y: 200, icon: I.awsCloud, topic: 'backend', badge: 'L7' },
    { id: 'api', label: service, x: 560, y: 200, icon: I.spring, mono: true, topic: 'backend' },
    {
      id: 'cache',
      label: 'ElastiCache',
      x: 760,
      y: 80,
      icon: I.redis,
      mono: true,
      topic: 'backend',
    },
    {
      id: 'db',
      label: 'Aurora / RDS',
      x: 760,
      y: 200,
      icon: I.pg,
      mono: true,
      topic: 'backend',
      badge: 'Multi-AZ',
    },
    {
      id: 'k8s',
      label: 'EKS / ECS',
      x: 560,
      y: 360,
      icon: I.k8s,
      mono: true,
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

  if (extras === 'rides' || extras === 'feed' || extras === 'chat' || extras === 'notify') {
    nodes.push({
      id: 'queue',
      label: 'SQS / Kafka',
      x: 760,
      y: 340,
      icon: I.kafka,
      mono: true,
      topic: 'backend',
    })
    edges.push({ from: 'api', to: 'queue', label: 'async' })
  }
  if (extras === 'media') {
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

  return buildGraph(nodes, edges)
}

export const DEMO_DEFINITIONS: DemoDefinition[] = [
  {
    key: 'url-shortener',
    name: 'URL Shortener',
    description: 'Short links, redirects, and click analytics',
    problem:
      'Turn long URLs into short codes that redirect fast, survive spikes, and track clicks without melting a single database.',
    teaches: 'Caching hot keys, read-heavy redirects, and growing from a local API to CDN + managed DB.',
    versions: [
      {
        name: 'Local',
        description: 'Single process + local store — no Docker',
        graph: demoGraph('url-shortener', localApi('Shortener')),
      },
      {
        name: 'Dockerized',
        description: 'Nginx + API + Postgres + Redis via Compose',
        graph: demoGraph('url-shortener', dockerStack('Shortener API', true, false)),
      },
      {
        name: 'Cloud',
        description: 'DNS, CDN, ALB, managed DB/cache, containers',
        graph: demoGraph('url-shortener', cloudWeb('Shortener API', 'api')),
      },
    ],
  },
  {
    key: 'uber-clone',
    name: 'Uber Clone',
    description: 'Ride matching, realtime location, payments sketch',
    problem:
      'Match riders and drivers in near real time while location updates, surge, and payments stay consistent.',
    teaches: 'Realtime matching, queues for dispatch, and why cloud versions add Multi-AZ data + async work.',
    versions: [
      {
        name: 'Local',
        description: 'Monolith matching + in-memory state',
        graph: demoGraph('uber-clone', localApi('Matching')),
      },
      {
        name: 'Dockerized',
        description: 'Services + Redis + Postgres + Kafka locally',
        graph: demoGraph('uber-clone', dockerStack('Matching API', true, true)),
      },
      {
        name: 'Cloud',
        description: 'Multi-AZ cloud with queues for dispatch',
        graph: demoGraph('uber-clone', cloudWeb('Matching API', 'rides')),
      },
    ],
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp-ish',
    description: 'Messaging, presence, and media fan-out',
    problem:
      'Deliver chats and presence to millions of devices with ordering, fan-out, and media that must not block the hot path.',
    teaches: 'WebSockets vs queues, presence stores, and edge delivery for chat-scale systems.',
    versions: [
      {
        name: 'Local',
        description: 'WebSocket server + memory',
        graph: demoGraph('whatsapp', localApi('Chat')),
      },
      {
        name: 'Dockerized',
        description: 'Chat API + Redis presence + Postgres',
        graph: demoGraph('whatsapp', dockerStack('Chat API', true, true)),
      },
      {
        name: 'Cloud',
        description: 'Edge + realtime services + async fan-out',
        graph: demoGraph('whatsapp', cloudWeb('Chat API', 'chat')),
      },
    ],
  },
  {
    key: 'twitter-feed',
    name: 'Twitter / News Feed',
    description: 'Timelines, fan-out, and ranking sketch',
    problem:
      'Build personalized timelines where writes are rare but reads are enormous — fan-out on write vs read becomes a design choice.',
    teaches: 'Feed fan-out, caching timelines, and async workers for ranking / push.',
    versions: [
      {
        name: 'Local',
        description: 'Single feed API',
        graph: demoGraph('twitter-feed', localApi('Feed')),
      },
      {
        name: 'Dockerized',
        description: 'Feed + cache + queue workers',
        graph: demoGraph('twitter-feed', dockerStack('Feed API', true, true)),
      },
      {
        name: 'Cloud',
        description: 'CDN + timeline services + async fan-out',
        graph: demoGraph('twitter-feed', cloudWeb('Feed API', 'feed')),
      },
    ],
  },
  {
    key: 'netflix',
    name: 'Netflix Lite',
    description: 'Catalog, CDN, and streaming path',
    problem:
      'Serve a media catalog and stream bytes worldwide without your origin API becoming the bandwidth bottleneck.',
    teaches: 'CDN vs origin, object storage for media, and separating catalog from playback.',
    versions: [
      {
        name: 'Local',
        description: 'Catalog API + local files',
        graph: demoGraph('netflix', localApi('Catalog')),
      },
      {
        name: 'Dockerized',
        description: 'API + object store mock + Redis',
        graph: demoGraph('netflix', dockerStack('Catalog API', true, false)),
      },
      {
        name: 'Cloud',
        description: 'Global CDN + object storage + playback API',
        graph: demoGraph('netflix', cloudWeb('Playback API', 'media')),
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
      'Design-your-way microservices (cart, order, payment), per-service DBs, and strong consistency around payments.',
    versions: [
      {
        name: 'Local',
        description: 'Checkout monolith',
        graph: demoGraph('ecommerce', localApi('Checkout')),
      },
      {
        name: 'Dockerized',
        description: 'Checkout + Postgres + Redis cart',
        graph: demoGraph('ecommerce', dockerStack('Checkout API', true, false)),
      },
      {
        name: 'Cloud',
        description: 'Cloud checkout with payments + queues',
        graph: demoGraph('ecommerce', cloudWeb('Checkout API', 'shop')),
      },
    ],
  },
  {
    key: 'pastebin',
    name: 'Pastebin / File Share',
    description: 'Paste storage, expiry, and downloads',
    problem:
      'Store short-lived blobs and text with expiry, while downloads stay cheap and metadata stays queryable.',
    teaches: 'Metadata DB vs object storage, TTL/expiry, and CDN for download-heavy traffic.',
    versions: [
      {
        name: 'Local',
        description: 'File on disk + API',
        graph: demoGraph('pastebin', localApi('Paste')),
      },
      {
        name: 'Dockerized',
        description: 'API + Postgres metadata + volume',
        graph: demoGraph('pastebin', dockerStack('Paste API', true, false)),
      },
      {
        name: 'Cloud',
        description: 'Object storage + CDN downloads',
        graph: demoGraph('pastebin', cloudWeb('Paste API', 'media')),
      },
    ],
  },
  {
    key: 'public-api',
    name: 'Public API Gateway',
    description: 'Rate-limited public API with auth',
    problem:
      'Expose a public API that stays fair under abuse — auth, quotas, and rate limits before your core services feel the load.',
    teaches: 'Edge vs app rate limiting, gateways, and protecting downstream with Redis counters.',
    versions: [
      {
        name: 'Local',
        description: 'API + in-process limiter',
        graph: demoGraph('public-api', localApi('Public API')),
      },
      {
        name: 'Dockerized',
        description: 'Nginx + API + Redis limiter',
        graph: demoGraph('public-api', dockerStack('Public API', true, false)),
      },
      {
        name: 'Cloud',
        description: 'Edge WAF + ALB + managed cache',
        graph: demoGraph('public-api', cloudWeb('Public API', 'api')),
      },
    ],
  },
  {
    key: 'notifications',
    name: 'Notification System',
    description: 'Push, email, and SMS fan-out',
    problem:
      'Fan out notifications across channels without blocking the request that triggered them — retries and failure isolation matter.',
    teaches: 'Sync vs async notifiers, worker queues, and designing Order/Payment-style services inside the API node.',
    versions: [
      {
        name: 'Local',
        description: 'Sync notifier process',
        graph: demoGraph('notifications', localApi('Notifier')),
      },
      {
        name: 'Dockerized',
        description: 'API + workers + Kafka',
        graph: demoGraph('notifications', dockerStack('Notifier API', true, true)),
      },
      {
        name: 'Cloud',
        description: 'Async cloud notification pipeline',
        graph: demoGraph('notifications', cloudWeb('Notifier API', 'notify')),
      },
    ],
  },
]
