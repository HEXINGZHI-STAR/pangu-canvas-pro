/**
 * 盘古画布 — 统一 API 客户端
 *
 * 设计理念（借鉴 React Query / SWR 模式）：
 * - 集中式 fetch 封装，统一处理 loading/error/success 三态
 * - 请求拦截：自动添加 headers、超时控制
 * - 响应拦截：统一错误格式、Toast 回调
 * - 支持取消请求（AbortController）
 */

import { API_BASE_URL } from '../constants/api.js'

const DEFAULT_TIMEOUT = 30000

/**
 * API 请求错误类
 */
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

/**
 * 核心请求方法
 * @param {string} url - 请求 URL（支持 /api/xxx 短路径或完整 URL）
 * @param {object} options - fetch options
 * @param {number} timeout - 超时时间 ms
 * @returns {Promise<any>} - 解析后的 JSON 数据
 */
export async function apiRequest(url, options = {}, timeout = DEFAULT_TIMEOUT) {
  const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)

  const defaultHeaders = {
    'Content-Type': 'application/json',
  }

  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      signal: controller.signal,
    })

    clearTimeout(timer)

    if (!response.ok) {
      let errorData = null
      try {
        errorData = await response.json()
      } catch (_) { /* ignore parse errors */ }

      const message = errorData?.detail || `请求失败 (${response.status})`
      throw new ApiError(message, response.status, errorData)
    }

    // 处理 204 No Content
    if (response.status === 204) return null

    return await response.json()
  } catch (error) {
    clearTimeout(timer)

    if (error.name === 'AbortError') {
      throw new ApiError('请求超时', 408, null)
    }

    if (error instanceof ApiError) throw error

    throw new ApiError(error.message || '网络错误', 0, null)
  }
}

/**
 * 便捷方法
 */
export const api = {
  get: (url, params, options) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : ''
    return apiRequest(`${url}${query}`, { method: 'GET', ...options })
  },

  post: (url, data, options) =>
    apiRequest(url, {
      method: 'POST',
      body: data !== undefined ? JSON.stringify(data) : undefined,
      ...options,
    }),

  put: (url, data, options) =>
    apiRequest(url, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options,
    }),

  delete: (url, options) =>
    apiRequest(url, { method: 'DELETE', ...options }),
}

export default api
