import { create } from 'zustand'

export const useAgentStore = create((set) => ({
  // ===== 角色配置 =====
  selectedAgent: null,
  agents: [
    { id: 'architect', name: '架构师', role: 'Master Story Planner', desc: '设计三幕式结构、角色弧线、情节节奏', color: '#d4a574' },
    { id: 'scribe', name: '写作助手', role: 'Prose Craftsman', desc: '深POV写作、对话创作、感官描写', color: '#6b9b7a' },
    { id: 'editor', name: 'AI责编', role: 'Professional Editor', desc: '契约潜力评估、节奏分析、商业判断', color: '#a78bfa' },
    { id: 'guardian', name: '守护者', role: 'Continuity Guardian', desc: '角色一致性、时间线验证、逻辑检查', color: '#f87171' },
    { id: 'curator', name: '风格顾问', role: 'Style Curator', desc: '声音一致性、句式优化、节奏控制', color: '#e879f9' },
  ],

  // ===== 写作配置 =====
  genre: 'xuanhuan',
  platform: 'qimao',
  chapterCount: 20,
  targetWordCount: 100000,

  // ===== AgentPage 共享状态 =====
  messages: [],
  selectedModel: '',
  temperature: 0.7,

  // ===== Actions =====
  selectAgent: (agent) => set({ selectedAgent: agent }),
  clearAgent: () => set({ selectedAgent: null }),

  setGenre: (genre) => set({ genre }),
  setPlatform: (platform) => set({ platform }),
  setChapterCount: (count) => set({ chapterCount: count }),
  setTargetWordCount: (count) => set({ targetWordCount: count }),

  setMessages: (updater) => set((state) => ({
    messages: typeof updater === 'function' ? updater(state.messages) : updater
  })),
  appendMessage: (msg) => set((state) => ({
    messages: [...state.messages, msg].slice(-100)
  })),
  setSelectedModel: (model) => set({ selectedModel: model }),
  setTemperature: (temp) => set({ temperature: temp }),
}))
