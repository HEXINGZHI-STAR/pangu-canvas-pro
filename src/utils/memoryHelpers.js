/**
 * 盘古画布 Pro · 三层记忆系统前端辅助
 * =================================
 *
 * 与后端 pangu_core/memory_layers.py 的三层记忆系统配套：
 *   - Working 层（45%）：当前章节的即时记忆
 *   - Episodic 层（30%）：近期章节的事件记忆
 *   - Semantic 层（25%）：长期知识的事实记忆
 *
 * 提供前端展示层辅助：
 *   - 三层定义和权重
 *   - 记忆条目结构
 *   - 记忆检索/注入/统计辅助
 *   - Token 预算分配
 *
 * 与现有资源协同：
 *   - promptHelpers.js：L11 记忆层注入
 *   - agentTypes.js：CURATOR Agent 负责记忆管理
 *
 * 用法：
 *   import {
 *     MEMORY_LAYERS,
 *     calculateTokenBudget,
 *     formatMemoryEntry,
 *   } from '../utils/memoryHelpers'
 */

/**
 * 三层记忆定义（与 memory_layers.py 同步）
 */
export const MEMORY_LAYERS = {
  working: {
    id: 'working',
    name: '工作记忆',
    nameEn: 'working',
    description: '当前章节的即时记忆，包含本章角色状态、场景、动作',
    weight: 0.45,
    color: '#1abc9c',
    iconName: 'Zap',
    capacity: 50,
    decay_strategy: '章节结束时清空',
    token_budget_ratio: 0.45,
  },
  episodic: {
    id: 'episodic',
    name: '情节记忆',
    nameEn: 'episodic',
    description: '近期章节的事件记忆，包含已发生的剧情、角色变化',
    weight: 0.30,
    color: '#3498db',
    iconName: 'Clock',
    capacity: 200,
    decay_strategy: '按时间衰减，重要事件保留',
    token_budget_ratio: 0.30,
  },
  semantic: {
    id: 'semantic',
    name: '语义记忆',
    nameEn: 'semantic',
    description: '长期知识的事实记忆，包含世界规则、角色档案、关系网',
    weight: 0.25,
    color: '#9b59b6',
    iconName: 'Database',
    capacity: 1000,
    decay_strategy: '不衰减，永久存储',
    token_budget_ratio: 0.25,
  },
}

/** 记忆层 ID 顺序 */
export const MEMORY_LAYER_ORDER = ['working', 'episodic', 'semantic']

/** 记忆条目类型 */
export const MEMORY_ENTRY_TYPES = {
  character_state: {
    id: 'character_state',
    name: '角色状态',
    description: '角色的当前位置、心情、状态',
    layer: 'working',
    iconName: 'User',
  },
  scene_change: {
    id: 'scene_change',
    name: '场景变化',
    description: '场景切换、地点变更',
    layer: 'working',
    iconName: 'Map',
  },
  action_event: {
    id: 'action_event',
    name: '动作事件',
    description: '当前章节发生的动作',
    layer: 'working',
    iconName: 'Activity',
  },
  plot_event: {
    id: 'plot_event',
    name: '剧情事件',
    description: '已发生的剧情节点',
    layer: 'episodic',
    iconName: 'GitBranch',
  },
  character_development: {
    id: 'character_development',
    name: '角色成长',
    description: '角色的能力/性格变化',
    layer: 'episodic',
    iconName: 'TrendingUp',
  },
  relationship_change: {
    id: 'relationship_change',
    name: '关系变化',
    description: '角色间关系的变化',
    layer: 'episodic',
    iconName: 'Users',
  },
  world_rule: {
    id: 'world_rule',
    name: '世界规则',
    description: '世界观的固定规则',
    layer: 'semantic',
    iconName: 'Globe',
  },
  character_profile: {
    id: 'character_profile',
    name: '角色档案',
    description: '角色的基础设定',
    layer: 'semantic',
    iconName: 'FileText',
  },
  location_info: {
    id: 'location_info',
    name: '地点信息',
    description: '地点的固定信息',
    layer: 'semantic',
    iconName: 'MapPin',
  },
  foreshadowing: {
    id: 'foreshadowing',
    name: '伏笔',
    description: '已埋设或已回收的伏笔',
    layer: 'semantic',
    iconName: 'Bookmark',
  },
}

/** 记忆重要度等级 */
export const IMPORTANCE_LEVELS = {
  CRITICAL: { value: 5, label: '关键', color: '#e74c3c' },
  HIGH: { value: 4, label: '重要', color: '#e67e22' },
  MEDIUM: { value: 3, label: '一般', color: '#f1c40f' },
  LOW: { value: 2, label: '次要', color: '#27ae60' },
  TRIVIAL: { value: 1, label: '琐碎', color: '#95a5a6' },
}

/**
 * 获取记忆层定义
 * @param {string} layerId
 * @returns {Object|undefined}
 */
export function getMemoryLayer(layerId) {
  return MEMORY_LAYERS[layerId]
}

/**
 * 获取记忆层的中文名
 * @param {string} layerId
 * @returns {string}
 */
export function getMemoryLayerName(layerId) {
  return MEMORY_LAYERS[layerId]?.name ?? layerId
}

/**
 * 获取记忆层的主色
 * @param {string} layerId
 * @returns {string}
 */
export function getMemoryLayerColor(layerId) {
  return MEMORY_LAYERS[layerId]?.color ?? '#95a5a6'
}

/**
 * 根据总 Token 预算计算各层分配
 * @param {number} totalTokens - 总 Token 预算
 * @returns {{working: number, episodic: number, semantic: number}}
 */
export function calculateTokenBudget(totalTokens) {
  const result = {}
  for (const [id, layer] of Object.entries(MEMORY_LAYERS)) {
    result[id] = Math.round(totalTokens * layer.token_budget_ratio)
  }
  return result
}

/**
 * 格式化记忆条目为可读文本
 * @param {Object} entry - 记忆条目
 * @param {string} entry.type - 条目类型
 * @param {string} entry.content - 内容
 * @param {number} entry.importance - 重要度
 * @param {string} [entry.timestamp] - 时间戳
 * @param {string} [entry.chapter] - 章节号
 * @returns {string} 格式化后的文本
 */
export function formatMemoryEntry(entry) {
  if (!entry) return ''
  const typeDef = MEMORY_ENTRY_TYPES[entry.type]
  const typeName = typeDef?.name ?? entry.type
  const importance = IMPORTANCE_LEVELS[Object.entries(IMPORTANCE_LEVELS).find(
    ([, v]) => v.value === entry.importance
  )?.[0]]
  const importanceLabel = importance?.label ?? ''
  const chapterLabel = entry.chapter ? `第${entry.chapter}章 ` : ''
  return `[${typeName}][${importanceLabel}] ${chapterLabel}${entry.content}`
}

/**
 * 按重要度排序记忆条目
 * @param {Array} entries
 * @param {boolean} [ascending=false] - 是否升序
 * @returns {Array}
 */
export function sortByImportance(entries, ascending = false) {
  const sorted = [...entries].sort((a, b) => (b.importance ?? 0) - (a.importance ?? 0))
  return ascending ? sorted.reverse() : sorted
}

/**
 * 按记忆层分组
 * @param {Array} entries
 * @returns {Object} { working: [...], episodic: [...], semantic: [...] }
 */
export function groupByLayer(entries) {
  const grouped = { working: [], episodic: [], semantic: [] }
  for (const entry of entries) {
    const layer = entry.layer ?? MEMORY_ENTRY_TYPES[entry.type]?.layer ?? 'episodic'
    if (!grouped[layer]) grouped[layer] = []
    grouped[layer].push(entry)
  }
  return grouped
}

/**
 * 按类型分组
 * @param {Array} entries
 * @returns {Object}
 */
export function groupByType(entries) {
  const grouped = {}
  for (const entry of entries) {
    const type = entry.type ?? 'unknown'
    if (!grouped[type]) grouped[type] = []
    grouped[type].push(entry)
  }
  return grouped
}

/**
 * 按重要度过滤
 * @param {Array} entries
 * @param {number} minImportance - 最低重要度（1-5）
 * @returns {Array}
 */
export function filterByImportance(entries, minImportance = 1) {
  return entries.filter((e) => (e.importance ?? 0) >= minImportance)
}

/**
 * 获取记忆条目所属的层
 * @param {Object} entry
 * @returns {string}
 */
export function getEntryLayer(entry) {
  return entry.layer ?? MEMORY_ENTRY_TYPES[entry.type]?.layer ?? 'episodic'
}

/**
 * 计算记忆条目的总 Token 估算
 * @param {Array} entries
 * @returns {number}
 */
export function estimateEntriesTokens(entries) {
  if (!Array.isArray(entries)) return 0
  // 中文约 1.5 token/字符
  return entries.reduce((total, e) => total + Math.ceil((e.content?.length ?? 0) / 1.5), 0)
}

/**
 * 在 Token 预算内裁剪记忆条目
 * @param {Array} entries - 已排序的记忆条目
 * @param {number} tokenBudget - Token 预算
 * @returns {Array} 裁剪后的条目
 */
export function trimToTokenBudget(entries, tokenBudget) {
  const result = []
  let used = 0
  for (const entry of entries) {
    const tokens = Math.ceil((entry.content?.length ?? 0) / 1.5)
    if (used + tokens > tokenBudget) break
    result.push(entry)
    used += tokens
  }
  return result
}

/**
 * 构建记忆检索查询（基于当前章节上下文）
 * @param {Object} context - 上下文
 * @param {string} context.projectId
 * @param {number} context.chapterNum
 * @param {string[]} context.characterIds
 * @param {string[]} context.sceneIds
 * @returns {Object} 检索查询对象
 */
export function buildRetrievalQuery(context) {
  return {
    project_id: context.projectId,
    chapter_num: context.chapterNum,
    character_ids: context.characterIds ?? [],
    scene_ids: context.sceneIds ?? [],
    layers: MEMORY_LAYER_ORDER,
    min_importance: 2,
  }
}

/**
 * 生成记忆统计摘要
 * @param {Array} entries
 * @returns {{total: number, byLayer: Object, byType: Object, byImportance: Object, avgImportance: number}}
 */
export function summarizeMemory(entries) {
  if (!Array.isArray(entries) || entries.length === 0) {
    return {
      total: 0,
      byLayer: { working: 0, episodic: 0, semantic: 0 },
      byType: {},
      byImportance: {},
      avgImportance: 0,
    }
  }
  const byLayer = groupByLayer(entries)
  Object.keys(byLayer).forEach((k) => {
    byLayer[k] = byLayer[k].length
  })
  const byType = groupByType(entries)
  Object.keys(byType).forEach((k) => {
    byType[k] = byType[k].length
  })
  const byImportance = {}
  let totalImportance = 0
  for (const e of entries) {
    const imp = e.importance ?? 0
    byImportance[imp] = (byImportance[imp] ?? 0) + 1
    totalImportance += imp
  }
  return {
    total: entries.length,
    byLayer,
    byType,
    byImportance,
    avgImportance: totalImportance / entries.length,
  }
}

/**
 * 生成记忆注入的 Prompt 片段
 * @param {Array} entries - 待注入的记忆条目
 * @param {string} [layerId] - 可选，指定层
 * @returns {string} Prompt 片段
 */
export function buildMemoryPromptSection(entries, layerId) {
  if (!entries || entries.length === 0) return ''
  const filtered = layerId ? entries.filter((e) => getEntryLayer(e) === layerId) : entries
  if (filtered.length === 0) return ''

  const layerName = layerId ? getMemoryLayerName(layerId) : '记忆'
  const lines = filtered.map((e) => `- ${formatMemoryEntry(e)}`)
  return `## ${layerName}\n${lines.join('\n')}`
}

export default {
  MEMORY_LAYERS,
  MEMORY_LAYER_ORDER,
  MEMORY_ENTRY_TYPES,
  IMPORTANCE_LEVELS,
}
