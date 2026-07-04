import React from 'react'
import { Sun, Moon, BookOpen } from 'lucide-react'
import { useThemeContext } from '../hooks/theme.jsx'

const themeConfig = {
  dark: { icon: Moon, label: '深色' },
  light: { icon: Sun, label: '浅色' },
  sepia: { icon: BookOpen, label: '护眼' },
}

export default function ThemeSwitcher() {
  const { theme, setTheme, themes } = useThemeContext()

  return (
    <div className="theme-switcher">
      {themes.map((t) => {
        const cfg = themeConfig[t] || themeConfig.dark
        const Icon = cfg.icon
        return (
          <button
            key={t}
            className={`theme-btn ${theme === t ? 'theme-btn-active' : ''}`}
            onClick={() => setTheme(t)}
            title={cfg.label}
          >
            <Icon size={14} />
          </button>
        )
      })}
    </div>
  )
}
