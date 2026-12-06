import type { ArchitectureNodeData, LbAlgorithm, LoadBalancerProvider } from '@triegma/shared'
import type { CatalogItem } from '@/lib/catalog/icons'
import { ServiceGuide } from './ServiceGuide'
import { isDesignableNode, type GuideContext } from './serviceGuides'
import './config-drawer.css'

type Props = {
  data: ArchitectureNodeData
  catalogItem?: CatalogItem
  onChange: (next: ArchitectureNodeData) => void
  onClose: () => void
}

function badgeFor(data: ArchitectureNodeData, kind?: string): string | undefined {
  if (kind === 'load_balancer') {
    if (data.loadBalancer?.provider === 'custom') {
      return data.loadBalancer.algorithm ?? 'custom'
    }
    return data.loadBalancer?.layer ?? data.badge
  }
  if (kind === 'database' && data.database) {
    const parts = [data.database.partitioning, data.database.replication].filter(
      (p) => p && p !== 'none',
    )
    return parts.length ? parts.join(' · ') : data.badge
  }
  return data.badge
}

function guideCtx(data: ArchitectureNodeData, catalogItem?: CatalogItem): GuideContext {
  return {
    catalogId: data.catalogId,
    label: data.label,
    kind: catalogItem?.kind,
    topic: catalogItem?.topic ?? data.topic,
    subtopic: catalogItem?.subtopic ?? data.subtopic,
    provider: catalogItem?.provider ?? data.provider,
  }
}

export function ConfigDrawer({ data, catalogItem, onChange, onClose }: Props) {
  const kind = catalogItem?.kind ?? 'generic'
  const ctx = guideCtx(data, catalogItem)
  const designable = isDesignableNode(ctx)

  const patch = (partial: Partial<ArchitectureNodeData>) => {
    const next = { ...data, ...partial }
    next.badge = badgeFor(next, kind)
    onChange(next)
  }

  if (designable) {
    return (
      <aside className="config-drawer">
        <div className="config-drawer__head">
          <h2>{data.label}</h2>
          <button type="button" className="config-drawer__close" onClick={onClose}>
            ✕
          </button>
        </div>
        <p className="config-drawer__hint">
          This is an API / app node. Use <strong>Go inside →</strong> on the node to design
          microservices, folders, and files on the full canvas.
        </p>
      </aside>
    )
  }

  return (
    <aside className="config-drawer">
      <div className="config-drawer__head">
        <h2>{data.label}</h2>
        <button type="button" className="config-drawer__close" onClick={onClose}>
          ✕
        </button>
      </div>

      <>
          {kind === 'load_balancer' && (
            <>
              <div className="config-drawer__sec">Provider</div>
              <div className="config-drawer__radio">
                {(
                  [
                    ['aws_alb', 'AWS ALB'],
                    ['aws_nlb', 'AWS NLB'],
                    ['custom', 'Custom LB'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={data.loadBalancer?.provider === value ? 'on' : undefined}
                  >
                    <input
                      type="radio"
                      name="lb-provider"
                      checked={data.loadBalancer?.provider === value}
                      onChange={() =>
                        patch({
                          loadBalancer: {
                            provider: value as LoadBalancerProvider,
                            layer: value === 'aws_nlb' ? 'L4' : 'L7',
                            algorithm:
                              value === 'custom'
                                ? data.loadBalancer?.algorithm ?? 'least_conn'
                                : undefined,
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>

              {data.loadBalancer?.provider === 'custom' && (
                <>
                  <div className="config-drawer__sec">Algorithm</div>
                  <div className="config-drawer__radio">
                    {(
                      [
                        ['round_robin', 'Round robin'],
                        ['least_conn', 'Least connections'],
                        ['ip_hash', 'IP hash'],
                        ['weighted', 'Weighted'],
                      ] as const
                    ).map(([value, label]) => (
                      <label
                        key={value}
                        className={data.loadBalancer?.algorithm === value ? 'on' : undefined}
                      >
                        <input
                          type="radio"
                          name="lb-algo"
                          checked={data.loadBalancer?.algorithm === value}
                          onChange={() =>
                            patch({
                              loadBalancer: {
                                ...data.loadBalancer!,
                                algorithm: value as LbAlgorithm,
                              },
                            })
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </>
              )}

              <div className="config-drawer__sec">Layer</div>
              <div className="config-drawer__radio">
                {(['L7', 'L4'] as const).map((layer) => (
                  <label
                    key={layer}
                    className={data.loadBalancer?.layer === layer ? 'on' : undefined}
                  >
                    <input
                      type="radio"
                      name="lb-layer"
                      checked={data.loadBalancer?.layer === layer}
                      onChange={() =>
                        patch({
                          loadBalancer: {
                            ...(data.loadBalancer ?? { provider: 'aws_alb' }),
                            layer,
                          },
                        })
                      }
                    />
                    {layer === 'L7' ? 'L7 — HTTP / HTTPS' : 'L4 — TCP / UDP'}
                  </label>
                ))}
              </div>
            </>
          )}

          {kind === 'database' && (
            <>
              <div className="config-drawer__sec">Partitioning</div>
              <div className="config-drawer__radio">
                {(
                  [
                    ['none', 'None'],
                    ['hash', 'Hash'],
                    ['range', 'Range'],
                    ['geo', 'Geo'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={data.database?.partitioning === value ? 'on' : undefined}
                  >
                    <input
                      type="radio"
                      name="db-part"
                      checked={data.database?.partitioning === value}
                      onChange={() =>
                        patch({
                          database: {
                            engine: data.database?.engine ?? 'postgres',
                            partitioning: value,
                            replication: data.database?.replication ?? 'none',
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="config-drawer__sec">Replication</div>
              <div className="config-drawer__radio">
                {(
                  [
                    ['none', 'None'],
                    ['primary_replica', 'Primary–replica'],
                    ['leaderless', 'Leaderless'],
                    ['quorum', 'Quorum (N/W/R)'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={data.database?.replication === value ? 'on' : undefined}
                  >
                    <input
                      type="radio"
                      name="db-repl"
                      checked={data.database?.replication === value}
                      onChange={() =>
                        patch({
                          database: {
                            engine: data.database?.engine ?? 'postgres',
                            partitioning: data.database?.partitioning ?? 'none',
                            replication: value,
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </>
          )}

          {kind === 'rate_limiter' && (
            <>
              <div className="config-drawer__sec">Strategy</div>
              <div className="config-drawer__radio">
                {(
                  [
                    ['token_bucket', 'Token bucket'],
                    ['sliding_window', 'Sliding window'],
                    ['fixed_window', 'Fixed window'],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={data.rateLimiter?.strategy === value ? 'on' : undefined}
                  >
                    <input
                      type="radio"
                      name="rl"
                      checked={data.rateLimiter?.strategy === value}
                      onChange={() =>
                        patch({
                          rateLimiter: { strategy: value },
                          badge: value,
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
            </>
          )}

          <ServiceGuide ctx={ctx} />
      </>
    </aside>
  )
}
