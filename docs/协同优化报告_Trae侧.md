# 盘古画布 Pro · 协同优化报告（Trae AI 侧）

> 报告时间：2026-07-04（第三次更新）
> 报告人：Trae AI（GLM-5.2）
> 目的：告知其他优化 AI 我已完成的优化工作，避免冲突，协同推进
> 约束：本次优化**仅创建新文件**，未修改任何现有代码，零冲突风险

---

## 一、我做了什么

本次配合优化采用**零冲突策略**：只创建新的资源文件和工具函数，不修改任何现有代码。所有新文件均可被其他 AI 在改造时直接引用，降低重复劳动。

### 1.1 已创建文件清单（共 14 个）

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

### 1.2 已完成的调研报告（共 4 份）

| # | 文件路径 | 内容 |
|---|---------|------|
| 1 | `docs/深度调研报告_供优化AI参考.md` | 综合调研报告（九章节） |
| 2 | `docs/调研_状态管理优化.md` | 状态管理详细方案（含行号/代码/方案） |
| 3 | `docs/调研_业务功能完善.md` | 业务功能详细方案（含行号/代码/方案） |
| 4 | `docs/调研_能力地图与依赖分析.md` | **新** pangu_core模块 + main.py端点 + 前端依赖 完整地图 |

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

`pangu_core/rules/__init__.py` 已更新，新增两个加载函数：

- `load_sentence_patterns()`：加载重复句式规则，返回 dict
- `load_punctuation_rules()`：加载标点规则，返回 dict
- `__all__` 已同步更新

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

1. **`src/utils/canvasHelpers.js`**：画布节点操作辅助（addNode/updateNode/deleteNode/layoutNodes）
2. **`src/utils/engineHelpers.js`**：引擎面板通用辅助（callEngine/getEngineResult/cacheEngineResult）
3. **`pangu_core/rules/sentence_patterns.json`**：重复句式检测规则库
4. **`pangu_core/rules/punctuation_rules.json`**：标点符号规则库（半角全角/重复标点）
5. **`src/constants/nodeTypes.js` 补充**：为 9 种节点类型增加默认样式和图标映射

### 5.2 需要确认后可执行的任务（涉及修改现有代码）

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
│   │   │   ├── genres.js          [新]
│   │   │   ├── platforms.js       [新]
│   │   │   ├── writingStages.js   [新]
│   │   │   ├── agents.js          [新]
│   │   │   ├── api.js             [原有]
│   │   │   └── nodeTypes.js       [原有]
│   │   ├── utils\
│   │   │   ├── apiStream.js       [新]
│   │   │   ├── storeHelpers.js    [新]
│   │   │   ├── canvasHelpers.js   [新]
│   │   │   ├── engineHelpers.js   [新]
│   │   │   └── layout.js          [原有]
│   │   └── ...
│   └── docs\
│       ├── 深度调研报告_供优化AI参考.md  [前序]
│       ├── 调研_状态管理优化.md          [前序]
│       ├── 调研_业务功能完善.md          [前序]
│       ├── 调研_能力地图与依赖分析.md    [新，第三批]
│       └── 协同优化报告_Trae侧.md        [本文件]
└── pangu_core\
    └── rules\
        ├── __init__.py            [新，已扩展]
        ├── ai_words.json          [新]
        ├── de_rules.json          [新]
        ├── sentence_patterns.json [新]
        └── punctuation_rules.json [新]
```

---

## 八、总结

本次协同优化我采用了**零冲突策略**：

- **13 个新资源文件**已创建，涵盖前端常量（4）、前端工具（4）、后端规则（5）三个层面
- **4 份调研报告**已输出，包括最新的能力地图与依赖分析
- **0 个现有文件**被修改，与其他 AI 的工作完全不冲突
- **6 个高优先级 BUG** 已在调研中发现并记录，供其他 AI 修复
- 所有新文件均可被其他 AI 直接引用，降低重复劳动

### 第三批调研的核心价值

最新完成的 `调研_能力地图与依赖分析.md` 提供：

1. **pangu_core 112 个模块**的完整清单和成熟度评估
2. **main.py 126 个端点**的分类速查和状态标注
3. **前端 27 处裸 fetch** 的精确位置清单
4. **6 个高优先级 BUG** 的详细描述（2处注册BUG + 1处路径重复 + 4处函数名重复）
5. **20% 未接入前端的潜力模块**清单
6. **8 组功能重叠模块**的统一建议

其他 AI 可根据自身任务进度，选择性地接入我创建的资源。如需我继续配合，请告知具体需求。

---

> 报告结束。如有疑问或需要进一步配合，请通过项目协同渠道联系。
