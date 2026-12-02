import { memo } from 'react'
import { Handle, Position, useReactFlow, type NodeProps } from '@xyflow/react'
import type { ArchitectureNodeData } from '@triegma/shared'
import './service-node.css'

function ServiceNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as ArchitectureNodeData
  const { deleteElements } = useReactFlow()
  const serviceCount = nodeData.internals?.services?.length ?? 0

  return (
    <div
      className={`service-node${selected ? ' service-node--selected' : ''}${
        nodeData.mono ? ' service-node--mono' : ''
      }`}
    >
      <button
        type="button"
        className="service-node__delete"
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
      <div className="service-node__label">{nodeData.label}</div>
      {nodeData.badge ? <span className="service-node__badge">{nodeData.badge}</span> : null}
      {serviceCount > 0 ? (
        <span className="service-node__badge service-node__badge--soft">
          {serviceCount} ms
        </span>
      ) : null}
      <Handle type="source" position={Position.Right} className="service-node__handle" />
    </div>
  )
}

export const ServiceNode = memo(ServiceNodeComponent)
