/**
 * Zustand 状态管理辅助工具
 *
 * 为 Store 改造提供统一辅助函数，对应调研报告 P1/P9：
 *   - shallow 比较避免过度订阅
 *   - persist 配置工厂统一持久化策略
 *   - localStorage 迁移工具
 *
 * 用法：
 *   import { shallowSelector, createPersistConfig, migrateLegacyKey } from '../utils/storeHelpers'
 */

import { useShallow } from 'zustand/react/shallow'

/**
 * 浅比较选择器（避免对象/数组每次创建新引用导致重渲染）
 *
 * 用法：
 *   const { characters, locations } = useBookStore(
 *     shallowSelector(state => ({
 *       characters: state.worldCodex.characters,
 *       locations: state.worldCodex.locations,
 *     }))
 *   )
 *
 * @param {function} selector - 状态选择器函数
 * @returns {any} - 选择器结果（带 shallow 比较）
 */
export function shallowSelector(selector) {
  return useShallow(selector)
}

/**
 * 创建 persist 配置（统一持久化策略）
 *
 * 用法：
 *   import { persist } from 'zustand/middleware'
 *   import { createPersistConfig } from '../utils/storeHelpers'
 *
 *   export const useWriterStore = create(persist(
 *     (set, get) => ({...}),
 *     createPersistConfig('pangu_writer', ['dailyStats', 'writingStreak'], 1)
 *   ))
 *
 * @param {string} name - localStorage key
 * @param {string[]} persistKeys - 需要持久化的字段名列表
 * @param {number} [version=1] - 数据版本号
 * @returns {object} - persist 配置对象
 */
export function createPersistConfig(name, persistKeys, version = 1) {
  return {
    name,
    version,
    partialize: (state) => {
      const persisted = {}
      for (const key of persistKeys) {
        if (key in state) {
          persisted[key] = state[key]
        }
      }
      return persisted
    },
  }
}

/**
 * 迁移旧的 localStorage key 到新的 persist 格式
 *
 * 用于从手动 localStorage 迁移到 zustand persist 时保留用户数据。
 *
 * 用法：
 *   migrateLegacyKey('pangu_writing_stats_v4', 'pangu_writer', (old) => ({
 *     dailyStats: old,
 *   }))
 *
 * @param {string} legacyKey - 旧的 localStorage key
 * @param {string} newKey - 新的 localStorage key（zustand persist 格式）
 * @param {function} transform - 数据转换函数 (oldData) => newData
 */
export function migrateLegacyKey(legacyKey, newKey, transform) {
  try {
    const legacyRaw = localStorage.getItem(legacyKey)
    const newRaw = localStorage.getItem(newKey)

    // 如果新 key 已有数据，不迁移
    if (newRaw) return

    // 如果旧 key 无数据，不迁移
    if (!legacyRaw) return

    const legacyData = JSON.parse(legacyRaw)
    const newData = transform(legacyData)

    // zustand persist 格式：{ state: {...}, version: 1 }
    localStorage.setItem(newKey, JSON.stringify({
      state: newData,
      version: 1,
    }))

    // 保留旧 key 作为备份（不删除，由调用方决定）
    console.info(`[storeHelpers] 迁移 ${legacyKey} → ${newKey} 成功`)
  } catch (e) {
    console.warn(`[storeHelpers] 迁移 ${legacyKey} 失败:`, e)
  }
}

/**
 * 批量迁移多个旧 key
 *
 * 用法：
 *   batchMigrateLegacyKeys([
 *     { from: 'pangu_writing_stats_v4', to: 'pangu_writer', transform: (old) => ({ dailyStats: old }) },
 *     { from: 'pangu_writing_streak_v4', to: 'pangu_writer', transform: (old) => ({ writingStreak: old }) },
 *   ])
 *
 * @param {Array<{from: string, to: string, transform: function}>} migrations
 */
export function batchMigrateLegacyKeys(migrations) {
  for (const { from, to, transform } of migrations) {
    migrateLegacyKey(from, to, transform)
  }
}

/**
 * 安全获取 store 的 action 函数（无需订阅）
 *
 * 避免 AppFull.jsx 等组件过度订阅 action 函数。
 * action 函数引用稳定，可直接通过 getState() 获取。
 *
 * 用法：
 *   const setProjects = getAction(useProjectStore, 'setProjects')
 *   setProjects(newProjects)
 *
 * @param {object} store - Zustand store（useXxxStore）
 * @param {string} actionName - action 函数名
 * @returns {function} - action 函数
 */
export function getAction(store, actionName) {
  return store.getState()[actionName]
}

/**
 * 创建安全的 setState 包装（兼容函数和值两种写法）
 *
 * 对应 AppFull.jsx 中 setProjects/setWritingContent 等的兼容写法。
 *
 * 用法：
 *   setProjects: compatSetter(set, 'projects'),
 *
 * @param {function} set - Zustand 的 set 函数
 * @param {string} key - 状态字段名
 * @returns {function} - 兼容函数和值的 setter
 */
export function compatSetter(set, key) {
  return (updater) => set((state) => ({
    [key]: typeof updater === 'function' ? updater(state[key]) : updater
  }))
}

export default {
  shallowSelector,
  createPersistConfig,
  migrateLegacyKey,
  batchMigrateLegacyKeys,
  getAction,
  compatSetter,
}
