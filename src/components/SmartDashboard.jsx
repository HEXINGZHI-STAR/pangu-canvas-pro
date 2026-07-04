/**
 * 智能仪表盘 — 一键流水线 + 写作指标
 *
 * 借鉴 Sudowrite / NovelCrafter 的自动化理念：
 * - 一键触发四阶段流水线
 * - 实时进度动画
 * - 章节健康度汇总
 * - 写作速度统计
 */
import React, { useState, useCallback, useEffect } from 'react'
import {
  Play, RefreshCw, CheckCircle, XCircle, AlertTriangle,
  Clock, Zap, FileText, TrendingUp, Loader, ArrowRight,
  Sparkles, Shield, Eye, Gauge,
} from 'lucide-react'
import { API_ENDPOINTS } from '../constants/api'

const STAGE_ICONS = {
  quality: Shield,
  proofread: FileText,
  gate: Gauge,
  audit: Eye,
}

const STAGE_NAMES = {
  quality: '质量评审',
  proofread: '中文校对',
  gate: '质量门禁',
  audit: '审计检查',
}

const STAGE_COLORS = {
  quality: '#d4af37',
  proofread: '#4fc3f7',
  gate: '#ff9800',
  audit: '#e91e63',
}

export default function SmartDashboard({
  chapterContent = '',
  chapterNum = 1,
  totalChapters = 100,
  genre = '玄幻',
  platform = 'qimao',
  toast,
  wordCount = 0,
  onClose,
}) {
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState(null)
  const [activeStage, setActiveStage] = useState(null)
  const [writingSpeed, setWritingSpeed] = useState(0)
  const [startTime, setStartTime] = useState(null)

  // 写作速度计时
  useEffect(() => {
    if (wordCount > 0 && !startTime) {
      setStartTime(Date.now())
    }
    if (startTime && wordCount > 0) {
      const elapsed = (Date.now() - startTime) / 1000 / 60
      if (elapsed > 0.1) {
        setWritingSpeed(Math.round(wordCount / elapsed))
      }
    }
  }, [wordCount, startTime])

  const runPipeline = useCallback(async () => {
    if (!chapterContent.trim()) {
      toast?.('请先打开一个章节', 'warning')
      return
    }

    setRunning(true)
    setResults(null)

    const stages = ['quality', 'proofread', 'gate', 'audit']
    for (const stage of stages) {
      setActiveStage(stage)
    }

    try {
      const res = await fetch(API_ENDPOINTS.PIPELINE_RUN || 'http://localhost:8002/api/engine/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: chapterContent,
          chapter_num: chapterNum,
          total_chapters: totalChapters,
          genre,
          platform,
        }),
      })

      if (!res.ok) throw new Error((await res.json()).detail || '流水线失败')

      const data = await res.json()
      setResults(data)
      toast?.(`流水线完成: ${data.verdict}`, data.verdict === '可发布' ? 'success' : 'warning')
    } catch (e) {
      toast?.(e.message, 'error')
    } finally {
      setRunning(false)
      setActiveStage(null)
    }
  }, [chapterContent, chapterNum, totalChapters, genre, platform, toast])

  const getVerdictStyle = (verdict) => {
    if (verdict?.includes('可发布')) return { bg: 'rgba(76,175,80,0.1)', color: '#4caf50', icon: CheckCircle }
    if (verdict?.includes('门禁')) return { bg: 'rgba(244,67,54,0.1)', color: '#f44336', icon: XCircle }
    if (verdict?.includes('质量')) return { bg: 'rgba(255,152,0,0.1)', color: '#ff9800', icon: AlertTriangle }
    return { bg: 'rgba(255,152,0,0.1)', color: '#ff9800', icon: AlertTriangle }
  }

  const verdictStyle = results ? getVerdictStyle(results.verdict) : null

  return (
    <div style={styles.panel}>
      {/* 头部 */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <Sparkles size={18} color="#d4af37" />
          <h3 style={styles.title}>智能写作仪表盘</h3>
        </div>
        <button onClick={onClose} style={styles.closeBtn}>×</button>
      </div>

      {/* 写作指标 */}
      <div style={styles.metrics}>
        <div style={styles.metric}>
          <FileText size={14} color="#888" />
          <span style={styles.metricLabel}>字数</span>
          <span style={styles.metricValue}>{wordCount.toLocaleString()}</span>
        </div>
        <div style={styles.metric}>
          <TrendingUp size={14} color="#888" />
          <span style={styles.metricLabel}>速度</span>
          <span style={styles.metricValue}>{writingSpeed}字/分</span>
        </div>
        <div style={styles.metric}>
          <Clock size={14} color="#888" />
          <span style={styles.metricLabel}>章节</span>
          <span style={styles.metricValue}>{chapterNum}/{totalChapters}</span>
        </div>
      </div>

      {/* 一键流水线按钮 */}
      <button
        style={{
          ...styles.pipelineBtn,
          opacity: running ? 0.7 : 1,
          cursor: running ? 'wait' : 'pointer',
        }}
        onClick={runPipeline}
        disabled={running}
      >
        {running ? (
          <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
        ) : (
          <Play size={18} />
        )}
        <span>{running ? '流水线运行中...' : '一键智能流水线'}</span>
      </button>

      {/* 阶段进度 */}
      {running && (
        <div style={styles.progress}>
          {['quality', 'proofread', 'gate', 'audit'].map((stage) => {
            const Icon = STAGE_ICONS[stage]
            const active = activeStage === stage
            return (
              <div key={stage} style={{
                ...styles.progressItem,
                color: active ? STAGE_COLORS[stage] : '#555',
                background: active ? `${STAGE_COLORS[stage]}15` : 'transparent',
              }}>
                <div style={styles.progressIcon}>
                  {active ? <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Icon size={14} />}
                </div>
                <span>{STAGE_NAMES[stage]}</span>
                {active && <ArrowRight size={12} />}
              </div>
            )
          })}
        </div>
      )}

      {/* 结果展示 */}
      {results && (
        <div style={styles.results}>
          {/* 结论 */}
          <div style={{
            ...styles.verdict,
            background: verdictStyle.bg,
            borderColor: verdictStyle.color,
          }}>
            <verdictStyle.icon size={20} color={verdictStyle.color} />
            <span style={{ color: verdictStyle.color, fontWeight: 600, fontSize: 15 }}>
              {results.verdict}
            </span>
            <span style={{ color: '#888', fontSize: 12 }}>
              总分 {results.total_score} · {results.elapsed_seconds}s
            </span>
          </div>

          {/* 各阶段详情 */}
          <div style={styles.stages}>
            {results.stages_run.map((stage) => {
              const data = results.results[stage]
              if (!data || data.error) return null
              const Icon = STAGE_ICONS[stage]

              return (
                <div key={stage} style={styles.stageCard}>
                  <div style={styles.stageHeader}>
                    <Icon size={14} color={STAGE_COLORS[stage]} />
                    <span style={styles.stageName}>{STAGE_NAMES[stage]}</span>
                    {data.passed !== undefined && (
                      data.passed
                        ? <CheckCircle size={14} color="#4caf50" />
                        : <XCircle size={14} color="#f44336" />
                    )}
                    {data.overall !== undefined && (
                      <span style={{
                        ...styles.stageBadge,
                        background: data.overall >= 3 ? 'rgba(76,175,80,0.15)' : 'rgba(255,152,0,0.15)',
                        color: data.overall >= 3 ? '#4caf50' : '#ff9800',
                      }}>
                        {data.overall?.toFixed?.(1) || data.overall}分
                      </span>
                    )}
                    {data.total_fixes !== undefined && (
                      <span style={{
                        ...styles.stageBadge,
                        background: data.total_fixes === 0 ? 'rgba(76,175,80,0.15)' : 'rgba(244,67,54,0.15)',
                        color: data.total_fixes === 0 ? '#4caf50' : '#f44336',
                      }}>
                        {data.total_fixes}处修正
                      </span>
                    )}
                    {data.total_checks !== undefined && (
                      <span style={{ ...styles.stageBadge, background: 'rgba(100,100,255,0.1)', color: '#88f' }}>
                        {data.total_checks}项检查
                      </span>
                    )}
                  </div>

                  {/* 质量维度得分 */}
                  {data.scores && Object.keys(data.scores).length > 0 && (
                    <div style={styles.scoresGrid}>
                      {Object.entries(data.scores).slice(0, 6).map(([key, val]) => {
                        const score = typeof val === 'object' ? val.score : val
                        const name = typeof val === 'object' ? (val.name || key) : key
                        return (
                          <div key={key} style={styles.scoreItem}>
                            <span style={styles.scoreName}>{name}</span>
                            <div style={styles.scoreBar}>
                              <div style={{
                                ...styles.scoreFill,
                                width: `${(score / 5) * 100}%`,
                                background: score >= 3 ? '#4caf50' : score >= 2 ? '#ff9800' : '#f44336',
                              }} />
                            </div>
                            <span style={styles.scoreVal}>{typeof score === 'number' ? score.toFixed(1) : score}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* 再次运行 */}
          <button onClick={runPipeline} style={styles.rerunBtn}>
            <RefreshCw size={14} />
            <span>重新运行流水线</span>
          </button>
        </div>
      )}

      {/* 空状态 */}
      {!results && !running && (
        <div style={styles.empty}>
          <Sparkles size={32} color="#555" />
          <p>点击「一键智能流水线」</p>
          <p style={{ color: '#555', fontSize: 12 }}>
            自动执行 质量评审 → 校对 → 门禁 → 审计
          </p>
        </div>
      )}
    </div>
  )
}

const styles = {
  panel: {
    background: 'var(--pangu-bg-panel, #1a1a2e)',
    borderRadius: 12,
    border: '1px solid var(--pangu-border, #2a2a4a)',
    padding: 20,
    maxWidth: 520,
    maxHeight: 'calc(100vh - 200px)',
    overflowY: 'auto',
    fontFamily: 'system-ui, sans-serif',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: { display: 'flex', alignItems: 'center', gap: 8 },
  title: { margin: 0, fontSize: 16, color: '#e0e0e0', fontWeight: 600 },
  closeBtn: {
    background: 'none', border: 'none', color: '#888', fontSize: 20,
    cursor: 'pointer', padding: '2px 6px', borderRadius: 4,
  },
  metrics: { display: 'flex', gap: 12, marginBottom: 16 },
  metric: {
    flex: 1, background: 'rgba(255,255,255,0.03)', borderRadius: 8,
    padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 2,
    border: '1px solid rgba(255,255,255,0.06)',
  },
  metricLabel: { fontSize: 11, color: '#888' },
  metricValue: { fontSize: 16, color: '#e0e0e0', fontWeight: 600 },
  pipelineBtn: {
    width: '100%', background: 'linear-gradient(135deg, #d4af37, #ff9800)',
    color: '#1a1a2e', border: 'none', borderRadius: 10,
    padding: '14px', fontSize: 15, fontWeight: 700,
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    marginBottom: 16, transition: 'all 0.2s',
  },
  progress: { display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' },
  progressItem: {
    flex: 1, minWidth: 70, padding: '8px 6px', borderRadius: 8,
    display: 'flex', alignItems: 'center', gap: 6,
    fontSize: 11, border: '1px solid rgba(255,255,255,0.05)',
  },
  progressIcon: { width: 20, display: 'flex', justifyContent: 'center' },
  results: {},
  verdict: {
    display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px',
    borderRadius: 10, border: '1px solid', marginBottom: 12,
  },
  stages: { display: 'flex', flexDirection: 'column', gap: 8 },
  stageCard: {
    background: 'rgba(255,255,255,0.02)', borderRadius: 8,
    padding: '10px 12px', border: '1px solid rgba(255,255,255,0.05)',
  },
  stageHeader: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 },
  stageName: { fontSize: 13, color: '#ccc', fontWeight: 500, flex: 1 },
  stageBadge: {
    fontSize: 10, padding: '2px 6px', borderRadius: 4, fontWeight: 600,
  },
  scoresGrid: { display: 'flex', flexDirection: 'column', gap: 4 },
  scoreItem: { display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 },
  scoreName: { width: 50, color: '#999', textAlign: 'right', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  scoreBar: { flex: 1, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2 },
  scoreFill: { height: '100%', borderRadius: 2, transition: 'width 0.5s' },
  scoreVal: { width: 28, color: '#ccc', fontWeight: 600 },
  rerunBtn: {
    width: '100%', background: 'rgba(255,255,255,0.05)', color: '#999',
    border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8,
    padding: '10px', fontSize: 13, display: 'flex', alignItems: 'center',
    justifyContent: 'center', gap: 6, marginTop: 12, cursor: 'pointer',
  },
  empty: {
    textAlign: 'center', padding: '30px 20px', color: '#666',
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
  },
}
