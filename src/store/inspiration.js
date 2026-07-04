import { create } from 'zustand'
import { API_ENDPOINTS } from '../constants/api'

const NOTES_KEY = 'pangu_inspiration_notes'
const HISTORY_KEY = 'pangu_inspiration_history'

const loadNotes = () => {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const saveNotes = (notes) => {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
  } catch {}
}

const loadHistory = () => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const saveHistory = (history) => {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
  } catch {}
}

export const useInspirationStore = create((set, get) => ({
  inspirationSeeds: [],
  materialLibrary: [],
  selectedSeeds: [],
  mashupResult: null,
  loading: false,
  error: null,
  localNotes: loadNotes(),
  mashupHistory: loadHistory(),

  loadInspirationData: async () => {
    set({ loading: true })
    try {
      const [seedsRes, libraryRes] = await Promise.all([
        fetch(`${API_ENDPOINTS.BASE_URL}/api/inspiration-seeds`),
        fetch(`${API_ENDPOINTS.BASE_URL}/api/material-library`)
      ])
      const seeds = seedsRes.ok ? (await seedsRes.json()).seeds || [] : []
      const library = libraryRes.ok ? (await libraryRes.json()).library || [] : []
      set({ inspirationSeeds: seeds, materialLibrary: library, loading: false })
    } catch (error) {
      set({ error: error.message, loading: false })
    }
  },

  selectSeed: (seed) => set((state) => {
    const exists = state.selectedSeeds.find(s => s.keyword === seed.keyword)
    if (exists) return { selectedSeeds: state.selectedSeeds.filter(s => s.keyword !== seed.keyword) }
    return { selectedSeeds: [...state.selectedSeeds, seed] }
  }),

  clearSelectedSeeds: () => set({ selectedSeeds: [] }),

  setLocalNotes: (updater) => set((state) => {
    const newNotes = typeof updater === 'function' ? updater(state.localNotes) : updater
    saveNotes(newNotes)
    return { localNotes: newNotes }
  }),

  addMashupHistory: (record) => set((state) => {
    const newHistory = [record, ...state.mashupHistory].slice(0, 50)
    saveHistory(newHistory)
    return { mashupHistory: newHistory }
  }),

  clearMashupHistory: () => {
    set({ mashupHistory: [] })
    saveHistory([])
  },

  // AppFull 兼容 setter
  setInspirationSeeds: (seeds) => set({ inspirationSeeds: seeds }),
  setMaterialLibrary: (library) => set({ materialLibrary: library }),
  setSelectedSeeds: (updater) => set((state) => ({
    selectedSeeds: typeof updater === 'function' ? updater(state.selectedSeeds) : updater
  })),
  setMashupResult: (result) => set({ mashupResult: result }),
}))
