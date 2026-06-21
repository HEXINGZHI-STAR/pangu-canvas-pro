import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Panel,
  useReactFlow,
  ConnectionMode,
  MarkerType
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Play,
  Save,
  FolderPlus,
  FileEdit,
  Plus,
  Trash2,
  Cpu,
  X,
  ChevronDown,
  ChevronRight,
  Sparkles,
  LogOut,
  BookOpen
} from 'lucide-react'
import { NODE_TYPES, NODE_CATEGORIES } from './constants/nodeTypes'
import CustomNode from './components/CustomNode'
import CustomEdge from './components/CustomEdge'
import { useWorkflowEngine } from './hooks/useWorkflowEngine'
import demoProject from './data/demoProject.json'

const nodeTypes = { custom: CustomNode }
const edgeTypes = { custom: CustomEdge }

const STORAGE_KEY_PROJECTS = 'pangu_canvas_projects'
const STORAGE_KEY_CURRENT = 'pangu_canvas_current_project'

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

function formatNow() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function loadProjects() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_PROJECTS)) || {}
  } catch {
    return {}
  }
}

function saveProjectsToStorage(projects) {
  localStorage.setItem(STORAGE_KEY_PROJECTS, JSON.stringify(projects))
}

function loadCurrentId() {
  return localStorage.getItem(STORAGE_KEY_CURRENT) || null
}

function saveCurrentId(id) {
  if (id) localStorage.setItem(STORAGE_KEY_CURRENT, id)
  else localStorage.removeItem(STORAGE_KEY_CURRENT)
}

export default function App() {
  const reactFlowWrapper = useRef(null)
  const { screenToFlowPosition } = useReactFlow()
  const { runWorkflow } = useWorkflowEngine()

  const [projects, setProjects] = useState(loadProjects)
  const [currentProjectId, setCurrentProjectId] = useState(loadCurrentId)
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])

  const [selectedNode, setSelectedNode] = useState(null)
  const [showRightPanel, setShowRightPanel] = useState(false)
  const [showModelPanel, setShowModelPanel] = useState(false)
  const [logs, setLogs] = useState([])
  const [outputs, setOutputs] = useState({})
  const [running, setRunning] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState(['创作元素'])
  const [particles, setParticles] = useState([])

  const [modelConfig, setModelConfig] = useState({
    apiKey: '',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'deepseek-ai/DeepSeek-V2.5',
    temperature: 0.7
  })

  const [projectNameInput, setProjectNameInput] = useState('')
  const [renaming, setRenaming] = useState(false)

  const currentProject = useMemo(
    () => projects[currentProjectId],
    [projects, currentProjectId]
  )

  useEffect(() => {
    if (currentProject) {
      setNodes(currentProject.nodes || [])
      setEdges(currentProject.edges || [])
      setProjectNameInput(currentProject.name)
    }
  }, [currentProject, setNodes, setEdges])

  const addLog = useCallback((log) => {
    setLogs((prev) => [...prev.slice(-99), { id: uid('log'), time: formatNow(), ...log }])
  }, [])

  const spawnParticles = useCallback((x, y, color) => {
    const id = uid('particle')
    setParticles((prev) => [...prev, { id, x, y, color }])
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== id))
    }, 800)
  }, [])

  const createProject = useCallback((name) => {
    const id = uid('proj')
    const project = {
      id,
      name: name || `未命名项目 ${formatNow()}`,
      nodes: [],
      edges: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    setProjects((prev) => {
      const next = { ...prev, [id]: project }
      saveProjectsToStorage(next)
      return next
    })
    setCurrentProjectId(id)
    saveCurrentId(id)
    setNodes([])
    setEdges([])
    setSelectedNode(null)
    setShowRightPanel(false)
    addLog({ type: 'info', message: `创建项目：${project.name}` })
  }, [addLog, setNodes, setEdges])

  const loadDemoProject = useCallback(() => {
    const project = {
      ...demoProject,
      id: demoProject.id || uid('proj'),
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    setProjects((prev) => {
      const next = { ...prev, [project.id]: project }
      saveProjectsToStorage(next)
      return next
    })
    setCurrentProjectId(project.id)
    saveCurrentId(project.id)
    setNodes(project.nodes)
    setEdges(project.edges)
    setSelectedNode(null)
    setShowRightPanel(false)
    addLog({ type: 'success', message: `已加载示例项目：${project.name}` })
  }, [addLog, setNodes, setEdges])

  const saveCurrentProject = useCallback(() => {
    if (!currentProjectId) return
    setProjects((prev) => {
      const next = {
        ...prev,
        [currentProjectId]: {
          ...prev[currentProjectId],
          nodes,
          edges,
          updatedAt: Date.now()
        }
      }
      saveProjectsToStorage(next)
      return next
    })
    addLog({ type: 'success', message: '项目已保存' })
  }, [currentProjectId, nodes, edges, addLog])

  const renameProject = useCallback(() => {
    if (!currentProjectId || !projectNameInput.trim()) return
    setProjects((prev) => {
      const next = {
        ...prev,
        [currentProjectId]: {
          ...prev[currentProjectId],
          name: projectNameInput.trim(),
          updatedAt: Date.now()
        }
      }
      saveProjectsToStorage(next)
      return next
    })
    setRenaming(false)
    addLog({ type: 'success', message: '项目名称已更新' })
  }, [currentProjectId, projectNameInput, addLog])

  const addNode = useCallback(
    (type, position) => {
      const config = NODE_TYPES[type]
      const id = uid('node')
      const newNode = {
        id,
        type: 'custom',
        position,
        data: {
          type,
          ...config.defaultData
        }
      }
      setNodes((nds) => [...nds, newNode])
      spawnParticles(position.x, position.y, config.color)
      setSelectedNode(newNode)
      setShowRightPanel(true)
      addLog({ type: 'info', message: `添加 ${config.label} 节点` })
    },
    [addLog, setNodes, spawnParticles]
  )

  const onDragOver = useCallback((event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/reactflow')
      if (!type || !NODE_TYPES[type]) return
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY
      })
      addNode(type, position)
    },
    [addNode, screenToFlowPosition]
  )

  const onConnect = useCallback(
    (params) => {
      const sourceNode = nodes.find((n) => n.id === params.source)
      const targetNode = nodes.find((n) => n.id === params.target)
      if (!sourceNode || !targetNode) return

      const newEdge = {
        ...params,
        id: uid('edge'),
        type: 'custom',
        markerEnd: { type: MarkerType.ArrowClosed, color: '#d4af37' },
        data: { type: 'data' }
      }
      setEdges((eds) => addEdge(newEdge, eds))
      addLog({
        type: 'success',
        message: `连接：${sourceNode.data.title} → ${targetNode.data.title}`
      })
    },
    [nodes, setEdges, addLog]
  )

  const onNodeClick = useCallback((event, node) => {
    const target = event.target
    if (
      target &&
      (target.classList.contains('react-flow__handle') ||
        target.closest('.react-flow__handle'))
    ) {
      return
    }
    setSelectedNode(node)
    setShowRightPanel(true)
  }, [])

  const onPaneClick = useCallback(() => {
    setSelectedNode(null)
    setShowRightPanel(false)
  }, [])

  const onDragStart = (event, type) => {
    event.dataTransfer.setData('application/reactflow', type)
    event.dataTransfer.effectAllowed = 'move'
  }

  const toggleCategory = (label) => {
    setExpandedCategories((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    )
  }

  const updateSelectedNodeData = useCallback(
    (key, value) => {
      if (!selectedNode) return
      setNodes((nds) =>
        nds.map((n) =>
          n.id === selectedNode.id
            ? { ...n, data: { ...n.data, [key]: value } }
            : n
        )
      )
      setSelectedNode((prev) => (prev ? { ...prev, data: { ...prev.data, [key]: value } } : null))
    },
    [selectedNode, setNodes]
  )

  const deleteSelectedNode = useCallback(() => {
    if (!selectedNode) return
    setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id))
    setEdges((eds) =>
      eds.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id)
    )
    setSelectedNode(null)
    setShowRightPanel(false)
    addLog({ type: 'info', message: '删除节点' })
  }, [selectedNode, setNodes, setEdges, addLog])

  const deleteEdge = useCallback(
    (id) => {
      setEdges((eds) => eds.filter((e) => e.id !== id))
      addLog({ type: 'info', message: '断开连接' })
    },
    [setEdges, addLog]
  )

  const runCurrentWorkflow = useCallback(async () => {
    if (running || nodes.length === 0) return
    setRunning(true)
    setOutputs({})
    addLog({ type: 'info', message: '开始执行工作流...' })

    const result = await runWorkflow(nodes, edges, modelConfig, {
      onNodeStart: (id) => {
        setNodes((nds) =>
          nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, running: true } } : n))
        )
      },
      onNodeComplete: (id, res) => {
        setNodes((nds) =>
          nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, running: false } } : n))
        )
        setOutputs((prev) => ({ ...prev, [id]: res.output }))
      },
      onNodeError: (id, err) => {
        setNodes((nds) =>
          nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, running: false } } : n))
        )
        addLog({ type: 'error', message: err.message })
      },
      onLog: addLog
    })

    if (result.success) {
      addLog({ type: 'success', message: '工作流执行完成' })
    }
    setRunning(false)
  }, [running, nodes, edges, modelConfig, runWorkflow, addLog, setNodes])

  const selectedOutput = selectedNode ? outputs[selectedNode.id] : null

  useEffect(() => {
    if (!currentProjectId) {
      createProject('我的第一个项目')
    }
  }, [currentProjectId, createProject])

  return (
    <div className="pixel-app" ref={reactFlowWrapper}>
      <header className="pixel-header">
        <div className="pixel-header-left">
          <div className="pixel-logo">
            <Sparkles size={18} />
            <span>盘古画布 Pro</span>
          </div>
          {renaming ? (
            <div className="pixel-rename-row">
              <input
                className="pixel-input"
                value={projectNameInput}
                onChange={(e) => setProjectNameInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && renameProject()}
                onFocus={(e) => e.target.select()}
                autoFocus
              />
              <button className="pixel-btn pixel-btn-sm" onClick={renameProject}>
                确认
              </button>
              <button
                className="pixel-btn pixel-btn-sm pixel-btn-ghost"
                onClick={() => {
                  setRenaming(false)
                  setProjectNameInput(currentProject?.name || '')
                }}
              >
                取消
              </button>
            </div>
          ) : (
            <div className="pixel-project-name" onClick={() => setRenaming(true)}>
              {currentProject?.name || '未命名项目'}
              <FileEdit size={14} className="pixel-edit-icon" />
            </div>
          )}
        </div>

        <div className="pixel-header-actions">
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => createProject()}
            title="新建画布"
          >
            <FolderPlus size={14} /> 新建
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={loadDemoProject}
            title="加载《大奉打更人》示例"
          >
            <BookOpen size={14} /> 示例
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={saveCurrentProject}
            disabled={!currentProjectId}
            title="保存项目"
          >
            <Save size={14} /> 保存
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setShowModelPanel(true)}
            title="模型配置"
          >
            <Cpu size={14} /> 配置
          </button>
          <button
            className="pixel-btn pixel-btn-primary pixel-btn-sm"
            onClick={runCurrentWorkflow}
            disabled={running || nodes.length === 0}
          >
            <Play size={14} /> {running ? '执行中' : '运行'}
          </button>
        </div>
      </header>

      <div className="pixel-main">
        <aside className="pixel-sidebar">
          <div className="pixel-sidebar-title">节点工具箱</div>
          {NODE_CATEGORIES.map((cat) => (
            <div key={cat.label} className="pixel-category">
              <button className="pixel-category-header" onClick={() => toggleCategory(cat.label)}>
                {expandedCategories.includes(cat.label) ? (
                  <ChevronDown size={14} />
                ) : (
                  <ChevronRight size={14} />
                )}
                <span>{cat.label}</span>
              </button>
              {expandedCategories.includes(cat.label) && (
                <div className="pixel-category-items">
                  {cat.types.map((type) => {
                    const cfg = NODE_TYPES[type]
                    return (
                      <div
                        key={type}
                        className="pixel-tool-item"
                        draggable
                        onDragStart={(e) => onDragStart(e, type)}
                        onClick={(e) => {
                          const rect = reactFlowWrapper.current?.getBoundingClientRect()
                          const center = screenToFlowPosition({
                            x: (rect?.left || 0) + (rect?.width || 800) / 2 + Math.random() * 40 - 20,
                            y: (rect?.top || 0) + (rect?.height || 600) / 2 + Math.random() * 40 - 20
                          })
                          addNode(type, center)
                        }}
                      >
                        <span
                          className="pixel-tool-dot"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span>{cfg.label}</span>
                        <Plus size={12} className="pixel-tool-plus" />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          ))}

          <div className="pixel-sidebar-section">
            <div className="pixel-sidebar-title">我的项目</div>
            <div className="pixel-project-list">
              {Object.values(projects).map((p) => (
                <button
                  key={p.id}
                  className={[
                    'pixel-project-item',
                    p.id === currentProjectId ? 'pixel-project-item-active' : ''
                  ].join(' ')}
                  onClick={() => {
                    saveCurrentProject()
                    setCurrentProjectId(p.id)
                    saveCurrentId(p.id)
                  }}
                >
                  <span className="pixel-project-name-text">{p.name}</span>
                  {Object.keys(projects).length > 1 && (
                    <Trash2
                      size={12}
                      className="pixel-project-delete"
                      onClick={(e) => {
                        e.stopPropagation()
                        setProjects((prev) => {
                          const next = { ...prev }
                          delete next[p.id]
                          saveProjectsToStorage(next)
                          return next
                        })
                        if (currentProjectId === p.id) {
                          const remaining = Object.values(projects).filter((x) => x.id !== p.id)
                          const nextId = remaining[0]?.id || null
                          setCurrentProjectId(nextId)
                          saveCurrentId(nextId)
                          if (!nextId) createProject()
                        }
                      }}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="pixel-canvas-wrap">
          <ReactFlow
            nodes={nodes}
            edges={edges.map((e) => ({
              ...e,
              data: { ...e.data, onDelete: deleteEdge }
            }))}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onDrop={onDrop}
            onDragOver={onDragOver}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            connectionMode={ConnectionMode.Loose}
            fitView
            attributionPosition="bottom-left"
            deleteKeyCode={['Backspace', 'Delete']}
          >
            <Background color="#3a2f4d" gap={20} size={2} className="pixel-bg" />
            <Controls className="pixel-controls" />
            <MiniMap
              className="pixel-minimap"
              nodeStrokeWidth={3}
              nodeColor={(n) => NODE_TYPES[n.data.type]?.color || '#95a5a6'}
            />
            <Panel position="top-left" className="pixel-hint-panel">
              拖拽左侧节点到画布 · 点击节点编辑 · 拖拽连接点连线 · 点击连线标签断开
            </Panel>
          </ReactFlow>

          {particles.map((p) => (
            <div
              key={p.id}
              className="pixel-particle-burst"
              style={{ left: p.x, top: p.y, '--particle-color': p.color }}
            />
          ))}
        </div>

        {showRightPanel && selectedNode && (
          <aside className="pixel-right-panel">
            <div className="pixel-panel-header">
              <span>节点属性</span>
              <button className="pixel-panel-close" onClick={() => setShowRightPanel(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="pixel-panel-body">
              {(() => {
                const config = NODE_TYPES[selectedNode.data.type]
                return (
                  <>
                    {config.fields.map((field) => (
                  <div key={field.key} className="pixel-field">
                    <label className="pixel-field-label">{field.label}</label>
                    {field.type === 'text' && (
                      <input
                        className="pixel-input"
                        value={selectedNode.data[field.key] || ''}
                        placeholder={field.placeholder}
                        onChange={(e) => updateSelectedNodeData(field.key, e.target.value)}
                      />
                    )}
                    {field.type === 'textarea' && (
                      <textarea
                        className="pixel-textarea"
                        rows={5}
                        value={selectedNode.data[field.key] || ''}
                        placeholder={field.placeholder}
                        onChange={(e) => updateSelectedNodeData(field.key, e.target.value)}
                      />
                    )}
                    {field.type === 'select' && (
                      <select
                        className="pixel-select"
                        value={selectedNode.data[field.key] || ''}
                        onChange={(e) => updateSelectedNodeData(field.key, e.target.value)}
                      >
                        {field.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                    {field.type === 'tags' && (
                      <div className="pixel-tags-input">
                        <input
                          className="pixel-input"
                          placeholder={field.placeholder}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && e.target.value.trim()) {
                              e.preventDefault()
                              const current = selectedNode.data[field.key] || []
                              if (!current.includes(e.target.value.trim())) {
                                updateSelectedNodeData(field.key, [...current, e.target.value.trim()])
                              }
                              e.target.value = ''
                            }
                          }}
                        />
                        <div className="pixel-tags-list">
                          {(selectedNode.data[field.key] || []).map((tag, i) => (
                            <span key={i} className="pixel-tag">
                              {tag}
                              <X
                                size={10}
                                onClick={() => {
                                  const current = selectedNode.data[field.key] || []
                                  updateSelectedNodeData(
                                    field.key,
                                    current.filter((_, idx) => idx !== i)
                                  )
                                }}
                              />
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                  </>
                )
              })()}

              <div className="pixel-field">
                <label className="pixel-field-label">节点类型</label>
                <div className="pixel-type-badge">
                  {NODE_TYPES[selectedNode.data.type]?.label || selectedNode.data.type}
                </div>
              </div>

              {selectedOutput && (
                <div className="pixel-field">
                  <label className="pixel-field-label">执行结果</label>
                  <div className="pixel-output-box">{selectedOutput}</div>
                </div>
              )}

              <div className="pixel-panel-actions">
                <button className="pixel-btn pixel-btn-danger" onClick={deleteSelectedNode}>
                  <Trash2 size={14} /> 删除节点
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      <div className="pixel-log-bar">
        <div className="pixel-log-header">
          <LogOut size={14} />
          <span>运行日志</span>
        </div>
        <div className="pixel-log-list">
          {logs.length === 0 ? (
            <div className="pixel-log-empty">暂无日志</div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className={`pixel-log-item pixel-log-${log.type}`}>
                <span className="pixel-log-time">{log.time}</span>
                <span className="pixel-log-message">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {showModelPanel && (
        <div className="pixel-modal-overlay" onClick={() => setShowModelPanel(false)}>
          <div className="pixel-modal" onClick={(e) => e.stopPropagation()}>
            <div className="pixel-modal-header">
              <span>模型配置</span>
              <button className="pixel-panel-close" onClick={() => setShowModelPanel(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="pixel-modal-body">
              <div className="pixel-field">
                <label className="pixel-field-label">API Key</label>
                <input
                  className="pixel-input"
                  type="password"
                  value={modelConfig.apiKey}
                  placeholder="sk-..."
                  onChange={(e) => setModelConfig((c) => ({ ...c, apiKey: e.target.value }))}
                />
              </div>
              <div className="pixel-field">
                <label className="pixel-field-label">Base URL</label>
                <input
                  className="pixel-input"
                  value={modelConfig.baseUrl}
                  onChange={(e) => setModelConfig((c) => ({ ...c, baseUrl: e.target.value }))}
                />
              </div>
              <div className="pixel-field">
                <label className="pixel-field-label">模型</label>
                <input
                  className="pixel-input"
                  value={modelConfig.model}
                  onChange={(e) => setModelConfig((c) => ({ ...c, model: e.target.value }))}
                />
              </div>
              <div className="pixel-field">
                <label className="pixel-field-label">
                  Temperature: {modelConfig.temperature}
                </label>
                <input
                  className="pixel-range"
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={modelConfig.temperature}
                  onChange={(e) =>
                    setModelConfig((c) => ({ ...c, temperature: parseFloat(e.target.value) }))
                  }
                />
              </div>
            </div>
            <div className="pixel-modal-actions">
              <button className="pixel-btn" onClick={() => setShowModelPanel(false)}>
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
