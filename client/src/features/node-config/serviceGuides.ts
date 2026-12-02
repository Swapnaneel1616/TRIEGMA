export type ServiceGuideContent = {
  title?: string
  summary: string
  whenToUse: string[]
  tradeoffs: string[]
  nearby: string[]
  alternatives: {
    aws: string[]
    gcp: string[]
    azure: string[]
  }
}

type GuideRule = {
  id: string
  test: (ctx: GuideContext) => boolean
  content: ServiceGuideContent
}

export type GuideContext = {
  catalogId: string
  label: string
  kind?: string
  topic?: string
  subtopic?: string
  provider?: string
}

function includesAny(hay: string, needles: string[]) {
  const h = hay.toLowerCase()
  return needles.some((n) => h.includes(n))
}

const GUIDES: GuideRule[] = [
  {
    id: 'ec2',
    test: (c) => includesAny(c.label + c.catalogId, ['ec2']) && !includesAny(c.label, ['image builder']),
    content: {
      title: 'Amazon EC2',
      summary:
        'Virtual machines you size, patch, and scale yourself. Full control of the OS and runtime — you own the compute.',
      whenToUse: [
        'Long-running services that need a stable host (custom kernels, GPUs, special networking)',
        'Lift-and-shift of existing VMs or stateful apps that are not container-ready',
        'When you need predictable instance families, placement groups, or dedicated hosts',
      ],
      tradeoffs: [
        'You must choose instance size, capacity, and scaling — unused VMs still cost money',
        'OS patching, AMI baking, and SSH/SSM access are your responsibility',
        'Scale-out is slower than serverless; cold capacity planning matters',
        'Easy to over-provision; rightsizing and Auto Scaling take ongoing work',
      ],
      nearby: [
        'EC2 Auto Scaling',
        'Application Load Balancer / NLB',
        'EBS / Instance Store',
        'Systems Manager',
        'CloudWatch',
      ],
      alternatives: {
        aws: ['AWS Lambda (serverless)', 'AWS Fargate (containers, no nodes)', 'ECS / EKS on EC2'],
        gcp: ['Compute Engine', 'Cloud Run', 'GKE Autopilot'],
        azure: ['Virtual Machines', 'Azure Container Apps', 'AKS', 'Azure Functions'],
      },
    },
  },
  {
    id: 'lambda',
    test: (c) => includesAny(c.label + c.catalogId, ['lambda', 'serverless function', 'cloud functions']),
    content: {
      title: 'Serverless functions',
      summary:
        'Run code without provisioning servers. The platform scales to zero and bills per invocation — you do not set compute capacity.',
      whenToUse: [
        'Spiky or infrequent workloads (APIs, webhooks, cron, event handlers)',
        'Glue between managed services (S3 → process → queue)',
        'Teams that want to avoid OS and capacity management',
      ],
      tradeoffs: [
        'Cold starts and execution time / payload limits',
        'Stateful or long-running work fits poorly (timeouts)',
        'Local debugging and VPC networking can be harder than on VMs',
        'Cost can spike under sustained high QPS vs a right-sized always-on service',
      ],
      nearby: ['API Gateway', 'EventBridge', 'SQS / SNS', 'DynamoDB', 'IAM'],
      alternatives: {
        aws: ['AWS Lambda', 'Fargate for longer tasks'],
        gcp: ['Cloud Functions', 'Cloud Run'],
        azure: ['Azure Functions', 'Container Apps'],
      },
    },
  },
  {
    id: 'fargate',
    test: (c) => includesAny(c.label + c.catalogId, ['fargate', 'container apps', 'cloud run']),
    content: {
      title: 'Managed containers',
      summary:
        'Run containers without managing the underlying VMs. You package the app; the cloud schedules capacity.',
      whenToUse: [
        'Microservices already containerized that need more control than functions',
        'Steady APIs where you want containers but not node ops',
      ],
      tradeoffs: [
        'Less OS-level control than EC2',
        'Cluster/task networking and IAM still need careful design',
        'Image size and startup time affect scale latency',
      ],
      nearby: ['ECS / EKS', 'ECR / Artifact Registry', 'ALB', 'Cloud Map'],
      alternatives: {
        aws: ['AWS Fargate', 'App Runner', 'Lambda'],
        gcp: ['Cloud Run', 'GKE Autopilot'],
        azure: ['Azure Container Apps', 'ACI', 'AKS'],
      },
    },
  },
  {
    id: 'redis',
    test: (c) =>
      c.kind === 'cache' || includesAny(c.label + c.catalogId, ['redis', 'elasticache', 'memorystore', 'garnet']),
    content: {
      title: 'Redis / managed cache',
      summary:
        'In-memory store for caching, sessions, rate counters, and fast pub/sub. Not a system of record.',
      whenToUse: [
        'Hot-key caching in front of a database',
        'Session stores, leaderboards, short-lived locks',
        'Lightweight rate limiting or ephemeral queues',
      ],
      tradeoffs: [
        'Memory is expensive; eviction and key design matter',
        'Durability is weaker than a primary DB unless AOF/replication is tuned',
        'Single-thread patterns and hot keys can bottleneck',
        'Treat as disposable cache unless you explicitly design for persistence',
      ],
      nearby: ['Primary database', 'API / app tier', 'CDN for read-heavy HTTP'],
      alternatives: {
        aws: ['Amazon ElastiCache (Redis/Memcached)', 'MemoryDB'],
        gcp: ['Memorystore for Redis'],
        azure: ['Azure Cache for Redis'],
      },
    },
  },
  {
    id: 'rate_limiter',
    test: (c) => c.kind === 'rate_limiter' || includesAny(c.label, ['rate limit']),
    content: {
      title: 'Rate limiter',
      summary:
        'Protects APIs from bursts and abuse by capping requests per key (IP, user, token) over a window.',
      whenToUse: [
        'Public or multi-tenant APIs',
        'Login / OTP / payment endpoints',
        'Protecting expensive downstream calls',
      ],
      tradeoffs: [
        'Wrong key or window punishes legitimate users',
        'Distributed limiters need a shared store (often Redis)',
        'Edge vs app-tier placement changes accuracy and latency',
      ],
      nearby: ['API Gateway', 'WAF / bot control', 'Redis', 'Load balancer'],
      alternatives: {
        aws: ['API Gateway usage plans', 'WAF rate-based rules', 'App-level + ElastiCache'],
        gcp: ['Cloud Endpoints / Apigee', 'Cloud Armor'],
        azure: ['API Management policies', 'Front Door WAF'],
      },
    },
  },
  {
    id: 'circuit_breaker',
    test: (c) => c.kind === 'circuit_breaker' || includesAny(c.label, ['circuit breaker']),
    content: {
      title: 'Circuit breaker',
      summary:
        'Stops calling a failing dependency so the system fails fast and recovers instead of cascading timeouts.',
      whenToUse: [
        'Chatty microservice meshes',
        'Calls to flaky third parties',
        'When timeouts alone are not enough',
      ],
      tradeoffs: [
        'Thresholds are easy to mis-tune (flapping open/closed)',
        'Needs good metrics and fallback behavior',
        'Does not replace retries with backoff — combine carefully',
      ],
      nearby: ['Retry / backoff', 'Timeouts', 'Bulkhead', 'Service mesh'],
      alternatives: {
        aws: ['App libraries (Resilience4j)', 'Service mesh on EKS'],
        gcp: ['Istio / Cloud Service Mesh', 'client libraries'],
        azure: ['Polly', 'App Gateway / mesh patterns'],
      },
    },
  },
  {
    id: 'load_balancer',
    test: (c) => c.kind === 'load_balancer' || includesAny(c.label + c.catalogId, ['load balancer', 'alb', 'nlb', 'elb']),
    content: {
      title: 'Load balancer',
      summary:
        'Distributes traffic across targets. L7 (HTTP) understands paths and hosts; L4 (TCP/UDP) is lower latency and protocol-agnostic.',
      whenToUse: [
        'Multiple app instances or A/Z failover',
        'TLS termination and host/path routing (L7)',
        'High-performance TCP services (L4)',
      ],
      tradeoffs: [
        'Extra hop and cost',
        'Health checks and idle timeouts need tuning',
        'L7 features vs L4 raw performance is a deliberate choice',
      ],
      nearby: ['Auto Scaling', 'Target groups / backend pools', 'WAF', 'DNS'],
      alternatives: {
        aws: ['ALB', 'NLB', 'CLB (legacy)', 'API Gateway'],
        gcp: ['HTTPS LB', 'TCP/UDP LB', 'Cloud Run URL map'],
        azure: ['Azure Load Balancer', 'Application Gateway', 'Front Door'],
      },
    },
  },
  {
    id: 'database',
    test: (c) => c.kind === 'database' || (c.subtopic === 'database' && c.topic === 'backend'),
    content: {
      title: 'Database',
      summary:
        'System of record for durable state. Engine choice (relational vs document vs wide-column) drives query patterns and ops.',
      whenToUse: [
        'Transactional data with clear schemas (SQL)',
        'Flexible documents or rapid iteration (document stores)',
        'Massive write scale / multi-region (specialized engines)',
      ],
      tradeoffs: [
        'Wrong engine creates painful migrations later',
        'Partitioning and replication add complexity',
        'Managed DBs cost more per raw GB but remove patching toil',
      ],
      nearby: ['Cache', 'Read replicas', 'Migration / CDC', 'Connection pooling'],
      alternatives: {
        aws: ['RDS / Aurora', 'DynamoDB', 'DocumentDB', 'Keyspaces'],
        gcp: ['Cloud SQL', 'Spanner', 'Firestore', 'Bigtable'],
        azure: ['Azure SQL', 'Cosmos DB', 'Database for PostgreSQL/MySQL'],
      },
    },
  },
  {
    id: 'cloud_compute',
    test: (c) => c.topic === 'cloud' && c.subtopic === 'compute',
    content: {
      title: 'Cloud compute',
      summary:
        'Capacity to run your workloads in the cloud. Pick VMs when you need control; pick serverless/containers when you want the platform to own scaling.',
      whenToUse: [
        'Any production backend that needs CPU/memory in a region',
        'When deciding between always-on hosts vs on-demand execution',
      ],
      tradeoffs: [
        'EC2-style VMs: you set and pay for compute even when idle',
        'Serverless: no capacity to set, but limits and cold starts apply',
        'Containers sit in between — package once, less OS toil than raw VMs',
      ],
      nearby: ['Load balancing', 'Autoscaling', 'Container registry', 'Observability'],
      alternatives: {
        aws: ['EC2', 'Lambda', 'Fargate', 'ECS/EKS'],
        gcp: ['Compute Engine', 'Cloud Run', 'GKE'],
        azure: ['VMs', 'Functions', 'Container Apps', 'AKS'],
      },
    },
  },
]

const FALLBACK: ServiceGuideContent = {
  summary:
    'Managed or self-hosted building block. Use this panel to understand fit, tradeoffs, and cross-cloud alternatives before wiring it into your design.',
  whenToUse: [
    'When this capability is a clear dependency of your architecture',
    'When comparing vendors or managed vs self-hosted options',
  ],
  tradeoffs: [
    'Managed services trade control for less ops',
    'Self-hosted options increase ownership of patching, HA, and scaling',
  ],
  nearby: ['Upstream clients', 'Downstream data stores', 'Observability'],
  alternatives: {
    aws: ['Check AWS managed equivalents'],
    gcp: ['Check GCP managed equivalents'],
    azure: ['Check Azure managed equivalents'],
  },
}

export function resolveServiceGuide(ctx: GuideContext): ServiceGuideContent {
  const hit = GUIDES.find((g) => g.test(ctx))
  if (!hit) return { ...FALLBACK, title: ctx.label }
  return { ...hit.content, title: hit.content.title ?? ctx.label }
}

const INFRA_HINTS = [
  'redis',
  'elasticache',
  'memorystore',
  'memcached',
  'postgres',
  'postgresql',
  'sqlite',
  'mysql',
  'mongo',
  'cassandra',
  'dynamodb',
  'aurora',
  'kafka',
  'rabbit',
  'sqs',
  'sns',
  'nginx',
  'envoy',
  'ec2',
  'lambda',
  'fargate',
  'rate limit',
  'circuit breaker',
  'load balancer',
  'alb',
  'nlb',
  'cloudfront',
  'route 53',
  's3',
  'blob',
]

/** API / app nodes can nest microservices; infra nodes get guides instead */
export function isDesignableNode(ctx: GuideContext): boolean {
  const infraKinds = new Set([
    'load_balancer',
    'database',
    'rate_limiter',
    'circuit_breaker',
    'cache',
  ])
  if (ctx.kind && infraKinds.has(ctx.kind)) return false

  if (ctx.topic === 'cloud' && ctx.subtopic === 'compute') return false
  if (
    ctx.subtopic === 'cache' ||
    ctx.subtopic === 'database' ||
    ctx.subtopic === 'load-balancer' ||
    ctx.subtopic === 'resilience' ||
    ctx.subtopic === 'messaging' ||
    ctx.subtopic === 'reverse-proxy' ||
    ctx.subtopic === 'compute'
  ) {
    return false
  }

  const blob = `${ctx.label} ${ctx.catalogId}`.toLowerCase()
  if (INFRA_HINTS.some((h) => blob.includes(h))) return false

  const designSubs = new Set(['api-services', 'frameworks', 'clients', 'web-mobile'])
  if (ctx.subtopic && designSubs.has(ctx.subtopic)) return true

  // Demo / custom app nodes (Catalog API, Client, Spring services, …)
  if (!ctx.kind || ctx.kind === 'generic' || ctx.kind === 'compute') {
    if (ctx.topic === 'backend' || ctx.topic === 'frontend') return true
  }

  return false
}
