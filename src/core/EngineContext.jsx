/**
 * 盘古画布 — 引擎上下文（跨面板数据共享）
 *
 * 解决问题：之前每个面板的 API 结果只在本面板内使用，无法跨面板共享。
 * 例如：QualityPanel 的评分结果可以被 PromptOptimizerPanel 自动引用。
 *
 * 借鉴 Redux/Context 模式：
 * - SharedEngineProvider 包裹 WriterView
 * - 面板通过 useSharedEngineData() 读写共享数据
 * - 支持订阅特定引擎的结果更新
 */
import React, { createContext, useContext, useReducer, useCallback } from 'react'

const EngineContext = createContext(null)

/**
 * 共享数据 reducer
 * state = { engineId: { result, timestamp, chapterNum } }
 */
function engineDataReducer(state, action) {
  switch (action.type) {
    case 'SET_RESULT':
      return {
        ...state,
        [action.engineId]: {
          result: action.result,
          timestamp: Date.now(),
          chapterNum: action.chapterNum || 1,
        },
      }
    case 'CLEAR_ALL':
      return {}
    case 'CLEAR_ENGINE':
      const newState = { ...state }
      delete newState[action.engineId]
      return newState
    default:
      return state
  }
}

export function SharedEngineProvider({ children }) {
  const [sharedData, dispatch] = useReducer(engineDataReducer, {})

  const setEngineResult = useCallback((engineId, result, chapterNum) => {
    dispatch({ type: 'SET_RESULT', engineId, result, chapterNum })
  }, [])

  const clearAll = useCallback(() => {
    dispatch({ type: 'CLEAR_ALL' })
  }, [])

  const clearEngine = useCallback((engineId) => {
    dispatch({ type: 'CLEAR_ENGINE', engineId })
  }, [])

  return (
    <EngineContext.Provider value={{ sharedData, setEngineResult, clearAll, clearEngine }}>
      {children}
    </EngineContext.Provider>
  )
}

/**
 * 获取共享引擎数据
 * @param {string} [engineId] - 可选，订阅特定引擎的结果
 */
export function useSharedEngineData(engineId) {
  const ctx = useContext(EngineContext)
  if (!ctx) {
    throw new Error('useSharedEngineData must be used within SharedEngineProvider')
  }

  // 获取特定引擎的最新结果
  const engineData = engineId ? ctx.sharedData[engineId] : null

  // 获取所有引擎的最近结果（用于汇总面板）
  const allResults = {}
  for (const [eid, data] of Object.entries(ctx.sharedData)) {
    allResults[eid] = data.result
  }

  return {
    engineData,
    allResults,
    setEngineResult: ctx.setEngineResult,
    clearAll: ctx.clearAll,
    clearEngine: ctx.clearEngine,
  }
}

export default EngineContext
