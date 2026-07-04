import React, { useState, useEffect } from 'react'
import {
  Sliders, RefreshCw, X, Copy, CheckCircle2,
  BookOpen, Zap, Target, Eye, ArrowRight
} from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const PHASE_COLORS = { '起势段': '#22c55e', '攀升段': '#3b82f6', '风暴段': '#f59e0b', '决战段': '#ef4444' }

export default function W2ConfigPanel({
  chapterNum = 1,
  totalChapters = 60,
  chapterTask = '',
  protagonist = '主角',
  platform = 'qimao',
  onApplyPrompt,
  onClose,
  toast
}) {
  const [genres, setGenres] = useState(null)
  const [selectedGenre, setSelectedGenre] = useState('都市情感')
  const [villainLayer, setVillainLayer] = useState('')
  const [previousHooks, setPreviousHooks] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [promptCopied, setPromptCopied] = useState(false)
  const [showPrompt, setShowPrompt] = useState(false)

  useEffect(() => {
    fetch(API_ENDPOINTS.ENGINE_W2_GENRES)
      .then(r => r.json())
      .then(data => {
        setGenres(data)
        if (data.genres && Object.keys(data.genres).length > 0) {
          setSelectedGenre(Object.keys(data.genres)[0])
        }
      })
      .catch(() => {})
  }, [])

  const currentGene = genres?.genres?.[selectedGenre]

  const runEnhance = async () => {
    setLoading(true)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_W2_ENHANCE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genre: selectedGenre,
          chapter_num: chapterNum,
          chapter_task: chapterTask,
          protagonist,
          platform,
          total_chapters: totalChapters,
          previous_hooks: previousHooks.length > 0 ? previousHooks : null,
          villain_layer: villainLayer,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '增强失败')
      const data = await res.json()
      setResult(data)
      toast?.('W2增强Prompt已生成', 'success')
    } catch (e) {
      toast?.(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const copyPrompt = () => {
    if (!result?.prompt) return
    navigator.clipboard.writeText(result.prompt).then(() => {
      setPromptCopied(true)
      setTimeout(() => setPromptCopied(false), 2000)
    })
  }

  const applyPrompt = () => {
    if (!result?.prompt) return
    onApplyPrompt?.(result.prompt)
    toast?.('Prompt已应用到写作车间', 'success')
  }

  const toggleHook = (hookName) => {
    setPreviousHooks(prev =>
      prev.includes(hookName) ? prev.filter(h => h !== hookName) : [...prev, hookName]
    )
  }

  return (
    <div className="w2-panel">
      {/* Header */}
      <div className="w2-header">
        <div className="w2-header-left">
          <Sliders size={16} className="w2-header-icon" />
          <span>W2 题材增强引擎</span>
          {result?.meta?.phase && (
            <span className="w2-phase-badge" style={{ background: PHASE_COLORS[result.meta.phase] }}>
              {result.meta.phase}
            </span>
          )}
        </div>
        <button className="qj-btn-icon" onClick={onClose}><X size={14} /></button>
      </div>

      <div className="w2-body">
        {/* Genre Selector */}
        <div className="w2-section">
          <div className="w2-section-label">
            <BookOpen size={13} />
            <span>题材选择</span>
          </div>
          <div className="w2-genre-grid">
            {genres?.genres && Object.entries(genres.genres).map(([name, gene]) => (
              <button
                key={name}
                className={`w2-genre-chip ${selectedGenre === name ? 'active' : ''}`}
                onClick={() => setSelectedGenre(name)}
                title={`目标: ${gene.audience} | 爽点: ${gene.爽点?.join(', ')}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Current Genre Info */}
        {currentGene && (
          <div className="w2-gene-info">
            <div className="w2-gene-row">
              <span className="w2-gene-label">目标读者</span>
              <span className="w2-gene-value">{currentGene.audience}</span>
            </div>
            <div className="w2-gene-row">
              <span className="w2-gene-label">核心爽点</span>
              <div className="w2-gene-tags">
                {currentGene.爽点?.map((sp, i) => (
                  <span key={i} className="w2-tag">{sp}</span>
                ))}
              </div>
            </div>
            <div className="w2-gene-row">
              <span className="w2-gene-label">关键要素</span>
              <span className="w2-gene-value">{currentGene.关键要素}</span>
            </div>
            <div className="w2-gene-row">
              <span className="w2-gene-label">节奏</span>
              <span className="w2-gene-value">{currentGene.节奏}</span>
            </div>
            {currentGene.反派配置 && (
              <div className="w2-gene-row">
                <span className="w2-gene-label">反派配置</span>
                <div className="w2-gene-tags">
                  {Object.entries(currentGene.反派配置).map(([layer, role]) => {
                    if (role === '—') return null
                    return <span key={layer} className="w2-tag w2-villain">{layer}: {role}</span>
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Previous Hooks */}
        <div className="w2-section">
          <div className="w2-section-label">
            <Eye size={13} />
            <span>最近钩子类型（避免重复）</span>
          </div>
          <div className="w2-hook-toggles">
            {['悬念钩', '反转钩', '情绪钩', '信息钩', '危机钩'].map(hook => (
              <button
                key={hook}
                className={`w2-hook-toggle ${previousHooks.includes(hook) ? 'active' : ''}`}
                onClick={() => toggleHook(hook)}
              >
                {hook}
              </button>
            ))}
          </div>
        </div>

        {/* Villain Layer */}
        <div className="w2-section">
          <div className="w2-section-label">
            <Target size={13} />
            <span>反派层级</span>
          </div>
          <div className="w2-villain-select">
            {[
              { value: '', label: '自动' },
              { value: '小', label: '小反派(炮灰)' },
              { value: '中', label: '中反派(对手)' },
              { value: '大', label: '大反派(Boss)' },
              { value: '隐藏', label: '隐藏反派' },
            ].map(opt => (
              <button
                key={opt.value}
                className={`w2-villain-chip ${villainLayer === opt.value ? 'active' : ''}`}
                onClick={() => setVillainLayer(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Run Button */}
        <button className="w2-run-btn" onClick={runEnhance} disabled={loading}>
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <Zap size={14} />}
          <span>{loading ? '生成中...' : '生成增强Prompt'}</span>
        </button>

        {/* Result Meta */}
        {result?.meta && (
          <div className="w2-meta">
            <span className="w2-meta-item">
              <BookOpen size={12} /> {result.meta.genre} · 第{result.meta.chapter}章
            </span>
            <span className="w2-meta-item">
              <Zap size={12} /> 推荐钩子: {result.meta.recommended_hook}
            </span>
            <span className="w2-meta-item">
              <Target size={12} /> 推荐反派: {result.meta.recommended_villain?.layer}层 - {result.meta.recommended_villain?.role}
            </span>
          </div>
        )}

        {/* Prompt Preview */}
        {result?.prompt && (
          <div className="w2-prompt-section">
            <div className="w2-prompt-header" onClick={() => setShowPrompt(!showPrompt)}>
              <Eye size={13} />
              <span>预览增强Prompt</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, opacity: 0.5 }}>{showPrompt ? '收起' : '展开'}</span>
            </div>
            {showPrompt && (
              <div className="w2-prompt-content">
                <pre>{result.prompt}</pre>
              </div>
            )}
            <div className="w2-prompt-actions">
              <button className="w2-prompt-btn" onClick={copyPrompt}>
                {promptCopied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                {promptCopied ? '已复制' : '复制Prompt'}
              </button>
              <button className="w2-prompt-btn w2-apply-btn" onClick={applyPrompt}>
                <ArrowRight size={13} />
                应用到写作车间
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
