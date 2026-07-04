/**
 * 盘古画布 — 引擎面板通用 Hook
 *
 * 将 19 个面板组件中完全重复的 loading/error/result 三态管理、
 * API 调用、Toast 通知等逻辑提取为单一可复用 Hook。
 *
 * 每个面板只需：
 *   const { result, loading, error, run } = useEnginePanel(endpoint, { toast, chapterContent })
 *
 * 而不需要手动管理 useState、fetch、try/catch。
 */

import { useState, useCallback } from 'react'
import { api } from '../api/client.js'

/**
 * @param {string} endpoint - API 端点路径（如 /api/engine/quality/judge）
 * @param {object} options
 * @param {function} [options.toast] - Toast 通知函数 (message, type)
 * @param {object} [options.defaultBody={}] - 默认请求体参数
 * @param {function} [options.beforeRun] - 运行前回调（可修改 body）
 * @param {function} [options.onSuccess] - 成功回调
 * @param {function} [options.onError] - 错误回调
 * @returns {{ result: any, loading: boolean, error: string|null, run: function, reset: function }}
 */
export function useEnginePanel(endpoint, options = {}) {
  const {
    toast,
    defaultBody = {},
    beforeRun,
    onSuccess,
    onError,
  } = options

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const run = useCallback(async (overrideBody = {}) => {
    setLoading(true)
    setError(null)

    let body = { ...defaultBody, ...overrideBody }

    if (beforeRun) {
      body = await beforeRun(body)
    }

    try {
      const data = await api.post(endpoint, body)
      setResult(data)
      toast?.('执行成功', 'success')
      onSuccess?.(data)
      return data
    } catch (err) {
      const msg = err.message || '请求失败'
      setError(msg)
      toast?.(msg, 'error')
      onError?.(err)
      return null
    } finally {
      setLoading(false)
    }
  }, [endpoint, defaultBody, beforeRun, onSuccess, onError, toast])

  const runGet = useCallback(async (params = {}) => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.get(endpoint, params)
      setResult(data)
      onSuccess?.(data)
      return data
    } catch (err) {
      const msg = err.message || '请求失败'
      setError(msg)
      toast?.(msg, 'error')
      onError?.(err)
      return null
    } finally {
      setLoading(false)
    }
  }, [endpoint, onSuccess, onError, toast])

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
    setLoading(false)
  }, [])

  return { result, loading, error, run, runGet, reset }
}

export default useEnginePanel
