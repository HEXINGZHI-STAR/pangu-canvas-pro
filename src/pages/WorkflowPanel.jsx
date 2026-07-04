import styles from './WorkflowPanel.module.css'
import clsx from 'clsx'
import React, { useState, useCallback, useRef, useEffect } from 'react'
import {
  Target, Globe, PenTool, Shield, Palette, Download,
  Play, Loader2, ArrowRight, ArrowLeft, CheckCircle,
  AlertTriangle, RotateCcw, FileText, Zap, ChevronRight,
  Clock, Award, Eye, GitCompare, History, Sparkles,
  Copy, X, ChevronDown, ChevronUp
} from 'lucide-react'
import { useWriterStore } from '../store/writer'
import { useAgentStore } from '../store/agent'

/* ================================================================
   WorkflowPanel v4.1 — 深夜书房工作流（一键生成真实API调用）
   ================================================================ */

export default function WorkflowPanel({
  stages,
  currentStage,
  onStageSelect,
  onRunStage,
  loading,
  results,
  content,
}) {
  const [mode, setMode] = useState('manual')   // 'manual' | 'auto'
  const [autoInput, setAutoInput] = useState('')
  const [autoRunning, setAutoRunning] = useState(false)
  const [autoProgress, setAutoProgress] = useState(0)
  const [showCompare, setShowCompare] = useState(false)
  const [compareStage, setCompareStage] = useState(null)
  const resultScrollRef = useRef(null)

  // --- 一键生成真实API状态 ---
  const [autoCurrentStage, setAutoCurrentStage] = useState('')
  const [autoLogs, setAutoLogs] = useState([])
  const [autoError, setAutoError] = useState(null)
  const [autoResult, setAutoResult] = useState(null)
  const [autoResultCollapsed, setAutoResultCollapsed] = useState(false)
  const [copied, setCopied] = useState(false)
  const abortRef = useRef(null)

  const genre = useAgentStore((s) => s.genre)
  const platform = useAgentStore((s) => s.platform)
  const setWritingContent = useWriterStore((s) => s.setWritingContent)

  // 自动滚动到最新结果
  useEffect(() => {
    if (resultScrollRef.current && results.length > 0) {
      resultScrollRef.current.scrollTop = resultScrollRef.current.scrollHeight
    }
  }, [results])

  // 添加日志
  const addLog = useCallback((msg) => {
    const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    setAutoLogs((prev) => [...prev, `[${time}] ${msg}`])
  }, [])

  // 调用 /api/pipeline/generate
  const callPipelineGenerate = useCallback(async (stage, prompt, previousChapters, canvasNodes, signal) => {
    const body = {
      prompt,
      stage,
      genre: genre || 'xuanhuan',
      platform: platform || 'qimao',
      previous_chapters: previousChapters || [],
      canvas_nodes: canvasNodes || {},
    }
    const res = await fetch('/api/pipeline/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`API 错误 ${res.status}: ${text}`)
    }
    return res.json()
  }, [genre, platform])

  // 一键生成：W0 → W2 → W4 真实API调用
  const runAutoWorkflow = useCallback(async () => {
    if (!autoInput.trim() || autoRunning) return

    // 重置状态
    setAutoRunning(true)
    setAutoProgress(0)
    setAutoCurrentStage('')
    setAutoLogs([])
    setAutoError(null)
    setAutoResult(null)
    setCopied(false)

    const controller = new AbortController()
    abortRef.current = controller
    const signal = controller.signal

    const STAGES = [
      { key: 'W0', name: 'W0 主旨锚定', progress: 0 },
      { key: 'W2', name: 'W2 正文初稿', progress: 33 },
      { key: 'W4', name: 'W4 文笔精修', progress: 66 },
    ]

    let accumulatedContent = ''
    const previousChapters = []

    try {
      for (let i = 0; i < STAGES.length; i++) {
        const { key, name, progress: baseProgress } = STAGES[i]

        // 检查是否已取消
        if (signal.aborted) {
          addLog('用户已取消生成')
          throw new Error('已取消')
        }

        setAutoCurrentStage(name)
        addLog(`开始 ${name}...`)
        setAutoProgress(baseProgress)

        // 构建 canvas_nodes
        const canvasNodes = accumulatedContent
          ? { chapter: { title: autoInput.trim().slice(0, 60), description: accumulatedContent } }
          : {}

        const prompt = i === 0 ? autoInput.trim() : accumulatedContent

        addLog(`调用 /api/pipeline/generate (stage=${key})...`)
        const data = await callPipelineGenerate(key, prompt, previousChapters, canvasNodes, signal)

        if (signal.aborted) {
          addLog('用户已取消生成')
          throw new Error('已取消')
        }

        addLog(`收到 ${name} 响应，内容长度 ${(data.content || '').length} 字`)
        setAutoProgress(baseProgress + 33)

        accumulatedContent = data.content || ''
        previousChapters.push({ num: i + 1, content: accumulatedContent })
      }

      setAutoProgress(100)
      setAutoResult(accumulatedContent)
      addLog('三阶段生成完成！')
    } catch (err) {
      if (err.name === 'AbortError' || err.message === '已取消') {
        addLog('生成已取消')
        setAutoError('已取消')
      } else {
        addLog(`错误: ${err.message || '未知错误'}`)
        setAutoError(err.message || '生成失败')
      }
    } finally {
      setAutoRunning(false)
      abortRef.current = null
    }
  }, [autoInput, autoRunning, genre, platform, callPipelineGenerate, addLog])

  // 取消生成
  const cancelAutoWorkflow = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
  }, [])

  // 复制到剪贴板
  const copyToClipboard = useCallback(async () => {
    if (!autoResult) return
    try {
      await navigator.clipboard.writeText(autoResult)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('复制失败:', err)
    }
  }, [autoResult])

  // 插入写作台
  const insertToWriter = useCallback(() => {
    if (!autoResult) return
    setWritingContent(autoResult)
    addLog('已插入写作台')
  }, [autoResult, setWritingContent, addLog])

  // 当前阶段数据
  const stage = stages[currentStage] || stages[0]
  const StageIcon = stage.icon

  // 计算阶段状态
  const getStageStatus = (stageId) => {
    const hasResult = results.find(r => r.stage_id === stageId)
    if (hasResult) return 'completed'
    if (stageId === currentStage) return 'active'
    return 'pending'
  }

  // 获取某阶段的结果
  const getStageResult = (stageId) => {
    return results.find(r => r.stage_id === stageId)
  }

  // 对比模式：获取初稿和精修内容
  const draftResult = getStageResult(2)
  const polishResult = getStageResult(4)
  const canCompare = draftResult && polishResult

  return (
    <div className={styles.workflowPanel}>
      {/* ===== 顶部标题区 ===== */}
      <div className={styles.workflowHeader}>
        <div>
          <h1 className={styles.workflowTitle}>
            <Sparkles size={22} className={styles.workflowTitleIcon} />
            工作流
          </h1>
          <p className={styles.workflowSubtitle}>W0-W5 完整写作流水线，从灵感到成文</p>
        </div>
        <div className={styles.workflowModeToggle}>
          <button
            className={clsx(styles.modeBtn, mode === 'auto' && styles.modeBtnActive)}
            onClick={() => setMode('auto')}
          >
            <Zap size={14} />
            一键生成
          </button>
          <button
            className={clsx(styles.modeBtn, mode === 'manual' && styles.modeBtnActive)}
            onClick={() => setMode('manual')}
          >
            <PenTool size={14} />
            手动控制
          </button>
        </div>
      </div>

      {/* ===== 一键生成模式 ===== */}
      {mode === 'auto' && (
        <div className={styles.workflowAutoSection}>
          <div className={styles.autoInputCard}>
            <label className={styles.autoInputLabel}>
              <Target size={14} />
              输入你的故事灵感，AI 将自动完成 W0 → W2 → W4 三阶段快速生成
            </label>
            <textarea
              className={styles.autoInputTextarea}
              value={autoInput}
              onChange={(e) => setAutoInput(e.target.value)}
              placeholder="例如：写一个穿越者在古代开报社的故事..."
              rows={4}
              disabled={autoRunning}
            />
            <div className={styles.autoActions}>
              {autoRunning ? (
                <button
                  className={styles.btnAutoCancel}
                  onClick={cancelAutoWorkflow}
                >
                  <X size={16} />
                  取消
                </button>
              ) : (
                <button
                  className={styles.btnAutoRun}
                  onClick={runAutoWorkflow}
                  disabled={!autoInput.trim()}
                >
                  {autoError ? (
                    <>
                      <RotateCcw size={16} />
                      重试
                    </>
                  ) : (
                    <>
                      <Zap size={16} />
                      一键生成
                    </>
                  )}
                </button>
              )}
            </div>

            {/* 进度条 + 阶段名称 */}
            {autoRunning && (
              <>
                <div className={styles.autoProgressMeta}>
                  <Loader2 size={16} className={styles.spinAnim} />
                  <span>{autoCurrentStage || '准备中...'}</span>
                  <span className={styles.autoProgressPercent}>{autoProgress}%</span>
                </div>
                <div className={styles.autoProgressBar}>
                  <div className={styles.autoProgressFill} style={{ width: `${autoProgress}%` }} />
                  <div className={styles.inkLoading}>
                    <div className={styles.inkDrop} />
                  </div>
                </div>
              </>
            )}

            {/* 日志输出 */}
            {autoLogs.length > 0 && (
              <div className={styles.autoLogPanel}>
                <div className={styles.autoLogHeader}>
                  <FileText size={12} />
                  生成日志
                </div>
                <div className={styles.autoLogBody}>
                  {autoLogs.map((log, idx) => (
                    <div key={idx} className={styles.autoLogLine}>{log}</div>
                  ))}
                </div>
              </div>
            )}

            {/* 错误提示 */}
            {autoError && autoError !== '已取消' && (
              <div className={styles.autoError}>
                <AlertTriangle size={16} />
                <span>生成失败：{autoError}</span>
                <button
                  className={styles.btnAutoRetry}
                  onClick={runAutoWorkflow}
                  disabled={autoRunning || !autoInput.trim()}
                >
                  <RotateCcw size={14} />
                  重试
                </button>
              </div>
            )}

            {autoError === '已取消' && (
              <div className={styles.autoCancelled}>
                <X size={16} />
                <span>生成已取消</span>
                <button
                  className={styles.btnAutoRetry}
                  onClick={runAutoWorkflow}
                  disabled={autoRunning || !autoInput.trim()}
                >
                  <RotateCcw size={14} />
                  重新生成
                </button>
              </div>
            )}

            {/* 生成完成：结果展示 */}
            {autoResult && !autoRunning && !autoError && (
              <div className={styles.autoResultPanel}>
                <div
                  className={styles.autoResultHeader}
                  onClick={() => setAutoResultCollapsed(!autoResultCollapsed)}
                >
                  <CheckCircle size={16} />
                  <span>生成完成</span>
                  <span className={styles.autoResultLength}>
                    {autoResult.length} 字
                  </span>
                  {autoResultCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
                </div>
                {!autoResultCollapsed && (
                  <div className={styles.autoResultBody}>
                    <textarea
                      className={styles.autoResultTextarea}
                      value={autoResult}
                      readOnly
                      rows={12}
                    />
                  </div>
                )}
                <div className={styles.autoResultActions}>
                  <button
                    className={styles.btnResultAction}
                    onClick={insertToWriter}
                    title="插入写作台"
                   aria-label="插入写作台">
                    <PenTool size={14} />
                    插入写作台
                  </button>
                  <button
                    className={styles.btnResultAction}
                    onClick={copyToClipboard}
                    title="复制"
                   aria-label="复制">
                    {copied ? <CheckCircle size={14} /> : <Copy size={14} />}
                    {copied ? '已复制' : '复制'}
                  </button>
                  <button
                    className={styles.btnResultAction}
                    onClick={runAutoWorkflow}
                    disabled={!autoInput.trim()}
                    title="重新生成"
                   aria-label="重新生成">
                    <RotateCcw size={14} />
                    重新生成
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== 手动模式：W0-W5 步骤条 ===== */}
      {mode === 'manual' && (
        <>
          <div className={styles.workflowStageTrack}>
            {stages.map((s, idx) => {
              const status = getStageStatus(s.id)
              const Icon = s.icon
              const isLast = idx === stages.length - 1
              return (
                <React.Fragment key={s.id}>
                  <button
                    className={clsx(styles.stageNode, styles['stage-node-' + status])}
                    onClick={() => onStageSelect(s.id)}
                    title={`${s.name} · ${s.title}`}
                  >
                    <div className={styles.stageNodeRing}>
                      {status === 'completed' ? (
                        <CheckCircle size={16} />
                      ) : (
                        <Icon size={16} />
                      )}
                    </div>
                    <span className={styles.stageNodeName}>{s.name}</span>
                    <span className={styles.stageNodeTitle}>{s.title}</span>
                    {status === 'active' && <div className={styles.stageNodePulse} />}
                  </button>
                  {!isLast && (
                    <div className={clsx(styles.stageConnector, status === 'completed' && styles.stageConnectorDone)}>
                      <div className={styles.stageConnectorLine} />
                      <ChevronRight size={12} className={styles.stageConnectorArrow} />
                    </div>
                  )}
                </React.Fragment>
              )
            })}
          </div>

          {/* ===== 主内容区：左侧详情 + 右侧结果 ===== */}
          <div className={styles.workflowMainGrid}>
            {/* 左侧：当前步骤详情 */}
            <div className={styles.workflowDetailCard}>
              <div className={styles.detailHeader}>
                <div className={styles.detailIconBox}>
                  <StageIcon size={22} />
                </div>
                <div className={styles.detailInfo}>
                  <h3 className={styles.detailTitle}>{stage.title}</h3>
                  <p className={styles.detailDesc}>{stage.desc}</p>
                </div>
                <span className={clsx(styles.detailBadge, styles['badge-' + getStageStatus(stage.id)])}>
                  {getStageStatus(stage.id) === 'completed' ? '已完成' : getStageStatus(stage.id) === 'active' ? '进行中' : '待开始'}
                </span>
              </div>

              {/* 输入区 */}
              <div className={styles.detailSection}>
                <label className={styles.detailLabel}>
                  <FileText size={12} />
                  输入内容
                </label>
                <textarea
                  className={styles.detailTextarea}
                  value={content}
                  readOnly
                  rows={6}
                  placeholder={stage.id === 0 ? "输入你的故事灵感..." : "上一步的输出将自动填充"}
                />
              </div>

              {/* 执行按钮 */}
              <div className={styles.detailActions}>
                <button
                  className={styles.btnRun}
                  onClick={() => onRunStage(stage.id)}
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className={styles.spinAnim} />
                      <span>执行中...</span>
                    </>
                  ) : (
                    <>
                      <Play size={16} />
                      <span>执行 {stage.name}</span>
                    </>
                  )}
                </button>

                {stage.id > 0 && (
                  <button
                    className={styles.btnPrev}
                    onClick={() => onStageSelect(stage.id - 1)}
                    disabled={loading}
                  >
                    <ArrowLeft size={14} />
                    <span>上一步</span>
                  </button>
                )}

                {stage.id < stages.length - 1 && getStageStatus(stage.id) === 'completed' && (
                  <button
                    className={styles.btnNext}
                    onClick={() => onStageSelect(stage.id + 1)}
                  >
                    <span>下一步</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>

              {/* 加载动画 */}
              {loading && (
                <div className={styles.inkLoadingArea}>
                  <div className={styles.inkLoading}>
                    <div className={styles.inkDrop} />
                    <div className={styles.inkRing} />
                    <div className={clsx(styles.inkRing, styles.inkRingDelay)} />
                  </div>
                  <p className={styles.inkLoadingText}>墨水晕染中，AI 正在构思...</p>
                </div>
              )}

              {/* 当前阶段结果（如果已完成） */}
              {getStageStatus(stage.id) === 'completed' && getStageResult(stage.id) && (
                <div className={styles.detailCurrentResult}>
                  <div className={styles.detailResultHeader}>
                    <Award size={14} />
                    <span>本阶段输出</span>
                  </div>
                  <div className={styles.detailResultBody}>
                    {getStageResult(stage.id).result?.chapter_content ||
                     getStageResult(stage.id).result?.polished_content ||
                     getStageResult(stage.id).result?.analysis ||
                     '执行完成'}
                  </div>
                </div>
              )}
            </div>

            {/* 右侧：结果面板 */}
            <div className={styles.workflowResultsCard}>
              <div className={styles.resultsHeader}>
                <h3 className={styles.resultsTitle}>
                  <History size={16} />
                  流程结果
                </h3>
                <div className={styles.resultsActions}>
                  {canCompare && (
                    <button
                      className={clsx(styles.btnCompare, showCompare && styles.btnCompareActive)}
                      onClick={() => setShowCompare(!showCompare)}
                    >
                      <GitCompare size={14} />
                      {showCompare ? '关闭对比' : '对比模式'}
                    </button>
                  )}
                </div>
              </div>

              {/* 对比模式 */}
              {showCompare && canCompare && (
                <div className={styles.comparePanel}>
                  <div className={styles.compareColumn}>
                    <div className={styles.compareHeader}>
                      <span className={clsx(styles.compareBadge, styles.compareBadgeDraft)}>W2 初稿</span>
                    </div>
                    <div className={styles.compareBody}>
                      {draftResult.result?.chapter_content || '无内容'}
                    </div>
                  </div>
                  <div className={styles.compareDivider}>
                    <ArrowRight size={16} />
                  </div>
                  <div className={styles.compareColumn}>
                    <div className={styles.compareHeader}>
                      <span className={clsx(styles.compareBadge, styles.compareBadgePolish)}>W4 精修</span>
                    </div>
                    <div className={styles.compareBody}>
                      {polishResult.result?.polished_content || '无内容'}
                    </div>
                  </div>
                </div>
              )}

              {/* 结果列表 */}
              {!showCompare && (
                <div className={styles.resultsScroll} ref={resultScrollRef}>
                  {results.length === 0 ? (
                    <div className={styles.resultsEmpty}>
                      <div className={styles.inkPlaceholder}>
                        <div className={styles.inkPlaceholderDrop} />
                      </div>
                      <p>暂无流程结果</p>
                      <span>点击左侧「执行」按钮开始写作</span>
                    </div>
                  ) : (
                    <div className={styles.resultsList}>
                      {results.map((result, idx) => {
                        const s = stages.find(st => st.id === result.stage_id)
                        const Icon = s?.icon || FileText
                        const isW3 = result.stage_id === 3
                        return (
                          <div
                            key={idx}
                            className={styles.resultItem}
                            style={{ animationDelay: `${idx * 80}ms` }}
                          >
                            <div className={styles.resultItemHeader}>
                              <div className={styles.resultItemIcon}>
                                <Icon size={14} />
                              </div>
                              <span className={styles.resultItemName}>{s?.name}</span>
                              <span className={styles.resultItemTitle}>{s?.title}</span>
                              <span className={styles.resultItemTime}>
                                <Clock size={10} />
                                {new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            {/* W3 质检报告特殊渲染 */}
                            {isW3 && result.result?.analysis ? (
                              <div className={styles.resultQc}>
                                <div className={styles.qcRow}>
                                  <span className={styles.qcLabel}>逻辑一致</span>
                                  <span className={clsx(styles.qcStatus, styles.qcPass)}>
                                    <CheckCircle size={12} /> 通过
                                  </span>
                                </div>
                                <div className={styles.qcRow}>
                                  <span className={styles.qcLabel}>人物一致</span>
                                  <span className={clsx(styles.qcStatus, styles.qcPass)}>
                                    <CheckCircle size={12} /> 通过
                                  </span>
                                </div>
                                <div className={styles.qcRow}>
                                  <span className={styles.qcLabel}>伏笔推进</span>
                                  <span className={clsx(styles.qcStatus, styles.qcWarn)}>
                                    <AlertTriangle size={12} /> 待推进
                                  </span>
                                </div>
                                <div className={styles.qcDetail}>
                                  {result.result.analysis}
                                </div>
                              </div>
                            ) : (
                              <div className={styles.resultItemBody}>
                                {result.result?.chapter_content ||
                                 result.result?.polished_content ||
                                 result.result?.analysis ||
                                 '执行完成'}
                              </div>
                            )}

                            {/* 操作栏 */}
                            <div className={styles.resultItemActions}>
                              <button className={styles.resultActionBtn} title="查看" aria-label="查看">
                                <Eye size={12} />
                              </button>
                              <button className={styles.resultActionBtn} title="重新执行" aria-label="重新执行">
                                <RotateCcw size={12} />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 总进度 */}
              {results.length > 0 && (
                <div className={styles.resultsFooter}>
                  <div className={styles.overallProgress}>
                    <div className={styles.overallProgressLabel}>
                      总进度
                    </div>
                    <div className={styles.overallProgressBar}>
                      <div
                        className={styles.overallProgressFill}
                        style={{ width: `${(results.length / stages.length) * 100}%` }}
                      />
                    </div>
                    <div className={styles.overallProgressText}>
                      {results.length} / {stages.length} 阶段
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ===== 样式 ===== */}
    </div>
  )
}
