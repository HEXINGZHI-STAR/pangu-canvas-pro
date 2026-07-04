import React, { useState, useEffect, useCallback, useMemo } from 'react'
import {
  BookOpen, Plus, PenTool, Lightbulb, Library, Zap,
  Flame, Clock, Type, ChevronRight, Search, Sparkles,
  TrendingUp, Calendar, ArrowRight, Users, Folder,
  FileText
} from 'lucide-react'
import { useProjectStore } from '../store/project'
import { useWriterStore, getTodayKey } from '../store/writer'
import { useBookStore } from '../store/book'

import styles from './HomePanel.module.css'
import clsx from 'clsx'

/* =========================================================
   HomePanel v4.1 — 书房首页（真实 Store 数据版）
   深夜书房主题，深色为主，琥珀accent
   ========================================================= */

function getGreeting() {
  const h = new Date().getHours()
  if (h < 6) return '夜深了，台灯还亮着'
  if (h < 12) return '早安，今天的故事从哪开始'
  if (h < 18) return '下午好，思维正活跃'
  return '晚上好，最适合写作的时间'
}

// ── 子组件：统计卡片 ────────────────────────────────
function StatCard({ icon: Icon, value, label, accent }) {
  return (
    <div className={styles['hp-stat-card']}>
      <div className={styles['hp-stat-icon']} style={{ color: accent || 'var(--text-dim)' }}>
        <Icon size={20} />
      </div>
      <div className={styles['hp-stat-value']}>{value}</div>
      <div className={styles['hp-stat-label']}>{label}</div>
      
    </div>
  )
}

// ── 子组件：快速入口 ────────────────────────────────
function QuickEntry({ icon: Icon, title, desc, onClick, color }) {
  return (
    <button className={styles['hp-quick-entry']} onClick={onClick}>
      <div className={styles['hp-quick-icon']} style={{ color: color || 'var(--amber)' }}>
        <Icon size={22} />
      </div>
      <div className={styles['hp-quick-text']}>
        <div className={styles['hp-quick-title']}>{title}</div>
        <div className={styles['hp-quick-desc']}>{desc}</div>
      </div>
      <ChevronRight size={16} className={styles['hp-quick-arrow']} />
      
    </button>
  )
}

// ── 子组件：项目卡片 ────────────────────────────────
function ProjectCard({ project, isSelected, onClick }) {
  const wordCount = project.currentWordCount || 0
  const formattedCount = wordCount >= 10000
    ? `${(wordCount / 10000).toFixed(1)}万字`
    : `${wordCount.toLocaleString()}字`

  return (
    <div
      className={clsx(styles['hp-project-card'], isSelected && styles['hp-project-selected'])}
      onClick={onClick}
    >
      <div className={styles['hp-project-cover']}>
        <BookOpen size={28} />
      </div>
      <div className={styles['hp-project-info']}>
        <h4 className={styles['hp-project-name']}>{project.name}</h4>
        <p className={styles['hp-project-desc']}>{project.description || '暂无描述'}</p>
        <div className={styles['hp-project-meta']}>
          <span className={styles['hp-meta-word']}>{formattedCount}</span>
          <span className={styles['hp-meta-genre']}>{project.genre || '未分类'}</span>
          {project.updatedAt && (
            <span className={styles['hp-meta-date']}>
              {new Date(project.updatedAt).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
      </div>
      
    </div>
  )
}

// ── 活动图标映射 ────────────────────────────────
function ActivityIcon({ type }) {
  const iconProps = { size: 14 }
  switch (type) {
    case 'write': return <PenTool {...iconProps} />
    case 'chapter': return <FileText {...iconProps} />
    case 'agent': return <Sparkles {...iconProps} />
    case 'project': return <Folder {...iconProps} />
    default: return <Clock {...iconProps} />
  }
}

// 格式化活动时间
function formatActivityTime(isoTime) {
  if (!isoTime) return ''
  const d = new Date(isoTime)
  const now = new Date()
  const diff = now - d
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
  return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// ── 主组件：HomePanel ───────────────────────────────
export default function HomePanel({
  projects: projectsProp,
  onSelectProject,
  onCreateProject,
  selectedProjectId,
  onTabChange
}) {
  const { projects, projectChapters } = useProjectStore()
  const { dailyStats, writingStreak, recentActivities, loadWritingStats } = useWriterStore()
  const { books } = useBookStore()

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [projectDesc, setProjectDesc] = useState('')
  const [greeting, setGreeting] = useState('')

  // 加载统计数据
  useEffect(() => {
    setGreeting(getGreeting())
    loadWritingStats()
  }, [loadWritingStats])

  // 获取今日统计
  const todayKey = getTodayKey()
  const todayStats = dailyStats[todayKey] || { words: 0, minutes: 0, chapterCount: 0 }

  // 日目标进度
  const dailyGoal = 2000
  const dailyProgress = useMemo(() => {
    return Math.min(100, Math.round((todayStats.words / dailyGoal) * 100))
  }, [todayStats.words])

  // 选中的项目
  const selectedProject = useMemo(() =>
    projects.find(p => p.id === selectedProjectId) || null
  , [projects, selectedProjectId])

  const handleCreate = useCallback(() => {
    if (!projectName.trim()) return
    onCreateProject(projectName.trim(), projectDesc.trim())
    setShowCreateModal(false)
    setProjectName('')
    setProjectDesc('')
  }, [projectName, projectDesc, onCreateProject])

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && e.metaKey) {
      handleCreate()
    }
  }, [handleCreate])

  // streak 火焰表情
  const streakEmoji = writingStreak.count >= 7 ? '🔥' : writingStreak.count >= 3 ? '✨' : '✍️'

  return (
    <div className={styles['hp-panel']}>
      {/* ── 顶部欢迎区 ── */}
      <div className={styles['hp-hero']}>
        <div className={styles['hp-hero-greeting']}>{greeting}</div>
        <h1 className={styles['hp-hero-title']}>欢迎回到书房</h1>
        <p className={styles['hp-hero-subtitle']}>
          {selectedProject
            ? `正在写：《${selectedProject.name}》`
            : '今天想写点什么？'}
        </p>
      </div>

      {/* ── 统计卡片 ── */}
      <div className={styles['hp-stats-grid']}>
        <StatCard
          icon={Type}
          value={todayStats.words.toLocaleString()}
          label="今日写作"
          accent="var(--amber)"
        />
        <StatCard
          icon={Clock}
          value={`${todayStats.minutes}分钟`}
          label="今日时长"
          accent="var(--success)"
        />
        <StatCard
          icon={Flame}
          value={`第${writingStreak.count}天 ${streakEmoji}`}
          label="连续写作"
          accent="var(--warning)"
        />
        <StatCard
          icon={TrendingUp}
          value={`${dailyProgress}%`}
          label={`日目标 ${dailyGoal.toLocaleString()}字`}
          accent={dailyProgress >= 100 ? 'var(--success)' : 'var(--amber)'}
        />
      </div>

      {/* ── 日进度条 ── */}
      <div className={styles['hp-progress-bar']}>
        <div className={styles['hp-progress-track']}>
          <div
            className={styles['hp-progress-fill']}
            style={{ width: `${dailyProgress}%` }}
          />
        </div>
        <span className={styles['hp-progress-text']}>
          {dailyProgress >= 100 ? '今日目标已达成 🎉' : `已写 ${todayStats.words.toLocaleString()} / ${dailyGoal.toLocaleString()} 字`}
        </span>
      </div>

      {/* ── 资源概览 ── */}
      <div className={styles['hp-resource-bar']}>
        <div className={styles['hp-resource-item']}>
          <Folder size={14} />
          <span>{projects.length} 个项目</span>
        </div>
        <div className={styles['hp-resource-item']}>
          <FileText size={14} />
          <span>{projectChapters.length} 个章节</span>
        </div>
        <div className={styles['hp-resource-item']}>
          <BookOpen size={14} />
          <span>{books.length} 本书</span>
        </div>
      </div>

      {/* ── 主内容网格 ── */}
      <div className={styles['hp-main-grid']}>
        {/* 左侧：当前项目 + 快速入口 + 最近活动 */}
        <div className={styles['hp-left-col']}>
          {/* 当前项目 */}
          {selectedProject && (
            <div className={styles['hp-current-project']}>
              <div className={styles['hp-cp-header']}>
                <span className={styles['hp-cp-badge']}>继续写作</span>
                <span className={styles['hp-cp-time']}>
                  <Calendar size={12} />
                  {new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
                </span>
              </div>
              <h3 className={styles['hp-cp-title']}>《{selectedProject.name}》</h3>
              <p className={styles['hp-cp-desc']}>{selectedProject.description || '暂无描述'}</p>
              <button
                className={styles['hp-cp-continue']}
                onClick={() => onTabChange?.('writer')}
              >
                <PenTool size={16} />
                <span>回到写作台</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          {/* 快速入口 */}
          <div className={styles['hp-quick-section']}>
            <h3 className={styles['hp-section-title']}>
              <Sparkles size={16} />
              快速入口
            </h3>
            <div className={styles['hp-quick-list']}>
              <QuickEntry
                icon={Lightbulb}
                title="灵感速记"
                desc="随手记录一个想法，不让它溜走"
                onClick={() => onTabChange?.('inspiration')}
                color="var(--warning)"
              />
              <QuickEntry
                icon={Library}
                title="书库浏览"
                desc="查看你的私人藏书"
                onClick={() => onTabChange?.('library')}
                color="var(--success)"
              />
              <QuickEntry
                icon={Zap}
                title="工作流"
                desc="W0-W5 一键成文"
                onClick={() => onTabChange?.('workflow')}
                color="var(--amber)"
              />
              <QuickEntry
                icon={Users}
                title="世界观"
                desc="管理角色、地点与设定"
                onClick={() => onTabChange?.('codex')}
                color="var(--success)"
              />
            </div>
          </div>

          {/* 最近活动 */}
          <div className={styles['hp-activity-section']}>
            <h3 className={styles['hp-section-title']}>
              <Clock size={16} />
              最近活动
            </h3>
            {recentActivities.length === 0 ? (
              <div className={styles['hp-activity-empty']}>
                <span>暂无活动记录，开始写作吧 ✍️</span>
              </div>
            ) : (
              <div className={styles['hp-activity-list']}>
                {recentActivities.slice(0, 10).map((activity) => (
                  <div key={activity.id} className={styles['hp-activity-item']}>
                    <div className={styles['hp-activity-icon']}>
                      <ActivityIcon type={activity.type} />
                    </div>
                    <span className={styles['hp-activity-title']}>{activity.title}</span>
                    <span className={styles['hp-activity-time']}>{formatActivityTime(activity.time)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 右侧：项目列表 */}
        <div className={styles['hp-right-col']}>
          <div className={styles['hp-projects-header']}>
            <h3 className={styles['hp-section-title']}>
              <BookOpen size={16} />
              我的项目
            </h3>
            <button
              className={styles['hp-new-project-btn']}
              onClick={() => setShowCreateModal(true)}
            >
              <Plus size={14} />
              <span>新建</span>
            </button>
          </div>

          {projects.length === 0 ? (
            <div className={styles['hp-empty-state']}>
              <BookOpen size={40} />
              <p>还没有项目</p>
              <span>点击上方按钮，开始你的第一本书</span>
              <button
                className={styles['hp-empty-btn']}
                onClick={() => setShowCreateModal(true)}
              >
                <Plus size={16} />
                创建项目
              </button>
            </div>
          ) : (
            <div className={styles['hp-projects-list']}>
              {projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  isSelected={project.id === selectedProjectId}
                  onClick={() => onSelectProject?.(project)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── 底部搜索提示 ── */}
      <div className={styles['hp-footer-hint']}>
        <Search size={14} />
        <span>按 <kbd className={styles['hp-kbd']}>⌘</kbd> <kbd className={styles['hp-kbd']}>K</kbd> 打开全局搜索</span>
      </div>

      {/* ── 新建项目弹窗 ── */}
      {showCreateModal && (
        <div className={styles['hp-modal-overlay']} onClick={() => setShowCreateModal(false)}>
          <div className={styles['hp-modal']} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="新建项目">
            <div className={styles['hp-modal-header']}>
              <h3>新建项目</h3>
              <button className={styles['hp-modal-close']} onClick={() => setShowCreateModal(false)} aria-label="关闭">
                ×
              </button>
            </div>
            <div className={styles['hp-modal-body']}>
              <div className={styles['hp-form-group']}>
                <label>项目名称</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="给你的故事起个名字..."
                  autoFocus
                />
              </div>
              <div className={styles['hp-form-group']}>
                <label>项目描述</label>
                <textarea
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  placeholder="一句话描述你的故事..."
                  rows={3}
                />
              </div>
            </div>
            <div className={styles['hp-modal-footer']}>
              <button className={[styles['hp-btn'], styles['hp-btn-ghost']].join(' ')} onClick={() => setShowCreateModal(false)}>
                取消
              </button>
              <button
                className={[styles['hp-btn'], styles['hp-btn-primary']].join(' ')}
                onClick={handleCreate}
                disabled={!projectName.trim()}
              >
                <Plus size={14} />
                创建
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
