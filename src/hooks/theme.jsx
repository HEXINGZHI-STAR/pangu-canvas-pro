import { create } from 'zustand'

const THEMES = {
  dark: {
    '--void': '#0a0a0f',
    '--surface': '#13131f',
    '--elevated': '#1c1c26',
    '--elevated-hover': '#252530',
    '--input': '#252530',
    '--amber': '#d4a574',
    '--amber-dim': 'rgba(212,165,116,0.12)',
    '--amber-glow': 'rgba(212,165,116,0.20)',
    '--text': '#e8e6e1',
    '--text-dim': '#9a9590',
    '--text-faint': '#5c5854',
    '--border': 'rgba(255,255,255,0.05)',
    '--border-hover': 'rgba(255,255,255,0.08)',
  },
  light: {
    '--void': '#f5f0e8',
    '--surface': '#faf7f2',
    '--elevated': '#ffffff',
    '--elevated-hover': '#ebe5db',
    '--input': '#ebe5db',
    '--amber': '#8b6f4e',
    '--amber-dim': 'rgba(139,111,78,0.12)',
    '--amber-glow': 'rgba(139,111,78,0.20)',
    '--text': '#2a2a2a',
    '--text-dim': '#6b6560',
    '--text-faint': '#a8a39e',
    '--border': 'rgba(0,0,0,0.05)',
    '--border-hover': 'rgba(0,0,0,0.08)',
  },
  sepia: {
    '--void': '#f0e6d3',
    '--surface': '#f5ecd8',
    '--elevated': '#faf3e6',
    '--elevated-hover': '#e8dcc8',
    '--input': '#e8dcc8',
    '--amber': '#8b6914',
    '--amber-dim': 'rgba(139,105,20,0.12)',
    '--amber-glow': 'rgba(139,105,20,0.20)',
    '--text': '#3d3225',
    '--text-dim': '#7a6b5a',
    '--text-faint': '#a89b8a',
    '--border': 'rgba(61,50,37,0.08)',
    '--border-hover': 'rgba(61,50,37,0.15)',
  },
}

export const useThemeStore = create((set, get) => ({
  theme: 'dark',
  setTheme: (theme) => {
    set({ theme })
    applyTheme(theme)
  },
}))

function applyTheme(theme) {
  const vars = THEMES[theme] || THEMES.dark
  const root = document.documentElement
  Object.entries(vars).forEach(([k, v]) => {
    root.style.setProperty(k, v)
  })
  try {
    localStorage.setItem('pangu-theme', theme)
  } catch {}
}

// 模块级初始化：从 localStorage 恢复主题（无需 Provider 包裹）
const saved = (() => {
  try { return localStorage.getItem('pangu-theme') }
  catch { return null }
})()
if (saved && THEMES[saved]) {
  applyTheme(saved)
}

export { THEMES }
