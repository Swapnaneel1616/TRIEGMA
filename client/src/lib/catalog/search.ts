import type { ArchitectureNodeData } from '@triegma/shared'
import { CATALOG_ITEMS, type CatalogItem } from './icons'

function scoreMatch(query: string, label: string, id: string): number {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const l = label.toLowerCase()
  const i = id.toLowerCase()
  if (l === q || i === q) return 1000
  if (l.startsWith(q)) return 800 - Math.min(l.length, 80)
  if (i.startsWith(q)) return 700 - Math.min(i.length, 80)
  const words = l.split(/[\s/_-]+/)
  if (words.some((w) => w.startsWith(q))) return 600
  if (l.includes(q)) return 400 - l.indexOf(q)
  if (i.includes(q)) return 300
  // fuzzy: all query chars in order
  let ti = 0
  for (const ch of q) {
    ti = l.indexOf(ch, ti)
    if (ti < 0) return 0
    ti += 1
  }
  return 100
}

/** Top catalog suggestions for inline rename (3–5). */
export function searchCatalog(query: string, limit = 5): CatalogItem[] {
  const q = query.trim()
  if (!q) return []
  const ranked = CATALOG_ITEMS.map((item) => ({
    item,
    score: scoreMatch(q, item.label, item.id),
  }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label))
  const seen = new Set<string>()
  const out: CatalogItem[] = []
  for (const { item } of ranked) {
    const key = item.label.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
    if (out.length >= limit) break
  }
  return out
}

export function findExactCatalogMatch(query: string): CatalogItem | undefined {
  const q = query.trim().toLowerCase()
  if (!q) return undefined
  return (
    CATALOG_ITEMS.find((i) => i.label.toLowerCase() === q) ??
    CATALOG_ITEMS.find((i) => i.id.toLowerCase() === q)
  )
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
}

/** Apply a catalog item onto existing node data (morph Redis → S3, etc.). */
export function morphToCatalogItem(
  current: ArchitectureNodeData,
  item: CatalogItem,
): ArchitectureNodeData {
  const isCustom = item.provider === 'custom' || item.id.includes('custom')
  const next: ArchitectureNodeData = {
    ...current,
    catalogId: item.id,
    label: item.label,
    category: item.topic,
    topic: item.topic,
    subtopic: item.subtopic,
    provider: item.provider,
    mono: item.mono,
    icon: item.icon || undefined,
    badge: item.defaultBadge,
  }

  // Reset kind-specific fields, then set for new kind
  delete next.loadBalancer
  delete next.database
  delete next.rateLimiter
  delete next.circuitBreaker

  if (item.kind === 'load_balancer') {
    const isNlb = /nlb|network load/i.test(item.label) || item.id.includes('network-load')
    next.loadBalancer = {
      provider: isCustom ? 'custom' : isNlb ? 'aws_nlb' : 'aws_alb',
      layer: isNlb ? 'L4' : 'L7',
      algorithm: isCustom ? 'least_conn' : undefined,
    }
  }
  if (item.kind === 'database') {
    next.database = {
      engine: isCustom ? 'custom' : 'postgres',
      partitioning: 'none',
      replication: 'none',
    }
  }
  if (item.kind === 'rate_limiter') {
    next.rateLimiter = { strategy: 'token_bucket' }
    next.badge = 'token_bucket'
  }
  if (item.kind === 'circuit_breaker') {
    next.circuitBreaker = { failureThreshold: 5 }
  }

  // Keep microservice internals when still an app-ish node
  if (!current.internals) delete next.internals

  return next
}

/** Keep / create a custom service when the typed name is not in the catalog. */
export function applyCustomServiceLabel(
  current: ArchitectureNodeData,
  label: string,
): ArchitectureNodeData {
  const trimmed = label.trim() || 'Custom Service'
  const slug = slugify(trimmed) || 'service'
  const alreadyCustom =
    current.provider === 'custom' || current.catalogId.startsWith('custom-')
  return {
    ...current,
    label: trimmed,
    catalogId: alreadyCustom ? current.catalogId : `custom-${slug}`,
    provider: 'custom',
    mono: true,
    badge: 'custom',
    // Keep icon if any; custom marks use initials fallback when missing
    category: current.topic ?? current.category ?? 'backend',
    topic: current.topic ?? 'backend',
    subtopic: current.subtopic ?? 'api-services',
  }
}

export function commitNodeLabel(
  current: ArchitectureNodeData,
  draft: string,
  chosen?: CatalogItem | null,
): ArchitectureNodeData {
  if (chosen) return morphToCatalogItem(current, chosen)
  const exact = findExactCatalogMatch(draft)
  if (exact) return morphToCatalogItem(current, exact)
  const trimmed = draft.trim()
  if (!trimmed || trimmed === current.label) return { ...current, label: current.label }
  // Same label, already custom
  if (trimmed.toLowerCase() === current.label.toLowerCase()) {
    return { ...current, label: trimmed }
  }
  return applyCustomServiceLabel(current, trimmed)
}
