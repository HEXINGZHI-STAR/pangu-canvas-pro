import { create } from 'zustand'
import { API_ENDPOINTS } from '../constants/api'

export const useBookStore = create((set, get) => ({
  books: [],
  selectedBook: null,
  chapters: [],
  currentChapter: null,
  loading: false,
  error: null,
  totalBooks: 0,
  currentPage: 1,
  hasMore: true,

  worldCodex: {
    characters: [],
    locations: [],
    relationships: [],
    events: [],
    lore: [],
  },
  worldCodexLoading: false,
  worldCodexTab: 'characters',

  loadBooks: async (page = 1, limit = 50, genre = null, search = null) => {
    set({ loading: true, error: null })
    try {
      const params = new URLSearchParams({
        page,
        limit,
      })
      if (genre && genre !== 'all') params.append('genre', genre)
      if (search) params.append('search', search)

      const res = await fetch(`${API_ENDPOINTS.STYLE_BOOKS}?${params.toString()}`)
      const data = await res.json()

      if (page === 1) {
        set({ 
          books: data.books || data.data || [], 
          totalBooks: data.total || 0,
          currentPage: page,
          hasMore: (data.books || data.data || []).length >= limit,
          loading: false 
        })
      } else {
        set(state => ({ 
          books: [...state.books, ...(data.books || data.data || [])],
          currentPage: page,
          hasMore: (data.books || data.data || []).length >= limit,
          loading: false 
        }))
      }
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  loadMoreBooks: async () => {
    const { currentPage, hasMore, loading } = get()
    if (!hasMore || loading) return
    await get().loadBooks(currentPage + 1)
  },

  resetBooks: () => set({ books: [], totalBooks: 0, currentPage: 1, hasMore: true }),

  selectBook: async (book) => {
    set({ selectedBook: book, chapters: [], currentChapter: null })
    if (book?.id) {
      await get().loadChapters(book.id)
      await get().loadWorldCodex(book.id)
    }
  },

  loadChapters: async (bookId) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.STYLE_REFERENCE}/${bookId}/chapters`)
      const data = await res.json()
      set({ chapters: data.chapters || data || [] })
    } catch (error) {
      console.error('加载章节失败:', error)
    }
  },

  loadChapterContent: async (bookId, chapterId) => {
    try {
      const res = await fetch(`${API_ENDPOINTS.STYLE_REFERENCE}/${bookId}/chapter/${chapterId}`)
      const data = await res.json()
      set({ currentChapter: data })
      return data
    } catch (error) {
      console.error('加载章节内容失败:', error)
      return null
    }
  },

  loadWorldCodex: async (bookId) => {
    set({ worldCodexLoading: true })
    try {
      const res = await fetch(`${API_ENDPOINTS.STYLE_REFERENCE}/${bookId}/world-codex`)
      const data = await res.json()
      set({
        worldCodex: {
          characters: data.characters || [],
          locations: data.locations || [],
          relationships: data.relationships || [],
          events: data.events || [],
          lore: data.lore || [],
        },
        worldCodexLoading: false,
      })
    } catch (error) {
      console.error('加载世界观失败:', error)
      set({ worldCodexLoading: false })
    }
  },

  setWorldCodexTab: (tab) => set({ worldCodexTab: tab }),

  refreshWorldCodex: async () => {
    const { selectedBook } = get()
    if (selectedBook?.id) {
      await get().loadWorldCodex(selectedBook.id)
    }
  },

  // AppFull 兼容：直接更新 worldCodex
  setWorldCodex: (patch) => set((state) => ({
    worldCodex: { ...state.worldCodex, ...patch }
  })),

  // 将当前书籍世界观导入到指定项目
  importWorldCodexToProject: (projectId, sourceTitle) => {
    if (!projectId) return null
    const { worldCodex } = get()
    const now = new Date().toISOString()

    const taggedCharacters = (worldCodex.characters || []).map(c => ({
      ...c,
      source: sourceTitle,
      importedAt: now,
    }))
    const taggedLocations = (worldCodex.locations || []).map(l => ({
      ...l,
      source: sourceTitle,
      importedAt: now,
    }))
    const taggedEvents = (worldCodex.events || []).map(e => ({
      ...e,
      source: sourceTitle,
      importedAt: now,
    }))
    const taggedRelationships = (worldCodex.relationships || []).map(r => ({
      ...r,
      source: sourceTitle,
      importedAt: now,
    }))

    return {
      projectId,
      characters: taggedCharacters,
      locations: taggedLocations,
      events: taggedEvents,
      relationships: taggedRelationships,
    }
  },
}))
