import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react'
import type { InternalsEdgeKind } from '@triegma/shared'
import { EDGE_KIND_OPTIONS, edgeVisual, optionsForEdgeContext } from './edgeStyles'
import { edgePathOffset } from './serviceLayout'
import { useInternalsFlow } from './InternalsFlowContext'
import { useTheme } from '@/features/theme/ThemeProvider'
import './internals-flow.css'

export type InternalsEdgeData = {
  kind?: InternalsEdgeKind
  /** Click label to change kind */
  editable?: boolean
  /** Restrict picker options */
  allowedKinds?: InternalsEdgeKind[]
  /** Which option set to prefer */
  context?: 'service' | 'codebase'
}

function edgePathFor(
  props: {
    sourceX: number
    sourceY: number
    targetX: number
    targetY: number
    sourcePosition: EdgeProps['sourcePosition']
    targetPosition: EdgeProps['targetPosition']
  },
  offset: number,
) {
  try {
    return getSmoothStepPath({
      ...props,
      borderRadius: 16,
      offset,
    })
  } catch {
    return getBezierPath(props)
  }
}

export function AnimatedInternalsEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  style,
  label,
}: EdgeProps) {
  const { resolved } = useTheme()
  const { changeEdgeKind } = useInternalsFlow()
  const edgeData = data as InternalsEdgeData | undefined
  const kind = (edgeData?.kind ?? 'http') as InternalsEdgeKind
  const editable = Boolean(edgeData?.editable)
  const visual = edgeVisual(kind, resolved === 'dark')
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const menuOptions = useMemo(
    () =>
      optionsForEdgeContext(edgeData?.context ?? 'service', edgeData?.allowedKinds) ||
      EDGE_KIND_OPTIONS,
    [edgeData?.allowedKinds, edgeData?.context],
  )

  const [edgePath, labelX, labelY] = edgePathFor(
    {
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
    },
    edgePathOffset(kind),
  )

  const displayLabel =
    typeof label === 'string' && label ? label : visual.label

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: visual.stroke,
          strokeWidth: visual.strokeWidth,
          strokeDasharray: visual.dash ?? (visual.animated ? '6 10' : undefined),
        }}
        className={visual.animated ? 'internals-edge internals-edge--animated' : 'internals-edge'}
      />
      {visual.animated ? (
        <g>
          <circle r="3.5" fill={visual.stroke} className="internals-edge__particle">
            <animateMotion dur="1.6s" repeatCount="indefinite" path={edgePath} />
          </circle>
        </g>
      ) : null}
      <EdgeLabelRenderer>
        <div
          ref={menuRef}
          className={`internals-edge__label-wrap nodrag nopan${
            editable ? ' internals-edge__label-wrap--editable' : ''
          }`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
          }}
        >
          {editable ? (
            <button
              type="button"
              className={`internals-edge__label internals-edge__label--${kind} internals-edge__label--btn`}
              style={{ borderColor: visual.stroke, color: visual.stroke }}
              title="Change edge style"
              aria-expanded={open}
              onClick={(e) => {
                e.stopPropagation()
                setOpen((v) => !v)
              }}
            >
              {displayLabel}
            </button>
          ) : (
            <div
              className={`internals-edge__label internals-edge__label--${kind}`}
              style={{ borderColor: visual.stroke, color: visual.stroke }}
            >
              {displayLabel}
            </div>
          )}

          {editable && open ? (
            <div className="internals-edge__menu" role="listbox" aria-label="Edge style">
              {menuOptions.map((o) => (
                <button
                  key={o.kind}
                  type="button"
                  role="option"
                  aria-selected={o.kind === kind}
                  className={`internals-edge__menu-item${
                    o.kind === kind ? ' internals-edge__menu-item--active' : ''
                  }`}
                  onClick={(e) => {
                    e.stopPropagation()
                    changeEdgeKind(id, o.kind)
                    setOpen(false)
                  }}
                >
                  <strong>{o.label}</strong>
                  <span>{o.hint}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
