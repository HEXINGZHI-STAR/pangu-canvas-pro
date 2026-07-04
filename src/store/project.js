import { create } from 'zustand'
import { API_ENDPOINTS } from '../constants/api'

export const useProjectStore = create((set, get) => ({
  projects: [],
  currentProject: null,
  projectChapters: [],
  loading: false,

  // 世界观数据（与 CodexPanel 同步）
  worldCodex: {
    characters: [],
    locations: [],
    events: [],
    relationships: [],
    lore: [],
  },

  loadProjects: async () => {
    set({ loading: true })
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects`)
      const data = await res.json()
      set({ projects: data.projects || [], loading: false })
    } catch (error) {
      console.error('加载项目失败:', error)
      set({ loading: false })
    }
  },

  createProject: async (projectData) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectData),
      })
      const data = await res.json()
      if (data.id) {
        await get().loadProjects()
      }
      return data
    } catch (error) {
      console.error('创建项目失败:', error)
      throw error
    }
  },

  selectProject: async (projectId) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects/${projectId}`)
      const data = await res.json()
      set({ currentProject: data })
      await get().loadProjectChapters(projectId)
      return data
    } catch (error) {
      console.error('加载项目失败:', error)
      throw error
    }
  },

  loadProjectChapters: async (projectId) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects/${projectId}/chapters`)
      const data = await res.json()
      set({ projectChapters: data.chapters || [] })
    } catch (error) {
      console.error('加载项目章节失败:', error)
    }
  },

  createChapter: async (projectId, chapterData) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects/${projectId}/chapters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chapterData),
      })
      const data = await res.json()
      if (data.id) {
        await get().loadProjectChapters(projectId)
      }
      return data
    } catch (error) {
      console.error('创建章节失败:', error)
      throw error
    }
  },

  updateChapter: async (projectId, chapterId, chapterData) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects/${projectId}/chapters/${chapterId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chapterData),
      })
      const data = await res.json()
      return data
    } catch (error) {
      console.error('更新章节失败:', error)
      throw error
    }
  },

  loadChapterContent: async (projectId, chapterId) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.BASE_URL}/api/projects/${projectId}/chapters/${chapterId}`)
      const data = await res.json()
      return data
    } catch (error) {
      console.error('加载章节内容失败:', error)
      throw error
    }
  },

  // 导入世界观数据到当前项目（去重：按 name 去重）
  importCodexData: ({ projectId, characters, locations, events, relationships }) => {
    if (!projectId) return

    set((state) => {
      const existingChars = state.worldCodex?.characters || []
      const existingLocs = state.worldCodex?.locations || []
      const existingEvts = state.worldCodex?.events || []
      const existingRels = state.worldCodex?.relationships || []

      const newChars = (characters || []).filter(
        c => !existingChars.some(ec => ec.name === c.name)
      )
      const newLocs = (locations || []).filter(
        l => !existingLocs.some(el => el.name === l.name)
      )
      const newEvts = (events || []).filter(
        e => !existingEvts.some(ee => ee.name === e.name)
      )
      const newRels = (relationships || []).filter(
        r => !existingRels.some(er =>
          er.source === r.source && er.target === r.target && er.type === r.type
        )
      )

      return {
        worldCodex: {
          characters: [...existingChars, ...newChars],
          locations: [...existingLocs, ...newLocs],
          events: [...existingEvts, ...newEvts],
          relationships: [...existingRels, ...newRels],
          lore: state.worldCodex?.lore || [],
        }
      }
    })

    // 持久化到 localStorage（可选，后续可对接后端）
    try {
      const { worldCodex } = get()
      localStorage.setItem(`project_${projectId}_worldCodex`, JSON.stringify(worldCodex))
    } catch (e) {
      console.error('持久化世界观失败:', e)
    }
  },

  // 兼容 AppFull 的状态
  selectedProjectId: null,

  setProjects: (updater) => set((state) => ({
    projects: typeof updater === 'function' ? updater(state.projects) : updater
  })),
  setSelectedProjectId: (id) => set({ selectedProjectId: id }),
  setCurrentProject: (project) => set({ currentProject: project }),
}))
