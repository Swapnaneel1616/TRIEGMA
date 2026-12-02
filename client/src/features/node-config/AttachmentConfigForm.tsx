import { useState } from 'react'
import type {
  MicroserviceAttachmentConfig,
  MicroserviceAttachmentKind,
} from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { ATTACHMENT_OPTIONS, defaultConfigFor } from './microserviceHelpers'

type Props = {
  kind: MicroserviceAttachmentKind
  initial?: MicroserviceAttachmentConfig
  title?: string
  confirmLabel?: string
  onConfirm: (config: MicroserviceAttachmentConfig) => void
  onCancel: () => void
}

function RadioGroup({
  name,
  value,
  options,
  onChange,
}: {
  name: string
  value: string
  options: Array<[string, string]>
  onChange: (value: string) => void
}) {
  return (
    <div className="config-drawer__radio">
      {options.map(([v, label]) => (
        <label key={v} className={value === v ? 'on' : undefined}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
          {label}
        </label>
      ))}
    </div>
  )
}

export function AttachmentConfigForm({
  kind,
  initial,
  title,
  confirmLabel = 'Add',
  onConfirm,
  onCancel,
}: Props) {
  const label = ATTACHMENT_OPTIONS.find((o) => o.kind === kind)?.label ?? kind
  const [config, setConfig] = useState<MicroserviceAttachmentConfig>(
    () => initial ?? defaultConfigFor(kind),
  )

  const patch = (partial: Partial<MicroserviceAttachmentConfig>) =>
    setConfig((c) => ({ ...c, ...partial }))

  return (
    <div className="ms-config-form">
      <div className="config-drawer__sec">{title ?? `Configure ${label}`}</div>
      <p className="config-drawer__hint">
        Custom algorithms only — no managed ALB/NLB providers inside a microservice.
      </p>

      {kind === 'rate_limiter' && (
        <RadioGroup
          name="rl"
          value={config.rateLimiterStrategy ?? 'token_bucket'}
          options={[
            ['token_bucket', 'Token bucket'],
            ['sliding_window', 'Sliding window'],
            ['fixed_window', 'Fixed window'],
          ]}
          onChange={(v) =>
            patch({
              rateLimiterStrategy: v as MicroserviceAttachmentConfig['rateLimiterStrategy'],
            })
          }
        />
      )}

      {kind === 'retry' && (
        <RadioGroup
          name="retry"
          value={config.retryAlgorithm ?? 'exponential_backoff'}
          options={[
            ['exponential_backoff', 'Exponential backoff'],
            ['fixed_interval', 'Fixed interval'],
            ['decorrelated_jitter', 'Decorrelated jitter'],
          ]}
          onChange={(v) =>
            patch({ retryAlgorithm: v as MicroserviceAttachmentConfig['retryAlgorithm'] })
          }
        />
      )}

      {kind === 'load_balancer' && (
        <>
          <div className="config-drawer__sec">Algorithm</div>
          <RadioGroup
            name="lb-algo"
            value={config.lbAlgorithm ?? 'least_conn'}
            options={[
              ['round_robin', 'Round robin'],
              ['least_conn', 'Least connections'],
              ['ip_hash', 'IP hash'],
              ['weighted', 'Weighted'],
              ['least_latency', 'Least latency'],
            ]}
            onChange={(v) =>
              patch({ lbAlgorithm: v as MicroserviceAttachmentConfig['lbAlgorithm'] })
            }
          />
          <div className="config-drawer__sec">Layer</div>
          <RadioGroup
            name="lb-layer"
            value={config.lbLayer ?? 'L7'}
            options={[
              ['L7', 'L7 — HTTP / HTTPS'],
              ['L4', 'L4 — TCP / UDP'],
            ]}
            onChange={(v) => patch({ lbLayer: v as 'L4' | 'L7' })}
          />
        </>
      )}

      {kind === 'redis' && (
        <>
          <div className="config-drawer__sec">Eviction</div>
          <RadioGroup
            name="redis-evict"
            value={config.redisEviction ?? 'allkeys-lru'}
            options={[
              ['allkeys-lru', 'allkeys-lru'],
              ['volatile-lru', 'volatile-lru'],
              ['allkeys-lfu', 'allkeys-lfu'],
              ['volatile-ttl', 'volatile-ttl'],
              ['noeviction', 'noeviction'],
            ]}
            onChange={(v) =>
              patch({ redisEviction: v as MicroserviceAttachmentConfig['redisEviction'] })
            }
          />
          <div className="config-drawer__sec">Persistence</div>
          <RadioGroup
            name="redis-persist"
            value={config.redisPersistence ?? 'none'}
            options={[
              ['none', 'None (cache)'],
              ['rdb', 'RDB snapshots'],
              ['aof', 'AOF'],
              ['rdb_aof', 'RDB + AOF'],
            ]}
            onChange={(v) =>
              patch({
                redisPersistence: v as MicroserviceAttachmentConfig['redisPersistence'],
              })
            }
          />
        </>
      )}

      {kind === 'circuit_breaker' && (
        <RadioGroup
          name="cb"
          value={config.circuitBreakerStrategy ?? 'consecutive_failures'}
          options={[
            ['consecutive_failures', 'Consecutive failures'],
            ['failure_rate', 'Failure rate'],
            ['slow_call_rate', 'Slow call rate'],
          ]}
          onChange={(v) =>
            patch({
              circuitBreakerStrategy: v as MicroserviceAttachmentConfig['circuitBreakerStrategy'],
            })
          }
        />
      )}

      {kind === 'cache' && (
        <RadioGroup
          name="cache"
          value={config.cacheStrategy ?? 'lru'}
          options={[
            ['lru', 'LRU'],
            ['lfu', 'LFU'],
            ['ttl', 'TTL'],
            ['write_through', 'Write-through'],
            ['write_behind', 'Write-behind'],
          ]}
          onChange={(v) =>
            patch({ cacheStrategy: v as MicroserviceAttachmentConfig['cacheStrategy'] })
          }
        />
      )}

      {kind === 'custom' && (
        <label className="ms-field">
          <span>Note</span>
          <input
            value={config.customNote ?? ''}
            onChange={(e) => patch({ customNote: e.target.value })}
            placeholder="Describe this custom piece"
          />
        </label>
      )}

      <div className="ms-config-form__actions">
        <Button size="sm" type="button" onClick={() => onConfirm(config)}>
          {confirmLabel}
        </Button>
        <Button size="sm" variant="ghost" type="button" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
