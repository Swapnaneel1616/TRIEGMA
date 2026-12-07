import { memo } from 'react'
import { Handle, Position, type NodeProps } from '@xyflow/react'
import { useInternalsFlow } from './InternalsFlowContext'
import './internals-flow.css'

export type MsNodeData = {
  name: string
  serviceId: string
  classCount: number
  folderCount: number
  fileCount: number
  attachmentCount: number
  dbEngine?: string
}

export type CodeNodeData = {
  kind: 'root' | 'folder' | 'file' | 'attachment' | 'class'
  name: string
  meta?: string
}

function MsServiceFlowNodeComponent({ data, selected }: NodeProps) {
  const d = data as unknown as MsNodeData
  const { openCodebase, requestDeleteService } = useInternalsFlow()
  const engine = (d.dbEngine ?? '').toLowerCase()
  return (
    <div className={`ms-flow-node${selected ? ' ms-flow-node--selected' : ''}`}>
      <Handle id="t-left" type="target" position={Position.Left} className="ms-flow-node__handle" />
      <Handle id="t-top" type="target" position={Position.Top} className="ms-flow-node__handle" />
      <Handle id="t-right" type="target" position={Position.Right} className="ms-flow-node__handle" />
      <Handle id="t-bottom" type="target" position={Position.Bottom} className="ms-flow-node__handle" />

      <div className="ms-flow-node__head">
        <div className="ms-flow-node__title-row">
          <span className="ms-flow-node__kind">microservice</span>
          <button
            type="button"
            className="ms-flow-node__delete nodrag nopan"
            title="Delete service"
            aria-label={`Delete ${d.name || 'service'}`}
            onClick={(e) => {
              e.stopPropagation()
              requestDeleteService(d.serviceId, d.name || 'this service')
            }}
          >
            <span aria-hidden>×</span>
          </button>
        </div>
        <strong>{d.name || 'Untitled'}</strong>
      </div>
      <div className="ms-flow-node__stats">
        <span>{d.classCount} cls</span>
        <span>{d.folderCount} dir</span>
        <span>{d.fileCount} file</span>
        {d.attachmentCount > 0 ? <span>{d.attachmentCount} attach</span> : null}
        {d.dbEngine ? (
          <span className={`ms-flow-node__engine ms-flow-node__engine--${engine}`}>{d.dbEngine}</span>
        ) : null}
      </div>
      <div className="ms-flow-node__actions">
        <button
          type="button"
          className="ms-flow-node__open nodrag nopan"
          onClick={(e) => {
            e.stopPropagation()
            openCodebase(d.serviceId)
          }}
        >
          Open codebase →
        </button>
        <button
          type="button"
          className="ms-flow-node__trash nodrag nopan"
          title="Delete service"
          aria-label={`Delete ${d.name || 'service'}`}
          onClick={(e) => {
            e.stopPropagation()
            requestDeleteService(d.serviceId, d.name || 'this service')
          }}
        >
          <TrashIcon />
        </button>
      </div>

      <Handle id="s-left" type="source" position={Position.Left} className="ms-flow-node__handle" />
      <Handle id="s-top" type="source" position={Position.Top} className="ms-flow-node__handle" />
      <Handle id="s-right" type="source" position={Position.Right} className="ms-flow-node__handle" />
      <Handle id="s-bottom" type="source" position={Position.Bottom} className="ms-flow-node__handle" />
    </div>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 3h6m-8 4h10m-9 0 1 13h6l1-13M10 11v6m4-6v6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CodeFlowNodeComponent({ data, selected }: NodeProps) {
  const d = data as unknown as CodeNodeData
  return (
    <div
      className={`code-flow-node code-flow-node--${d.kind}${
        selected ? ' code-flow-node--selected' : ''
      }`}
    >
      <Handle type="target" position={Position.Top} className="code-flow-node__handle" />
      <span className="code-flow-node__kind">{d.kind}</span>
      <strong>{d.name}</strong>
      {d.meta ? <span className="code-flow-node__meta">{d.meta}</span> : null}
      <Handle type="source" position={Position.Bottom} className="code-flow-node__handle" />
    </div>
  )
}

export const MsServiceFlowNode = memo(MsServiceFlowNodeComponent)
export const CodeFlowNode = memo(CodeFlowNodeComponent)

export const internalsNodeTypes = {
  msService: MsServiceFlowNode,
  codeUnit: CodeFlowNode,
}
