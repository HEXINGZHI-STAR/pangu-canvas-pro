import React, { useState } from 'react'
import { Search, RefreshCw, X, CheckCircle2, AlertTriangle, ArrowRight, ClipboardCheck } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function ProofreadPanel({
  chapterContent = '',
  chapterTitle = '',
  onUpdateContent,
  onClose,
  toast
}) {
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showDiff, setShowDiff] = useState(false)
  const [options, setOptions] = useState({
    check_typos: true,
    check_de: true,
    check_numbers: true,
  })

  const runProofread = async () => {
    if (!chapterContent.trim()) {
      toast?.('请先打开一个章节', 'warning')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_PROOFREAD, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent, ...options }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '校对失败')
      const data = await res.json()
      setResult(data)
      if (data.unchanged) {
        toast?.('未发现需要修正的内容', 'info')
      } else {
        toast?.(`发现 ${data.total_fixes} 处修正`, 'success')
      }
    } catch (e) {
      toast?.(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const applyCorrections = () => {
    if (!result?.corrected || result.unchanged) return
    onUpdateContent?.(result.corrected)
    toast?.('已应用全部修正', 'success')
  }

  const generateDiff = (original, corrected) => {
    // Simple character-by-character diff
    const segments = []
    let i = 0, j = 0
    const o = original, c = corrected
    let currentText = ''
    let currentType = 'same'

    const flush = () => {
      if (currentText) {
        segments.push({ text: currentText, type: currentType })
        currentText = ''
      }
    }

    while (i < o.length || j < c.length) {
      if (i < o.length && j < c.length && o[i] === c[j]) {
        if (currentType !== 'same') { flush(); currentType = 'same' }
        currentText += o[i]
        i++; j++
      } else if (j < c.length && (i >= o.length || o[i] !== c[j])) {
        if (currentType !== 'add') { flush(); currentType = 'add' }
        currentText += c[j]
        j++
      } else {
        if (currentType !== 'remove') { flush(); currentType = 'remove' }
        currentText += o[i]
        i++
      }
    }
    flush()
    return segments
  }

  const sourceNames = {
    de_rule: '的地得',
    typo_rule: '错别字',
    number_rule: '数字规范',
    punct_rule: '标点规范',
    pycorrector: 'AI模型',
  }

  return (
    <div className="pr-panel">
      {/* Header */}
      <div className="pr-header">
        <div className="pr-header-left">
          <Search size={16} className="pr-header-icon" />
          <span>中文校对引擎</span>
          {result && (
            <span className={`pr-badge ${result.unchanged ? 'pr-clean' : 'pr-found'}`}>
              {result.unchanged ? '✅ 无问题' : `🔧 ${result.total_fixes}处`}
            </span>
          )}
        </div>
        <button className="qj-btn-icon" onClick={onClose}><X size={14} /></button>
      </div>

      <div className="pr-body">
        {/* Options */}
        <div className="pr-options">
          <label className="pr-option">
            <input
              type="checkbox"
              checked={options.check_de}
              onChange={e => setOptions(o => ({ ...o, check_de: e.target.checked }))}
            />
            <span>的地得</span>
          </label>
          <label className="pr-option">
            <input
              type="checkbox"
              checked={options.check_typos}
              onChange={e => setOptions(o => ({ ...o, check_typos: e.target.checked }))}
            />
            <span>错别字</span>
          </label>
          <label className="pr-option">
            <input
              type="checkbox"
              checked={options.check_numbers}
              onChange={e => setOptions(o => ({ ...o, check_numbers: e.target.checked }))}
            />
            <span>数字规范</span>
          </label>
        </div>

        {/* Run Button */}
        <button className="pr-run-btn" onClick={runProofread} disabled={loading}>
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <Search size={14} />}
          <span>{loading ? '校对中...' : '开始校对'}</span>
        </button>

        {!result && !loading && (
          <div className="pr-empty">
            <ClipboardCheck size={36} />
            <h3>中文校对</h3>
            <p>检查的地得?误用、常见错别字、数字规范、标点问题</p>
            <p className="pr-empty-hint">基于 pycorrector + 自定义规则</p>
          </div>
        )}

        {result && (
          <>
            {/* Summary */}
            <div className="pr-summary">
              <div className={`pr-summary-stat ${result.unchanged ? 'clean' : 'found'}`}>
                <span className="pr-summary-num">{result.total_fixes}</span>
                <span className="pr-summary-label">处修正</span>
              </div>
              {result.report?.details?.map((detail, i) => (
                <div key={i} className="pr-detail-item">
                  <span className="pr-detail-source">
                    {sourceNames[detail.source] || detail.source}
                  </span>
                  {detail.fixes > 0 ? (
                    <span className="pr-detail-count">{detail.fixes}处</span>
                  ) : detail.error ? (
                    <span className="pr-detail-error">{detail.error}</span>
                  ) : null}
                  {detail.detail && (
                    <div className="pr-detail-samples">
                      {Array.isArray(detail.detail) ? detail.detail.slice(0, 5).join(', ') : String(detail.detail)}
                    </div>
                  )}
                  {detail.samples && (
                    <div className="pr-detail-samples">
                      {detail.samples?.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Diff View */}
            {!result.unchanged && (
              <>
                <div className="pr-diff-toggle" onClick={() => setShowDiff(!showDiff)}>
                  <span>{showDiff ? '收起对比' : '展开对比视图'}</span>
                  <ArrowRight size={12} style={{ transform: showDiff ? 'rotate(90deg)' : '', transition: '0.2s' }} />
                </div>
                {showDiff && (
                  <div className="pr-diff-view">
                    <div className="pr-diff-original">
                      <div className="pr-diff-label">原文</div>
                      <div className="pr-diff-text">
                        {generateDiff(result.original, result.corrected).map((seg, i) => (
                          <span key={i} className={`pr-diff-${seg.type}`}>{seg.text}</span>
                        ))}
                      </div>
                    </div>
                    <div className="pr-diff-corrected">
                      <div className="pr-diff-label">修正</div>
                      <div className="pr-diff-text">
                        {generateDiff(result.original, result.corrected).filter(s => s.type !== 'remove').map((seg, i) => (
                          <span key={i} className={`pr-diff-${seg.type}`}>{seg.text}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Apply Button */}
            {!result.unchanged && (
              <button className="pr-apply-btn" onClick={applyCorrections}>
                <CheckCircle2 size={14} />
                <span>应用全部修正</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
