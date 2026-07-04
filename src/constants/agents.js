/**
 * Agent 定义常量
 *
 * 解决 AppFull.jsx L35-41 和 agent.js L6-12 的双份定义问题。
 * 作为 Agent 配置的单一数据源。
 *
 * 设计要点：
 *   - iconName 存字符串，避免 store 持有 React 组件（性能优化）
 *   - color 统一使用 CSS 变量，与主题系统协同
 *   - name/role 统一，消除"编辑" vs "AI责编"的差异
 *
 * 用法：
 *   import { AGENTS, getAgentById, getAgentIcon } from '../constants/agents'
 *   import * as Icons from 'lucide-react'
 *   const icon = getAgentIcon('architect')  // 返回 Sparkles 组件
 */

export const AGENTS = [
  {
    id: 'architect',
    name: '架构师',
    role: 'Master Story Planner',
    desc: '设计三幕式结构、角色弧线、情节节奏',
    color: 'var(--amber)',
    iconName: 'Sparkles',
  },
  {
    id: 'scribe',
    name: '写作助手',
    role: 'Prose Craftsman',
    desc: '深POV写作、对话创作、感官描写',
    color: 'var(--success)',
    iconName: 'PenTool',
  },
  {
    id: 'editor',
    name: 'AI责编',
    role: 'Professional Editor',
    desc: '契约潜力评估、节奏分析、商业判断',
    color: 'var(--amber)',
    iconName: 'Edit3',
  },
  {
    id: 'guardian',
    name: '守护者',
    role: 'Continuity Guardian',
    desc: '角色一致性、时间线验证、逻辑检查',
    color: 'var(--error)',
    iconName: 'Shield',
  },
  {
    id: 'curator',
    name: '风格顾问',
    role: 'Style Curator',
    desc: '声音一致性、句式优化、节奏控制',
    color: 'var(--warning)',
    iconName: 'Palette',
  },
]

/**
 * 根据 id 获取 Agent 对象
 * @param {string} id
 * @returns {object|undefined}
 */
export function getAgentById(id) {
  return AGENTS.find(a => a.id === id)
}

/**
 * 获取 Agent 的图标组件
 * 需要传入 lucide-react 的 Icons 对象
 * @param {string} id - Agent ID
 * @param {object} icons - lucide-react 的 * as Icons 导入
 * @returns {object|null} - React 组件
 *
 * 用法：
 *   import * as Icons from 'lucide-react'
 *   const Icon = getAgentIcon('architect', Icons)
 */
export function getAgentIcon(id, icons) {
  const agent = getAgentById(id)
  if (!agent || !agent.iconName) return null
  return icons?.[agent.iconName] || null
}

/**
 * 获取所有 Agent id 列表
 * @returns {string[]}
 */
export function getAgentIds() {
  return AGENTS.map(a => a.id)
}

export default AGENTS
