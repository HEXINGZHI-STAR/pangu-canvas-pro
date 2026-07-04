import React, { useState } from 'react'
import { Minimize2, Coins, Copy, Check } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function TokenCompressorPanel({ chapterContent, onClose, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [level, setLevel] = useState('medium')
  const [customText, setCustomText] = useState('')
  const [copied, setCopied] = useState(false)
  const [tokenEstimate, setTokenEstimate] = useState(null)

  const levels = [
    { value: 'light', label: '轻度', desc: '保留90%', color: '#10b981' },
    { value: 'medium', label: '中度', desc: '保留60%', color: '#f59e0b' },
    { value: 'aggressive', label: '激进', desc: '保留30%', color: '#ef4444' },
  ]

  const runCompress = async () => {
    setLoading(true); setError(null)
    const text = customText || chapterContent
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_TOKEN_COMPRESS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, level }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  const runEstimate = async () => {
    const text = customText || chapterContent
    if (!text) return
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_TOKEN_ESTIMATE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      })
      if (!resp.ok) throw new Error('请求失败')
      const data = await resp.json()
      setTokenEstimate(data)
    } catch (e) { /* silent */ }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  const levelColor = levels.find(l => l.value === level)?.color || '#f59e0b'

  return (
    <div className="tc-panel">
      <div className="tc-header">
        <h3><Minimize2 size={14} /> Token压缩器</h3>
        <button className="tc-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="tc-body">
        <div className="tc-level-row">
          {levels.map(l => (
            <button key={l.value}
              className={`tc-level-btn ${level === l.value ? 'active' : ''}`}
              style={level === l.value ? { borderColor: l.color, color: l.color } : {}}
              onClick={() => setLevel(l.value)}>
              <span className="tc-level-label">{l.label}</span>
              <span className="tc-level-desc">{l.desc}</span>
            </button>
          ))}
        </div>

        <textarea className="tc-input" placeholder="输入自定义文本（可选，默认使用当前章节内容）..."
          value={customText} onChange={e => setCustomText(e.target.value)} rows={2} />

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          <button className="tc-run-btn" onClick={runCompress} disabled={loading}>
            <Minimize2 size={14} /> {loading ? '压缩中...' : '压缩提示词'}
          </button>
          <button className="tc-est-btn" onClick={runEstimate}>
            <Coins size={14} /> 估算费用
          </button>
        </div>

        {tokenEstimate && (
          <div className="tc-est-card">
            <div className="tc-est-row"><span>文本长度</span><strong>{tokenEstimate.text_length} 字</strong></div>
            <div className="tc-est-row"><span>预估Token</span><strong>{tokenEstimate.estimated_tokens}</strong></div>
            <div className="tc-est-row"><span>预估费用</span><strong>¥{tokenEstimate.estimated_cost_rmb}</strong></div>
            <div className="tc-est-note">{tokenEstimate.note}</div>
          </div>
        )}

        {error && <div className="tc-error">❌ {error}</div>}

        {!result && !error && (
          <div className="tc-empty"><p>选择压缩级别，点击"压缩提示词"<br/>可节省 60-95% Token 消耗</p></div>
        )}

        {result && (
          <div className="tc-result">
            <div className="tc-savings" style={{ borderColor: levelColor }}>
              <div className="tc-savings-badge" style={{ background: levelColor }}>
                {result.savings.saved_ratio}
              </div>
              <div className="tc-savings-detail">
                节省 {result.savings.saved_tokens} tokens · 约 ¥{result.savings.cost_saved_rmb}
              </div>
            </div>
            <div className="tc-comp-text">
              <div className="tc-comp-label">压缩结果</div>
              <button className="tc-copy-btn" onClick={() => handleCopy(result.full_compressed)}>
                {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? '已复制' : '复制'}
              </button>
            </div>
            <div className="tc-comp-preview">{result.full_compressed}</div>
          </div>
        )}
      </div>
    </div>
  )
}
