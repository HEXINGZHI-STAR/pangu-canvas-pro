import React, { useState, useEffect, useCallback } from 'react'
import {
  BookOpen, Sparkles, PenTool, Edit3, Shield, Palette, Brain,
  LayoutGrid, ChevronRight, Play, Loader2, Download, Trash2,
  RefreshCw, Send, Users, MapPin, Calendar, Link2, Plus,
  Edit2, Languages, Layers,
  Globe, Clock, ClipboardCheck, TrendingUp, Eye, Wand2, Hash,
  Lightbulb, Puzzle, ArrowRight, ArrowLeft, CheckCircle, AlertTriangle,
  RotateCcw, History, Bookmark, Target, Award, Flame, Library,
  Moon, Sun
} from 'lucide-react'
import { useToast, ToastContainer } from './components/Toast'
import { useShortcuts, ShortcutHelp } from './hooks/shortcuts'
import AgentPage from './pages/AgentPage'
import HomePanel from './pages/HomePanel'
import WriterPanel from './pages/WriterPanel'
import InspirationPanel from './pages/InspirationPanel'
import LibraryPanel from './pages/LibraryPanel'
import CodexPanel from './pages/CodexPanel'
import InkLoader from './components/InkLoader'
import { KeyboardShortcutProvider } from './components/KeyboardShortcutProvider'
import ShortcutBadge from './components/ShortcutBadge'
import CommandPalette from './components/CommandPalette'
import WorkflowPanel from './pages/WorkflowPanel'
import { useProjectStore } from './store/project'
import { useWriterStore } from './store/writer'
import { useAgentStore } from './store/agent'
import { useBookStore } from './store/book'
import { useInspirationStore } from './store/inspiration'
import { useThemeStore } from './hooks/theme'
import './index.css'
import styles from './AppFull.module.css'
import clsx from 'clsx'

const AGENTS = [
  { id: 'architect', name: '架构师', icon: Sparkles, color: 'var(--amber)', desc: '设计三幕式结构、角色弧线、情节节奏', role: 'Master Story Planner' },
  { id: 'scribe', name: '写作助手', icon: PenTool, color: 'var(--success)', desc: '深POV写作、对话创作、感官描写', role: 'Prose Craftsman' },
  { id: 'editor', name: '编辑', icon: Edit3, color: 'var(--amber)', desc: '逐行编辑、节奏优化、对话打磨', role: 'Literary Editor' },
  { id: 'guardian', name: '守护者', icon: Shield, color: 'var(--error)', desc: '角色一致性、时间线验证、逻辑检查', role: 'Continuity Guardian' },
  { id: 'curator', name: '风格顾问', icon: Palette, color: 'var(--warning)', desc: '声音一致性、句式优化、节奏控制', role: 'Style Curator' },
]

const GENRES = [
  { id: 'xuanhuan', name: '玄幻/仙侠', desc: '修炼、境界、法宝' },
  { id: 'history', name: '历史/权谋', desc: '朝堂、战争、谋略' },
  { id: 'urban', name: '都市', desc: '日常、商战、异能' },
  { id: 'sci-fi', name: '科幻', desc: '星际、AI、未来' },
  { id: 'mystery', name: '悬疑/无限流', desc: '解谜、恐怖、轮回' },
  { id: 'healing', name: '治愈', desc: '温暖、日常、成长' },
]

const PLATFORMS = [
  { id: 'qimao', name: '七猫', rule: '爽感>悬念>情感，章末强钩子' },
  { id: 'fanqie', name: '番茄', rule: '300字出冲突，800字一爽点' },
  { id: 'qidian', name: '起点', rule: '设定严谨，逻辑自洽' },
  { id: 'zhihu', name: '知乎', rule: '克制留白，心理恐怖' },
  { id: 'jinjiang', name: '晋江', rule: '细腻五感，情感渗透' },
]

const WRITING_STAGES = [
  { id: 0, name: 'W0', title: '主旨锚定', desc: '确定故事核心钩子', icon: Target },
  { id: 1, name: 'W1', title: '设定预处理', desc: '建立世界观和角色', icon: Globe },
  { id: 2, name: 'W2', title: '正文初稿', desc: '生成章节初稿', icon: PenTool },
  { id: 3, name: 'W3', title: '逻辑质检', desc: '检查逻辑一致性', icon: Shield },
  { id: 4, name: 'W4', title: '文笔精修', desc: '优化文字质量', icon: Palette },
  { id: 5, name: 'W5', title: '导出收尾', desc: '完成并导出', icon: Download },
]

const THEME_CYCLE = {
  dark: 'light',
  light: 'sepia',
  sepia: 'dark',
}

const THEME_ICON = {
  dark: Sun,
  light: BookOpen,
  sepia: Moon,
}

export default function AppFull() {
  const { toasts, removeToast, toast } = useToast()

  // 只保留路由和全局UI
  const [activeTab, setActiveTab] = useState('home')
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)

  // 主题
  const theme = useThemeStore(state => state.theme)
  const setTheme = useThemeStore(state => state.setTheme)

  // 从 Store 读取所有业务状态（使用 selector 避免无限循环）
  const projects = useProjectStore(state => state.projects)
  const selectedProjectId = useProjectStore(state => state.selectedProjectId)
  const currentProject = useProjectStore(state => state.currentProject)
  const projectChapters = useProjectStore(state => state.projectChapters)
  const loadProjectChapters = useProjectStore(state => state.loadProjectChapters)
  const setProjects = useProjectStore(state => state.setProjects)
  const setSelectedProjectId = useProjectStore(state => state.setSelectedProjectId)
  const setCurrentProject = useProjectStore(state => state.setCurrentProject)

  const writingContent = useWriterStore(state => state.writingContent)
  const writingLoading = useWriterStore(state => state.writingLoading)
  const writingResult = useWriterStore(state => state.writingResult)
  const workflowStage = useWriterStore(state => state.workflowStage)
  const workflowResults = useWriterStore(state => state.workflowResults)
  const workflowLoading = useWriterStore(state => state.workflowLoading)
  const setWritingContent = useWriterStore(state => state.setWritingContent)
  const setWritingLoading = useWriterStore(state => state.setWritingLoading)
  const setWritingResult = useWriterStore(state => state.setWritingResult)
  const setWorkflowStage = useWriterStore(state => state.setWorkflowStage)
  const setWorkflowResults = useWriterStore(state => state.setWorkflowResults)
  const setWorkflowLoading = useWriterStore(state => state.setWorkflowLoading)

  const genre = useAgentStore(state => state.genre)
  const platform = useAgentStore(state => state.platform)
  const setGenre = useAgentStore(state => state.setGenre)
  const setPlatform = useAgentStore(state => state.setPlatform)

  const characters = useBookStore(state => state.worldCodex.characters)
  const locations = useBookStore(state => state.worldCodex.locations)

  const inspirationSeeds = useInspirationStore(state => state.inspirationSeeds)
  const materialLibrary = useInspirationStore(state => state.materialLibrary)
  const selectedSeeds = useInspirationStore(state => state.selectedSeeds)
  const mashupResult = useInspirationStore(state => state.mashupResult)
  const setInspirationSeeds = useInspirationStore(state => state.setInspirationSeeds)
  const setMaterialLibrary = useInspirationStore(state => state.setMaterialLibrary)
  const setSelectedSeeds = useInspirationStore(state => state.setSelectedSeeds)
  const setMashupResult = useInspirationStore(state => state.setMashupResult)

  useEffect(() => {
    loadProjects()
    loadInspirationData()
  }, [])

  // 保留 Ctrl+1~7 标签切换
  useEffect(() => {
    const TAB_SHORTCUTS = ['home', 'writer', 'library', 'agent', 'inspiration', 'workflow', 'codex']
    const handleKeyDown = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      const ctrl = e.ctrlKey || e.metaKey
      if (ctrl && e.key >= '1' && e.key <= '7') {
        e.preventDefault()
        const idx = parseInt(e.key) - 1
        if (idx < TAB_SHORTCUTS.length) {
          setActiveTab(TAB_SHORTCUTS[idx])
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const loadProjects = useCallback(async () => {
    try {
      const response = await fetch('/api/projects')
      if (response.ok) {
        const data = await response.json()
        const projectsList = data.projects || []
        setProjects(projectsList)
        if (projectsList.length > 0) {
          setSelectedProjectId(projectsList[0].id)
          setCurrentProject(projectsList[0])
          await loadProjectChapters(projectsList[0].id)
        }
      }
    } catch (error) {
      console.error('加载项目失败:', error)
    }
  }, [setProjects, setSelectedProjectId, setCurrentProject, loadProjectChapters])

  const loadInspirationData = useCallback(async () => {
    try {
      const [seeds, library] = await Promise.all([
        fetch('/api/inspiration-seeds'),
        fetch('/api/material-library')
      ])
      if (seeds.ok) setInspirationSeeds((await seeds.json()).seeds || [])
      if (library.ok) setMaterialLibrary((await library.json()).library || [])
    } catch (error) {
      console.error('加载灵感数据失败:', error)
    }
  }, [setInspirationSeeds, setMaterialLibrary])

  const loadProjectData = useCallback(async (projectId) => {
    try {
      const [chars, locs] = await Promise.all([
        fetch(`/api/projects/${projectId}/characters`),
        fetch(`/api/projects/${projectId}/locations`)
      ])
      if (chars.ok) {
        const charData = await chars.json()
        useBookStore.getState().setWorldCodex({ characters: charData })
      }
      if (locs.ok) {
        const locData = await locs.json()
        useBookStore.getState().setWorldCodex({ locations: locData })
      }
    } catch (error) {
      console.error('加载项目数据失败:', error)
    }
  }, [])

  useEffect(() => {
    if (selectedProjectId) {
      loadProjectData(selectedProjectId)
      loadProjectChapters(selectedProjectId)
    }
  }, [selectedProjectId, loadProjectData, loadProjectChapters])

  const createProject = useCallback(async (name, description = '') => {
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description })
      })
      if (response.ok) {
        const project = await response.json()
        setProjects(prev => [...prev, project])
        setSelectedProjectId(project.id)
        setCurrentProject(project)
        toast('项目创建成功', 'success')
      }
    } catch (error) {
      toast('创建失败: ' + error.message, 'error')
    }
  }, [toast, setProjects, setSelectedProjectId, setCurrentProject])

  const generateContent = useCallback(async () => {
    if (!writingContent.trim()) return
    setWritingLoading(true)
    try {
      const response = await fetch('/api/continue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: writingContent,
          style: '续写',
          max_length: 800,
          temperature: 0.7
        }),
      })
      if (response.ok) {
        const data = await response.json()
        setWritingResult(data.content)
        setWritingContent(prev => prev + data.content)
        toast('生成成功', 'success')
      } else {
        const err = await response.json()
        toast(err.detail || '生成失败', 'error')
      }
    } catch (error) {
      toast('生成失败: ' + error.message, 'error')
    } finally {
      setWritingLoading(false)
    }
  }, [writingContent, toast])

  const getRandomInspiration = useCallback(async () => {
    try {
      const response = await fetch('/api/inspiration/random', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: 3 })
      })
      if (response.ok) {
        const data = await response.json()
        setSelectedSeeds(data.inspirations)
        toast('灵感已生成', 'success')
      }
    } catch (error) {
      toast('获取灵感失败: ' + error.message, 'error')
    }
  }, [toast])

  const doMashup = useCallback(async () => {
    if (selectedSeeds.length < 2) {
      toast('请至少选择2个创意元素', 'warning')
      return
    }
    try {
      const response = await fetch('/api/inspiration/mashup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seed1: selectedSeeds[0].keyword,
          seed2: selectedSeeds[1].keyword,
          seed3: selectedSeeds[2]?.keyword
        })
      })
      if (response.ok) {
        const data = await response.json()
        setMashupResult(data)
        toast('创意融合成功', 'success')
      }
    } catch (error) {
      toast('融合失败: ' + error.message, 'error')
    }
  }, [selectedSeeds, toast])

  const runWorkflowStage = useCallback(async (stageId) => {
    setWorkflowLoading(true)
    try {
      const response = await fetch('/api/workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage_id: stageId,
          project_id: selectedProjectId,
          input_data: {
            content: writingContent,
            genre,
            platform,
            characters: characters.slice(0, 5),
            locations: locations.slice(0, 5),
            previous_results: workflowResults
          },
          temperature: 0.7
        }),
      })
      if (response.ok) {
        const data = await response.json()
        setWorkflowResults(prev => [...prev, data])
        if (stageId === 2 && data.result?.chapter_content) {
          setWritingContent(data.result.chapter_content)
        }
        if (stageId === 4 && data.result?.polished_content) {
          setWritingContent(data.result.polished_content)
        }
        toast(`${WRITING_STAGES[stageId].title}完成`, 'success')
      } else {
        const err = await response.json()
        toast(err.detail || '执行失败', 'error')
      }
    } catch (error) {
      toast('执行失败: ' + error.message, 'error')
    } finally {
      setWorkflowLoading(false)
    }
  }, [selectedProjectId, writingContent, genre, platform, characters, locations, workflowResults, toast])

  const handleSeedToggle = useCallback((seed) => {
    setSelectedSeeds(prev => {
      const exists = prev.find(s => s.keyword === seed.keyword)
      if (exists) {
        return prev.filter(s => s.keyword !== seed.keyword)
      }
      if (prev.length >= 3) {
        toast('最多选择3个元素', 'warning')
        return prev
      }
      return [...prev, seed]
    })
  }, [toast])

  const handleThemeToggle = useCallback(() => {
    setTheme(THEME_CYCLE[theme])
  }, [theme, setTheme])

  const tabs = [
    { id: 'home', label: '书房', icon: BookOpen },
    { id: 'writer', label: '写作', icon: PenTool },
    { id: 'library', label: '书库', icon: Library },
    { id: 'agent', label: '助手', icon: Brain },
    { id: 'inspiration', label: '灵感', icon: Lightbulb },
    { id: 'workflow', label: '流程', icon: ArrowRight },
    { id: 'codex', label: '世界观', icon: Users },
  ]

  // 快捷键 handlers
  const handlers = {
    saveDraft: () => {
      const content = useWriterStore.getState().writingContent
      localStorage.setItem('pangu_draft_autosave', JSON.stringify({
        content,
        savedAt: new Date().toISOString(),
      }))
      toast('草稿已保存', 'success')
    },
    generateW2: () => {
      runWorkflowStage(2)
    },
    runReview: () => {
      const editorAgent = AGENTS.find(a => a.id === 'editor')
      if (editorAgent) {
        useAgentStore.getState().selectAgent(editorAgent)
        setActiveTab('agent')
        toast('AI评审已启动', 'success')
      }
    },
    openSearch: () => {
      setCommandPaletteOpen(true)
    },
    exportChapter: () => {
      const content = useWriterStore.getState().writingContent
      const title = currentProject?.name || 'untitled'
      if (!content) {
        toast('当前无内容可导出', 'warning')
        return
      }
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast('当前章节已导出', 'success')
    },
    exportBook: () => {
      const chapters = useProjectStore.getState().projectChapters
      if (!chapters || chapters.length === 0) {
        toast('暂无章节可导出', 'warning')
        return
      }
      const fullText = chapters.map(ch => `## ${ch.title}\n\n${ch.content || ''}`).join('\n\n---\n\n')
      const title = currentProject?.name || 'untitled'
      const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${title}_全书.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast('全书已导出', 'success')
    },
    newChapter: async () => {
      const projectId = useProjectStore.getState().selectedProjectId
      if (!projectId) {
        toast('请先选择一个项目', 'warning')
        return
      }
      try {
        await useProjectStore.getState().createChapter(projectId, {
          title: `新章节 ${new Date().toLocaleDateString()}`,
          content: ''
        })
        toast('新章节已创建', 'success')
      } catch (error) {
        toast('创建章节失败', 'error')
      }
    },
    nextTab: () => {
      const tabIds = tabs.map(t => t.id)
      const currentIdx = tabIds.indexOf(activeTab)
      const nextIdx = (currentIdx + 1) % tabIds.length
      setActiveTab(tabIds[nextIdx])
    },
    escape: () => {
      if (commandPaletteOpen) {
        setCommandPaletteOpen(false)
      }
    },
  }

  const { showHelp, setShowHelp, shortcuts } = useShortcuts(handlers)

  const ThemeIcon = THEME_ICON[theme]

  return (
    <KeyboardShortcutProvider>
      <div className={styles.appFull}>
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <aside className={styles.appSidebar}>
        <div className={styles.sidebarLogo}>
          <BookOpen size={22} className="text-amber" />
        </div>
        <nav className={styles.sidebarNav}>
          {tabs.map((tab, index) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                className={clsx(styles.sidebarNavItem, isActive && styles.sidebarNavItemActive)}
                onClick={() => setActiveTab(tab.id)}
                title={tab.label}
                aria-label={tab.label}
                aria-pressed={isActive}
              >
                <Icon size={20} />
                {isActive && <span className={styles.sidebarActiveIndicator} />}
                <ShortcutBadge keyLabel={String(index + 1)} />
              </button>
            )
          })}
        </nav>
        <div className={styles.sidebarFooter}>
          <button
            className={styles.themeToggleBtn}
            onClick={handleThemeToggle}
            title={`当前主题: ${theme}，点击切换`}
            aria-label="切换主题"
          >
            <ThemeIcon size={18} />
          </button>
          {currentProject && (
            <span className={styles.sidebarProjectDot} title={currentProject.name} />
          )}
          <div className={styles.sidebarCmdHint} onClick={() => setCommandPaletteOpen(true)} title="⌘K 打开命令面板" role="button" aria-label="打开命令面板" tabIndex={0}>
            <kbd>⌘K</kbd>
          </div>
        </div>
      </aside>

      <main className={styles.appMain}>
        <div className={styles.pageTurnWrapper} key={activeTab}>
          {activeTab === 'home' && <HomePanel
            projects={projects}
            onSelectProject={(p) => { setSelectedProjectId(p.id); setCurrentProject(p) }}
            onCreateProject={createProject}
            selectedProjectId={selectedProjectId}
            onTabChange={setActiveTab}
          />}

          {activeTab === 'writer' && <WriterPanel
            content={writingContent}
            onContentChange={setWritingContent}
            onGenerate={generateContent}
            loading={writingLoading}
            genre={genre}
            platform={platform}
            onGenreChange={setGenre}
            onPlatformChange={setPlatform}
            selectedProjectId={selectedProjectId}
            currentProject={currentProject}
            projectChapters={projectChapters}
          />}

          {activeTab === 'agent' && <AgentPage
            context={{
              projectDir: currentProject?.id || '',
              onInsert: (content) => {
                useWriterStore.getState().setWritingContent(prev => {
                  if (!prev) return content
                  return prev + '\n\n' + content
                })
              }
            }}
          />}

          {activeTab === 'library' && <LibraryPanel />}

          {activeTab === 'inspiration' && <InspirationPanel
            seeds={inspirationSeeds}
            selectedSeeds={selectedSeeds}
            onSeedToggle={handleSeedToggle}
            onRandom={getRandomInspiration}
            onMashup={doMashup}
            mashupResult={mashupResult}
            materialLibrary={materialLibrary}
          />}

          {activeTab === 'workflow' && <WorkflowPanel
            stages={WRITING_STAGES}
            currentStage={workflowStage}
            onStageSelect={setWorkflowStage}
            onRunStage={runWorkflowStage}
            loading={workflowLoading}
            results={workflowResults}
            content={writingContent}
          />}

          {activeTab === 'codex' && <CodexPanel
            characters={characters}
            locations={locations}
            onAddCharacter={(name, desc) => {
              fetch(`/api/projects/${selectedProjectId}/characters`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description: desc })
              }).then(() => loadProjectData(selectedProjectId))
            }}
            onAddLocation={(name, desc) => {
              fetch(`/api/projects/${selectedProjectId}/locations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, description: desc })
              }).then(() => loadProjectData(selectedProjectId))
            }}
            selectedProjectId={selectedProjectId}
          />}
        </div>
      </main>


    </div>
    <InkLoader visible={workflowLoading || writingLoading} text="盘古" />
      {commandPaletteOpen && (
        <CommandPalette
          onClose={() => setCommandPaletteOpen(false)}
          onNavigate={(view) => {
            const viewMap = {
              'dashboard': 'home',
              'writer': 'writer',
              'library': 'library',
              'agent': 'agent',
              'copilot': 'agent',
              'codex': 'codex',
              'corkboard': 'home',
              'canvas': 'home',
              'inspiration': 'inspiration',
              'workflow': 'workflow',
            }
            setActiveTab(viewMap[view] || 'home')
            setCommandPaletteOpen(false)
          }}
          activeView={activeTab}
        />
      )}
      {showHelp && (
        <ShortcutHelp shortcuts={shortcuts} onClose={() => setShowHelp(false)} />
      )}
    </KeyboardShortcutProvider>
  )
}
