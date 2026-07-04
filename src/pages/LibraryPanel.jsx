import styles from './LibraryPanel.module.css'
import clsx from 'clsx'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  BookOpen, Plus, Search, ChevronLeft, ChevronRight, Loader2,
  X, ChevronDown, FileText, Sparkles, Download, Import, CheckCircle,
  Users, MapPin, Calendar, Link2, Swords, Compass
} from 'lucide-react'
import { useBookStore } from '../store/book'
import { useProjectStore } from '../store/project'

/* =========================================================
   LibraryPanel v4.1 — 书库（深夜书房主题）
   接入真实数据库：1,635 本书
   ========================================================= */

const PAGE_SIZE = 50

// 分类映射：数据库 genre → 展示分类
const GENRE_MAP = {
  // 玄幻奇幻
  '玄幻': 'xuanhuan',
  '奇幻': 'xuanhuan',
  '仙侠': 'xuanhuan',
  '西幻': 'xuanhuan',
  '科幻奇幻': 'xuanhuan',
  'scifi': 'xuanhuan',
  'general': 'xuanhuan',
  // 都市
  '都市': 'urban',
  '无限流': 'urban',
  '现代文学': 'urban',
  // 历史
  '历史': 'history',
  '历史军事': 'history',
  '历史脑洞': 'history',
  // 武侠
  '武侠': 'wuxia',
  // 悬疑
  '悬疑灵异': 'mystery',
  '推理悬疑': 'mystery',
  '恐怖悬疑': 'mystery',
  // 科幻
  '科幻': 'sci-fi',
  // 文学
  '古典文学': 'literature',
  '外国文学': 'literature',
  // 影视
  '影视改编': 'film',
  '宫廷故事': 'film',
  // 治愈
  '治愈': 'healing',
  // 其他
  '其他': 'other',
}

const FILTER_LABELS = [
  { id: 'all', label: '全部' },
  { id: 'xuanhuan', label: '玄幻' },
  { id: 'urban', label: '都市' },
  { id: 'history', label: '历史' },
  { id: 'wuxia', label: '武侠' },
  { id: 'mystery', label: '悬疑' },
  { id: 'sci-fi', label: '科幻' },
  { id: 'literature', label: '文学' },
  { id: 'film', label: '影视' },
  { id: 'healing', label: '治愈' },
  { id: 'other', label: '其他' },
]

export default function LibraryPanel() {
  // ── Zustand Store ──
  const {
    books, selectedBook, chapters, currentChapter, worldCodex, worldCodexLoading,
    loading, error, totalBooks, hasMore, loadBooks, loadMoreBooks, resetBooks,
    selectBook, loadChapterContent, importWorldCodexToProject
  } = useBookStore()
  const currentProject = useProjectStore(s => s.currentProject)

  // ── 本地状态 ──
  const [filter, setFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [showDrawer, setShowDrawer] = useState(false)
  const [expandedChapterId, setExpandedChapterId] = useState(null)
  const [chapterLoadingId, setChapterLoadingId] = useState(null)
  const [chapterContentMap, setChapterContentMap] = useState({})
  const [activeTab, setActiveTab] = useState('chapters')
  const [styleRefLoading, setStyleRefLoading] = useState(false)
  const [importLoading, setImportLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const loadMoreRef = useRef(null)

  // ── 加载数据 ──
  useEffect(() => {
    resetBooks()
    loadBooks(1, PAGE_SIZE)
  }, [])

  // ── 无限滚动 ──
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry.isIntersecting && hasMore && !loading) {
          loadMoreBooks()
        }
      },
      { rootMargin: '200px' }
    )

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current)
    }

    return () => observer.disconnect()
  }, [hasMore, loading, loadMoreBooks])

  // ── 筛选逻辑 ──
  const filteredBooks = useMemo(() => {
    let result = books

    // 分类筛选
    if (filter !== 'all') {
      result = result.filter(b => {
        const genre = b.genre || '未知'
        const mapped = GENRE_MAP[genre] || 'other'
        return mapped === filter
      })
    }

    // 搜索
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(b =>
        (b.title || '').toLowerCase().includes(q) ||
        (b.author || '').toLowerCase().includes(q) ||
        (b.genre || '').toLowerCase().includes(q)
      )
    }

    return result
  }, [books, filter, searchQuery])

  // ── 筛选或搜索时重新加载 ──
  useEffect(() => {
    resetBooks()
    loadBooks(1, PAGE_SIZE, filter, searchQuery)
  }, [filter, searchQuery, resetBooks, loadBooks])

  // ── 处理书籍点击 ──
  const handleBookClick = (book) => {
    console.log('点击书籍:', book.title, book.id)
    selectBook(book)
    setShowDrawer(true)
    setExpandedChapterId(null)
    setActiveTab('chapters')
  }

  // ── 关闭抽屉 ──
  const closeDrawer = () => {
    setShowDrawer(false)
    setExpandedChapterId(null)
    setChapterContentMap({})
  }

  // ── 展开/收起章节 ──
  const toggleChapter = async (chapterId) => {
    if (expandedChapterId === chapterId) {
      setExpandedChapterId(null)
      return
    }
    setExpandedChapterId(chapterId)
    if (!chapterContentMap[chapterId] && selectedBook) {
      setChapterLoadingId(chapterId)
      try {
        const content = await loadChapterContent(selectedBook.id, chapterId)
        setChapterContentMap(prev => ({ ...prev, [chapterId]: content }))
      } catch (e) {
        setChapterContentMap(prev => ({ ...prev, [chapterId]: '加载失败' }))
      } finally {
        setChapterLoadingId(null)
      }
    }
  }

  // ── 仿写风格 ──
  const handleStyleReference = async () => {
    if (!selectedBook) return
    setStyleRefLoading(true)
    try {
      const res = await fetch('/api/style-reference/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          book_id: selectedBook.id,
          book_title: selectedBook.title,
          author: selectedBook.author,
        })
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      alert(`「${selectedBook.title}」风格参考已生成`)
    } catch (e) {
      alert('风格参考生成失败：' + e.message)
    } finally {
      setStyleRefLoading(false)
    }
  }

  // ── 导入参考 ──
  const handleImportReference = () => {
    if (!selectedBook) return
    // 将当前书籍设为风格参考（存入 localStorage，供写作面板读取）
    localStorage.setItem('pangu_style_reference', JSON.stringify({
      bookId: selectedBook.id,
      title: selectedBook.title,
      author: selectedBook.author,
      genre: selectedBook.genre,
      timestamp: Date.now(),
    }))
    alert(`已将「${selectedBook.title}」设为当前写作项目的风格参考`)
  }

  // ── 加载中 ──
  if (loading) {
    return (
      <div className={styles.libraryPanel}>
        <div className={styles.libraryLoading}>
          <Loader2 size={32} className={styles.librarySpin} />
          <span>正在从书架取书...</span>
        </div>
  
      {/* Toast 提示 */}
      {toast && (
        <div className={clsx(styles.libToast, styles["lib-toast-" + toast.type])}>
          {toast.type === "success" ? <CheckCircle size={16} /> : <X size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
      </div>
    )
  }

  // ── 错误 ──
  if (error) {
    return (
      <div className={styles.libraryPanel}>
        <div className={styles.libraryError}>
          <BookOpen size={40} style={{ opacity: 0.3 }} />
          <p>加载失败：{error}</p>
          <button className={styles.libraryRetryBtn} onClick={() => loadBooks(10000)}>重试</button>
        </div>
      </div>
    )
  }

  const book = selectedBook
  const hasChapters = chapters && chapters.length > 0
  const hasWorldCodex = worldCodex && (
    (worldCodex.characters && worldCodex.characters.length > 0) ||
    (worldCodex.locations && worldCodex.locations.length > 0) ||
    (worldCodex.events && worldCodex.events.length > 0)
  )

  return (
    <div className={styles.libraryPanel}>
      {/* Header */}
      <div className={styles.libraryHeader}>
        <div>
          <h1 className={styles.libraryTitle}>
            <BookOpen size={22} style={{ color: 'var(--amber)' }} />
            书库
          </h1>
          <p className={styles.librarySubtitle}>
            共 {totalBooks || books.length} 本书 · 当前显示 {filteredBooks.length} 本
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className={styles.libraryToolbar}>
        <div className={styles.librarySearch}>
          <Search size={16} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="搜索书名、作者、题材..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className={styles.librarySearchClear} onClick={() => setSearchQuery('')}>
              ×
            </button>
          )}
        </div>
        <div className={styles.libraryFilters}>
          {FILTER_LABELS.map(f => (
            <button
              key={f.id}
              className={clsx(styles.libraryFilterBtn, filter === f.id && styles.active)}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Shelf */}
      <div className={styles.libraryShelf}>
        {filteredBooks.length === 0 ? (
          <div className={styles.libraryEmpty}>
            <BookOpen size={40} style={{ opacity: 0.3, marginBottom: 16 }} />
            <p>{searchQuery ? '未找到匹配的书籍' : '书架上还没有书'}</p>
            <p className={styles.libraryEmptyHint}>
              {searchQuery ? '换个关键词试试' : '请检查后端服务是否正常运行'}
            </p>
          </div>
        ) : (
          <>
            <div className={styles.libraryGrid}>
              {filteredBooks.map(book => (
                <div
                  key={book.id}
                  className={styles.libraryBook}
                  onClick={() => handleBookClick(book)}
                  title={`${book.title} · ${book.author || '佚名'} · ${book.genre || '未知'}`}
                >
                  <div className={styles.libraryBookSpine} />
                  <div className={styles.libraryBookCover}>
                    <div className={styles.libraryBookTitle}>{book.title}</div>
                    <div className={styles.libraryBookAuthor}>{book.author || '佚名'}</div>
                    <div className={styles.libraryBookMeta}>
                      <span className={styles.libraryBookGenre}>{book.genre || '未知'}</span>
                    </div>
                    <div className={styles.libraryBookStats}>
                      <span>{book.chapter_count || 0} 章</span>
                      <span>{formatWordCount(book.word_count)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More */}
            {hasMore && (
              <div className={styles.libraryLoadMore} ref={loadMoreRef}>
                <Loader2 size={16} className={styles.librarySpin} />
                <span>加载更多书籍...</span>
              </div>
            )}
          </>
        )}
      </div>

      {/* ═══════════════════════════════════════════
          书籍详情抽屉（Book Detail Drawer）
          ═══════════════════════════════════════════ */}
      {showDrawer && book && (
        <>
          {/* 遮罩层 */}
          <div className={styles.libDrawerOverlay} onClick={closeDrawer} />
          {/* 抽屉面板 */}
          <div className={styles.libDrawer}>
            {/* ── 顶部：关闭按钮 + 标题 ── */}
            <div className={styles.libDrawerHeader}>
              <button className={styles.libDrawerClose} onClick={closeDrawer} title="关闭" aria-label="关闭">
                <X size={18} />
              </button>
              <div className={styles.libDrawerHeaderTitle}>
                <BookOpen size={16} style={{ color: 'var(--amber)', opacity: 0.8 }} />
                书籍详情
              </div>
              <div style={{ width: 32 }} />
            </div>

            {/* ── 书籍基本信息 ── */}
            <div className={styles.libDrawerBookInfo}>
              <h2 className={styles.libDrawerBookTitle}>{book.title}</h2>
              <div className={styles.libDrawerBookMetaRow}>
                <span className={styles.libDrawerBookAuthor}>
                  <Users size={13} />
                  {book.author || '佚名'}
                </span>
                <span className={styles.libDrawerBookGenre}>
                  <Compass size={13} />
                  {book.genre || '未知'}
                </span>
              </div>
              <div className={styles.libDrawerBookStatsRow}>
                <span className={styles.libDrawerStat}>
                  <FileText size={12} />
                  {book.chapter_count || chapters.length || 0} 章
                </span>
                <span className={styles.libDrawerStat}>
                  <BookOpen size={12} />
                  {formatWordCount(book.word_count)}
                </span>
                <span className={styles.libDrawerStat}>
                  <Link2 size={12} />
                  {book.platform || '本地书库'}
                </span>
              </div>
            </div>

            {/* ── 操作按钮 ── */}
            <div className={styles.libDrawerActions}>
              <button
                className={clsx(styles.libDrawerBtn, styles.libDrawerBtnPrimary, activeTab === 'chapters' && styles.active)}
                onClick={() => setActiveTab('chapters')}
              >
                <FileText size={14} />
                查看章节
              </button>
              <button
                className={clsx(styles.libDrawerBtn, styles.libDrawerBtnAmber)}
                onClick={handleStyleReference}
                disabled={styleRefLoading}
              >
                {styleRefLoading ? <Loader2 size={14} className={styles.libSpinMini} /> : <Sparkles size={14} />}
                仿写风格
              </button>
              <button
                className={clsx(styles.libDrawerBtn, styles.libDrawerBtnOutline)}
                onClick={handleImportToCodex}
                disabled={importLoading}
              >
                {importLoading ? <Loader2 size={14} className={styles.libSpinMini} /> : <Import size={14} />}
                导入世界观
              </button>
              <button
                className={clsx(styles.libDrawerBtn, styles.libDrawerBtnGhost)}
                onClick={closeDrawer}
              >
                <X size={14} />
                关闭
              </button>
            </div>

            {/* ── 内容区域 ── */}
            <div className={styles.libDrawerContent}>
              {/* Tab 切换 */}
              <div className={styles.libDrawerTabs} role="tablist" aria-label="书籍详情标签">
                <button
                  className={clsx(styles.libDrawerTab, activeTab === 'chapters' && styles.active)}
                  onClick={() => setActiveTab('chapters')}
                  role="tab"
                  aria-selected={activeTab === 'chapters'}
                >
                  <FileText size={14} />
                  章节
                  {chapters.length > 0 && <span className={styles.libDrawerTabBadge}>{chapters.length}</span>}
                </button>
                <button
                  className={clsx(styles.libDrawerTab, activeTab === 'world' && styles.active)}
                  onClick={() => setActiveTab('world')}
                  role="tab"
                  aria-selected={activeTab === 'world'}
                >
                  <Compass size={14} />
                  世界观
                </button>
              </div>

              {/* 章节列表 */}
              {activeTab === 'chapters' && (
                <div className={styles.libDrawerTabPanel}>
                  {!hasChapters ? (
                    <div className={styles.libDrawerEmpty}>
                      <Loader2 size={20} className={styles.libSpinMini} />
                      <span>正在加载章节列表...</span>
                    </div>
                  ) : (
                    <div className={styles.libChapterList}>
                      {chapters.map((ch, idx) => {
                        const isExpanded = expandedChapterId === ch.id
                        const isLoading = chapterLoadingId === ch.id
                        const content = chapterContentMap[ch.id]
                        return (
                          <div key={ch.id} className={clsx(styles.libChapterItem, isExpanded && styles.expanded)}>
                            <button
                              className={styles.libChapterHeader}
                              onClick={() => toggleChapter(ch.id)}
                            >
                              <span className={styles.libChapterToggleIcon}>
                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              </span>
                              <span className={styles.libChapterNumber}>第{idx + 1}章</span>
                              <span className={styles.libChapterTitleText}>{ch.title || '无标题'}</span>
                              {isLoading && <Loader2 size={12} className={styles.libSpinMini} />}
                            </button>
                            {isExpanded && (
                              <div className={styles.libChapterBody}>
                                {isLoading ? (
                                  <div className={styles.libChapterLoading}>
                                    <Loader2 size={16} className={styles.libSpinMini} />
                                    <span>加载章节内容...</span>
                                  </div>
                                ) : content ? (
                                  <div className={styles.libChapterText}>{content}</div>
                                ) : (
                                  <div className={styles.libChapterEmpty}>暂无内容</div>
                                )}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 世界观预览 */}
              {activeTab === 'world' && (
                <div className={styles.libDrawerTabPanel}>
                  {worldCodexLoading ? (
                    <div className={styles.libDrawerEmpty}>
                      <Loader2 size={20} className={styles.libSpinMini} />
                      <span>正在加载世界观数据...</span>
                    </div>
                  ) : !hasWorldCodex ? (
                    <div className={styles.libDrawerEmpty}>
                      <Compass size={24} style={{ opacity: 0.3 }} />
                      <span>暂无世界观数据</span>
                    </div>
                  ) : (
                    <div className={styles.libWorldcodex}>
                      {/* 角色 */}
                      <div className={styles.libWorldcodexSection}>
                        <div className={styles.libWorldcodexSectionTitle}>
                          <Users size={14} />
                          角色
                          <span className={styles.libWorldcodexCount}>
                            {worldCodex.characters?.length || 0}
                          </span>
                        </div>
                        {worldCodex.characters && worldCodex.characters.length > 0 ? (
                          <div className={styles.libWorldcodexList}>
                            {worldCodex.characters.map((c, i) => (
                              <div key={i} className={styles.libWorldcodexItem}>
                                <span className={styles.libWorldcodexItemName}>{c.name || '未知'}</span>
                                {c.role && <span className={styles.libWorldcodexItemTag}>{c.role}</span>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className={styles.libWorldcodexEmpty}>暂无角色数据</div>
                        )}
                      </div>
                      {/* 地点 */}
                      <div className={styles.libWorldcodexSection}>
                        <div className={styles.libWorldcodexSectionTitle}>
                          <MapPin size={14} />
                          地点
                          <span className={styles.libWorldcodexCount}>
                            {worldCodex.locations?.length || 0}
                          </span>
                        </div>
                        {worldCodex.locations && worldCodex.locations.length > 0 ? (
                          <div className={styles.libWorldcodexList}>
                            {worldCodex.locations.map((l, i) => (
                              <div key={i} className={styles.libWorldcodexItem}>
                                <span className={styles.libWorldcodexItemName}>{l.name || '未知'}</span>
                                {l.type && <span className={styles.libWorldcodexItemTag}>{l.type}</span>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className={styles.libWorldcodexEmpty}>暂无地点数据</div>
                        )}
                      </div>
                      {/* 事件 */}
                      <div className={styles.libWorldcodexSection}>
                        <div className={styles.libWorldcodexSectionTitle}>
                          <Calendar size={14} />
                          事件
                          <span className={styles.libWorldcodexCount}>
                            {worldCodex.events?.length || 0}
                          </span>
                        </div>
                        {worldCodex.events && worldCodex.events.length > 0 ? (
                          <div className={styles.libWorldcodexList}>
                            {worldCodex.events.map((e, i) => (
                              <div key={i} className={styles.libWorldcodexItem}>
                                <span className={styles.libWorldcodexItemName}>{e.name || '未知'}</span>
                                {e.time && <span className={styles.libWorldcodexItemTag}>{e.time}</span>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className={styles.libWorldcodexEmpty}>暂无事件数据</div>
                        )}
                      </div>
                      {/* 关系 */}
                      <div className={styles.libWorldcodexSection}>
                        <div className={styles.libWorldcodexSectionTitle}>
                          <Swords size={14} />
                          关系
                          <span className={styles.libWorldcodexCount}>
                            {worldCodex.relationships?.length || 0}
                          </span>
                        </div>
                        {worldCodex.relationships && worldCodex.relationships.length > 0 ? (
                          <div className={styles.libWorldcodexList}>
                            {worldCodex.relationships.map((r, i) => (
                              <div key={i} className={styles.libWorldcodexItem}>
                                <span className={styles.libWorldcodexItemName}>
                                  {r.source || '？'} → {r.target || '？'}
                                </span>
                                {r.type && <span className={styles.libWorldcodexItemTag}>{r.type}</span>}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className={styles.libWorldcodexEmpty}>暂无关系数据</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          {/* ═══════════════════════════════════════════
              导入确认对话框
              ═══════════════════════════════════════════ */}
          {confirmOpen && (
            <div className={styles.libConfirmOverlay} onClick={() => setConfirmOpen(false)}>
              <div className={styles.libConfirm} role="dialog" aria-modal="true" onClick={e => e.stopPropagation()}>
                <div className={styles.libConfirmTitle}>
                  <Import size={18} style={{ color: "var(--amber)" }} />
                  确认导入世界观
                </div>
                <p className={styles.libConfirmDesc}>
                  确定要将「<strong>{selectedBook?.title}</strong>」的
                  <span className={styles.libConfirmStat}>{worldCodex.characters?.length || 0}</span> 个角色、
                  <span className={styles.libConfirmStat}>{worldCodex.locations?.length || 0}</span> 个地点
                  导入当前项目？
                </p>
                <div className={styles.libConfirmActions}>
                  <button className={clsx(styles.libConfirmBtn, styles.libConfirmBtnGhost)} onClick={() => setConfirmOpen(false)}>
                    取消
                  </button>
                  <button className={clsx(styles.libConfirmBtn, styles.libConfirmBtnPrimary)} onClick={doImport}>
                    <CheckCircle size={14} />
                    确认导入
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

// 格式化字数
function formatWordCount(n) {
  if (!n) return '0字'
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万字`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}千字`
  return `${n}字`
}
