import React, { useState, useEffect } from 'react'
import { X, Palette, Gauge, Copy, Check, RefreshCw, Target, BookOpen, MessageSquare, Swords } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const CAT_ICONS = { general: Target, fiction: BookOpen, dialogue: MessageSquare, action: Swords }
const CAT_LABELS = { general: '通用', fiction: '小说', dialogue: '对话', action: '动作' }

export default function TastePanel({ chapterContent = '', onClose, toast }) {
  const [rules, setRules] = useState(null)
  const [scoreResult, setScoreResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [activeCat, setActiveCat] = useState('general')
  const [copied, setCopied] = useState(false)
  const [customText, setCustomText] = useState('')

  useEffect(() => {
    fetch(API_ENDPOINTS.ENGINE_TASTE_RULES)
      .then(r => r.json())
      .then(setRules)
      .catch(() => {})
  }, [])

  const handleScore = async () => {
    const text = customText || chapterContent
    if (!text.trim()) {
      toast?.('请输入文本或确保章节有内容', 'warning')
      return
    }
    setScoring(true)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_TASTE_SCORE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      })
      const data = await res.json()
      setScoreResult(data)
    } catch {
      toast?.('评估失败', 'error')
    } finally {
      setScoring(false)
    }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast?.('已复制到剪贴板')
    setTimeout(() => setCopied(false), 2000)
  }

  const scoreColor = (s) => {
    if (s >= 90) return 'taste-score-green'
    if (s >= 70) return 'taste-score-yellow'
    return 'taste-score-red'
  }

  return (
    <div className="tp-panel">
      <div className="tp-header">
        <h3><Palette size={18} /> 品味规则</h3>
        <button className="tp-close" onClick={onClose}><X size={16} /></button>
      </div>

      {/* 品味评估 */}
      <div className="tp-section">
        <div className="tp-label">
          <Gauge size={14} /> 品味评估
        </div>
        <textarea
          className="tp-textarea"
          value={customText}
          onChange={e => setCustomText(e.target.value)}
          placeholder={chapterContent ? `默认评估当前章节 (${chapterContent.length}字)` : '粘贴要评估的文本...'}
          rows={3}
        />
        <div className="tp-score-row">
          <button className="tp-btn tp-btn-primary" onClick={handleScore} disabled={scoring}>
            {scoring ? <RefreshCw size={14} className="spin" /> : <Gauge size={14} />}
            {scoring ? ' 评估中...' : ' 评估品味'}
          </button>
          {scoreResult && (
            <div className={`tp-score-badge ${scoreColor(scoreResult.score)}`}>
              <span className="tp-score-num">{scoreResult.score}</span>
              <span className="tp-score-total">/100</span>
            </div>
          )}
        </div>

        {scoreResult && (
          <div className="tp-score-detail">
            {scoreResult.issues.length > 0 ? (
              <div className="tp-issues">
                <div className="tp-issues-label">发现问题：</div>
                {scoreResult.issues.map((iss, i) => (
                  <div key={i} className="tp-issue">⚠ {iss}</div>
                ))}
              </div>
            ) : (
              <div className="tp-good">✅ 品味在线，无明显问题</div>
            )}
            {scoreResult.suggestions.length > 0 && (
              <div className="tp-suggestions">
                <div className="tp-suggestions-label">改进建议：</div>
                {scoreResult.suggestions.map((s, i) => (
                  <div key={i} className="tp-suggestion">{s}</div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 规则库 */}
      {rules && (
        <div className="tp-section">
          <div className="tp-label">
            <BookOpen size={14} /> 品味规则库
            <button className="tp-copy-btn" onClick={() => handleCopy(rules.combined)}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>

          <div className="tp-cats">
            {Object.keys(CAT_LABELS).map(cat => {
              const Icon = CAT_ICONS[cat]
              return (
                <button key={cat} className={`tp-cat ${activeCat === cat ? 'active' : ''}`}
                  onClick={() => setActiveCat(cat)}>
                  <Icon size={14} /> {CAT_LABELS[cat]}
                </button>
              )
            })}
          </div>

          <div className="tp-rules-list">
            {(rules[activeCat] || []).map((rule, i) => (
              <div key={i} className="tp-rule">
                <span className="tp-rule-num">{i + 1}.</span>
                {rule}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
