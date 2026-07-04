/**
 * 盘古画布 — 引擎注册文件
 *
 * 所有 19 个引擎面板在这里统一注册到引擎注册中心。
 * 使用 React.lazy 动态导入，每个面板独立代码分块（code splitting）。
 * 新增引擎只需在此文件添加一个 register() 调用。
 */
import React from 'react'
import { engineRegistry } from './EngineRegistry.js'

// 引擎面板组件 — 动态导入（按需加载，独立分块）
const QualityPanel = React.lazy(() => import('../components/QualityPanel.jsx'))
const W2ConfigPanel = React.lazy(() => import('../components/W2ConfigPanel.jsx'))
const ProofreadPanel = React.lazy(() => import('../components/ProofreadPanel.jsx'))
const CharacterPanel = React.lazy(() => import('../components/CharacterPanel.jsx'))
const ConsistencyPanel = React.lazy(() => import('../components/ConsistencyPanel.jsx'))
const TastePanel = React.lazy(() => import('../components/TastePanel.jsx'))
const TerminologyPanel = React.lazy(() => import('../components/TerminologyPanel.jsx'))
const ContextRouterPanel = React.lazy(() => import('../components/ContextRouterPanel.jsx'))
const PromptOptimizerPanel = React.lazy(() => import('../components/PromptOptimizerPanel.jsx'))
const NarrativePanel = React.lazy(() => import('../components/NarrativePanel.jsx'))
const PlotEnhancerPanel = React.lazy(() => import('../components/PlotEnhancerPanel.jsx'))
const QualityGatePanel = React.lazy(() => import('../components/QualityGatePanel.jsx'))
const AuditPanel = React.lazy(() => import('../components/AuditPanel.jsx'))
const ModelRouterPanel = React.lazy(() => import('../components/ModelRouterPanel.jsx'))
const TokenCompressorPanel = React.lazy(() => import('../components/TokenCompressorPanel.jsx'))
const FingerprintPanel = React.lazy(() => import('../components/FingerprintPanel.jsx'))
const IntriguePanel = React.lazy(() => import('../components/IntriguePanel.jsx'))
const DramaAdapterPanel = React.lazy(() => import('../components/DramaAdapterPanel.jsx'))
const TemplateBridgePanel = React.lazy(() => import('../components/TemplateBridgePanel.jsx'))
const SmartDashboard = React.lazy(() => import('../components/SmartDashboard.jsx'))
const SearchPanel = React.lazy(() => import('../components/SearchPanel.jsx'))
const AgentDashboard = React.lazy(() => import('../components/AgentDashboard.jsx'))

// Lucide 图标
import {
  Shield, Sliders, Search, Sparkles, GitGraph, Palette, BookOpen,
  GitBranch, Brain, Compass, Zap, ShieldCheck, ShieldAlert,
  Cpu, Minimize2, Fingerprint, Network, Film, Layers, Play, Bot
} from 'lucide-react'

// ===== 注册分类 =====
engineRegistry.registerCategory('quality', '质量管控', 0)
engineRegistry.registerCategory('enhance', '写作增强', 1)
engineRegistry.registerCategory('narrative', '叙事结构', 2)
engineRegistry.registerCategory('consistency', '一致性', 3)
engineRegistry.registerCategory('style', '风格品味', 4)
engineRegistry.registerCategory('context', '上下文管理', 5)
engineRegistry.registerCategory('special', '专项能力', 6)
engineRegistry.registerCategory('agent', '智能Agent', 7)

// ===== 注册 19 个引擎面板 =====
export const engines = [
  // 质量管控
  { id: 'quality', name: '质量评审', icon: Shield, component: QualityPanel, category: 'quality',
    description: '9维度评分+黑名单+平台硬门' },
  { id: 'proofread', name: '中文校对', icon: Search, component: ProofreadPanel, category: 'quality',
    description: '的地得/错别字/数字规范/标点' },
  { id: 'gate', name: '质量门禁', icon: ShieldCheck, component: QualityGatePanel, category: 'quality',
    description: '5步门禁:记忆→一致性→风格→校稿→放行' },
  { id: 'audit', name: '审计引擎', icon: ShieldAlert, component: AuditPanel, category: 'quality',
    description: '规则审计+完整审计+去AI味' },

  // 写作增强
  { id: 'w2', name: 'W2题材增强', icon: Sliders, component: W2ConfigPanel, category: 'enhance',
    description: '13题材基因+5钩子+4层反派' },
  { id: 'character', name: '角色描写', icon: Sparkles, component: CharacterPanel, category: 'enhance',
    description: '五感词库+大五人格+出场模板' },

  // 叙事结构
  { id: 'narrative', name: '叙事引擎', icon: Compass, component: NarrativePanel, category: 'narrative',
    description: '实体提取+英雄之旅+大五人格' },
  { id: 'plot', name: '剧情增强', icon: Zap, component: PlotEnhancerPanel, category: 'narrative',
    description: '张力心电图+反转生成+分支探索' },

  // 一致性
  { id: 'consistency', name: '一致性检查', icon: GitGraph, component: ConsistencyPanel, category: 'consistency',
    description: '实体冲突/关系矛盾/伏笔遗漏' },
  { id: 'terminology', name: '术语一致', icon: BookOpen, component: TerminologyPanel, category: 'consistency',
    description: '术语库+自动提取+一致性检查' },

  // 风格品味
  { id: 'taste', name: '品味规则', icon: Palette, component: TastePanel, category: 'style',
    description: '4类规则库+品味评分' },
  { id: 'fingerprint', name: '人类指纹', icon: Fingerprint, component: FingerprintPanel, category: 'style',
    description: 'AI原文对比学习' },

  // 上下文管理
  { id: 'contextRouter', name: '上下文路由', icon: GitBranch, component: ContextRouterPanel, category: 'context',
    description: '知识池+引擎选择+Token预算' },
  { id: 'promptOptimizer', name: 'Prompt优化', icon: Brain, component: PromptOptimizerPanel, category: 'context',
    description: '9维度+趋势分析+约束管理' },
  { id: 'modelRouter', name: '模型路由', icon: Cpu, component: ModelRouterPanel, category: 'context',
    description: '复杂度分析+模型推荐' },
  { id: 'tokenCompressor', name: 'Token压缩', icon: Minimize2, component: TokenCompressorPanel, category: 'context',
    description: '轻/中/激进三级+费用估算' },
  { id: 'bridge', name: '模板桥接', icon: Layers, component: TemplateBridgePanel, category: 'context',
    description: '跨引擎知识注册' },
  { id: 'search', name: '资料库', icon: Search, component: SearchPanel, category: 'context',
    description: '联网搜索+资料引用+一键插入' },

  // 专项能力
  { id: 'intrigue', name: '权谋引擎', icon: Network, component: IntriguePanel, category: 'special',
    description: '势力/网络/事件三层架构' },
  { id: 'drama', name: '短剧适配', icon: Film, component: DramaAdapterPanel, category: 'special',
    description: '小说转拍摄脚本' },

  // 自动化
  { id: 'pipeline', name: '智能流水线', icon: Play, component: SmartDashboard, category: 'quality',
    description: '一键全流程：质量→校对→门禁→审计' },

  // 智能Agent
  { id: 'agentDashboard', name: '多Agent协作', icon: Bot, component: AgentDashboard, category: 'agent',
    description: '5Agent协作：架构师/写作/编辑/守护/风格顾问' },
]

// 执行批量注册
engineRegistry.registerAll(engines)

export default engineRegistry
