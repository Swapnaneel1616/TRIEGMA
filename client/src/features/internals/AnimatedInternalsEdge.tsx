import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  type EdgeProps,
} from '@xyflow/react'
import type { InternalsEdgeKind } from '@triegma/shared'
import { edgeVisual } from './edgeStyles'
import { edgePathOffset } from './serviceLayout'
import { useTheme } from '@/features/theme/ThemeProvider'
import './internals-flow.css'

export type InternalsEdgeData = {
  kind?: InternalsEdgeKind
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
  const kind = ((data as InternalsEdgeData | undefined)?.kind ?? 'http') as InternalsEdgeKind
  const visual = edgeVisual(kind, resolved === 'dark')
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
    typeof label === 'string' && label
      ? label
      : visual.label

  // Particle must live in the same SVG as the edge path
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
          className={`internals-edge__label internals-edge__label--${kind} nodrag nopan`}
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            borderColor: visual.stroke,
            color: visual.stroke,
          }}
        >
          {displayLabel}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}
