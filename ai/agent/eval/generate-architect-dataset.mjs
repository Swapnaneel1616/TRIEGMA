/**
 * Generates Architect fine-tune JSONL from Triegma demo gold graphs.
 * Run: node ai/agent/eval/generate-architect-dataset.mjs
 *
 * Outputs:
 *   ai/agent/eval/datasets/architect/train.jsonl
 *   ai/agent/eval/datasets/architect/val.jsonl
 *   ai/agent/eval/datasets/architect/stats.json
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, 'datasets', 'architect')

const I = {
  spring: '/welcome-icons/springboot.svg',
  redis: '/welcome-icons/redis.svg',
  pg: '/welcome-icons/postgresql.svg',
  kafka: '/welcome-icons/kafka.svg',
  docker: '/welcome-icons/docker.svg',
  nginx: '/welcome-icons/nginx.svg',
  k8s: '/welcome-icons/kubernetes.svg',
  cloudfront: '/welcome-icons/cloudfront.svg',
  azure: '/welcome-icons/azure.svg',
  awsCloud: '/welcome-icons/aws.svg',
}

function buildGraph(nodes, edges) {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: 'service',
      position: { x: n.x, y: n.y },
      data: {
        catalogId: n.catalogId ?? n.id,
        label: n.label,
        category: n.topic ?? 'backend',
        topic: n.topic ?? 'backend',
        icon: n.icon,
        badge: n.badge,
        mono: n.mono,
      },
    })),
    edges: edges.map((e, i) => ({
      id: `e-${e.from}-${e.to}-${i}`,
      source: e.from,
      target: e.to,
      label: e.label ?? 'http',
    })),
  }
}

function localApi(name) {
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

function dockerStack(service, withCache = true, withQueue = false) {
  const nodes = [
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

function cloudWeb(service, extras = 'api') {
  const nodes = [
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

const DEMOS = [
  {
    key: 'url-shortener',
    name: 'URL Shortener',
    problem:
      'Turn long URLs into short codes that redirect fast, survive spikes, and track clicks without melting a single database.',
    teaches: 'Caching hot keys, read-heavy redirects, and growing from a local API to CDN + managed DB.',
    nfr: ['low redirect latency', 'spike tolerance', 'click analytics'],
    fr: ['create short link', 'redirect', 'track clicks'],
    versions: {
      local: { name: 'Local', graph: localApi('Shortener') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Shortener API', true, false) },
      cloud: { name: 'Cloud', graph: cloudWeb('Shortener API', 'api') },
    },
  },
  {
    key: 'uber-clone',
    name: 'Uber Clone',
    problem:
      'Match riders and drivers in near real time while location updates, surge, and payments stay consistent.',
    teaches: 'Realtime matching, queues for dispatch, and why cloud versions add Multi-AZ data + async work.',
    nfr: ['near-realtime matching', 'location update throughput', 'dispatch reliability'],
    fr: ['request ride', 'match driver', 'update location'],
    versions: {
      local: { name: 'Local', graph: localApi('Matching') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Matching API', true, true) },
      cloud: { name: 'Cloud', graph: cloudWeb('Matching API', 'rides') },
    },
  },
  {
    key: 'whatsapp',
    name: 'WhatsApp-ish',
    problem:
      'Deliver chats and presence to millions of devices with ordering, fan-out, and media that must not block the hot path.',
    teaches: 'WebSockets vs queues, presence stores, and edge delivery for chat-scale systems.',
    nfr: ['message ordering', 'presence freshness', 'fan-out scale'],
    fr: ['send message', 'presence', 'media delivery'],
    versions: {
      local: { name: 'Local', graph: localApi('Chat') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Chat API', true, true) },
      cloud: { name: 'Cloud', graph: cloudWeb('Chat API', 'chat') },
    },
  },
  {
    key: 'twitter-feed',
    name: 'Twitter / News Feed',
    problem:
      'Build personalized timelines where writes are rare but reads are enormous — fan-out on write vs read becomes a design choice.',
    teaches: 'Feed fan-out, caching timelines, and async workers for ranking / push.',
    nfr: ['read-heavy timelines', 'fan-out efficiency', 'ranking freshness'],
    fr: ['post', 'read home timeline', 'follow'],
    versions: {
      local: { name: 'Local', graph: localApi('Feed') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Feed API', true, true) },
      cloud: { name: 'Cloud', graph: cloudWeb('Feed API', 'feed') },
    },
  },
  {
    key: 'netflix',
    name: 'Netflix Lite',
    problem:
      'Serve a media catalog and stream bytes worldwide without your origin API becoming the bandwidth bottleneck.',
    teaches: 'CDN vs origin, object storage for media, and separating catalog from playback.',
    nfr: ['global playback latency', 'origin offload', 'catalog queryability'],
    fr: ['browse catalog', 'stream media', 'store objects'],
    versions: {
      local: { name: 'Local', graph: localApi('Catalog') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Catalog API', true, false) },
      cloud: { name: 'Cloud', graph: cloudWeb('Playback API', 'media') },
    },
  },
  {
    key: 'ecommerce',
    name: 'E-commerce Checkout',
    problem:
      'Checkout must reserve inventory and charge payments without double-selling — consistency beats naive microservice splits.',
    teaches:
      'Design-your-way microservices (cart, order, payment), per-service DBs, and strong consistency around payments.',
    nfr: ['strong payment consistency', 'no double-sell', 'cart durability'],
    fr: ['add to cart', 'checkout', 'charge payment'],
    versions: {
      local: { name: 'Local', graph: localApi('Checkout') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Checkout API', true, false) },
      cloud: { name: 'Cloud', graph: cloudWeb('Checkout API', 'shop') },
    },
  },
  {
    key: 'pastebin',
    name: 'Pastebin / File Share',
    problem:
      'Store short-lived blobs and text with expiry, while downloads stay cheap and metadata stays queryable.',
    teaches: 'Metadata DB vs object storage, TTL/expiry, and CDN for download-heavy traffic.',
    nfr: ['cheap downloads', 'TTL/expiry', 'metadata queries'],
    fr: ['create paste', 'download', 'expire blobs'],
    versions: {
      local: { name: 'Local', graph: localApi('Paste') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Paste API', true, false) },
      cloud: { name: 'Cloud', graph: cloudWeb('Paste API', 'media') },
    },
  },
  {
    key: 'public-api',
    name: 'Public API Gateway',
    problem:
      'Expose a public API that stays fair under abuse — auth, quotas, and rate limits before your core services feel the load.',
    teaches: 'Edge vs app rate limiting, gateways, and protecting downstream with Redis counters.',
    nfr: ['abuse resistance', 'fair quotas', 'protect origin'],
    fr: ['authenticate', 'rate limit', 'proxy to API'],
    versions: {
      local: { name: 'Local', graph: localApi('Public API') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Public API', true, false) },
      cloud: { name: 'Cloud', graph: cloudWeb('Public API', 'api') },
    },
  },
  {
    key: 'notifications',
    name: 'Notification System',
    problem:
      'Fan out notifications across channels without blocking the request that triggered them — retries and failure isolation matter.',
    teaches: 'Sync vs async notifiers, worker queues, and designing Order/Payment-style services inside the API node.',
    nfr: ['non-blocking fan-out', 'retry isolation', 'multi-channel delivery'],
    fr: ['enqueue notification', 'deliver email/push/SMS', 'retry failures'],
    versions: {
      local: { name: 'Local', graph: localApi('Notifier') },
      dockerized: { name: 'Dockerized', graph: dockerStack('Notifier API', true, true) },
      cloud: { name: 'Cloud', graph: cloudWeb('Notifier API', 'notify') },
    },
  },
]

/** System-design tradeoff bank (small, license-free teaching text) */
const TRADEOFF_BANK = {
  cache: {
    chose: 'Add a cache (Redis / ElastiCache) on the read path',
    rejected: 'Hit the primary DB on every redirect/read',
    why: 'Read-heavy workloads melt a single DB under spikes; a cache absorbs hot keys with eventual freshness tradeoffs.',
  },
  postgres: {
    chose: 'Move from SQLite/memory to Postgres',
    rejected: 'Keep an in-process store',
    why: 'Compose/cloud tiers need a durable shared store with concurrent writers; SQLite/memory does not survive multi-container restarts well.',
  },
  nginx: {
    chose: 'Put Nginx (or a reverse proxy) in front of the API',
    rejected: 'Expose the app container directly',
    why: 'A proxy terminates TLS/static, rate-limits, and decouples clients from container churn.',
  },
  compose: {
    chose: 'Run the stack under Docker Compose',
    rejected: 'Keep a single local process',
    why: 'Compose makes service boundaries and deps (DB/cache/queue) explicit before cloud orchestration.',
  },
  kafka: {
    chose: 'Introduce an async queue (Kafka / SQS)',
    rejected: 'Do fan-out or dispatch synchronously in the request path',
    why: 'Queues isolate spikes and retries; sync fan-out couples latency and failure domains.',
  },
  cdn: {
    chose: 'Add CDN / CloudFront at the edge',
    rejected: 'Serve all bytes from origin API',
    why: 'CDN offloads bandwidth and cuts global latency; origin stays for dynamic misses.',
  },
  alb: {
    chose: 'Add an L7 load balancer (ALB)',
    rejected: 'Single instance or DNS-only routing',
    why: 'ALB spreads traffic, health-checks targets, and enables safer rolling deploys.',
  },
  multiAz: {
    chose: 'Managed Multi-AZ database (Aurora/RDS)',
    rejected: 'Single-node DB without replica story',
    why: 'Cloud tiers need failure isolation; a SPOF DB fails the reliability interview bar.',
  },
  k8s: {
    chose: 'Run API on EKS/ECS',
    rejected: 'Pets / long-lived VMs only',
    why: 'Orchestration standardizes rollouts, scaling, and health — at the cost of ops complexity vs Compose.',
  },
  s3: {
    chose: 'Store blobs in object storage (S3/Blob)',
    rejected: 'Serve large files from the API disk',
    why: 'Object storage + CDN is cheaper and scales; API should own metadata, not petabytes.',
  },
  payments: {
    chose: 'Isolate payments with a strong-consistency path',
    rejected: 'Fire-and-forget payment over a best-effort queue only',
    why: 'Money paths need idempotency and clear consistency; naive async double-charges.',
  },
  dns: {
    chose: 'Add managed DNS (Route 53)',
    rejected: 'Hard-coded IPs / single hostname hack',
    why: 'DNS enables CDN/ALB indirection and failover without client redeploys.',
  },
  overengineer: {
    chose: 'Keep Local tier simple (no EKS/CloudFront)',
    rejected: 'Dump full cloud mesh onto Local',
    why: 'Tier mismatch hides the learning path Local → Docker → Cloud and over-costs early designs.',
  },
}

const EVOLVE_BRIEFS = [
  (d, from, to) =>
    `Evolve this ${d.name} board from ${from} to ${to}. Problem: ${d.problem}`,
  (d, from, to) =>
    `Upgrade ${d.name} ${from} → ${to}. Focus on: ${d.teaches}`,
  (d, from, to) =>
    `Propose architecture patches to take ${d.name} from a ${from} setup to ${to}.`,
  (d, from, to) =>
    `System design coach: improve ${d.name} toward ${to}. Current tier is ${from}. NFRs: ${d.nfr.join(', ')}.`,
  (d, from, to) =>
    `Make this ${from} ${d.name} graph production-shaped for ${to} without rewriting unrelated nodes.`,
  (d, from, to) =>
    `${d.name}: user asked to evolve ${from} into ${to}. Keep diffs minimal and catalog-grounded.`,
  (d, from, to) =>
    `Interview follow-up: show how ${d.name} grows ${from} → ${to}. Teaching point: ${d.teaches}`,
  (d, from, to) =>
    `Apply Local→Docker→Cloud story: currently ${from}, target ${to} for ${d.name}.`,
  (d, from, to) =>
    `Design help: ${d.problem} Current board is ${from}; propose ${to} patches.`,
  (d, from, to) =>
    `Evolve-only task for ${d.name}: ${from} to ${to}. Functional needs: ${d.fr.join('; ')}.`,
]

const REPAIR_BRIEFS = [
  (d, missing) =>
    `Critique/fix ${d.name}: board is missing ${missing}. Propose patches to restore a sound design.`,
  (d, missing) =>
    `${d.name} looks incomplete — no ${missing}. Add the minimum nodes/edges to fix it.`,
  (d, missing) =>
    `Heuristic failure on ${d.name}: absent ${missing}. Return graph patches with tradeoffs.`,
  (d, missing) =>
    `Repair this ${d.name} architecture. Detected gap: ${missing}. Problem context: ${d.problem}`,
  (d, missing) =>
    `Coach mode: user removed ${missing} from ${d.name}. Suggest putting the right pieces back.`,
  (d, missing) =>
    `${d.name} repair: restore ${missing} so NFRs (${d.nfr.join(', ')}) still hold.`,
]

function cloneGraph(g) {
  return structuredClone(g)
}

function edgeKey(e) {
  return `${e.source}|${e.target}|${e.label ?? ''}`
}

function nodeSignature(n) {
  return JSON.stringify({
    label: n.data?.label,
    badge: n.data?.badge,
    catalogId: n.data?.catalogId,
    topic: n.data?.topic,
    icon: n.data?.icon,
    x: n.position?.x,
    y: n.position?.y,
  })
}

function diffGraphs(from, to) {
  const patches = []
  const fromNodes = new Map(from.nodes.map((n) => [n.id, n]))
  const toNodes = new Map(to.nodes.map((n) => [n.id, n]))
  const fromEdgeKeys = new Map(from.edges.map((e) => [edgeKey(e), e]))
  const toEdgeKeys = new Map(to.edges.map((e) => [edgeKey(e), e]))

  const removedNodeIds = new Set()
  for (const id of fromNodes.keys()) {
    if (!toNodes.has(id)) {
      removedNodeIds.add(id)
      patches.push({ op: 'remove_node', nodeId: id })
    }
  }
  for (const [id, node] of toNodes) {
    if (!fromNodes.has(id)) {
      patches.push({ op: 'add_node', node: structuredClone(node) })
    } else if (nodeSignature(fromNodes.get(id)) !== nodeSignature(node)) {
      const prev = fromNodes.get(id)
      const dataPatch = {}
      for (const k of ['label', 'badge', 'catalogId', 'topic', 'category', 'icon', 'mono']) {
        if (prev.data?.[k] !== node.data?.[k]) dataPatch[k] = node.data?.[k]
      }
      const patch = { op: 'update_node', nodeId: id }
      if (Object.keys(dataPatch).length) patch.data = dataPatch
      if (prev.position?.x !== node.position?.x || prev.position?.y !== node.position?.y) {
        patch.position = { ...node.position }
      }
      patches.push(patch)
    }
  }

  for (const [key, e] of fromEdgeKeys) {
    if (toEdgeKeys.has(key)) continue
    // Incident edges are implied by remove_node — skip redundant ops
    if (removedNodeIds.has(e.source) || removedNodeIds.has(e.target)) continue
    patches.push({ op: 'remove_edge', edgeId: e.id })
  }
  for (const [key, e] of toEdgeKeys) {
    if (!fromEdgeKeys.has(key)) {
      patches.push({ op: 'add_edge', edge: structuredClone(e) })
    }
  }

  return patches
}

function applyPatches(graph, patches) {
  const g = cloneGraph(graph)
  const nodeIds = () => new Set(g.nodes.map((n) => n.id))
  const edgeIds = () => new Set(g.edges.map((e) => e.id))

  for (const p of patches) {
    if (p.op === 'remove_node') {
      if (!nodeIds().has(p.nodeId)) continue
      g.nodes = g.nodes.filter((n) => n.id !== p.nodeId)
      g.edges = g.edges.filter((e) => e.source !== p.nodeId && e.target !== p.nodeId)
    } else if (p.op === 'add_node') {
      if (nodeIds().has(p.node.id)) throw new Error(`add_node duplicate ${p.node.id}`)
      g.nodes.push(structuredClone(p.node))
    } else if (p.op === 'update_node') {
      const n = g.nodes.find((x) => x.id === p.nodeId)
      if (!n) throw new Error(`update_node missing ${p.nodeId}`)
      if (p.data) n.data = { ...n.data, ...p.data }
      if (p.position) n.position = { ...p.position }
    } else if (p.op === 'remove_edge') {
      if (!edgeIds().has(p.edgeId)) continue
      g.edges = g.edges.filter((e) => e.id !== p.edgeId)
    } else if (p.op === 'add_edge') {
      if (edgeIds().has(p.edge.id)) continue
      if (!nodeIds().has(p.edge.source) || !nodeIds().has(p.edge.target)) {
        throw new Error(`add_edge dangling ${p.edge.id}`)
      }
      g.edges.push(structuredClone(p.edge))
    } else if (p.op === 'update_edge') {
      const e = g.edges.find((x) => x.id === p.edgeId)
      if (!e) throw new Error(`update_edge missing ${p.edgeId}`)
      if (p.label !== undefined) e.label = p.label
      if (p.data) e.data = { ...e.data, ...p.data }
    } else {
      throw new Error(`unsupported op ${p.op}`)
    }
  }
  return g
}

function graphsEqual(a, b) {
  const norm = (g) => ({
    nodes: [...g.nodes]
      .map((n) => ({
        id: n.id,
        x: n.position.x,
        y: n.position.y,
        data: {
          label: n.data.label,
          badge: n.data.badge,
          catalogId: n.data.catalogId,
          topic: n.data.topic,
        },
      }))
      .sort((x, y) => x.id.localeCompare(y.id)),
    edges: [...g.edges]
      .map((e) => ({
        source: e.source,
        target: e.target,
        label: e.label ?? '',
      }))
      .sort((x, y) => edgeKey(x).localeCompare(edgeKey(y))),
  })
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b))
}

function guessTier(graph) {
  const labels = graph.nodes.map((n) => (n.data.label || '').toLowerCase()).join(' ')
  if (/cloudfront|route 53|alb|eks|aurora|elasticache/.test(labels)) return 'cloud'
  if (/docker compose|nginx|postgres|redis|kafka/.test(labels)) return 'dockerized'
  if (/sqlite|memory|local/.test(labels)) return 'local'
  return 'unspecified'
}

function summarizeGraph(graph) {
  const labels = graph.nodes.map((n) => (n.data.label || '').toLowerCase())
  const is = (re) => labels.filter((l) => re.test(l)).length
  const warnings = []
  const hasApi = graph.nodes.some((n) => /api/i.test(n.data.label || ''))
  const hasDbEdge = graph.edges.some((e) => e.label === 'sql' || e.label === 'cache')
  if (hasApi && !hasDbEdge) warnings.push('API_NO_DATASTORE')
  if (guessTier(graph) === 'cloud' && !labels.some((l) => /aurora|rds|multi-az|replica/.test(l))) {
    warnings.push('SPOF_DB')
  }
  if (
    labels.some((l) => /shortener|feed|redirect/.test(l)) &&
    !labels.some((l) => /redis|cache|elasticache/.test(l))
  ) {
    warnings.push('NO_CACHE_READ_HEAVY')
  }

  return {
    tierGuess: guessTier(graph),
    nodes: graph.nodes.map((n) => ({
      id: n.id,
      label: n.data.label,
      topic: n.data.topic,
      catalogId: n.data.catalogId,
      badge: n.data.badge,
      hasInternals: Boolean(n.data.internals?.designed),
    })),
    edges: graph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      kind: String(e.label ?? 'generic'),
    })),
    stats: {
      nodeCount: graph.nodes.length,
      edgeCount: graph.edges.length,
      cacheCount: is(/redis|cache|elasticache/),
      queueCount: is(/kafka|sqs|queue/),
      dbCount: is(/postgres|sqlite|aurora|rds|mongo|dynamo|db/),
      apiCount: is(/api/),
    },
    warnings,
  }
}

function removeNodes(graph, ids) {
  const idSet = new Set(ids)
  const g = cloneGraph(graph)
  g.nodes = g.nodes.filter((n) => !idSet.has(n.id))
  g.edges = g.edges.filter((e) => !idSet.has(e.source) && !idSet.has(e.target))
  // If we remove proxy, reconnect client→api if both remain and no path
  if (idSet.has('proxy') && g.nodes.some((n) => n.id === 'client') && g.nodes.some((n) => n.id === 'api')) {
    const hasClientApi = g.edges.some((e) => e.source === 'client' && e.target === 'api')
    if (!hasClientApi) {
      g.edges.push({
        id: `e-client-api-repair`,
        source: 'client',
        target: 'api',
        label: 'http',
      })
    }
  }
  // Cloud: if remove dns/cdn/alb, ensure client can reach api
  if (
    (idSet.has('dns') || idSet.has('cdn') || idSet.has('alb')) &&
    g.nodes.some((n) => n.id === 'client') &&
    g.nodes.some((n) => n.id === 'api')
  ) {
    const reaches = g.edges.some((e) => e.source === 'client' && e.target === 'api')
    if (!reaches) {
      g.edges.push({
        id: 'e-client-api-bypass',
        source: 'client',
        target: 'api',
        label: 'http',
      })
    }
  }
  return g
}

function tradeoffsForPatches(patches, demo) {
  const text = JSON.stringify(patches).toLowerCase()
  const out = []
  const add = (key) => {
    if (TRADEOFF_BANK[key] && !out.find((t) => t.chose === TRADEOFF_BANK[key].chose)) {
      out.push({ ...TRADEOFF_BANK[key] })
    }
  }
  if (/redis|elasticache|"cache"/.test(text)) add('cache')
  if (/postgres|aurora/.test(text)) add('postgres')
  if (/nginx|proxy/.test(text)) add('nginx')
  if (/docker compose|docker/.test(text)) add('compose')
  if (/kafka|sqs|queue/.test(text)) add('kafka')
  if (/cloudfront|cdn/.test(text)) add('cdn')
  if (/"alb"|alb/.test(text)) add('alb')
  if (/multi-az|aurora/.test(text)) add('multiAz')
  if (/eks|ecs|k8s/.test(text)) add('k8s')
  if (/s3|blob/.test(text)) add('s3')
  if (/payment/.test(text)) add('payments')
  if (/route 53|dns/.test(text)) add('dns')
  if (!out.length) {
    out.push({
      chose: `Target the next tier for ${demo.name}`,
      rejected: 'Big-bang rewrite of the whole canvas',
      why: demo.teaches,
    })
  }
  return out.slice(0, 4)
}

function rationaleFor(demo, mode, fromTier, toTier, removed) {
  const lines = [
    demo.teaches,
    `Mode=${mode}; move awareness from ${fromTier} toward ${toTier}.`,
    `Problem framing: ${demo.problem}`,
  ]
  if (removed?.length) {
    lines.push(`Repair focus: restore ${removed.join(', ')} with correct edge kinds.`)
  }
  if (toTier === 'dockerized') {
    lines.push(
      'Docker tier should show process isolation (Compose), a real DB, and usually a cache or queue — not cloud mesh yet.',
    )
  }
  if (toTier === 'cloud') {
    lines.push(
      'Cloud tier should show edge (DNS/CDN), LB, managed data, and orchestration; call out Multi-AZ / async where relevant.',
    )
  }
  return lines
}

function makeId(parts) {
  return createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16)
}

function buildExample({
  demo,
  mode,
  fromTier,
  toTier,
  inputGraph,
  targetGraph,
  patches,
  briefText,
  paraphraseIndex,
  source,
  removedNodeIds,
  basedOnVersionId,
}) {
  if (!patches.length) return null
  // Validate patches reach target (for evolve/full repair). Partial repairs validate apply only.
  try {
    const applied = applyPatches(inputGraph, patches)
    if (source !== 'partial_repair' && !graphsEqual(applied, targetGraph)) {
      // Allow soft equality failure only if still valid apply — still keep if apply works
      // Prefer strict for gold evolve
      if (source === 'evolve_gold' || source === 'repair') {
        // try to still accept if node/edge sets match ignoring positions slightly — already strict
        return null
      }
    }
  } catch {
    return null
  }

  const proposalId = `prop_${makeId([demo.key, mode, fromTier, toTier, String(paraphraseIndex), (removedNodeIds || []).join(',')])}`
  const digest = summarizeGraph(inputGraph)
  const tradeoffs = tradeoffsForPatches(patches, demo)

  return {
    id: `ex_${makeId([proposalId, briefText.slice(0, 40)])}`,
    mode,
    demoKey: demo.key,
    fromTier,
    toTier,
    brief: {
      problemStatement: briefText,
      functionalRequirements: [...demo.fr],
      nonFunctionalRequirements: [...demo.nfr],
      constraints: [
        `Respect target tier: ${toTier}`,
        'Prefer catalog-like named services over vague Custom Service',
        'Diffs only — do not regenerate unrelated nodes',
      ],
      targetTier: toTier,
      ...(mode === 'evolve'
        ? {
            evolveFrom: fromTier === 'broken' ? undefined : fromTier,
            evolveTo: toTier,
          }
        : {}),
      assumptions: [
        'Traffic and scale inferred from demo NFRs',
        'Single-region unless cloud Multi-AZ badge implies HA',
      ],
    },
    digest,
    inputGraph: cloneGraph(inputGraph),
    proposal: {
      proposalId,
      summary:
        mode === 'evolve'
          ? `Evolve ${demo.name} from ${fromTier} to ${toTier}`
          : `Repair ${demo.name}: restore ${(removedNodeIds || []).join(', ') || 'missing pieces'}`,
      rationale: rationaleFor(demo, mode, fromTier, toTier, removedNodeIds),
      tradeoffs,
      patches,
      newVersionSuggestion: {
        name: mode === 'evolve' ? `${targetTierLabel(toTier)} (AI)` : `Repaired ${toTier} (AI)`,
        description: briefText.slice(0, 180),
        basedOnVersionId: basedOnVersionId || `${demo.key}-${fromTier}`,
      },
      risksCalledOut: digest.warnings.length
        ? digest.warnings.map((w) => `Input warning: ${w}`)
        : [`Validate edge kinds after apply for ${demo.key}`],
      alignmentToBrief: [
        `Addresses: ${demo.teaches}`,
        `NFRs considered: ${demo.nfr.join(', ')}`,
      ],
    },
    meta: {
      source,
      removedNodeIds,
      paraphraseIndex,
    },
  }
}

function targetTierLabel(t) {
  if (t === 'dockerized') return 'Dockerized'
  if (t === 'cloud') return 'Cloud'
  return 'Local'
}

function combinations(arr, k) {
  if (k === 0) return [[]]
  if (arr.length < k) return []
  const out = []
  const helper = (start, combo) => {
    if (combo.length === k) {
      out.push([...combo])
      return
    }
    for (let i = start; i < arr.length; i++) {
      combo.push(arr[i])
      helper(i + 1, combo)
      combo.pop()
    }
  }
  helper(0, [])
  return out
}

function removableIds(graph) {
  const protectedIds = new Set(['client', 'api'])
  return graph.nodes.map((n) => n.id).filter((id) => !protectedIds.has(id))
}

function main() {
  fs.mkdirSync(outDir, { recursive: true })
  const examples = []
  let skipped = 0

  for (const demo of DEMOS) {
    const tiers = ['local', 'dockerized', 'cloud']
    // --- Evolve gold pairs ---
    for (let i = 0; i < tiers.length - 1; i++) {
      const fromTier = tiers[i]
      const toTier = tiers[i + 1]
      const fromG = demo.versions[fromTier].graph
      const toG = demo.versions[toTier].graph
      const patches = diffGraphs(fromG, toG)
      for (let p = 0; p < EVOLVE_BRIEFS.length; p++) {
        const briefText = EVOLVE_BRIEFS[p](demo, fromTier, toTier)
        const ex = buildExample({
          demo,
          mode: 'evolve',
          fromTier,
          toTier,
          inputGraph: fromG,
          targetGraph: toG,
          patches,
          briefText,
          paraphraseIndex: p,
          source: 'evolve_gold',
          basedOnVersionId: `${demo.key}-${fromTier}`,
        })
        if (ex) examples.push(ex)
        else skipped++
      }
    }

    // --- Full repairs: remove node subsets from docker & cloud gold ---
    for (const tier of ['dockerized', 'cloud']) {
      const gold = demo.versions[tier].graph
      const candidates = removableIds(gold)
      const subsets = [
        ...combinations(candidates, 1),
        ...combinations(candidates, 2),
        ...combinations(candidates, 3).slice(0, 24), // cap 3-way combos per demo/tier
      ]
      for (const removed of subsets) {
        const broken = removeNodes(gold, removed)
        const patches = diffGraphs(broken, gold)
        const missingLabel = removed
          .map((id) => gold.nodes.find((n) => n.id === id)?.data.label || id)
          .join(', ')
        for (let p = 0; p < REPAIR_BRIEFS.length; p++) {
          const briefText = REPAIR_BRIEFS[p](demo, missingLabel)
          const ex = buildExample({
            demo,
            mode: p % 2 === 0 ? 'critique' : 'evolve',
            fromTier: 'broken',
            toTier: tier,
            inputGraph: broken,
            targetGraph: gold,
            patches,
            briefText,
            paraphraseIndex: p,
            source: 'repair',
            removedNodeIds: removed,
            basedOnVersionId: `${demo.key}-${tier}`,
          })
          if (ex) examples.push(ex)
          else skipped++
        }
      }
    }

    // --- Partial repairs: restore only one concern (single add cluster) ---
    for (const tier of ['dockerized', 'cloud']) {
      const gold = demo.versions[tier].graph
      for (const id of removableIds(gold)) {
        const broken = removeNodes(gold, [id])
        const patches = diffGraphs(broken, gold)
        // Keep only patches that mention this id (node + incident edges)
        const filtered = patches.filter((p) => {
          if (p.op === 'add_node') return p.node.id === id
          if (p.op === 'add_edge') return p.edge.source === id || p.edge.target === id
          if (p.op === 'remove_edge') return true // may remove bypass edges
          if (p.op === 'update_node') return p.nodeId === id
          return false
        })
        // For partial: include remove of bypass edges introduced by removeNodes
        const bypassRemoves = patches.filter(
          (p) =>
            p.op === 'remove_edge' &&
            (p.edgeId.includes('bypass') || p.edgeId.includes('repair')),
        )
        const partialPatches = [...new Map([...filtered, ...bypassRemoves].map((p) => [JSON.stringify(p), p])).values()]
        if (!partialPatches.some((p) => p.op === 'add_node')) continue

        const label = gold.nodes.find((n) => n.id === id)?.data.label || id
        for (let p = 0; p < 3; p++) {
          const briefText = REPAIR_BRIEFS[p](demo, label)
          // Validate partial apply is legal (may not equal gold if only one node restored from multi-remove — here single remove so should equal)
          const ex = buildExample({
            demo,
            mode: 'critique',
            fromTier: 'broken',
            toTier: tier,
            inputGraph: broken,
            targetGraph: gold,
            patches: partialPatches.length ? partialPatches : patches,
            briefText,
            paraphraseIndex: p,
            source: 'partial_repair',
            removedNodeIds: [id],
            basedOnVersionId: `${demo.key}-${tier}`,
          })
          if (ex) examples.push(ex)
          else skipped++
        }
      }
    }
  }

  // Deduplicate by id
  const byId = new Map()
  for (const ex of examples) byId.set(ex.id, ex)
  let unique = [...byId.values()]

  // Stable shuffle by id hash for split
  unique.sort((a, b) => a.id.localeCompare(b.id))
  const val = []
  const train = []
  for (const ex of unique) {
    const hex = ex.id.replace(/^ex_/, '').slice(0, 2)
    const bucket = Number.parseInt(hex, 16) % 10
    if (bucket === 0) val.push(ex)
    else train.push(ex)
  }

  const trainPath = path.join(outDir, 'train.jsonl')
  const valPath = path.join(outDir, 'val.jsonl')
  fs.writeFileSync(trainPath, train.map((e) => JSON.stringify(e)).join('\n') + '\n')
  fs.writeFileSync(valPath, val.map((e) => JSON.stringify(e)).join('\n') + '\n')

  const stats = {
    generatedAt: new Date().toISOString(),
    totalUnique: unique.length,
    train: train.length,
    val: val.length,
    skippedInvalid: skipped,
    bySource: countBy(unique, (e) => e.meta.source),
    byMode: countBy(unique, (e) => e.mode),
    byDemo: countBy(unique, (e) => e.demoKey),
    byToTier: countBy(unique, (e) => e.toTier),
    avgPatches: avg(unique.map((e) => e.proposal.patches.length)),
    paths: { train: trainPath, val: valPath },
  }
  fs.writeFileSync(path.join(outDir, 'stats.json'), JSON.stringify(stats, null, 2))

  // Compact SFT chat format for common trainers (messages)
  const sftTrain = train.map(toSftRow)
  const sftVal = val.map(toSftRow)
  fs.writeFileSync(
    path.join(outDir, 'train.sft.jsonl'),
    sftTrain.map((e) => JSON.stringify(e)).join('\n') + '\n',
  )
  fs.writeFileSync(
    path.join(outDir, 'val.sft.jsonl'),
    sftVal.map((e) => JSON.stringify(e)).join('\n') + '\n',
  )

  console.log(JSON.stringify(stats, null, 2))
}

function toSftRow(ex) {
  const user = {
    mode: ex.mode,
    brief: ex.brief,
    digest: ex.digest,
    // compact graph for context
    nodes: ex.inputGraph.nodes.map((n) => ({
      id: n.id,
      label: n.data.label,
      topic: n.data.topic,
      badge: n.data.badge,
      catalogId: n.data.catalogId,
      position: n.position,
    })),
    edges: ex.inputGraph.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
    })),
    instruction:
      'Return ONLY valid JSON for ArchitectProposal: summary, rationale, tradeoffs, patches, risksCalledOut, alignmentToBrief, optional newVersionSuggestion. Prefer GraphPatch ops. Do not invent node ids that conflict.',
  }
  return {
    id: ex.id,
    messages: [
      {
        role: 'system',
        content:
          'You are Triegma Architect. Propose GraphPatch ops grounded in the board. Include concrete tradeoffs (chose/rejected/why). Never silently assume apply.',
      },
      { role: 'user', content: JSON.stringify(user) },
      { role: 'assistant', content: JSON.stringify(ex.proposal) },
    ],
  }
}

function countBy(arr, fn) {
  const o = {}
  for (const x of arr) {
    const k = fn(x)
    o[k] = (o[k] || 0) + 1
  }
  return o
}

function avg(nums) {
  if (!nums.length) return 0
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100
}

main()
