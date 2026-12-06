import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  MarkerType,
  type EdgeProps,
} from '@xyflow/react'
import './board-edge.css'

const KIND_STYLE: Record<
  string,
  { stroke: string; dash?: string; animated: boolean }
> = {
  dns: { stroke: '#6b7c93', animated: true },
  cdn: { stroke: '#3b6ea5', animated: true },
  http: { stroke: '#3b6ea5', animated: true },
  grpc: { stroke: '#2a7a68', animated: true },
  sql: { stroke: '#3d7a4a', animated: true },
  cache: { stroke: '#c2783a', dash: '4 6', animated: true },
  async: { stroke: '#b07a28', dash: '7 5', animated: true },
  'runs-on': { stroke: '#7a808a', dash: '2 4', animated: false },
  store: { stroke: '#5c6570', animated: true },
  generic: { stroke: '#8b939e', animated: false },
}

export function BoardEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  style,
  markerEnd,
}: EdgeProps) {
  const kind = typeof label === 'string' && label ? label : 'http'
  const visual = KIND_STYLE[kind] ?? KIND_STYLE.generic
  let path: string
  let labelX: number
  let labelY: number
  try {
    ;[path, labelX, labelY] = getSmoothStepPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
      borderRadius: 12,
      offset: 12,
    })
  } catch {
    ;[path, labelX, labelY] = getBezierPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
    })
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        style={{
          ...style,
          stroke: visual.stroke,
          strokeWidth: 1.75,
          strokeDasharray: visual.dash,
          opacity: 0.9,
        }}
        className={visual.animated ? 'board-edge board-edge--flow' : 'board-edge'}
      />
      {visual.animated ? (
        <g>
          <circle r="2.8" fill={visual.stroke} className="board-edge__particle">
            <animateMotion dur="1.8s" repeatCount="indefinite" path={path} />
          </circle>
        </g>
      ) : null}
      {typeof label === 'string' && label ? (
        <EdgeLabelRenderer>
          <div
            className="board-edge__label nodrag nopan"
            style={{
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              borderColor: visual.stroke,
              color: visual.stroke,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  )
}

export const boardEdgeTypes = { board: BoardEdge }

export const boardDefaultEdgeOptions = {
  type: 'board' as const,
  markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16 },
}
