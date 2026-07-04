import styles from './AgentPage.module.css'
import clsx from 'clsx'
import { useState, useEffect, useRef } from 'react'
import { 
  Send, Sparkles, Users, Globe, BookOpen, FolderOpen, 
  RefreshCw, Copy, ClipboardList, Trash2, Plus, ChevronRight,
  ChevronDown, Loader2, MessageCircle, FileText, Wand2,
  Brain, CheckCircle, AlertCircle, Clock, ArrowRight,
  Terminal, Eye, History, Download, PenTool, Edit3, Shield, Palette
} from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'
import { useAgentStore } from '../store/agent'

const AGENT_ICONS = {
  architect: Sparkles,
  scribe: PenTool,
  editor: Edit3,
  guardian: Shield,
  curator: Palette,
}

export default function AgentPage({ context = {} }) {
  // 从 Store 读取共享状态
  const { 
    agents, 
    selectedAgent, 
    selectAgent, 
    messages, 
    setMessages, 
    selectedModel, 
    setSelectedModel,
    genre,
    platform
  } = useAgentStore()

  // 纯 UI 本地状态
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [models, setModels] = useState([])
  const [showModelDropdown, setShowModelDropdown] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [agentVersion, setAgentVersion] = useState('')
  const [activeTasks, setActiveTasks] = useState([])
  const [reactSteps, setReactSteps] = useState([])
  const [projectInfo, setProjectInfo] = useState(null)
  const [characters, setCharacters] = useState([])
  const [worldview, setWorldview] = useState(null)
  const [showContextPanel, setShowContextPanel] = useState(true)
  const [showTaskPanel, setShowTaskPanel] = useState(true)
  const [copiedId, setCopiedId] = useState(null)
  const [history, setHistory] = useState([])
  
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    checkAgentStatus()
    fetchModels()
    loadProjectInfo()
    loadHistory()
  }, [])

  useEffect(() => {
    if (context.projectDir) {
      loadProjectInfo(context.projectDir)
    }
  }, [context.projectDir])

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

  const loadProjectInfo = async (dir = '') => {
    try {
      const response = await fetch(API_ENDPOINTS.RESOURCES_PROJECTS)
      if (response.ok) {
        const data = await response.json()
        if (data.projects && data.projects.length > 0) {
          setProjectInfo(data.projects[0])
        }
      }
    } catch {
      setProjectInfo(null)
    }
  }

  const loadHistory = () => {
    const saved = localStorage.getItem('agent_history')
    if (saved) {
      try {
        setHistory(JSON.parse(saved))
      } catch {
        setHistory([])
      }
    }
  }

  // ── 对话持久化：从 localStorage 恢复 messages ──
  useEffect(() => {
    const savedMessages = localStorage.getItem('agent_messages')
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed)
        }
      } catch {
        // 解析失败，忽略
      }
    }
  }, [])

  // ── 对话持久化：messages 变化时保存到 localStorage ──
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('agent_messages', JSON.stringify(messages))
    }
  }, [messages])

  const saveToHistory = (msg) => {
    const newHistory = [msg, ...history].slice(0, 20)
    setHistory(newHistory)
    localStorage.setItem('agent_history', JSON.stringify(newHistory))
  }

  const handleSend = async (overrideMessage = '') => {
    const messageToSend = overrideMessage || input
    if (!messageToSend.trim() || loading) return
    
    // 如果选择了角色，注入系统提示
    let finalMessage = messageToSend.trim()
    if (selectedAgent) {
      finalMessage = `[角色：${selectedAgent.name}（${selectedAgent.role}）]\n${selectedAgent.desc}。当前题材：${genre}，平台：${platform}。\n\n${finalMessage}`
    }
    
    const userMsg = { 
      role: 'user', 
      content: messageToSend.trim(), 
      timestamp: Date.now(),
      id: `msg-${Date.now()}`
    }
    setMessages(prev => [...prev, userMsg])
    saveToHistory(messageToSend.trim())
    setInput('')
    setLoading(true)
    setReactSteps([])

    const msgId = `msg-${Date.now()}-assistant`
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: '', 
      id: msgId, 
      timestamp: Date.now(),
      isStreaming: true
    }])

    try {
      const response = await fetch(API_ENDPOINTS.AGENT_CHAT_STREAM, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: finalMessage,
          project_dir: context.projectDir || '',
          model: selectedModel || ''
        })
      })

      if (!response.ok) {
        throw new Error('请求失败')
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            
            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                setMessages(prev => prev.map(msg => 
                  msg.id === msgId 
                    ? { ...msg, content: msg.content + parsed.content }
                    : msg
                ))
              }
            } catch {}
          }
        }
      }

      setMessages(prev => prev.map(msg => 
        msg.id === msgId ? { ...msg, isStreaming: false } : msg
      ))

    } catch (error) {
      console.error('发送消息失败:', error)
      setMessages(prev => prev.map(msg => 
        msg.id === msgId 
          ? { ...msg, content: `发送失败: ${error.message}` }
          : msg
      ))
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const copyMessage = (id, content) => {
    navigator.clipboard.writeText(content)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const insertMessage = (content) => {
    if (context.onInsert) {
      context.onInsert(content)
    }
  }

  const clearMessages = () => {
    setMessages([])
  }

  // 角色专属快捷按钮配置（结构化工具调用版）
  const ROLE_ACTIONS = {
    architect: [
      { label: '生成大纲', icon: ClipboardList, toolName: 'generate_outline', toolArgs: { genre: '玄幻', task: '生成三幕式大纲' } },
      { label: '三幕式结构', icon: FileText, toolName: 'generate_outline', toolArgs: { genre: '玄幻', task: '分析三幕式结构' } },
      { label: '角色弧线', icon: Users, toolName: 'generate_outline', toolArgs: { genre: '玄幻', task: '设计角色成长弧线' } },
      { label: '情节节奏', icon: Brain, toolName: 'analyze_text', toolArgs: {} },
      { label: '悬念设计', icon: Sparkles, toolName: 'generate_beat_sheet', toolArgs: { task: '设计悬念' } },
    ],
    scribe: [
      { label: '写章节', icon: FileText, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '写一章小说' } },
      { label: '深POV段落', icon: FileText, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '深POV场景描写' } },
      { label: '对话创作', icon: MessageCircle, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '紧张对峙对话' } },
      { label: '感官描写', icon: Eye, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '五感描写场景' } },
      { label: '动作戏', icon: ArrowRight, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '快节奏战斗动作戏' } },
    ],
    editor: [
      { label: '润色', icon: Edit3, toolName: 'polish_text', toolArgs: {} },
      { label: '节奏分析', icon: Brain, toolName: 'analyze_text', toolArgs: {} },
      { label: '风格评分', icon: Sparkles, toolName: 'analyze_text', toolArgs: {} },
      { label: '删减冗余', icon: Trash2, toolName: 'polish_text', toolArgs: {} },
      { label: '一致性检查', icon: CheckCircle, toolName: 'check_consistency', toolArgs: {} },
    ],
    guardian: [
      { label: '一致性检查', icon: CheckCircle, toolName: 'check_consistency', toolArgs: {} },
      { label: '时间线验证', icon: Clock, toolName: 'check_consistency', toolArgs: {} },
      { label: '逻辑冲突', icon: AlertCircle, toolName: 'check_consistency', toolArgs: {} },
      { label: '角色漂移', icon: Users, toolName: 'check_consistency', toolArgs: {} },
      { label: '伏笔回收', icon: History, toolName: 'check_consistency', toolArgs: {} },
    ],
    curator: [
      { label: '声音一致性', icon: PenTool, toolName: 'analyze_text', toolArgs: {} },
      { label: '句式优化', icon: FileText, toolName: 'polish_text', toolArgs: {} },
      { label: '节奏控制', icon: Brain, toolName: 'analyze_text', toolArgs: {} },
      { label: '修辞提升', icon: Sparkles, toolName: 'polish_text', toolArgs: {} },
      { label: '情感渲染', icon: Eye, toolName: 'polish_text', toolArgs: {} },
    ],
  }

  const GENERIC_ACTIONS = [
    { label: '写章节', icon: FileText, toolName: 'generate_chapter', toolArgs: { genre: '玄幻', chapter_num: 1, task: '写一章小说' } },
    { label: '生成大纲', icon: ClipboardList, toolName: 'generate_outline', toolArgs: { genre: '玄幻', task: '生成小说大纲' } },
    { label: '润色', icon: Sparkles, toolName: 'polish_text', toolArgs: {} },
    { label: '分析', icon: Brain, toolName: 'analyze_text', toolArgs: {} },
    { label: '一致性检查', icon: CheckCircle, toolName: 'check_consistency', toolArgs: {} },
    { label: '节拍表', icon: FileText, toolName: 'generate_beat_sheet', toolArgs: { task: '生成节拍表' } },
    { label: '推荐事件', icon: Globe, toolName: 'recommend_event', toolArgs: { genre: '玄幻', chapter_num: 1 } },
    { label: '搜索记忆', icon: ArrowRight, toolName: 'search_memory', toolArgs: { project: '', chapter: 1 } },
  ]

  const quickActions = selectedAgent
    ? ROLE_ACTIONS[selectedAgent.id] || GENERIC_ACTIONS
    : GENERIC_ACTIONS

  const callTool = async (toolName, toolArgs) => {
    setLoading(true)
    const userMsg = { 
      role: 'user', 
      content: `调用工具: ${toolName}`, 
      timestamp: Date.now(),
      id: `msg-${Date.now()}`,
      isToolCall: true,
    }
    setMessages(prev => [...prev, userMsg])

    const msgId = `msg-${Date.now()}-assistant`
    setMessages(prev => [...prev, { 
      role: 'assistant', 
      content: '', 
      id: msgId, 
      timestamp: Date.now(),
      isStreaming: true,
      isToolResult: true,
    }])

    try {
      const res = await fetch(`${API_ENDPOINTS.TOOL_EXECUTE}/${toolName}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ arguments: toolArgs }),
      })
      const data = await res.json()
      
      let resultText = ''
      if (data.success) {
        if (data.result.content) {
          resultText = data.result.content
        } else if (data.result.outline) {
          resultText = data.result.outline
        } else {
          resultText = JSON.stringify(data.result, null, 2)
        }
      } else {
        resultText = `工具执行失败: ${data.error || '未知错误'}`
      }

      setMessages(prev => prev.map(msg => 
        msg.id === msgId 
          ? { ...msg, content: resultText, isStreaming: false }
          : msg
      ))
    } catch (error) {
      setMessages(prev => prev.map(msg => 
        msg.id === msgId 
          ? { ...msg, content: `调用失败: ${error.message}`, isStreaming: false }
          : msg
      ))
    } finally {
      setLoading(false)
    }
  }

  const handleQuickAction = (action) => {
    if (action.toolName) {
      callTool(action.toolName, action.toolArgs)
    } else {
      handleSend(action.prompt || '')
    }
  }

  return (
    <div className={styles.agentPage}>
      <div className={styles.agentHeader}>
        <div className={styles.agentHeaderLeft}>
          <div className={styles.agentStatusDot}>
            <div className={clsx(styles.agentStatus, (isConnected ? styles.connected : styles.disconnected))} />
          </div>
          <Sparkles size={20} className={styles.agentIcon} />
          <div className={styles.agentTitleGroup}>
            <span className={styles.agentTitle}>盘古写作 Agent</span>
            {agentVersion && <span className={styles.agentVersion}>{agentVersion}</span>}
          </div>
        </div>

        <div className={styles.agentModelSelector} onClick={(e) => e.stopPropagation()}>
          <button 
            className={styles.agentModelBtn}
            onClick={() => setShowModelDropdown(!showModelDropdown)}
          >
            <span className={styles.agentModelName}>
              {models.find(m => m.key === selectedModel)?.display_name || '选择模型'}
            </span>
            <ChevronDown size={14} className={clsx(styles.agentModelArrow, showModelDropdown && styles.rotated)} />
          </button>
          {showModelDropdown && (
            <div className={styles.agentModelDropdown}>
              {models.map(model => (
                <button
                  key={model.key}
                  className={clsx(styles.agentModelItem, selectedModel === model.key && styles.selected)}
                  onClick={() => {
                    setSelectedModel(model.key)
                    setShowModelDropdown(false)
                  }}
                >
                  <div className={styles.agentModelItemHeader}>
                    <span className={styles.agentModelItemName}>{model.display_name}</span>
                    {model.is_pro && <span className={styles.agentModelProTag}>Pro</span>}
                    {model.recommended && <span className={styles.agentModelRecTag}>推荐</span>}
                  </div>
                  <div className={styles.agentModelItemDesc}>{model.description}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.agentHeaderActions}>
          <button className={styles.agentActionBtn} onClick={clearMessages} title="清空对话" aria-label="清空对话">
            <Trash2 size={14} />
          </button>
          <button className={styles.agentActionBtn} onClick={checkAgentStatus} title="刷新连接" aria-label="刷新连接">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      <div className={styles.agentMain}>
        {showContextPanel && (
          <div className={styles.agentSidebar}>
            <AgentContext 
              projectInfo={projectInfo}
              characters={characters}
              worldview={worldview}
              onRefresh={loadProjectInfo}
            />
          </div>
        )}

        <div className={styles.agentCenter}>
          <div className={styles.agentChat}>
            <div className={styles.agentChatHeader}>
              <MessageCircle size={16} />
              <span>对话历史</span>
              <div className={styles.agentChatHeaderActions}>
                <button className={styles.agentChatHistoryBtn} onClick={() => {}}>
                  <History size={14} />
                  {history.length}
                </button>
              </div>
            </div>

            {/* 角色选择条 */}
            <div className={styles.agentRoleBar}>
              {agents.map(agent => {
                const Icon = AGENT_ICONS[agent.id]
                const isActive = selectedAgent?.id === agent.id
                return (
                  <button
                    key={agent.id}
                    className={clsx(styles.agentRoleBtn, isActive && styles.active)}
                    onClick={() => selectAgent(isActive ? null : agent)}
                    title={`${agent.name} — ${agent.desc}`}
                  >
                    <Icon size={13} />
                    <span>{agent.name}</span>
                  </button>
                )
              })}
              {selectedAgent && (
                <button 
                  className={styles.agentRoleClear} 
                  onClick={() => selectAgent(null)}
                  title="清除角色"
                >
                  <span>清除</span>
                </button>
              )}
            </div>

            <div className={styles.agentMessages}>
              {messages.length === 0 ? (
                <div className={styles.agentEmptyState}>
                  <Sparkles size={64} className={styles.agentEmptyIcon} />
                  <h3>欢迎使用盘古写作 Agent</h3>
                  <p>我可以帮你写小说、分析文本、激发创意...</p>
                  <div className={styles.agentEmptyActions}>
                    {quickActions.slice(0, 5).map((action, idx) => (
                      <button
                        key={idx}
                        className={styles.agentEmptyActionBtn}
                        onClick={() => handleQuickAction(action)}
                      >
                        <action.icon size={16} />
                        <span>{action.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className={clsx(styles.agentMessage, msg.role === 'user' && styles.agentMessageUser)}>
                    <div className={styles.agentMessageAvatar}>
                      {msg.role === 'user' ? (
                        <div className={styles.agentAvatarUser}>
                          <Users size={14} />
                        </div>
                      ) : (
                        <div className={styles.agentAvatarAssistant}>
                          <Sparkles size={14} />
                        </div>
                      )}
                    </div>
                    <div className={styles.agentMessageContent}>
                      <div className={styles.agentMessageBubble}>
                        <div className={styles.agentMessageText}>
                          {msg.content}
                        </div>
                        {msg.isStreaming && (
                          <div className={styles.agentTypingIndicator}>
                            <span className={styles.agentTypingDot}></span>
                            <span className={styles.agentTypingDot}></span>
                            <span className={styles.agentTypingDot}></span>
                          </div>
                        )}
                      </div>
                      <div className={styles.agentMessageActions}>
                        <button 
                          className={styles.agentMessageActionBtn}
                          onClick={() => copyMessage(msg.id, msg.content)}
                        >
                          {copiedId === msg.id ? <CheckCircle size={12} /> : <Copy size={12} />}
                        </button>
                        {msg.role === 'assistant' && (
                          <button 
                            className={styles.agentMessageActionBtn}
                            onClick={() => insertMessage(msg.content)}
                          >
                            <ClipboardList size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.agentQuickActions}>
              {quickActions.map((action, idx) => (
                <button
                  key={idx}
                  className={styles.agentQuickActionBtn}
                  onClick={() => handleQuickAction(action)}
                  title={action.prompt}
                >
                  <action.icon size={14} />
                  <span>{action.label}</span>
                </button>
              ))}
            </div>

            <div className={styles.agentInputArea}>
              <textarea
                ref={inputRef}
                className={styles.agentInput}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={selectedAgent ? `以 ${selectedAgent.name} 身份询问...` : "输入你的写作需求..."}
                disabled={loading}
                rows={3}
              />
              <div className={styles.agentInputActions}>
                <button 
                  className={styles.agentSendBtn}
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                >
                  {loading ? (
                    <Loader2 size={16} className={"animate-spin"} />
                  ) : (
                    <Send size={16} />
                  )}
                  <span>发送</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {showTaskPanel && (
          <div className={styles.agentRightPanel}>
            <AgentTaskPanel 
              activeTasks={activeTasks}
              reactSteps={reactSteps}
              onRefresh={() => {}}
            />
          </div>
        )}
      </div>

      <div className={styles.agentToggleButtons}>
        <button 
          className={clsx(styles.agentToggleBtn, showContextPanel && styles.active)}
          onClick={() => setShowContextPanel(!showContextPanel)}
        >
          <FolderOpen size={14} />
        </button>
        <button 
          className={clsx(styles.agentToggleBtn, showTaskPanel && styles.active)}
          onClick={() => setShowTaskPanel(!showTaskPanel)}
        >
          <Terminal size={14} />
        </button>
      </div>
    </div>
  )
}

function AgentContext({ projectInfo, characters, worldview, onRefresh }) {
  const [activeTab, setActiveTab] = useState('project')

  return (
    <div className={styles.agentContext}>
      <div className={styles.agentContextHeader}>
        <span className={styles.agentContextTitle}>上下文</span>
        <button className={styles.agentContextRefresh} onClick={onRefresh}>
          <RefreshCw size={12} />
        </button>
      </div>

      <div className={styles.agentContextTabs} role="tablist" aria-label="上下文标签">
        <button 
          className={clsx(styles.agentContextTab, activeTab === 'project' && styles.active)}
          onClick={() => setActiveTab('project')}
          role="tab"
          aria-selected={activeTab === 'project'}
        >
          <FolderOpen size={12} />
          <span>项目</span>
        </button>
        <button 
          className={clsx(styles.agentContextTab, activeTab === 'characters' && styles.active)}
          onClick={() => setActiveTab('characters')}
          role="tab"
          aria-selected={activeTab === 'characters'}
        >
          <Users size={12} />
          <span>角色</span>
        </button>
        <button 
          className={clsx(styles.agentContextTab, activeTab === 'worldview' && styles.active)}
          onClick={() => setActiveTab('worldview')}
          role="tab"
          aria-selected={activeTab === 'worldview'}
        >
          <Globe size={12} />
          <span>世界观</span>
        </button>
      </div>

      <div className={styles.agentContextContent}>
        {activeTab === 'project' && (
          <div className={styles.agentContextProject}>
            {projectInfo ? (
              <>
                <div className={styles.agentProjectCard}>
                  <div className={styles.agentProjectIcon}>
                    <BookOpen size={20} />
                  </div>
                  <div className={styles.agentProjectInfo}>
                    <h4 className={styles.agentProjectName}>{projectInfo.name}</h4>
                    <p className={styles.agentProjectPath}>{projectInfo.path}</p>
                  </div>
                </div>
                <div className={styles.agentProjectDetails}>
                  <div className={styles.agentDetailRow}>
                    <span className={styles.agentDetailLabel}>章节数</span>
                    <span className={styles.agentDetailValue}>{projectInfo.chapters || 0} 章</span>
                  </div>
                  <div className={styles.agentDetailRow}>
                    <span className={styles.agentDetailLabel}>字数</span>
                    <span className={styles.agentDetailValue}>{projectInfo.word_count || 0} 字</span>
                  </div>
                  <div className={styles.agentDetailRow}>
                    <span className={styles.agentDetailLabel}>修改时间</span>
                    <span className={styles.agentDetailValue}>{projectInfo.modified || '未知'}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.agentContextEmpty}>
                <FolderOpen size={32} />
                <p>暂无项目</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'characters' && (
          <div className={styles.agentContextCharacters}>
            {characters.length > 0 ? (
              characters.slice(0, 5).map((char, idx) => (
                <div key={idx} className={styles.agentCharacterCard}>
                  <div className={styles.agentCharacterAvatar}>{char.name?.[0] || '?'}</div>
                  <div className={styles.agentCharacterInfo}>
                    <h5 className={styles.agentCharacterName}>{char.name || '未命名'}</h5>
                    <p className={styles.agentCharacterRole}>{char.role || ''}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.agentContextEmpty}>
                <Users size={32} />
                <p>暂无角色</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'worldview' && (
          <div className={styles.agentContextWorldview}>
            {worldview ? (
              <>
                <h4 className={styles.agentWorldviewTitle}>{worldview.title || '世界观'}</h4>
                <p className={styles.agentWorldviewDesc}>{worldview.description?.slice(0, 100) || '暂无描述'}</p>
                {worldview.key_elements && worldview.key_elements.length > 0 && (
                  <div className={styles.agentWorldviewTags}>
                    {worldview.key_elements.slice(0, 5).map((tag, idx) => (
                      <span key={idx} className={styles.agentWorldviewTag}>{tag}</span>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className={styles.agentContextEmpty}>
                <Globe size={32} />
                <p>暂无世界观</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function AgentTaskPanel({ activeTasks, reactSteps, onRefresh }) {
  const [activeTab, setActiveTab] = useState('tasks')

  return (
    <div className={styles.agentTaskPanel}>
      <div className={styles.agentTaskPanelHeader}>
        <span className={styles.agentTaskPanelTitle}>任务与推理</span>
        <button className={styles.agentTaskPanelRefresh} onClick={onRefresh}>
          <RefreshCw size={12} />
        </button>
      </div>

      <div className={styles.agentTaskPanelTabs} role="tablist" aria-label="任务标签">
        <button 
          className={clsx(styles.agentTaskPanelTab, activeTab === 'tasks' && styles.active)}
          onClick={() => setActiveTab('tasks')}
          role="tab"
          aria-selected={activeTab === 'tasks'}
        >
          <ClipboardList size={12} />
          <span>任务</span>
        </button>
        <button 
          className={clsx(styles.agentTaskPanelTab, activeTab === 'reasoning' && styles.active)}
          onClick={() => setActiveTab('reasoning')}
          role="tab"
          aria-selected={activeTab === 'reasoning'}
        >
          <Brain size={12} />
          <span>推理</span>
        </button>
      </div>

      <div className={styles.agentTaskPanelContent}>
        {activeTab === 'tasks' && (
          <div className={styles.agentTasksList}>
            {activeTasks.length > 0 ? (
              activeTasks.map((task, idx) => (
                <div key={idx} className={styles.agentTaskItem}>
                  <div className={clsx(styles.agentTaskStatus, (task.status))}></div>
                  <div className={styles.agentTaskInfo}>
                    <h5 className={styles.agentTaskName}>{task.description}</h5>
                    <div className={styles.agentTaskMeta}>
                      <span className={styles.agentTaskIntent}>{task.intent}</span>
                      <span className={styles.agentTaskTime}>
                        <Clock size={10} />
                        {task.created_at}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.agentTaskPanelEmpty}>
                <ClipboardList size={32} />
                <p>暂无任务</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reasoning' && (
          <div className={styles.agentReasoningSteps}>
            {reactSteps.length > 0 ? (
              reactSteps.map((step, idx) => (
                <div key={idx} className={styles.agentReasoningStep}>
                  <div className={styles.agentReasoningStepHeader}>
                    <span className={styles.agentReasoningStepNum}>{idx + 1}</span>
                    <span className={styles.agentReasoningStepType}>{step.type}</span>
                  </div>
                  <p className={styles.agentReasoningStepContent}>{step.content}</p>
                </div>
              ))
            ) : (
              <div className={styles.agentTaskPanelEmpty}>
                <Brain size={32} />
                <p>推理过程将显示在这里</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
