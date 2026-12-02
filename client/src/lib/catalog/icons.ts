import {
  CATALOG_ITEMS,
  CATALOG_TAXONOMY,
  type CatalogItem,
  type CatalogKind,
  type CatalogTopic,
} from './catalog.generated'

export type { CatalogItem, CatalogKind, CatalogTopic }
export { CATALOG_ITEMS, CATALOG_TAXONOMY }

/** @deprecated use CATALOG_ITEMS */
export const CATALOG = CATALOG_ITEMS

export const TOPIC_ORDER: CatalogTopic[] = ['frontend', 'backend', 'devops', 'cloud']

export function getCatalogItem(id: string): CatalogItem | undefined {
  return CATALOG_ITEMS.find((item) => item.id === id)
}

export function getSubtopicLabel(topic: CatalogTopic, subtopic: string): string {
  return CATALOG_TAXONOMY[topic]?.subtopics[subtopic] ?? subtopic
}
