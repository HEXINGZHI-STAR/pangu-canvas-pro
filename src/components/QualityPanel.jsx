import React, { useState } from 'react'
import {
  Shield, RefreshCw, ChevronDown, ChevronRight, X,
  AlertTriangle, CheckCircle, Zap, Target, BarChart2
} from 'lucide-react'
import { useEnginePanel } from '../hooks/engine'

const DIM_NAMES = {
  plot_logic: { name: '情节逻辑', icon: '📖' },
  character: { name: '角色塑造', icon: '👤' },
  immersion: { name: '沉浸感', icon: '🌊' },
  style_naturalness: { name: '风格自然度', icon: '✍️' },
  foreshadowing: { name: '伏笔处理', icon: '🔮' },
  pacing: { name: '节奏', icon: '⚡' },
  emotional_impact: { name: '情感冲击', icon: '💥' },
  storyline_coherence: { name: '故事线连贯', icon: '🔗' },
  tonal_variance: { name: '语域方差', icon: '🎭' },
}

const GATE_COLORS = {
  pass: '#22c55e', polish: '#d4af37', revise: '#f59e0b',
  review: '#ef4444', rewrite: '#dc2626'
}

export default function QualityPanel({
  chapterContent = '',
  chapterNum = 1,
  totalChapters = 60,
  genre = '',
  platform = 'qimao',
  onClose,
  toast
}) {
  const [expandedDims, setExpandedDims] = useState({})
  const [expandedBlacklist, setExpandedBlacklist] = useState(false)

  const { result, loading, error, run } = useEnginePanel('/api/engine/quality/judge', {
    toast,
    defaultBody: {
      text: chapterContent,
      chapter_num: chapterNum,
      total_chapters: totalChapters,
      platform: 'qimao',
      genre,
    },
  })

  const runJudge = () => {
    if (!chapterContent.trim()) {
      toast?.('请先打开一个章节', 'warning')
      return
    }
    run({
      text: chapterContent,
      chapter_num: chapterNum,
      total_chapters: totalChapters,
      platform: 'qimao',
      genre,
    })
  }

  const toggleDim = (key) => {
    setExpandedDims(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const ScoreBar = ({ score, max = 5 }) => (
    <div className="qj-score-bar-track">
      <div
        className="qj-score-bar-fill"
        style={{
          width: `${(score / max) * 100}%`,
          background: score >= 4 ? '#22c55e' : score >= 3 ? '#d4af37' : score >= 2 ? '#f59e0b' : '#ef4444'
        }}
      />
    </div>
  )

  return (
    <div className="qj-panel">
      {/* Header */}
      <div className="qj-header">
        <div className="qj-header-left">
          <Shield size={16} className="qj-header-icon" />
          <span>盘古质量评审</span>
          {result && (
            <span className="qj-header-badge" style={{ color: GATE_COLORS[result.recommendation] }}>
              {result.gate_action}
            </span>
          )}
        </div>
        <div className="qj-header-right">
          <button className="qj-btn qj-btn-run" onClick={runJudge} disabled={loading}>
            {loading ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <Zap size={14} />
            )}
            <span>{loading ? '评审中...' : result ? '重新评审' : '开始评审'}</span>
          </button>
          <button className="qj-btn-icon" onClick={onClose}><X size={14} /></button>
        </div>
      </div>

      <div className="qj-body">
        {error && (
          <div className="qj-error">
            <AlertTriangle size={20} />
            <p>{error}</p>
            <button onClick={runJudge}>重试</button>
          </div>
        )}
        {!result && !loading && !error && (
          <div className="qj-empty">
            <Shield size={40} />
            <h3>质量评审引擎</h3>
            <p>9维度评分 + 120条AI黑名单 + 平台硬门</p>
            <p className="qj-empty-hint">点击"开始评审"分析当前章节</p>
          </div>
        )}

        {result && (
          <>
            {/* Overall Score */}
            <div className="qj-overall">
              <div className="qj-overall-left">
                <div className="qj-overall-score" style={{ color: GATE_COLORS[result.recommendation] }}>
                  {result.overall}
                </div>
                <div className="qj-overall-max">/ 5</div>
              </div>
              <div className="qj-overall-right">
                <div className="qj-overall-gate" style={{ background: GATE_COLORS[result.recommendation] }}>
                  {result.recommendation === 'pass' ? '✅ 通过' :
                   result.recommendation === 'polish' ? '✨ 润色' :
                   result.recommendation === 'revise' ? '🔧 修订' :
                   result.recommendation === 'review' ? '⏸️ 审核' : '🔄 重写'}
                </div>
                <div className="qj-overall-action">{result.gate_action}</div>
              </div>
            </div>

            {/* 9 Dimension Scores */}
            <div className="qj-section">
              <div className="qj-section-title">
                <BarChart2 size={14} />
                <span>9维度评分</span>
              </div>
              {Object.entries(DIM_NAMES).map(([key, dim]) => {
                const s = result.scores?.[key] || {}
                return (
                  <div key={key} className="qj-dim-item">
                    <div className="qj-dim-header" onClick={() => toggleDim(key)}>
                      <span className="qj-dim-icon">{dim.icon}</span>
                      <span className="qj-dim-name">{dim.name}</span>
                      <ScoreBar score={s.score || 3} />
                      <span className="qj-dim-score" style={{ color: (s.score || 3) >= 4 ? '#22c55e' : (s.score || 3) >= 3 ? '#d4af37' : '#ef4444' }}>
                        {s.score || '?'}/5
                      </span>
                      {expandedDims[key] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                    </div>
                    {expandedDims[key] && (
                      <div className="qj-dim-detail">
                        <p>{s.reason || '无详细评估'}</p>
                        {s.evidence && <span className="qj-dim-evidence">证据: {s.evidence}</span>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Issues & Strengths */}
            <div className="qj-grid-2">
              {result.issues?.length > 0 && (
                <div className="qj-section">
                  <div className="qj-section-title">
                    <AlertTriangle size={14} />
                    <span>问题 ({result.issues.length})</span>
                  </div>
                  <ul className="qj-list qj-issues">
                    {result.issues.map((issue, i) => (
                      <li key={i}>❌ {issue}</li>
                    ))}
                  </ul>
                </div>
              )}
              {result.strengths?.length > 0 && (
                <div className="qj-section">
                  <div className="qj-section-title">
                    <CheckCircle size={14} />
                    <span>亮点 ({result.strengths.length})</span>
                  </div>
                  <ul className="qj-list qj-strengths">
                    {result.strengths.map((s, i) => (
                      <li key={i}>✅ {s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Blacklist Stats */}
            {result.blacklist_stats && (
              <div className="qj-section">
                <div className="qj-section-title" onClick={() => setExpandedBlacklist(!expandedBlacklist)} style={{ cursor: 'pointer' }}>
                  <Target size={14} />
                  <span>AI黑名单统计</span>
                  <span className="qj-badge">{result.blacklist_stats.total_hits}次命中</span>
                  <span className="qj-badge">{result.blacklist_stats.hits_per_kchar}/千字</span>
                  <span style={{ marginLeft: 'auto' }}>{expandedBlacklist ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</span>
                </div>
                {expandedBlacklist && result.blacklist_stats.by_category && (
                  <div className="qj-blacklist-detail">
                    {Object.entries(result.blacklist_stats.by_category).map(([cat, hits]) => (
                      <div key={cat} className="qj-bl-cat">
                        <div className="qj-bl-cat-name">{cat}</div>
                        <div className="qj-bl-words">
                          {hits.map((h, i) => (
                            <span key={i} className="qj-bl-word">
                              "{h.word}" ×{h.count}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Platform Hard Gates */}
            {result.platform_gate_results?.length > 0 && (
              <div className="qj-section">
                <div className="qj-section-title">
                  <Shield size={14} />
                  <span>平台硬门 ({platform})</span>
                </div>
                {result.platform_gate_results.map((gate, i) => (
                  <div key={i} className={`qj-gate-item qj-gate-${gate.status}`}>
                    <span>{gate.status === 'pass' ? '✅' : '❌'}</span>
                    <span className="qj-gate-id">{gate.gate_id}</span>
                    <span className="qj-gate-detail">{gate.detail}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Cross Verify */}
            {result.cross_verify && (
              <div className="qj-section">
                <div className="qj-section-title">
                  <EyeIcon size={14} />
                  <span>多视角交叉验证</span>
                  <span className="qj-badge">{result.cross_verify.overall_consensus}</span>
                </div>
                <div className="qj-cross-grid">
                  {Object.entries(result.cross_verify.perspectives || {}).map(([name, info]) => (
                    <div key={name} className={`qj-cross-item qj-cross-${info.verdict === '通过' ? 'pass' : 'warn'}`}>
                      <div className="qj-cross-name">{name}</div>
                      <div className="qj-cross-score">{info.score}</div>
                      <div className="qj-cross-verdict">{info.verdict}</div>
                    </div>
                  ))}
                </div>
                {result.cross_verify.contradictions?.length > 0 && (
                  <ul className="qj-list qj-issues">
                    {result.cross_verify.contradictions.map((c, i) => (
                      <li key={i}>⚠️ {c}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Risk Flags */}
            {result.risk_flags?.length > 0 && (
              <div className="qj-section">
                <div className="qj-section-title">
                  <AlertTriangle size={14} />
                  <span>风险标记</span>
                </div>
                <div className="qj-risk-flags">
                  {result.risk_flags.map((flag, i) => (
                    <span key={i} className="qj-risk-flag">⚠️ {flag}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Required Fixes */}
            {result.required_fixes?.length > 0 && (
              <div className="qj-section">
                <div className="qj-section-title">
                  <Target size={14} />
                  <span>需修复项</span>
                </div>
                {result.required_fixes.map((fix, i) => (
                  <div key={i} className="qj-fix-item">
                    <span className="qj-fix-dim">{DIM_NAMES[fix.dimension]?.name || fix.dimension}</span>
                    <span className="qj-fix-score">({fix.score}/5)</span>
                    <span className="qj-fix-instruction">{fix.instruction}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function EyeIcon({ size }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}
