export type EdgeKind =
  | 'dns'
  | 'http'
  | 'grpc'
  | 'sql'
  | 'cache'
  | 'async'
  | 'replicate'
  | 'failover'
  | 'generic'

export type NodeTopic = 'frontend' | 'backend' | 'devops' | 'cloud'

/** @deprecated prefer NodeTopic + subtopic */
export type NodeCategory = NodeTopic | 'aws' | 'azure' | 'gcp' | 'kubernetes' | 'brands' | 'custom'

export type LoadBalancerProvider = 'aws_alb' | 'aws_nlb' | 'custom'
export type LbAlgorithm =
  | 'round_robin'
  | 'least_conn'
  | 'ip_hash'
  | 'weighted'
  | 'least_latency'

export type DbEngine =
  | 'postgres'
  | 'mysql'
  | 'mongo'
  | 'cassandra'
  | 'neon'
  | 'supabase'
  | 'dynamodb'
  | 'custom'

export type PartitionStrategy = 'none' | 'range' | 'hash' | 'list' | 'geo'
export type ReplicationStrategy =
  | 'none'
  | 'primary_replica'
  | 'multi_primary'
  | 'leaderless'
  | 'quorum'

export type MicroserviceAttachmentKind =
  | 'rate_limiter'
  | 'retry'
  | 'load_balancer'
  | 'redis'
  | 'circuit_breaker'
  | 'cache'
  | 'custom'

/** Custom-only settings for attachments inside a microservice (no ALB/NLB) */
export type MicroserviceAttachmentConfig = {
  rateLimiterStrategy?: 'token_bucket' | 'sliding_window' | 'fixed_window'
  retryAlgorithm?: 'exponential_backoff' | 'fixed_interval' | 'decorrelated_jitter'
  /** Custom LB algorithm only — never aws_alb / aws_nlb */
  lbAlgorithm?: LbAlgorithm
  lbLayer?: 'L4' | 'L7'
  redisEviction?: 'noeviction' | 'allkeys-lru' | 'volatile-lru' | 'volatile-ttl' | 'allkeys-lfu'
  redisPersistence?: 'none' | 'rdb' | 'aof' | 'rdb_aof'
  cacheStrategy?: 'lru' | 'lfu' | 'ttl' | 'write_through' | 'write_behind'
  circuitBreakerStrategy?: 'consecutive_failures' | 'failure_rate' | 'slow_call_rate'
  customNote?: string
}

export type MicroserviceAttachment = {
  id: string
  kind: MicroserviceAttachmentKind
  label?: string
  config?: MicroserviceAttachmentConfig
}

export type MicroserviceTreeItem = {
  id: string
  type: 'folder' | 'file'
  name: string
  children?: MicroserviceTreeItem[]
  attachments?: MicroserviceAttachment[]
}

export type MicroserviceDef = {
  id: string
  name: string
  classes: string[]
  database?: {
    engine: DbEngine
    partitioning?: PartitionStrategy
    replication?: ReplicationStrategy
  }
  tree: MicroserviceTreeItem[]
  attachments?: MicroserviceAttachment[]
}

export type NodeInternals = {
  /** User entered “Design your way” for this node */
  designed: boolean
  services: MicroserviceDef[]
}

export type ArchitectureNodeData = {
  catalogId: string
  label: string
  category: NodeCategory
  topic?: NodeTopic
  subtopic?: string
  provider?: string
  mono?: boolean
  icon?: string
  badge?: string
  loadBalancer?: {
    provider: LoadBalancerProvider
    layer?: 'L4' | 'L7'
    algorithm?: LbAlgorithm
    implLanguage?: string
  }
  database?: {
    engine: DbEngine
    partitioning: PartitionStrategy
    replication: ReplicationStrategy
  }
  rateLimiter?: {
    strategy: 'token_bucket' | 'sliding_window' | 'fixed_window'
  }
  circuitBreaker?: {
    failureThreshold: number
  }
  /** Nested design for API / compute / custom backend nodes */
  internals?: NodeInternals
  [key: string]: unknown
}

export type ArchitectureNode = {
  id: string
  type: string
  position: { x: number; y: number }
  data: ArchitectureNodeData
}

export type ArchitectureEdge = {
  id: string
  source: string
  target: string
  type?: string
  label?: EdgeKind | string
  data?: { kind?: EdgeKind }
}

export type ArchitectureGraph = {
  nodes: ArchitectureNode[]
  edges: ArchitectureEdge[]
}

export type WorkspaceVersion = {
  id: string
  name: string
  description?: string
  graph: ArchitectureGraph
  createdAt: string
  updatedAt: string
}

export type Workspace = {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
  isDemo?: boolean
  demoKey?: string
  versions: WorkspaceVersion[]
  activeVersionId: string
  /** @deprecated migrated into versions[0].graph */
  graph?: ArchitectureGraph
}

export function emptyGraph(): ArchitectureGraph {
  return { nodes: [], edges: [] }
}

export function getActiveVersion(workspace: Workspace): WorkspaceVersion | undefined {
  return (
    workspace.versions.find((v) => v.id === workspace.activeVersionId) ??
    workspace.versions[0]
  )
}
