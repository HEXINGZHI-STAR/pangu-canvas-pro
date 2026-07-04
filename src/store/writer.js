import { create } from 'zustand'
import { API_ENDPOINTS } from '../constants/api'

const WRITING_STATS_KEY = 'pangu_writing_stats_v4'
const WRITING_STREAK_KEY = 'pangu_writing_streak_v4'
const RECENT_ACTIVITIES_KEY = 'pangu_recent_activities_v4'

export function getTodayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const useWriterStore = create((set, get) => ({
  writingContent: '',
  writingLoading: false,
  writingResult: null,
  currentStage: 'W2',

  pipelineStatus: null,

  // workflow 状态
  workflowStage: 0,
  workflowResults: [],
  workflowLoading: false,

  // 写作统计
  dailyStats: {},
  writingStreak: { count: 0, lastDate: null },
  lastTrackedWordCount: 0,
  recentActivities: [],

  loadWritingStats: () => {
    try {
      const statsRaw = localStorage.getItem(WRITING_STATS_KEY)
      const streakRaw = localStorage.getItem(WRITING_STREAK_KEY)
      const activitiesRaw = localStorage.getItem(RECENT_ACTIVITIES_KEY)
      const dailyStats = statsRaw ? JSON.parse(statsRaw) : {}
      const writingStreak = streakRaw ? JSON.parse(streakRaw) : { count: 0, lastDate: null }
      const recentActivities = activitiesRaw ? JSON.parse(activitiesRaw) : []
      set({ dailyStats, writingStreak, recentActivities })
    } catch (error) {
      console.error('加载写作统计失败:', error)
      set({ dailyStats: {}, writingStreak: { count: 0, lastDate: null }, recentActivities: [] })
    }
  },

  saveWritingStats: () => {
    try {
      const { dailyStats, writingStreak, recentActivities } = get()
      localStorage.setItem(WRITING_STATS_KEY, JSON.stringify(dailyStats))
      localStorage.setItem(WRITING_STREAK_KEY, JSON.stringify(writingStreak))
      localStorage.setItem(RECENT_ACTIVITIES_KEY, JSON.stringify(recentActivities))
    } catch (error) {
      console.error('保存写作统计失败:', error)
    }
  },

  trackWordCount: (content) => {
    const todayKey = getTodayKey()
    const currentWords = (content || '').replace(/\s/g, '').length
    const { dailyStats, lastTrackedWordCount } = get()
    const prevWords = lastTrackedWordCount || 0
    const delta = Math.max(0, currentWords - prevWords)

    if (delta > 0) {
      const todayStats = dailyStats[todayKey] || { words: 0, minutes: 0, chapterCount: 0 }
      const newDailyStats = {
        ...dailyStats,
        [todayKey]: {
          ...todayStats,
          words: todayStats.words + delta
        }
      }
      set({ dailyStats: newDailyStats, lastTrackedWordCount: currentWords })
      get().saveWritingStats()
      get().updateWritingStreak()
    } else {
      set({ lastTrackedWordCount: currentWords })
    }
  },

  updateDailyStats: (words, minutes) => {
    const todayKey = getTodayKey()
    const { dailyStats } = get()
    const todayStats = dailyStats[todayKey] || { words: 0, minutes: 0, chapterCount: 0 }

    const newDailyStats = {
      ...dailyStats,
      [todayKey]: {
        words: words !== null && words !== undefined ? Math.max(words, todayStats.words) : todayStats.words,
        minutes: minutes !== null && minutes !== undefined ? Math.max(minutes, todayStats.minutes) : todayStats.minutes,
        chapterCount: todayStats.chapterCount || 0
      }
    }
    set({ dailyStats: newDailyStats })
    get().saveWritingStats()
    get().updateWritingStreak()
  },

  updateWritingStreak: () => {
    const todayKey = getTodayKey()
    const { dailyStats, writingStreak } = get()
    const todayStats = dailyStats[todayKey]

    if (!todayStats || todayStats.words === 0) return
    if (writingStreak.lastDate === todayKey) return

    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`

    let newCount = 1
    if (writingStreak.lastDate === yesterdayKey) {
      newCount = writingStreak.count + 1
    }

    const newStreak = { count: newCount, lastDate: todayKey }
    set({ writingStreak: newStreak })
    get().saveWritingStats()
  },

  getTodayStats: () => {
    const todayKey = getTodayKey()
    const { dailyStats } = get()
    return dailyStats[todayKey] || { words: 0, minutes: 0, chapterCount: 0 }
  },

  setLastTrackedWordCount: (count) => set({ lastTrackedWordCount: count }),

  addActivity: (activity) => {
    const { recentActivities } = get()
    const newActivity = {
      ...activity,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      time: new Date().toISOString()
    }
    const newActivities = [newActivity, ...recentActivities].slice(0, 50)
    set({ recentActivities: newActivities })
    try {
      localStorage.setItem(RECENT_ACTIVITIES_KEY, JSON.stringify(newActivities))
    } catch {}
  },

  generateWithPipeline: async (params) => {
    set({ writingLoading: true, writingResult: null })
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/pipeline/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      })
      const data = await res.json()
      set({ writingResult: data, writingLoading: false })
      return data
    } catch (error) {
      console.error('生成失败:', error)
      set({ writingLoading: false })
      throw error
    }
  },

  loadPipelineStatus: async () => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/pipeline/status`)
      const data = await res.json()
      set({ pipelineStatus: data })
      return data
    } catch (error) {
      console.error('加载Pipeline状态失败:', error)
    }
  },

  setCurrentStage: (stage) => set({ currentStage: stage }),

  clearResult: () => set({ writingResult: null }),

  // AppFull 兼容 setter
  setWritingContent: (updater) => set((state) => ({
    writingContent: typeof updater === 'function' ? updater(state.writingContent) : updater
  })),
  setWritingLoading: (loading) => set({ writingLoading: loading }),
  setWritingResult: (result) => set({ writingResult: result }),
  setWorkflowStage: (stage) => set({ workflowStage: stage }),
  setWorkflowResults: (updater) => set((state) => ({
    workflowResults: typeof updater === 'function' ? updater(state.workflowResults) : updater
  })),
  setWorkflowLoading: (loading) => set({ workflowLoading: loading }),
}))
