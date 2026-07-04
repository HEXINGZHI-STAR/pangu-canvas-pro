/**
 * 盘古画布 Pro · 画布节点类型增强定义
 * =================================
 *
 * 为 src/constants/nodeTypes.js 中定义的 10 种节点类型提供：
 *   - 图标映射（lucide-react 图标名字符串，避免 store 持有组件）
 *   - 默认样式（边框、阴影、尺寸）
 *   - 状态色（hover/active/disabled）
 *   - 工具函数（getNodeTypeIcon / getNodeTypeStyle / getNodeCategory）
 *
 * 与现有资源协同：
 *   - nodeTypes.js：基础定义（label/color/bg/fields/defaultData）
 *   - canvasHelpers.js：节点 CRUD 操作
 *   - layout.js：dagre 自动布局
 *
 * 设计原则：
 *   - 本文件**不修改** nodeTypes.js，仅补充它没有的图标和样式信息
 *   - 其他 AI 在实现 CanvasPage.jsx 时可同时引用两者
 *
 * 用法：
 *   import { NODE_ICONS, getNodeTypeIcon, getNodeTypeStyle } from '../constants/canvasNodeTypes'
 *   import { NODE_TYPES } from '../constants/nodeTypes'
 *   import * as Icons from 'lucide-react'
 *
 *   const icon = Icons[NODE_ICONS.character]
 *   const style = getNodeTypeStyle('character')
 */

/**
 * 节点类型 → lucide-react 图标名映射
 * 全部使用字符串，避免 store 持有 React 组件
 */
export const NODE_ICONS = {
  character: 'User',
  scene: 'Map',
  plot: 'GitBranch',
  chapter: 'BookOpen',
  paragraph: 'AlignLeft',
  item: 'Package',
  faction: 'Users',
  aiAgent: 'Sparkles',
  styleReference: 'BookMarked',
  input: 'CircleDot',
}

/**
 * 节点类型 → 默认样式映射
 * 与 nodeTypes.js 的 color/bg 配合，提供更完整的视觉规范
 */
export const NODE_STYLES = {
  character: {
    width: 220,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#d4af37',
    backgroundColor: 'rgba(42, 31, 61, 0.85)',
    boxShadow: '0 2px 8px rgba(212, 175, 55, 0.15)',
    hoverBorderColor: '#f1c40f',
    hoverBoxShadow: '0 4px 16px rgba(212, 175, 55, 0.35)',
    activeBorderColor: '#ffd700',
    textColor: '#f0e6d2',
  },
  scene: {
    width: 220,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#5d9cec',
    backgroundColor: 'rgba(26, 42, 58, 0.85)',
    boxShadow: '0 2px 8px rgba(93, 156, 236, 0.15)',
    hoverBorderColor: '#7fb3f0',
    hoverBoxShadow: '0 4px 16px rgba(93, 156, 236, 0.35)',
    activeBorderColor: '#4a9eff',
    textColor: '#e6f0ff',
  },
  plot: {
    width: 200,
    height: 70,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ff8c42',
    backgroundColor: 'rgba(58, 36, 26, 0.85)',
    boxShadow: '0 2px 8px rgba(255, 140, 66, 0.15)',
    hoverBorderColor: '#ffaa6e',
    hoverBoxShadow: '0 4px 16px rgba(255, 140, 66, 0.35)',
    activeBorderColor: '#ff7733',
    textColor: '#fff0e6',
  },
  chapter: {
    width: 240,
    height: 90,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#9b59b6',
    backgroundColor: 'rgba(45, 26, 58, 0.85)',
    boxShadow: '0 2px 8px rgba(155, 89, 182, 0.15)',
    hoverBorderColor: '#bb7fce',
    hoverBoxShadow: '0 4px 16px rgba(155, 89, 182, 0.35)',
    activeBorderColor: '#a847c4',
    textColor: '#f5e6ff',
  },
  paragraph: {
    width: 260,
    height: 100,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1abc9c',
    backgroundColor: 'rgba(26, 58, 52, 0.85)',
    boxShadow: '0 2px 8px rgba(26, 188, 156, 0.15)',
    hoverBorderColor: '#48d1b0',
    hoverBoxShadow: '0 4px 16px rgba(26, 188, 156, 0.35)',
    activeBorderColor: '#16a085',
    textColor: '#e6fff5',
  },
  item: {
    width: 180,
    height: 70,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#2ecc71',
    backgroundColor: 'rgba(26, 58, 42, 0.85)',
    boxShadow: '0 2px 8px rgba(46, 204, 113, 0.15)',
    hoverBorderColor: '#58d68d',
    hoverBoxShadow: '0 4px 16px rgba(46, 204, 113, 0.35)',
    activeBorderColor: '#27ae60',
    textColor: '#e6ffe6',
  },
  faction: {
    width: 220,
    height: 80,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#e74c3c',
    backgroundColor: 'rgba(58, 26, 26, 0.85)',
    boxShadow: '0 2px 8px rgba(231, 76, 60, 0.15)',
    hoverBorderColor: '#ec7063',
    hoverBoxShadow: '0 4px 16px rgba(231, 76, 60, 0.35)',
    activeBorderColor: '#c0392b',
    textColor: '#ffe6e6',
  },
  aiAgent: {
    width: 220,
    height: 90,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#f1c40f',
    backgroundColor: 'rgba(58, 53, 26, 0.85)',
    boxShadow: '0 2px 12px rgba(241, 196, 15, 0.2)',
    hoverBorderColor: '#f7dc6f',
    hoverBoxShadow: '0 4px 20px rgba(241, 196, 15, 0.4)',
    activeBorderColor: '#d4ac0d',
    textColor: '#fff9e6',
  },
  styleReference: {
    width: 220,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#e91e63',
    backgroundColor: 'rgba(58, 26, 42, 0.85)',
    boxShadow: '0 2px 8px rgba(233, 30, 99, 0.15)',
    hoverBorderColor: '#f06292',
    hoverBoxShadow: '0 4px 16px rgba(233, 30, 99, 0.35)',
    activeBorderColor: '#c2185b',
    textColor: '#ffe6f0',
  },
  input: {
    width: 180,
    height: 70,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#95a5a6',
    backgroundColor: 'rgba(42, 42, 42, 0.85)',
    boxShadow: '0 2px 6px rgba(149, 165, 166, 0.1)',
    hoverBorderColor: '#bdc3c7',
    hoverBoxShadow: '0 4px 12px rgba(149, 165, 166, 0.25)',
    activeBorderColor: '#7f8c8d',
    textColor: '#e6e6e6',
  },
}

/**
 * 节点状态 → 样式覆盖
 * 用于 React Flow 的节点 style / className
 */
export const NODE_STATE_STYLES = {
  default: {},
  hover: { transform: 'translateY(-2px)' },
  active: { transform: 'translateY(-2px) scale(1.02)' },
  selected: {
    borderWidth: 3,
    boxShadow: '0 0 0 4px rgba(212, 175, 55, 0.3), 0 8px 24px rgba(0,0,0,0.4)',
  },
  disabled: { opacity: 0.5, cursor: 'not-allowed' },
  executing: {
    borderWidth: 3,
    boxShadow: '0 0 0 4px rgba(46, 204, 113, 0.3), 0 0 20px rgba(46, 204, 113, 0.4)',
    animation: 'pulse 1.5s ease-in-out infinite',
  },
  error: {
    borderColor: '#e74c3c',
    boxShadow: '0 0 0 4px rgba(231, 76, 60, 0.3), 0 0 20px rgba(231, 76, 60, 0.4)',
  },
}

/**
 * 节点类型 → 分类映射
 * 与 nodeTypes.js 的 NODE_CATEGORIES 协同
 */
export const NODE_TYPE_CATEGORIES = {
  character: 'creation',
  scene: 'creation',
  plot: 'creation',
  chapter: 'creation',
  paragraph: 'creation',
  item: 'creation',
  faction: 'creation',
  aiAgent: 'ai',
  input: 'ai',
  styleReference: 'reference',
}

/** 分类中文标签 */
export const CATEGORY_LABELS = {
  creation: '创作元素',
  ai: 'AI / 输入',
  reference: '仿写参考',
}

/**
 * 获取节点类型的图标组件
 * @param {string} type - 节点类型（如 'character'）
 * @param {Object} icons - lucide-react 图标命名空间
 * @returns {Object|null} 图标组件
 */
export function getNodeTypeIcon(type, icons) {
  const iconName = NODE_ICONS[type]
  if (!iconName || !icons) return null
  return icons[iconName] ?? null
}

/**
 * 获取节点类型的样式
 * @param {string} type
 * @param {string} [state='default'] - 节点状态
 * @returns {Object} React 内联样式对象
 */
export function getNodeTypeStyle(type, state = 'default') {
  const base = NODE_STYLES[type] ?? {}
  const stateStyle = NODE_STATE_STYLES[state] ?? {}
  return {
    width: base.width,
    height: base.height,
    borderRadius: base.borderRadius,
    borderWidth: base.borderWidth,
    borderColor: base.borderColor,
    backgroundColor: base.backgroundColor,
    boxShadow: base.boxShadow,
    color: base.textColor,
    ...stateStyle,
  }
}

/**
 * 获取节点分类
 * @param {string} type
 * @returns {string} 分类键名（如 'creation'）
 */
export function getNodeCategory(type) {
  return NODE_TYPE_CATEGORIES[type] ?? 'creation'
}

/**
 * 获取分类的中文标签
 * @param {string} category
 * @returns {string}
 */
export function getCategoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category
}

/**
 * 按分类分组所有节点类型
 * @returns {Object} { creation: [...], ai: [...], reference: [...] }
 */
export function groupNodeTypesByCategory() {
  const groups = { creation: [], ai: [], reference: [] }
  Object.keys(NODE_TYPE_CATEGORIES).forEach((type) => {
    const cat = NODE_TYPE_CATEGORIES[type]
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(type)
  })
  return groups
}

/**
 * 判断节点类型是否可执行（AI 可处理）
 * 与 nodeTypes.js 的 executable 字段对应
 * @param {string} type
 * @returns {boolean}
 */
export function isExecutableNodeType(type) {
  const nonExecutable = ['faction', 'styleReference', 'input']
  return !nonExecutable.includes(type)
}

/**
 * 获取节点类型的 hover 样式（用于 onMouseEnter）
 * @param {string} type
 * @returns {Object}
 */
export function getNodeTypeHoverStyle(type) {
  const base = NODE_STYLES[type] ?? {}
  return {
    borderColor: base.hoverBorderColor,
    boxShadow: base.hoverBoxShadow,
    transform: 'translateY(-2px)',
    transition: 'all 0.2s ease',
  }
}

export default {
  NODE_ICONS,
  NODE_STYLES,
  NODE_STATE_STYLES,
  NODE_TYPE_CATEGORIES,
  CATEGORY_LABELS,
}
