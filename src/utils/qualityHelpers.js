/**
 * 盘古画布 Pro · 前端质量检查辅助函数
 * =================================
 *
 * 与后端 pangu_core/quality_gate.py 的 5 步品质门禁配套：
 *   - Step1: 记忆更新（memory_update）
 *   - Step2: 一致性检查（consistency_report）
 *   - Step3: 风格校准（style_calibration）
 *   - Step4: 校稿润色（copyedit_report）
 *   - Step5: 门禁检查（gate_result）
 *
 * 提供前端展示层辅助：
 *   - 步骤状态颜色映射
 *   - 评分等级换算
 *   - 问题严重度分类
 *   - 历史趋势分析
 *   - 进度条计算
 *
 * 与现有资源协同：
 *   - engineHelpers.js：调用 /api/engine/quality/judge 端点
 *   - apiStream.js：SSE 流式响应（用于流式质检）
 *   - constants/agents.js：GUARDIAN Agent 配色
 *
 * 用法：
 *   import {
 *     QUALITY_STEPS,
 *     getStepStatusColor,
 *     formatQualityScore,
 *     getQualityGrade,
 *   } from '../utils/qualityHelpers'
 */

/**
 * 质量检查 5 步定义（与 quality_gate.py 同步）
 */
export const QUALITY_STEPS = {
  memory: {
    id: 'memory',
    name: '记忆更新',
    nameEn: 'memory_update',
    step: 1,
    description: '更新章节记忆，提取角色/事件/地点信息',
    iconName: 'Database',
    color: '#1abc9c',
  },
  consistency: {
    id: 'consistency',
    name: '一致性检查',
    nameEn: 'consistency_report',
    step: 2,
    description: '检查角色/世界规则/情节/时间线一致性',
    iconName: 'ShieldCheck',
    color: '#3498db',
  },
  style: {
    id: 'style',
    name: '风格校准',
    nameEn: 'style_calibration',
    step: 3,
    description: 'AI味检测、文风校准、句式多样性',
    iconName: 'Palette',
    color: '#9b59b6',
  },
  copyedit: {
    id: 'copyedit',
    name: '校稿润色',
    nameEn: 'copyedit_report',
    step: 4,
    description: '的地得、标点、错别字、重复句式',
    iconName: 'Edit3',
    color: '#e67e22',
  },
  gate: {
    id: 'gate',
    name: '门禁检查',
    nameEn: 'gate_result',
    step: 5,
    description: '综合评分，决定是否解锁下一章',
    iconName: 'CheckCircle',
    color: '#d4af37',
  },
}

/** 步骤顺序数组 */
export const STEP_ORDER = ['memory', 'consistency', 'style', 'copyedit', 'gate']

/** 步骤状态 */
export const STEP_STATUS = {
  PENDING: 'pending',
  RUNNING: 'running',
  PASSED: 'passed',
  FAILED: 'failed',
  WARNING: 'warning',
  SKIPPED: 'skipped',
}

/** 状态 → 颜色映射 */
export const STATUS_COLORS = {
  pending: '#95a5a6',
  running: '#3498db',
  passed: '#2ecc71',
  failed: '#e74c3c',
  warning: '#f39c12',
  skipped: '#7f8c8d',
}

/** 状态 → 中文标签 */
export const STATUS_LABELS = {
  pending: '待执行',
  running: '执行中',
  passed: '已通过',
  failed: '未通过',
  warning: '有警告',
  skipped: '已跳过',
}

/** 状态 → 图标名（lucide-react） */
export const STATUS_ICONS = {
  pending: 'Clock',
  running: 'Loader',
  passed: 'Check',
  failed: 'X',
  warning: 'AlertTriangle',
  skipped: 'Minus',
}

/** 严重度等级 */
export const SEVERITY_LEVELS = {
  BLOCKER: 'blocker',
  WARNING: 'warning',
  INFO: 'info',
}

/** 严重度 → 颜色 */
export const SEVERITY_COLORS = {
  blocker: '#e74c3c',
  warning: '#f39c12',
  info: '#3498db',
}

/** 严重度 → 中文标签 */
export const SEVERITY_LABELS = {
  blocker: '阻断',
  warning: '警告',
  info: '提示',
}

/** 严重度 → 优先级数值（用于排序） */
export const SEVERITY_PRIORITY = {
  blocker: 3,
  warning: 2,
  info: 1,
}

/**
 * 获取步骤的状态颜色
 * @param {string} stepId - 步骤ID（如 'memory'）
 * @param {string} status - 状态（如 'passed'）
 * @returns {string} 颜色值
 */
export function getStepStatusColor(stepId, status) {
  if (status === STEP_STATUS.PASSED) return QUALITY_STEPS[stepId]?.color ?? STATUS_COLORS.passed
  return STATUS_COLORS[status] ?? STATUS_COLORS.pending
}

/**
 * 获取步骤的中文名
 * @param {string} stepId
 * @returns {string}
 */
export function getStepName(stepId) {
  return QUALITY_STEPS[stepId]?.name ?? stepId
}

/**
 * 获取步骤的描述
 * @param {string} stepId
 * @returns {string}
 */
export function getStepDescription(stepId) {
  return QUALITY_STEPS[stepId]?.description ?? ''
}

/**
 * 格式化质量评分（0-100）
 * @param {number} score - 原始分数
 * @param {number} [decimals=1] - 保留小数位
 * @returns {string} 格式化后的分数
 */
export function formatQualityScore(score, decimals = 1) {
  if (typeof score !== 'number' || isNaN(score)) return '0.0'
  return score.toFixed(decimals)
}

/**
 * 根据分数获取质量等级
 * @param {number} score - 0-100
 * @returns {{grade: string, label: string, color: string}}
 */
export function getQualityGrade(score) {
  if (score >= 90) return { grade: 'S', label: '优秀', color: '#2ecc71' }
  if (score >= 80) return { grade: 'A', label: '良好', color: '#27ae60' }
  if (score >= 70) return { grade: 'B', label: '合格', color: '#f1c40f' }
  if (score >= 60) return { grade: 'C', label: '及格', color: '#e67e22' }
  if (score >= 40) return { grade: 'D', label: '较差', color: '#e74c3c' }
  return { grade: 'F', label: '不合格', color: '#c0392b' }
}

/**
 * 计算门禁进度（基于已通过步骤数）
 * @param {Object} stepResults - 步骤结果对象
 * @returns {{passed: number, total: number, percent: number}}
 */
export function calculateProgress(stepResults) {
  const total = STEP_ORDER.length
  const passed = STEP_ORDER.filter((id) => stepResults?.[id]?.passed === true).length
  const percent = Math.round((passed / total) * 100)
  return { passed, total, percent }
}

/**
 * 从 step_results 中提取所有问题
 * @param {Object} stepResults
 * @returns {Array<{step: string, severity: string, message: string}>}
 */
export function extractIssues(stepResults) {
  if (!stepResults || typeof stepResults !== 'object') return []
  const issues = []
  Object.entries(stepResults).forEach(([stepId, result]) => {
    const stepIssues = result?.issues ?? []
    stepIssues.forEach((msg) => {
      const severity = detectSeverity(msg, result)
      issues.push({ step: stepId, severity, message: msg })
    })
  })
  // 按严重度排序
  return issues.sort(
    (a, b) => (SEVERITY_PRIORITY[b.severity] ?? 0) - (SEVERITY_PRIORITY[a.severity] ?? 0)
  )
}

/**
 * 从消息文本中检测严重度
 * @param {string} message
 * @param {Object} stepResult
 * @returns {string} severity 级别
 */
function detectSeverity(message, stepResult) {
  if (!message) return SEVERITY_LEVELS.INFO
  // 步骤未通过 → blocker
  if (stepResult?.passed === false) return SEVERITY_LEVELS.BLOCKER
  // 关键词检测
  const blockerKeywords = ['错误', '必须', '阻断', '失败', '冲突', '矛盾']
  const warningKeywords = ['建议', '警告', '注意', '可选']
  if (blockerKeywords.some((k) => message.includes(k))) return SEVERITY_LEVELS.BLOCKER
  if (warningKeywords.some((k) => message.includes(k))) return SEVERITY_LEVELS.WARNING
  return SEVERITY_LEVELS.INFO
}

/**
 * 按步骤分组问题
 * @param {Array} issues - extractIssues 返回的数组
 * @returns {Object} { memory: [...], consistency: [...], ... }
 */
export function groupIssuesByStep(issues) {
  const grouped = {}
  STEP_ORDER.forEach((stepId) => {
    grouped[stepId] = []
  })
  issues.forEach((issue) => {
    if (!grouped[issue.step]) grouped[issue.step] = []
    grouped[issue.step].push(issue)
  })
  return grouped
}

/**
 * 统计各严重度的问题数
 * @param {Array} issues
 * @returns {{blocker: number, warning: number, info: number, total: number}}
 */
export function countIssuesBySeverity(issues) {
  const counts = { blocker: 0, warning: 0, info: 0, total: 0 }
  issues.forEach((issue) => {
    counts[issue.severity] = (counts[issue.severity] ?? 0) + 1
    counts.total++
  })
  return counts
}

/**
 * 判断门禁是否通过
 * @param {Object} gateResult - QualityGate.run_all 返回的 GateResult
 * @returns {boolean}
 */
export function isGatePassed(gateResult) {
  return gateResult?.passed === true && (gateResult?.blocker_count ?? 0) === 0
}

/**
 * 从历史记录中分析趋势
 * @param {Array} history - QualityGate.history 数组
 * @param {number} [window=5] - 最近几章
 * @returns {{avgScore: number, trend: 'up'|'down'|'stable', scores: number[]}}
 */
export function analyzeQualityTrend(history, window = 5) {
  if (!Array.isArray(history) || history.length === 0) {
    return { avgScore: 0, trend: 'stable', scores: [] }
  }
  const recent = history.slice(-window)
  const scores = recent.map((h) => h?.result?.total_score ?? 0)
  const avgScore = scores.reduce((a, b) => a + b, 0) / Math.max(scores.length, 1)

  let trend = 'stable'
  if (scores.length >= 2) {
    const first = scores[0]
    const last = scores[scores.length - 1]
    const diff = last - first
    if (diff > 5) trend = 'up'
    else if (diff < -5) trend = 'down'
  }

  return { avgScore, trend, scores }
}

/**
 * 生成步骤摘要文本（用于 Toast 通知）
 * @param {Object} stepResults
 * @returns {string}
 */
export function summarizeStepResults(stepResults) {
  const { passed, total, percent } = calculateProgress(stepResults)
  const issues = extractIssues(stepResults)
  const { blocker, warning } = countIssuesBySeverity(issues)
  return `进度 ${passed}/${total} (${percent}%) · 阻断 ${blocker} · 警告 ${warning}`
}

/**
 * 获取下一步建议
 * @param {Object} gateResult
 * @returns {string} 建议文本
 */
export function getNextStepAdvice(gateResult) {
  if (!gateResult) return '请先执行质量检查'
  if (gateResult.passed) return '门禁已通过，可以解锁下一章'
  const blockerCount = gateResult.blocker_count ?? 0
  if (blockerCount > 5) return `存在 ${blockerCount} 个阻断级问题，建议大幅重写本章`
  if (blockerCount > 0) return `存在 ${blockerCount} 个阻断级问题，请修复后重新检查`
  return '存在警告级问题，建议优化后继续'
}

export default {
  QUALITY_STEPS,
  STEP_ORDER,
  STEP_STATUS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_ICONS,
  SEVERITY_LEVELS,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
}
