import React, { useEffect } from 'react'
import { useBookStore } from '../store/book'
import { Users, MapPin, Link2, Calendar, Plus, RefreshCw, Loader2, BookMarked } from 'lucide-react'

export default function CodexPage() {
  const {
    selectedBook,
    books,
    worldCodex,
    worldCodexLoading,
    worldCodexTab,
    setWorldCodexTab,
    loadBooks,
    selectBook,
    refreshWorldCodex,
  } = useBookStore()

  useEffect(() => {
    loadBooks()
  }, [loadBooks])

  const codexTabs = [
    { id: 'characters', label: '角色档案', icon: Users },
    { id: 'locations', label: '地点设定', icon: MapPin },
    { id: 'relationships', label: '关系图谱', icon: Link2 },
    { id: 'events', label: '时间线', icon: Calendar },
  ]

  const getCurrentItems = () => {
    switch (worldCodexTab) {
      case 'characters': return worldCodex.characters
      case 'locations': return worldCodex.locations
      case 'relationships': return worldCodex.relationships
      case 'events': return worldCodex.events
      default: return []
    }
  }

  const getCurrentTabLabel = () => {
    return codexTabs.find(t => t.id === worldCodexTab)?.label || ''
  }

  return (
    <div className="codex-page">
      <div className="codex-sidebar">
        <div className="codex-book-info">
          <h2>世界观管理</h2>
          {selectedBook ? (
            <div className="codex-book-card">
              <BookMarked size={32} />
              <div>
                <h3>{selectedBook.title}</h3>
                <p>{selectedBook.genre || '未知题材'}</p>
              </div>
            </div>
          ) : (
            <p className="codex-hint">请选择一本书</p>
          )}
        </div>

        <div className="codex-nav">
          {codexTabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                className={`codex-nav-btn ${worldCodexTab === tab.id ? 'codex-nav-btn-active' : ''}`}
                onClick={() => setWorldCodexTab(tab.id)}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        <button onClick={refreshWorldCodex} className="codex-refresh-btn" disabled={!selectedBook}>
          <RefreshCw size={14} /> 刷新数据
        </button>
      </div>

      <div className="codex-main">
        {worldCodexLoading ? (
          <div className="loading-center">
            <Loader2 size={32} className="animate-spin" />
            <p>加载中...</p>
          </div>
        ) : !selectedBook ? (
          <div className="empty-state">
            <BookMarked size={48} />
            <p>请先在书库中选择一本书</p>
          </div>
        ) : (
          <>
            <div className="codex-header">
              <h2>{getCurrentTabLabel()}</h2>
              {worldCodexTab !== 'relationships' && (
                <button className="codex-add-btn">
                  <Plus size={16} /> 添加
                </button>
              )}
            </div>

            <div className="codex-content">
              {getCurrentItems().length === 0 ? (
                <div className="empty-state">
                  <p>暂无{getCurrentTabLabel()}数据</p>
                  <p className="empty-hint">点击"添加"按钮创建第一个</p>
                </div>
              ) : (
                <div className="codex-list">
                  {getCurrentItems().map((item, idx) => (
                    <div key={item.id || idx} className="codex-item-card">
                      <h4>{item.name || item.title || `条目 ${idx + 1}`}</h4>
                      {item.description && <p>{item.description}</p>}
                      {item.role && <span className="codex-tag">{item.role}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
