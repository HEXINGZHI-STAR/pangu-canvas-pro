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
 *
 * 用法：
 *   import { streamRequest, shallowSelector, createNode, callEngine } from '../utils'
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
}
