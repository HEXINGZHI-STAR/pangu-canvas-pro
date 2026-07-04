/**
 * 盘古画布 Pro · 仿写功能前端辅助
 * ==============================
 *
 * 与后端 imitation_engine.py / style_analyzer.py 配套：
 *   - 14 维文风特征分析
 *   - 相似书籍匹配
 *   - 风格指纹生成
 *   - 仿写任务调度
 *
 * 与现有资源协同：
 *   - constants/agents.js：SCRIBE Agent 执行仿写
 *   - engineHelpers.js：调用仿写引擎
 *   - qualityHelpers.js：仿写质量检查
 *
 * 用法：
 *   import {
 *     IMITATION_TASK_TYPES,
 *     STYLE_DIMENSIONS,
 *     calculateStyleSimilarity,
 *   } from '../utils/imitationHelpers'
 */

/**
 * 仿写任务类型（4 种）
 */
export const IMITATION_TASK_TYPES = {
  imitation: {
    id: 'imitation',
    name: '仿写',
    nameEn: 'imitation',
    description: '基于参考书的文风进行新内容创作',
    iconName: 'BookCopy',
    color: '#9b59b6',
    requires_reference: true,
    requires_style_profile: true,
  },
  continuation: {
    id: 'continuation',
    name: '续写',
    nameEn: 'continuation',
    description: '基于参考书的文风延续已有内容',
    iconName: 'CornerDownRight',
    color: '#27ae60',
    requires_reference: true,
    requires_existing_content: true,
    requires_style_profile: true,
  },
  rewrite: {
    id: 'rewrite',
    name: '改写',
    nameEn: 'rewrite',
    description: '基于参考书的文风改写现有内容',
    iconName: 'Edit3',
    color: '#e67e22',
    requires_reference: true,
    requires_existing_content: true,
    requires_style_profile: true,
  },
  summary: {
    id: 'summary',
    name: '摘要',
    nameEn: 'summary',
    description: '基于参考书的文风生成内容摘要',
    iconName: 'FileText',
    color: '#f39c12',
    requires_reference: true,
    requires_existing_content: true,
    requires_style_profile: false,
  },
}

/** 14 维文风特征（与 style_rules.json 同步） */
export const STYLE_DIMENSIONS = {
  sentence_length: {
    id: 'sentence_length',
    name: '句长分布',
    weight: 0.08,
    range: [0, 100],
  },
  dialogue_ratio: {
    id: 'dialogue_ratio',
    name: '对话比例',
    weight: 0.08,
    range: [0, 1],
  },
  emotional_density: {
    id: 'emotional_density',
    name: '情感密度',
    weight: 0.10,
    range: [0, 50],
  },
  adjective_density: {
    id: 'adjective_density',
    name: '形容词密度',
    weight: 0.06,
    range: [0, 100],
  },
  action_verb_density: {
    id: 'action_verb_density',
    name: '动作动词密度',
    weight: 0.08,
    range: [0, 100],
  },
  sensory_description: {
    id: 'sensory_description',
    name: '感官描写密度',
    weight: 0.08,
    range: [0, 100],
  },
  complexity: {
    id: 'complexity',
    name: '复杂度评分',
    weight: 0.08,
    range: [0, 1],
  },
  hook_density: {
    id: 'hook_density',
    name: '钩子密度',
    weight: 0.10,
    range: [0, 1],
  },
  pacing: {
    id: 'pacing',
    name: '节奏评分',
    weight: 0.08,
    range: [0, 100],
  },
  perspective: {
    id: 'perspective',
    name: '视角一致性',
    weight: 0.06,
    range: [0, 1],
  },
  narrative_voice: {
    id: 'narrative_voice',
    name: '叙事声音',
    weight: 0.06,
    range: [0, 1],
  },
  rhetorical_devices: {
    id: 'rhetorical_devices',
    name: '修辞手法',
    weight: 0.08,
    range: [0, 50],
  },
  chapter_structure: {
    id: 'chapter_structure',
    name: '章节结构',
    weight: 0.06,
    range: [0, 1],
  },
}

/** 相似度等级 */
export const SIMILARITY_LEVELS = {
  EXCELLENT: { min: 0.85, label: '高度相似', color: '#2ecc71' },
  GOOD: { min: 0.70, label: '较好相似', color: '#27ae60' },
  FAIR: { min: 0.55, label: '一般相似', color: '#f1c40f' },
  POOR: { min: 0.40, label: '相似度低', color: '#e67e22' },
  BAD: { min: 0, label: '不相似', color: '#e74c3c' },
}

/**
 * 获取仿写任务类型定义
 * @param {string} taskId
 * @returns {Object|undefined}
 */
export function getImitationTaskType(taskId) {
  return IMITATION_TASK_TYPES[taskId]
}

/**
 * 获取仿写任务的中文名
 * @param {string} taskId
 * @returns {string}
 */
export function getImitationTaskName(taskId) {
  return IMITATION_TASK_TYPES[taskId]?.name ?? taskId
}

/**
 * 校验仿写任务参数是否完整
 * @param {string} taskId
 * @param {Object} params
 * @returns {{valid: boolean, missing: string[]}}
 */
export function validateImitationParams(taskId, params) {
  const def = IMITATION_TASK_TYPES[taskId]
  if (!def) return { valid: false, missing: ['未知任务类型'] }
  const missing = []
  if (def.requires_reference && !params.referenceBookId) {
    missing.push('参考书籍ID')
  }
  if (def.requires_existing_content && !params.existingContent) {
    missing.push('现有内容')
  }
  if (def.requires_style_profile && !params.styleProfile) {
    missing.push('风格指纹')
  }
  return { valid: missing.length === 0, missing }
}

/**
 * 计算两个文风特征的相似度（余弦相似度）
 * @param {Object} profileA - 文风特征A
 * @param {Object} profileB - 文风特征B
 * @returns {number} 0-1 之间的相似度
 */
export function calculateStyleSimilarity(profileA, profileB) {
  if (!profileA || !profileB) return 0
  let dotProduct = 0
  let normA = 0
  let normB = 0
  for (const dimId of Object.keys(STYLE_DIMENSIONS)) {
    const a = profileA[dimId] ?? 0
    const b = profileB[dimId] ?? 0
    dotProduct += a * b
    normA += a * a
    normB += b * b
  }
  if (normA === 0 || normB === 0) return 0
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

/**
 * 获取相似度等级
 * @param {number} similarity - 0-1
 * @returns {{level: string, label: string, color: string}}
 */
export function getSimilarityLevel(similarity) {
  for (const [level, def] of Object.entries(SIMILARITY_LEVELS)) {
    if (similarity >= def.min) {
      return { level, ...def }
    }
  }
  return { level: 'BAD', ...SIMILARITY_LEVELS.BAD }
}

/**
 * 计算加权相似度（按维度权重）
 * @param {Object} profileA
 * @param {Object} profileB
 * @returns {{similarity: number, byDimension: Object}}
 */
export function calculateWeightedSimilarity(profileA, profileB) {
  const byDimension = {}
  let totalWeight = 0
  let weightedSum = 0
  for (const [dimId, dim] of Object.entries(STYLE_DIMENSIONS)) {
    const a = profileA[dimId] ?? 0
    const b = profileB[dimId] ?? 0
    const range = dim.range[1] - dim.range[0]
    const normalizedDiff = range > 0 ? Math.abs(a - b) / range : 0
    const dimSimilarity = 1 - normalizedDiff
    byDimension[dimId] = {
      name: dim.name,
      valueA: a,
      valueB: b,
      similarity: dimSimilarity,
      weight: dim.weight,
    }
    weightedSum += dimSimilarity * dim.weight
    totalWeight += dim.weight
  }
  return {
    similarity: totalWeight > 0 ? weightedSum / totalWeight : 0,
    byDimension,
  }
}

/**
 * 排序参考书籍（按相似度降序）
 * @param {Array} books - 书籍列表
 * @param {Object} targetProfile - 目标文风特征
 * @param {number} [limit=10] - 返回数量
 * @returns {Array} 排序后的书籍列表
 */
export function rankBooksBySimilarity(books, targetProfile, limit = 10) {
  if (!Array.isArray(books) || !targetProfile) return []
  return books
    .map((book) => ({
      ...book,
      similarity: calculateStyleSimilarity(book.style_profile, targetProfile),
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit)
}

/**
 * 构建仿写任务参数
 * @param {string} taskType
 * @param {Object} params
 * @returns {Object} 任务参数对象
 */
export function buildImitationTask(taskType, params) {
  const validation = validateImitationParams(taskType, params)
  if (!validation.valid) {
    throw new Error(`仿写参数缺失: ${validation.missing.join(', ')}`)
  }
  return {
    task_type: taskType,
    reference_book_id: params.referenceBookId,
    existing_content: params.existingContent ?? '',
    style_profile: params.styleProfile,
    target_length: params.targetLength ?? 2500,
    genre: params.genre ?? '',
    platform: params.platform ?? '',
    custom_instructions: params.customInstructions ?? '',
  }
}

/**
 * 格式化文风特征为可读文本
 * @param {Object} profile
 * @returns {string}
 */
export function formatStyleProfile(profile) {
  if (!profile) return '无文风数据'
  const lines = []
  for (const [dimId, dim] of Object.entries(STYLE_DIMENSIONS)) {
    const value = profile[dimId]
    if (value !== undefined) {
      lines.push(`${dim.name}: ${Number(value).toFixed(2)}`)
    }
  }
  return lines.join(' · ')
}

/**
 * 比较两个文风特征，生成差异报告
 * @param {Object} profileA
 * @param {Object} profileB
 * @returns {Array<{dimension: string, valueA: number, valueB: number, diff: number, similarity: number}>}
 */
export function compareStyleProfiles(profileA, profileB) {
  const { byDimension } = calculateWeightedSimilarity(profileA, profileB)
  return Object.entries(byDimension).map(([dimId, info]) => ({
    dimension: dimId,
    dimensionName: info.name,
    valueA: info.valueA,
    valueB: info.valueB,
    diff: info.valueA - info.valueB,
    similarity: info.similarity,
  }))
}

/**
 * 生成仿写建议（基于文风差异）
 * @param {Object} referenceProfile
 * @param {Object} currentProfile
 * @returns {string[]} 建议列表
 */
export function generateImitationSuggestions(referenceProfile, currentProfile) {
  const suggestions = []
  const comparison = compareStyleProfiles(referenceProfile, currentProfile)
  for (const item of comparison) {
    if (item.similarity < 0.5) {
      const diff = item.diff
      if (diff > 0) {
        suggestions.push(`${item.dimensionName}偏高，建议降低（参考值: ${item.valueB.toFixed(2)}）`)
      } else {
        suggestions.push(`${item.dimensionName}偏低，建议提高（参考值: ${item.valueB.toFixed(2)}）`)
      }
    }
  }
  return suggestions
}

export default {
  IMITATION_TASK_TYPES,
  STYLE_DIMENSIONS,
  SIMILARITY_LEVELS,
}
