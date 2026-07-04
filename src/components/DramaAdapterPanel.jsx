import React, { useState } from 'react'
import { Film, Camera, Clock, DollarSign, Copy, Check, Scissors } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function DramaAdapterPanel({ chapterContent, onClose, toast }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [splitResult, setSplitResult] = useState(null)
  const [tab, setTab] = useState('convert')
  const [config, setConfig] = useState({ episode: 1, genre: '悬疑', title: '', has_paywall: false, max_scenes: 8 })
  const [copied, setCopied] = useState(false)

  const genres = ['悬疑', '言情', '玄幻', '都市', '古装', '科幻', '惊悚', '喜剧']

  const runConvert = async () => {
    if (!chapterContent) { toast?.('请先载入章节内容', 'warning'); return }
    setLoading(true); setError(null)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_DRAMA_CONVERT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent, ...config }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  const runSplit = async () => {
    if (!chapterContent) { toast?.('请先载入章节内容', 'warning'); return }
    setLoading(true)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_DRAMA_SPLIT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: chapterContent, max_scenes: config.max_scenes }),
      })
      if (!resp.ok) throw new Error('拆解失败')
      const data = await resp.json()
      setSplitResult(data)
    } catch (e) { toast?.(e.message, 'error') }
    finally { setLoading(false) }
  }

  const formatScript = (result) => {
    let lines = []
    lines.push(`══════ ${result.title} ══════`)
    lines.push(`题材: ${result.genre} | 时长: ${result.total_duration_min}分钟 | 结尾钩子: ${result.hook_type}`)
    lines.push('')
    result.scenes?.forEach(s => {
      lines.push(`【场景${s.scene_id}】${s.location} · ${s.time} · ${s.shot_type}(${s.camera})`)
      lines.push(`情绪: ${s.emotion} | 时长: ${s.duration_sec}秒`)
      if (s.dialogue) lines.push(`对话: ${s.dialogue}`)
      if (s.action) lines.push(`动作: ${s.action}`)
      lines.push('')
    })
    if (result.paywall_position) lines.push(`💰 付费卡点: 第${result.paywall_position}场景后`)
    lines.push(`🎣 钩子: ${result.hook_type} — ${result.hook_description}`)
    return lines.join('\n')
  }

  const handleCopy = () => {
    if (!result) return
    navigator.clipboard.writeText(formatScript(result))
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  const shotLabels = { '特写': 'CU', '近景': 'MS', '中景': 'FS', '全景': 'WS' }
  const emotionColors = { '紧张': '#dc2626', '温馨': '#f59e0b', '平静': '#6b7280', '愤怒': '#ef4444', '悲伤': '#3b82f6', '惊喜': '#8b5cf6' }

  return (
    <div className="da-panel">
      <div className="da-header">
        <h3><Film size={14} /> 短剧适配器</h3>
        <button className="da-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="da-body">
        <div className="da-tabs">
          {['convert', 'split'].map(t => (
            <button key={t} className={`da-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'convert' ? '📺 完整脚本' : '✂️ 场景拆解'}
            </button>
          ))}
        </div>

        {tab === 'convert' && (
          <div className="da-config">
            <div className="da-config-row">
              <label>集号</label><input className="da-cfg-sm" type="number" value={config.episode} onChange={e => setConfig({ ...config, episode: Number(e.target.value) })} />
              <label>场景数</label><input className="da-cfg-sm" type="number" min={3} max={15} value={config.max_scenes} onChange={e => setConfig({ ...config, max_scenes: Number(e.target.value) })} />
            </div>
            <div className="da-config-row">
              <label>题材</label>
              <select className="da-select" value={config.genre} onChange={e => setConfig({ ...config, genre: e.target.value })}>
                {genres.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <label>标题</label>
              <input className="da-cfg-text" value={config.title} onChange={e => setConfig({ ...config, title: e.target.value })} placeholder="留空自动生成" />
            </div>
            <label className="da-paywall">
              <input type="checkbox" checked={config.has_paywall} onChange={e => setConfig({ ...config, has_paywall: e.target.checked })} />
              <DollarSign size={12} /> 含付费卡点
            </label>
            <button className="da-run-btn" onClick={runConvert} disabled={loading}>
              <Camera size={14} /> {loading ? '转换中...' : '转换为短剧脚本'}
            </button>
          </div>
        )}

        {tab === 'split' && (
          <div className="da-config">
            <div className="da-config-row">
              <label>最大场景</label>
              <input className="da-cfg-sm" type="number" min={3} max={15} value={config.max_scenes} onChange={e => setConfig({ ...config, max_scenes: Number(e.target.value) })} />
            </div>
            <button className="da-run-btn" onClick={runSplit} disabled={loading}>
              <Scissors size={14} /> {loading ? '拆解中...' : '智能拆解场景'}
            </button>
          </div>
        )}

        {error && <div className="da-error">❌ {error}</div>}

        {splitResult && tab === 'split' && (
          <div className="da-result">
            <div className="da-split-title">拆解结果 ({splitResult.count}个场景)</div>
            {splitResult.scenes?.map(s => (
              <div key={s.scene_id} className="da-split-card">
                <div className="da-split-num">场景 {s.scene_id}</div>
                <div className="da-split-info">{s.location} · {s.time} · {s.emotion}</div>
                <div className="da-split-preview">{s.preview}</div>
                <span className="da-split-dialogue">{s.dialogue_count}段对话</span>
              </div>
            ))}
          </div>
        )}

        {result && tab === 'convert' && (
          <div className="da-result">
            <div className="da-result-header">
              <div>
                <div className="da-result-title">{result.title}</div>
                <div className="da-result-meta">
                  <span><Clock size={12} /> {result.total_duration_min}分钟</span>
                  <span><Film size={12} /> {result.scene_count}场景</span>
                  <span>{result.hook_type}钩</span>
                </div>
              </div>
              <button className="da-copy-btn" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? '已复制' : '复制脚本'}
              </button>
            </div>

            <div className="da-scenes">
              {result.scenes?.map(s => (
                <div key={s.scene_id} className="da-scene-card">
                  <div className="da-scene-header">
                    <span className="da-scene-num">S{s.scene_id}</span>
                    <span className="da-scene-loc">{s.location} · {s.time}</span>
                    <span className="da-scene-shot" title={s.shot_type}>{shotLabels[s.shot_type] || s.shot_type}</span>
                    <span className="da-scene-dur">{s.duration_sec}s</span>
                    <span className="da-scene-emo" style={{ color: emotionColors[s.emotion] || '#6b7280' }}>{s.emotion}</span>
                  </div>
                  <div className="da-scene-body">
                    {s.dialogue && <div className="da-dialogue">💬 {s.dialogue}</div>}
                    {s.action && <div className="da-action">{s.action}</div>}
                  </div>
                </div>
              ))}
            </div>

            {result.hook_type && (
              <div className="da-hook-bar">
                <span className="da-hook-label">结尾钩子: {result.hook_type}</span>
                <span className="da-hook-desc">{result.hook_description}</span>
              </div>
            )}

            {result.paywall_position > 0 && (
              <div className="da-paywall-bar">💰 付费卡点: 第{result.paywall_position}场景后</div>
            )}
          </div>
        )}

        {!result && !splitResult && !error && (
          <div className="da-empty"><p>将当前章节转换为短剧拍摄脚本<br/>自动拆解场景/镜头/机位/台词</p></div>
        )}
      </div>
    </div>
  )
}
