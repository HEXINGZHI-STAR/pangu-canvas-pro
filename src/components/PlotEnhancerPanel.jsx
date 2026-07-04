import React, { useState } from 'react'
import { API_ENDPOINTS } from '../constants/api'
import { Activity, Shuffle, GitBranch, Loader2, Zap, AlertTriangle } from 'lucide-react'

export default function PlotEnhancerPanel({
  chapterContent,
  chapterNum,
  totalChapters,
  onClose,
  toast,
}) {
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('tension')
  const [tensionResult, setTensionResult] = useState(null)
  const [reversalResult, setReversalResult] = useState(null)
  const [branchesResult, setBranchesResult] = useState(null)
  const [charactersInput, setCharactersInput] = useState('')
  const [error, setError] = useState(null)

  const runTension = async () => {
    if (!chapterContent?.trim()) { toast?.('请先输入章节内容', 'error'); return }
    setLoading(true); setError(null)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_PLOT_TENSION, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '分析失败')
      setTensionResult(await res.json())
      toast?.('张力分析完成', 'success')
    } catch (e) { setError(e.message); toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const runReversal = async () => {
    setLoading(true); setError(null)
    try {
      const chars = charactersInput.split(/[,，\s]+/).filter(Boolean)
      const res = await fetch(API_ENDPOINTS.ENGINE_PLOT_REVERSAL, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapter_num: chapterNum || 1, characters: chars }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '生成失败')
      setReversalResult(await res.json())
      toast?.('反转方案已生成', 'success')
    } catch (e) { setError(e.message); toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const runBranches = async () => {
    setLoading(true); setError(null)
    try {
      const chars = charactersInput.split(/[,，\s]+/).filter(Boolean)
      const res = await fetch(API_ENDPOINTS.ENGINE_PLOT_BRANCHES, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plot_summary: chapterContent?.slice(0, 200) || '', characters: chars }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '探索失败')
      setBranchesResult(await res.json())
      toast?.('分支探索完成', 'success')
    } catch (e) { setError(e.message); toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const renderTensionCard = () => {
    if (!tensionResult) return null
    const { avg, max, min, variance, flat, curve, diagnosis } = tensionResult
    const barMax = 10
    return (
      <div className="pe-section">
        <h4 className="pe-section-title"><Activity size={14} /> 张力心电图</h4>

        {/* Mini bar chart */}
        <div className="pe-ecg">
          {curve?.map((score, i) => {
            const hue = Math.round(240 - (score / barMax) * 240)
            return (
              <div key={i} className="pe-ecg-bar-wrap" title={`第${i + 1}段: ${score}分`}>
                <div
                  className="pe-ecg-bar"
                  style={{
                    height: `${(score / barMax) * 100}%`,
                    backgroundColor: `hsl(${hue}, 70%, 55%)`,
                  }}
                />
              </div>
            )
          })}
        </div>

        <div className="pe-metrics">
          <div className="pe-metric">
            <span className="pe-met-label">平均张力</span>
            <span className="pe-met-val">{avg}/10</span>
          </div>
          <div className="pe-metric">
            <span className="pe-met-label">峰值</span>
            <span className="pe-met-val pe-met-high">{max}/10</span>
          </div>
          <div className="pe-metric">
            <span className="pe-met-label">谷值</span>
            <span className="pe-met-val pe-met-low">{min}/10</span>
          </div>
          <div className="pe-metric">
            <span className="pe-met-label">变异系数</span>
            <span className="pe-met-val">{variance}</span>
          </div>
        </div>

        <div className={`pe-diagnosis ${flat ? 'pe-warn' : 'pe-ok'}`}>
          <AlertTriangle size={14} />
          <span>{diagnosis}</span>
        </div>
      </div>
    )
  }

  const renderReversalCard = () => {
    if (!reversalResult) return null
    return (
      <div className="pe-section">
        <h4 className="pe-section-title"><Shuffle size={14} /> 反转方案</h4>
        <div className="pe-reversal-card">
          <div className="pe-rev-header">
            <span className="pe-rev-type">{reversalResult.type}</span>
            <span className="pe-rev-chapter">第{reversalResult.chapter}章</span>
          </div>
          <p className="pe-rev-desc">{reversalResult.description}</p>
          <div className="pe-rev-setup">
            <span className="pe-rev-label">前置铺垫</span>
            <p>{reversalResult.setup_required}</p>
          </div>
          <div className="pe-rev-impact">
            冲击力: <strong>{reversalResult.impact}</strong>
          </div>
        </div>
      </div>
    )
  }

  const renderBranchesCard = () => {
    const branches = branchesResult?.branches || []
    if (branches.length === 0) return null
    return (
      <div className="pe-section">
        <h4 className="pe-section-title"><GitBranch size={14} /> 三选一分支探索</h4>
        {branches.map((b, i) => (
          <div key={i} className="pe-branch-card">
            <div className="pe-branch-header">
              <span className="pe-branch-num">分支 {i + 1}</span>
              <span className="pe-branch-choice">{b.choice}</span>
            </div>
            <div className="pe-branch-body">
              <p><strong>结果:</strong> {b.outcome}</p>
              <p className="pe-branch-tragic"><strong>悲剧结局:</strong> {b.tragic_ending}</p>
              <p className="pe-branch-usage"><strong>用途:</strong> {b.use_as}</p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const tabs = [
    { key: 'tension', label: '张力心电图', icon: <Activity size={14} />, action: runTension, result: tensionResult },
    { key: 'reversal', label: '反转生成', icon: <Shuffle size={14} />, action: runReversal, result: reversalResult },
    { key: 'branches', label: '分支探索', icon: <GitBranch size={14} />, action: runBranches, result: branchesResult },
  ]

  return (
    <div className="pe-panel">
      <div className="pe-header">
        <h3><Zap size={18} /> 剧情增强器</h3>
        <button className="pe-close-btn" onClick={onClose}>×</button>
      </div>

      <div className="pe-body">
        <div className="pe-tabs">
          {tabs.map(t => (
            <button
              key={t.key}
              className={`pe-tab ${activeTab === t.key ? 'active' : ''}`}
              onClick={() => setActiveTab(t.key)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {['reversal', 'branches'].includes(activeTab) && (
          <div className="pe-input-row">
            <label>角色列表（用逗号分隔）</label>
            <input
              type="text"
              value={charactersInput}
              onChange={e => setCharactersInput(e.target.value)}
              placeholder="例如：张三, 李四, 王五"
              className="pe-char-input"
            />
          </div>
        )}

        <button className="pe-run-btn" onClick={tabs.find(t => t.key === activeTab)?.action} disabled={loading}>
          {loading ? <Loader2 size={16} className="spin" /> : <Zap size={16} />}
          {loading ? '分析中...' : `执行${tabs.find(t => t.key === activeTab)?.label}`}
        </button>

        {error && <div className="pe-error">{error}</div>}

        <div className="pe-results">
          {activeTab === 'tension' && renderTensionCard()}
          {activeTab === 'reversal' && renderReversalCard()}
          {activeTab === 'branches' && renderBranchesCard()}
        </div>

        {!tabs.find(t => t.key === activeTab)?.result && !loading && !error && (
          <div className="pe-empty">
            <Zap size={48} strokeWidth={1} />
            <p>点击上方按钮，AI将分析剧情张力、生成反转或探索分支</p>
          </div>
        )}
      </div>
    </div>
  )
}
