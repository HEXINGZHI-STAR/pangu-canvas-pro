import { useState, useEffect, useCallback } from 'react'
import { BookOpen, Plus, Trash2, Search, CheckCircle, AlertTriangle, XCircle, Copy, Download, RotateCcw, FileText } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const CATEGORIES = ['人物', '地点', '物品', '组织', '能力']

export default function TerminologyPanel({ chapterContent = '', chapterTitle = '', chapterNum = 1, onClose, toast }) {
  const [terms, setTerms] = useState([])
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState('人物')
  const [newAliases, setNewAliases] = useState('')
  const [checkResult, setCheckResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [dictText, setDictText] = useState('')

  // Load dict on mount
  useEffect(() => {
    loadDict()
  }, [])

  const loadDict = async () => {
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_TERM_DICT)
      const d = await r.json()
      setDictText(d.dict_markdown)
      if (d.stats?.total_terms > 0) {
        const loaded = []
        const data = d.dict_json?.terms || {}
        for (const [name, info] of Object.entries(data)) {
          loaded.push({
            name,
            category: info.category || '人物',
            aliases: info.aliases || [],
            description: info.description || '',
          })
        }
        setTerms(loaded)
      }
    } catch (e) {
      console.error('Load dict failed:', e)
    }
  }

  const addTerm = async () => {
    if (!newName.trim()) return
    setLoading(true)
    try {
      const aliases = newAliases.split(/[,，]/).map(s => s.trim()).filter(Boolean)
      const r = await fetch(API_ENDPOINTS.ENGINE_TERM_REGISTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          terms: [{
            name: newName.trim(),
            category: newCategory,
            aliases,
          }],
        }),
      })
      const d = await r.json()
      if (d.registered?.length) {
        setTerms(prev => [...prev, { name: newName.trim(), category: newCategory, aliases, description: '' }])
        setNewName('')
        setNewAliases('')
        toast?.({ type: 'success', message: `已注册术语: ${newName.trim()}` })
      }
      await loadDict()
    } catch (e) {
      toast?.({ type: 'error', message: '注册失败' })
    }
    setLoading(false)
  }

  const removeTerm = async (name) => {
    // Note: terminology_checker doesn't have a remove method, so we reset and re-register
    try {
      await fetch(API_ENDPOINTS.ENGINE_TERM_RESET, { method: 'POST' })
      const remaining = terms.filter(t => t.name !== name)
      if (remaining.length > 0) {
        await fetch(API_ENDPOINTS.ENGINE_TERM_REGISTER, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ terms: remaining }),
        })
      }
      setTerms(remaining)
      await loadDict()
      toast?.({ type: 'info', message: `已移除: ${name}` })
    } catch (e) {
      toast?.({ type: 'error', message: '移除失败' })
    }
  }

  const checkTerminology = async () => {
    const text = chapterContent
    if (!text) {
      toast?.({ type: 'warning', message: '请先在编辑器中写入内容' })
      return
    }
    setLoading(true)
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_TERM_CHECK, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, chapter_num: chapterNum }),
      })
      const d = await r.json()
      setCheckResult(d)
      setDictText(d.dict || dictText)
      if (d.total_issues === 0) {
        toast?.({ type: 'success', message: '术语一致，未发现问题' })
      } else {
        toast?.({ type: 'warning', message: `发现 ${d.total_issues} 处术语问题` })
      }
    } catch (e) {
      toast?.({ type: 'error', message: '检查失败' })
    }
    setLoading(false)
  }

  const copyDict = () => {
    navigator.clipboard.writeText(dictText)
    toast?.({ type: 'success', message: '术语字典已复制' })
  }

  const autoExtract = async () => {
    const text = chapterContent
    if (!text) return
    setLoading(true)
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_TERM_REGISTER, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          terms: [],
          auto_extract: true,
          text,
          chapter_num: chapterNum,
        }),
      })
      const d = await r.json()
      if (d.auto_extracted?.length) {
        toast?.({ type: 'success', message: `自动提取 ${d.auto_extracted.length} 个术语` })
        loadDict()
      } else {
        toast?.({ type: 'info', message: '未发现新术语' })
      }
    } catch (e) {
      toast?.({ type: 'error', message: '自动提取失败' })
    }
    setLoading(false)
  }

  const resetAll = async () => {
    if (!window.confirm('确定要清空所有术语吗？')) return
    try {
      await fetch(API_ENDPOINTS.ENGINE_TERM_RESET, { method: 'POST' })
      setTerms([])
      setCheckResult(null)
      setDictText('')
      toast?.({ type: 'info', message: '术语检查器已重置' })
    } catch (e) {
      toast?.({ type: 'error', message: '重置失败' })
    }
  }

  const byCategory = {}
  CATEGORIES.forEach(c => { byCategory[c] = terms.filter(t => t.category === c) })

  return (
    <div className="tp-panel">
      {/* Header */}
      <div className="tp-header" style={{ background: '#eff6ff' }}>
        <h3 style={{ color: '#1d4ed8' }}>
          <BookOpen size={16} /> 术语一致性
        </h3>
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="tp-close" onClick={resetAll} title="重置"><RotateCcw size={14} /></button>
          <button className="tp-close" onClick={onClose} title="关闭">&times;</button>
        </div>
      </div>

      {/* Add term */}
      <div className="tp-section">
        <div className="tp-label"><Plus size={14} /> 添加术语</div>
        <div className="cp-add-row" style={{ marginBottom: 6 }}>
          <input className="cp-input" placeholder="术语名 (如: 萧炎)" value={newName} onChange={e => setNewName(e.target.value)} />
          <select className="cp-select" value={newCategory} onChange={e => setNewCategory(e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="cp-add-row">
          <input className="cp-input" placeholder="别称 (逗号分隔, 如: 炎帝,药岩)" value={newAliases} onChange={e => setNewAliases(e.target.value)} />
          <button className="cp-btn-sm" onClick={addTerm} disabled={loading || !newName.trim()}>添加</button>
        </div>
      </div>

      {/* Term list */}
      {terms.length > 0 && (
        <div className="tp-section">
          <div className="tp-label" style={{ justifyContent: 'space-between' }}>
            <span><BookOpen size={14} /> 术语库 ({terms.length})</span>
            <span style={{ fontSize: 10, color: '#9ca3af' }}>
              {CATEGORIES.map(c => byCategory[c].length > 0 ? `${c}${byCategory[c].length} ` : '').filter(Boolean).join('|')}
            </span>
          </div>
          {CATEGORIES.map(cat => {
            const catTerms = byCategory[cat]
            if (!catTerms.length) return null
            return (
              <div key={cat} style={{ marginBottom: 6 }}>
                <div style={{ fontSize: 10, color: '#6b7280', fontWeight: 600, marginBottom: 3 }}>{cat}</div>
                {catTerms.map(t => (
                  <div key={t.name} className="cp-char-card" style={{ padding: '6px 10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{t.name}</span>
                      <button className="cp-char-remove" onClick={() => removeTerm(t.name)} title="删除">
                        <Trash2 size={12} />
                      </button>
                    </div>
                    {t.aliases?.length > 0 && (
                      <div style={{ fontSize: 10, color: '#6b7280', marginTop: 2 }}>
                        别称: {Array.isArray(t.aliases) ? t.aliases.join(', ') : t.aliases}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* Actions */}
      {chapterContent && (
        <div className="tp-section">
          <div className="tp-label"><Search size={14} /> 检查 & 提取</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="tp-btn tp-btn-primary" onClick={checkTerminology} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
              <CheckCircle size={14} /> 检查一致性
            </button>
            <button className="tp-btn" onClick={autoExtract} disabled={loading} style={{ flex: 1, justifyContent: 'center' }}>
              <FileText size={14} /> 自动提取
            </button>
          </div>
        </div>
      )}

      {/* Check results */}
      {checkResult && (checkResult.total_issues > 0 ? (
        <div className="tp-section">
          <div className="tp-label">
            <AlertTriangle size={14} style={{ color: '#d97706' }} />
            发现 {checkResult.total_issues} 个问题
            <span style={{ fontSize: 10, color: '#9ca3af', marginLeft: 'auto' }}>
              ⛔{checkResult.stats?.error_issues || 0} ⚠{checkResult.stats?.warning_issues || 0}
            </span>
          </div>
          {checkResult.issues.map((iss, i) => (
            <div key={i} className={`cis-issue cis-issue-${iss.severity === 'error' ? 'error' : 'warning'}`}>
              <div className="cis-issue-header">
                {iss.severity === 'error' ? <XCircle size={12} className="cis-sev-error" /> : <AlertTriangle size={12} className="cis-sev-warn" />}
                <span className="cis-issue-type">{iss.term}</span>
                <span style={{ fontSize: 10, color: '#6b7280' }}>→ {iss.canonical}</span>
                <span className={`cis-issue-sev ${iss.severity === 'error' ? 'cis-sev-error' : 'cis-sev-warn'}`}>
                  {iss.severity}
                </span>
                <span className="cis-issue-ch">Ch.{iss.chapter}</span>
              </div>
              <div className="cis-issue-desc">
                <div className="cis-suggestion">{iss.suggestion}</div>
                <div className="cis-issue-entities" style={{ marginTop: 2 }}>上下文: "...{iss.context}..."</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="tp-section">
          <div className="tp-label" style={{ color: '#16a34a' }}>
            <CheckCircle size={14} style={{ color: '#16a34a' }} /> 术语一致，未发现问题
          </div>
        </div>
      ))}

      {/* Dict preview */}
      {dictText && dictText !== '## 术语字典（保持一致性）' && (
        <div className="tp-section">
          <div className="tp-label" style={{ justifyContent: 'space-between' }}>
            <span><Copy size={14} /> 术语字典</span>
            <button className="tp-copy-btn" onClick={copyDict}><Copy size={10} />复制</button>
          </div>
          <pre className="cp-prompt" style={{ maxHeight: 150 }}>{dictText}</pre>
        </div>
      )}
    </div>
  )
}
