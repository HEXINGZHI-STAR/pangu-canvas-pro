import React, { useState } from 'react'
import { Fingerprint, RefreshCw, Copy, Check, Zap } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function FingerprintPanel({ chapterContent, onClose, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [aiText, setAiText] = useState(chapterContent || '')
  const [humanText, setHumanText] = useState('')
  const [copied, setCopied] = useState(false)

  const runLearn = async () => {
    if (!aiText || !humanText) { toast?.('请填写AI原文和人工修改版', 'warning'); return }
    setLoading(true); setError(null)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_FINGERPRINT_LEARN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ai_text: aiText, human_text: humanText }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  const loadRules = async () => {
    setLoading(true); setError(null)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_FINGERPRINT_RULES)
      if (!resp.ok) throw new Error('获取规则失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally { setLoading(false) }
  }

  const resetLearner = async () => {
    try {
      await fetch(API_ENDPOINTS.ENGINE_FINGERPRINT_RESET, { method: 'POST' })
      setResult(null); setAiText(chapterContent || ''); setHumanText('')
      toast?.('已重置', 'success')
    } catch (e) { toast?.(e.message, 'error') }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fp-panel">
      <div className="fp-header">
        <h3><Fingerprint size={14} /> 人类指纹</h3>
        <button className="fp-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="fp-body">
        <div className="fp-input-row">
          <label>AI原文</label>
          <textarea className="fp-ta" value={aiText} onChange={e => setAiText(e.target.value)}
            placeholder="AI生成的原文..." rows={3} />
        </div>
        <div className="fp-input-row">
          <label>人工修改版</label>
          <textarea className="fp-ta" value={humanText} onChange={e => setHumanText(e.target.value)}
            placeholder="你修改后的版本..." rows={3} />
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          <button className="fp-learn-btn" onClick={runLearn} disabled={loading}>
            <Zap size={14} /> {loading ? '学习中...' : '学习差异'}
          </button>
          <button className="fp-load-btn" onClick={loadRules}>
            <Fingerprint size={14} /> 已有规则
          </button>
          <button className="fp-reset-btn" onClick={resetLearner}>
            <RefreshCw size={12} />
          </button>
        </div>

        {error && <div className="fp-error">❌ {error}</div>}

        {!result && !error && (
          <div className="fp-empty"><p>输入AI原文和你修改后的版本<br/>系统从差异中学你的写作偏好</p></div>
        )}

        {result && (
          <div className="fp-result">
            <div className="fp-stats">{result.report}</div>

            {result.rules?.length > 0 && (
              <div className="fp-section">
                <div className="fp-section-title">避免 (Avoid)</div>
                {result.rules.filter(r => r.type === 'avoid').map((r, i) => (
                  <div key={i} className="fp-rule-avoid">🚫 {r.rule} (×{r.count})</div>
                ))}
              </div>
            )}
            {result.rules?.length > 0 && (
              <div className="fp-section">
                <div className="fp-section-title">偏好 (Prefer)</div>
                {result.rules.filter(r => r.type === 'prefer').map((r, i) => (
                  <div key={i} className="fp-rule-prefer">✅ {r.rule} (×{r.count})</div>
                ))}
              </div>
            )}

            {result.injection && (
              <div className="fp-injection">
                <div className="fp-inj-header">
                  <span>可注入Prompt的规则</span>
                  <button className="fp-copy-btn" onClick={() => handleCopy(result.injection)}>
                    {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? '已复制' : '复制'}
                  </button>
                </div>
                <pre className="fp-inj-text">{result.injection}</pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
