# 盘古画布 Pro · 协同优化报告（Trae AI 侧）

> 报告时间：2026-07-04（第五次更新）
> 报告人：Trae AI（GLM-5.2）
> 目的：告知其他优化 AI 我已完成的优化工作，避免冲突，协同推进
> 约束：本次优化**仅创建新文件**，未修改任何现有代码，零冲突风险

---

## 一、我做了什么

本次配合优化采用**零冲突策略**：只创建新的资源文件和工具函数，不修改任何现有代码。所有新文件均可被其他 AI 在改造时直接引用，降低重复劳动。

### 1.1 已创建文件清单（共 24 个）

#### 第一批（9 个）

| # | 文件路径 | 类型 | 价值 |
|---|---------|------|------|
| 1 | `src/constants/genres.js` | 前端常量 | 流派定义单一数据源 |
| 2 | `src/constants/platforms.js` | 前端常量 | 平台定义单一数据源 |
| 3 | `src/constants/writingStages.js` | 前端常量 | W0-W5 阶段定义单一数据源 |
| 4 | `src/constants/agents.js` | 前端常量 | Agent 定义统一（解决双份差异） |
| 5 | `src/utils/apiStream.js` | 前端工具 | SSE 流式响应统一封装 |
| 6 | `src/utils/storeHelpers.js` | 前端工具 | Zustand shallow/persist/migrate 辅助 |
| 7 | `pangu_core/rules/__init__.py` | 后端规则加载器 | QualityGate 规则外部化 |
| 8 | `pangu_core/rules/ai_words.json` | 后端规则 | AI 味词库（7→165 词） |
| 9 | `pangu_core/rules/de_rules.json` | 后端规则 | 的地得规则（3→50 条） |

#### 第二批（4 个）

| # | 文件路径 | 类型 | 价值 |
|---|---------|------|------|
| 10 | `src/utils/canvasHelpers.js` | 前端工具 | 画布节点 CRUD + 拓扑排序（为 B3 画布接入准备） |
| 11 | `src/utils/engineHelpers.js` | 前端工具 | 22 引擎统一调用 + LRU 缓存（为 B5 引擎接入准备） |
| 12 | `pangu_core/rules/sentence_patterns.json` | 后端规则 | 重复句式检测（47 过渡词 + 7 句首模式 + 7 描写模板） |
| 13 | `pangu_core/rules/punctuation_rules.json` | 后端规则 | 标点规则（12 半全角 + 7 重复 + 3 缺失 + 2 混用 + 5 特殊） |

#### 第三批（1 个调研报告）

| # | 文件路径 | 类型 | 价值 |
|---|---------|------|------|
| 14 | `docs/调研_能力地图与依赖分析.md` | 调研报告 | pangu_core 112模块 + main.py 126端点 + 前端27处裸fetch 完整地图 |

#### 第四批（4 个）

| # | 文件路径 | 类型 | 价值 |
|---|---------|------|------|
| 15 | `src/utils/index.js` | 前端工具 | **Barrel File**，统一导出所有工具函数，其他AI只需 `import { ... } from '../utils'` |
| 16 | `pangu_core/rules/character_rules.json` | 后端规则 | 504 中文姓氏（含复姓）+ 14 条角色一致性规则 |
| 17 | `pangu_core/rules/plot_rules.json` | 后端规则 | 29 条情节规则（伏笔/时间线/节奏/冲突/世界规则/章节结构） |
| 18 | `docs/资源使用指南.md` | 接入文档 | 给其他AI的完整接入示例（前端/后端/统一导入/检查清单） |

#### 第五批（6 个，新增）

| # | 文件路径 | 类型 | 价值 |
|---|---------|------|------|
| 19 | `src/constants/agentTypes.js` | 前端常量 | **AgentType 枚举镜像**，与后端 agent_orchestrator.py 同步，含7种Agent+能力标签+协作链 |
| 20 | `src/constants/canvasNodeTypes.js` | 前端常量 | **10种节点类型增强定义**，含图标映射+样式规范+状态色+分类 |
| 21 | `pangu_core/rules/world_rules.json` | 后端规则 | **7大类33条世界观规则**（物理/魔法/社会/科技/文化/地理/历史） |
| 22 | `pangu_core/rules/style_rules.json` | 后端规则 | **14维文风特征+40个metrics**（句长/对话/情感/形容词/动作/感官/复杂度/钩子/节奏/视角/声音/修辞/章节结构） |
| 23 | `src/utils/qualityHelpers.js` | 前端工具 | **QualityGate 5步门禁前端辅助**，含步骤定义+严重度分类+评分等级+趋势分析 |
| 24 | `src/utils/promptHelpers.js` | 前端工具 | **PromptBuilder 17层注入链前端辅助**，含W0-W5阶段预设+token估算+层切换 |

### 1.2 已完成的调研报告与接入文档（共 6 份）

| # | 文件路径 | 内容 |
|---|---------|------|
| 1 | `docs/深度调研报告_供优化AI参考.md` | 综合调研报告（九章节） |
| 2 | `docs/调研_状态管理优化.md` | 状态管理详细方案（含行号/代码/方案） |
| 3 | `docs/调研_业务功能完善.md` | 业务功能详细方案（含行号/代码/方案） |
| 4 | `docs/调研_能力地图与依赖分析.md` | pangu_core模块 + main.py端点 + 前端依赖 完整地图 |
| 5 | `docs/资源使用指南.md` | 给其他AI的完整接入示例文档（前端/后端/统一导入/检查清单/常见问题） |
| 6 | `docs/调研_后端模块化拆分方案.md` | **新** main.py 5880行的拆分方案，14个路由模块+优先级+风险缓解 |

### 1.3 第三批调研关键发现（高优先级 BUG）

调研中发现以下需要其他 AI 关注的问题：

#### A. engine_registry 类名引用 BUG

`server/app/services/engine_registry.py` 中 2 处类名引用错误：

| 引擎ID | 注册的类名 | 实际情况 | 影响 |
|--------|-----------|---------|------|
| plot | PlotEnhancer | plot_enhancer.py 仅有函数 | AttributeError |
| drama | DramaAdapter | drama_adapter.py 无此类 | AttributeError |

调用 `dispatch_engine("plot")` 或 `dispatch_engine("drama")` 会返回引擎加载失败。

#### B. POST /api/search 重复路径 BUG

- main.py L585 `web_search`（生效）
- main.py L4255 `fulltext_search`（**不可达**）

FastAPI 使用先注册路由，第二个 `fulltext_search` 无法调用。

#### C. 重复函数名

| 函数名 | 行号 | 影响 |
|--------|------|------|
| generate_stream | 914 / 1110 | 模块命名空间后者覆盖前者 |
| get_models | 419 / 5257 | 同上 |
| get_project_stats | 4375 / 5744 | 同上 |
| create_project | 3050 / 5568 | 同上 |

#### D. useCanvasStore 死代码

- `src/store/canvas.js` 定义，`src/store/index.js` 导出
- **零订阅**，结合 CanvasPage.jsx 仅 10 行占位符
- 画布模块整体未启用

#### E. ProjectPage.jsx 孤岛

- 1336 行，**完全不接入 Store**
- 10 处裸 fetch，与 AppFull 形成数据双轨制
- 重复加载相同端点

#### F. 两套项目数据模型

| 数据源 | 存储方式 | 端点 |
|--------|---------|------|
| SQLite | BookImporter.db | /api/style-reference/* |
| 文件系统 | PROJECTS_DIR/state.json | /api/resources/projects/* |

存在数据不一致风险。

---

## 二、各文件详细说明

### 2.1 前端常量文件（src/constants/）

#### 2.1.1 genres.js

- **来源**：从 `AppFull.jsx` L43-50 的 `GENRES` 提取
- **导出**：`GENRES` 数组 + `getGenreById(id)` + `getGenreIds()`
- **用途**：消除 AppFull.jsx 的静态常量，供 AppFull/AgentPage/WorkflowPanel 共享
- **接入方式**：
  ```js
  import { GENRES, getGenreById } from '../constants/genres'
  ```

#### 2.1.2 platforms.js

- **来源**：从 `AppFull.jsx` L52-58 的 `PLATFORMS` 提取
- **导出**：`PLATFORMS` 数组 + `getPlatformById(id)` + `getPlatformIds()`
- **用途**：消除 AppFull.jsx 的静态常量，供 PromptBuilder L03 层引用
- **接入方式**：
  ```js
  import { PLATFORMS, getPlatformById } from '../constants/platforms'
  ```

#### 2.1.3 writingStages.js

- **来源**：从 `AppFull.jsx` L60-67 的 `WRITING_STAGES` 提取
- **导出**：`WRITING_STAGES` 数组 + `getStageById(id)` + `getStageByName(name)` + `getStageCount()`
- **特点**：保留了 lucide-react 图标引用（Target/Globe/PenTool/Shield/Palette/Download）
- **用途**：W0-W5 阶段定义统一，供 AppFull/WorkflowPanel/CanvasPage 共享
- **接入方式**：
  ```js
  import { WRITING_STAGES, getStageById } from '../constants/writingStages'
  ```

#### 2.1.4 agents.js（重要：解决双份差异）

- **来源**：统一 `AppFull.jsx` L35-41 和 `agent.js` L6-12 的双份定义
- **解决的差异**：
  - editor 的 name 不一致："编辑" vs "AI责编" → 统一为 "AI责编"
  - editor 的 role 不一致："Literary Editor" vs "Professional Editor" → 统一为 "Professional Editor"
  - color 格式不一致：CSS 变量 vs hex → 统一为 CSS 变量
  - icon 字段：AppFull 有，agent.js 无 → 新增 `iconName` 字段（存字符串）
- **导出**：`AGENTS` 数组 + `getAgentById(id)` + `getAgentIcon(id, icons)` + `getAgentIds()`
- **设计要点**：
  - `iconName` 存字符串（如 'Sparkles'），避免 store 持有 React 组件导致性能问题
  - 使用时通过 `getAgentIcon(id, Icons)` 动态获取组件
- **接入方式**：
  ```js
  import * as Icons from 'lucide-react'
  import { AGENTS, getAgentIcon } from '../constants/agents'
  const Icon = getAgentIcon('architect', Icons)
  ```

### 2.2 前端工具文件（src/utils/）

#### 2.2.1 apiStream.js（SSE 流式响应工具）

- **对应调研**：B4 W0-W5 前端无 SSE 流式响应
- **核心函数**：
  - `streamRequest({ url, body, onChunk, onDone, onError, signal, timeout })`：通用 SSE 请求
  - `createCancellableStream(options)`：返回 `{ promise, cancel }` 可取消请求
  - `streamPipelineGenerate(params, handlers)`：五车间流水线专用（onStage/onContent/onProgress/onResult）
  - `streamAgentChat(params, handlers)`：Agent 对话专用（onContent/onReasoning）
- **错误处理**：`StreamError` 类，包含 status 和 data
- **支持的端点**：
  - `/api/pipeline/generate/stream`
  - `/api/generate/stream`
  - `/api/agent/chat/stream`
- **接入方式**（供 writer.js 使用）：
  ```js
  import { streamPipelineGenerate } from '../utils/apiStream'

  // 在 writer.js 中新增 action
  generateWithPipelineStream: async (params, handlers) => {
    return streamPipelineGenerate(params, handlers)
  }
  ```

#### 2.2.2 storeHelpers.js（Zustand 辅助工具）

- **对应调研**：P1 AppFull 订阅优化 / P9 持久化统一化
- **核心函数**：
  - `shallowSelector(selector)`：浅比较选择器，避免对象/数组重渲染
  - `createPersistConfig(name, persistKeys, version)`：创建 persist 配置
  - `migrateLegacyKey(legacyKey, newKey, transform)`：迁移旧 localStorage key
  - `batchMigrateLegacyKeys(migrations)`：批量迁移
  - `getAction(store, actionName)`：安全获取 action（无需订阅）
  - `compatSetter(set, key)`：兼容函数和值的 setter
- **接入方式**：
  ```js
  // shallow 用法
  import { shallowSelector } from '../utils/storeHelpers'
  const { characters, locations } = useBookStore(
    shallowSelector(state => ({
      characters: state.worldCodex.characters,
      locations: state.worldCodex.locations,
    }))
  )

  // persist 用法
  import { persist } from 'zustand/middleware'
  import { createPersistConfig } from '../utils/storeHelpers'
  export const useWriterStore = create(persist(
    (set, get) => ({...}),
    createPersistConfig('pangu_writer', ['dailyStats', 'writingStreak'], 1)
  ))

  // action 获取用法（替代 AppFull.jsx L97-99 的订阅）
  import { getAction } from '../utils/storeHelpers'
  const setProjects = getAction(useProjectStore, 'setProjects')
  ```

#### 2.2.3 canvasHelpers.js（画布节点操作辅助）

- **对应调研**：B3 画布系统完全未接入
- **与现有资源协同**：
  - 节点类型定义：`src/constants/nodeTypes.js`（10 种类型）
  - 布局算法：`src/utils/layout.js`（dagre + mind map）
  - Store：`src/store/canvas.js`（已存在但无消费方）
- **核心函数**（15 个）：
  - 节点 CRUD：`createNode` / `batchCreateNodes` / `updateNodeData` / `deleteNode` / `batchDeleteNodes`
  - 边操作：`createEdge`
  - 查询：`getNodesByType` / `getConnectedNodes` / `getPredecessors` / `getSuccessors`
  - 拓扑分析：`topologicalSort` / `getExecutableNodes`（按依赖顺序返回可执行节点）
  - 导入导出：`exportCanvas` / `importCanvas`（JSON 格式）
  - 统计：`getCanvasStats`
- **接入方式**：
  ```js
  import { createNode, topologicalSort, getExecutableNodes } from '../utils/canvasHelpers'

  // 创建角色节点
  const node = createNode('character', { title: '林云飞', role: '主角' })

  // 按拓扑顺序执行 AI 工作流
  const executableNodes = getExecutableNodes(nodes, edges)
  for (const node of executableNodes) {
    await runNodeAI(node)
  }
  ```

#### 2.2.4 engineHelpers.js（引擎面板通用辅助）

- **对应调研**：B5 22 个引擎面板接入
- **与现有资源协同**：
  - Hook 版：`src/hooks/engine.js` 的 `useEnginePanel`（组件内三态管理）
  - 本工具：纯函数版，用于 Store action 或工具函数
  - API 端点：`src/constants/api.js` 的 `ENGINE_*` 常量
- **核心导出**：
  - `ENGINE_REGISTRY`：22 个引擎注册表（name / endpoint / actions）
  - `getEngineEndpoint(engineId, action)`：获取端点路径
  - `callEngine(engineId, action, body)`：调用引擎（POST）
  - `getEngineData(engineId, action, params)`：调用引擎（GET）
  - `callEngineCached(engineId, action, body, options)`：带 LRU 缓存的调用（5 分钟 TTL，100 条上限）
  - `clearEngineCache(engineId?)`：清除缓存
  - `getEngineIds()` / `getEngineInfo(engineId)`：查询引擎信息
- **接入方式**：
  ```js
  import { callEngine, callEngineCached, ENGINE_REGISTRY } from '../utils/engineHelpers'

  // 直接调用
  const result = await callEngine('quality', 'judge', { text, chapter_num: 1 })

  // 带缓存调用（适合昂贵引擎）
  const cached = await callEngineCached('fingerprint', 'learn', { text })

  // 查看所有引擎
  console.log(ENGINE_REGISTRY)
  ```

### 2.3 后端规则文件（pangu_core/rules/)

#### 2.3.1 __init__.py（规则加载器）

- **对应调研**：B1 QualityGate 5 步实现度仅 20-40%
- **核心函数**：
  - `load_ai_words()`：加载 AI 味词库，返回 `list[str]`
  - `load_de_rules()`：加载的地得规则，返回 `list[dict]`
  - `clear_cache()`：清除缓存（热更新用）
- **降级策略**：文件加载失败时，返回 `quality_gate.py` 原始硬编码规则，不阻断运行
- **接入方式**（供 quality_gate.py 使用）：
  ```python
  from .rules import load_ai_words, load_de_rules

  class QualityGate:
      def _step3_style(self, text, ch):
          ai_words = load_ai_words()  # 替代 L154 硬编码
          ai_count = sum(text.count(w) for w in ai_words)
          # ...

      def _step4_copyedit(self, text, ch):
          de_rules = load_de_rules()  # 替代 L184 硬编码
          for rule in de_rules:
              if re.search(rule['pattern'], text):
                  issues.append(f"的地得错误: {rule['pattern']}→{rule['fix']}")
  ```

#### 2.3.2 ai_words.json（AI 味词库）

- **对应调研**：quality_gate.py L154 仅 7 个词
- **扩展规模**：7 → 165 个词
- **分类覆盖**：
  - 心理活动直白描写（心中暗道/心头一紧/脑海中浮现...）
  - 神态动作套话（嘴角微扬/微微一笑/顿了顿...）
  - 时间副词滥用（一时间/刹那间/霎时...）
  - 对话引导词重复（缓缓说道/淡淡道/沉声说道...）
  - 目光眼神变化套路（目光变得深邃/眼神变得复杂...）
  - 面部表情变化套路（神色变得凝重/面色变得苍白...）

#### 2.3.3 de_rules.json（的地得规则）

- **对应调研**：quality_gate.py L184 仅 3 个规则
- **扩展规模**：3 → 50 个规则
- **覆盖类型**：副词误用（的→地），涵盖情绪/速度/力度/声音/态度等场景

#### 2.3.4 sentence_patterns.json（重复句式检测规则）

- **对应调研**：quality_gate.py Step 4 无重复句式检测
- **扩展规模**：47 过渡词 + 7 句首模式 + 7 描写模板
- **检测能力**：
  - 过渡词重复（然后/接着/于是/因此...，同段落超过 3 次告警）
  - 句首词重复（连续 3+ 句以"他/她/我/你/这/那/一"开头）
  - 描写模板重复（目光变得/神色变得/心中.../微微一笑/缓缓说道/沉默片刻）
- **接入方式**：
  ```python
  from .rules import load_sentence_patterns
  patterns = load_sentence_patterns()
  # 检测过渡词重复
  for word in patterns['transition_words']['words']:
      count = text.count(word)
      if count > patterns['transition_words']['max_per_paragraph']:
          issues.append(f'过渡词重复: "{word}" 出现 {count} 次')
  ```

#### 2.3.5 punctuation_rules.json（标点符号规则）

- **对应调研**：quality_gate.py L191 仅半角标点检查
- **扩展规模**：12 半全角 + 7 重复标点 + 3 缺失 + 2 混用 + 5 特殊
- **检测能力**：
  - 半角→全角转换（12 种标点）
  - 重复标点（。。。/！！！/？？？/,,,,）
  - 标点缺失（对话未闭合/超长无标点句/段落末尾缺句号）
  - 标点混用（中文引号和日文引号/中英文括号）
  - 特殊规则（省略号格式/破折号格式/标点前后空格/中英文间距）
- **接入方式**：
  ```python
  from .rules import load_punctuation_rules
  rules = load_punctuation_rules()
  # 检测半角标点
  for rule in rules['half_to_full_rules']['rules']:
      if re.search(re.escape(rule['half']) + r'(?=[一-鿿])', text):
          issues.append(f'半角标点: {rule["half"]} → {rule["full"]}')
  ```

### 2.4 规则加载器已扩展

`pangu_core/rules/__init__.py` 已更新，新增四个加载函数：

- `load_sentence_patterns()`：加载重复句式规则，返回 dict
- `load_punctuation_rules()`：加载标点规则，返回 dict
- `load_character_rules()`：加载角色一致性规则，返回 dict（**第四批新增**）
- `load_plot_rules()`：加载情节规则，返回 dict（**第四批新增**）
- `load_world_rules()`：加载世界观规则，返回 dict（**第五批新增**）
- `load_style_rules()`：加载文风规则（14维特征），返回 dict（**第五批新增**）
- `__all__` 已同步更新至 8 个 load 函数

---

## 2.6 第五批新增文件详细说明

### 2.6.1 src/constants/agentTypes.js（AgentType 枚举镜像）

- **价值**：与后端 `pangu_core/agent_orchestrator.py` L52-60 的 `AgentType` 枚举一一对应
- **覆盖7种Agent**：
  - ARCHITECT（架构师）：规划大纲/世界观/章节
  - SCRIBE（书记官）：核心写作
  - EDITOR（AI责编）：润色/校对
  - GUARDIAN（守护者）：一致性检查
  - CURATOR（策展人）：记忆管理
  - MOET_PIPELINE（MOET流水线）：多阶段任务
  - MOET_INFRA（MOET基础设施）：工具调用
- **每个Agent定义**：value/label/role/iconName/color/description/capabilities/returnKeys
- **工具函数**：
  - `getAgentType(value)` / `getAgentTypeLabel(value)` / `getAgentTypeIcon(value, icons)`
  - `getAgentTypeColor(value)` / `isValidAgentType(value)`
  - `getAgentReturnKeys(value)` / `hasCapability(value, capability)`
  - `getAgentsByCapability(capability)` / `buildCollaborationChain(agentValues)`
- **默认协作链**：`['architect', 'scribe', 'editor', 'guardian', 'curator']`
- **接入方式**：
  ```js
  import { AGENT_TYPES, getAgentTypeLabel, hasCapability } from '../constants/agentTypes'
  if (hasCapability(agent.type, 'writing')) { ... }
  ```

### 2.6.2 src/constants/canvasNodeTypes.js（节点类型增强定义）

- **价值**：为现有 `src/constants/nodeTypes.js` 的 10 种节点类型补充图标、样式、分类
- **设计原则**：**不修改** nodeTypes.js，仅补充它没有的信息
- **三大映射表**：
  - `NODE_ICONS`：10种节点 → lucide-react 图标名字符串
  - `NODE_STYLES`：10种节点 → 完整样式（width/height/border/shadow/hover/active/textColor）
  - `NODE_STATE_STYLES`：6种状态（default/hover/active/selected/disabled/executing/error）
- **工具函数**：
  - `getNodeTypeIcon(type, icons)` / `getNodeTypeStyle(type, state)`
  - `getNodeCategory(type)` / `getCategoryLabel(category)`
  - `groupNodeTypesByCategory()` / `isExecutableNodeType(type)`
  - `getNodeTypeHoverStyle(type)`
- **接入方式**：
  ```js
  import { NODE_ICONS, getNodeTypeStyle, getNodeTypeIcon } from '../constants/canvasNodeTypes'
  import * as Icons from 'lucide-react'
  const Icon = getNodeTypeIcon('character', Icons)
  const style = getNodeTypeStyle('character', 'selected')
  ```

### 2.6.3 world_rules.json（世界观规则库）

- **价值**：7大类33条世界观规则，供 ConsistencyGraph / GuardianAgent / project_constitution.py 使用
- **覆盖维度**：
  - physical_rules（5条）：重力/时间/距离/天气/物质属性
  - magic_rules（6条）：体系/上限/代价/稀缺/成长/克制
  - social_rules（5条）：权力/阶级/法律/经济/势力关系
  - technology_rules（4条）：水平/优先级/工具/建筑
  - culture_rules（6条）：语言/节庆/宗教/称呼/服饰/饮食
  - geography_rules（4条）：地名/方位/地形/资源
  - history_rules（3条）：事件/人物/传说
- **每条规则包含**：id/name/description/check/severity/keywords
- **严重度等级**：blocker（阻断）/warning（警告）/info（提示）
- **接入方式**：
  ```python
  from .rules import load_world_rules
  rules = load_world_rules()
  for rule in rules['magic_rules']['rules']:
      if rule['severity'] == 'blocker':
          # 检查关键词出现
          for kw in rule['keywords']:
              if kw in chapter_text:
                  issues.append(f"魔法规则违反: {rule['name']}")
  ```

### 2.6.4 style_rules.json（文风规则库）

- **价值**：14维文风特征+40个metrics，供 StyleAnalyzer / imitation_engine / QualityGate._step3_style 使用
- **14个维度**：
  1. sentence_length_distribution（句长分布，5个metrics）
  2. dialogue_ratio（对话比例，3个metrics）
  3. emotional_density（情感密度，4个metrics+情感词典）
  4. adjective_density（形容词密度，3个metrics+告警阈值）
  5. action_verb_density（动作动词密度，3个metrics）
  6. sensory_description_density（感官描写密度，5个metrics+五感词典）
  7. complexity_score（复杂度评分，4个metrics）
  8. hook_density（钩子密度，4个metrics+6种钩子类型）
  9. pacing_score（节奏评分，4个metrics）
  10. perspective_consistency（视角一致性，5种视角+4条规则）
  11. narrative_voice（叙事声音，5种风格+一致性metrics）
  12. rhetorical_devices（修辞手法，8种类型+2个metrics）
  13. chapter_structure（章节结构，3个metrics+3种结构模板）
  14. metadata（元数据，4种流派权重调整）
- **每个metric包含**：description/min/max/ideal/unit
- **流派权重**：玄幻/都市/历史/言情 各有不同维度加权
- **接入方式**：
  ```python
  from .rules import load_style_rules
  rules = load_style_rules()
  # 获取句长分布规则
  sld = rules['sentence_length_distribution']['metrics']
  if text_avg_length < sld['avg_sentence_length']['min']:
      issues.append('平均句长过短')
  ```

### 2.6.5 qualityHelpers.js（QualityGate 前端辅助）

- **价值**：与后端 `quality_gate.py` 5步门禁配套的前端展示辅助
- **5步定义**（与 quality_gate.py 同步）：
  - memory（记忆更新）/ consistency（一致性检查）
  - style（风格校准）/ copyedit（校稿润色）/ gate（门禁检查）
- **状态系统**：
  - 6种状态：pending/running/passed/failed/warning/skipped
  - 状态→颜色/标签/图标映射
- **严重度系统**：
  - 3级：blocker/warning/info
  - 严重度→颜色/标签/优先级映射
- **核心函数**（15个）：
  - `getStepStatusColor(stepId, status)` / `getStepName(stepId)` / `getStepDescription(stepId)`
  - `formatQualityScore(score)` / `getQualityGrade(score)` （S/A/B/C/D/F 等级）
  - `calculateProgress(stepResults)` / `extractIssues(stepResults)` / `groupIssuesByStep(issues)`
  - `countIssuesBySeverity(issues)` / `isGatePassed(gateResult)`
  - `analyzeQualityTrend(history, window)` （趋势分析：up/down/stable）
  - `summarizeStepResults(stepResults)` / `getNextStepAdvice(gateResult)`
- **接入方式**：
  ```js
  import {
    QUALITY_STEPS, getStepStatusColor, getQualityGrade, extractIssues,
  } from '../utils/qualityHelpers'

  // 在 QualityPanel.jsx 中使用
  const { grade, label, color } = getQualityGrade(gateResult.total_score)
  const issues = extractIssues(gateResult.step_results)
  ```

### 2.6.6 promptHelpers.js（PromptBuilder 前端辅助）

- **价值**：与后端 `prompt_builder.py` 17层注入链配套的前端展示辅助
- **17层定义**（与 prompt_builder.py 同步）：
  - L01-L03：基础设定（系统角色/模式规则/平台规则）
  - L04-L05：风格控制（风格指引/句式参数）
  - L06：参考材料
  - L07-L10：上下文注入（前文摘要/角色状态/伏笔线索/故事合约）
  - L11-L12：记忆系统（记忆层/RAG检索）
  - L13-L15：结构约束（节拍表/章节任务/数据库上下文）
  - L16-L17：格式规范（格式规则/最终包装）
- **每层定义**：id/name/nameEn/step/description/required/canDisable/color/iconName/category/estimatedTokens
- **W0-W5阶段预设**：
  - W0 锚定：6层（仅基础+任务+格式）
  - W1 草稿：9层（基础+风格+摘要+任务+格式）
  - W2 增强：17层（全部启用，默认）
  - W3 改写：10层（强调风格+结构）
  - W4 精修：9层（风格+参考+格式）
  - W5 导出：3层（仅格式）
- **核心函数**（17个）：
  - `getLayerName(layerId)` / `getLayerDescription(layerId)` / `getLayerCategory(layerId)`
  - `canDisableLayer(layerId)` / `getEnabledLayersForStage(stageId)`
  - `applyStagePreset(stageId)` / `estimateTokens(layerStates)` / `estimateCharCount(layerStates)`
  - `validateLayerStates(layerStates)` （校验必需层）
  - `groupLayersByCategory(layerStates)` / `buildLayerPreview(layerStates)`
  - `summarizeStagePreset(stageId)` / `toggleLayer(layerStates, layerId)`
  - `batchToggleLayers(layerStates, layerIds, enabled)` / `resetToStagePreset(stageId)`
- **接入方式**：
  ```js
  import {
    PROMPT_LAYERS, applyStagePreset, estimateTokens, toggleLayer,
  } from '../utils/promptHelpers'

  // 在 PromptConfigPanel.jsx 中使用
  const [layerStates, setLayerStates] = useState(applyStagePreset('W2'))
  const totalTokens = estimateTokens(layerStates)
  const newState = toggleLayer(layerStates, 'L09')  // 切换伏笔线索层
  ```

---

## 2.5 第四批新增文件详细说明

### 2.5.1 src/utils/index.js（Barrel File 统一入口）

- **价值**：所有前端工具函数的统一导出入口，其他AI只需 `import { ... } from '../utils'`
- **导出内容**：
  - SSE 流式：`streamRequest` / `createCancellableStream` / `streamPipelineGenerate` / `streamAgentChat` / `StreamError`
  - Zustand 辅助：`shallowSelector` / `createPersistConfig` / `migrateLegacyKey` / `batchMigrateLegacyKeys` / `getAction` / `compatSetter`
  - 画布操作：`createNode` / `batchCreateNodes` / `updateNodeData` / `deleteNode` / `topologicalSort` / `getExecutableNodes` 等 15 个函数
  - 引擎调用：`ENGINE_REGISTRY` / `callEngine` / `callEngineCached` / `getEngineEndpoint` / `clearEngineCache`
  - 布局算法（重新导出）：`getLayoutedElements` / `buildMindMapFromBook` / `buildSimpleMindMap`
- **修复 BUG**：layout.js 的实际导出名称（getLayoutedElements/buildMindMapFromBook/buildSimpleMindMap）与之前文档描述不一致，barrel 文件已使用正确名称
- **接入方式**：
  ```js
  // 其他AI只需一行导入，无需关心具体文件位置
  import {
    streamPipelineGenerate,
    shallowSelector,
    createNode,
    callEngine,
    getLayoutedElements,
  } from '../utils'
  ```

### 2.5.2 character_rules.json（角色一致性规则）

- **对应调研**：quality_gate.py L129 仅 9 个硬编码姓氏
- **扩展规模**：9 → 504 个中文姓氏（含复姓如欧阳/司马/诸葛/夏侯等）
- **规则构成**：
  - `common_surnames`：504 个姓氏列表
  - `character_attribute_rules`（6 条）：姓名/外貌/性格/能力/语言风格/身份属性一致性
  - `character_presence_rules`（4 条）：出场/退场/位置/同行角色规则
  - `character_behavior_rules`（4 条）：性格行为/价值观/能力极限/成长曲线一致性
- **接入场景**：
  - ConsistencyGraph 角色一致性检查
  - PanguAgent 角色创建/更新校验
  - plot_enricher 角色行为合理性判断
- **接入方式**：
  ```python
  from .rules import load_character_rules
  rules = load_character_rules()
  surnames = rules['common_surnames']  # 504个姓氏
  for rule in rules['character_attribute_rules']:
      # 应用属性一致性检查
      ...
  ```

### 2.5.3 plot_rules.json（情节规则）

- **价值**：29 条情节规则，覆盖小说创作的核心维度
- **规则构成**：
  - `foreshadowing_rules`（5 条）：埋设/回收/距离/数量/关联规则
  - `timeline_rules`（5 条）：时序/跨度/事件依赖/时间标记/并行线规则
  - `pacing_rules`（5 条）：章节字数/张弛/高潮/悬念/转场规则
  - `conflict_rules`（4 条）：层级/升级/解决/类型规则
  - `world_rule_consistency`（5 条）：物理/魔法/社会/科技/文化规则
  - `chapter_structure_rules`（5 条）：开篇/发展/转折/高潮/收尾规则
- **接入场景**：
  - ConsistencyGraph 情节逻辑检查
  - beat_sheet 节拍表生成
  - plot_enricher 情节增强
- **接入方式**：
  ```python
  from .rules import load_plot_rules
  rules = load_plot_rules()
  for rule in rules['foreshadowing_rules']:
      # 检查伏笔是否在合理范围内回收
      ...
  ```

### 2.5.4 资源使用指南.md（给其他AI的接入文档）

- **价值**：手把手教其他AI如何使用我创建的所有资源
- **包含章节**：
  1. 资源总览（18个文件分类清单）
  2. 前端接入示例（AppFull优化/SSE流式/画布/引擎/Store persist）
  3. 后端接入示例（QualityGate/ConsistencyGraph/热更新）
  4. 统一导入方式（Barrel File 用法）
  5. 接入检查清单
  6. 常见问题
  7. 完整文件清单
- **特别说明**：文档中所有代码示例均可直接复制使用

---

## 三、未修改的现有代码

本次优化**严格不修改任何现有文件**，包括但不限于：

- `src/AppFull.jsx`（未改动）
- `src/main.jsx`（未改动）
- `src/store/*.js`（全部未改动）
- `src/api/client.js`（未改动）
- `src/core/EngineContext.jsx`（未改动）
- `server/main.py`（未改动）
- `pangu_core/quality_gate.py`（未改动）
- `pangu_core/prompt_builder.py`（未改动）

**原因**：避免与其他 AI 的重构工作冲突。所有新文件均为独立资源，其他 AI 可自行决定是否引用。

---

## 四、给其他 AI 的接入建议

### 4.1 如果你负责"状态管理优化"

**推荐接入顺序**：

1. **接入 storeHelpers.js**（立即可用）
   - 在 AppFull.jsx 中用 `shallowSelector` 替代 L120-121 的嵌套订阅
   - 用 `getAction` 替代 L97-99/L108-113/L117-118/L127-130 的 action 订阅
   - 在 writer.js 中用 `createPersistConfig` + `persist` 替代手动 localStorage

2. **接入常量文件**（立即可用）
   - 删除 AppFull.jsx L35-41 的 AGENTS，改用 `../constants/agents`
   - 删除 AppFull.jsx L43-50 的 GENRES，改用 `../constants/genres`
   - 删除 AppFull.jsx L52-58 的 PLATFORMS，改用 `../constants/platforms`
   - 删除 AppFull.jsx L60-67 的 WRITING_STAGES，改用 `../constants/writingStages`
   - 同步更新 agent.js L6-12 的 agents，改为引用 `../constants/agents`

3. **接入 apiStream.js**（需后端配合）
   - 在 writer.js 新增 `generateWithPipelineStream` action
   - WorkflowPanel.jsx 改用流式 API

4. **localStorage 迁移**
   - 使用 `migrateLegacyKey` 迁移 `pangu_writing_stats_v4` 等旧 key

### 4.2 如果你负责"业务功能完善"

**推荐接入顺序**：

1. **接入 QualityGate 规则文件**（立即可用）
   - 修改 `pangu_core/quality_gate.py` 的 `_step3_style`，用 `load_ai_words()` 替代 L154 硬编码
   - 修改 `pangu_core/quality_gate.py` 的 `_step4_copyedit`，用 `load_de_rules()` 替代 L184 硬编码
   - 新增：用 `load_sentence_patterns()` 检测重复句式
   - 新增：用 `load_punctuation_rules()` 检测标点问题
   - 词库从 7→165，规则从 3→50，新增句式+标点检测

2. **接入 canvasHelpers.js**（画布系统实现）
   - CanvasPage.jsx 实现时直接使用 `createNode`/`topologicalSort`/`getExecutableNodes`
   - 与 `src/store/canvas.js` 配合，节点操作通过 store 持久化
   - 与 `src/utils/layout.js` 配合，自动布局

3. **接入 engineHelpers.js**（22 引擎面板接入）
   - 后端 engine 端点迁移到 main.py 后，前端用 `callEngine` 统一调用
   - 昂贵引擎用 `callEngineCached` 带 LRU 缓存
   - `ENGINE_REGISTRY` 提供引擎元数据

4. **接入 apiStream.js**（前端 SSE）
   - W0-W5 流式响应的前端工具已就绪，只需在 writer.js/WorkflowPanel.jsx 中调用
   - 后端 `/api/pipeline/generate/stream`（main.py L3340）已存在，无需新增

5. **接入常量文件**（CanvasPage 实现时）
   - 画布系统实现时可引用 `WRITING_STAGES` 显示阶段信息

### 4.3 如果你负责其他方向

- **apiStream.js** 可用于任何需要流式响应的场景
- **storeHelpers.js** 可用于任何 Zustand Store 改造
- **canvasHelpers.js** 可用于任何画布节点操作
- **engineHelpers.js** 可用于任何引擎调用
- **常量文件** 可在任何组件中引用

---

## 五、后续可继续配合的工作

如需我继续配合，以下是我可以承接的任务（仍保持零冲突策略）：

### 5.1 可立即创建的新文件

以下为第四批已交付，无需再创建：

1. ~~**`src/utils/canvasHelpers.js`**~~：已创建（第二批）
2. ~~**`src/utils/engineHelpers.js`**~~：已创建（第二批）
3. ~~**`pangu_core/rules/sentence_patterns.json`**~~：已创建（第二批）
4. ~~**`pangu_core/rules/punctuation_rules.json`**~~：已创建（第二批）
5. ~~**`src/utils/index.js`**~~：已创建（第四批，Barrel File）
6. ~~**`pangu_core/rules/character_rules.json`**~~：已创建（第四批）
7. ~~**`pangu_core/rules/plot_rules.json`**~~：已创建（第四批）

### 5.2 下一批可承接的零冲突任务

以下为第五批已交付，无需再创建：

1. ~~**`src/constants/agentTypes.js`**~~：已创建（第五批）
2. ~~**`src/constants/canvasNodeTypes.js`**~~：已创建（第五批）
3. ~~**`pangu_core/rules/world_rules.json`**~~：已创建（第五批）
4. ~~**`pangu_core/rules/style_rules.json`**~~：已创建（第五批）
5. ~~**`src/utils/qualityHelpers.js`**~~：已创建（第五批）
6. ~~**`src/utils/promptHelpers.js`**~~：已创建（第五批）
7. ~~**`docs/调研_后端模块化拆分方案.md`**~~：已创建（第五批）

### 5.3 第六批可承接的零冲突任务

如需继续配合，可承接以下任务（仍保持零冲突策略）：

1. **`src/constants/intentKeywords.js`**：意图识别关键词库（供 AgentOrchestrator 意图路由）
2. **`pangu_core/rules/taboo_rules.json`**：禁忌词/敏感词规则库
3. **`pangu_core/rules/genre_rules.json`**：流派规则库（玄幻/都市/历史/言情各流派专属规则）
4. **`pangu_core/rules/platform_rules.json`**：平台规则库（起点/番茄/晋江各平台规范）
5. **`src/utils/memoryHelpers.js`**：三层记忆系统（Working/Episodic/Semantic）前端辅助
6. **`src/utils/imitationHelpers.js`**：仿写功能前端辅助（风格匹配/参考选择）
7. **`src/utils/consistencyHelpers.js`**：一致性检查前端辅助（与 ConsistencyGraph 配套）
8. **`docs/调研_前端组件依赖关系图.md`**：完整的前端组件 import 关系图
9. **`docs/调研_PanguMemory使用指南.md`**：三层记忆系统的接入指南

### 5.4 需要确认后可执行的任务（涉及修改现有代码）

1. **EngineContext 启用**：在 main.jsx 包裹 SharedEngineProvider（2 行改动）
2. **QualityGate 接入规则文件**：修改 quality_gate.py 的 _step3_style 和 _step4_copyedit
3. **常量文件接入 AppFull.jsx**：删除 AppFull.jsx 的重复常量，改用 import

---

## 六、协同约定

为避免多 AI 协作冲突，建议遵循以下约定：

1. **修改前先声明**：任何 AI 在修改现有文件前，建议在协同文档中声明
2. **新文件零冲突**：创建新文件不会与其他 AI 冲突
3. **常量文件优先**：我创建的常量文件可直接引用，无需重复定义
4. **规则文件外部化**：QualityGate 规则已外部化，其他 AI 可直接编辑 JSON 文件扩展规则
5. **工具函数复用**：apiStream.js / storeHelpers.js / canvasHelpers.js / engineHelpers.js 可被任何组件引用

---

## 七、文件位置速查

```
d:\study\近思录\小说\盘古AI\
├── pangu_canvas_pro\
│   ├── src\
│   │   ├── constants\
│   │   │   ├── genres.js            [新]
│   │   │   ├── platforms.js         [新]
│   │   │   ├── writingStages.js     [新]
│   │   │   ├── agents.js            [新]
│   │   │   ├── agentTypes.js        [新，第五批，AgentType枚举镜像]
│   │   │   ├── canvasNodeTypes.js   [新，第五批，节点类型增强]
│   │   │   ├── api.js               [原有]
│   │   │   └── nodeTypes.js         [原有]
│   │   ├── utils\
│   │   │   ├── index.js             [新，第四批，Barrel File]
│   │   │   ├── apiStream.js         [新]
│   │   │   ├── storeHelpers.js      [新]
│   │   │   ├── canvasHelpers.js     [新]
│   │   │   ├── engineHelpers.js     [新]
│   │   │   ├── qualityHelpers.js    [新，第五批，QualityGate辅助]
│   │   │   ├── promptHelpers.js     [新，第五批，PromptBuilder辅助]
│   │   │   └── layout.js            [原有]
│   │   └── ...
│   └── docs\
│       ├── 深度调研报告_供优化AI参考.md    [前序]
│       ├── 调研_状态管理优化.md            [前序]
│       ├── 调研_业务功能完善.md            [前序]
│       ├── 调研_能力地图与依赖分析.md      [新，第三批]
│       ├── 资源使用指南.md                [新，第四批]
│       ├── 调研_后端模块化拆分方案.md      [新，第五批]
│       └── 协同优化报告_Trae侧.md          [本文件]
└── pangu_core\
    └── rules\
        ├── __init__.py              [新，已扩展至8个load函数]
        ├── ai_words.json            [新]
        ├── de_rules.json            [新]
        ├── sentence_patterns.json   [新]
        ├── punctuation_rules.json   [新]
        ├── character_rules.json     [新，第四批]
        ├── plot_rules.json          [新，第四批]
        ├── world_rules.json         [新，第五批，7类33条]
        └── style_rules.json         [新，第五批，14维40metrics]
```

---

## 八、总结

本次协同优化我采用了**零冲突策略**：

- **24 个新资源文件**已创建，涵盖前端常量（6）、前端工具（7，含 Barrel File）、后端规则（9）三个层面
- **6 份调研报告与文档**已输出，包括能力地图、资源使用指南、后端拆分方案
- **0 个现有文件**被修改，与其他 AI 的工作完全不冲突
- **6 个高优先级 BUG** 已在调研中发现并记录，供其他 AI 修复
- 所有新文件均可被其他 AI 直接引用，降低重复劳动

### 第五批新增的核心价值

1. **AgentType 枚举镜像**：前端 7 种 Agent 类型与后端 agent_orchestrator.py 同步，含能力标签和协作链
2. **节点类型增强**：10 种画布节点的图标/样式/状态色完整规范，CanvasPage 实现时直接引用
3. **33 条世界观规则**：覆盖物理/魔法/社会/科技/文化/地理/历史七大维度，供一致性检查
4. **14 维文风特征**：40 个 metrics 含 min/max/ideal 区间，4 种流派权重调整
5. **QualityGate 5步辅助**：前端展示层完整支持，含评分等级/趋势分析/问题分组
6. **PromptBuilder 17层辅助**：W0-W5 阶段预设+token 估算+层切换，可视化 Prompt 配置
7. **后端拆分方案**：main.py 5880 行拆分为 14 个路由模块，含优先级和风险缓解

### 五批工作的累计成果

| 维度 | 第一批 | 第二批 | 第三批 | 第四批 | 第五批 | 合计 |
|------|--------|--------|--------|--------|--------|------|
| 前端常量 | 4 | 0 | 0 | 0 | 2 | 6 |
| 前端工具 | 2 | 2 | 0 | 1 | 2 | 7 |
| 后端规则 | 2 | 2 | 0 | 2 | 2 | 8 |
| 后端加载器 | 1 | 0 | 0 | 0 | 0 | 1（已扩展至8函数） |
| 调研文档 | 0 | 0 | 1 | 1 | 1 | 3 |
| 综合报告 | 0 | 0 | 0 | 0 | 0 | 1（本文件） |
| **小计** | **9** | **4** | **1** | **4** | **6** | **24** |

### 三批调研的核心价值

最新完成的 `调研_能力地图与依赖分析.md` + `资源使用指南.md` + `调研_后端模块化拆分方案.md` 提供：

1. **pangu_core 112 个模块**的完整清单和成熟度评估
2. **main.py 126 个端点**的分类速查和状态标注
3. **前端 27 处裸 fetch** 的精确位置清单
4. **6 个高优先级 BUG** 的详细描述（2处注册BUG + 1处路径重复 + 4处函数名重复）
5. **20% 未接入前端的潜力模块**清单
6. **8 组功能重叠模块**的统一建议
7. **24 个资源的完整接入示例**和检查清单
8. **14 个路由模块的拆分方案**和优先级矩阵

其他 AI 可根据自身任务进度，选择性地接入我创建的资源。如需我继续配合，请告知具体需求。

---

> 报告结束。如有疑问或需要进一步配合，请通过项目协同渠道联系。
