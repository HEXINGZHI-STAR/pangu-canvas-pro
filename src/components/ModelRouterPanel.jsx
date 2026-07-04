import React, { useState } from 'react'
import { Cpu, Zap, AlertTriangle } from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

export default function ModelRouterPanel({ chapterContent, onClose, toast }) {  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [taskType, setTaskType] = useState('chapter')

  const taskTypes = [
    { value: 'chapter', label: '章节写作', icon: '📝' },
    { value: 'review', label: '质量评审', icon: '🔍' },
    { value: 'polish', label: '文字润色', icon: '✨' },
    { value: 'qc', label: '硬门检查', icon: '🛡️' },
  ]

  const complexityColors = { simple: '#10b981', medium: '#f59e0b', complex: '#ef4444' }
  const complexityLabels = { simple: '简单 (低成本)', medium: '中等 (标准)', complex: '复杂 (高消费)' }

  const runAnalyze = async () => {
    setLoading(true); setError(null)
    try {
      const resp = await fetch(API_ENDPOINTS.ENGINE_MODEL_ANALYZE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: chapterContent || '测试文本', task_type: taskType }),
      })
      if (!resp.ok) throw new Error((await resp.json()).detail || '请求失败')
      const data = await resp.json()
      setResult(data)
    } catch (e) {
      setError(e.message); toast?.(e.message, 'error')
    } finally { setLoading(false) }
  }

  return (
    <div className="mr-panel">
      <div className="mr-header">
        <h3><Cpu size={14} /> 模型路由器</h3>
        <button className="mr-close-btn" onClick={onClose}>×</button>
      </div>
      <div className="mr-body">
        <div className="mr-task-row">
          <span className="mr-task-label">任务类型</span>
          <div className="mr-task-group">
            {taskTypes.map(t => (
              <button key={t.value}
                className={`mr-task-btn ${taskType === t.value ? 'active' : ''}`}
                onClick={() => setTaskType(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <button className="mr-run-btn" onClick={runAnalyze} disabled={loading}>
          <Cpu size={14} /> {loading ? '分析中...' : '分析复杂度'}
        </button>

        {error && <div className="mr-error">❌ {error}</div>}

        {!result && !error && (
          <div className="mr-empty"><p>选择任务类型，点击分析<br/>系统会根据Prompt长度和任务类型推荐最优模型</p></div>
        )}

        {result && (
          <div className="mr-result">
            <div className="mr-complexity-badge" style={{ background: complexityColors[result.complexity] + '18', color: complexityColors[result.complexity], borderColor: complexityColors[result.complexity] }}>
              <Zap size={20} />
              <div>
                <div className="mr-complexity-label">{complexityLabels[result.complexity]}</div>
                <div className="mr-complexity-detail">输入 {result.prompt_length} 字符 | {result.task_type}</div>
              </div>
            </div>
            <div className="mr-section">
              <div className="mr-section-title">推荐配置</div>
              <div className="mr-config-grid">
                <div className="mr-config-item"><span className="mr-config-label">模型</span><span className="mr-config-value">{result.suggestion.model}</span></div>
                <div className="mr-config-item"><span className="mr-config-label">Max Tokens</span><span className="mr-config-value">{result.suggestion.max_tokens}</span></div>
                <div className="mr-config-item"><span className="mr-config-label">预估费用</span><span className="mr-config-value">{result.suggestion.cost}</span></div>
                <div className="mr-config-item"><span className="mr-config-label">适用场景</span><span className="mr-config-value">{result.suggestion['适用']}</span></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
