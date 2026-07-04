/**
 * SSE (Server-Sent Events) 流式响应辅助工具
 *
 * 为 W0-W5 五车间流水线、Agent 对话、章节生成等流式场景提供统一封装。
 * 对应调研报告 B4：W0-W5 前端无 SSE 流式响应。
 *
 * 支持的端点：
 *   - /api/pipeline/generate/stream  (五车间流水线)
 *   - /api/generate/stream           (章节生成)
 *   - /api/agent/chat/stream         (Agent 对话)
 *
 * 用法：
 *   import { streamRequest } from '../utils/apiStream'
 *
 *   await streamRequest({
 *     url: '/api/pipeline/generate/stream',
 *     body: { project_id, chapter_count: 1, genre, platform },
 *     onChunk: (data) => {
 *       if (data.stage) setCurrentStage(data.stage)
 *       if (data.content) appendContent(data.content)
 *       if (data.progress) setProgress(data.progress)
 *     },
 *     onDone: () => toast('生成完成', 'success'),
 *     onError: (err) => toast('生成失败: ' + err.message, 'error'),
 *   })
 */

/**
 * SSE 流式请求
 * @param {object} options - 请求选项
 * @param {string} options.url - 请求 URL（支持 /api/xxx 短路径）
 * @param {object} options.body - POST 请求体
 * @param {function} [options.onChunk] - 每收到一个数据块的回调 (data) => void
 * @param {function} [options.onDone] - 流结束的回调 () => void
 * @param {function} [options.onError] - 错误回调 (error) => void
 * @param {AbortSignal} [options.signal] - 可选的 AbortSignal，用于取消请求
 * @param {number} [options.timeout=0] - 超时时间 ms，0 表示不超时
 * @returns {Promise<void>}
 */
export async function streamRequest({
  url,
  body,
  onChunk,
  onDone,
  onError,
  signal,
  timeout = 0,
}) {
  let timer = null
  let timeoutController = null

  try {
    // 超时处理：如果设置了 timeout，创建独立的 AbortController
    if (timeout > 0 && !signal) {
      timeoutController = new AbortController()
      timer = setTimeout(() => timeoutController.abort(), timeout)
      signal = timeoutController.signal
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })

    if (!response.ok) {
      let errorData = null
      try {
        errorData = await response.json()
      } catch (_) { /* ignore parse errors */ }
      throw new StreamError(
        errorData?.detail || `请求失败 (${response.status})`,
        response.status,
        errorData
      )
    }

    if (!response.body) {
      throw new StreamError('响应不支持流式读取', 0, null)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data: ')) continue

        const data = trimmed.slice(6)
        if (data === '[DONE]') {
          onDone?.()
          return
        }

        try {
          const parsed = JSON.parse(data)
          onChunk?.(parsed)
        } catch (e) {
          // 非 JSON 数据，作为纯文本处理
          onChunk?.({ content: data })
        }
      }
    }

    // 处理缓冲区剩余数据
    if (buffer.trim().startsWith('data: ')) {
      const data = buffer.trim().slice(6)
      if (data && data !== '[DONE]') {
        try {
          const parsed = JSON.parse(data)
          onChunk?.(parsed)
        } catch (e) {
          onChunk?.({ content: data })
        }
      }
    }

    onDone?.()
  } catch (error) {
    if (error.name === 'AbortError') {
      onError?.(new StreamError('请求已取消', 408, null))
    } else if (error instanceof StreamError) {
      onError?.(error)
    } else {
      onError?.(new StreamError(error.message || '网络错误', 0, null))
    }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/**
 * SSE 流式错误类
 */
export class StreamError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'StreamError'
    this.status = status
    this.data = data
  }
}

/**
 * 创建可取消的流式请求
 * 返回 { promise, cancel } - promise 是请求 Promise，cancel 是取消函数
 *
 * 用法：
 *   const { promise, cancel } = createCancellableStream({...})
 *   await promise
 *   // 需要取消时
 *   cancel()
 */
export function createCancellableStream(options) {
  const controller = new AbortController()
  const promise = streamRequest({
    ...options,
    signal: controller.signal,
  })
  return {
    promise,
    cancel: () => controller.abort(),
  }
}

/**
 * 简化的流式生成调用（专为五车间流水线设计）
 * @param {object} params - Pipeline 生成参数
 * @param {object} handlers - 回调函数
 * @param {function} [handlers.onStage] - 阶段变化回调 (stage) => void
 * @param {function} [handlers.onContent] - 内容追加回调 (content) => void
 * @param {function} [handlers.onProgress] - 进度更新回调 (progress) => void
 * @param {function} [handlers.onResult] - 阶段结果回调 (result) => void
 * @param {function} [handlers.onDone] - 完成回调 () => void
 * @param {function} [handlers.onError] - 错误回调 (error) => void
 * @returns {Promise<void>}
 */
export async function streamPipelineGenerate(params, handlers = {}) {
  return streamRequest({
    url: '/api/pipeline/generate/stream',
    body: params,
    onChunk: (data) => {
      if (data.stage) handlers.onStage?.(data.stage)
      if (data.content) handlers.onContent?.(data.content)
      if (data.progress !== undefined) handlers.onProgress?.(data.progress)
      if (data.result) handlers.onResult?.(data.result)
    },
    onDone: handlers.onDone,
    onError: handlers.onError,
  })
}

/**
 * 简化的流式 Agent 对话调用
 * @param {object} params - 对话参数 { message, history, model, ... }
 * @param {object} handlers - 回调函数
 * @param {function} [handlers.onContent] - 内容追加回调 (content) => void
 * @param {function} [handlers.onReasoning] - ReAct 推理步骤回调 (step) => void
 * @param {function} [handlers.onDone] - 完成回调 () => void
 * @param {function} [handlers.onError] - 错误回调 (error) => void
 * @returns {Promise<void>}
 */
export async function streamAgentChat(params, handlers = {}) {
  return streamRequest({
    url: '/api/agent/chat/stream',
    body: params,
    onChunk: (data) => {
      if (data.content) handlers.onContent?.(data.content)
      if (data.reasoning) handlers.onReasoning?.(data.reasoning)
      if (data.done) handlers.onDone?.()
    },
    onDone: handlers.onDone,
    onError: handlers.onError,
  })
}

export default streamRequest
