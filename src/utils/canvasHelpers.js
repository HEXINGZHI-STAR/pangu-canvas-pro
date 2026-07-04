/**
 * 画布节点操作辅助函数
 *
 * 为 CanvasPage 实现提供节点 CRUD、批量操作、拓扑分析等辅助函数。
 * 对应调研报告 B3：画布系统完全未接入。
 *
 * 与现有资源协同：
 *   - 节点类型定义：src/constants/nodeTypes.js（10 种类型）
 *   - 布局算法：src/utils/layout.js（dagre + mind map）
 *   - Store：src/store/canvas.js（已存在但无消费方）
 *
 * 用法：
 *   import { createNode, updateNodeData, getNodesByType, getConnectedNodes } from '../utils/canvasHelpers'
 */

import { NODE_TYPES } from '../constants/nodeTypes'

/**
 * 创建新节点
 * @param {string} type - 节点类型（character/scene/plot/chapter/...）
 * @param {object} [customData={}] - 自定义数据（覆盖 defaultData）
 * @param {{x: number, y: number}} [position] - 位置（不传则随机放置）
 * @returns {object} - React Flow 节点对象
 */
export function createNode(type, customData = {}, position) {
  const typeConfig = NODE_TYPES[type]
  if (!typeConfig) {
    console.warn(`[canvasHelpers] 未知节点类型: ${type}`)
    return null
  }

  const pos = position || {
    x: 200 + Math.random() * 400,
    y: 150 + Math.random() * 300,
  }

  return {
    id: `${type}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    type: 'custom',  // React Flow 节点类型，统一为 custom
    position: pos,
    data: {
      type,  // 业务类型，供 CustomNode 渲染
      ...typeConfig.defaultData,
      ...customData,
    },
  }
}

/**
 * 批量创建节点（带自动布局）
 * @param {Array<{type: string, data?: object}>} nodesConfig - 节点配置列表
 * @returns {object[]} - 节点对象列表
 */
export function batchCreateNodes(nodesConfig) {
  return nodesConfig
    .map(({ type, data }) => createNode(type, data))
    .filter(Boolean)
}

/**
 * 更新节点数据
 * @param {object[]} nodes - 当前节点列表
 * @param {string} nodeId - 目标节点 ID
 * @param {object} patch - 数据补丁（浅合并）
 * @returns {object[]} - 新节点列表
 */
export function updateNodeData(nodes, nodeId, patch) {
  return nodes.map(node =>
    node.id === nodeId
      ? { ...node, data: { ...node.data, ...patch } }
      : node
  )
}

/**
 * 删除节点（同时删除关联的边）
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @param {string} nodeId - 要删除的节点 ID
 * @returns {{nodes: object[], edges: object[]}} - 新的节点和边列表
 */
export function deleteNode(nodes, edges, nodeId) {
  const newNodes = nodes.filter(n => n.id !== nodeId)
  const newEdges = edges.filter(
    e => e.source !== nodeId && e.target !== nodeId
  )
  return { nodes: newNodes, edges: newEdges }
}

/**
 * 批量删除节点
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @param {string[]} nodeIds - 要删除的节点 ID 列表
 * @returns {{nodes: object[], edges: object[]}}
 */
export function batchDeleteNodes(nodes, edges, nodeIds) {
  const idSet = new Set(nodeIds)
  const newNodes = nodes.filter(n => !idSet.has(n.id))
  const newEdges = edges.filter(
    e => !idSet.has(e.source) && !idSet.has(e.target)
  )
  return { nodes: newNodes, edges: newEdges }
}

/**
 * 创建边（连线）
 * @param {string} source - 源节点 ID
 * @param {string} target - 目标节点 ID
 * @param {object} [customData={}] - 自定义边数据
 * @returns {object} - React Flow 边对象
 */
export function createEdge(source, target, customData = {}) {
  return {
    id: `edge_${source}_${target}_${Date.now()}`,
    source,
    target,
    type: 'custom',
    data: { type: 'hierarchy', ...customData },
  }
}

/**
 * 根据类型获取所有节点
 * @param {object[]} nodes - 节点列表
 * @param {string} type - 节点类型
 * @returns {object[]}
 */
export function getNodesByType(nodes, type) {
  return nodes.filter(n => n.data?.type === type)
}

/**
 * 获取节点的所有连接节点（邻居）
 * @param {object[]} edges - 边列表
 * @param {string} nodeId - 目标节点 ID
 * @param {'both'|'source'|'target'} [direction='both'] - 方向
 * @returns {string[]} - 邻居节点 ID 列表
 */
export function getConnectedNodes(edges, nodeId, direction = 'both') {
  const neighbors = new Set()
  for (const edge of edges) {
    if (direction === 'both' || direction === 'source') {
      if (edge.source === nodeId) neighbors.add(edge.target)
    }
    if (direction === 'both' || direction === 'target') {
      if (edge.target === nodeId) neighbors.add(edge.source)
    }
  }
  return Array.from(neighbors)
}

/**
 * 获取节点的直接前驱节点
 * @param {object[]} edges - 边列表
 * @param {string} nodeId - 目标节点 ID
 * @returns {string[]}
 */
export function getPredecessors(edges, nodeId) {
  return getConnectedNodes(edges, nodeId, 'target')
}

/**
 * 获取节点的直接后继节点
 * @param {object[]} edges - 边列表
 * @param {string} nodeId - 目标节点 ID
 * @returns {string[]}
 */
export function getSuccessors(edges, nodeId) {
  return getConnectedNodes(edges, nodeId, 'source')
}

/**
 * 拓扑排序（按依赖顺序排列节点）
 * 用于 AI 工作流按拓扑顺序执行
 *
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @returns {object[]} - 拓扑排序后的节点列表
 */
export function topologicalSort(nodes, edges) {
  const inDegree = {}
  const adjList = {}

  for (const node of nodes) {
    inDegree[node.id] = 0
    adjList[node.id] = []
  }

  for (const edge of edges) {
    if (edge.source in adjList && edge.target in inDegree) {
      adjList[edge.source].push(edge.target)
      inDegree[edge.target] += 1
    }
  }

  const queue = nodes.filter(n => inDegree[n.id] === 0)
  const result = []

  while (queue.length > 0) {
    const node = queue.shift()
    result.push(node)
    for (const neighborId of adjList[node.id]) {
      inDegree[neighborId] -= 1
      if (inDegree[neighborId] === 0) {
        const neighbor = nodes.find(n => n.id === neighborId)
        if (neighbor) queue.push(neighbor)
      }
    }
  }

  // 处理循环依赖：将剩余节点附加到结果末尾
  if (result.length < nodes.length) {
    const processed = new Set(result.map(n => n.id))
    for (const node of nodes) {
      if (!processed.has(node.id)) {
        result.push(node)
      }
    }
  }

  return result
}

/**
 * 获取可执行的节点（按拓扑顺序）
 * 只返回 executable: true 的节点
 *
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @returns {object[]} - 可执行的节点列表（拓扑序）
 */
export function getExecutableNodes(nodes, edges) {
  const sorted = topologicalSort(nodes, edges)
  return sorted.filter(node => {
    const type = node.data?.type
    const config = NODE_TYPES[type]
    return config?.executable === true
  })
}

/**
 * 导出画布数据为 JSON
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @returns {object} - 可序列化的画布数据
 */
export function exportCanvas(nodes, edges) {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    nodes: nodes.map(n => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
    })),
    edges: edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
      data: e.data,
    })),
  }
}

/**
 * 从 JSON 导入画布数据
 * @param {object} data - exportCanvas 的输出
 * @returns {{nodes: object[], edges: object[]}}
 */
export function importCanvas(data) {
  if (!data || data.version !== 1) {
    console.warn('[canvasHelpers] 不支持的画布数据版本')
    return { nodes: [], edges: [] }
  }
  return {
    nodes: data.nodes || [],
    edges: data.edges || [],
  }
}

/**
 * 统计画布信息
 * @param {object[]} nodes - 节点列表
 * @param {object[]} edges - 边列表
 * @returns {object} - 统计信息
 */
export function getCanvasStats(nodes, edges) {
  const byType = {}
  for (const node of nodes) {
    const type = node.data?.type || 'unknown'
    byType[type] = (byType[type] || 0) + 1
  }

  return {
    totalNodes: nodes.length,
    totalEdges: edges.length,
    nodesByType: byType,
    executableCount: nodes.filter(n => {
      const config = NODE_TYPES[n.data?.type]
      return config?.executable === true
    }).length,
  }
}

export default {
  createNode,
  batchCreateNodes,
  updateNodeData,
  deleteNode,
  batchDeleteNodes,
  createEdge,
  getNodesByType,
  getConnectedNodes,
  getPredecessors,
  getSuccessors,
  topologicalSort,
  getExecutableNodes,
  exportCanvas,
  importCanvas,
  getCanvasStats,
}
