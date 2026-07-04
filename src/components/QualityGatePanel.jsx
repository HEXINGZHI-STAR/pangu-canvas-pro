import React, { useState } from 'react'
import { API_ENDPOINTS } from '../constants/api'
import { Shield, CheckCircle2, XCircle, AlertTriangle, Loader2, ArrowRight } from 'lucide-react'

const STEP_NAMES = {
  memory: '记忆更新',
  consistency: '一致性检查',
  style: '风格校准',
  copyedit: '校稿润色',
  gate: '门禁检查',
}

const STEP_ICONS = {
  memory: '🧠',
  consistency: '🔗',
  style: '🎨',
  copyedit: '✏️',
  gate: '🚦',
}

export default function QualityGatePanel({
  chapterContent,
  chapterNum,
  onClose,
  toast,
}) {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const runGate = async () => {
    if (!chapterContent?.trim()) {
      toast?.('请先输入章节内容', 'error')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_GATE_RUN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chapterContent,
          chapter_num: chapterNum || 1,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '门禁检查失败')
      setResult(await res.json())
      toast?.('门禁检查完成', 'success')
    } catch (e) {
      setError(e.message)
      toast?.(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const renderSteps = () => {
    if (!result?.steps) return null
    const stepKeys = ['memory', 'consistency', 'style', 'copyedit', 'gate']

    return (
      <div className="qg-steps">
        {stepKeys.map((key, i) => {
          const step = result.steps[key]
          if (!step) return null
          const passed = step.passed
          return (
            <React.Fragment key={key}>
              {i > 0 && <ArrowRight size={14} className="qg-step-arrow" />}
              <div className={`qg-step ${passed ? 'qg-step-pass' : 'qg-step-fail'}`}>
                <div className="qg-step-icon">
                  {passed ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                </div>
                <div className="qg-step-info">
                  <span className="qg-step-name">
                    {STEP_ICONS[key]} {STEP_NAMES[key] || key}
                  </span>
                  <span className="qg-step-score">评分: {step.score?.toFixed(1) || '-'}</span>
                </div>
                {step.issues?.length > 0 && (
                  <div className="qg-step-issues">
                    {step.issues.map((issue, j) => (
                      <div key={j} className="qg-issue">
                        <AlertTriangle size={12} /> {issue}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </React.Fragment>
          )
        })}
      </div>
    )
  }

  return (
    <div className="qg-panel">
      <div className="qg-header">
        <h3><Shield size={18} /> 5步门禁系统</h3>
        <button className="qg-close-btn" onClick={onClose}>×</button>
      </div>

      <div className="qg-body">
        <button className="qg-run-btn" onClick={runGate} disabled={loading}>
          {loading ? <Loader2 size={16} className="spin" /> : <Shield size={16} />}
          {loading ? '检查中...' : '执行门禁检查'}
        </button>

        {error && <div className="qg-error">{error}</div>}

        {result && (
          <div className="qg-results">
            {/* Overall result */}
            <div className={`qg-verdict ${result.passed ? 'qg-passed' : 'qg-failed'}`}>
              {result.passed ? (
                <>
                  <CheckCircle2 size={24} />
                  <div>
                    <h4>通过 ✓</h4>
                    <p>总分 {result.total_score}/5 — 可以进入下一章</p>
                  </div>
                </>
              ) : (
                <>
                  <XCircle size={24} />
                  <div>
                    <h4>未通过 ✗</h4>
                    <p>总分 {result.total_score}/5 — {result.blocker_count}个阻断项需修复</p>
                  </div>
                </>
              )}
            </div>

            {result.warnings?.length > 0 && (
              <div className="qg-warnings">
                <h4>⚠️ 警告列表</h4>
                {result.warnings.map((w, i) => (
                  <div key={i} className="qg-warning-item">{w}</div>
                ))}
              </div>
            )}

            <h4 className="qg-steps-title">逐关详情</h4>
            {renderSteps()}
          </div>
        )}

        {!result && !loading && !error && (
          <div className="qg-empty">
            <Shield size={48} strokeWidth={1} />
            <p>5步门禁确保每章质量：记忆→一致性→风格→校稿→放行</p>
            <p className="qg-empty-sub">通过全部5关即可解锁下一章</p>
          </div>
        )}
      </div>
    </div>
  )
}
