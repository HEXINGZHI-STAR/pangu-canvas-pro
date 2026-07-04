import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
  Search, FileText, Users, MapPin, LayoutGrid, BarChart3,
  BookOpen, PenTool, GitBranch, Sparkles, Calendar, Zap,
  ArrowRight, Command, Settings, Moon, Sun, Globe
} from 'lucide-react'
import styles from './CommandPalette.module.css'
import clsx from 'clsx'

const ALL_COMMANDS = [
  { id: 'writer', label: '写作台', icon: PenTool, category: '导航', view: 'writer', keywords: 'writing editor 编辑' },
  { id: 'corkboard', label: '软木板', icon: LayoutGrid, category: '导航', view: 'corkboard', keywords: 'corkboard plot 情节卡片' },
  { id: 'codex-chars', label: '角色管理', icon: Users, category: '世界观', view: 'codex', subTab: 'characters', keywords: 'character 人物' },
  { id: 'codex-locs', label: '地点管理', icon: MapPin, category: '世界观', view: 'codex', subTab: 'locations', keywords: 'location 场景' },
  { id: 'codex-rels', label: '关系图谱', icon: GitBranch, category: '世界观', view: 'codex', subTab: 'relationships', keywords: 'relationship graph' },
  { id: 'codex-events', label: '时间线', icon: Calendar, category: '世界观', view: 'codex', subTab: 'events', keywords: 'timeline 时间' },
  { id: 'canvas', label: '创作画布', icon: LayoutGrid, category: '导航', view: 'canvas', keywords: 'canvas mindmap 脑图' },
  { id: 'dashboard', label: '仪表盘', icon: BarChart3, category: '导航', view: 'dashboard', keywords: 'dashboard stats 统计' },
  { id: 'library', label: '参考书库', icon: BookOpen, category: '导航', view: 'library', keywords: 'library books 书籍' },
  { id: 'copilot', label: 'AI 助手', icon: Sparkles, category: '工具', action: 'toggleCopilot', keywords: 'ai assistant copilot' },
  { id: 'focus', label: '专注模式', icon: Zap, category: '工具', action: 'focusMode', keywords: 'focus fullscreen 全屏' },
  { id: 'export', label: '导出文稿', icon: FileText, category: '工具', action: 'export', keywords: 'export txt docx 导出' },
  { id: 'search', label: '全文搜索', icon: Search, category: '工具', action: 'search', keywords: 'search find 查找' },
  { id: 'theme-dark', label: '深色主题', icon: Moon, category: '外观', action: 'themeDark', keywords: 'dark theme' },
  { id: 'theme-light', label: '浅色主题', icon: Sun, category: '外观', action: 'themeLight', keywords: 'light theme' },
  { id: 'theme-sepia', label: '护眼主题', icon: Globe, category: '外观', action: 'themeSepia', keywords: 'sepia 护眼' },
]

export default function CommandPalette({ onClose, onNavigate, activeView, activeSubTab }) {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const filtered = useMemo(() => {
    if (!query.trim()) return ALL_COMMANDS
    const q = query.toLowerCase()
    return ALL_COMMANDS.filter(cmd =>
      cmd.label.toLowerCase().includes(q) ||
      cmd.keywords.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q)
    )
  }, [query])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  useEffect(() => {
    if (listRef.current) {
      const selected = listRef.current.children[selectedIdx]
      selected?.scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIdx])

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx(prev => Math.min(prev + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx(prev => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      executeCommand(filtered[selectedIdx])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  const executeCommand = (cmd) => {
    if (!cmd) return
    if (cmd.view) {
      onNavigate(cmd.view, cmd.subTab)
    } else if (cmd.action) {
      window.__panguCommands?.[cmd.action]?.()
    }
    onClose()
  }

  const categories = useMemo(() => {
    const cats = {}
    filtered.forEach(cmd => {
      if (!cats[cmd.category]) cats[cmd.category] = []
      cats[cmd.category].push(cmd)
    })
    return cats
  }, [filtered])

  let globalIdx = 0

  return (
    <div className={styles['cmd-palette-overlay']} onClick={onClose} role="dialog" aria-modal="true" aria-label="命令面板">
      <div className={styles['cmd-palette']} onClick={(e) => e.stopPropagation()}>
        <div className={styles['cmd-palette-header']}>
          <Search size={16} className={styles['cmd-search-icon']} />
          <input
            ref={inputRef}
            className={styles['cmd-search-input']}
            aria-label="搜索命令"
            placeholder="输入命令或搜索..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <kbd className={styles['cmd-esc-hint']}>ESC</kbd>
        </div>
        <div className={styles['cmd-palette-list']} ref={listRef}>
          {Object.entries(categories).map(([category, cmds]) => (
            <div key={category} className={styles['cmd-category']}>
              <div className={styles['cmd-category-label']}>{category}</div>
              {cmds.map(cmd => {
                const CmdIcon = cmd.icon
                const idx = globalIdx++
                const isActive = (cmd.view === activeView && (!cmd.subTab || cmd.subTab === activeSubTab))
                return (
                  <div
                    key={cmd.id}
                    className={clsx(styles['cmd-item'], idx === selectedIdx && styles['cmd-item-selected'], isActive && styles['cmd-item-active'])}
                    onClick={() => executeCommand(cmd)}
                    onMouseEnter={() => setSelectedIdx(idx)}
                  >
                    <CmdIcon size={16} className={styles['cmd-item-icon']} />
                    <span className={styles['cmd-item-label']}>{cmd.label}</span>
                    <span className={styles['cmd-item-hint']}>
                      {isActive ? '当前' : <ArrowRight size={12} />}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className={styles['cmd-empty']}>未找到匹配命令</div>
          )}
        </div>
      </div>
    </div>
  )
}
