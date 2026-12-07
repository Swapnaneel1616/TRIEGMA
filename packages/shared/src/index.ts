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

/** How microservices / code units connect inside an API node */
export type InternalsEdgeKind =
  | 'http'
  | 'grpc'
  | 'async'
  | 'sql'
  | 'cache'
  | 'calls'
  | 'depends'
  /** Codebase structure: package containment */
  | 'contains'
  /** Codebase structure: root owns a class */
  | 'owns'
  /** Codebase structure: folder → source file */
  | 'file'

export type InternalsEdge = {
  id: string
  source: string
  target: string
  kind: InternalsEdgeKind
  label?: string
}

export type NodeInternals = {
  /** User entered “Design your way” for this node */
  designed: boolean
  services: MicroserviceDef[]
  /** Connections between microservices on the inner playground */
  edges?: InternalsEdge[]
  /** Canvas positions for microservice nodes */
  positions?: Record<string, { x: number; y: number }>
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
  /** When bumped in client demos, localStorage demo boards refresh from definitions */
  demoRevision?: number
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

/** Incremental canvas edits — prefer these over full graph rewrites */
export type GraphPatch =
  | { op: 'add_node'; node: ArchitectureNode }
  | { op: 'remove_node'; nodeId: string }
  | {
      op: 'update_node'
      nodeId: string
      data?: Partial<ArchitectureNodeData>
      position?: { x: number; y: number }
    }
  | { op: 'add_edge'; edge: ArchitectureEdge }
  | { op: 'remove_edge'; edgeId: string }
  | {
      op: 'update_edge'
      edgeId: string
      label?: string
      data?: { kind?: EdgeKind }
    }
  | { op: 'set_internals'; nodeId: string; internals: NodeInternals }
  | { op: 'add_microservice'; nodeId: string; service: MicroserviceDef }
  | {
      op: 'update_microservice'
      nodeId: string
      serviceId: string
      service: Partial<MicroserviceDef>
    }

export type AgentMode = 'interview' | 'critique' | 'evolve' | 'design_internals'

export type GraphDigestNode = {
  id: string
  label: string
  topic?: NodeTopic
  catalogId: string
  badge?: string
  hasInternals: boolean
}

export type GraphDigestEdge = {
  id: string
  source: string
  target: string
  kind: string
}

export type GraphDigest = {
  tierGuess: 'local' | 'dockerized' | 'cloud' | 'unspecified'
  nodes: GraphDigestNode[]
  edges: GraphDigestEdge[]
  stats: {
    nodeCount: number
    edgeCount: number
    cacheCount: number
    queueCount: number
    dbCount: number
    apiCount: number
  }
  warnings: string[]
}

export type ArchitectTradeoff = {
  chose: string
  rejected: string
  why: string
}

export type ArchitectProposal = {
  proposalId: string
  summary: string
  rationale: string[]
  tradeoffs: ArchitectTradeoff[]
  patches: GraphPatch[]
  newVersionSuggestion?: {
    name: string
    description: string
    basedOnVersionId: string
  }
  risksCalledOut: string[]
  alignmentToBrief: string[]
}

/** One supervised example for Architect fine-tuning (JSONL row) */
export type ArchitectTrainExample = {
  id: string
  mode: AgentMode
  demoKey: string
  fromTier: 'local' | 'dockerized' | 'cloud' | 'broken'
  toTier: 'local' | 'dockerized' | 'cloud'
  brief: {
    problemStatement: string
    functionalRequirements: string[]
    nonFunctionalRequirements: string[]
    constraints: string[]
    targetTier: 'local' | 'dockerized' | 'cloud'
    evolveFrom?: 'local' | 'dockerized'
    evolveTo?: 'dockerized' | 'cloud'
    assumptions: string[]
  }
  digest: GraphDigest
  /** Compact graph snapshot the model sees (not full React Flow dump) */
  inputGraph: ArchitectureGraph
  proposal: ArchitectProposal
  meta: {
    source: 'evolve_gold' | 'repair' | 'partial_repair'
    removedNodeIds?: string[]
    paraphraseIndex?: number
  }
}
