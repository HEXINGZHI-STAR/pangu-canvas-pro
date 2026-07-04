import React, { useState, useEffect } from 'react'
import { X, Sparkles, Eye, Ear, Hand, Wind, Copy, Check, RefreshCw } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const ICONS = { '视觉': Eye, '听觉': Ear, '触觉': Hand, '嗅觉': Wind, '味觉': Wind }
const SENSE_LABELS = { '视觉': '👁', '听觉': '👂', '触觉': '✋', '嗅觉': '👃', '味觉': '👅' }

export default function CharacterPanel({ characters = [], chapterContext = '', onClose, toast }) {
  const [sensoryData, setSensoryData] = useState(null)
  const [enhanceResult, setEnhanceResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [charList, setCharList] = useState(characters)
  const [newName, setNewName] = useState('')
  const [newTrait, setNewTrait] = useState('高尽责性')
  const TRAITS = ['高尽责性', '低尽责性', '高开放性', '高外向性', '高神经质', '低神经质']

  useEffect(() => {
    fetch(API_ENDPOINTS.ENGINE_CHARACTER_SENSORY)
      .then(r => r.json())
      .then(d => setSensoryData(d))
      .catch(() => {})
  }, [])

  const handleEnhance = async () => {
    if (charList.length === 0) {
      toast?.('请先添加至少一个角色', 'warning')
      return
    }
    setLoading(true)
    try {
      const res = await fetch(API_ENDPOINTS.ENGINE_CHARACTER_ENHANCE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characters: charList, chapter_context: chapterContext })
      })
      const data = await res.json()
      setEnhanceResult(data)
    } catch {
      toast?.('增强失败', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    toast?.('已复制到剪贴板')
    setTimeout(() => setCopied(false), 2000)
  }

  const addChar = () => {
    if (!newName.trim()) return
    setCharList([...charList, { name: newName.trim(), trait: newTrait }])
    setNewName('')
  }

  const removeChar = (i) => setCharList(charList.filter((_, idx) => idx !== i))

  return (
    <div className="cp-panel">
      <div className="cp-header">
        <h3><Sparkles size={18} /> 人物描写增强</h3>
        <button className="cp-close" onClick={onClose}><X size={16} /></button>
      </div>

      {/* 角色列表 */}
      <div className="cp-section">
        <div className="cp-label">登场角色</div>
        <div className="cp-chars">
          {charList.map((c, i) => (
            <div key={i} className="cp-char-tag">
              <span className="cp-char-name">{c.name}</span>
              <span className="cp-char-trait">{c.trait || '?'}</span>
              <button className="cp-char-remove" onClick={() => removeChar(i)}>×</button>
            </div>
          ))}
        </div>
        <div className="cp-add-row">
          <input className="cp-input" value={newName} onChange={e => setNewName(e.target.value)}
            placeholder="角色名" onKeyDown={e => e.key === 'Enter' && addChar()} />
          <select className="cp-select" value={newTrait} onChange={e => setNewTrait(e.target.value)}>
            {TRAITS.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <button className="cp-btn-sm" onClick={addChar}>+</button>
        </div>
        <button className="cp-btn" onClick={handleEnhance} disabled={loading}>
          {loading ? '分析中...' : '✨ 生成描写增强'}
        </button>
      </div>

      {/* 五感词库预览 */}
      {sensoryData && (
        <div className="cp-section">
          <div className="cp-label">五感词库 (基于11,000+本小说)</div>
          <div className="cp-senses-grid">
            {Object.entries(SENSORY_TYPES).map(([key, cats]) => (
              <div key={key} className="cp-sense-card" title={key}>
                <div className="cp-sense-icon">{SENSE_LABELS[key] || key[0]}</div>
                <div className="cp-sense-name">{key}</div>
                <div className="cp-sense-count">{Object.values(sensoryData.sensory_words[key] || {}).flat().length}词</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 增强结果 */}
      {enhanceResult && (
        <>
          {/* 描写规则 */}
          <div className="cp-section">
            <div className="cp-label">描写铁律</div>
            <div className="cp-rules-box">
              {enhanceResult.rules.split('\n').filter(Boolean).map((r, i) => (
                <div key={i} className="cp-rule">{r}</div>
              ))}
            </div>
          </div>

          {/* 各角色建议 */}
          <div className="cp-section">
            <div className="cp-label">角色出场建议</div>
            {enhanceResult.character_suggestions.map((cs, i) => (
              <div key={i} className="cp-char-card">
                <div className="cp-char-card-header">
                  <span className="cp-char-card-name">{cs.name}</span>
                  {cs.trait && <span className="cp-char-card-trait">{cs.trait}</span>}
                </div>
                {cs.actions?.length > 0 && (
                  <div className="cp-char-detail">
                    <span className="cp-detail-label">动作习惯：</span>
                    {cs.actions.map((a, j) => <span key={j} className="cp-tag">{a}</span>)}
                  </div>
                )}
                {cs.env_details?.length > 0 && (
                  <div className="cp-char-detail">
                    <span className="cp-detail-label">环境映射：</span>
                    {cs.env_details.map((d, j) => <span key={j} className="cp-tag">{d}</span>)}
                  </div>
                )}
                {cs.sensory_anchors && (
                  <div className="cp-char-detail">
                    <span className="cp-detail-label">感官锚点：</span>
                    {Object.entries(cs.sensory_anchors).map(([k, v]) => (
                      <span key={k} className="cp-tag cp-tag-sense">{SENSE_LABELS[k]} {v}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Prompt */}
          <div className="cp-section">
            <div className="cp-label">
              AI增强Prompt
              <button className="cp-copy-btn" onClick={() => handleCopy(enhanceResult.prompt)}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? '已复制' : '复制'}
              </button>
            </div>
            <pre className="cp-prompt">{enhanceResult.prompt}</pre>
          </div>
        </>
      )}
    </div>
  )
}

const SENSORY_TYPES = {
  '触觉': ['温度', '质地', '体感', '动作触感'],
  '视觉': ['光影', '细节', '色彩', '动态'],
  '听觉': ['声音质感', '环境音', '对比'],
  '嗅觉': ['气味', '记忆触发'],
  '味觉': ['口中', '比喻'],
}
