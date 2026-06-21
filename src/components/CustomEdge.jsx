import React, { memo } from 'react'
import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react'
import { X } from 'lucide-react'

function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  markerEnd
}) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition
  })

  const typeLabel = data?.type === 'reference' ? '参考' : '数据'

  return (
    <>
      <defs>
        <linearGradient id={`edge-gradient-${id}`} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#5d9cec" />
        </linearGradient>
        <marker
          id={`arrow-${id}`}
          markerWidth="10"
          markerHeight="10"
          refX="9"
          refY="3"
          orient="auto"
          markerUnits="strokeWidth"
        >
          <path d="M0,0 L0,6 L9,3 z" fill="#d4af37" />
        </marker>
      </defs>

      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: `url(#edge-gradient-${id})`,
          strokeWidth: selected ? 3 : 2,
          filter: selected ? 'drop-shadow(0 0 4px #d4af37)' : 'none'
        }}
        markerEnd={markerEnd || `url(#arrow-${id})`}
      />

      {/* 流动粒子 */}
      <path
        d={edgePath}
        fill="none"
        stroke="#ffffff"
        strokeWidth="3"
        strokeDasharray="6 18"
        className="pixel-edge-particles"
        style={{ pointerEvents: 'none' }}
      />

      <EdgeLabelRenderer>
        <div
          className="pixel-edge-label"
          style={{
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`
          }}
        >
          <span className="pixel-edge-type">{typeLabel}</span>
          <button
            className="pixel-edge-delete"
            onPointerDown={(e) => {
              e.stopPropagation()
              e.preventDefault()
              data?.onDelete?.(id)
            }}
            title="断开连接"
          >
            <X size={12} />
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

export default memo(CustomEdge)
