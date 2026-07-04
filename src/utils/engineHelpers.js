/**
 * 引擎面板通用辅助函数（非 Hook 版）
 *
 * 与 src/hooks/engine.js 的 useEnginePanel 互补：
 *   - useEnginePanel 是 Hook，用于组件内三态管理
 *   - engineHelpers 是纯函数，用于 Store action 或工具函数
 *
 * 对应调研报告 B5：22 个引擎面板接入。
 *
 * 用法：
 *   import { callEngine, getEngineEndpoint, ENGINE_REGISTRY } from '../utils/engineHelpers'
 *
 *   // 在 Store action 中调用
 *   const result = await callEngine('quality', 'judge', { text, chapter_num: 1 })
 *
 *   // 获取端点路径
 *   const endpoint = getEngineEndpoint('consistency', 'check')
 */

import { api } from '../api/client.js'
import { API_ENDPOINTS } from '../constants/api.js'

/**
 * 引擎注册表（22 个引擎）
 * 端点前缀对应 API_ENDPOINTS 中的 ENGINE_* 常量
 */
export const ENGINE_REGISTRY = {
  quality: {
    name: '质量评判',
    endpoint: API_ENDPOINTS.ENGINE_QUALITY_JUDGE,
    actions: { judge: 'POST' },
  },
  w2: {
    name: 'W2 增强',
    endpoint: API_ENDPOINTS.ENGINE_W2_GENRES,
    actions: {
      genres: 'GET',
      enhance: 'POST',
    },
  },
  proofread: {
    name: '校对',
    endpoint: API_ENDPOINTS.ENGINE_PROOFREAD,
    actions: { run: 'POST' },
  },
  character: {
    name: '角色增强',
    endpoint: API_ENDPOINTS.ENGINE_CHARACTER_SENSORY,
    actions: {
      sensory: 'POST',
      enhance: 'POST',
    },
  },
  consistency: {
    name: '一致性检查',
    endpoint: API_ENDPOINTS.ENGINE_CONSISTENCY_CHECK,
    actions: { check: 'POST' },
  },
  taste: {
    name: '品味评分',
    endpoint: API_ENDPOINTS.ENGINE_TASTE_RULES,
    actions: {
      rules: 'GET',
      score: 'POST',
    },
  },
  terminology: {
    name: '术语管理',
    endpoint: API_ENDPOINTS.ENGINE_TERM_REGISTER,
    actions: {
      register: 'POST',
      check: 'POST',
      dict: 'GET',
      reset: 'POST',
    },
  },
  context: {
    name: '上下文路由',
    endpoint: API_ENDPOINTS.ENGINE_CONTEXT_ROUTE,
    actions: { route: 'POST' },
  },
  prompt: {
    name: 'Prompt 优化',
    endpoint: API_ENDPOINTS.ENGINE_PROMPT_OPTIMIZE,
    actions: {
      optimize: 'POST',
      constraints: 'GET',
      reset: 'POST',
    },
  },
  narrative: {
    name: '叙事分析',
    endpoint: API_ENDPOINTS.ENGINE_NARRATIVE_ANALYZE,
    actions: {
      analyze: 'POST',
      character: 'POST',
    },
  },
  plot: {
    name: '情节工具',
    endpoint: API_ENDPOINTS.ENGINE_PLOT_TENSION,
    actions: {
      tension: 'POST',
      reversal: 'POST',
      branches: 'GET',
    },
  },
  gate: {
    name: '门禁运行',
    endpoint: API_ENDPOINTS.ENGINE_GATE_RUN,
    actions: { run: 'POST' },
  },
  audit: {
    name: '审计',
    endpoint: API_ENDPOINTS.ENGINE_AUDIT_DETERMINISTIC,
    actions: {
      deterministic: 'POST',
      full: 'POST',
    },
  },
  model: {
    name: '模型分析',
    endpoint: API_ENDPOINTS.ENGINE_MODEL_ANALYZE,
    actions: { analyze: 'POST' },
  },
  token: {
    name: 'Token 压缩',
    endpoint: API_ENDPOINTS.ENGINE_TOKEN_COMPRESS,
    actions: {
      compress: 'POST',
      estimate: 'POST',
    },
  },
  fingerprint: {
    name: '风格指纹',
    endpoint: API_ENDPOINTS.ENGINE_FINGERPRINT_LEARN,
    actions: {
      learn: 'POST',
      rules: 'GET',
      reset: 'POST',
    },
  },
  intrigue: {
    name: '阴谋网络',
    endpoint: API_ENDPOINTS.ENGINE_INTRIGUE_ADD_PLAYER,
    actions: {
      addPlayer: 'POST',
      relation: 'POST',
      clue: 'POST',
      network: 'GET',
      generate: 'POST',
    },
  },
  drama: {
    name: '剧本转换',
    endpoint: API_ENDPOINTS.ENGINE_DRAMA_CONVERT,
    actions: {
      convert: 'POST',
      split: 'POST',
    },
  },
  bridge: {
    name: '桥段构建',
    endpoint: API_ENDPOINTS.ENGINE_BRIDGE_BUILD,
    actions: { build: 'POST' },
  },
  pipeline: {
    name: '流水线运行',
    endpoint: API_ENDPOINTS.PIPELINE_RUN,
    actions: { run: 'POST' },
  },
}

/**
 * 获取引擎端点
 * @param {string} engineId - 引擎 ID（如 'quality'）
 * @param {string} [action] - 动作名（如 'judge'），可选
 * @returns {string} - 端点路径
 */
export function getEngineEndpoint(engineId, action) {
  const engine = ENGINE_REGISTRY[engineId]
  if (!engine) {
    console.warn(`[engineHelpers] 未知引擎: ${engineId}`)
    return ''
  }
  // 大部分引擎的端点已经是完整路径，action 仅用于校验
  if (action && engine.actions && !(action in engine.actions)) {
    console.warn(`[engineHelpers] 引擎 ${engineId} 不支持动作: ${action}`)
  }
  return engine.endpoint
}

/**
 * 调用引擎（POST）
 * @param {string} engineId - 引擎 ID
 * @param {string} [action] - 动作名（用于校验）
 * @param {object} [body={}] - 请求体
 * @returns {Promise<object>} - 响应数据
 */
export async function callEngine(engineId, action, body = {}) {
  const endpoint = getEngineEndpoint(engineId, action)
  if (!endpoint) {
    throw new Error(`引擎 ${engineId} 端点未配置`)
  }
  return api.post(endpoint, body)
}

/**
 * 调用引擎（GET）
 * @param {string} engineId - 引擎 ID
 * @param {string} [action] - 动作名
 * @param {object} [params={}] - 查询参数
 * @returns {Promise<object>}
 */
export async function getEngineData(engineId, action, params = {}) {
  const endpoint = getEngineEndpoint(engineId, action)
  if (!endpoint) {
    throw new Error(`引擎 ${engineId} 端点未配置`)
  }
  return api.get(endpoint, params)
}

/**
 * 引擎结果缓存（简单 LRU，5 分钟 TTL）
 * 用于避免重复调用昂贵的引擎
 */
const _engineCache = new Map()
const CACHE_TTL = 5 * 60 * 1000  // 5 分钟
const CACHE_MAX = 100

function _getCacheKey(engineId, action, body) {
  return `${engineId}:${action}:${JSON.stringify(body)}`
}

/**
 * 调用引擎（带缓存）
 * @param {string} engineId
 * @param {string} action
 * @param {object} [body={}]
 * @param {object} [options] - { ttl: number, forceRefresh: boolean }
 * @returns {Promise<object>}
 */
export async function callEngineCached(engineId, action, body = {}, options = {}) {
  const { ttl = CACHE_TTL, forceRefresh = false } = options
  const key = _getCacheKey(engineId, action, body)

  if (!forceRefresh && _engineCache.has(key)) {
    const cached = _engineCache.get(key)
    if (Date.now() - cached.timestamp < ttl) {
      return cached.data
    }
    _engineCache.delete(key)
  }

  const data = await callEngine(engineId, action, body)

  // LRU 淘汰
  if (_engineCache.size >= CACHE_MAX) {
    const oldestKey = _engineCache.keys().next().value
    _engineCache.delete(oldestKey)
  }

  _engineCache.set(key, { data, timestamp: Date.now() })
  return data
}

/**
 * 清除引擎缓存
 * @param {string} [engineId] - 指定引擎 ID，不传则清除全部
 */
export function clearEngineCache(engineId) {
  if (!engineId) {
    _engineCache.clear()
    return
  }
  for (const key of _engineCache.keys()) {
    if (key.startsWith(`${engineId}:`)) {
      _engineCache.delete(key)
    }
  }
}

/**
 * 获取所有引擎 ID
 * @returns {string[]}
 */
export function getEngineIds() {
  return Object.keys(ENGINE_REGISTRY)
}

/**
 * 获取引擎信息
 * @param {string} engineId
 * @returns {object|null}
 */
export function getEngineInfo(engineId) {
  return ENGINE_REGISTRY[engineId] || null
}

export default {
  ENGINE_REGISTRY,
  getEngineEndpoint,
  callEngine,
  getEngineData,
  callEngineCached,
  clearEngineCache,
  getEngineIds,
  getEngineInfo,
}
