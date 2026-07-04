import React, { useState } from 'react'
import { API_ENDPOINTS } from '../constants/api'
import { Search, AlertTriangle, CheckCircle2, XCircle, Loader2, ShieldAlert, Activity } from 'lucide-react'

export default function AuditPanel({
  chapterContent,
  chapterNum,
  genre,
  onClose,
  toast,
}) {
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('deterministic')
  const [detResult, setDetResult] = useState(null)
  const [fullResult, setFullResult] = useState(null)
  const [error, setError] = useState(null)

  const runDeterministic = async () => {
    if (!chapterContent?.trim()) { toast?.('请先输入章节内容', 'error'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_AUDIT_DETERMINISTIC, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '审计失败')
      setDetResult(await res.json())
      toast?.('确定性审计完成', 'success')
    } catch (e) { setError(e.message); toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const runFull = async () => {
    if (!chapterContent?.trim()) { toast?.('请先输入章节内容', 'error'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_AUDIT_FULL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chapterContent,
          genre: genre || '通用',
          chapter_num: chapterNum || 1,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '完整审计失败')
      setFullResult(await res.json())
      toast?.('完整审计完成', 'success')
    } catch (e) { setError(e.message); toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const renderDeterministic = () => {
    if (!detResult) return null
    const { results, passed, total, issues } = detResult
    return (
      <div className="ap-section">
        <div className="ap-summary">
          <span className="ap-summary-badge">
            <CheckCircle2 size={14} /> {passed}/{total} 项通过
          </span>
          <span className="ap-summary-tag">零LLM消耗</span>
        </div>

        <div className="ap-dim-list">
          {results?.map((r, i) => (
            <div key={i} className={`ap-dim-card ${r.passed ? 'ap-dim-ok' : 'ap-dim-warn'}`}>
              <div className="ap-dim-header">
                <span className="ap-dim-num">维度{r.dimension}</span>
                <span className="ap-dim-name">{r.name}</span>
                {r.passed ? <CheckCircle2 size={14} className="ap-icon-ok" /> : <AlertTriangle size={14} className="ap-icon-warn" />}
              </div>
              {r.issues?.map((issue, j) => (
                <div key={j} className="ap-dim-issue">{issue}</div>
              ))}
              {r.details?.length > 0 && (
                <div className="ap-dim-details">
                  {r.details.map((d, j) => <span key={j} className="ap-detail-chip">{d}</span>)}
                </div>
              )}
              {r.ratio > 0 && (
                <div className="ap-dim-ratio">密度: {r.ratio}/3000字</div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="ap-panel">
      <div className="ap-header">
        <h3><ShieldAlert size={18} /> 审计引擎</h3>
        <button className="ap-close-btn" onClick={onClose}>×</button>
      </div>

      <div className="ap-body">
        <div className="ap-tabs">
          <button
            className={`ap-tab ${activeTab === 'deterministic' ? 'active' : ''}`}
            onClick={() => setActiveTab('deterministic')}
          >
            <Activity size={14} /> 规则审计
          </button>
          <button
            className={`ap-tab ${activeTab === 'full' ? 'active' : ''}`}
            onClick={() => setActiveTab('full')}
          >
            <Search size={14} /> 完整审计
          </button>
        </div>

        <button
          className="ap-run-btn"
          onClick={activeTab === 'deterministic' ? runDeterministic : runFull}
          disabled={loading}
        >
          {loading ? <Loader2 size={16} className="spin" /> : <ShieldAlert size={16} />}
          {loading ? '审计中...' : `执行${activeTab === 'deterministic' ? '规则' : '完整'}审计`}
        </button>

        {error && <div className="ap-error">{error}</div>}

        <div className="ap-results">
          {activeTab === 'deterministic' && renderDeterministic()}
          {activeTab === 'full' && fullResult && (
            <div className="ap-section">
              {/* Deterministic part */}
              <h4 className="ap-section-title">确定性规则 (维度20-23)</h4>
              <div className="ap-summary">
                <span className="ap-summary-badge">
                  {fullResult.deterministic.passed}/{fullResult.deterministic.total} 通过
                </span>
              </div>
              {fullResult.deterministic.results?.map((r, i) => (
                <div key={i} className={`ap-dim-card ${r.passed ? 'ap-dim-ok' : 'ap-dim-warn'}`}>
                  <div className="ap-dim-header">
                    <span className="ap-dim-num">维度{r.dimension}</span>
                    {r.passed ? <CheckCircle2 size={14} className="ap-icon-ok" /> : <AlertTriangle size={14} className="ap-icon-warn" />}
                  </div>
                  {r.issues?.map((issue, j) => <div key={j} className="ap-dim-issue">{issue}</div>)}
                </div>
              ))}

              {/* Continuity */}
              {fullResult.continuity?.findings?.length > 0 && (
                <>
                  <h4 className="ap-section-title">连续性检查</h4>
                  <div className="ap-cont-findings">
                    {fullResult.continuity.findings.map((f, i) => (
                      <div key={i} className={`ap-cont-card ap-cont-${f.severity}`}>
                        <div className="ap-cont-header">
                          <span className="ap-cont-cat">{f.category}</span>
                          <span className={`ap-cont-sev ap-sev-${f.severity}`}>{f.severity}</span>
                        </div>
                        <p>{f.message}</p>
                        {f.suggestion && <p className="ap-cont-sugg">建议: {f.suggestion}</p>}
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* Genre Rules */}
              {fullResult.genre_rules && Object.keys(fullResult.genre_rules).length > 0 && (
                <>
                  <h4 className="ap-section-title">题材规则 ({genre || '通用'})</h4>
                  <div className="ap-genre-rules">
                    {fullResult.genre_rules.fatigue_words && (
                      <div className="ap-rule-group">
                        <span className="ap-rule-label">疲劳词</span>
                        <div className="ap-rule-chips">
                          {fullResult.genre_rules.fatigue_words.map((w, i) => (
                            <span key={i} className="ap-rule-chip-warn">{w}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {fullResult.genre_rules.language_rules && (
                      <div className="ap-rule-group">
                        <span className="ap-rule-label">语言规范</span>
                        {fullResult.genre_rules.language_rules.map((r, i) => (
                          <div key={i} className="ap-rule-item">
                            <span className="ap-rule-bad">{r[0]}</span>
                            <span className="ap-rule-good">{r[1]}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {fullResult.genre_rules.prohibitions && (
                      <div className="ap-rule-group">
                        <span className="ap-rule-label">绝对禁止</span>
                        {fullResult.genre_rules.prohibitions.map((p, i) => (
                          <div key={i} className="ap-rule-prohibit">✗ {p}</div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Anti-AI Rules */}
              {fullResult.anti_ai_rules && (
                <>
                  <h4 className="ap-section-title">去AI味5条</h4>
                  <div className="ap-anti-ai">
                    {fullResult.anti_ai_rules.map((rule, i) => (
                      <div key={i} className="ap-anti-ai-item">{i + 1}. {rule}</div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {!detResult && !fullResult && !loading && !error && (
          <div className="ap-empty">
            <ShieldAlert size={48} strokeWidth={1} />
            <p>规则审计：维度20-23纯规则检测（零LLM）</p>
            <p>完整审计：26维+连续性检查+题材规则</p>
          </div>
        )}
      </div>
    </div>
  )
}
