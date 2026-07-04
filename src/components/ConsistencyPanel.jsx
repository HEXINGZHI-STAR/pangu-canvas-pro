import React, { useState, useEffect } from 'react'
import { X, GitGraph, AlertTriangle, AlertCircle, Info, Plus, Trash2, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const SEV_ICONS = { error: <AlertTriangle size={14} className="cis-sev-error" />, warning: <AlertCircle size={14} className="cis-sev-warn" />, info: <Info size={14} className="cis-sev-info" /> }
const SEV_LABELS = { error: '严重', warning: '警告', info: '提示' }
const ISSUE_LABELS = {
  entity_conflict: '实体冲突', relation_contradiction: '关系矛盾',
  orphan_foreshadowing: '伏笔遗漏', character_missing: '角色失踪'
}

export default function ConsistencyPanel({ onClose, toast, totalChapters = 60 }) {
  const [entities, setEntities] = useState([])
  const [relations, setRelations] = useState([])
  const [plotArcs, setPlotArcs] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [currentChapter, setCurrentChapter] = useState(1)
  const [expandedIssues, setExpandedIssues] = useState({})

  // 实体表单
  const [eName, setEName] = useState('')
  const [eCat, setECat] = useState('character')
  const [eStatus, setEStatus] = useState('active')
  const [eFirst, setEFirst] = useState(1)
  const [eLast, setELast] = useState(1)
  const [eDied, setEDied] = useState('')

  // 关系表单
  const [rSource, setRSource] = useState('')
  const [rTarget, setRTarget] = useState('')
  const [rType, setRType] = useState('师徒')
  const [rChapter, setRChapter] = useState(1)

  // 伏笔表单
  const [aId, setAId] = useState('')
  const [aDesc, setADesc] = useState('')
  const [aChapter, setAChapter] = useState(1)

  const addEntity = () => {
    if (!eName.trim()) return
    const props = {}
    if (eStatus === 'dead' && eDied) props.died_chapter = eDied
    setEntities([...entities, {
      name: eName.trim(), category: eCat, status: eStatus,
      first_seen: eFirst, last_seen: eLast, properties: props
    }])
    setEName(''); setEDied('')
  }

  const addRelation = () => {
    if (!rSource.trim() || !rTarget.trim()) return
    setRelations([...relations, { source: rSource.trim(), target: rTarget.trim(), type: rType, chapter: rChapter }])
    setRSource(''); setRTarget('')
  }

  const addPlotArc = () => {
    if (!aId.trim() || !aDesc.trim()) return
    setPlotArcs([...plotArcs, { id: aId.trim(), description: aDesc, planted: aChapter, status: 'planted', entities: [] }])
    setAId(''); setADesc('')
  }

  const removeEntity = (i) => setEntities(entities.filter((_, idx) => idx !== i))
  const removeRelation = (i) => setRelations(relations.filter((_, idx) => idx !== i))
  const removePlotArc = (i) => setPlotArcs(plotArcs.filter((_, idx) => idx !== i))

  const handleCheck = async () => {
    if (entities.length === 0) {
      toast?.('请先添加至少一个实体', 'warning')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_CONSISTENCY_CHECK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entities, relations, plot_arcs: plotArcs, current_chapter: currentChapter })
      })
      const data = await res.json()
      setResult(data)
    } catch {
      toast?.('检查失败', 'error')
    } finally {
      setLoading(false)
    }
  }

  const toggleIssue = (i) => {
    setExpandedIssues(prev => ({ ...prev, [i]: !prev[i] }))
  }

  return (
    <div className="cis-panel">
      <div className="cis-header">
        <h3><GitGraph size={18} /> 一致性检查</h3>
        <button className="cis-close" onClick={onClose}><X size={16} /></button>
      </div>

      {/* 输入区 */}
      <div className="cis-input-area">
        {/* 实体 */}
        <details className="cis-details">
          <summary className="cis-summary">🏷 实体 ({entities.length})</summary>
          <div className="cis-form-row">
            <input className="cis-input-sm" value={eName} onChange={e => setEName(e.target.value)} placeholder="名称" />
            <select className="cis-select-sm" value={eCat} onChange={e => setECat(e.target.value)}>
              <option value="character">角色</option>
              <option value="location">地点</option>
              <option value="item">物品</option>
              <option value="organization">组织</option>
            </select>
            <select className="cis-select-sm" value={eStatus} onChange={e => setEStatus(e.target.value)}>
              <option value="active">存活</option>
              <option value="dead">已死</option>
              <option value="left">离开</option>
            </select>
            <input className="cis-input-xs" value={eFirst} onChange={e => setEFirst(Number(e.target.value))} placeholder="首章" type="number" />
            <input className="cis-input-xs" value={eLast} onChange={e => setELast(Number(e.target.value))} placeholder="末章" type="number" />
            {eStatus === 'dead' && <input className="cis-input-xs" value={eDied} onChange={e => setEDied(e.target.value)} placeholder="死亡章" />}
            <button className="cis-btn-sm" onClick={addEntity}>+</button>
          </div>
          <div className="cis-tags">
            {entities.map((e, i) => (
              <span key={i} className={`cis-tag cis-tag-${e.category}`} title={`${e.status} | 首${e.first_seen}/末${e.last_seen}`}>
                {e.name} [{e.category[0].toUpperCase()}]
                <button className="cis-tag-remove" onClick={() => removeEntity(i)}>×</button>
              </span>
            ))}
          </div>
        </details>

        {/* 关系 */}
        <details className="cis-details">
          <summary className="cis-summary">🔗 关系 ({relations.length})</summary>
          <div className="cis-form-row">
            <input className="cis-input-sm" value={rSource} onChange={e => setRSource(e.target.value)} placeholder="角色A" />
            <select className="cis-select-sm" value={rType} onChange={e => setRType(e.target.value)}>
              <option>师徒</option><option>敌对</option><option>恋爱</option><option>亲属</option><option>朋友</option><option>上下级</option>
            </select>
            <input className="cis-input-sm" value={rTarget} onChange={e => setRTarget(e.target.value)} placeholder="角色B" />
            <input className="cis-input-xs" value={rChapter} onChange={e => setRChapter(Number(e.target.value))} placeholder="章" type="number" />
            <button className="cis-btn-sm" onClick={addRelation}>+</button>
          </div>
          <div className="cis-tags">
            {relations.map((r, i) => (
              <span key={i} className="cis-tag cis-tag-relation">
                {r.source} —{r.type}→ {r.target} <span className="cis-tag-ch">(第{r.chapter}章)</span>
                <button className="cis-tag-remove" onClick={() => removeRelation(i)}>×</button>
              </span>
            ))}
          </div>
        </details>

        {/* 伏笔 */}
        <details className="cis-details">
          <summary className="cis-summary">📌 伏笔 ({plotArcs.length})</summary>
          <div className="cis-form-row">
            <input className="cis-input-sm" value={aId} onChange={e => setAId(e.target.value)} placeholder="编号(A001)" />
            <input className="cis-input-lg" value={aDesc} onChange={e => setADesc(e.target.value)} placeholder="伏笔描述" />
            <input className="cis-input-xs" value={aChapter} onChange={e => setAChapter(Number(e.target.value))} placeholder="章" type="number" />
            <button className="cis-btn-sm" onClick={addPlotArc}>+</button>
          </div>
          <div className="cis-tags">
            {plotArcs.map((a, i) => (
              <span key={i} className="cis-tag cis-tag-arc">
                {a.id}: {a.desc?.slice(0, 20) || a.description?.slice(0, 20)}...
                <button className="cis-tag-remove" onClick={() => removePlotArc(i)}>×</button>
              </span>
            ))}
          </div>
        </details>

        <div className="cis-check-row">
          <span className="cis-label-sm">当前章节</span>
          <input className="cis-input-xs" value={currentChapter} onChange={e => setCurrentChapter(Number(e.target.value))} type="number" />
          <button className="cis-btn cis-btn-primary" onClick={handleCheck} disabled={loading}>
            {loading ? <RefreshCw size={14} className="spin" /> : <GitGraph size={14} />}
            {loading ? ' 检查中...' : ' 运行一致性检查'}
          </button>
        </div>
      </div>

      {/* 结果区 */}
      {result && (
        <div className="cis-result">
          <div className="cis-summary-bar">
            <span className="cis-summary-text">{result.summary}</span>
            <span className={`cis-summary-badge ${result.total_issues > 0 ? 'cis-bad' : 'cis-good'}`}>
              {result.total_issues === 0 ? '✅ 全部一致' : `⚠ ${result.total_issues}个问题`}
            </span>
          </div>

          {result.severity_counts && (result.severity_counts.error > 0 || result.severity_counts.warning > 0 || result.severity_counts.info > 0) && (
            <div className="cis-stats-bar">
              <span className="cis-stat cis-stat-error">🔴 严重 {result.severity_counts.error}</span>
              <span className="cis-stat cis-stat-warn">🟡 警告 {result.severity_counts.warning}</span>
              <span className="cis-stat cis-stat-info">🔵 提示 {result.severity_counts.info}</span>
            </div>
          )}

          {result.issues.map((iss, i) => (
            <div key={i} className={`cis-issue cis-issue-${iss.severity}`}>
              <div className="cis-issue-header" onClick={() => toggleIssue(i)}>
                {SEV_ICONS[iss.severity] || SEV_ICONS.info}
                <span className="cis-issue-type">{ISSUE_LABELS[iss.type] || iss.type}</span>
                <span className="cis-issue-sev">{SEV_LABELS[iss.severity]}</span>
                {iss.chapter > 0 && <span className="cis-issue-ch">第{iss.chapter}章</span>}
                {expandedIssues[i] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </div>
              <div className="cis-issue-desc">{iss.description}</div>
              {expandedIssues[i] && (
                <div className="cis-issue-detail">
                  {iss.suggestion && <div className="cis-suggestion">💡 {iss.suggestion}</div>}
                  {iss.entities?.length > 0 && (
                    <div className="cis-issue-entities">关联：{iss.entities.join('、')}</div>
                  )}
                </div>
              )}
            </div>
          ))}

          {result.total_issues === 0 && (
            <div className="cis-empty">🎉 没有发现一致性问题</div>
          )}
        </div>
      )}
    </div>
  )
}
