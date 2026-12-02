import { useMemo, useState } from 'react'
import {
  CATALOG_ITEMS,
  CATALOG_TAXONOMY,
  TOPIC_ORDER,
  getSubtopicLabel,
  type CatalogItem,
  type CatalogTopic,
} from '@/lib/catalog/icons'
import './palette.css'

type Props = {
  onAdd: (item: CatalogItem) => void
}

export function Palette({ onAdd }: Props) {
  const [query, setQuery] = useState('')
  const [openTopic, setOpenTopic] = useState<CatalogTopic | null>('backend')
  const [openSub, setOpenSub] = useState<string | null>('load-balancer')

  const tree = useMemo(() => {
    const q = query.trim().toLowerCase()
    const filtered = CATALOG_ITEMS.filter(
      (item) =>
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.id.includes(q) ||
        item.provider.toLowerCase().includes(q) ||
        item.subtopic.includes(q),
    )

    return TOPIC_ORDER.map((topic) => {
      const topicItems = filtered.filter((i) => i.topic === topic)
      const subKeys = [
        ...new Set([
          ...Object.keys(CATALOG_TAXONOMY[topic].subtopics),
          ...topicItems.map((i) => i.subtopic),
        ]),
      ].filter((sub) => topicItems.some((i) => i.subtopic === sub))

      return {
        topic,
        label: CATALOG_TAXONOMY[topic].label,
        count: topicItems.length,
        subtopics: subKeys.map((sub) => ({
          id: sub,
          label: getSubtopicLabel(topic, sub),
          items: topicItems
            .filter((i) => i.subtopic === sub)
            .sort((a, b) => {
              // Custom mono items first within backend-ish groups
              if (a.provider === 'custom' && b.provider !== 'custom') return -1
              if (b.provider === 'custom' && a.provider !== 'custom') return 1
              return a.label.localeCompare(b.label)
            }),
        })),
      }
    }).filter((t) => t.count > 0)
  }, [query])

  const searching = query.trim().length > 0

  return (
    <aside className="palette">
      <div className="palette__search">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${CATALOG_ITEMS.length} services…`}
        />
      </div>
      <div className="palette__scroll">
        {tree.map((topic) => {
          const topicOpen = searching || openTopic === topic.topic
          return (
            <div key={topic.topic} className="palette__topic">
              <button
                type="button"
                className="palette__topic-btn"
                onClick={() =>
                  setOpenTopic((cur) => (cur === topic.topic ? null : topic.topic))
                }
              >
                <span>{topic.label}</span>
                <span className="palette__count">{topic.count}</span>
              </button>

              {topicOpen &&
                topic.subtopics.map((sub) => {
                  const subOpen = searching || openSub === `${topic.topic}:${sub.id}`
                  return (
                    <div key={sub.id} className="palette__sub">
                      <button
                        type="button"
                        className="palette__sub-btn"
                        onClick={() =>
                          setOpenSub((cur) =>
                            cur === `${topic.topic}:${sub.id}`
                              ? null
                              : `${topic.topic}:${sub.id}`,
                          )
                        }
                      >
                        <span>{sub.label}</span>
                        <span className="palette__count">{sub.items.length}</span>
                      </button>

                      {subOpen &&
                        sub.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`palette__item${item.mono ? ' palette__item--mono' : ''}`}
                            title={`${item.label} (${item.provider})`}
                            onClick={() => onAdd(item)}
                          >
                            <span className="palette__ico">
                              {item.icon ? (
                                <img src={item.icon} alt="" />
                              ) : (
                                item.label.slice(0, 2)
                              )}
                            </span>
                            <span className="palette__item-text">
                              <span className="palette__item-label">{item.label}</span>
                              {item.provider === 'custom' ? (
                                <span className="palette__pill">Custom</span>
                              ) : null}
                            </span>
                          </button>
                        ))}
                    </div>
                  )
                })}
            </div>
          )
        })}
      </div>
    </aside>
  )
}
