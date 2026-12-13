/**
 * Generates Architect fine-tune JSONL from Triegma-style gold graphs.
 * Target: ~150k+ unique train+val examples (GraphPatch / ArchitectProposal).
 *
 * Run: node ai/agent/eval/generate-architect-dataset.mjs
 *
 * Env:
 *   ARCHITECT_TARGET=160000   soft unique-count target (default 160000)
 *   ARCHITECT_QUICK=1         small smoke set
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, 'datasets', 'architect')
const QUICK = process.env.ARCHITECT_QUICK === '1'
const TARGET = Number(process.env.ARCHITECT_TARGET || (QUICK ? 800 : 160000))

const I = {
  spring: '/welcome-icons/springboot.svg',
  go: '/welcome-icons/go.svg',
  python: '/welcome-icons/python.svg',
  nest: '/welcome-icons/nestjs.svg',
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

// Icons: only catalog SVGs that exist under client/public/welcome-icons
const STACKS = [
  { key: 'spring', label: 'Spring', icon: I.spring },
  { key: 'go', label: 'Go', icon: I.spring },
  { key: 'python', label: 'Python', icon: I.spring },
  { key: 'nest', label: 'NestJS', icon: I.spring },
]

/** Product bank: original demos + awesome-system-design coverage */
const PRODUCTS = [
  { key: 'url-shortener', name: 'URL Shortener', extras: 'api', cache: true, queue: false,
    problem: 'Turn long URLs into short codes that redirect fast, survive spikes, and track clicks.',
    teaches: 'Caching hot keys, read-heavy redirects, Local→Docker→Cloud with CDN + managed DB.',
    nfr: ['low redirect latency', 'spike tolerance', 'click analytics'],
    fr: ['create short link', 'redirect', 'track clicks'] },
  { key: 'uber-clone', name: 'Uber Clone', extras: 'rides', cache: true, queue: true,
    problem: 'Match riders and drivers in near real time while location, surge, and payments stay consistent.',
    teaches: 'Realtime matching, dispatch queues, Multi-AZ data + async work in cloud.',
    nfr: ['near-realtime matching', 'location throughput', 'dispatch reliability'],
    fr: ['request ride', 'match driver', 'update location'] },
  { key: 'whatsapp', name: 'WhatsApp-ish Messenger', extras: 'chat', cache: true, queue: true,
    problem: 'Deliver chats and presence at scale with ordering and media off the hot path.',
    teaches: 'WebSockets vs queues, presence stores, edge delivery for chat-scale systems.',
    nfr: ['message ordering', 'presence freshness', 'fan-out scale'],
    fr: ['send message', 'presence', 'media delivery'] },
  { key: 'twitter-feed', name: 'News Feed', extras: 'feed', cache: true, queue: true,
    problem: 'Personalized timelines where writes are rare but reads are enormous.',
    teaches: 'Feed fan-out, timeline caches, async ranking workers.',
    nfr: ['read-heavy timelines', 'fan-out efficiency', 'ranking freshness'],
    fr: ['post', 'read home timeline', 'follow'] },
  { key: 'netflix', name: 'Netflix Lite', extras: 'media', cache: true, queue: false,
    problem: 'Serve catalog and stream media worldwide without origin becoming the bottleneck.',
    teaches: 'CDN vs origin, object storage for media, catalog vs playback split.',
    nfr: ['global playback latency', 'origin offload', 'catalog queryability'],
    fr: ['browse catalog', 'stream media', 'store objects'] },
  { key: 'ecommerce', name: 'E-commerce Checkout', extras: 'shop', cache: true, queue: false,
    problem: 'Checkout must reserve inventory and charge without double-selling.',
    teaches: 'Cart/order/payment boundaries, per-service DBs, strong consistency on money.',
    nfr: ['strong payment consistency', 'no double-sell', 'cart durability'],
    fr: ['add to cart', 'checkout', 'charge payment'] },
  { key: 'pastebin', name: 'Pastebin / File Share', extras: 'media', cache: true, queue: false,
    problem: 'Store short-lived blobs with expiry; downloads stay cheap and metadata queryable.',
    teaches: 'Metadata DB vs object storage, TTL, CDN for download-heavy traffic.',
    nfr: ['cheap downloads', 'TTL/expiry', 'metadata queries'],
    fr: ['create paste', 'download', 'expire blobs'] },
  { key: 'public-api', name: 'Public API Gateway', extras: 'api', cache: true, queue: false,
    problem: 'Expose a public API that stays fair under abuse — auth and quotas first.',
    teaches: 'Edge vs app rate limiting, gateways, Redis counters protecting origin.',
    nfr: ['abuse resistance', 'fair quotas', 'protect origin'],
    fr: ['authenticate', 'rate limit', 'proxy to API'] },
  { key: 'notifications', name: 'Notification System', extras: 'notify', cache: true, queue: true,
    problem: 'Fan out notifications without blocking the triggering request.',
    teaches: 'Async notifiers, worker queues, retry isolation across channels.',
    nfr: ['non-blocking fan-out', 'retry isolation', 'multi-channel delivery'],
    fr: ['enqueue notification', 'deliver email/push/SMS', 'retry failures'] },
  { key: 'youtube', name: 'YouTube Lite', extras: 'media', cache: true, queue: true,
    problem: 'Upload, process, and stream video with global viewers and spikey popularity.',
    teaches: 'Transcoding pipelines, CDN, object storage, async processing.',
    nfr: ['upload durability', 'playback latency', 'transcode throughput'],
    fr: ['upload video', 'transcode', 'stream playback'] },
  { key: 'instagram', name: 'Instagram Lite', extras: 'feed', cache: true, queue: true,
    problem: 'Photo/social feed with follows, media, and read-heavy timelines.',
    teaches: 'Media CDN, feed caches, async fan-out.',
    nfr: ['feed freshness', 'media CDN hit rate', 'write amplification control'],
    fr: ['post photo', 'follow', 'read feed'] },
  { key: 'dropbox', name: 'Dropbox Lite', extras: 'media', cache: true, queue: true,
    problem: 'Sync files across devices with dedupe, versioning, and large objects.',
    teaches: 'Chunked upload, object storage, metadata index, sync workers.',
    nfr: ['sync consistency', 'large-file support', 'dedupe savings'],
    fr: ['upload file', 'sync devices', 'share link'] },
  { key: 'ticketmaster', name: 'Ticketmaster Lite', extras: 'shop', cache: true, queue: true,
    problem: 'Sell scarce seats under flash-sale load without overselling.',
    teaches: 'Inventory locks, queues for checkout, strong consistency on seats.',
    nfr: ['no oversell', 'flash-sale throughput', 'fair ordering'],
    fr: ['browse events', 'hold seat', 'checkout ticket'] },
  { key: 'rate-limiter', name: 'Rate Limiter Service', extras: 'api', cache: true, queue: false,
    problem: 'Enforce fair quotas across tenants with low latency decisions.',
    teaches: 'Token bucket / sliding window in Redis, gateway placement.',
    nfr: ['decision latency', 'accuracy under skew', 'multi-tenant isolation'],
    fr: ['check limit', 'consume quota', 'configure rules'] },
  { key: 'web-crawler', name: 'Web Crawler', extras: 'feed', cache: true, queue: true,
    problem: 'Crawl the web politely, store documents, and build a reverse index.',
    teaches: 'URL frontier queues, politeness, storage tiers, indexers.',
    nfr: ['politeness', 'crawl throughput', 'index freshness'],
    fr: ['enqueue URL', 'fetch page', 'index document'] },
  { key: 'distributed-cache', name: 'Distributed Cache', extras: 'api', cache: true, queue: false,
    problem: 'Provide a shared low-latency cache with eviction and replication.',
    teaches: 'Sharding, replication, TTL, hot-key protection.',
    nfr: ['p99 latency', 'hit rate', 'availability'],
    fr: ['get', 'set', 'invalidate'] },
  { key: 'payment-system', name: 'Payment System', extras: 'shop', cache: true, queue: true,
    problem: 'Move money with idempotency, ledgers, and clear failure modes.',
    teaches: 'Idempotency keys, ledger DB, outbox, strong consistency paths.',
    nfr: ['exactly-once money', 'auditability', 'fraud controls'],
    fr: ['authorize', 'capture', 'refund'] },
  { key: 'metrics-monitoring', name: 'Metrics Monitoring', extras: 'notify', cache: true, queue: true,
    problem: 'Ingest high-cardinality metrics and alert without drowning storage.',
    teaches: 'Time-series storage, downsampling, alert workers.',
    nfr: ['ingest QPS', 'query latency', 'alert freshness'],
    fr: ['ingest metric', 'query range', 'fire alert'] },
  { key: 'logging-system', name: 'Logging System', extras: 'notify', cache: false, queue: true,
    problem: 'Collect, index, and search logs from thousands of services.',
    teaches: 'Agents → queue → indexer → object/cold storage.',
    nfr: ['ingest durability', 'search latency', 'retention cost'],
    fr: ['ship logs', 'index', 'search'] },
  { key: 'job-scheduler', name: 'Job Scheduler', extras: 'notify', cache: true, queue: true,
    problem: 'Schedule and run delayed/cron jobs reliably at scale.',
    teaches: 'Durable queues, leases, retries, idempotent workers.',
    nfr: ['schedule accuracy', 'at-least-once delivery', 'worker scale'],
    fr: ['enqueue job', 'lease work', 'ack/retry'] },
  { key: 'chat-gpt-gateway', name: 'LLM API Gateway', extras: 'api', cache: true, queue: true,
    problem: 'Front LLM inference with auth, quotas, caching, and fallbacks.',
    teaches: 'Gateway patterns, semantic cache, queueing for GPU capacity.',
    nfr: ['p99 latency', 'cost control', 'fair quotas'],
    fr: ['authenticate', 'route model', 'stream tokens'] },
  { key: 'google-docs', name: 'Collaborative Docs', extras: 'chat', cache: true, queue: true,
    problem: 'Multi-user editing with low-latency sync and conflict resolution.',
    teaches: 'OT/CRDT, presence, websocket fan-out, durable snapshots.',
    nfr: ['edit latency', 'conflict safety', 'presence freshness'],
    fr: ['edit doc', 'sync peers', 'persist snapshot'] },
  { key: 'tinder', name: 'Dating Match Feed', extras: 'rides', cache: true, queue: true,
    problem: 'Serve swipe feeds and matches with geo and preference filters.',
    teaches: 'Recommendation queues, geo indexes, cache of candidates.',
    nfr: ['feed latency', 'match freshness', 'geo query cost'],
    fr: ['swipe', 'get candidates', 'match'] },
  { key: 'strava', name: 'Activity Tracking', extras: 'feed', cache: true, queue: true,
    problem: 'Ingest GPS activities, rank segments, and feed social updates.',
    teaches: 'Time-series ingest, async ranking, feed fan-out.',
    nfr: ['ingest throughput', 'segment compute', 'feed freshness'],
    fr: ['upload activity', 'rank segment', 'read feed'] },
  { key: 'yelp', name: 'Local Reviews', extras: 'api', cache: true, queue: false,
    problem: 'Search businesses and reviews with geo and text relevance.',
    teaches: 'Search index + primary DB, read replicas, cache hot queries.',
    nfr: ['search latency', 'review durability', 'geo accuracy'],
    fr: ['search business', 'post review', 'read details'] },
  { key: 'ad-click', name: 'Ad Click Aggregator', extras: 'notify', cache: true, queue: true,
    problem: 'Aggregate click streams into billable metrics with exactly-once feel.',
    teaches: 'Stream ingest, windowed aggregation, idempotent billing export.',
    nfr: ['ingest QPS', 'aggregation lag', 'billing accuracy'],
    fr: ['ingest click', 'aggregate window', 'export bill'] },
  { key: 'online-auction', name: 'Online Auction', extras: 'shop', cache: true, queue: true,
    problem: 'Accept bids under contention and finalize winners correctly.',
    teaches: 'Optimistic locking, bid queues, strong consistency at close.',
    nfr: ['bid latency', 'no lost updates', 'close correctness'],
    fr: ['place bid', 'watch auction', 'finalize winner'] },
  { key: 'live-comments', name: 'Live Comments', extras: 'chat', cache: true, queue: true,
    problem: 'Fan out live comments on popular streams with ordering.',
    teaches: 'Pub/sub, sharding by room, cache recent windows.',
    nfr: ['fan-out latency', 'ordering', 'hot-room scale'],
    fr: ['post comment', 'subscribe room', 'replay recent'] },
  { key: 'top-k', name: 'Top-K Leaderboard', extras: 'api', cache: true, queue: true,
    problem: 'Maintain real-time top-K rankings under high write rates.',
    teaches: 'Redis sorted sets, async recompute, sharding keys.',
    nfr: ['update latency', 'rank accuracy', 'write throughput'],
    fr: ['record score', 'read top-K', 'recompute'] },
  { key: 'ip-gateway', name: 'IP Access Gateway', extras: 'api', cache: true, queue: false,
    problem: 'Allow/deny traffic by IP rules with low latency at the edge.',
    teaches: 'Edge ACL cache, rule sync, fail-open vs fail-closed.',
    nfr: ['decision latency', 'rule freshness', 'availability'],
    fr: ['evaluate IP', 'sync rules', 'audit decision'] },
  { key: 'local-delivery', name: 'Local Delivery', extras: 'rides', cache: true, queue: true,
    problem: 'Dispatch couriers for local deliveries with ETA and tracking.',
    teaches: 'Geo matching, dispatch queues, tracking updates.',
    nfr: ['dispatch latency', 'tracking freshness', 'ETA accuracy'],
    fr: ['create delivery', 'assign courier', 'track status'] },
  { key: 'online-chess', name: 'Online Chess', extras: 'chat', cache: true, queue: true,
    problem: 'Match players and sync moves with fair clocks.',
    teaches: 'Matchmaking queue, authoritative game service, websocket sync.',
    nfr: ['move latency', 'clock fairness', 'match quality'],
    fr: ['match players', 'submit move', 'end game'] },
  { key: 'miro-board', name: 'Collaborative Whiteboard', extras: 'chat', cache: true, queue: true,
    problem: 'Realtime multi-user canvas with presence and durable boards.',
    teaches: 'CRDT/ops sync, websocket fan-out, snapshot persistence.',
    nfr: ['stroke latency', 'conflict safety', 'presence'],
    fr: ['draw', 'sync peers', 'persist board'] },
  { key: 'news-aggregator', name: 'News Aggregator', extras: 'feed', cache: true, queue: true,
    problem: 'Ingest feeds, rank stories, and serve personalized lists.',
    teaches: 'Ingest workers, ranking jobs, cache of top stories.',
    nfr: ['ingest lag', 'rank freshness', 'read latency'],
    fr: ['ingest article', 'rank', 'serve feed'] },
  { key: 'alert-system', name: 'Alert Notification Hub', extras: 'notify', cache: true, queue: true,
    problem: 'Route alerts to the right channels with dedupe and escalation.',
    teaches: 'Rule engine, queues, multi-channel delivery, dedupe keys.',
    nfr: ['alert latency', 'dedupe accuracy', 'escalation reliability'],
    fr: ['evaluate rule', 'fan-out alert', 'escalate'] },
  { key: 'delete-userdata', name: 'User Data Deletion', extras: 'notify', cache: false, queue: true,
    problem: 'Honor deletion requests across services with auditability.',
    teaches: 'Orchestrated workflows, outbox, eventual consistency with proof.',
    nfr: ['completion SLA', 'audit trail', 'cross-service coverage'],
    fr: ['request delete', 'propagate', 'confirm purge'] },
  { key: 'post-search', name: 'Post Search', extras: 'api', cache: true, queue: true,
    problem: 'Index and search user posts with freshness and relevance.',
    teaches: 'Search cluster + primary DB, async indexer, query cache.',
    nfr: ['query latency', 'index lag', 'relevance'],
    fr: ['index post', 'search', 'rank results'] },
  { key: 'messenger-group', name: 'Group Messenger', extras: 'chat', cache: true, queue: true,
    problem: 'Group chats with fan-out, membership, and media.',
    teaches: 'Fan-out on write vs read, membership cache, media CDN.',
    nfr: ['group fan-out', 'membership consistency', 'media offload'],
    fr: ['send group message', 'manage members', 'deliver media'] },
  { key: 'leetcode-judge', name: 'Online Judge', extras: 'notify', cache: true, queue: true,
    problem: 'Run untrusted code safely and return results quickly.',
    teaches: 'Sandbox workers, job queues, result store, rate limits.',
    nfr: ['isolation', 'queue latency', 'fair compute'],
    fr: ['submit code', 'judge', 'return result'] },
  { key: 'tutoring-marketplace', name: 'Tutoring Marketplace', extras: 'shop', cache: true, queue: true,
    problem: 'Match students and tutors with scheduling and payments.',
    teaches: 'Matching + calendar + payments with consistency boundaries.',
    nfr: ['match quality', 'schedule conflicts', 'payment safety'],
    fr: ['search tutors', 'book session', 'pay'] },
]

const EXTRAS_FOR = {
  api: 'api', rides: 'rides', feed: 'feed', chat: 'chat', notify: 'notify', media: 'media', shop: 'shop',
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

function localApi(apiLabel, stack) {
  return buildGraph(
    [
      { id: 'client', label: 'Client', x: 40, y: 160, topic: 'frontend', mono: true },
      {
        id: 'api',
        label: apiLabel,
        x: 260,
        y: 160,
        icon: stack.icon,
        mono: true,
        topic: 'backend',
        badge: 'local',
        catalogId: `${stack.key}-api`,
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

function dockerStack(apiLabel, stack, withCache = true, withQueue = false) {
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
      label: apiLabel,
      x: 420,
      y: 180,
      icon: stack.icon,
      mono: true,
      topic: 'backend',
      badge: 'container',
      catalogId: `${stack.key}-api`,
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

function cloudWeb(apiLabel, stack, extras = 'api') {
  const nodes = [
    { id: 'client', label: 'Client', x: 40, y: 200, topic: 'frontend', mono: true },
    { id: 'dns', label: 'Route 53', x: 200, y: 80, icon: I.awsCloud, topic: 'frontend' },
    { id: 'cdn', label: 'CloudFront', x: 200, y: 200, icon: I.cloudfront, topic: 'frontend' },
    { id: 'alb', label: 'ALB', x: 380, y: 200, icon: I.awsCloud, topic: 'backend', badge: 'L7' },
    {
      id: 'api',
      label: apiLabel,
      x: 560,
      y: 200,
      icon: stack.icon,
      mono: true,
      topic: 'backend',
      catalogId: `${stack.key}-api`,
    },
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

function apiLabelFor(product, stack, tier) {
  const base = `${stack.label} ${product.name.split(' ')[0]} API`
  if (tier === 'local') return `${stack.label} ${product.name} API`
  return base
}

function buildDemo(product, stack) {
  const extras = EXTRAS_FOR[product.extras] || 'api'
  const localLabel = `${stack.label} ${product.name} API`
  const dockerLabel = `${stack.label} ${product.name} API`
  const cloudLabel = `${stack.label} ${product.name} API`
  return {
    key: `${product.key}__${stack.key}`,
    productKey: product.key,
    stackKey: stack.key,
    name: `${product.name} (${stack.label})`,
    problem: product.problem,
    teaches: product.teaches,
    nfr: product.nfr,
    fr: product.fr,
    versions: {
      local: { name: 'Local', graph: localApi(localLabel, stack) },
      dockerized: {
        name: 'Dockerized',
        graph: dockerStack(dockerLabel, stack, product.cache !== false, Boolean(product.queue)),
      },
      cloud: { name: 'Cloud', graph: cloudWeb(cloudLabel, stack, extras) },
    },
  }
}

const TRADEOFF_BANK = {
  cache: {
    chose: 'Add a cache (Redis / ElastiCache) on the read path',
    rejected: 'Hit the primary DB on every redirect/read',
    why: 'Read-heavy workloads melt a single DB under spikes; a cache absorbs hot keys with eventual freshness tradeoffs.',
  },
  postgres: {
    chose: 'Move from SQLite/memory to Postgres',
    rejected: 'Keep an in-process store',
    why: 'Compose/cloud tiers need a durable shared store with concurrent writers.',
  },
  nginx: {
    chose: 'Put Nginx (or a reverse proxy) in front of the API',
    rejected: 'Expose the app container directly',
    why: 'A proxy terminates TLS/static, rate-limits, and decouples clients from container churn.',
  },
  compose: {
    chose: 'Run the stack under Docker Compose',
    rejected: 'Keep a single local process',
    why: 'Compose makes service boundaries and deps explicit before cloud orchestration.',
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
    why: 'Cloud tiers need failure isolation; a SPOF DB fails the reliability bar.',
  },
  k8s: {
    chose: 'Run API on EKS/ECS',
    rejected: 'Pets / long-lived VMs only',
    why: 'Orchestration standardizes rollouts, scaling, and health.',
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
}

function expandBriefs(templates, n) {
  const out = []
  for (let i = 0; i < n; i++) {
    const base = templates[i % templates.length]
    out.push((...args) => `${base(...args)} [#${i}]`)
  }
  return out
}

const EVOLVE_TEMPLATES = [
  (d, from, to) => `Evolve this ${d.name} board from ${from} to ${to}. Problem: ${d.problem}`,
  (d, from, to) => `Upgrade ${d.name} ${from} → ${to}. Focus on: ${d.teaches}`,
  (d, from, to) => `Propose architecture patches to take ${d.name} from a ${from} setup to ${to}.`,
  (d, from, to) =>
    `System design coach: improve ${d.name} toward ${to}. Current tier is ${from}. NFRs: ${d.nfr.join(', ')}.`,
  (d, from, to) =>
    `Make this ${from} ${d.name} graph production-shaped for ${to} without rewriting unrelated nodes.`,
  (d, from, to) => `${d.name}: user asked to evolve ${from} into ${to}. Keep diffs minimal and catalog-grounded.`,
  (d, from, to) => `Interview follow-up: show how ${d.name} grows ${from} → ${to}. Teaching point: ${d.teaches}`,
  (d, from, to) => `Apply Local→Docker→Cloud story: currently ${from}, target ${to} for ${d.name}.`,
  (d, from, to) => `Design help: ${d.problem} Current board is ${from}; propose ${to} patches.`,
  (d, from, to) => `Evolve-only task for ${d.name}: ${from} to ${to}. Functional needs: ${d.fr.join('; ')}.`,
  (d, from, to) => `TriegmaBot: evolve ${d.name} (${from}) to ${to}. Prefer GraphPatch ops only.`,
  (d, from, to) => `Version plan: create a new ${to} version of ${d.name} based on ${from}.`,
  (d, from, to) => `Student board for ${d.name} is stuck at ${from}. Lift it to ${to}.`,
  (d, from, to) => `Diff-only evolve ${d.name}: ${from}→${to}. Do not regenerate the whole canvas.`,
  (d, from, to) => `${d.name} (${from}): add the minimum cloud/docker pieces for ${to}. Teaches: ${d.teaches}`,
  (d, from, to) => `Architect mode — ${d.name}: migrate tier ${from} to ${to}. Constraints: catalog names, edge kinds.`,
  (d, from, to) => `Whiteboard evolve: ${d.problem} Start ${from}, finish ${to}.`,
  (d, from, to) => `Patch proposal for ${d.name}: leave ${from} nodes that still fit; add ${to} infrastructure.`,
  (d, from, to) => `NFR-driven evolve (${d.nfr[0]}): ${d.name} ${from} → ${to}.`,
  (d, from, to) => `Keep client/API ids stable while evolving ${d.name} from ${from} to ${to}.`,
]

const REPAIR_TEMPLATES = [
  (d, missing) => `Critique/fix ${d.name}: board is missing ${missing}. Propose patches to restore a sound design.`,
  (d, missing) => `${d.name} looks incomplete — no ${missing}. Add the minimum nodes/edges to fix it.`,
  (d, missing) => `Heuristic failure on ${d.name}: absent ${missing}. Return graph patches with tradeoffs.`,
  (d, missing) => `Repair this ${d.name} architecture. Detected gap: ${missing}. Problem context: ${d.problem}`,
  (d, missing) => `Coach mode: user removed ${missing} from ${d.name}. Suggest putting the right pieces back.`,
  (d, missing) => `${d.name} repair: restore ${missing} so NFRs (${d.nfr.join(', ')}) still hold.`,
  (d, missing) => `TriegmaBot critique: ${missing} missing on ${d.name}. Emit GraphPatch + tradeoffs.`,
  (d, missing) => `Board lint failed for ${d.name}: ${missing}. Fix with add_node/add_edge only where needed.`,
  (d, missing) => `Interview repair: candidate deleted ${missing} from ${d.name}. Restore a production-sane graph.`,
  (d, missing) => `Partial outage simulation on ${d.name}: bring back ${missing}.`,
  (d, missing) => `Diff repair for ${d.name}. Gap=${missing}. Teaching: ${d.teaches}`,
  (d, missing) => `User undo went too far on ${d.name} (lost ${missing}). Propose restore patches.`,
]

const INTERVIEW_TEMPLATES = [
  (d, tier) =>
    `Blank board interview: design ${d.name} for tier=${tier}. Problem: ${d.problem}. FR: ${d.fr.join('; ')}. NFR: ${d.nfr.join('; ')}.`,
  (d, tier) => `From scratch: propose a ${tier} architecture for ${d.name}. Teaching focus: ${d.teaches}`,
  (d, tier) => `System design interview — ${d.name} (${tier}). Return GraphPatch adds for a complete starter board.`,
  (d, tier) => `TriegmaBot empty canvas: build ${d.name} at ${tier}. Prefer catalog-like service names.`,
  (d, tier) => `Greenfield ${tier} design for ${d.name}. Constraints: ${d.nfr.join(', ')}.`,
  (d, tier) => `Interview opener: ${d.problem} Target deployment style: ${tier}.`,
  (d, tier) => `Draw ${d.name} (${tier}) with Client, API, data plane, and any required edge/async pieces.`,
  (d, tier) => `Architect proposal from empty graph — product=${d.name}, tier=${tier}.`,
  (d, tier) => `Coach: student has a blank board for ${d.name}. Seed a solid ${tier} topology.`,
  (d, tier) => `Generative UI: create initial ${tier} version named "${d.name} ${tier}".`,
  (d, tier) => `Design ${d.name} for ${tier} with functional needs: ${d.fr.join(', ')}.`,
  (d, tier) => `Empty → gold: ${d.name} @ ${tier}. Include tradeoffs in the proposal.`,
]

const EVOLVE_BRIEFS = expandBriefs(EVOLVE_TEMPLATES, QUICK ? 4 : 90)
const REPAIR_BRIEFS = expandBriefs(REPAIR_TEMPLATES, QUICK ? 3 : 12)
const INTERVIEW_BRIEFS = expandBriefs(INTERVIEW_TEMPLATES, QUICK ? 3 : 100)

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

function emptyGraph() {
  return { nodes: [], edges: [] }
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
  if (mode === 'interview') {
    lines.push('Blank-board interview: emit a complete starter topology via add_node/add_edge patches.')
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
  try {
    const applied = applyPatches(inputGraph, patches)
    if (source !== 'partial_repair' && !graphsEqual(applied, targetGraph)) {
      if (source === 'evolve_gold' || source === 'repair' || source === 'interview_gold') {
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
    id: `ex_${makeId([proposalId, briefText.slice(0, 48)])}`,
    mode,
    demoKey: demo.key,
    productKey: demo.productKey,
    stackKey: demo.stackKey,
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
      ...(mode === 'evolve' || mode === 'interview'
        ? {
            evolveFrom: fromTier === 'broken' || fromTier === 'empty' ? undefined : fromTier,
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
        mode === 'interview'
          ? `Interview design for ${demo.name} at ${toTier}`
          : mode === 'evolve'
            ? `Evolve ${demo.name} from ${fromTier} to ${toTier}`
            : `Repair ${demo.name}: restore ${(removedNodeIds || []).join(', ') || 'missing pieces'}`,
      rationale: rationaleFor(demo, mode, fromTier, toTier, removedNodeIds),
      tradeoffs,
      patches,
      newVersionSuggestion: {
        name:
          mode === 'interview'
            ? `${targetTierLabel(toTier)} interview (AI)`
            : mode === 'evolve'
              ? `${targetTierLabel(toTier)} (AI)`
              : `Repaired ${toTier} (AI)`,
        description: briefText.slice(0, 180),
        basedOnVersionId: basedOnVersionId || `${demo.key}-${fromTier}`,
      },
      risksCalledOut: digest.warnings.length
        ? digest.warnings.map((w) => `Input warning: ${w}`)
        : [`Validate edge kinds after apply for ${demo.key}`],
      alignmentToBrief: [`Addresses: ${demo.teaches}`, `NFRs considered: ${demo.nfr.join(', ')}`],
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

function bump(counter, key) {
  counter[key] = (counter[key] || 0) + 1
}

function main() {
  fs.mkdirSync(outDir, { recursive: true })
  const seen = new Set()
  let skipped = 0
  let accepted = 0
  let patchSum = 0
  const bySource = {}
  const byMode = {}
  const byProduct = {}
  const byStack = {}
  const byToTier = {}

  const products = QUICK ? PRODUCTS.slice(0, 3) : PRODUCTS
  const stacks = QUICK ? STACKS.slice(0, 2) : STACKS
  const demos = []
  for (const product of products) {
    for (const stack of stacks) demos.push(buildDemo(product, stack))
  }

  const combo3Cap = QUICK ? 4 : 12
  const sourceCaps = QUICK
    ? null
    : {
        evolve_gold: 28000,
        interview_gold: 48000,
        repair: 64000,
        partial_repair: 20000,
      }
  const trainPath = path.join(outDir, 'train.jsonl')
  const valPath = path.join(outDir, 'val.jsonl')
  const trainSftPath = path.join(outDir, 'train.sft.jsonl')
  const valSftPath = path.join(outDir, 'val.sft.jsonl')
  const trainFd = fs.openSync(trainPath, 'w')
  const valFd = fs.openSync(valPath, 'w')
  const trainSftFd = fs.openSync(trainSftPath, 'w')
  const valSftFd = fs.openSync(valSftPath, 'w')
  let trainCount = 0
  let valCount = 0

  const pushEx = (ex) => {
    if (!ex || seen.has(ex.id) || accepted >= TARGET) return false
    const src = ex.meta.source
    if (sourceCaps && (bySource[src] || 0) >= sourceCaps[src]) return false
    seen.add(ex.id)
    accepted++
    patchSum += ex.proposal.patches.length
    bump(bySource, src)
    bump(byMode, ex.mode)
    bump(byProduct, ex.productKey)
    bump(byStack, ex.stackKey)
    bump(byToTier, ex.toTier)
    const line = JSON.stringify(ex) + '\n'
    const sftLine = JSON.stringify(toSftRow(ex)) + '\n'
    const hex = ex.id.replace(/^ex_/, '').slice(0, 2)
    const bucket = Number.parseInt(hex, 16) % 10
    if (bucket === 0) {
      fs.writeSync(valFd, line)
      fs.writeSync(valSftFd, sftLine)
      valCount++
    } else {
      fs.writeSync(trainFd, line)
      fs.writeSync(trainSftFd, sftLine)
      trainCount++
    }
    return true
  }

  const tiersAll = ['local', 'dockerized', 'cloud']

  // Phase 1 — evolve + interview across all demos (balance before repair flood)
  phaseEvolve: for (const demo of demos) {
    if (accepted >= TARGET) break
    for (let i = 0; i < tiersAll.length - 1; i++) {
      const fromTier = tiersAll[i]
      const toTier = tiersAll[i + 1]
      const patches = diffGraphs(demo.versions[fromTier].graph, demo.versions[toTier].graph)
      for (let p = 0; p < EVOLVE_BRIEFS.length; p++) {
        const ex = buildExample({
          demo,
          mode: 'evolve',
          fromTier,
          toTier,
          inputGraph: demo.versions[fromTier].graph,
          targetGraph: demo.versions[toTier].graph,
          patches,
          briefText: EVOLVE_BRIEFS[p](demo, fromTier, toTier),
          paraphraseIndex: p,
          source: 'evolve_gold',
          basedOnVersionId: `${demo.key}-${fromTier}`,
        })
        if (ex) {
          pushEx(ex)
          if (accepted >= TARGET) break phaseEvolve
        } else skipped++
      }
    }
    for (const tier of tiersAll) {
      const gold = demo.versions[tier].graph
      const patches = diffGraphs(emptyGraph(), gold)
      for (let p = 0; p < INTERVIEW_BRIEFS.length; p++) {
        const ex = buildExample({
          demo,
          mode: 'interview',
          fromTier: 'empty',
          toTier: tier,
          inputGraph: emptyGraph(),
          targetGraph: gold,
          patches,
          briefText: INTERVIEW_BRIEFS[p](demo, tier),
          paraphraseIndex: p,
          source: 'interview_gold',
          basedOnVersionId: `${demo.key}-empty`,
        })
        if (ex) {
          pushEx(ex)
          if (accepted >= TARGET) break phaseEvolve
        } else skipped++
      }
    }
    if (accepted % 2000 === 0) {
      process.stdout.write(`\rphase1 accepted=${accepted} demo=${demo.key}   `)
    }
  }

  // Phase 2 — repairs
  phaseRepair: for (const demo of demos) {
    if (accepted >= TARGET) break
    for (const tier of ['dockerized', 'cloud']) {
      const gold = demo.versions[tier].graph
      const candidates = removableIds(gold)
      const subsets = [
        ...combinations(candidates, 1),
        ...combinations(candidates, 2),
        ...combinations(candidates, 3).slice(0, combo3Cap),
      ]
      for (const removed of subsets) {
        const broken = removeNodes(gold, removed)
        const patches = diffGraphs(broken, gold)
        const missingLabel = removed
          .map((id) => gold.nodes.find((n) => n.id === id)?.data.label || id)
          .join(', ')
        for (let p = 0; p < REPAIR_BRIEFS.length; p++) {
          const ex = buildExample({
            demo,
            mode: p % 2 === 0 ? 'critique' : 'evolve',
            fromTier: 'broken',
            toTier: tier,
            inputGraph: broken,
            targetGraph: gold,
            patches,
            briefText: REPAIR_BRIEFS[p](demo, missingLabel),
            paraphraseIndex: p,
            source: 'repair',
            removedNodeIds: removed,
            basedOnVersionId: `${demo.key}-${tier}`,
          })
          if (ex) {
            pushEx(ex)
            if (accepted >= TARGET) break phaseRepair
          } else skipped++
        }
      }
    }
    if (accepted % 5000 < 20) {
      process.stdout.write(`\rphase2 accepted=${accepted} demo=${demo.key}   `)
    }
  }

  // Phase 3 — partial repairs
  phasePartial: for (const demo of demos) {
    if (accepted >= TARGET) break
    for (const tier of ['dockerized', 'cloud']) {
      const gold = demo.versions[tier].graph
      for (const id of removableIds(gold)) {
        const broken = removeNodes(gold, [id])
        const patches = diffGraphs(broken, gold)
        const filtered = patches.filter((p) => {
          if (p.op === 'add_node') return p.node.id === id
          if (p.op === 'add_edge') return p.edge.source === id || p.edge.target === id
          if (p.op === 'remove_edge') return true
          if (p.op === 'update_node') return p.nodeId === id
          return false
        })
        const bypassRemoves = patches.filter(
          (p) =>
            p.op === 'remove_edge' &&
            (p.edgeId.includes('bypass') || p.edgeId.includes('repair')),
        )
        const partialPatches = [
          ...new Map([...filtered, ...bypassRemoves].map((p) => [JSON.stringify(p), p])).values(),
        ]
        if (!partialPatches.some((p) => p.op === 'add_node')) continue
        const label = gold.nodes.find((n) => n.id === id)?.data.label || id
        for (let p = 0; p < Math.min(6, REPAIR_BRIEFS.length); p++) {
          const ex = buildExample({
            demo,
            mode: 'critique',
            fromTier: 'broken',
            toTier: tier,
            inputGraph: broken,
            targetGraph: gold,
            patches: partialPatches.length ? partialPatches : patches,
            briefText: REPAIR_BRIEFS[p](demo, label),
            paraphraseIndex: p,
            source: 'partial_repair',
            removedNodeIds: [id],
            basedOnVersionId: `${demo.key}-${tier}`,
          })
          if (ex) {
            pushEx(ex)
            if (accepted >= TARGET) break phasePartial
          } else skipped++
        }
      }
    }
  }

  fs.closeSync(trainFd)
  fs.closeSync(valFd)
  fs.closeSync(trainSftFd)
  fs.closeSync(valSftFd)

  const stats = {
    generatedAt: new Date().toISOString(),
    target: TARGET,
    quick: QUICK,
    totalUnique: accepted,
    train: trainCount,
    val: valCount,
    skippedInvalid: skipped,
    demos: demos.length,
    products: products.length,
    stacks: stacks.map((s) => s.key),
    bySource,
    byMode,
    byProduct,
    byStack,
    byToTier,
    avgPatches: accepted ? Math.round((patchSum / accepted) * 100) / 100 : 0,
    paths: {
      train: trainPath,
      val: valPath,
      trainSft: trainSftPath,
      valSft: valSftPath,
    },
  }
  fs.writeFileSync(path.join(outDir, 'stats.json'), JSON.stringify(stats, null, 2))
  console.log('\n' + JSON.stringify(stats, null, 2))
}

function toSftRow(ex) {
  const user = {
    mode: ex.mode,
    brief: ex.brief,
    digest: ex.digest,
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
