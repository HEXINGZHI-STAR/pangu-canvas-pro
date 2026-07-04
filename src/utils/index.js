/**
 * 工具函数统一导出（Barrel File）
 *
 * 将分散在 src/utils/ 下的工具函数统一导出，
 * 其他组件只需 `import { ... } from '../utils'` 即可使用。
 *
 * 包含的工具：
 *   - apiStream: SSE 流式响应
 *   - storeHelpers: Zustand 辅助
 *   - canvasHelpers: 画布节点操作
 *   - engineHelpers: 引擎调用
 *   - qualityHelpers: QualityGate 前端辅助（5步门禁）
 *   - promptHelpers: PromptBuilder 前端辅助（17层注入链）
 *
 * 用法：
 *   import { streamRequest, shallowSelector, createNode, callEngine } from '../utils'
 *   import { QUALITY_STEPS, PROMPT_LAYERS } from '../utils'
 *
 *   // 或按需导入具体模块
 *   import { streamPipelineGenerate } from '../utils/apiStream'
 */

// SSE 流式响应工具
export {
  streamRequest,
  createCancellableStream,
  streamPipelineGenerate,
  streamAgentChat,
  StreamError,
} from './apiStream'

// Zustand 状态管理辅助
export {
  shallowSelector,
  createPersistConfig,
  migrateLegacyKey,
  batchMigrateLegacyKeys,
  getAction,
  compatSetter,
} from './storeHelpers'

// 画布节点操作辅助
export {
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
} from './canvasHelpers'

// 引擎面板调用辅助
export {
  ENGINE_REGISTRY,
  getEngineEndpoint,
  callEngine,
  getEngineData,
  callEngineCached,
  clearEngineCache,
  getEngineIds,
  getEngineInfo,
} from './engineHelpers'

// QualityGate 前端辅助（5步门禁展示）
export {
  QUALITY_STEPS,
  STEP_ORDER,
  STEP_STATUS,
  STATUS_COLORS,
  STATUS_LABELS,
  STATUS_ICONS,
  SEVERITY_LEVELS,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  SEVERITY_PRIORITY,
  getStepStatusColor,
  getStepName,
  getStepDescription,
  formatQualityScore,
  getQualityGrade,
  calculateProgress,
  extractIssues,
  groupIssuesByStep,
  countIssuesBySeverity,
  isGatePassed,
  analyzeQualityTrend,
  summarizeStepResults,
  getNextStepAdvice,
} from './qualityHelpers'

// PromptBuilder 前端辅助（17层注入链展示）
export {
  PROMPT_LAYERS,
  LAYER_ORDER,
  LAYER_CATEGORIES,
  CATEGORY_LABEL as PROMPT_CATEGORY_LABEL,
  STAGE_LAYER_PRESETS,
  getLayerName,
  getLayerDescription,
  getLayerCategory,
  canDisableLayer,
  getEnabledLayersForStage,
  applyStagePreset,
  estimateTokens,
  estimateCharCount,
  validateLayerStates,
  groupLayersByCategory,
  buildLayerPreview,
  summarizeStagePreset,
  toggleLayer,
  batchToggleLayers,
  resetToStagePreset,
} from './promptHelpers'

// 三层记忆系统前端辅助
export {
  MEMORY_LAYERS,
  MEMORY_LAYER_ORDER,
  MEMORY_ENTRY_TYPES,
  IMPORTANCE_LEVELS,
  getMemoryLayer,
  getMemoryLayerName,
  getMemoryLayerColor,
  calculateTokenBudget as calculateMemoryTokenBudget,
  formatMemoryEntry,
  sortByImportance,
  groupByLayer,
  groupByType,
  filterByImportance,
  getEntryLayer,
  estimateEntriesTokens,
  trimToTokenBudget,
  buildRetrievalQuery,
  summarizeMemory,
  buildMemoryPromptSection,
} from './memoryHelpers'

// 仿写功能前端辅助
export {
  IMITATION_TASK_TYPES,
  STYLE_DIMENSIONS,
  SIMILARITY_LEVELS,
  getImitationTaskType,
  getImitationTaskName,
  validateImitationParams,
  calculateStyleSimilarity,
  getSimilarityLevel,
  calculateWeightedSimilarity,
  rankBooksBySimilarity,
  buildImitationTask,
  formatStyleProfile,
  compareStyleProfiles,
  generateImitationSuggestions,
} from './imitationHelpers'

// 一致性检查前端辅助
export {
  CONSISTENCY_DIMENSIONS,
  DIMENSION_ORDER,
  ISSUE_SEVERITY,
  ISSUE_STATUS,
  STATUS_LABELS as CONSISTENCY_STATUS_LABELS,
  STATUS_COLORS as CONSISTENCY_STATUS_COLORS,
  getDimension,
  getDimensionName,
  getDimensionIcon,
  formatIssue,
  groupIssuesByDimension,
  groupIssuesBySeverity,
  sortBySeverity,
  countIssuesByDimension,
  countIssuesBySeverityLevel,
  calculateConsistencyScore,
  filterIssues,
  buildConsistencyReport,
  generateFixSuggestion,
  getStatusLabel,
  getStatusColor,
  isAllBlockersFixed,
  summarizeIssues,
} from './consistencyHelpers'

// 布局算法（原有，重新导出方便统一引用）
export {
  getLayoutedElements,
  buildMindMapFromBook,
  buildSimpleMindMap,
} from './layout'

export default {
  // apiStream
  streamRequest,
  createCancellableStream,
  streamPipelineGenerate,
  streamAgentChat,
  // storeHelpers
  shallowSelector,
  createPersistConfig,
  migrateLegacyKey,
  getAction,
  compatSetter,
  // canvasHelpers
  createNode,
  updateNodeData,
  deleteNode,
  topologicalSort,
  getExecutableNodes,
  exportCanvas,
  importCanvas,
  getCanvasStats,
  // engineHelpers
  ENGINE_REGISTRY,
  callEngine,
  callEngineCached,
  getEngineInfo,
  // qualityHelpers
  QUALITY_STEPS,
  PROMPT_LAYERS,
  getQualityGrade,
  estimateTokens,
}
