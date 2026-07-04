/**
 * 盘古画布 Pro · PromptBuilder 前端辅助函数
 * ======================================
 *
 * 与后端 pangu_core/prompt_builder.py 的 17 层 Prompt 注入链配套：
 *   L01: 系统角色 (system role)
 *   L02: 模式规则 (mode rules)
 *   L03: 平台规则 (platform rules)
 *   L04: 风格指引 (style guidance)
 *   L05: 句式参数 (sentence params)
 *   L06: 参考材料 (reference material)
 *   L07: 前文摘要 (previous summary)
 *   L08: 角色状态 (character states)
 *   L09: 伏笔线索 (foreshadowing threads)
 *   L10: 故事合约 (story contracts)
 *   L11: 记忆层 (memory layers)
 *   L12: RAG检索 (RAG retrieval)
 *   L13: 节拍表 (beat sheet)
 *   L14: 章节任务 (chapter task)
 *   L15: 数据库上下文 (DB context)
 *   L16: 格式规则 (format rules)
 *   L17: 最终包装 (final wrap)
 *
 * 提供前端展示层辅助：
 *   - 17 层定义和元数据
 *   - 层级启用/禁用切换
 *   - Prompt 预览构建
 *   - 上下文数据校验
 *   - Token 估算
 *
 * 与现有资源协同：
 *   - constants/writingStages.js：W0-W5 阶段定义
 *   - constants/genres.js / platforms.js：L02/L03 数据源
 *   - apiStream.js：流式构建预览
 *
 * 用法：
 *   import { PROMPT_LAYERS, getLayerName, estimateTokens } from '../utils/promptHelpers'
 */

/**
 * 17 层 Prompt 注入链定义（与 prompt_builder.py 同步）
 */
export const PROMPT_LAYERS = {
  L01: {
    id: 'L01',
    name: '系统角色',
    nameEn: 'system_role',
    step: 1,
    description: '设定 AI 的基础身份和写作角色',
    required: true,
    canDisable: false,
    color: '#d4af37',
    iconName: 'User',
    category: '基础',
    estimatedTokens: 200,
  },
  L02: {
    id: 'L02',
    name: '模式规则',
    nameEn: 'mode_rules',
    step: 2,
    description: '根据写作模式（玄幻/都市/历史）注入题材规则',
    required: true,
    canDisable: false,
    color: '#e67e22',
    iconName: 'Settings',
    category: '基础',
    estimatedTokens: 300,
  },
  L03: {
    id: 'L03',
    name: '平台规则',
    nameEn: 'platform_rules',
    step: 3,
    description: '根据发布平台（起点/番茄/晋江）注入平台规范',
    required: true,
    canDisable: false,
    color: '#3498db',
    iconName: 'Globe',
    category: '基础',
    estimatedTokens: 250,
  },
  L04: {
    id: 'L04',
    name: '风格指引',
    nameEn: 'style_guidance',
    step: 4,
    description: '注入风格指纹、文风规则、情感基调',
    required: true,
    canDisable: false,
    color: '#9b59b6',
    iconName: 'Palette',
    category: '风格',
    estimatedTokens: 400,
  },
  L05: {
    id: 'L05',
    name: '句式参数',
    nameEn: 'sentence_params',
    step: 5,
    description: '句长、句式多样性、对话比例参数',
    required: true,
    canDisable: false,
    color: '#1abc9c',
    iconName: 'Type',
    category: '风格',
    estimatedTokens: 150,
  },
  L06: {
    id: 'L06',
    name: '参考材料',
    nameEn: 'reference_material',
    step: 6,
    description: '仿写参考、范文片段、风格样本',
    required: false,
    canDisable: true,
    color: '#16a085',
    iconName: 'BookOpen',
    category: '参考',
    estimatedTokens: 800,
  },
  L07: {
    id: 'L07',
    name: '前文摘要',
    nameEn: 'previous_summary',
    step: 7,
    description: '前几章的剧情摘要、关键事件',
    required: true,
    canDisable: false,
    color: '#2980b9',
    iconName: 'FileText',
    category: '上下文',
    estimatedTokens: 500,
  },
  L08: {
    id: 'L08',
    name: '角色状态',
    nameEn: 'character_states',
    step: 8,
    description: '当前出场角色的状态、位置、心理',
    required: true,
    canDisable: true,
    color: '#8e44ad',
    iconName: 'Users',
    category: '上下文',
    estimatedTokens: 600,
  },
  L09: {
    id: 'L09',
    name: '伏笔线索',
    nameEn: 'foreshadowing_threads',
    step: 9,
    description: '已埋伏笔、待回收线索、关联事件',
    required: false,
    canDisable: true,
    color: '#c0392b',
    iconName: 'Link',
    category: '上下文',
    estimatedTokens: 400,
  },
  L10: {
    id: 'L10',
    name: '故事合约',
    nameEn: 'story_contracts',
    step: 10,
    description: '主角设定合约、世界规则合约、剧情承诺',
    required: false,
    canDisable: true,
    color: '#7f8c8d',
    iconName: 'FileCheck',
    category: '上下文',
    estimatedTokens: 350,
  },
  L11: {
    id: 'L11',
    name: '记忆层',
    nameEn: 'memory_layers',
    step: 11,
    description: 'Working/Episodic/Semantic 三层记忆注入',
    required: false,
    canDisable: true,
    color: '#2c3e50',
    iconName: 'Database',
    category: '记忆',
    estimatedTokens: 700,
  },
  L12: {
    id: 'L12',
    name: 'RAG检索',
    nameEn: 'rag_retrieval',
    step: 12,
    description: '基于当前章节内容的相关性检索',
    required: false,
    canDisable: true,
    color: '#27ae60',
    iconName: 'Search',
    category: '记忆',
    estimatedTokens: 600,
  },
  L13: {
    id: 'L13',
    name: '节拍表',
    nameEn: 'beat_sheet',
    step: 13,
    description: '本章节拍、场景结构、情感曲线',
    required: false,
    canDisable: true,
    color: '#f39c12',
    iconName: 'List',
    category: '结构',
    estimatedTokens: 400,
  },
  L14: {
    id: 'L14',
    name: '章节任务',
    nameEn: 'chapter_task',
    step: 14,
    description: '本章具体任务、开篇加成、禁忌线',
    required: true,
    canDisable: false,
    color: '#e74c3c',
    iconName: 'Target',
    category: '结构',
    estimatedTokens: 300,
  },
  L15: {
    id: 'L15',
    name: '数据库上下文',
    nameEn: 'db_context',
    step: 15,
    description: '从项目数据库提取的上下文摘要',
    required: false,
    canDisable: true,
    color: '#34495e',
    iconName: 'HardDrive',
    category: '结构',
    estimatedTokens: 500,
  },
  L16: {
    id: 'L16',
    name: '格式规则',
    nameEn: 'format_rules',
    step: 16,
    description: 'De-AI 规则、IQ 防火墙、视角约束、感官要求',
    required: true,
    canDisable: false,
    color: '#d35400',
    iconName: 'Layout',
    category: '格式',
    estimatedTokens: 250,
  },
  L17: {
    id: 'L17',
    name: '最终包装',
    nameEn: 'final_wrap',
    step: 17,
    description: '格式指令、输出约定、最终封装',
    required: true,
    canDisable: false,
    color: '#bdc3c7',
    iconName: 'Package',
    category: '格式',
    estimatedTokens: 100,
  },
}

/** 层级顺序数组 */
export const LAYER_ORDER = Object.keys(PROMPT_LAYERS)

/** 层级分类 */
export const LAYER_CATEGORIES = {
  基础: ['L01', 'L02', 'L03'],
  风格: ['L04', 'L05'],
  参考: ['L06'],
  上下文: ['L07', 'L08', 'L09', 'L10'],
  记忆: ['L11', 'L12'],
  结构: ['L13', 'L14', 'L15'],
  格式: ['L16', 'L17'],
}

/** 分类中文标签 */
export const CATEGORY_LABEL = {
  基础: '基础设定',
  风格: '风格控制',
  参考: '参考材料',
  上下文: '上下文注入',
  记忆: '记忆系统',
  结构: '结构约束',
  格式: '格式规范',
}

/** W0-W5 阶段 → 推荐启用的层 */
export const STAGE_LAYER_PRESETS = {
  W0: {
    name: '锚定阶段',
    description: '仅基础层，用于快速生成',
    enabledLayers: ['L01', 'L02', 'L03', 'L14', 'L16', 'L17'],
  },
  W1: {
    name: '草稿阶段',
    description: '基础+风格+前文摘要',
    enabledLayers: ['L01', 'L02', 'L03', 'L04', 'L05', 'L07', 'L14', 'L16', 'L17'],
  },
  W2: {
    name: '增强阶段',
    description: '完整17层（默认）',
    enabledLayers: LAYER_ORDER,
  },
  W3: {
    name: '改写阶段',
    description: '强调风格+格式',
    enabledLayers: ['L01', 'L02', 'L03', 'L04', 'L05', 'L07', 'L13', 'L14', 'L16', 'L17'],
  },
  W4: {
    name: '精修阶段',
    description: '风格+参考+格式',
    enabledLayers: ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L16', 'L17'],
  },
  W5: {
    name: '导出阶段',
    description: '仅格式层',
    enabledLayers: ['L01', 'L16', 'L17'],
  },
}

/**
 * 获取层的中文名
 * @param {string} layerId - 如 'L01'
 * @returns {string}
 */
export function getLayerName(layerId) {
  return PROMPT_LAYERS[layerId]?.name ?? layerId
}

/**
 * 获取层的描述
 * @param {string} layerId
 * @returns {string}
 */
export function getLayerDescription(layerId) {
  return PROMPT_LAYERS[layerId]?.description ?? ''
}

/**
 * 获取层的分类
 * @param {string} layerId
 * @returns {string}
 */
export function getLayerCategory(layerId) {
  for (const [cat, layers] of Object.entries(LAYER_CATEGORIES)) {
    if (layers.includes(layerId)) return cat
  }
  return '其他'
}

/**
 * 判断层是否可禁用
 * @param {string} layerId
 * @returns {boolean}
 */
export function canDisableLayer(layerId) {
  return PROMPT_LAYERS[layerId]?.canDisable ?? false
}

/**
 * 根据写作阶段获取推荐的启用层
 * @param {string} stageId - W0-W5
 * @returns {string[]} 启用的层ID列表
 */
export function getEnabledLayersForStage(stageId) {
  return STAGE_LAYER_PRESETS[stageId]?.enabledLayers ?? LAYER_ORDER
}

/**
 * 应用阶段预设并返回层的启用状态
 * @param {string} stageId
 * @returns {Object} { L01: true, L02: true, ... }
 */
export function applyStagePreset(stageId) {
  const enabled = getEnabledLayersForStage(stageId)
  const result = {}
  LAYER_ORDER.forEach((layerId) => {
    result[layerId] = enabled.includes(layerId)
  })
  return result
}

/**
 * 估算启用层的总 Token 数
 * @param {Object} layerStates - { L01: true, L02: false, ... }
 * @returns {number}
 */
export function estimateTokens(layerStates) {
  let total = 0
  Object.entries(layerStates).forEach(([layerId, enabled]) => {
    if (enabled) {
      total += PROMPT_LAYERS[layerId]?.estimatedTokens ?? 0
    }
  })
  return total
}

/**
 * 估算字符数（约 1.5 token = 1 中文字符）
 * @param {Object} layerStates
 * @returns {number}
 */
export function estimateCharCount(layerStates) {
  return Math.round(estimateTokens(layerStates) * 1.5)
}

/**
 * 检查层启用状态是否合法（必需层必须启用）
 * @param {Object} layerStates
 * @returns {{valid: boolean, violations: string[]}}
 */
export function validateLayerStates(layerStates) {
  const violations = []
  Object.entries(PROMPT_LAYERS).forEach(([layerId, def]) => {
    if (def.required && !layerStates[layerId]) {
      violations.push(`${layerId} ${def.name} 是必需层，不能禁用`)
    }
  })
  return { valid: violations.length === 0, violations }
}

/**
 * 按分类分组层
 * @param {Object} [layerStates] - 可选，传入后只返回启用的层
 * @returns {Object} { 基础: ['L01', ...], 风格: [...], ... }
 */
export function groupLayersByCategory(layerStates) {
  const grouped = {}
  Object.keys(LAYER_CATEGORIES).forEach((cat) => {
    grouped[cat] = []
  })
  Object.keys(PROMPT_LAYERS).forEach((layerId) => {
    if (layerStates && !layerStates[layerId]) return
    const cat = getLayerCategory(layerId)
    if (!grouped[cat]) grouped[cat] = []
    grouped[cat].push(layerId)
  })
  return grouped
}

/**
 * 构建 Prompt 预览的层摘要
 * @param {Object} layerStates
 * @returns {Array<{id, name, category, enabled, description, tokens}>}
 */
export function buildLayerPreview(layerStates) {
  return LAYER_ORDER.map((layerId) => {
    const def = PROMPT_LAYERS[layerId]
    return {
      id: layerId,
      name: def.name,
      category: getLayerCategory(layerId),
      enabled: layerStates?.[layerId] ?? false,
      description: def.description,
      tokens: def.estimatedTokens,
      required: def.required,
    }
  })
}

/**
 * 生成阶段预设的中文摘要
 * @param {string} stageId
 * @returns {string}
 */
export function summarizeStagePreset(stageId) {
  const preset = STAGE_LAYER_PRESETS[stageId]
  if (!preset) return `未知阶段：${stageId}`
  const tokenEst = estimateTokens(applyStagePreset(stageId))
  return `${preset.name} · 启用 ${preset.enabledLayers.length}/17 层 · 约 ${tokenEst} tokens`
}

/**
 * 切换单个层的启用状态（返回新的状态对象）
 * @param {Object} layerStates
 * @param {string} layerId
 * @returns {Object} 新的状态对象
 */
export function toggleLayer(layerStates, layerId) {
  const def = PROMPT_LAYERS[layerId]
  if (!def) return layerStates
  // 必需层不可禁用
  if (def.required && layerStates[layerId]) {
    return layerStates
  }
  return { ...layerStates, [layerId]: !layerStates[layerId] }
}

/**
 * 批量启用/禁用层
 * @param {Object} layerStates
 * @param {string[]} layerIds
 * @param {boolean} enabled
 * @returns {Object}
 */
export function batchToggleLayers(layerStates, layerIds, enabled) {
  const next = { ...layerStates }
  layerIds.forEach((layerId) => {
    const def = PROMPT_LAYERS[layerId]
    if (!def) return
    // 必需层强制启用
    if (def.required && !enabled) return
    next[layerId] = enabled
  })
  return next
}

/**
 * 重置为阶段预设
 * @param {string} stageId
 * @returns {Object}
 */
export function resetToStagePreset(stageId) {
  return applyStagePreset(stageId)
}

export default {
  PROMPT_LAYERS,
  LAYER_ORDER,
  LAYER_CATEGORIES,
  STAGE_LAYER_PRESETS,
}
