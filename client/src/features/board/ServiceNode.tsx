import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { Handle, Position, useReactFlow, type NodeProps } from '@xyflow/react'
import type { ArchitectureNodeData } from '@triegma/shared'
import { getCatalogItem, type CatalogItem } from '@/lib/catalog/icons'
import { commitNodeLabel, searchCatalog } from '@/lib/catalog/search'
import { isDesignableNode } from '@/features/node-config/serviceGuides'
import { useBoardCallbacks } from './BoardCallbacks'
import './service-node.css'

function ServiceNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as ArchitectureNodeData
  const { deleteElements } = useReactFlow()
  const { updateNodeData, goInside } = useBoardCallbacks()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(nodeData.label)
  const [highlight, setHighlight] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const catalog = getCatalogItem(nodeData.catalogId)
  const designable = isDesignableNode({
    catalogId: nodeData.catalogId,
    label: nodeData.label,
    kind: catalog?.kind,
    topic: catalog?.topic ?? nodeData.topic,
    subtopic: catalog?.subtopic ?? nodeData.subtopic,
    provider: catalog?.provider ?? nodeData.provider,
  })
  const serviceCount = nodeData.internals?.services?.length ?? 0
  const isCustom =
    nodeData.provider === 'custom' ||
    nodeData.badge === 'custom' ||
    nodeData.catalogId.startsWith('custom-')

  const suggestions = useMemo(() => (editing ? searchCatalog(draft, 5) : []), [editing, draft])

  useEffect(() => {
    if (!editing) setDraft(nodeData.label)
  }, [nodeData.label, editing])

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [editing])

  useEffect(() => {
    setHighlight(0)
  }, [draft])

  const finish = (chosen?: CatalogItem | null) => {
    const next = commitNodeLabel(nodeData, draft, chosen)
    updateNodeData(id, next)
    setEditing(false)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlight((h) => Math.min(h + 1, Math.max(suggestions.length - 1, 0)))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlight((h) => Math.max(h - 1, 0))
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      finish(suggestions[highlight] ?? null)
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setDraft(nodeData.label)
      setEditing(false)
    }
  }

  return (
    <div
      className={`service-node${selected ? ' service-node--selected' : ''}${
        nodeData.mono ? ' service-node--mono' : ''
      }${editing ? ' service-node--editing' : ''}`}
    >
      <button
        type="button"
        className="service-node__delete nodrag nopan"
        title="Remove from board"
        aria-label={`Remove ${nodeData.label}`}
        onClick={(e) => {
          e.stopPropagation()
          deleteElements({ nodes: [{ id }] })
        }}
      >
        ✕
      </button>

      <Handle type="target" position={Position.Left} className="service-node__handle" />

      <div className="service-node__ico">
        {nodeData.icon ? (
          <img src={nodeData.icon} alt="" />
        ) : (
          <span>{nodeData.label.slice(0, 2).toUpperCase()}</span>
        )}
      </div>

      {editing ? (
        <div className="service-node__edit nodrag nopan" onClick={(e) => e.stopPropagation()}>
          <input
            ref={inputRef}
            className="service-node__input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => {
              // Defer so suggestion mousedown can fire first
              window.setTimeout(() => {
                if (document.activeElement === inputRef.current) return
                finish(null)
              }, 120)
            }}
            aria-autocomplete="list"
            aria-label="Rename service"
          />
          {suggestions.length > 0 ? (
            <ul className="service-node__suggest" role="listbox">
              {suggestions.map((item, idx) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`service-node__suggest-item${
                      idx === highlight ? ' service-node__suggest-item--on' : ''
                    }`}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      finish(item)
                    }}
                    onMouseEnter={() => setHighlight(idx)}
                  >
                    {item.icon ? <img src={item.icon} alt="" /> : <span className="dot" />}
                    <span className="service-node__suggest-label">{item.label}</span>
                    <span className="service-node__suggest-meta">{item.provider}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : draft.trim() &&
            draft.trim().toLowerCase() !== nodeData.label.toLowerCase() ? (
            <div className="service-node__suggest-empty">
              Will save as <strong>Custom service</strong>
            </div>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          className="service-node__label nodrag nopan"
          title="Click to rename"
          onClick={(e) => {
            e.stopPropagation()
            setEditing(true)
          }}
        >
          {nodeData.label}
        </button>
      )}

      <div className="service-node__badges">
        {nodeData.badge ? <span className="service-node__badge">{nodeData.badge}</span> : null}
        {isCustom ? <span className="service-node__badge service-node__badge--custom">Custom</span> : null}
        {serviceCount > 0 ? (
          <span className="service-node__badge service-node__badge--soft">
            {serviceCount} ms
          </span>
        ) : null}
      </div>

      {designable && selected && !editing ? (
        <button
          type="button"
          className="service-node__inside nodrag nopan"
          onClick={(e) => {
            e.stopPropagation()
            goInside(id)
          }}
        >
          Go inside →
        </button>
      ) : null}

      <Handle type="source" position={Position.Right} className="service-node__handle" />
    </div>
  )
}

export const ServiceNode = memo(ServiceNodeComponent)
