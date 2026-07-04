import { useState, useEffect, useCallback } from 'react'
import { Brain, TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle, Copy, RotateCcw, BarChart3, Plus, Target } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const DIM_NAMES = {
  plot_logic: '情节逻辑',
  character: '角色塑造',
  immersion: '沉浸感',
  style_naturalness: '风格自然度',
  foreshadowing: '伏笔处理',
  pacing: '节奏',
  emotional_impact: '情感冲击',
  storyline_coherence: '故事线连贯',
  tonal_variance: '语域方差',
}

const SCORE_COLORS = n => {
  if (n >= 4) return '#16a34a'
  if (n >= 3) return '#d97706'
  return '#dc2626'
}
const SCORE_BG = n => {
  if (n >= 4) return '#dcfce7'
  if (n >= 3) return '#fef3c7'
  return '#fee2e2'
}

export default function PromptOptimizerPanel({ chapterContent = '', chapterNum = 1, onClose, toast }) {
  const [scores, setScores] = useState({})
  const [optimizeResult, setOptimizeResult] = useState(null)
  const [constraints, setConstraints] = useState('')
  const [activeConstraints, setActiveConstraints] = useState({})
  const [dimensions, setDimensions] = useState({})
  const [loading, setLoading] = useState(false)

  // Load current state on mount
  useEffect(() => { loadState() }, [])

  const loadState = async () => {
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_PROMPT_CONSTRAINTS)
      const d = await r.json()
      setActiveConstraints(d.active_constraints || {})
      setDimensions(d.dimensions || {})
      if (d.constraints) setConstraints(d.constraints)
    } catch (e) {
      console.error('Load constraints failed:', e)
    }
  }

  const setScore = (dim, val) => {
    setScores(prev => ({ ...prev, [dim]: parseFloat(val) || 0 }))
  }

  const doOptimize = async () => {
    if (Object.keys(scores).length === 0) {
      toast?.({ type: 'warning', message: '请先设置各维度评分' })
      return
    }
    setLoading(true)
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_PROMPT_OPTIMIZE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scores,
          current_chapter: chapterNum,
        }),
      })
      const d = await r.json()
      setOptimizeResult(d)
      setActiveConstraints(d.active_constraints || {})

      const trendIcons = { improving: '📈', declining: '📉', stable: '➡️' }
      const trendMsg = d.score_trend === 'improving' ? '质量趋势上升 ✅'
        : d.score_trend === 'declining' ? '质量趋势下降 ⚠️'
        : '质量趋势稳定'
      toast?.({ type: d.score_trend === 'declining' ? 'warning' : 'success', message: trendMsg })
    } catch (e) {
      toast?.({ type: 'error', message: '优化失败' })
    }
    setLoading(false)
  }

  const loadConstraints = async () => {
    await loadState()
    if (constraints) {
      toast?.({ type: 'success', message: '约束已加载' })
    }
  }

  const copyConstraints = () => {
    if (constraints) {
      navigator.clipboard.writeText(constraints)
      toast?.({ type: 'success', message: '约束文本已复制' })
    }
  }

  const resetOptimizer = async () => {
    if (!window.confirm('确定要重置优化器？所有历史记录和约束将清空。')) return
    try {
      await fetch(API_ENDPOINTS.ENGINE_PROMPT_RESET, { method: 'POST' })
      setOptimizeResult(null)
      setScores({})
      setActiveConstraints({})
      setConstraints('')
      toast?.({ type: 'info', message: '优化器已重置' })
    } catch (e) {
      toast?.({ type: 'error', message: '重置失败' })
    }
  }

  // Fill scores from quality_judge if it returned scores
  const tryLoadQualityScores = async () => {
    if (!chapterContent) return
    setLoading(true)
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_QUALITY_JUDGE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent, chapter_num: chapterNum, platform: 'qimao', genre: '' }),
      })
      const d = await r.json()
      if (d.overall && d.dimensions) {
        // Map quality_judge dimension names to prompt_optimizer dimension names
        const scoreMap = {}
        if (d.dimensions) {
          d.dimensions.forEach(dim => {
            // Match common dimension names
            const key = Object.keys(DIM_NAMES).find(k =>
              dim.name?.toLowerCase().includes(k) || k.includes(dim.name?.toLowerCase())
            )
            if (key) scoreMap[key] = dim.score || 0
          })
        }
        if (Object.keys(scoreMap).length > 0) {
          setScores(scoreMap)
          toast?.({ type: 'success', message: `已加载质量评审的 ${Object.keys(scoreMap).length} 维评分` })
        } else {
          toast?.({ type: 'info', message: '未能匹配质量评审维度' })
        }
      }
    } catch (e) {
      toast?.({ type: 'warning', message: '加载质量评审评分失败' })
    }
    setLoading(false)
  }

  const activeDimCount = Object.keys(activeConstraints).length
  const dimKeys = Object.keys(DIM_NAMES)

  return (
    <div className="tp-panel">
      {/* Header */}
      <div className="tp-header" style={{ background: '#fdf2f8' }}>
        <h3 style={{ color: '#be185d' }}>
          <Brain size={16} /> Prompt 自优化
        </h3>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="tp-close" onClick={resetOptimizer} title="重置"><RotateCcw size={14} /></button>
          <button className="tp-close" onClick={onClose} title="关闭">&times;</button>
        </div>
      </div>

      {/* Score inputs */}
      <div className="tp-section">
        <div className="tp-label" style={{ justifyContent: 'space-between' }}>
          <span><Target size={14} /> 质量评分 (Ch.{chapterNum})</span>
          {chapterContent && (
            <button className="cp-btn-sm" style={{ fontSize: 10 }} onClick={tryLoadQualityScores} disabled={loading}>
              从质量评审加载
            </button>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 8px', marginBottom: 8 }}>
          {dimKeys.map(dim => (
            <div key={dim} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <label style={{ fontSize: 10, color: '#6b7280', width: 68, textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {DIM_NAMES[dim]}
              </label>
              <input
                type="number"
                className="cis-input-xs"
                min={0} max={5} step={0.5}
                value={scores[dim] ?? ''}
                onChange={e => setScore(dim, e.target.value)}
                style={{ width: 42 }}
                placeholder="-"
              />
              {scores[dim] !== undefined && (
                <span style={{
                  fontSize: 9, padding: '1px 4px', borderRadius: 3,
                  background: SCORE_BG(scores[dim]), color: SCORE_COLORS(scores[dim]),
                  fontWeight: 600,
                  minWidth: 24, textAlign: 'center'
                }}>
                  {scores[dim]}
                </span>
              )}
            </div>
          ))}
        </div>
        <button className="tp-btn tp-btn-primary" onClick={doOptimize} disabled={loading || Object.keys(scores).length === 0}
          style={{ width: '100%', justifyContent: 'center' }}>
          <Brain size={14} /> 生成优化建议
          {loading && '...'}
        </button>
      </div>

      {/* Optimize result */}
      {optimizeResult && (
        <div className="tp-section">
          {/* Trend indicator */}
          <div className="tp-score-row" style={{ marginBottom: 8 }}>
            {optimizeResult.score_trend === 'improving'
              ? <TrendingUp size={16} style={{ color: '#16a34a' }} />
              : optimizeResult.score_trend === 'declining'
                ? <TrendingDown size={16} style={{ color: '#dc2626' }} />
                : <Minus size={16} style={{ color: '#6b7280' }} />
            }
            <span style={{ fontSize: 12, fontWeight: 600, color: optimizeResult.score_trend === 'declining' ? '#dc2626' : '#16a34a' }}>
              {optimizeResult.score_trend === 'improving' ? '质量趋势上升' : optimizeResult.score_trend === 'declining' ? '质量趋势下降' : '质量趋势稳定'}
            </span>
          </div>

          {/* Suggestions */}
          <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, whiteSpace: 'pre-line' }}>
            {optimizeResult.suggestions}
          </div>

          {/* Low dimensions */}
          {optimizeResult.low_dimensions?.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#dc2626', marginBottom: 4 }}>
                <AlertTriangle size={11} style={{ display: 'inline', marginRight: 4 }} />
                低分维度 ({optimizeResult.low_dimensions.length})
              </div>
              <div className="cis-tags">
                {optimizeResult.low_dimensions.map(dim => (
                  <span key={dim} className="cp-char-card-trait" style={{ background: '#fee2e2', color: '#dc2626' }}>
                    {DIM_NAMES[dim] || dim}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Added constraints */}
          {optimizeResult.added_constraints?.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#16a34a', marginBottom: 4 }}>
                <Plus size={11} style={{ display: 'inline', marginRight: 4 }} />
                新增约束 ({optimizeResult.added_constraints.length})
              </div>
              <div className="tp-rules-list">
                {optimizeResult.added_constraints.map((c, i) => (
                  <div key={i} className="tp-rule" style={{ fontSize: 10 }}>
                    <span className="tp-rule-num">{i + 1}.</span> {c}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Removed constraints */}
          {optimizeResult.removed_constraints?.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', marginBottom: 4 }}>
                已移除的约束
              </div>
              <div className="cis-tags">
                {optimizeResult.removed_constraints.map(dim => (
                  <span key={dim} className="cis-tag" style={{ background: '#e5e7eb', color: '#6b7280' }}>
                    {DIM_NAMES[dim] || dim}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active constraints per dimension */}
      {activeDimCount > 0 && (
        <div className="tp-section">
          <div className="tp-label">
            <BarChart3 size={14} /> 活跃约束 ({activeDimCount} 维度)
          </div>
          {Object.entries(activeConstraints).map(([dim, cons]) => (
            cons?.length > 0 && (
              <details key={dim} style={{ marginBottom: 6, fontSize: 11 }}>
                <summary style={{ cursor: 'pointer', color: '#be185d', fontWeight: 600, padding: '4px 0' }}>
                  {DIM_NAMES[dim] || dim} ({cons.length} 条)
                </summary>
                <div style={{ paddingLeft: 12, color: '#4b5563', lineHeight: 1.6 }}>
                  {cons.map((c, i) => <div key={i} style={{ padding: '1px 0' }}>{i + 1}. {c}</div>)}
                </div>
              </details>
            )
          ))}
        </div>
      )}

      {/* Next chapter constraints */}
      {constraints && (
        <div className="tp-section">
          <div className="tp-label" style={{ justifyContent: 'space-between' }}>
            <span><Copy size={14} /> 下章约束</span>
            <button className="tp-copy-btn" onClick={copyConstraints}><Copy size={10} />复制到剪贴板</button>
          </div>
          <pre className="cp-prompt" style={{ maxHeight: 150 }}>{constraints}</pre>
        </div>
      )}

      {/* Dimension reference */}
      <div className="tp-section" style={{ background: '#fdf2f8', borderTop: '1px solid #fce7f3' }}>
        <details style={{ fontSize: 11 }}>
          <summary style={{ cursor: 'pointer', color: '#9d174d', fontWeight: 600, marginBottom: 6 }}>
            9维度约束参考
          </summary>
          {Object.entries(dimensions).slice(0, 4).map(([dim, info]) => (
            <div key={dim} style={{ marginBottom: 6 }}>
              <div style={{ fontSize: 10, fontWeight: 600, color: '#be185d' }}>
                {DIM_NAMES[dim] || dim} (权重: {info.weight})
              </div>
              {info.fixes?.slice(0, 2).map((f, i) => (
                <div key={i} style={{ fontSize: 10, color: '#6b7280', paddingLeft: 8 }}>{f}</div>
              ))}
            </div>
          ))}
        </details>
      </div>
    </div>
  )
}
