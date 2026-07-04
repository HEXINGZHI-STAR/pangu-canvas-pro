import React, { useState, useRef, useEffect } from 'react'
import {
  MessageCircle, Send, Sparkles, Zap, RefreshCw, X,
  Wand2, FileText, BookOpen, Lightbulb, ChevronDown,
  Loader2, Copy, Check, History, Trash2, Brain,
  User, Bot, Settings, Globe, Users, Clock, FileCode
} from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'
import { marked } from 'marked'

const QUICK_ACTIONS = [
  { id: 'continue', label: '续写下文', icon: FileText, prompt: '请根据当前章节内容，自然地续写下一段内容，保持文风和节奏一致。' },
  { id: 'polish', label: '润色改写', icon: Wand2, prompt: '请对选中的段落进行润色改写，增强文采和表现力，但保持原意。' },
  { id: 'describe', label: '场景描写', icon: BookOpen, prompt: '请为当前场景写一段生动的环境描写，融入五感细节。' },
  { id: 'inspire', label: '灵感激发', icon: Lightbulb, prompt: '请为当前剧情提供3个有趣的情节发展方向，每个附带简要说明。' },
  { id: 'dialogue', label: '对话生成', icon: MessageCircle, prompt: '请为当前场景中的角色生成一段自然流畅的对话，要符合角色性格。' },
  { id: 'outline', label: '大纲建议', icon: Zap, prompt: '请为后续章节提供一个大纲建议，包含关键情节点。' },
  { id: 'character', label: '角色分析', icon: Users, prompt: '请分析当前章节中主要角色的性格特点和行为动机。' },
  { id: 'worldview', label: '世界观构建', icon: Globe, prompt: '请为这个故事构建一个完整的世界观设定，包括规则和背景。' },
]

export default function CopilotPanel({ open, onClose, context = {}, activeView, onInsert }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [history, setHistory] = useState([])
  const [isInitialized, setIsInitialized] = useState(false)
  const [agentVersion, setAgentVersion] = useState('')
  const [isConnected, setIsConnected] = useState(false)
  const [models, setModels] = useState([])
  const [selectedModel, setSelectedModel] = useState('')
  const [showModelDropdown, setShowModelDropdown] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (open && !isInitialized) {
      setIsInitialized(true)
      const savedHistory = localStorage.getItem('copilot_history')
      if (savedHistory) {
        try {
          setHistory(JSON.parse(savedHistory))
        } catch (e) {
          setHistory([])
        }
      }
      checkAgentStatus()
      fetchModels()
    }
  }, [open])

  const checkAgentStatus = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.AGENT_HEALTH)
      if (response.ok) {
        const data = await response.json()
        setIsConnected(data.status === 'healthy')
        setAgentVersion(data.version || '')
      } else {
        setIsConnected(false)
      }
    } catch {
      setIsConnected(false)
    }
  }

  const fetchModels = async () => {
    try {
      const response = await fetch(API_ENDPOINTS.AGENT_MODELS)
      if (response.ok) {
        const data = await response.json()
        setModels(data.models || [])
        const recommended = data.models?.find(m => m.recommended)
        if (recommended) {
          setSelectedModel(recommended.key)
        }
      }
    } catch {
      setModels([])
    }
  }

  const buildContextMessage = (ctx, view) => {
    const parts = []
    if (ctx.projectName) parts.push(`项目：《${ctx.projectName}》`)
    if (ctx.chapterTitle) parts.push(`当前章节：${ctx.chapterTitle}`)
    if (ctx.characters?.length) parts.push(`相关角色：${ctx.characters.join('、')}`)
    if (ctx.selectedText) parts.push(`选中文本："${ctx.selectedText.slice(0, 200)}"`)
    if (parts.length === 0) return null
    return `写作上下文信息：${parts.join('；')}。请基于以上上下文回答。`
  }

  const saveToHistory = (content) => {
    const newHistory = [{ content, time: Date.now() }, ...history].slice(0, 10)
    setHistory(newHistory)
    localStorage.setItem('copilot_history', JSON.stringify(newHistory))
  }

  const clearHistory = () => {
    setHistory([])
    localStorage.removeItem('copilot_history')
  }

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const userMsg = { role: 'user', content: input.trim(), timestamp: Date.now() }
    setMessages(prev => [...prev, userMsg])
    saveToHistory(input.trim())
    setInput('')
    setLoading(true)

    const ctx = buildContextMessage(context, activeView)
    const fullPrompt = ctx ? `${ctx}\n\n${userMsg.content}` : userMsg.content

    const msgId = Date.now()
    setMessages(prev => [...prev, { role: 'assistant', content: '', id: msgId, timestamp: Date.now() }])

    try {
      const response = await fetch(API_ENDPOINTS.AGENT_CHAT_STREAM, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: fullPrompt,
          project_dir: context.projectDir || '',
          model: selectedModel || ''
        })
      })

      if (!response.ok) {
        const error = await response.json()
        setMessages(prev => prev.map(m => 
          m.id === msgId ? { ...m, content: `[错误] ${error.error || error.detail || '生成失败，请稍后重试'}` } : m
        ))
        setLoading(false)
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let accumulatedContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = line.slice(6)
              if (data === '[DONE]') {
                setMessages(prev => prev.map(m => 
                  m.id === msgId ? { ...m, content: accumulatedContent || '生成完成' } : m
                ))
                setLoading(false)
                return
              }
              const parsed = JSON.parse(data)
              if (parsed.content) {
                accumulatedContent += parsed.content
                setMessages(prev => prev.map(m => 
                  m.id === msgId ? { ...m, content: accumulatedContent } : m
                ))
              }
              if (parsed.error) {
                setMessages(prev => prev.map(m => 
                  m.id === msgId ? { ...m, content: `[错误] ${parsed.error}` } : m
                ))
                setLoading(false)
                return
              }
            } catch (e) {
              continue
            }
          }
        }
      }

      setMessages(prev => prev.map(m => 
        m.id === msgId ? { ...m, content: accumulatedContent || '生成完成' } : m
      ))
    } catch (error) {
      setMessages(prev => prev.map(m => 
        m.id === msgId ? { ...m, content: `[离线模式] 网络未连接，但您可以输入任何写作相关问题。连接服务器后将获得AI实时响应。\n\n您的问题："${userMsg.content.slice(0, 80)}..."` } : m
      ))
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = (action) => {
    const ctx = buildContextMessage(context, activeView)
    const fullPrompt = ctx ? `${ctx}\n\n${action.prompt}` : action.prompt
    setMessages(prev => [...prev, { role: 'user', content: action.label, timestamp: Date.now() }])
    handleSendWithPrompt(fullPrompt)
  }

  const handleSendWithPrompt = async (prompt) => {
    setLoading(true)
    const msgId = Date.now()
    setMessages(prev => [...prev, { role: 'assistant', content: '', id: msgId, timestamp: Date.now() }])
    try {
      const response = await fetch(API_ENDPOINTS.AGENT_CHAT_STREAM, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          project_dir: context.projectDir || '',
          model: selectedModel || ''
        })
      })

      if (!response.ok) {
        const error = await response.json()
        setMessages(prev => prev.map(m => 
          m.id === msgId ? { ...m, content: `[错误] ${error.error || error.detail || '生成失败'}` } : m
        ))
        setLoading(false)
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let accumulatedContent = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = line.slice(6)
              if (data === '[DONE]') {
                setMessages(prev => prev.map(m => 
                  m.id === msgId ? { ...m, content: accumulatedContent || '生成完成' } : m
                ))
                setLoading(false)
                return
              }
              const parsed = JSON.parse(data)
              if (parsed.content) {
                accumulatedContent += parsed.content
                setMessages(prev => prev.map(m => 
                  m.id === msgId ? { ...m, content: accumulatedContent } : m
                ))
              }
            } catch (e) {
              continue
            }
          }
        }
      }

      setMessages(prev => prev.map(m => 
        m.id === msgId ? { ...m, content: accumulatedContent || '生成完成' } : m
      ))
    } catch {
      setMessages(prev => prev.map(m => 
        m.id === msgId ? { ...m, content: '[离线模式] 请在启动后端服务后重试。' } : m
      ))
    } finally {
      setLoading(false)
    }
  }

  const handleCopy = (content) => {
    navigator.clipboard.writeText(content)
    setCopiedId(content.slice(0, 20))
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleInsert = (content) => {
    onInsert?.(content)
  }

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }

  if (!open) return null

  return (
    <div className="copilot-panel">
      <div className="copilot-header">
        <div className="copilot-header-left">
          <div className="copilot-status-dot">
            <div className={`copilot-status ${isConnected ? 'connected' : 'disconnected'}`} />
          </div>
          <Sparkles size={18} className="copilot-icon" />
          <span className="copilot-title">盘古AI写作助手</span>
          {agentVersion && <span className="copilot-version">{agentVersion}</span>}
        </div>

        <div className="copilot-model-selector" onClick={(e) => e.stopPropagation()}>
          <button 
            className="copilot-model-btn"
            onClick={() => setShowModelDropdown(!showModelDropdown)}
          >
            <span className="copilot-model-name">
              {models.find(m => m.key === selectedModel)?.display_name || '选择模型'}
            </span>
            <ChevronDown size={14} className={`copilot-model-arrow ${showModelDropdown ? 'rotated' : ''}`} />
          </button>
          {showModelDropdown && (
            <div className="copilot-model-dropdown">
              {models.map(model => (
                <button
                  key={model.key}
                  className={`copilot-model-item ${selectedModel === model.key ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedModel(model.key)
                    setShowModelDropdown(false)
                  }}
                >
                  <div className="copilot-model-item-header">
                    <span className="copilot-model-item-name">{model.display_name}</span>
                    {model.is_pro && <span className="copilot-model-pro-tag">Pro</span>}
                    {model.recommended && <span className="copilot-model-rec-tag">推荐</span>}
                  </div>
                  <div className="copilot-model-item-desc">{model.description}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="copilot-header-right">
          <button className="copilot-btn-icon" onClick={() => checkAgentStatus()} title="刷新状态">
            <RefreshCw size={14} />
          </button>
          <button className="copilot-btn-icon" onClick={() => setMessages([])} title="清空对话">
            <Clock size={14} />
          </button>
          <button className="copilot-btn-icon" onClick={onClose} title="关闭">
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="copilot-messages">
        {messages.length === 0 && (
          <div className="copilot-welcome">
            <Sparkles size={32} className="copilot-welcome-icon" />
            <h3>盘古AI写作助手</h3>
            <p>选择下方快捷操作或输入自定义需求</p>
            <div className="copilot-welcome-status">
              {isConnected ? (
                <span className="status-connected"><span className="status-dot"></span> 已连接</span>
              ) : (
                <span className="status-disconnected"><span className="status-dot"></span> 离线模式</span>
              )}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className={`copilot-message copilot-msg-${msg.role}`}>
            <div className="copilot-msg-avatar">
              {msg.role === 'user' ? (
                <User size={18} className="avatar-icon" />
              ) : (
                <Bot size={18} className="avatar-icon" />
              )}
            </div>
            <div className="copilot-msg-body">
              <div className="copilot-msg-header">
                <span className="copilot-msg-name">
                  {msg.role === 'user' ? '我' : '盘古AI'}
                </span>
                {msg.timestamp && (
                  <span className="copilot-msg-time">{formatTime(msg.timestamp)}</span>
                )}
              </div>
              <div 
                className="copilot-msg-content"
                dangerouslySetInnerHTML={{ __html: marked(msg.content) }}
              />
              {msg.role === 'assistant' && (
                <div className="copilot-msg-actions">
                  <button
                    className="copilot-action-btn"
                    onClick={() => handleCopy(msg.content)}
                    title="复制"
                  >
                    {copiedId === msg.content.slice(0, 20) ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                  <button
                    className="copilot-action-btn copilot-action-insert"
                    onClick={() => handleInsert(msg.content)}
                    title="插入到文档"
                  >
                    <FileText size={12} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="copilot-message copilot-msg-assistant">
            <div className="copilot-msg-avatar">
              <Bot size={18} className="avatar-icon" />
            </div>
            <div className="copilot-msg-body">
              <div className="copilot-msg-header">
                <span className="copilot-msg-name">盘古AI</span>
              </div>
              <div className="copilot-loading">
                <Loader2 size={16} className="copilot-loading-spinner" />
                <span className="copilot-loading-text">思考中...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {messages.length === 0 && (
        <>
          <div className="copilot-quick-actions">
            {QUICK_ACTIONS.map(action => {
              const ActionIcon = action.icon
              return (
                <button
                  key={action.id}
                  className="copilot-quick-btn"
                  onClick={() => handleQuickAction(action)}
                  disabled={loading}
                >
                  <ActionIcon size={16} />
                  <span>{action.label}</span>
                </button>
              )
            })}
          </div>

          {history.length > 0 && (
            <div className="copilot-history">
              <div className="copilot-history-header">
                <History size={14} />
                <span>历史记录</span>
                <button className="copilot-history-clear" onClick={clearHistory} title="清空历史">
                  <Trash2 size={12} />
                </button>
              </div>
              <div className="copilot-history-list">
                {history.map((item, idx) => (
                  <button
                    key={idx}
                    className="copilot-history-item"
                    onClick={() => {
                      setInput(item.content)
                    }}
                  >
                    {item.content.slice(0, 30)}{item.content.length > 30 ? '...' : ''}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <div className="copilot-input-area">
        <div className="copilot-input-row">
          <input
            className="copilot-input"
            placeholder="输入写作问题或生成指令..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            disabled={loading}
          />
          <button
            className="copilot-send-btn"
            onClick={handleSend}
            disabled={loading || !input.trim()}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}