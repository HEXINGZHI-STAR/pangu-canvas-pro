/**
 * 盘古画布 Pro · 一致性检查前端辅助
 * ================================
 *
 * 与后端 ConsistencyGraph / GuardianAgent 的 consistency_check 配套：
 *   - 6 大检查维度
 *   - 严重度分类
 *   - 修复建议生成
 *   - 检查报告构建
 *
 * 与现有资源协同：
 *   - qualityHelpers.js：QualityGate Step 2 一致性检查
 *   - agentTypes.js：GUARDIAN Agent 执行检查
 *   - pangu_core/rules/character_rules.json：角色一致性规则
 *   - pangu_core/rules/world_rules.json：世界规则一致性
 *   - pangu_core/rules/plot_rules.json：情节规则一致性
 *
 * 用法：
 *   import {
 *     CONSISTENCY_DIMENSIONS,
 *     checkConsistency,
 *     formatIssue,
 *   } from '../utils/consistencyHelpers'
 */

/**
 * 6 大一致性检查维度
 */
export const CONSISTENCY_DIMENSIONS = {
  character: {
    id: 'character',
    name: '角色一致性',
    nameEn: 'character',
    description: '角色属性、行为、出场、关系的一致性',
    iconName: 'User',
    color: '#d4af37',
    ruleFile: 'character_rules.json',
    severity: 'blocker',
    checkTypes: ['attribute', 'presence', 'behavior', 'relation'],
  },
  world: {
    id: 'world',
    name: '世界规则一致性',
    nameEn: 'world',
    description: '物理/魔法/社会/科技/文化等世界规则一致性',
    iconName: 'Globe',
    color: '#3498db',
    ruleFile: 'world_rules.json',
    severity: 'blocker',
    checkTypes: ['physical', 'magic', 'social', 'technology', 'culture', 'geography', 'history'],
  },
  plot: {
    id: 'plot',
    name: '情节一致性',
    nameEn: 'plot',
    description: '伏笔、时间线、节奏、冲突、章节结构一致性',
    iconName: 'GitBranch',
    color: '#e67e22',
    ruleFile: 'plot_rules.json',
    severity: 'blocker',
    checkTypes: ['foreshadowing', 'timeline', 'pacing', 'conflict', 'chapter_structure'],
  },
  timeline: {
    id: 'timeline',
    name: '时间线一致性',
    nameEn: 'timeline',
    description: '事件时序、时间跨度、并行线一致性',
    iconName: 'Clock',
    color: '#9b59b6',
    ruleFile: 'plot_rules.json',
    severity: 'blocker',
    checkTypes: ['sequence', 'span', 'parallel'],
  },
  location: {
    id: 'location',
    name: '地点一致性',
    nameEn: 'location',
    description: '地点描述、距离、方位一致性',
    iconName: 'MapPin',
    color: '#27ae60',
    ruleFile: 'world_rules.json',
    severity: 'warning',
    checkTypes: ['description', 'distance', 'direction'],
  },
  foreshadowing: {
    id: 'foreshadowing',
    name: '伏笔追踪',
    nameEn: 'foreshadowing',
    description: '伏笔埋设、回收、关联一致性',
    iconName: 'Bookmark',
    color: '#e74c3c',
    ruleFile: 'plot_rules.json',
    severity: 'warning',
    checkTypes: ['planting', 'payoff', 'relation'],
  },
}

/** 检查维度顺序 */
export const DIMENSION_ORDER = ['character', 'world', 'plot', 'timeline', 'location', 'foreshadowing']

/** 问题严重度 */
export const ISSUE_SEVERITY = {
  BLOCKER: { value: 'blocker', label: '阻断', color: '#e74c3c', priority: 3 },
  WARNING: { value: 'warning', label: '警告', color: '#f39c12', priority: 2 },
  INFO: { value: 'info', label: '提示', color: '#3498db', priority: 1 },
}

/** 问题状态 */
export const ISSUE_STATUS = {
  DETECTED: 'detected',
  ANALYZING: 'analyzing',
  FIXING: 'fixing',
  FIXED: 'fixed',
  IGNORED: 'ignored',
  POSTPONED: 'postponed',
}

/** 状态中文标签 */
export const STATUS_LABELS = {
  detected: '已检测',
  analyzing: '分析中',
  fixing: '修复中',
  fixed: '已修复',
  ignored: '已忽略',
  postponed: '已搁置',
}

/** 状态颜色 */
export const STATUS_COLORS = {
  detected: '#e74c3c',
  analyzing: '#f39c12',
  fixing: '#3498db',
  fixed: '#2ecc71',
  ignored: '#95a5a6',
  postponed: '#7f8c8d',
}

/**
 * 获取检查维度定义
 * @param {string} dimId
 * @returns {Object|undefined}
 */
export function getDimension(dimId) {
  return CONSISTENCY_DIMENSIONS[dimId]
}

/**
 * 获取维度的中文名
 * @param {string} dimId
 * @returns {string}
 */
export function getDimensionName(dimId) {
  return CONSISTENCY_DIMENSIONS[dimId]?.name ?? dimId
}

/**
 * 获取维度的图标组件
 * @param {string} dimId
 * @param {Object} icons - lucide-react 图标命名空间
 * @returns {Object|null}
 */
export function getDimensionIcon(dimId, icons) {
  const def = CONSISTENCY_DIMENSIONS[dimId]
  if (!def || !icons) return null
  return icons[def.iconName] ?? null
}

/**
 * 格式化问题为可读文本
 * @param {Object} issue
 * @param {string} issue.dimension
 * @param {string} issue.severity
 * @param {string} issue.message
 * @param {string} [issue.location]
 * @param {string} [issue.suggestion]
 * @returns {string}
 */
export function formatIssue(issue) {
  if (!issue) return ''
  const dimName = getDimensionName(issue.dimension)
  const sevLabel = ISSUE_SEVERITY[issue.severity?.toUpperCase()]?.label ?? issue.severity
  const loc = issue.location ? ` [${issue.location}]` : ''
  const sug = issue.suggestion ? ` 建议: ${issue.suggestion}` : ''
  return `[${dimName}][${sevLabel}]${loc} ${issue.message}${sug}`
}

/**
 * 按维度分组问题
 * @param {Array} issues
 * @returns {Object} { character: [...], world: [...], ... }
 */
export function groupIssuesByDimension(issues) {
  const grouped = {}
  DIMENSION_ORDER.forEach((dim) => {
    grouped[dim] = []
  })
  for (const issue of issues) {
    const dim = issue.dimension ?? 'unknown'
    if (!grouped[dim]) grouped[dim] = []
    grouped[dim].push(issue)
  }
  return grouped
}

/**
 * 按严重度分组问题
 * @param {Array} issues
 * @returns {Object} { blocker: [...], warning: [...], info: [...] }
 */
export function groupIssuesBySeverity(issues) {
  const grouped = { blocker: [], warning: [], info: [] }
  for (const issue of issues) {
    const sev = issue.severity ?? 'info'
    if (!grouped[sev]) grouped[sev] = []
    grouped[sev].push(issue)
  }
  return grouped
}

/**
 * 按严重度排序问题
 * @param {Array} issues
 * @returns {Array}
 */
export function sortBySeverity(issues) {
  return [...issues].sort((a, b) => {
    const pa = ISSUE_SEVERITY[a.severity?.toUpperCase()]?.priority ?? 0
    const pb = ISSUE_SEVERITY[b.severity?.toUpperCase()]?.priority ?? 0
    return pb - pa
  })
}

/**
 * 统计各维度的问题数
 * @param {Array} issues
 * @returns {Object}
 */
export function countIssuesByDimension(issues) {
  const counts = {}
  DIMENSION_ORDER.forEach((dim) => {
    counts[dim] = 0
  })
  for (const issue of issues) {
    const dim = issue.dimension ?? 'unknown'
    counts[dim] = (counts[dim] ?? 0) + 1
  }
  return counts
}

/**
 * 统计各严重度的问题数
 * @param {Array} issues
 * @returns {{blocker: number, warning: number, info: number, total: number}}
 */
export function countIssuesBySeverityLevel(issues) {
  const counts = { blocker: 0, warning: 0, info: 0, total: 0 }
  for (const issue of issues) {
    const sev = issue.severity ?? 'info'
    counts[sev] = (counts[sev] ?? 0) + 1
    counts.total++
  }
  return counts
}

/**
 * 计算一致性评分
 * @param {Array} issues
 * @param {number} [totalChecks=100] - 总检查项数
 * @returns {{score: number, grade: string, passRate: number}}
 */
export function calculateConsistencyScore(issues, totalChecks = 100) {
  const { blocker, warning, info, total } = countIssuesBySeverityLevel(issues)
  // 阻断 0分，警告 扣5分，提示 扣1分
  const deduction = blocker * 100 + warning * 5 + info * 1
  const score = Math.max(0, 100 - deduction / Math.max(totalChecks, 1) * 10)
  let grade = 'F'
  if (score >= 95) grade = 'S'
  else if (score >= 85) grade = 'A'
  else if (score >= 75) grade = 'B'
  else if (score >= 60) grade = 'C'
  else if (score >= 40) grade = 'D'
  const passRate = 1 - total / Math.max(totalChecks, 1)
  return { score: Math.round(score * 10) / 10, grade, passRate }
}

/**
 * 过滤问题（按维度/严重度/状态）
 * @param {Array} issues
 * @param {Object} filters
 * @returns {Array}
 */
export function filterIssues(issues, filters = {}) {
  return issues.filter((issue) => {
    if (filters.dimension && issue.dimension !== filters.dimension) return false
    if (filters.severity && issue.severity !== filters.severity) return false
    if (filters.status && issue.status !== filters.status) return false
    return true
  })
}

/**
 * 构建一致性检查报告
 * @param {Array} issues
 * @param {Object} [context]
 * @returns {Object} 完整报告对象
 */
export function buildConsistencyReport(issues, context = {}) {
  const byDim = groupIssuesByDimension(issues)
  const bySev = groupIssuesBySeverity(issues)
  const counts = countIssuesBySeverityLevel(issues)
  const score = calculateConsistencyScore(issues, context.totalChecks ?? 100)
  return {
    project_id: context.projectId,
    chapter_num: context.chapterNum,
    timestamp: new Date().toISOString(),
    summary: {
      total_issues: counts.total,
      blocker: counts.blocker,
      warning: counts.warning,
      info: counts.info,
      score: score.score,
      grade: score.grade,
      pass_rate: score.passRate,
    },
    by_dimension: Object.fromEntries(
      Object.entries(byDim).map(([k, v]) => [k, v.length])
    ),
    issues: sortBySeverity(issues),
    grouped: {
      by_dimension: byDim,
      by_severity: bySev,
    },
  }
}

/**
 * 生成修复建议
 * @param {Object} issue
 * @returns {string}
 */
export function generateFixSuggestion(issue) {
  if (!issue) return ''
  if (issue.suggestion) return issue.suggestion
  const dim = issue.dimension
  const dimDef = CONSISTENCY_DIMENSIONS[dim]
  if (!dimDef) return '请人工检查'
  const suggestions = {
    character: {
      attribute: '检查角色属性设定，确保前后一致',
      presence: '检查角色出场逻辑，确保位置合理',
      behavior: '检查角色行为是否符合人设',
      relation: '检查角色关系是否前后一致',
    },
    world: {
      physical: '检查物理规则描述是否前后一致',
      magic: '检查魔法体系设定是否冲突',
      social: '检查社会规则是否一致',
      technology: '检查科技水平是否符合设定',
      culture: '检查文化细节是否匹配',
      geography: '检查地理描述是否一致',
      history: '检查历史事件是否冲突',
    },
    plot: {
      foreshadowing: '检查伏笔埋设与回收',
      timeline: '检查时间线顺序',
      pacing: '检查节奏控制',
      conflict: '检查冲突逻辑',
      chapter_structure: '检查章节结构',
    },
    timeline: {
      sequence: '调整事件顺序',
      span: '修正时间跨度',
      parallel: '检查并行线时序',
    },
    location: {
      description: '统一地点描述',
      distance: '修正距离设定',
      direction: '修正方位描述',
    },
    foreshadowing: {
      planting: '补埋伏笔',
      payoff: '回收伏笔',
      relation: '建立伏笔关联',
    },
  }
  const checkType = issue.checkType ?? Object.keys(dimDef.checkTypes)[0]
  return suggestions[dim]?.[checkType] ?? '请人工检查'
}

/**
 * 获取问题状态的中文标签
 * @param {string} status
 * @returns {string}
 */
export function getStatusLabel(status) {
  return STATUS_LABELS[status] ?? status
}

/**
 * 获取问题状态的颜色
 * @param {string} status
 * @returns {string}
 */
export function getStatusColor(status) {
  return STATUS_COLORS[status] ?? '#95a5a6'
}

/**
 * 判断是否所有阻断级问题已修复
 * @param {Array} issues
 * @returns {boolean}
 */
export function isAllBlockersFixed(issues) {
  const blockers = issues.filter((i) => i.severity === 'blocker')
  return blockers.every((i) => i.status === 'fixed')
}

/**
 * 生成检查摘要文本（用于 Toast）
 * @param {Array} issues
 * @returns {string}
 */
export function summarizeIssues(issues) {
  const counts = countIssuesBySeverityLevel(issues)
  const score = calculateConsistencyScore(issues)
  return `评分 ${score.score} (${score.grade}) · 阻断 ${counts.blocker} · 警告 ${counts.warning} · 提示 ${counts.info}`
}

export default {
  CONSISTENCY_DIMENSIONS,
  DIMENSION_ORDER,
  ISSUE_SEVERITY,
  ISSUE_STATUS,
  STATUS_LABELS,
  STATUS_COLORS,
}
