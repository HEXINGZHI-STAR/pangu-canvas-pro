import { useState, useEffect, useCallback } from 'react'
import { GitBranch, Send, Sliders, BarChart3, Zap, Layers, Copy, Info } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const ENGINE_LABELS = {
  character_enhancer: '角色增强',
  detective_style: '推理风格',
  data_bridge: '数据桥接',
  reflection_agent: '反思代理',
  quality_judge: '质量评审',
  template_bridge: '模板桥接',
  w2_enhancer: '题材增强',
  consistency_graph: '一致性图',
  terminology_checker: '术语检查',
  narrative_engine: '叙事引擎',
  plot_enhancer: '剧情增强',
  intrigue_engine: '权谋引擎',
  drama_adapter: '短剧适配',
  human_fingerprint: '人类指纹',
  proofreader: '校对器',
  taste_rules: '品味规则',
}

const CATEGORY_LABELS = {
  rules: '规则',
  sensory_guide: '五感指南',
  benchmarks: '基准数据',
  benchmarks_detail: '详细基准',
  constraints: '约束',
  style_guide: '风格指南',
  genre_info: '题材信息',
  character_data: '角色数据',
  world_state: '世界状态',
}

export default function ContextRouterPanel({ onClose, toast, totalChapters = 1 }) {
  const [chapterNum, setChapterNum] = useState(1)
  const [chapterTask, setChapterTask] = useState('')
  const [tokenBudget, setTokenBudget] = useState(2000)
  const [knowledgePool, setKnowledgePool] = useState({})
  const [routeResult, setRouteResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [newEngine, setNewEngine] = useState(Object.keys(ENGINE_LABELS)[0])
  const [newCategory, setNewCategory] = useState('rules')
  const [newContent, setNewContent] = useState('')

  const predefinedTasks = [
    '开篇引入主角和世界观',
    '推进主线剧情',
    '角色关系发展',
    '伏笔埋设',
    '高潮对抗',
    '收尾铺垫',
    '日常过渡',
  ]

  const addKnowledge = () => {
    if (!newContent.trim()) return
    setKnowledgePool(prev => ({
      ...prev,
      [newEngine]: {
        ...(prev[newEngine] || {}),
        [newCategory]: newContent.trim(),
      }
    }))
    setNewContent('')
    setShowAdd(false)
  }

  const removeKnowledge = (engine, category) => {
    setKnowledgePool(prev => {
      const updated = { ...prev }
      if (updated[engine]) {
        delete updated[engine][category]
        if (Object.keys(updated[engine]).length === 0) {
          delete updated[engine]
        }
      }
      return updated
    })
  }

  const doRoute = async () => {
    if (!chapterTask.trim() && Object.keys(knowledgePool).length === 0) return
    setLoading(true)
    try {
      const r = await fetch(API_ENDPOINTS.ENGINE_CONTEXT_ROUTE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapter_num: chapterNum,
          chapter_task: chapterTask.trim(),
          knowledge_pool: knowledgePool,
          max_tokens: tokenBudget,
        }),
      })
      const d = await r.json()
      setRouteResult(d)
      if (d.injection) {
        toast?.({ type: 'success', message: `路由完成: ~${d.tokens_estimated} tokens / ${d.budget}` })
      } else if (Object.keys(knowledgePool).length === 0) {
        toast?.({ type: 'warning', message: '请先添加知识片段再路由' })
      } else {
        toast?.({ type: 'info', message: '所有知识已被过滤' })
      }
    } catch (e) {
      toast?.({ type: 'error', message: '路由失败' })
    }
    setLoading(false)
  }

  const copyResult = () => {
    if (routeResult?.injection) {
      navigator.clipboard.writeText(routeResult.injection)
      toast?.({ type: 'success', message: '路由结果已复制' })
    }
  }

  const totalFragments = Object.values(knowledgePool).reduce((sum, cats) => sum + Object.keys(cats).length, 0)

  return (
    <div className="tp-panel">
      {/* Header */}
      <div className="tp-header" style={{ background: '#fefce8' }}>
        <h3 style={{ color: '#a16207' }}>
          <GitBranch size={16} /> 上下文路由
        </h3>
        <button className="tp-close" onClick={onClose} title="关闭">&times;</button>
      </div>

      {/* Chapter & Task */}
      <div className="tp-section">
        <div className="tp-label"><Sliders size={14} /> 路由参数</div>
        <div className="cis-form-row" style={{ marginBottom: 8 }}>
          <label className="cis-label-sm">章节</label>
          <input className="cis-input-xs" type="number" min={1} max={totalChapters || 999} value={chapterNum} onChange={e => setChapterNum(Number(e.target.value) || 1)} />
          <label className="cis-label-sm">Token预算</label>
          <input className="cis-input-sm" type="number" min={500} max={8000} step={500} value={tokenBudget} onChange={e => setTokenBudget(Number(e.target.value) || 2000)} />
        </div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
          {predefinedTasks.map(t => (
            <button
              key={t}
              className="tp-cat"
              style={chapterTask === t ? { borderColor: '#eab308', background: '#fefce8', color: '#a16207' } : {}}
              onClick={() => setChapterTask(chapterTask === t ? '' : t)}
            >
              {t.length > 6 ? t.slice(0, 6) + '...' : t}
            </button>
          ))}
        </div>
        <input className="tp-textarea" rows={2} placeholder="或自定义本章写作任务 (如: 描写主角第一次使用异能)" value={chapterTask} onChange={e => setChapterTask(e.target.value)} />
      </div>

      {/* Knowledge Pool */}
      <div className="tp-section">
        <div className="tp-label" style={{ justifyContent: 'space-between' }}>
          <span><Layers size={14} /> 知识池 ({totalFragments} 片段)</span>
          <button className="cp-btn-sm" onClick={() => setShowAdd(!showAdd)}>+ 添加</button>
        </div>

        {showAdd && (
          <div style={{ padding: '8px 0', marginBottom: 8, borderBottom: '1px solid #f0f0f0' }}>
            <div className="cis-form-row">
              <select className="cis-select-sm" value={newEngine} onChange={e => setNewEngine(e.target.value)}>
                {Object.entries(ENGINE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <input className="cis-input-lg" placeholder="知识分类 (如: rules)" value={newCategory} onChange={e => setNewCategory(e.target.value)} />
            </div>
            <textarea className="tp-textarea" rows={2} placeholder="知识内容..." value={newContent} onChange={e => setNewContent(e.target.value)} style={{ marginBottom: 6 }} />
            <button className="cp-btn-sm" onClick={addKnowledge} disabled={!newContent.trim()}>确认添加</button>
          </div>
        )}

        {Object.keys(knowledgePool).length > 0 ? (
          Object.entries(knowledgePool).map(([engine, cats]) => (
            Object.entries(cats).map(([cat, content]) => (
              <div key={`${engine}-${cat}`} className="cp-char-card" style={{ padding: '8px 10px', marginBottom: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                    <span className="cis-tag cis-tag-character" style={{ fontSize: 10 }}>
                      {ENGINE_LABELS[engine] || engine}
                    </span>
                    <span style={{ fontSize: 10, color: '#9ca3af' }}>
                      {CATEGORY_LABELS[cat] || cat}
                    </span>
                  </div>
                  <button className="cp-char-remove" onClick={() => removeKnowledge(engine, cat)} title="删除">
                    &times;
                  </button>
                </div>
                <div style={{ fontSize: 11, color: '#4b5563', maxHeight: 40, overflow: 'hidden' }}>
                  {content.length > 80 ? content.slice(0, 80) + '...' : content}
                </div>
              </div>
            ))
          ))
        ) : (
          <div className="cis-empty" style={{ padding: '12px 0', fontSize: 11 }}>
            暂无知识片段 — 点击"+ 添加"从引擎知识库中选择片段注入
          </div>
        )}
      </div>

      {/* Route button */}
      <div className="tp-section">
        <button className="tp-btn tp-btn-primary" onClick={doRoute} disabled={loading || Object.keys(knowledgePool).length === 0}
          style={{ width: '100%', justifyContent: 'center' }}>
          <Send size={14} /> 执行路由
          {loading && '...'}
        </button>
      </div>

      {/* Route result */}
      {routeResult && (
        <div className="tp-section">
          <div className="tp-label" style={{ justifyContent: 'space-between' }}>
            <span><Zap size={14} /> 路由结果</span>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 10, color: '#9ca3af' }}>
                ~{routeResult.tokens_estimated} / {routeResult.budget} tokens
              </span>
              {routeResult.injection && (
                <button className="tp-copy-btn" onClick={copyResult}><Copy size={10} />复制</button>
              )}
            </div>
          </div>
          {routeResult.injection ? (
            <pre className="cp-prompt" style={{ maxHeight: 200 }}>{routeResult.injection}</pre>
          ) : (
            <div className="cis-empty" style={{ padding: 12, fontSize: 11 }}>所有知识被过滤，检查本章任务是否与知识池匹配</div>
          )}
          {routeResult.stats && Object.keys(routeResult.stats).length > 0 && (
            <div style={{ marginTop: 8, padding: '8px 10px', background: '#f9fafb', borderRadius: 6 }}>
              <div className="tp-label" style={{ marginBottom: 4 }}><BarChart3 size={12} /> 路由统计</div>
              <div style={{ fontSize: 11, color: '#6b7280', lineHeight: 1.7 }}>
                {Object.entries(routeResult.stats).map(([k, v]) => (
                  <div key={k}>{k}: {typeof v === 'string' ? v : JSON.stringify(v)}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stage hint */}
      <div className="tp-section" style={{ background: '#fffbeb', borderTop: '1px solid #fde68a' }}>
        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
          <Info size={12} style={{ color: '#d97706', marginTop: 1, flexShrink: 0 }} />
          <div style={{ fontSize: 10, color: '#92400e', lineHeight: 1.5 }}>
            上下文路由根据章节阶段和任务智能选择引擎知识。章节1-3章侧重角色规则，4-10章侧重推理风格，10+章侧重模板桥接。控制Token预算避免过载。
          </div>
        </div>
      </div>
    </div>
  )
}
