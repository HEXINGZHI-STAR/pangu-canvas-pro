import React, { useState, useEffect } from 'react'
import { BookOpen, Users, FileText, Star, TrendingUp, Clock, Loader2, RefreshCw, Download, BookMarked } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const DEFAULT_STATS = {
  title: '盘古AI演示项目',
  total_chapters: 20,
  chapters_with_content: 5,
  total_characters_count: 12,
  total_words: 45000,
  draft_count: 8,
  avg_review_score: 8.5,
  last_activity: new Date().toISOString(),
  genre: '玄幻',
  reference_chapters: 380,
}

export default function Dashboard({ projectId, toast }) {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  const fetchStats = async () => {
    if (!projectId) {
      setStats(DEFAULT_STATS)
      return
    }
    setLoading(true)
    setHasError(false)
    try {
      const res = await fetch(`${API_ENDPOINTS.PROJECTS}/${projectId}/stats`)
      if (res.ok) {
        setStats(await res.json())
      } else {
        setStats(DEFAULT_STATS)
        setHasError(true)
      }
    } catch (e) {
      console.error('加载统计数据失败:', e)
      setStats(DEFAULT_STATS)
      setHasError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [projectId])

  if (loading) {
    return (
      <div className="dashboard-loading">
        <Loader2 size={20} className="animate-spin" />
        <span>加载仪表盘...</span>
      </div>
    )
  }

  const currentStats = stats || DEFAULT_STATS

  const completionPct = currentStats.total_chapters > 0
    ? Math.round((currentStats.chapters_with_content / currentStats.total_chapters) * 100)
    : 0

  const formatTime = (iso) => {
    if (!iso) return '暂无'
    const d = new Date(iso)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
    return `${d.getMonth() + 1}/${d.getDate()}`
  }

  const exportBook = async (format) => {
    if (!projectId) {
      toast?.info('当前为演示模式，无法导出')
      return
    }
    try {
      const res = await fetch(`${API_ENDPOINTS.DRAFTS}/${projectId}/export`)
      if (!res.ok) { toast?.error('导出失败，暂无草稿'); return }
      const data = await res.json()
      const filename = `${currentStats?.title || '书稿'}`
      if (format === 'txt') {
        const blob = new Blob([data.full_text], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = `${filename}.txt`; a.click()
        URL.revokeObjectURL(url)
        toast?.success('全书TXT已导出')
      } else {
        const chs = data.doc.chapters.map((ch, i) =>
          `\n\n${'─'.repeat(40)}\n\n  ${ch.title}\n\n${ch.content}`
        ).join('')
        const html = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${filename}</title><style>body{font-family:'SimSun',serif;font-size:14px;line-height:1.8;padding:40px;max-width:800px;margin:0 auto}h1{text-align:center;font-size:20px;margin-bottom:8px}h2{text-align:center;font-size:14px;margin-bottom:24px;color:#666}p{text-indent:2em;margin:0 0 8px 0}</style></head><body><h1>${filename}</h1><h2>总字数：${data.doc.total_words.toLocaleString()}</h2>${chs}</body></html>`
        const blob = new Blob([html], { type: 'application/msword;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a'); a.href = url; a.download = `${filename}.doc`; a.click()
        URL.revokeObjectURL(url)
        toast?.success('全书Word已导出')
      }
    } catch (e) {
      toast?.error('导出失败: ' + e.message)
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h3>{currentStats.title || '项目总览'}</h3>
        {hasError && projectId && (
          <span className="dashboard-error-hint">演示数据模式</span>
        )}
        <div className="dashboard-header-actions">
          <button onClick={() => exportBook('txt')} className="dashboard-export-btn" title="导出全书TXT">
            <Download size={13} /> TXT
          </button>
          <button onClick={() => exportBook('word')} className="dashboard-export-btn dashboard-export-word" title="导出全书Word">
            <Download size={13} /> Word
          </button>
          <button onClick={fetchStats} className="dashboard-refresh" title="刷新">
            <RefreshCw size={13} />
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dash-card">
          <div className="dash-icon dash-icon-purple"><FileText size={18} /></div>
          <div className="dash-value">{currentStats.total_chapters}</div>
          <div className="dash-label">计划章节</div>
        </div>

        <div className="dash-card">
          <div className="dash-icon dash-icon-green"><TrendingUp size={18} /></div>
          <div className="dash-value">{completionPct}%</div>
          <div className="dash-label">成文进度 ({currentStats.chapters_with_content}/{currentStats.total_chapters})</div>
        </div>

        <div className="dash-card">
          <div className="dash-icon dash-icon-blue"><Users size={18} /></div>
          <div className="dash-value">{currentStats.total_characters_count}</div>
          <div className="dash-label">角色设定</div>
        </div>

        <div className="dash-card">
          <div className="dash-icon dash-icon-amber"><BookOpen size={18} /></div>
          <div className="dash-value">{currentStats.total_words.toLocaleString()}</div>
          <div className="dash-label">累计字数</div>
        </div>

        <div className="dash-card">
          <div className="dash-icon dash-icon-coral"><FileText size={18} /></div>
          <div className="dash-value">{currentStats.draft_count}</div>
          <div className="dash-label">保存草稿</div>
        </div>

        <div className="dash-card">
          <div className="dash-icon dash-icon-gold"><Star size={18} /></div>
          <div className="dash-value">{currentStats.avg_review_score > 0 ? currentStats.avg_review_score : '-'}</div>
          <div className="dash-label">平均评分 /10</div>
        </div>
      </div>

      <div className="dashboard-meta">
        <div className="dashboard-meta-item">
          <Clock size={12} />
          <span>最近活动：{formatTime(currentStats.last_activity)}</span>
        </div>
        <div className="dashboard-meta-item">
          <span>类型：{currentStats.genre || '未设定'}</span>
        </div>
        {currentStats.reference_chapters > 0 && (
          <div className="dashboard-meta-item">
            <BookMarked size={12} />
            <span>参考书入库 {currentStats.reference_chapters} 章</span>
          </div>
        )}
      </div>

      {completionPct > 0 && (
        <div className="dashboard-progress">
          <div className="dashboard-progress-bar">
            <div className="dashboard-progress-fill" style={{ width: `${completionPct}%` }} />
          </div>
        </div>
      )}
    </div>
  )
}