import styles from './WriterPanel.module.css'
import clsx from 'clsx'
import React, { useState, useRef, useEffect, useCallback } from 'react'
import {
  FileText, Expand, Users, MapPin, MessageCircle, Sparkles,
  Save, Send, ChevronRight, ChevronLeft, Plus,
  Maximize2, Minimize2, BookOpen, Type, Clock, Flame,
  Loader2, FolderPlus, FilePlus, AlertTriangle, Check
} from 'lucide-react'
import { useProjectStore } from '../store/project'
import RichTextEditor from '../components/RichTextEditor'
import { useWriterStore, getTodayKey } from '../store/writer'
import { useToast } from '../components/Toast'

/* ============================================================
   WriterPanel v4.1 — 动态章节管理（后端驱动）
   ============================================================ */

export default function WriterPanel({
  content,
  onContentChange,
  onGenerate,
  loading,
  genre,
  platform,
  onGenreChange,
  onPlatformChange,
  selectedProjectId,
  currentProject,
  projectChapters
}) {
  const { createProject, createChapter, updateChapter, loadChapterContent } = useProjectStore()
  const { trackWordCount, updateDailyStats, loadWritingStats, addActivity, setLastTrackedWordCount } = useWriterStore()
  const writingStreak = useWriterStore(state => state.writingStreak)

  /* ---------- 状态 ---------- */
  const [focusMode, setFocusMode] = useState(false)
  const [aiPanelOpen, setAiPanelOpen] = useState(true)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState([])
  const [aiLoading, setAiLoading] = useState(false)
  const [wordCount, setWordCount] = useState(0)
  const [writeTime, setWriteTime] = useState(0)
  const [isTyping, setIsTyping] = useState(false)
  const [activeChapterId, setActiveChapterId] = useState(null)
  const [showGenrePicker, setShowGenrePicker] = useState(false)
  const [showPlatformPicker, setShowPlatformPicker] = useState(false)

  /* ---------- 新增：章节管理状态 ---------- */
  const [showCreateProjectModal, setShowCreateProjectModal] = useState(false)
  const [showCreateChapterModal, setShowCreateChapterModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [projectForm, setProjectForm] = useState({ name: '', genre: 'xuanhuan', platform: 'qimao' })
  const [chapterForm, setChapterForm] = useState({ title: '', chapterNumber: '' })

  const editorRef = useRef(null)
  const timerRef = useRef(null)
  const typingTimerRef = useRef(null)
  const saveTimerRef = useRef(null)
  const isChapterSwitching = useRef(false)

  /* ---------- 常量 ---------- */
  const GENRES = [
    { id: 'xuanhuan', name: '玄幻' },
    { id: 'history', name: '历史' },
    { id: 'urban', name: '都市' },
    { id: 'sci-fi', name: '科幻' },
    { id: 'mystery', name: '悬疑' },
    { id: 'healing', name: '治愈' },
  ]

  const PLATFORMS = [
    { id: 'qimao', name: '七猫' },
    { id: 'fanqie', name: '番茄' },
    { id: 'qidian', name: '起点' },
    { id: 'zhihu', name: '知乎' },
    { id: 'jinjiang', name: '晋江' },
  ]

  const quickActions = [
    { label: '续写', icon: FileText, prompt: '请根据上文续写下一段，保持原有风格和节奏' },
    { label: '扩写', icon: Expand, prompt: '请将这段描写扩写得更细腻，增加感官细节' },
    { label: '人物', icon: Users, prompt: '请为这段场景增加人物心理描写和动作细节' },
    { label: '场景', icon: MapPin, prompt: '请扩写这段场景，增加环境氛围描写' },
    { label: '对话', icon: MessageCircle, prompt: '请为这段情节写一段自然的对话' },
    { label: '润色', icon: Sparkles, prompt: '请润色这段文字，让语言更流畅优美' },
  ]

  const activeChapter = projectChapters?.find(ch => ch.id === activeChapterId) || null

  /* ---------- 字数 & 计时 ---------- */
  useEffect(() => {
    const count = (content || '').replace(/\s/g, '').length
    setWordCount(count)
  }, [content])

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setWriteTime(prev => prev + 1)
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  /* ---------- 加载写作统计 ---------- */
  useEffect(() => {
    loadWritingStats()
  }, [loadWritingStats])

  /* ---------- 同步写作时长到 Store ---------- */
  useEffect(() => {
    if (writeTime > 0 && writeTime % 60 === 0) {
      const minutes = Math.floor(writeTime / 60)
      const { dailyStats } = useWriterStore.getState()
      const todayKey = getTodayKey()
      const todayStats = dailyStats[todayKey] || { words: 0, minutes: 0 }
      if (minutes > todayStats.minutes) {
        updateDailyStats(null, minutes)
      }
    }
  }, [writeTime, updateDailyStats])

  /* ---------- 自动保存（防抖 3 秒） ---------- */
  useEffect(() => {
    if (!activeChapterId || !currentProject?.id || isChapterSwitching.current) return
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      handleSaveChapter(activeChapterId, content, true)
    }, 3000)
    return () => clearTimeout(saveTimerRef.current)
  }, [content, activeChapterId, currentProject])

  /* ---------- Focus Mode 快捷键 (Esc) ---------- */
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setFocusMode(prev => !prev)
      }
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
      }
      if (e.key === 'Tab' && e.shiftKey) {
        e.preventDefault()
        setAiPanelOpen(prev => !prev)
      }
      if (e.key === 'b' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setLeftPanelOpen(prev => !prev)
      }
      if (e.key === 's' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        if (activeChapterId && currentProject?.id) {
          handleSaveChapter(activeChapterId, content)
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [activeChapterId, currentProject, content])

  /* ---------- AI 调用 ---------- */
  const callAI = useCallback(async (promptOverride) => {
    const text = promptOverride || aiInput.trim()
    if (!text) return

    const userMsg = { role: 'user', content: text, time: new Date().toLocaleTimeString() }
    setAiMessages(prev => [...prev, userMsg])
    setAiInput('')
    setAiLoading(true)

    try {
      const response = await fetch('/api/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: (content || '') + '\n\n【指令】' + text,
          style: '续写',
          max_length: 800,
          temperature: 0.7
        })
      })

      if (response.ok) {
        const data = await response.json()
        const aiMsg = {
          role: 'assistant',
          content: data.content,
          time: new Date().toLocaleTimeString()
        }
        setAiMessages(prev => [...prev, aiMsg])
      } else {
        const err = await response.json()
        setAiMessages(prev => [...prev, {
          role: 'assistant',
          content: '⚠️ ' + (err.detail || '调用失败'),
          time: new Date().toLocaleTimeString(),
          isError: true
        }])
      }
    } catch (error) {
      setAiMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ 网络错误: ' + error.message,
        time: new Date().toLocaleTimeString(),
        isError: true
      }])
    } finally {
      setAiLoading(false)
    }
  }, [aiInput, content])

  /* ---------- 插入 AI 内容到编辑器 ---------- */
  const insertToEditor = useCallback((text) => {
    const currentHtml = content || ''
    const insertHtml = '<p>' + text.replace(/\n/g, '</p><p>') + '</p>'
    const newContent = currentHtml + insertHtml
    onContentChange(newContent)
    useWriterStore.getState().trackWordCount(newContent.replace(/<[^>]*>/g, ''))
    useWriterStore.getState().addActivity({
      type: 'agent',
      title: 'AI 辅助写作',
      desc: text.slice(0, 50) + (text.length > 50 ? '...' : '')
    })
  }, [content, onContentChange])

  /* ---------- 处理输入 ---------- */
  const handleContentChange = (html) => {
    onContentChange(html)
    setIsTyping(true)
    clearTimeout(typingTimerRef.current)
    typingTimerRef.current = setTimeout(() => setIsTyping(false), 1000)
    const tempDiv = document.createElement('div')
    tempDiv.innerHTML = html
    trackWordCount(tempDiv.textContent || '')
  }

  /* ---------- 格式化时间 ---------- */
  const fmtTime = (sec) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}分${s}秒`
  }

  /* ---------- 章节操作 ---------- */
  const handleChapterClick = async (chapter) => {
    if (activeChapterId === chapter.id) return

    // 保存当前章节（静默，不记录活动）
    if (activeChapterId && currentProject?.id) {
      await handleSaveChapter(activeChapterId, content, true)
    }

    isChapterSwitching.current = true
    setActiveChapterId(chapter.id)
    setSaveError(null)

    try {
      const data = await loadChapterContent(currentProject.id, chapter.id)
      onContentChange(data.content || '')
      // 设置字数跟踪基准，避免切换回来后重复计数
      const chapterWords = (data.content || '').replace(/\s/g, '').length
      setLastTrackedWordCount(chapterWords)
    } catch (err) {
      console.error('加载章节内容失败:', err)
      onContentChange('')
      setLastTrackedWordCount(0)
    } finally {
      setTimeout(() => { isChapterSwitching.current = false }, 100)
    }
  }

  const handleSaveChapter = async (chapterId, chapterContent, silent = false) => {
    if (!currentProject?.id || !chapterId) return
    setSaving(true)
    try {
      await updateChapter(currentProject.id, chapterId, { content: chapterContent })
      setSaveError(null)
      if (!silent) {
        const chapter = projectChapters?.find(ch => ch.id === chapterId)
        addActivity({
          type: 'write',
          title: chapter ? `保存章节「${chapter.title}」` : '保存章节',
          projectId: currentProject.id
        })
      }
    } catch (err) {
      setSaveError('保存失败')
      console.error(err)
    } finally {
      setSaving(false)
    }
  }

  const handleCreateProject = async () => {
    if (!projectForm.name.trim()) return
    try {
      await createProject(projectForm)
      setShowCreateProjectModal(false)
      setProjectForm({ name: '', genre: 'xuanhuan', platform: 'qimao' })
    } catch (err) {
      setSaveError('创建项目失败')
    }
  }

  const handleCreateChapter = async () => {
    if (!currentProject?.id || !chapterForm.title.trim()) return
    try {
      const newChapter = {
        title: chapterForm.title,
        chapter_number: chapterForm.chapterNumber ? parseInt(chapterForm.chapterNumber) : undefined,
        status: 'draft'
      }
      const data = await createChapter(currentProject.id, newChapter)
      setShowCreateChapterModal(false)
      setChapterForm({ title: '', chapterNumber: '' })
      if (data.id) {
        setActiveChapterId(data.id)
        onContentChange(data.content || '')
        addActivity({
          type: 'chapter',
          title: `新建章节「${newChapter.title}」`,
          projectId: currentProject.id
        })
      }
    } catch (err) {
      setSaveError('创建章节失败')
    }
  }

  /* ============================================================
     渲染
     ============================================================ */
  return (
    <div className={clsx(styles.wpRoot, focusMode && styles.wpFocus)}>
      {/* ---------- 左侧章节栏 ---------- */}
      {!focusMode && (
        <aside className={clsx(styles.wpLeft, (leftPanelOpen ? styles.wpLeftOpen : styles.wpLeftClosed))}>
          <div className={styles.wpLeftHeader}>
            <BookOpen size={16} />
            <span>章节</span>
            <button className={styles.wpLeftToggle} onClick={() => setLeftPanelOpen(false)} title="收起 (Ctrl+B)">
              <ChevronLeft size={14} />
            </button>
          </div>

          {/* A. 无项目 */}
          {!currentProject ? (
            <div className={styles.wpLeftEmpty}>
              <BookOpen size={32} style={{ color: 'var(--wp-text-faint)', marginBottom: 12 }} />
              <p className={styles.wpEmptyText}>暂无项目，点击创建新项目</p>
              <button className={styles.wpEmptyBtn} onClick={() => setShowCreateProjectModal(true)}>
                <FolderPlus size={16} />
                <span>创建新项目</span>
              </button>
            </div>
          ) : projectChapters.length === 0 ? (
            /* B. 有项目但无章节 */
            <div className={styles.wpLeftEmpty}>
              <p className={styles.wpProjectName}>{currentProject.name}</p>
              <p className={styles.wpEmptyText}>暂无章节</p>
              <button className={styles.wpEmptyBtn} onClick={() => setShowCreateChapterModal(true)}>
                <FilePlus size={16} />
                <span>添加章节</span>
              </button>
            </div>
          ) : (
            /* C. 有章节 */
            <>
              <div className={styles.wpProjectHeader}>
                <span className={styles.wpProjectName}>{currentProject.name}</span>
              </div>
              <div className={styles.wpLeftList} role="list" aria-label="章节列表">
                {projectChapters.map((ch) => (
                  <button
                    key={ch.id}
                    className={clsx(styles.wpChapterItem, activeChapterId === ch.id && styles.wpChapterActive, ch.status === 'done' && styles.wpChapterDone)}
                    onClick={() => handleChapterClick(ch)}
                    role="listitem"
                    aria-current={activeChapterId === ch.id ? 'true' : undefined}
                  >
                    <span className={clsx(styles.wpChapterDot, styles['wp-chapter-dot-' + (ch.status || 'todo')])} />
                    <span className={styles.wpChapterTitle}>{ch.title}</span>
                    {ch.status === 'done' && <Check size={12} />}
                  </button>
                ))}
                <button className={styles.wpChapterAdd} onClick={() => setShowCreateChapterModal(true)}>
                  <Plus size={14} />
                  <span>添加章节</span>
                </button>
              </div>
            </>
          )}

          <div className={styles.wpLeftFooter}>
            {saving && (
              <div className={styles.wpStatRow}>
                <Loader2 size={12} className={styles.wpSpinner} />
                <span>保存中...</span>
              </div>
            )}
            {saveError && (
              <div className={clsx(styles.wpStatRow, styles.wpSaveError)}>
                <AlertTriangle size={12} />
                <span>{saveError}</span>
              </div>
            )}
            <div className={styles.wpStatRow}>
              <Type size={12} />
              <span>{wordCount.toLocaleString()} 字</span>
            </div>
            <div className={styles.wpStatRow}>
              <Clock size={12} />
              <span>今日 {fmtTime(writeTime)}</span>
            </div>
            <div className={styles.wpStatRow}>
              <Flame size={12} />
              <span>连续 {writingStreak.count} 天</span>
            </div>
          </div>
        </aside>
      )}

      {/* 左侧收起状态的小按钮 */}
      {!focusMode && !leftPanelOpen && (
        <button className={styles.wpLeftReveal} onClick={() => setLeftPanelOpen(true)} title="展开章节栏 (Ctrl+B)">
          <ChevronRight size={14} />
        </button>
      )}

      {/* ---------- 中间写作区 ---------- */}
      <main className={styles.wpCenter}>
        {/* 顶部栏（Focus Mode 隐藏） */}
        {!focusMode && (
          <header className={styles.wpCenterHeader}>
            <div className={styles.wpBreadcrumb}>
              <span className={styles.wpBreadcrumbProject}>{currentProject?.name || '未选择项目'}</span>
              <ChevronRight size={14} className={styles.wpBreadcrumbSep} />
              <span className={styles.wpBreadcrumbChapter}>{activeChapter?.title || '写作'}</span>
            </div>
            <div className={styles.wpHeaderActions}>
              <button className={styles.wpHeaderBtn} onClick={() => setFocusMode(true)} title="进入专注模式 (Esc)">
                <Maximize2 size={14} />
                <span>专注模式</span>
              </button>
              <button className={styles.wpHeaderBtn} onClick={() => activeChapterId && currentProject?.id && handleSaveChapter(activeChapterId, content)} title="保存 (Ctrl+S)">
                <Save size={14} />
                <span>{saving ? '保存中' : '保存'}</span>
              </button>
            </div>
          </header>
        )}

        {/* Focus Mode 下的极简退出按钮 */}
        {focusMode && (
          <button className={styles.wpFocusExit} onClick={() => setFocusMode(false)} title="退出专注模式 (Esc)">
            <Minimize2 size={16} />
          </button>
        )}

        {/* 纸张编辑器 */}
        <div className={styles.wpPaperArea}>
          <div className={styles.wpPaper}>
            <RichTextEditor
              content={content}
              onChange={handleContentChange}
              placeholder="开始写作……"
              height="500px"
              
            />
            {isTyping && (
              <div className={styles.wpTypingIndicator}>
                <span className={styles.wpTypingDot} />
                <span className={styles.wpTypingDot} />
                <span className={styles.wpTypingDot} />
              </div>
            )}
          </div>
        </div>

        {/* 底部快捷指令栏（Focus Mode 隐藏） */}
        {!focusMode && (
          <footer className={styles.wpFooter}>
            <div className={styles.wpQuickActions}>
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <button
                    key={action.label}
                    className={styles.wpQuickBtn}
                    onClick={() => {
                      if (action.label === '续写') {
                        onGenerate && onGenerate()
                      } else {
                        callAI(action.prompt)
                      }
                    }}
                    title={action.prompt}
                    disabled={loading || aiLoading}
                  >
                    <Icon size={14} />
                    <span>{action.label}</span>
                  </button>
                )
              })}
            </div>
            <div className={styles.wpFooterMeta}>
              <span>{wordCount.toLocaleString()} 字</span>
              <span className={styles.wpFooterDivider}>·</span>
              <span>{fmtTime(writeTime)}</span>
              <span className={styles.wpFooterDivider}>·</span>
              <span className={styles.wpMetaPicker}>
                <button className={styles.wpMetaPill} onClick={() => setShowGenrePicker(v => !v)}>
                  {GENRES.find(g => g.id === genre)?.name || genre}
                </button>
                {showGenrePicker && (
                  <span className={styles.wpMetaPopover}>
                    {GENRES.map(g => (
                      <button key={g.id} className={clsx(styles.wpMetaOption, genre === g.id && styles.wpMetaActive)} onClick={() => { onGenreChange(g.id); setShowGenrePicker(false); }}>
                        {g.name}
                      </button>
                    ))}
                  </span>
                )}
              </span>
              <span className={styles.wpFooterDivider}>·</span>
              <span className={styles.wpMetaPicker}>
                <button className={styles.wpMetaPill} onClick={() => setShowPlatformPicker(v => !v)}>
                  {PLATFORMS.find(p => p.id === platform)?.name || platform}
                </button>
                {showPlatformPicker && (
                  <span className={styles.wpMetaPopover}>
                    {PLATFORMS.map(p => (
                      <button key={p.id} className={clsx(styles.wpMetaOption, platform === p.id && styles.wpMetaActive)} onClick={() => { onPlatformChange(p.id); setShowPlatformPicker(false); }}>
                        {p.name}
                      </button>
                    ))}
                  </span>
                )}
              </span>
            </div>
          </footer>
        )}
      </main>

      {/* ---------- 右侧 AI 面板 ---------- */}
      {!focusMode && (
        <aside className={clsx(styles.wpRight, (aiPanelOpen ? styles.wpRightOpen : styles.wpRightClosed))}>
          <div className={styles.wpRightHeader}>
            <Sparkles size={16} style={{ color: 'var(--amber)' }} />
            <span>AI 助手</span>
            <button className={styles.wpRightToggle} onClick={() => setAiPanelOpen(false)} title="收起 (Shift+Tab)">
              <ChevronRight size={14} />
            </button>
          </div>

          <div className={styles.wpRightMessages}>
            {aiMessages.length === 0 ? (
              <div className={styles.wpAiEmpty}>
                <Sparkles size={32} style={{ color: 'var(--text-faint)', marginBottom: 12 }} />
                <p>有什么可以帮你的？</p>
                <p className={styles.wpAiEmptyHint}>输入指令或点击快捷按钮</p>
                <div className={styles.wpAiSuggestions}>
                  {['帮我续写下一段', '润色这段文字', '写一段对话', '生成场景描写'].map((s) => (
                    <button key={s} className={styles.wpAiSuggestion} onClick={() => callAI(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              aiMessages.map((msg, idx) => (
                <div key={idx} className={clsx(styles.wpAiMessage, styles['wp-ai-' + msg.role])}>
                  <div className={styles.wpAiBubble}>
                    <div className={styles.wpAiContent}>{msg.content}</div>
                    <div className={styles.wpAiMeta}>
                      <span>{msg.time}</span>
                      {msg.role === 'assistant' && !msg.isError && (
                        <button className={styles.wpAiInsert} onClick={() => insertToEditor(msg.content)}>
                          插入编辑器
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
            {aiLoading && (
              <div className={clsx(styles.wpAiMessage, styles.wpAiAssistant)}>
                <div className={styles.wpAiBubble}>
                  <div className={styles.wpAiLoading}>
                    <span className={styles.wpAiLoadingDot} />
                    <span className={styles.wpAiLoadingDot} />
                    <span className={styles.wpAiLoadingDot} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className={styles.wpRightInput}>
            <textarea
              className={styles.wpAiInput}
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="输入指令，按 Enter 发送…"
              rows={2}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  callAI()
                }
              }}
            />
            <div className={styles.wpAiInputActions}>
              <span className={styles.wpAiHint}>Enter 发送 · Shift+Enter 换行</span>
              <button className={styles.wpAiSend} onClick={() => callAI()} disabled={aiLoading || !aiInput.trim()}>
                <Send size={14} />
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* 右侧收起状态的小按钮 */}
      {!focusMode && !aiPanelOpen && (
        <button className={styles.wpRightReveal} onClick={() => setAiPanelOpen(true)} title="展开 AI 面板 (Shift+Tab)">
          <Sparkles size={14} />
        </button>
      )}

      {/* ---------- 弹窗：创建项目 ---------- */}
      {showCreateProjectModal && (
        <div className={styles.wpModalOverlay} onClick={() => setShowCreateProjectModal(false)}>
          <div className={styles.wpModalContent} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.wpModalTitle}>创建新项目</h3>
            <div className={styles.wpModalBody}>
              <label>项目名称</label>
              <input
                value={projectForm.name}
                onChange={(e) => setProjectForm(p => ({ ...p, name: e.target.value }))}
                placeholder="输入项目名称"
                autoFocus
              />
              <label>题材</label>
              <select value={projectForm.genre} onChange={(e) => setProjectForm(p => ({ ...p, genre: e.target.value }))}>
                {GENRES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
              <label>平台</label>
              <select value={projectForm.platform} onChange={(e) => setProjectForm(p => ({ ...p, platform: e.target.value }))}>
                {PLATFORMS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className={styles.wpModalFooter}>
              <button className={clsx(styles.wpModalBtn, styles.wpModalBtnSecondary)} onClick={() => setShowCreateProjectModal(false)}>取消</button>
              <button className={clsx(styles.wpModalBtn, styles.wpModalBtnPrimary)} onClick={handleCreateProject}>创建</button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- 弹窗：添加章节 ---------- */}
      {showCreateChapterModal && (
        <div className={styles.wpModalOverlay} onClick={() => setShowCreateChapterModal(false)}>
          <div className={styles.wpModalContent} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.wpModalTitle}>添加章节</h3>
            <div className={styles.wpModalBody}>
              <label>章节标题</label>
              <input
                value={chapterForm.title}
                onChange={(e) => setChapterForm(p => ({ ...p, title: e.target.value }))}
                placeholder="输入章节标题"
                autoFocus
              />
              <label>章节编号</label>
              <input
                type="number"
                value={chapterForm.chapterNumber}
                onChange={(e) => setChapterForm(p => ({ ...p, chapterNumber: e.target.value }))}
                placeholder="如：1, 2, 3..."
              />
            </div>
            <div className={styles.wpModalFooter}>
              <button className={clsx(styles.wpModalBtn, styles.wpModalBtnSecondary)} onClick={() => setShowCreateChapterModal(false)}>取消</button>
              <button className={clsx(styles.wpModalBtn, styles.wpModalBtnPrimary)} onClick={handleCreateChapter}>添加</button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          样式
          ============================================================ */}
    </div>
  )
}
