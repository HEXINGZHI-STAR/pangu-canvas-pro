import { create } from 'zustand'
import { API_ENDPOINTS } from '../constants/api'

export const useCanvasStore = create((set, get) => ({
  nodes: [],
  edges: [],
  canvasMode: 'mind',
  imitateMode: 'free',
  factoryStep: 1,
  extractingStructure: false,
  structureData: null,

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  setCanvasMode: (mode) => set({ canvasMode: mode }),
  setImitateMode: (mode) => set({ imitateMode: mode, factoryStep: mode === 'factory' ? 1 : 1 }),
  setFactoryStep: (step) => set({ factoryStep: step }),

  extractStructure: async (bookId, layer = 'quick') => {
    set({ extractingStructure: true })
    try {
      const res = await fetch(`${API_ENDPOINTS.STYLE_REFERENCE}/${bookId}/extract-structure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layer }),
      })
      const data = await res.json()
      if (data.nodes && data.edges) {
        set({
          nodes: data.nodes,
          edges: data.edges,
          structureData: data,
        })
      }
      return data
    } catch (error) {
      console.error('提取结构失败:', error)
      throw error
    } finally {
      set({ extractingStructure: false })
    }
  },

  addNode: (type, position = { x: 300, y: 200 }) => {
    const { nodes } = get()
    const newNode = {
      id: `node_${Date.now()}`,
      type: type,
      position,
      data: {
        label: `新建${type}`,
        title: `新建${type}`,
        description: '',
        tags: [type],
      },
    }
    set({ nodes: [...nodes, newNode] })
    return newNode
  },

  resetCanvas: () => {
    set({
      nodes: [],
      edges: [],
      structureData: null,
    })
  },
}))
