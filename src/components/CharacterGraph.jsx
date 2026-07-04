import React, { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react'

export default function CharacterGraph({ characters, relationships }) {
  const svgRef = useRef(null)
  const containerRef = useRef(null)
  const [expanded, setExpanded] = useState(false)
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 })
  const [hasLinks, setHasLinks] = useState(false)

  useEffect(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setDimensions({ width: rect.width || 600, height: expanded ? 600 : 400 })
  }, [expanded])

  useEffect(() => {
    if (!svgRef.current || !characters || characters.length === 0) return
    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const { width, height } = dimensions
    svg.attr('viewBox', `0 0 ${width} ${height}`)

    if (characters.length === 0) return

    const nodes = characters.map((c, i) => ({
      id: i,
      name: c.name || c.title || '?',
      role: c.role || '',
      importance: c.importance || (i === 0 ? 3 : 2),
      x: width / 2 + (Math.random() - 0.5) * 100,
      y: height / 2 + (Math.random() - 0.5) * 100,
    }))

    const links = []
    if (relationships && relationships.length > 0) {
      relationships.forEach(rel => {
        const srcName = rel.source_name || rel.source || ''
        const tgtName = rel.target_name || rel.target || ''
        const srcIdx = nodes.findIndex(n => n.name === srcName || n.name === tgtName)
        const tgtIdx = nodes.findIndex(n => n.name === (srcName === nodes[srcIdx]?.name ? tgtName : srcName))
        if (srcIdx >= 0 && tgtIdx >= 0 && srcIdx !== tgtIdx) {
          links.push({
            source: srcIdx,
            target: tgtIdx,
            type: rel.type || rel.relation || '关联',
          })
        }
      })
    }

    if (links.length === 0 && nodes.length > 1) {
      for (let i = 1; i < nodes.length; i++) {
        links.push({ source: 0, target: i, type: '关联' })
      }
    }

    setHasLinks(links.length > 0)

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(40))

    const g = svg.append('g')

    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', 'rgba(212,175,55,0.3)')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4,2')

    const nodeGroup = g.append('g')
      .selectAll('g')
      .data(nodes)
      .join('g')
      .call(d3.drag()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart()
          d.fx = d.x; d.fy = d.y
        })
        .on('drag', (event, d) => {
          d.fx = event.x; d.fy = event.y
        })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0)
          d.fx = null; d.fy = null
        }))

    const colorScale = d3.scaleOrdinal()
      .domain(['protagonist', 'antagonist', 'supporting', 'minor', ''])
      .range(['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#95a5a6'])

    nodeGroup.append('circle')
      .attr('r', d => 12 + d.importance * 4)
      .attr('fill', d => colorScale(d.role))
      .attr('stroke', '#1a1225')
      .attr('stroke-width', 2)

    nodeGroup.append('text')
      .text(d => d.name)
      .attr('x', 0)
      .attr('y', d => 20 + d.importance * 4)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--pangu-text)')
      .attr('font-size', '11px')
      .attr('pointer-events', 'none')

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y)

      nodeGroup.attr('transform', d => `translate(${d.x},${d.y})`)
    })

    return () => simulation.stop()
  }, [characters, relationships, dimensions])

  if (!characters || characters.length === 0) {
    return (
      <div className="chargraph-empty">
        <p>暂无角色数据，请在设定车间添加角色</p>
      </div>
    )
  }

  return (
    <div className={`chargraph ${expanded ? 'chargraph-expanded' : ''}`} ref={containerRef}>
      <div className="chargraph-header">
        <span>角色关系图谱 ({characters.length}人 · {relationships?.length || 0}条关联)</span>
        <div className="chargraph-actions">
          <button onClick={() => setExpanded(!expanded)} className="chargraph-btn" title={expanded ? '收起' : '展开'}>
            {expanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>
      <svg ref={svgRef} className="chargraph-svg"></svg>
      <div className="chargraph-hint">拖拽节点查看关系 · 缩放调整视角</div>
    </div>
  )
}
