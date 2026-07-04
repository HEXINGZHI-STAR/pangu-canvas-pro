/**
 * 盘古画布 Pro · Agent 类型常量
 * ============================
 *
 * 与后端 pangu_core/agent_orchestrator.py 的 AgentType 枚举一一对应。
 * 前端统一引用此文件，避免硬编码字符串导致的类型不一致问题。
 *
 * 后端定义（agent_orchestrator.py L52-60）：
 *   class AgentType(Enum):
 *       ARCHITECT = "architect"
 *       SCRIBE = "scribe"
 *       EDITOR = "editor"
 *       GUARDIAN = "guardian"
 *       CURATOR = "curator"
 *       MOET_PIPELINE = "moet_pipeline"
 *       MOET_INFRA = "moet_infra"
 *
 * 用法：
 *   import { AGENT_TYPES, getAgentType } from '../constants/agentTypes'
 *   if (agent.type === AGENT_TYPES.SCRIBE.value) { ... }
 */

/**
 * @typedef {Object} AgentTypeDefinition
 * @property {string} value - 后端枚举值（与 Python AgentType.value 一致）
 * @property {string} label - 中文显示名
 * @property {string} role - 英文角色描述
 * @property {string} iconName - lucide-react 图标名（字符串，避免 store 持有组件）
 * @property {string} color - 主色（CSS 变量或 hex）
 * @property {string} description - 角色职责说明
 * @property {string[]} capabilities - 能力标签
 * @property {string[]} returnKeys - 该 Agent 在协作链中返回的结果字段
 */

/** Agent 类型定义（与后端 AgentType 枚举同步） */
export const AGENT_TYPES = {
  ARCHITECT: {
    value: 'architect',
    label: '架构师',
    role: 'Architect',
    iconName: 'Compass',
    color: 'var(--color-primary, #d4af37)',
    description: '规划故事大纲、章节结构、世界观设定，负责顶层设计',
    capabilities: ['outline', 'worldbuilding', 'chapter_planning', 'character_design'],
    returnKeys: ['outline', 'world_rules', 'chapter_plan'],
  },
  SCRIBE: {
    value: 'scribe',
    label: '书记官',
    role: 'Scribe',
    iconName: 'PenTool',
    color: 'var(--color-success, #1abc9c)',
    description: '执行核心写作任务，产出章节正文草稿',
    capabilities: ['writing', 'drafting', 'expansion', 'continuation'],
    returnKeys: ['draft', 'content', 'chapter_text'],
  },
  EDITOR: {
    value: 'editor',
    label: 'AI责编',
    role: 'Professional Editor',
    iconName: 'Edit3',
    color: 'var(--color-info, #5d9cec)',
    description: '润色、校对、风格统一、剧情逻辑审查',
    capabilities: ['editing', 'proofreading', 'style_calibration', 'logic_check'],
    returnKeys: ['edited_text', 'edit_report', 'suggestions'],
  },
  GUARDIAN: {
    value: 'guardian',
    label: '守护者',
    role: 'Guardian',
    iconName: 'Shield',
    color: 'var(--color-danger, #e74c3c)',
    description: '一致性检查、伏笔追踪、角色行为合理性、世界规则守护',
    capabilities: ['consistency_check', 'foreshadowing_track', 'character_check', 'rule_guard'],
    returnKeys: ['qc_report', 'consistency_report', 'issues'],
  },
  CURATOR: {
    value: 'curator',
    label: '策展人',
    role: 'Curator',
    iconName: 'Library',
    color: 'var(--color-warning, #f39c12)',
    description: '管理记忆库、Lorebook、知识图谱，提供检索与注入',
    capabilities: ['memory_management', 'lorebook', 'knowledge_graph', 'retrieval'],
    returnKeys: ['memory_update', 'retrieved_context', 'knowledge'],
  },
  MOET_PIPELINE: {
    value: 'moet_pipeline',
    label: 'MOET流水线',
    role: 'MOET Pipeline',
    iconName: 'GitBranch',
    color: '#9b59b6',
    description: 'MOET 专家流水线 Agent，处理多阶段复合任务',
    capabilities: ['multi_stage', 'pipeline_orchestration', 'expert_routing'],
    returnKeys: ['pipeline_result', 'stage_outputs'],
  },
  MOET_INFRA: {
    value: 'moet_infra',
    label: 'MOET基础设施',
    role: 'MOET Infrastructure',
    iconName: 'Server',
    color: '#34495e',
    description: 'MOET 基础设施 Agent，处理工具调用与资源调度',
    capabilities: ['tool_calling', 'resource_scheduling', 'infrastructure'],
    returnKeys: ['infra_result', 'tool_calls'],
  },
}

/** Agent 类型枚举值列表（用于后端通信） */
export const AGENT_TYPE_VALUES = Object.values(AGENT_TYPES).map((t) => t.value)

/** Agent 类型键名列表（用于前端枚举） */
export const AGENT_TYPE_KEYS = Object.keys(AGENT_TYPES)

/**
 * 根据 value 获取 Agent 类型定义
 * @param {string} value - 后端枚举值（如 'scribe'）
 * @returns {AgentTypeDefinition|undefined}
 */
export function getAgentType(value) {
  const found = Object.values(AGENT_TYPES).find((t) => t.value === value)
  return found
}

/**
 * 根据 value 获取中文标签
 * @param {string} value
 * @returns {string} 中文标签，未找到返回 value 原值
 */
export function getAgentTypeLabel(value) {
  return getAgentType(value)?.label ?? value
}

/**
 * 根据 value 获取图标组件
 * @param {string} value
 * @param {Object} icons - lucide-react 图标命名空间（import * as Icons from 'lucide-react'）
 * @returns {Object|null} 图标组件
 */
export function getAgentTypeIcon(value, icons) {
  const def = getAgentType(value)
  if (!def || !icons) return null
  return icons[def.iconName] ?? null
}

/**
 * 根据 value 获取主色
 * @param {string} value
 * @returns {string} CSS 颜色值
 */
export function getAgentTypeColor(value) {
  return getAgentType(value)?.color ?? '#95a5a6'
}

/**
 * 校验 value 是否为合法的 AgentType
 * @param {string} value
 * @returns {boolean}
 */
export function isValidAgentType(value) {
  return AGENT_TYPE_VALUES.includes(value)
}

/**
 * 获取该 Agent 在协作链中应返回的字段名
 * @param {string} value
 * @returns {string[]} 返回字段列表，未找到返回空数组
 */
export function getAgentReturnKeys(value) {
  return getAgentType(value)?.returnKeys ?? []
}

/**
 * 判断该 Agent 是否具备某项能力
 * @param {string} value
 * @param {string} capability
 * @returns {boolean}
 */
export function hasCapability(value, capability) {
  const caps = getAgentType(value)?.capabilities ?? []
  return caps.includes(capability)
}

/**
 * 获取具备某项能力的所有 Agent 类型
 * @param {string} capability
 * @returns {AgentTypeDefinition[]}
 */
export function getAgentsByCapability(capability) {
  return Object.values(AGENT_TYPES).filter((t) => t.capabilities.includes(capability))
}

/**
 * 构建协作链依赖关系
 * 默认协作流：ARCHITECT → SCRIBE → EDITOR → GUARDIAN → CURATOR
 * @param {string[]} agentValues - 按顺序的 Agent value 列表
 * @returns {Array<{from: string, to: string}>} 依赖边列表
 */
export function buildCollaborationChain(agentValues) {
  const chain = []
  for (let i = 0; i < agentValues.length - 1; i++) {
    chain.push({ from: agentValues[i], to: agentValues[i + 1] })
  }
  return chain
}

/** 默认协作链顺序 */
export const DEFAULT_COLLABORATION_CHAIN = ['architect', 'scribe', 'editor', 'guardian', 'curator']

export default AGENT_TYPES
