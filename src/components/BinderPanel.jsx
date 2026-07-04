import React, { useState } from 'react'
import {
  BookOpen, FileText, Users, MapPin, GitBranch,
  Calendar, ChevronRight, ChevronDown, Plus, MoreHorizontal,
  PenTool, LayoutGrid, BarChart3, Library, Search, StickyNote
} from 'lucide-react'

const BINDER_SECTIONS = [
  {
    id: 'manuscript',
    label: '手稿',
    icon: PenTool,
    items: [
      { id: 'writer', label: '写作台', icon: FileText, view: 'writer' },
      { id: 'corkboard', label: '软木板', icon: LayoutGrid, view: 'corkboard' },
      { id: 'outline', label: '大纲视图', icon: GitBranch, view: 'outline' },
    ]
  },
  {
    id: 'world',
    label: '世界设定',
    icon: Library,
    items: [
      { id: 'characters', label: '角色', icon: Users, view: 'codex', subTab: 'characters' },
      { id: 'locations', label: '地点', icon: MapPin, view: 'codex', subTab: 'locations' },
      { id: 'relations', label: '关系', icon: GitBranch, view: 'codex', subTab: 'relationships' },
      { id: 'timeline', label: '时间线', icon: Calendar, view: 'codex', subTab: 'events' },
      { id: 'canvas', label: '创作画布', icon: LayoutGrid, view: 'canvas' },
    ]
  },
  {
    id: 'tools',
    label: '工具',
    icon: Search,
    items: [
      { id: 'dashboard', label: '仪表盘', icon: BarChart3, view: 'dashboard' },
      { id: 'library', label: '参考书库', icon: BookOpen, view: 'library' },
      { id: 'notes', label: '灵感笔记', icon: StickyNote, view: 'notes' },
    ]
  }
]

export default function BinderPanel({
  activeView,
  activeSubTab,
  onNavigate,
  chapters = [],
  selectedChapterId,
  onSelectChapter,
  onAddChapter,
  collapsed = false,
  onToggleCollapse
}) {
  const [expandedSections, setExpandedSections] = useState({
    manuscript: true,
    world: false,
    tools: false
  })
  const [expandedChapters, setExpandedChapters] = useState(true)

  const toggleSection = (id) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }))
  }

  if (collapsed) {
    return (
      <div className="binder-panel binder-collapsed">
        <button className="binder-expand-btn" onClick={onToggleCollapse} title="展开导航">
          <ChevronRight size={16} />
        </button>
        <div className="binder-collapsed-icons">
          {BINDER_SECTIONS.map(section => (
            <div key={section.id} className="binder-collapsed-section">
              <section.icon size={18} className="binder-collapsed-icon" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="binder-panel">
      <div className="binder-header">
        <h2 className="binder-title">导航</h2>
        <button className="binder-collapse-btn" onClick={onToggleCollapse} title="折叠导航">
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="binder-content">
        {/* Navigation Sections */}
        {BINDER_SECTIONS.map(section => {
          const SectionIcon = section.icon
          const isExpanded = expandedSections[section.id]
          return (
            <div key={section.id} className="binder-section">
              <button
                className="binder-section-header"
                onClick={() => toggleSection(section.id)}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <SectionIcon size={14} />
                <span>{section.label}</span>
              </button>
              {isExpanded && (
                <div className="binder-section-items">
                  {section.items.map(item => {
                    const ItemIcon = item.icon
                    const isActive = activeView === item.view &&
                      (!item.subTab || activeSubTab === item.subTab)
                    return (
                      <button
                        key={item.id}
                        className={`binder-item ${isActive ? 'binder-item-active' : ''}`}
                        onClick={() => onNavigate(item.view, item.subTab)}
                      >
                        <ItemIcon size={14} />
                        <span>{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}

        {/* Chapter Tree */}
        {chapters.length > 0 && (
          <div className="binder-section">
            <button
              className="binder-section-header"
              onClick={() => setExpandedChapters(!expandedChapters)}
            >
              {expandedChapters ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <FileText size={14} />
              <span>章节 ({chapters.length})</span>
              <button
                className="binder-add-btn"
                onClick={(e) => { e.stopPropagation(); onAddChapter?.() }}
                title="添加章节"
              >
                <Plus size={12} />
              </button>
            </button>
            {expandedChapters && (
              <div className="binder-section-items binder-chapters">
                {chapters.map((ch, idx) => (
                  <button
                    key={ch.id || idx}
                    className={`binder-item binder-chapter-item ${selectedChapterId === ch.id ? 'binder-item-active' : ''}`}
                    onClick={() => onSelectChapter?.(ch)}
                  >
                    <span className="binder-chapter-num">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="binder-chapter-title">{ch.title || `第${idx + 1}章`}</span>
                    {ch.wordCount > 0 && (
                      <span className="binder-chapter-wc">{formatWordCount(ch.wordCount)}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function formatWordCount(count) {
  if (count >= 10000) return `${(count / 10000).toFixed(1)}万`
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
  return String(count)
}
