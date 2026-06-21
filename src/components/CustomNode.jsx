import React, { memo } from 'react'
import { Handle, Position } from '@xyflow/react'
import { NODE_TYPES } from '../constants/nodeTypes'

function CustomNode({ data, selected }) {
  const config = NODE_TYPES[data.type] || NODE_TYPES.input
  const { label, color, bg } = config

  return (
    <div
      className={[
        'pixel-node',
        selected ? 'pixel-node-selected' : ''
      ].join(' ')}
      style={{
        backgroundColor: bg,
        borderColor: color,
        boxShadow: selected ? `0 0 0 2px ${color}, 4px 4px 0 rgba(0,0,0,0.5)` : '4px 4px 0 rgba(0,0,0,0.5)'
      }}
    >
      <div className="pixel-node-header" style={{ backgroundColor: color }}>
        <span className="pixel-node-label">{label}</span>
      </div>

      <div className="pixel-node-body">
        <h4 className="pixel-node-title" style={{ color }}>
          {data.title || '未命名'}
        </h4>
        {data.subtitle && (
          <p className="pixel-node-subtitle">{data.subtitle}</p>
        )}
        <p className="pixel-node-desc">
          {data.description || '暂无描述'}
        </p>
        {data.tags?.length > 0 && (
          <div className="pixel-node-tags">
            {data.tags.slice(0, 3).map((tag, i) => (
              <span key={i} className="pixel-node-tag" style={{ borderColor: color, color }}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <Handle
        type="target"
        position={Position.Left}
        id="target"
        className="pixel-handle pixel-handle-left"
        isConnectableStart={false}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="source"
        className="pixel-handle pixel-handle-right"
        isConnectableEnd={false}
      />
    </div>
  )
}

export default memo(CustomNode)
