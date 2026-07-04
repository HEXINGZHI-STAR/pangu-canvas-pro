/**
 * 盘古画布 Pro · 意图识别关键词库
 * ==============================
 *
 * 与后端 pangu_core/agent_orchestrator.py 的意图识别逻辑配套。
 * 根据 project_memory 中记录的优先级：
 *   风格 > 分析 > 编辑 > 规划 > 写作 > 仿写 > 续写 > 摘要
 *
 * 提供前端展示层辅助：
 *   - 8 种意图类型定义
 *   - 关键词权重表
 *   - 意图匹配工具函数
 *   - 意图→AgentType 映射
 *
 * 与现有资源协同：
 *   - constants/agentTypes.js：意图对应的 Agent 类型
 *   - constants/agents.js：Agent 显示信息
 *
 * 用法：
 *   import { INTENT_TYPES, matchIntent, getIntentAgent } from '../constants/intentKeywords'
 *   const intent = matchIntent('帮我写第三章')
 *   // intent = { type: 'writing', confidence: 0.9, matchedKeyword: '写' }
 */

/**
 * @typedef {Object} IntentTypeDefinition
 * @property {string} id - 意图ID
 * @property {string} name - 中文名
 * @property {string} nameEn - 英文名
 * @property {number} priority - 优先级（数值越大优先级越高）
 * @property {string} description - 描述
 * @property {string} iconName - lucide-react 图标名
 * @property {string} color - 主色
 * @property {string} agentType - 对应的 AgentType value
 * @property {Array<{word: string, weight: number}>} keywords - 关键词及权重
 */

/** 8 种意图类型定义（按优先级排序） */
export const INTENT_TYPES = {
  style: {
    id: 'style',
    name: '风格分析',
    nameEn: 'style',
    priority: 8,
    description: '分析文风、风格指纹、相似书籍匹配',
    iconName: 'Palette',
    color: '#9b59b6',
    agentType: 'curator',
    keywords: [
      { word: '风格', weight: 1.0 },
      { word: '文风', weight: 1.0 },
      { word: '指纹', weight: 0.9 },
      { word: '相似', weight: 0.8 },
      { word: '模仿', weight: 0.8 },
      { word: '仿写', weight: 0.9 },
      { word: '笔触', weight: 0.7 },
      { word: '语感', weight: 0.7 },
      { word: '调性', weight: 0.7 },
    ],
  },
  analysis: {
    id: 'analysis',
    name: '深度分析',
    nameEn: 'analysis',
    priority: 7,
    description: '结构/人物/文风/主题四维分析',
    iconName: 'BarChart3',
    color: '#3498db',
    agentType: 'guardian',
    keywords: [
      { word: '分析', weight: 1.0 },
      { word: '深度', weight: 0.9 },
      { word: '结构', weight: 0.8 },
      { word: '人物', weight: 0.8 },
      { word: '主题', weight: 0.8 },
      { word: '剖析', weight: 0.9 },
      { word: '解读', weight: 0.7 },
      { word: '研究', weight: 0.6 },
      { word: '统计', weight: 0.7 },
    ],
  },
  edit: {
    id: 'edit',
    name: '编辑润色',
    nameEn: 'edit',
    priority: 6,
    description: '润色、校对、改写、修正错误',
    iconName: 'Edit3',
    color: '#e67e22',
    agentType: 'editor',
    keywords: [
      { word: '编辑', weight: 1.0 },
      { word: '润色', weight: 1.0 },
      { word: '修改', weight: 0.9 },
      { word: '改写', weight: 0.9 },
      { word: '校对', weight: 1.0 },
      { word: '修正', weight: 0.8 },
      { word: '优化', weight: 0.7 },
      { word: '调整', weight: 0.7 },
      { word: '打磨', weight: 0.8 },
      { word: '精修', weight: 0.9 },
      { word: '校稿', weight: 1.0 },
      { word: '错别字', weight: 0.9 },
      { word: '语病', weight: 0.9 },
      { word: '标点', weight: 0.8 },
      { word: '的地得', weight: 1.0 },
    ],
  },
  plan: {
    id: 'plan',
    name: '规划大纲',
    nameEn: 'plan',
    priority: 5,
    description: '生成大纲、章节规划、世界观设定',
    iconName: 'Map',
    color: '#d4af37',
    agentType: 'architect',
    keywords: [
      { word: '规划', weight: 1.0 },
      { word: '大纲', weight: 1.0 },
      { word: '设定', weight: 0.9 },
      { word: '世界观', weight: 1.0 },
      { word: '章节', weight: 0.7 },
      { word: '结构', weight: 0.7 },
      { word: '故事线', weight: 0.9 },
      { word: '剧情线', weight: 0.9 },
      { word: '主线', weight: 0.8 },
      { word: '支线', weight: 0.8 },
      { word: '伏笔', weight: 0.9 },
      { word: '布局', weight: 0.8 },
      { word: '构思', weight: 0.9 },
      { word: '设计', weight: 0.7 },
    ],
  },
  write: {
    id: 'write',
    name: '写作生成',
    nameEn: 'write',
    priority: 4,
    description: '生成章节正文、新章节写作',
    iconName: 'PenTool',
    color: '#1abc9c',
    agentType: 'scribe',
    keywords: [
      { word: '写', weight: 1.0 },
      { word: '写作', weight: 1.0 },
      { word: '生成', weight: 0.9 },
      { word: '创作', weight: 1.0 },
      { word: '章节', weight: 0.6 },
      { word: '正文', weight: 0.9 },
      { word: '内容', weight: 0.7 },
      { word: '草稿', weight: 0.9 },
      { word: '初稿', weight: 0.9 },
      { word: '开篇', weight: 0.9 },
      { word: '开头', weight: 0.8 },
      { word: '描写', weight: 0.7 },
      { word: '叙述', weight: 0.7 },
      { word: '讲述', weight: 0.7 },
    ],
  },
  imitation: {
    id: 'imitation',
    name: '仿写',
    nameEn: 'imitation',
    priority: 3,
    description: '基于参考书的仿写',
    iconName: 'BookCopy',
    color: '#16a085',
    agentType: 'scribe',
    keywords: [
      { word: '仿写', weight: 1.0 },
      { word: '模仿', weight: 0.9 },
      { word: '参照', weight: 0.8 },
      { word: '参考', weight: 0.7 },
      { word: '借鉴', weight: 0.8 },
      { word: '学习', weight: 0.6 },
      { word: '类似', weight: 0.7 },
      { word: '同款', weight: 0.8 },
      { word: '风格相似', weight: 0.9 },
    ],
  },
  continuation: {
    id: 'continuation',
    name: '续写',
    nameEn: 'continuation',
    priority: 2,
    description: '基于已有内容的续写',
    iconName: 'CornerDownRight',
    color: '#27ae60',
    agentType: 'scribe',
    keywords: [
      { word: '续写', weight: 1.0 },
      { word: '接着', weight: 0.8 },
      { word: '继续', weight: 0.9 },
      { word: '下面', weight: 0.6 },
      { word: '接下来', weight: 0.8 },
      { word: '往后', weight: 0.7 },
      { word: '延伸', weight: 0.7 },
      { word: '扩展', weight: 0.7 },
    ],
  },
  summary: {
    id: 'summary',
    name: '摘要总结',
    nameEn: 'summary',
    priority: 1,
    description: '生成章节摘要、剧情总结',
    iconName: 'FileText',
    color: '#f39c12',
    agentType: 'curator',
    keywords: [
      { word: '摘要', weight: 1.0 },
      { word: '总结', weight: 1.0 },
      { word: '概括', weight: 0.9 },
      { word: '简介', weight: 0.8 },
      { word: '梗概', weight: 1.0 },
      { word: '简述', weight: 0.9 },
      { word: '提炼', weight: 0.8 },
      { word: '归纳', weight: 0.9 },
      { word: '大纲', weight: 0.6 },
    ],
  },
}

/** 按优先级降序排列的意图ID列表 */
export const INTENT_PRIORITY_ORDER = Object.values(INTENT_TYPES)
  .sort((a, b) => b.priority - a.priority)
  .map((t) => t.id)

/**
 * 匹配意图
 * @param {string} text - 用户输入文本
 * @param {Object} [options] - 选项
 * @param {number} [options.minConfidence=0.3] - 最小置信度阈值
 * @param {string[]} [options.excludeIntents=[]] - 排除的意图ID列表
 * @returns {{type: string, confidence: number, matchedKeyword: string, allMatches: Array}|null}
 */
export function matchIntent(text, options = {}) {
  const { minConfidence = 0.3, excludeIntents = [] } = options
  if (!text || typeof text !== 'string') return null

  const allMatches = []
  for (const intent of Object.values(INTENT_TYPES)) {
    if (excludeIntents.includes(intent.id)) continue
    let bestMatch = null
    let bestWeight = 0
    for (const { word, weight } of intent.keywords) {
      if (text.includes(word)) {
        if (weight > bestWeight) {
          bestWeight = weight
          bestMatch = word
        }
      }
    }
    if (bestMatch) {
      allMatches.push({
        type: intent.id,
        confidence: bestWeight,
        matchedKeyword: bestMatch,
        priority: intent.priority,
      })
    }
  }

  if (allMatches.length === 0) return null

  // 按优先级 + 置信度排序
  allMatches.sort((a, b) => {
    // 优先级高者优先（priority 数值大）
    if (a.priority !== b.priority) return b.priority - a.priority
    // 同优先级，置信度高者优先
    return b.confidence - a.confidence
  })

  const best = allMatches[0]
  if (best.confidence < minConfidence) return null

  return { ...best, allMatches }
}

/**
 * 获取意图对应的 AgentType
 * @param {string} intentId
 * @returns {string} AgentType value
 */
export function getIntentAgent(intentId) {
  return INTENT_TYPES[intentId]?.agentType ?? 'scribe'
}

/**
 * 获取意图的中文名
 * @param {string} intentId
 * @returns {string}
 */
export function getIntentName(intentId) {
  return INTENT_TYPES[intentId]?.name ?? intentId
}

/**
 * 获取意图的图标组件
 * @param {string} intentId
 * @param {Object} icons - lucide-react 图标命名空间
 * @returns {Object|null}
 */
export function getIntentIcon(intentId, icons) {
  const def = INTENT_TYPES[intentId]
  if (!def || !icons) return null
  return icons[def.iconName] ?? null
}

/**
 * 获取意图的主色
 * @param {string} intentId
 * @returns {string}
 */
export function getIntentColor(intentId) {
  return INTENT_TYPES[intentId]?.color ?? '#95a5a6'
}

/**
 * 获取意图的描述
 * @param {string} intentId
 * @returns {string}
 */
export function getIntentDescription(intentId) {
  return INTENT_TYPES[intentId]?.description ?? ''
}

/**
 * 获取所有关键词（用于前端关键词云展示）
 * @param {string} [intentId] - 可选，指定意图
 * @returns {Array<{intent: string, word: string, weight: number}>}
 */
export function getAllKeywords(intentId) {
  const result = []
  const intents = intentId ? [INTENT_TYPES[intentId]] : Object.values(INTENT_TYPES)
  for (const intent of intents) {
    if (!intent) continue
    for (const { word, weight } of intent.keywords) {
      result.push({ intent: intent.id, word, weight })
    }
  }
  return result
}

/**
 * 获取意图的关键词列表
 * @param {string} intentId
 * @returns {Array<{word: string, weight: number}>}
 */
export function getIntentKeywords(intentId) {
  return INTENT_TYPES[intentId]?.keywords ?? []
}

/**
 * 检测文本中包含的所有意图（多意图识别）
 * @param {string} text
 * @returns {Array<{type: string, confidence: number, matchedKeywords: string[]}>}
 */
export function detectAllIntents(text) {
  if (!text || typeof text !== 'string') return []
  const results = []
  for (const intent of Object.values(INTENT_TYPES)) {
    const matched = []
    let totalWeight = 0
    for (const { word, weight } of intent.keywords) {
      if (text.includes(word)) {
        matched.push(word)
        totalWeight += weight
      }
    }
    if (matched.length > 0) {
      results.push({
        type: intent.id,
        confidence: Math.min(totalWeight / matched.length, 1.0),
        matchedKeywords: matched,
      })
    }
  }
  return results.sort((a, b) => b.confidence - a.confidence)
}

/**
 * 构建意图识别提示词（供 Agent 询问用户确认）
 * @param {string} text
 * @returns {string|null}
 */
export function buildIntentConfirmation(text) {
  const result = matchIntent(text)
  if (!result) return null
  const name = getIntentName(result.type)
  return `检测到您的意图是「${name}」（匹配关键词：${result.matchedKeyword}，置信度：${(result.confidence * 100).toFixed(0)}%），是否确认？`
}

export default {
  INTENT_TYPES,
  INTENT_PRIORITY_ORDER,
}
