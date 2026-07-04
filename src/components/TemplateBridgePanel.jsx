import React, { useState } from 'react'
import { Layers, Plus, Trash2, Copy, Check, ArrowRight } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function TemplateBridgePanel({ chapterContent, chapterNum, onClose, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)
  const [genre, setGenre] = useState('玄幻')
  const [charInput, setCharInput] = useState('')
  const [characters, setCharacters] = useState([])
  const [knowledge, setKnowledge] = useState([{ engine: '', category: '', content: '' }])

  const genres = ['玄幻', '言情', '悬疑', '都市', '科幻', '历史', '武侠', '惊悚']

  const addKnowledge = () => setKnowledge([...knowledge, { engine: '', category: '', content: '' }])
  const removeKnowledge = (i) => setKnowledge(knowledge.filter((_, idx) => idx !== i))
  const updateKnowledge = (i, field, val) => {
    const next = [...knowledge]; next[i] = { ...next[i], [field]: val }; setKnowledge(next)
  }

  const addCharacter = () => {
    if (charInput.trim()) { setCharacters([...characters, charInput.trim()]); setCharInput('') }
  }

  const runBuild = async () => {
    setLoading(true); setError(null)
    const reg = {}
    knowledge.forEach(k => {
      if (k.engine && k.category && k.content) {
        if (!reg[k.engine]) reg[k.engine] = {}
        reg[k.engine][k.category] = k.content
      }
    })
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_BRIDGE_BUILD, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          genre, chapter_num: chapterNum || 1, characters,
          register_knowledge: reg,
        }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  const handleCopy = () => {
    if (!result?.injection) return
    navigator.clipboard.writeText(result.injection)
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="tb-panel">
      <div className="tb-header">
        <h3><Layers size={14} /> 模板桥接器</h3>
        <button className="tb-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="tb-body">
        <div className="tb-config-row">
          <div className="tb-cfg-item">
            <label>题材</label>
            <select className="tb-select" value={genre} onChange={e => setGenre(e.target.value)}>
              {genres.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="tb-cfg-item">
            <label>章节</label>
            <span className="tb-ch-num">{chapterNum || 1}</span>
          </div>
        </div>

        <div className="tb-char-row">
          <input className="tb-input" placeholder="角色名" value={charInput}
            onChange={e => setCharInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addCharacter()} />
          <button className="tb-add-btn" onClick={addCharacter}><Plus size={12} /></button>
        </div>
        {characters.length > 0 && (
          <div className="tb-char-list">
            {characters.map((c, i) => (
              <span key={i} className="tb-char-tag">
                {c} <button onClick={() => setCharacters(characters.filter((_, j) => j !== i))}>×</button>
              </span>
            ))}
          </div>
        )}

        <div className="tb-kw-title">
          <span>跨引擎知识注册</span>
          <button className="tb-add-btn" onClick={addKnowledge}><Plus size={10} /></button>
        </div>
        {knowledge.map((k, i) => (
          <div key={i} className="tb-kw-row">
            <input className="tb-kw-engine" placeholder="引擎名" value={k.engine}
              onChange={e => updateKnowledge(i, 'engine', e.target.value)} />
            <input className="tb-kw-cat" placeholder="分类" value={k.category}
              onChange={e => updateKnowledge(i, 'category', e.target.value)} />
            <input className="tb-kw-content" placeholder="知识内容" value={k.content}
              onChange={e => updateKnowledge(i, 'content', e.target.value)} />
            {knowledge.length > 1 && (
              <button className="tb-rm-btn" onClick={() => removeKnowledge(i)}><Trash2 size={12} /></button>
            )}
          </div>
        ))}

        <button className="tb-run-btn" onClick={runBuild} disabled={loading}>
          <ArrowRight size={14} /> {loading ? '构建中...' : '构建 W2 注入文本'}
        </button>

        {error && <div className="tb-error">❌ {error}</div>}

        {!result && !error && (
          <div className="tb-empty"><p>从多个引擎收集知识<br/>生成统一的W2写作指导注入</p></div>
        )}

        {result && (
          <div className="tb-result">
            <div className="tb-result-header">
              <span>W2注入文本 ({result.knowledge_count}个引擎)</span>
              <button className="tb-copy-btn" onClick={handleCopy}>
                {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? '已复制' : '复制'}
              </button>
            </div>
            <pre className="tb-injection">{result.injection || '(空 — 请先注册引擎知识)'}</pre>

            {result.knowledge_count > 0 && (
              <div className="tb-kw-list">
                <div className="tb-kw-list-title">已注册引擎</div>
                {Object.entries(result.knowledge).map(([engine, cats]) => (
                  <div key={engine} className="tb-kw-item">
                    <span className="tb-kw-engine-name">{engine}</span>
                    <span className="tb-kw-cats">{Object.keys(cats).join(', ')}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
