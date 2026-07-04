import React, { useState } from 'react'
import { API_ENDPOINTS } from '../constants/api'
import { Users, MapPin, Swords, Target, Compass, Clock, Loader2 } from 'lucide-react'

export default function NarrativePanel({
  chapterContent,
  chapterNum,
  totalChapters,
  onClose,
  toast,
}) {
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState(null)

  const runAnalysis = async () => {
    if (!chapterContent?.trim()) {
      toast?.('请先输入章节内容', 'error')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_NARRATIVE_ANALYZE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chapterContent,
          chapter_num: chapterNum || 1,
          total_chapters: totalChapters || 60,
        }),
      })
      if (!res.ok) throw new Error((await res.json()).detail || '分析失败')
      const data = await res.json()
      setAnalysis(data)
      toast?.('叙事分析完成', 'success')
    } catch (e) {
      setError(e.message)
      toast?.(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const renderEntities = () => {
    if (!analysis?.entities) return null
    const { characters, locations, items, organizations, abilities, relationships } = analysis.entities

    return (
      <div className="np-section">
        <h4 className="np-section-title"><Users size={14} /> 实体提取</h4>

        <div className="np-entity-grid">
          {characters?.length > 0 && (
            <div className="np-entity-card">
              <span className="np-entity-label">人物 ({characters.length})</span>
              <div className="np-entity-tags">
                {characters.map((c, i) => <span key={i} className="np-tag np-tag-char">{c}</span>)}
              </div>
            </div>
          )}
          {locations?.length > 0 && (
            <div className="np-entity-card">
              <span className="np-entity-label"><MapPin size={12} /> 地点</span>
              <div className="np-entity-tags">
                {locations.map((l, i) => <span key={i} className="np-tag np-tag-loc">{l}</span>)}
              </div>
            </div>
          )}
          {items?.length > 0 && (
            <div className="np-entity-card">
              <span className="np-entity-label"><Swords size={12} /> 物品</span>
              <div className="np-entity-tags">
                {items.map((it, i) => <span key={i} className="np-tag np-tag-item">{it}</span>)}
              </div>
            </div>
          )}
          {organizations?.length > 0 && (
            <div className="np-entity-card">
              <span className="np-entity-label"><Target size={12} /> 组织</span>
              <div className="np-entity-tags">
                {organizations.map((o, i) => <span key={i} className="np-tag np-tag-org">{o}</span>)}
              </div>
            </div>
          )}
          {abilities?.length > 0 && (
            <div className="np-entity-card">
              <span className="np-entity-label"><Compass size={12} /> 能力/功法</span>
              <div className="np-entity-tags">
                {abilities.map((a, i) => <span key={i} className="np-tag np-tag-ability">{a}</span>)}
              </div>
            </div>
          )}
        </div>

        {relationships?.length > 0 && (
          <div className="np-relations">
            <span className="np-entity-label">人物关系</span>
            <div className="np-relation-list">
              {relationships.map((r, i) => (
                <div key={i} className="np-relation-chip">
                  <span className="np-rel-type">{r.type}</span>
                  <span className="np-rel-marker">{r.marker}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderNarrative = () => {
    if (!analysis?.narrative) return null
    const { stage, stage_confidence, archetypes, conflict, beats } = analysis.narrative

    return (
      <div className="np-section">
        <h4 className="np-section-title"><Clock size={14} /> 叙事结构</h4>

        <div className="np-stage-bar">
          <div className="np-stage-label">
            <span className="np-stage-name">{stage}</span>
            <span className="np-stage-conf">置信度 {(stage_confidence * 100).toFixed(0)}%</span>
          </div>
          <div className="np-progress-bar">
            <div className="np-progress-fill" style={{ width: `${analysis.hero_journey_progress || 0}%` }} />
          </div>
          <span className="np-progress-text">英雄之旅 {analysis.hero_journey_progress || 0}%</span>
        </div>

        <div className="np-info-row">
          <div className="np-info-item">
            <span className="np-info-label">原型</span>
            <span className="np-info-value">{archetypes?.join('、') || '未检测'}</span>
          </div>
          <div className="np-info-item">
            <span className="np-info-label">冲突类型</span>
            <span className="np-info-value">{conflict || '未检测'}</span>
          </div>
        </div>

        {beats?.length > 0 && (
          <div className="np-beats">
            <span className="np-info-label">情节节拍</span>
            <div className="np-beat-list">
              {beats.map((b, i) => (
                <span key={i} className="np-beat-chip">{b}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const renderCharacters = () => {
    if (!analysis?.characters || Object.keys(analysis.characters).length === 0) return null

    return (
      <div className="np-section">
        <h4 className="np-section-title"><Users size={14} /> 角色人格画像</h4>
        <div className="np-profiles">
          {Object.entries(analysis.characters).map(([name, profile]) => (
            <div key={name} className="np-profile-card">
              <div className="np-profile-header">
                <span className="np-profile-name">{name}</span>
                <span className="np-profile-archetype">{profile.archetype}</span>
              </div>
              <div className="np-profile-traits">
                {Object.entries(profile.big_five || {}).map(([dim, val]) => (
                  <div key={dim} className="np-trait-bar">
                    <span className="np-trait-label">{dim}</span>
                    <div className="np-trait-track">
                      <div className="np-trait-fill" style={{ width: `${val * 100}%` }} />
                    </div>
                    <span className="np-trait-val">{val.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="np-profile-meta">
                <span>说话: {profile.speech}</span>
                <span>情感: {profile.emotion}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="np-panel">
      <div className="np-header">
        <h3><Compass size={18} /> 叙事引擎</h3>
        <button className="np-close-btn" onClick={onClose}>×</button>
      </div>

      <div className="np-body">
        <button
          className="np-run-btn"
          onClick={runAnalysis}
          disabled={loading}
        >
          {loading ? <Loader2 size={16} className="spin" /> : <Compass size={16} />}
          {loading ? '分析中...' : '执行叙事分析'}
        </button>

        {error && <div className="np-error">{error}</div>}

        {analysis && (
          <div className="np-results">
            {renderEntities()}
            {renderNarrative()}
            {renderCharacters()}
          </div>
        )}

        {!analysis && !loading && !error && (
          <div className="np-empty">
            <Compass size={48} strokeWidth={1} />
            <p>点击上方按钮，AI将分析本章的实体、叙事结构与角色人格</p>
          </div>
        )}
      </div>
    </div>
  )
}
