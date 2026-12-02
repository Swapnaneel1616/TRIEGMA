import type {
  MicroserviceAttachment,
  MicroserviceAttachmentConfig,
  MicroserviceAttachmentKind,
  MicroserviceDef,
  MicroserviceTreeItem,
  NodeInternals,
} from '@triegma/shared'

export const ATTACHMENT_OPTIONS: Array<{ kind: MicroserviceAttachmentKind; label: string }> = [
  { kind: 'rate_limiter', label: 'Rate limiter' },
  { kind: 'retry', label: 'Retry' },
  { kind: 'load_balancer', label: 'Custom load balancer' },
  { kind: 'redis', label: 'Redis' },
  { kind: 'circuit_breaker', label: 'Circuit breaker' },
  { kind: 'cache', label: 'Cache' },
  { kind: 'custom', label: 'Custom' },
]

export function newId() {
  return crypto.randomUUID()
}

export function emptyInternals(): NodeInternals {
  return { designed: true, services: [] }
}

export function createService(name = 'New-Service'): MicroserviceDef {
  return {
    id: newId(),
    name,
    classes: [],
    tree: [],
    attachments: [],
  }
}

export function createTreeItem(type: 'folder' | 'file', name: string): MicroserviceTreeItem {
  return {
    id: newId(),
    type,
    name,
    children: type === 'folder' ? [] : undefined,
    attachments: type === 'file' ? [] : undefined,
  }
}

export function defaultConfigFor(kind: MicroserviceAttachmentKind): MicroserviceAttachmentConfig {
  switch (kind) {
    case 'rate_limiter':
      return { rateLimiterStrategy: 'token_bucket' }
    case 'retry':
      return { retryAlgorithm: 'exponential_backoff' }
    case 'load_balancer':
      return { lbAlgorithm: 'least_conn', lbLayer: 'L7' }
    case 'redis':
      return { redisEviction: 'allkeys-lru', redisPersistence: 'none' }
    case 'circuit_breaker':
      return { circuitBreakerStrategy: 'consecutive_failures' }
    case 'cache':
      return { cacheStrategy: 'lru' }
    case 'custom':
      return { customNote: '' }
  }
}

export function createAttachment(
  kind: MicroserviceAttachmentKind,
  config?: MicroserviceAttachmentConfig,
): MicroserviceAttachment {
  const label = ATTACHMENT_OPTIONS.find((o) => o.kind === kind)?.label ?? kind
  const resolved = config ?? defaultConfigFor(kind)
  return { id: newId(), kind, label, config: resolved }
}

export function attachmentSummary(a: MicroserviceAttachment): string {
  const c = a.config
  switch (a.kind) {
    case 'rate_limiter':
      return `${a.label ?? 'Rate limiter'} · ${c?.rateLimiterStrategy ?? 'token_bucket'}`
    case 'retry':
      return `${a.label ?? 'Retry'} · ${c?.retryAlgorithm ?? 'exponential_backoff'}`
    case 'load_balancer':
      return `Custom LB · ${c?.lbAlgorithm ?? 'least_conn'}${c?.lbLayer ? ` · ${c.lbLayer}` : ''}`
    case 'redis':
      return `Redis · ${c?.redisEviction ?? 'allkeys-lru'}${
        c?.redisPersistence && c.redisPersistence !== 'none' ? ` · ${c.redisPersistence}` : ''
      }`
    case 'circuit_breaker':
      return `Circuit breaker · ${c?.circuitBreakerStrategy ?? 'consecutive_failures'}`
    case 'cache':
      return `Cache · ${c?.cacheStrategy ?? 'lru'}`
    case 'custom':
      return c?.customNote?.trim() ? `Custom · ${c.customNote.trim()}` : 'Custom'
  }
}
