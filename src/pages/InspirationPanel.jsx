import styles from './InspirationPanel.module.css'
import clsx from 'clsx'
import React, { useState, useCallback, useEffect, useRef } from 'react'
import {
  Lightbulb, Puzzle, RefreshCw, Plus, Hash,
  Clock, Bookmark, Dices, Sparkles, X, ChevronRight,
  Save, BookOpen, History, Trash2
} from 'lucide-react'
import { useInspirationStore } from '../store/inspiration'
import { useWriterStore } from '../store/writer'
import { useBookStore } from '../store/book'

const INSPIRATION_CATEGORIES = ['设定', '题材', '情节', '人物', '对话', '金句']

export default function InspirationPanel({
  seeds,
  selectedSeeds,
  onSeedToggle,
  onRandom,
  onMashup,
  mashupResult,
  materialLibrary,
  onSaveToWriter
}) {
  const [activeCategory, setActiveCategory] = useState('all')
  const [viewMode, setViewMode] = useState('grid')
  const [newNote, setNewNote] = useState('')
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [mashupAnimating, setMashupAnimating] = useState(false)
  const [toast, setToast] = useState(null)
  const [showHistory, setShowHistory] = useState(false)
  const [bookMaterials, setBookMaterials] = useState([])
  const [extracting, setExtracting] = useState(false)

  const localNotes = useInspirationStore(state => state.localNotes)
  const setLocalNotes = useInspirationStore(state => state.setLocalNotes)
  const addMashupHistory = useInspirationStore(state => state.addMashupHistory)
  const mashupHistory = useInspirationStore(state => state.mashupHistory)
  const clearMashupHistory = useInspirationStore(state => state.clearMashupHistory)
  const setWritingContent = useWriterStore(state => state.setWritingContent)
  const loadBooks = useBookStore(state => state.loadBooks)

  const pendingInputsRef = useRef([])
  const lastRecordedRef = useRef(null)

  useEffect(() => {
    if (mashupResult && mashupResult !== lastRecordedRef.current) {
      lastRecordedRef.current = mashupResult
      addMashupHistory({
        id: Date.now(),
        timestamp: new Date().toISOString(),
        inputs: pendingInputsRef.current,
        result: mashupResult
      })
    }
  }, [mashupResult, addMashupHistory])

  const filteredSeeds = activeCategory === 'all'
    ? seeds
    : seeds.filter(s => s.category === activeCategory)

  const allNotes = [
    ...localNotes.map((n, i) => ({ ...n, id: `local-${i}`, isLocal: true })),
    ...seeds.map((s, i) => ({
      id: `seed-${i}`,
      text: s.keyword,
      desc: s.desc,
      category: s.category,
      timestamp: null,
      isLocal: false
    }))
  ]

  const handleAddNote = useCallback(() => {
    if (!newNote.trim()) return
    setLocalNotes(prev => [{
      text: newNote.trim(),
      category: '速记',
      timestamp: new Date().toISOString()
    }, ...prev])
    setNewNote('')
    setShowNoteInput(false)
  }, [newNote, setLocalNotes])

  const handleMashupClick = useCallback(() => {
    pendingInputsRef.current = selectedSeeds.map(s => s.keyword)
    setMashupAnimating(true)
    onMashup()
    setTimeout(() => setMashupAnimating(false), 600)
  }, [onMashup, selectedSeeds])

  const handleSaveToWriter = useCallback(() => {
    if (!mashupResult) return
    const content = `【${mashupResult.concept}】${mashupResult.title}\n\n${mashupResult.description}\n\n${
      mashupResult.outline ? '章节大纲：\n' + mashupResult.outline.map((o, i) => `${i + 1}. ${o}`).join('\n') : ''
    }`
    setWritingContent(content)
    setToast('已保存到写作台')
    setTimeout(() => setToast(null), 2000)
    if (onSaveToWriter) onSaveToWriter()
  }, [mashupResult, setWritingContent, onSaveToWriter])

  const handleExtractFromLibrary = useCallback(async () => {
    setExtracting(true)
    await loadBooks()
    const currentBooks = useBookStore.getState().books
    if (currentBooks && currentBooks.length > 0) {
      const shuffled = [...currentBooks].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, 10)
      setBookMaterials(selected.map(b => ({
        title: b.title || '未命名',
        genre: b.genre || '未知题材',
        description: b.description || ''
      })))
    }
    setExtracting(false)
  }, [loadBooks])

  const formatTime = (iso) => {
    if (!iso) return null
    const d = new Date(iso)
    return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  return (
    <div className={styles.inspirationPanel}>
      {/* Toast */}
      {toast && (
        <div className={styles.inspirationToast}>
          <Sparkles size={14} />
          {toast}
        </div>
      )}

      {/* Header */}
      <div className={styles.inspirationHeader}>
        <div>
          <h1 className={styles.inspirationTitle}>
            <Lightbulb size={22} style={{ color: 'var(--amber)' }} />
            灵感板
          </h1>
          <p className={styles.inspirationSubtitle}>不是AI生成器，是你的创意抽屉</p>
        </div>
        <div className={styles.inspirationActions}>
          <button
            className={clsx(styles.inspirationViewBtn, viewMode === 'grid' && styles.active)}
            onClick={() => setViewMode('grid')}
            title="卡片视图"
          >
            <Sparkles size={16} />
          </button>
          <button
            className={clsx(styles.inspirationViewBtn, viewMode === 'timeline' && styles.active)}
            onClick={() => setViewMode('timeline')}
            title="时间线"
          >
            <Clock size={16} />
          </button>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className={styles.inspirationQuickbar}>
        <button className={styles.inspirationQuickBtn} onClick={onRandom}>
          <Dices size={18} />
          <span>随机灵感</span>
          <span className={styles.inspirationHotkey}>点击抽取3个</span>
        </button>
        <button
          className={clsx(styles.inspirationQuickBtn, selectedSeeds.length < 2 && styles.disabled)}
          onClick={handleMashupClick}
          disabled={selectedSeeds.length < 2}
        >
          <Puzzle size={18} />
          <span>创意融合</span>
          <span className={styles.inspirationHotkey}>
            {selectedSeeds.length < 2 ? '至少选2个' : `已选 ${selectedSeeds.length}/3`}
          </span>
        </button>
        <button className={styles.inspirationQuickBtn} onClick={() => setShowNoteInput(true)}>
          <Plus size={18} />
          <span>新建灵感</span>
          <span className={styles.inspirationHotkey}>快速记录</span>
        </button>
      </div>

      {/* Note Input Modal */}
      {showNoteInput && (
        <div className={styles.inspirationNoteModal} onClick={() => setShowNoteInput(false)}>
          <div className={styles.inspirationNoteModalInner} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
            <div className={styles.inspirationNoteModalHeader}>
              <h3>灵感速记</h3>
              <button className={styles.inspirationNoteClose} onClick={() => setShowNoteInput(false)}>
                <X size={16} />
              </button>
            </div>
            <textarea
              value={newNote}
              onChange={e => setNewNote(e.target.value)}
              placeholder="突然想到的一个点子..."
              rows={4}
              autoFocus
              className={styles.inspirationNoteTextarea}
            />
            <div className={styles.inspirationNoteModalFooter}>
              <button className={styles.inspirationBtnSecondary} onClick={() => setShowNoteInput(false)}>取消</button>
              <button className={styles.inspirationBtnPrimary} onClick={handleAddNote} disabled={!newNote.trim()}>
                <Bookmark size={14} />
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Selected Seeds Banner */}
      {selectedSeeds.length > 0 && (
        <div className={clsx(styles.inspirationSelected, mashupAnimating && styles.mashupFlash)}>
          <div className={styles.inspirationSelectedLabel}>
            <Hash size={14} />
            已选元素
          </div>
          <div className={styles.inspirationSelectedTags}>
            {selectedSeeds.map((seed) => (
              <span
                key={seed.keyword}
                className={styles.inspirationSelectedTag}
                onClick={() => onSeedToggle(seed)}
                title="点击移除"
              >
                {seed.keyword}
                <X size={12} />
              </span>
            ))}
          </div>
          <button className={styles.inspirationSelectedClear} onClick={() => selectedSeeds.forEach(s => onSeedToggle(s))}>
            <RefreshCw size={12} />
            清空
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className={styles.inspirationMain}>
        {/* Left: Seeds/Notes */}
        <div className={styles.inspirationLeft}>
          {/* Category Filter */}
          <div className={styles.inspirationFilter}>
            <button
              className={clsx(styles.inspirationFilterBtn, activeCategory === 'all' && styles.active)}
              onClick={() => setActiveCategory('all')}
            >
              全部
            </button>
            {INSPIRATION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={clsx(styles.inspirationFilterBtn, activeCategory === cat && styles.active)}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Seeds Grid */}
          {viewMode === 'grid' ? (
            <div className={styles.inspirationSeedsGrid}>
              {filteredSeeds.length === 0 ? (
                <div className={styles.inspirationEmpty}>
                  <Lightbulb size={32} style={{ opacity: 0.3, marginBottom: 12 }} />
                  <p>暂无灵感碎片</p>
                </div>
              ) : (
                filteredSeeds.map((seed) => {
                  const isSelected = selectedSeeds.find(s => s.keyword === seed.keyword)
                  return (
                    <button
                      key={seed.keyword}
                      className={clsx(styles.inspirationSeedCard, isSelected && styles.selected)}
                      onClick={() => onSeedToggle(seed)}
                    >
                      <div className={styles.inspirationSeedCardTop}>
                        <span className={styles.inspirationSeedKeyword}>{seed.keyword}</span>
                        <span className={styles.inspirationSeedCategory}>{seed.category}</span>
                      </div>
                      <p className={styles.inspirationSeedDesc}>{seed.desc}</p>
                      {isSelected && (
                        <div className={styles.inspirationSeedCheck}>
                          <ChevronRight size={14} />
                        </div>
                      )}
                    </button>
                  )
                })
              )}
            </div>
          ) : (
            <div className={styles.inspirationTimeline}>
              {allNotes.length === 0 ? (
                <div className={styles.inspirationEmpty}>
                  <Clock size={32} style={{ opacity: 0.3, marginBottom: 12 }} />
                  <p>暂无灵感记录</p>
                </div>
              ) : (
                allNotes.map((note) => (
                  <div key={note.id} className={styles.inspirationTimelineItem}>
                    <div className={styles.inspirationTimelineDot} />
                    <div className={styles.inspirationTimelineContent}>
                      <div className={styles.inspirationTimelineMeta}>
                        {note.timestamp && (
                          <span className={styles.inspirationTimelineTime}>{formatTime(note.timestamp)}</span>
                        )}
                        <span className={styles.inspirationTimelineTag}>{note.category}</span>
                        {note.isLocal && <span className={styles.inspirationTimelineLocal}>速记</span>}
                      </div>
                      <p className={styles.inspirationTimelineText}>{note.text}</p>
                      {note.desc && <p className={styles.inspirationTimelineDesc}>{note.desc}</p>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right: Mashup Result + Material Library + History */}
        <div className={styles.inspirationRight}>
          {/* Mashup Result */}
          <div className={styles.inspirationMashup}>
            <h3 className={styles.inspirationSectionTitle}>
              <Puzzle size={16} />
              创意融合
            </h3>
            {mashupResult ? (
              <div className={styles.inspirationMashupResult}>
                <div className={styles.inspirationMashupConcept}>{mashupResult.concept}</div>
                <h4 className={styles.inspirationMashupTitle}>{mashupResult.title}</h4>
                <p className={styles.inspirationMashupDesc}>{mashupResult.description}</p>
                {mashupResult.outline && (
                  <div className={styles.inspirationMashupOutline}>
                    <h5>章节大纲</h5>
                    <ul>
                      {mashupResult.outline.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <button className={styles.inspirationSaveWriterBtn} onClick={handleSaveToWriter}>
                  <Save size={14} />
                  保存到写作台
                </button>
              </div>
            ) : (
              <div className={styles.inspirationMashupPlaceholder}>
                <Puzzle size={32} style={{ opacity: 0.3, marginBottom: 12 }} />
                <p>选择 2-3 个创意元素</p>
                <p className={styles.inspirationMashupHint}>点击左侧碎片，再点击「创意融合」生成故事概念</p>
              </div>
            )}
          </div>

          {/* Material Library */}
          <div className={styles.inspirationMaterial}>
            <div className={styles.inspirationSectionTitle} style={{ justifyContent: 'space-between' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bookmark size={16} />
                素材库
              </span>
              <button
                className={styles.inspirationExtractBtn}
                onClick={handleExtractFromLibrary}
                disabled={extracting}
              >
                <BookOpen size={14} />
                {extracting ? '提取中...' : '从书库提取'}
              </button>
            </div>

            {/* Book Materials */}
            {bookMaterials.length > 0 && (
              <div className={styles.inspirationBookMaterials}>
                {bookMaterials.map((book, idx) => (
                  <div key={idx} className={styles.inspirationBookMaterialCard}>
                    <div className={styles.inspirationBookMaterialTop}>
                      <span className={styles.inspirationBookMaterialTitle}>{book.title}</span>
                      <span className={styles.inspirationBookMaterialGenre}>{book.genre}</span>
                    </div>
                    <p className={styles.inspirationBookMaterialDesc}>{book.description}</p>
                  </div>
                ))}
              </div>
            )}

            <div className={styles.inspirationMaterialGrid}>
              {materialLibrary.map((category) => (
                <div key={category.category} className={styles.inspirationMaterialCard}>
                  <div className={styles.inspirationMaterialCategory}>{category.category}</div>
                  <div className={styles.inspirationMaterialItems}>
                    {category.items.slice(0, 8).map((item) => (
                      <span key={item} className={styles.inspirationMaterialItem}>{item}</span>
                    ))}
                    {category.items.length > 8 && (
                      <span className={styles.inspirationMaterialMore}>+{category.items.length - 8}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mashup History */}
          <div className={styles.inspirationHistory}>
            <button
              className={styles.inspirationHistoryToggle}
              onClick={() => setShowHistory(!showHistory)}
            >
              <History size={16} />
              融合历史
              <span className={styles.inspirationHistoryCount}>{mashupHistory.length}</span>
              {mashupHistory.length > 0 && (
                <button
                  className={styles.inspirationHistoryClear}
                  onClick={(e) => {
                    e.stopPropagation()
                    clearMashupHistory()
                  }}
                  title="清空历史"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </button>
            {showHistory && (
              <div className={styles.inspirationHistoryList}>
                {mashupHistory.length === 0 ? (
                  <p className={styles.inspirationHistoryEmpty}>暂无融合记录</p>
                ) : (
                  mashupHistory.map((record) => (
                    <div key={record.id} className={styles.inspirationHistoryItem}>
                      <div className={styles.inspirationHistoryMeta}>
                        <span className={styles.inspirationHistoryTime}>{formatTime(record.timestamp)}</span>
                        <span className={styles.inspirationHistoryInputs}>
                          {record.inputs?.join(' + ') || '未知输入'}
                        </span>
                      </div>
                      <div className={styles.inspirationHistoryConcept}>{record.result.concept}</div>
                      <div className={styles.inspirationHistoryTitle}>{record.result.title}</div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
