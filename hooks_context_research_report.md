# 盘古AI · 前端 Hooks & Context 全局状态管理调研报告

> **调研范围**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src` 下的 hooks、core、store、api、data、constants 目录及相关消费组件  
> **技术栈**: React 18 + Vite + Tailwind CSS + Zustand + React Context  
> **调研日期**: 2025-01-20  
> **调研人**: 前端功能逻辑调研专家  

---

## 目录

1. [全局架构总览](#1-全局架构总览)
2. [Zustand Store 层](#2-zustand-store-层)
3. [React Context 层](#3-react-context-层)
4. [自定义 Hooks 层](#4-自定义-hooks-层)
5. [API 客户端层](#5-api-客户端层)
6. [数据流与断裂点分析](#6-数据流与断裂点分析)
7. [功能冗余与缺失](#7-功能冗余与缺失)
8. [建议的前端数据模型](#8-建议的前端数据模型)
9. [结论与优先级建议](#9-结论与优先级建议)

---

## 1. 全局架构总览

### 1.1 状态管理分层

```
┌─────────────────────────────────────────────────────────────┐
│  表现层 (Pages / Components)                                  │
│  AppFull.jsx | WriterView.jsx | HomePanel.jsx | ...           │
├─────────────────────────────────────────────────────────────┤
│  引擎面板层 (Engine Panels)                                  │
│  19个引擎面板 via EngineRegistry + React.lazy               │
├─────────────────────────────────────────────────────────────┤
│  状态管理层 (State Management)                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Zustand      │  │ React Context│  │ Local State  │      │
│  │ 5 Stores     │  │ EngineContext│  │ AppFull.jsx  │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
├─────────────────────────────────────────────────────────────┤
│  逻辑复用层 (Hooks)                                          │
│  useEnginePanel | useWorkflowEngine | useTheme | useShortcuts│
├─────────────────────────────────────────────────────────────┤
│  API 层                                                      │
│  api/client.js (封装) + 直接 fetch (散落在 AppFull 中)      │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 状态管理矩阵

| 层级 | 文件/模块 | 管理范围 | 状态类型 | 持久化 |
|------|-----------|----------|----------|--------|
| 全局 Zustand | `store/useAgentStore.js` | Agent 选择、对话、调用 | 服务端同步 | ❌ |
| 全局 Zustand | `store/useBookStore.js` | 书库 1,635 本书、章节、世界观 | 服务端同步 | ❌ |
| 全局 Zustand | `store/useCanvasStore.js` | 画布节点、边、模式 | 客户端状态 | ❌ |
| 全局 Zustand | `store/useProjectStore.js` | 项目 CRUD、章节列表 | 服务端同步 | ❌ |
| 全局 Zustand | `store/useWriterStore.js` | 写作流水线、生成状态 | 服务端同步 | ❌ |
| 全局 Context | `core/EngineContext.jsx` | 跨引擎面板结果共享 | 内存状态 | ❌ |
| 单例注册表 | `core/EngineRegistry.js` | 19 个引擎面板元数据 | 静态配置 | N/A |
| 局部 State | `AppFull.jsx` | projects/writingContent/agent 等 | 混合 | localStorage(部分) |
| 局部 State | `HomePanel.jsx` | 本地写作统计、连续打卡 | 本地状态 | ✅ localStorage |
| 局部 State | `LibraryPanel.jsx` | 搜索过滤（mock 数据） | 纯本地 | ❌ |

---

## 2. Zustand Store 层

### 2.1 useAgentStore.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\store\useAgentStore.js`

#### 功能描述
管理 AI Agent 的选型、配置、对话历史与调用。内置 5 个固定 Agent（架构师/写作助手/编辑/守护者/风格顾问），同时支持通用对话和 v2 统一网关。

#### 数据输入（State）
| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `selectedAgent` | `object \| null` | `null` | 当前选中的 Agent |
| `agents` | `array` | 5 个硬编码 | 固定 Agent 列表，不可扩展 |
| `genre` | `string` | `'xuanhuan'` | 写作题材 |
| `platform` | `string` | `'qimao'` | 目标平台 |
| `chapterCount` | `number` | `20` | 目标章节数 |
| `targetWordCount` | `number` | `100000` | 目标字数 |
| `isLoading` | `boolean` | `false` | 加载态 |
| `result` | `any` | `null` | 最新调用结果 |
| `error` | `string \| null` | `null` | 错误信息 |
| `history` | `array` | `[]` | 调用历史（保留 50 条） |
| `conversationHistory` | `array` | `[]` | 通用对话历史（保留 40 条） |

#### 数据输出（Actions / API 调用）
| Action | 端点 | 方法 | 请求体 |
|--------|------|------|--------|
| `callAgent` | `API_ENDPOINTS.AGENT_ORCHESTRATE` | POST | `{message, agent_type, context}` |
| `chat` | `API_ENDPOINTS.AGENT_CHAT` | POST | `{message, history}` |
| `queryV2` | `API_ENDPOINTS.AGENT_V2_QUERY` | POST | `{task_type, project_id, payload}` |
| `fetchModels` | `API_ENDPOINTS.AGENT_MODELS` | GET | — |

#### 关键交互
- `selectAgent(agent)` → 切换 Agent，触发 UI 重渲染
- `callAgent(input)` → 异步调用，更新 `result`/`history`/`isLoading`
- `chat(message)` → 维护 `conversationHistory` 上下文，支持 20 条历史回传

#### 问题识别
- **数据流断裂**: `agents` 数组硬编码在前端，无法从后端动态加载或自定义配置。
- **历史未持久化**: `history` 和 `conversationHistory` 仅在内存中，刷新页面即丢失。
- **与 AppFull 冗余**: `AppFull.jsx` 中也独立维护了一套 `agentInput`/`agentOutput`/`agentLoading`/`agentHistory`（`line 65-72`），两套状态未打通。

---

### 2.2 useBookStore.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\store\useBookStore.js`

#### 功能描述
书库模块的核心状态管理。负责加载 1,635 本书的列表、选中书籍的章节列表、章节内容、以及世界观设定（角色/地点/关系/事件）。

#### 数据输入（State）
| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `books` | `array` | `[]` | 书库书籍列表（1,635 本） |
| `selectedBook` | `object \| null` | `null` | 当前选中的书 |
| `chapters` | `array` | `[]` | 当前书的章节列表 |
| `currentChapter` | `object \| null` | `null` | 当前打开的章节内容 |
| `worldCodex` | `object` | `{characters, locations, relationships, events}` | 世界观百科 |
| `worldCodexLoading` | `boolean` | `false` | 世界观加载态 |
| `worldCodexTab` | `string` | `'characters'` | 当前百科 Tab |

#### 数据输出（Actions / API 调用）
| Action | 端点 | 说明 |
|--------|------|------|
| `loadBooks` | `API_ENDPOINTS.STYLE_BOOKS` | 加载书库列表 |
| `selectBook` | — | 同步调用 `loadChapters` + `loadWorldCodex` |
| `loadChapters` | `/api/style-reference/{bookId}/chapters` | 章节列表 |
| `loadChapterContent` | `/api/style-reference/{bookId}/chapter/{chapterId}` | 单章内容 |
| `loadWorldCodex` | `/api/style-reference/{bookId}/world-codex` | 世界观数据 |

#### 关键交互
- `selectBook` 是级联加载：选书 → 自动拉章节 + 世界观，保证数据一致性。
- `worldCodexTab` 是纯 UI 状态，用于面板内切换 Tab。

#### 问题识别
- **与 LibraryPanel 断裂**: `LibraryPanel.jsx`（`line 18-22`）完全使用硬编码的 `mockBooks = [{id:1, title:'仙逆'}, ...]`，**未调用 `useBookStore.loadBooks()`**。这意味着 1,635 本书的数据从未被前端消费，书库是"死数据"。
- **缓存缺失**: 已加载的书籍/章节内容未做缓存，反复切换会重复请求。
- **搜索能力缺失**: 1,635 本书的本地搜索/过滤逻辑未实现，前端无法高效处理大批量数据。

---

### 2.3 useCanvasStore.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\store\useCanvasStore.js`

#### 功能描述
画布（思维导图/故事板）的状态管理，维护节点、连线、画布模式，以及从书库提取结构的能力。

#### 数据输入（State）
| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `nodes` | `array` | `[]` | React Flow 节点数据 |
| `edges` | `array` | `[]` | React Flow 连线数据 |
| `canvasMode` | `string` | `'mind'` | 画布模式（mind/imitate） |
| `imitateMode` | `string` | `'free'` | 仿写模式（free/factory） |
| `factoryStep` | `number` | `1` | 工厂模式步骤 |
| `extractingStructure` | `boolean` | `false` | 结构提取中 |
| `structureData` | `object \| null` | `null` | 提取的原始结构数据 |

#### 数据输出（Actions）
| Action | 说明 |
|--------|------|
| `extractStructure(bookId, layer)` | 调用 API 提取书籍结构，自动填充 `nodes`/`edges` |
| `addNode(type, position)` | 本地添加节点，生成 `node_${Date.now()}` ID |
| `resetCanvas` | 清空节点和边 |

#### 问题识别
- **节点 ID 生成不稳健**: 使用 `Date.now()` 在快速连点时可能产生重复 ID。
- **与 BookStore 关联弱**: `extractStructure` 依赖 `bookId`，但 `selectedBook` 在 `useBookStore` 中，两者无自动关联。用户需要在 Canvas 中手动再次选择书籍。
- **无撤销/重做**: 画布状态变更无历史栈，误操作不可恢复。

---

### 2.4 useProjectStore.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\store\useProjectStore.js`

#### 功能描述
用户创作项目的 CRUD 管理。与书库（参考书籍）是不同概念，这里管理的是"用户自己写的小说项目"。

#### 数据输入（State）
| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `projects` | `array` | `[]` | 用户项目列表 |
| `currentProject` | `object \| null` | `null` | 当前项目详情 |
| `projectChapters` | `array` | `[]` | 当前项目的章节列表 |
| `loading` | `boolean` | `false` | 加载态 |

#### 数据输出（Actions / API）
| Action | 端点 | 方法 |
|--------|------|------|
| `loadProjects` | `/api/projects` | GET |
| `createProject` | `/api/projects` | POST |
| `selectProject` | `/api/projects/{projectId}` | GET → 级联 `loadProjectChapters` |
| `loadProjectChapters` | `/api/projects/{projectId}/chapters` | GET |
| `deleteProject` | `/api/projects/{projectId}` | DELETE |

#### 问题识别
- **与 AppFull 严重冗余**: `AppFull.jsx`（`line 63-65`）自己用 `useState` 维护了 `projects`/`selectedProjectId`/`currentProject`，并且自己实现了 `loadProjects`/`createProject`/`loadProjectData`。两套逻辑并存，数据不同步风险极高。
- **无乐观更新**: `createProject` 成功后重新全量 `loadProjects`，等待时间长。
- **项目搜索/过滤缺失**: 无前端搜索能力。

---

### 2.5 useWriterStore.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\store\useWriterStore.js`

#### 功能描述
写作流水线的状态管理，封装生成请求和流水线状态查询。

#### 数据输入（State）
| 字段 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `writingLoading` | `boolean` | `false` | 生成中 |
| `writingResult` | `any` | `null` | 生成结果 |
| `currentStage` | `string` | `'W2'` | 当前阶段（W0-W5） |
| `pipelineStatus` | `object \| null` | `null` | 流水线状态快照 |

#### 数据输出（Actions / API）
| Action | 端点 | 说明 |
|--------|------|------|
| `generateWithPipeline` | `/api/pipeline/generate` | 触发生成 |
| `loadPipelineStatus` | `/api/pipeline/status` | 轮询状态 |

#### 问题识别
- **与 AppFull 冗余**: `AppFull.jsx`（`line 77-79`）独立维护 `writingContent`/`writingLoading`/`writingResult`/`workflowStage`/`workflowResults`/`workflowLoading`，与 `useWriterStore` 完全重叠。
- **无轮询机制**: `loadPipelineStatus` 暴露为 action，但无自动轮询封装，需要调用方自行实现 `setInterval`。

---

## 3. React Context 层

### 3.1 EngineContext.jsx (SharedEngineProvider)

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\core\EngineContext.jsx`

#### 功能描述
解决"19 个引擎面板结果互相隔离"的问题。借鉴 Redux 模式，提供跨面板的数据共享能力。例如 `QualityPanel` 的评分结果可以被 `PromptOptimizerPanel` 自动引用。

#### 数据模型（Reducer State）
```js
state = {
  [engineId]: {
    result: any,      // 引擎执行结果
    timestamp: number,// 写入时间戳
    chapterNum: number// 关联章节号
  }
}
```

#### 接口
| 方法 | 说明 |
|------|------|
| `setEngineResult(engineId, result, chapterNum)` | 写入引擎结果 |
| `clearAll()` | 清空所有共享数据 |
| `clearEngine(engineId)` | 删除单个引擎数据 |
| `useSharedEngineData(engineId?)` | Hook：订阅特定引擎或获取全部结果 |

#### 使用位置
- `SharedEngineProvider` 包裹 `WriterView`（`line 138`）
- 19 个引擎面板理论上都可通过 `useSharedEngineData()` 读写共享数据

#### 问题识别
- **实际使用率存疑**: 调研中未在任何引擎面板组件内发现对 `useSharedEngineData` 的引用。跨面板数据共享可能只是"设计预留"，尚未真正落地。
- **无持久化**: 刷新页面后所有引擎结果丢失，需要重新执行。
- **无类型安全**: 共享数据为 `any` 类型，没有 schema 校验，面板间契约靠口头约定。

---

### 3.2 EngineRegistry.js (引擎注册中心)

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\core\EngineRegistry.js`

#### 功能描述
前端插件系统。借鉴 VS Code Extension API，将 19 个引擎面板从 `WriterView` 的硬编码 `if/else` 中解放出来，改为注册表驱动。

#### 核心 API
| 方法 | 说明 |
|------|------|
| `registerCategory(id, name, order)` | 注册分类（质量管控/写作增强/叙事结构...） |
| `register(config)` | 注册单个引擎面板 |
| `registerAll(configs)` | 批量注册 |
| `get(id)` | 获取单个引擎 |
| `getAll()` | 获取全部（按分类排序） |
| `getByCategory()` | 按分类分组 |
| `getCategories()` | 获取所有分类 |

#### 注册元数据结构
```js
{
  id: 'quality',
  name: '质量评审',
  icon: Shield,           // Lucide 组件
  component: QualityPanel, // React.lazy 动态导入
  category: 'quality',
  description: '9维度评分+黑名单+平台硬门'
}
```

#### 问题识别
- **注册时机**: `registerEngines.js` 在 `WriterView` 中通过副作用导入（`import '../core/registerEngines.js'`），这意味着每次 `WriterView` 重新挂载都会重新注册，虽然 Map 的 `set` 操作是幂等的，但不够优雅。
- **无动态卸载**: 引擎一旦注册无法注销，不适合未来可能的"按需加载插件"需求。
- **分类与引擎的耦合**: `categoryName` 在注册时通过 `registerCategory` 解析并固化，后续修改分类名需要重新注册所有引擎。

---

## 4. 自定义 Hooks 层

### 4.1 useEnginePanel.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\hooks\useEnginePanel.js`

#### 功能描述
19 个引擎面板的通用 Hook。将每个面板中重复的 `loading/error/result` 三态管理、API 调用、Toast 通知提取为单一可复用 Hook。

#### 接口
```js
const { result, loading, error, run, runGet, reset } = useEnginePanel(endpoint, options)
```

| 参数 | 说明 |
|------|------|
| `endpoint` | API 端点路径（如 `/api/engine/quality/judge`） |
| `options.toast` | Toast 通知函数 |
| `options.defaultBody` | 默认请求体 |
| `options.beforeRun` | 请求前 Hook（可修改 body） |
| `options.onSuccess` | 成功回调 |
| `options.onError` | 错误回调 |

#### 关键交互
- 使用 `useState` 管理 `result`/`loading`/`error`（局部状态，非全局）。
- 使用 `api.post` / `api.get` 发送请求（通过 `api/client.js` 封装）。
- 支持 `run` (POST) 和 `runGet` (GET) 两种模式。

#### 问题识别
- **与 EngineContext 断层**: `useEnginePanel` 的结果仅保存在局部 `useState` 中，不会自动写入 `EngineContext`。如果面板 A 用 `useEnginePanel` 调用，面板 B 无法通过 `useSharedEngineData` 读取结果——两者没有桥接。
- **建议**: 在 `useEnginePanel` 的 `onSuccess` 中自动调用 `setEngineResult`，实现"执行即共享"。

---

### 4.2 useWorkflowEngine.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\hooks\useWorkflowEngine.js`

#### 功能描述
工作流引擎的核心逻辑，负责画布节点的拓扑排序、Prompt 构建、节点执行和工作流编排。这是盘古画布最核心的业务逻辑 Hook。

#### 核心功能

**1. 拓扑排序** (`topologicalSort`)
- 根据 `edges`（source→target）构建 DAG
- 检测循环依赖，存在环则抛出错误

**2. Prompt 构建** (`buildNodePrompt`)
- 收集节点的前置输入（`data` 类型边）
- 收集引用设定（`reference` 类型边）
- 自动注入"盘古小说创作要求"：按节点类型（character/scene/chapter/plot 等）生成不同的指令模板
- 注入大五人格/世界观/冲突/受众等元数据

**3. 节点执行** (`executeNode`)
- 构建 Prompt → 调用 `API_ENDPOINTS.GENERATE` → 返回模型输出
- 失败时自动回退到 `mockExecute`（模拟输出）

**4. 工作流执行** (`runWorkflow`)
- 按拓扑序逐个执行节点
- 提供回调：`onNodeStart`/`onNodeComplete`/`onNodeError`/`onLog`
- 支持 `AbortController` 取消

#### 数据流
```
nodes + edges
  → topologicalSort (确定执行顺序)
  → 对每个 executable 节点:
    → buildNodePrompt (收集前置输入 + 引用设定 + 盘古上下文)
    → fetch /api/generate (或 mockExecute 回退)
    → nodeOutputs[nodeId] = result.output
  → 返回所有 outputs
```

#### 问题识别
- **Mock 回退是双刃剑**: `executeNode` 在 API 失败时静默使用 `mockExecute`（`line 273-276`），用户无法区分"真实 AI 生成"和"模拟占位文本"。这会导致用户以为系统在正常工作，实际上一直是假数据。
- **缺乏节点级配置**: `modelConfig`（apiKey/baseUrl/model/temperature）在工作流级别统一传入，无法针对单个节点配置不同模型或参数。
- **费用/Token 预估缺失**: 执行前没有计算总 Token 预估，用户可能发起昂贵的全工作流执行而不知情。
- **Prompt 模板硬编码**: 各类节点的生成指令（character/scene/chapter 等）直接写死在 Hook 中，难以热更新或用户自定义。

---

### 4.3 useTheme.jsx

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\hooks\useTheme.jsx`

#### 功能描述
主题管理 Context。支持 dark / light / sepia 三种模式，通过 CSS 自定义属性注入到 `document.documentElement`。

#### 数据模型
```js
THEMES = {
  dark: { '--pangu-app-bg': '#120d1a', '--pangu-gold': '#d4af37', ... },
  light: { '--pangu-app-bg': '#f5f2f0', '--pangu-gold': '#b8920b', ... },
  sepia: { '--pangu-app-bg': '#f4ecd8', '--pangu-gold': '#8b6914', ... }
}
```

#### 问题识别
- **与 Tailwind 的冲突**: 使用 CSS 变量注入，但项目同时依赖 Tailwind CSS。实际组件中可能同时出现 `className="bg-gray-900"` 和 `style={{ background: 'var(--pangu-bg)' }}` 的混合使用，维护成本高。
- **主题变量未全覆盖**: 仅定义了约 15 个 CSS 变量，无法覆盖所有 UI 场景，浅色/sepia 主题在部分组件上可能出现未定义回退。

---

### 4.4 useShortcuts.jsx

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\hooks\useShortcuts.jsx`

#### 功能描述
全局键盘快捷键管理。默认 7 个快捷键，支持外部传入 handlers。

#### 默认快捷键
| 快捷键 | 功能 |
|--------|------|
| Ctrl+S | 保存草稿 |
| Ctrl+B | 生成初稿 |
| Ctrl+P | AI 评审 |
| Ctrl+K | 全文搜索 |
| Ctrl+E | 导出当前章 |
| Ctrl+Shift+E | 导出全书 |
| Shift+? | 快捷键帮助 |

#### 问题识别
- **与 AppFull 快捷键冲突**: `AppFull.jsx`（`line 101-119`）也注册了全局 `Ctrl+K`（命令面板）和 `Ctrl+1~7`（Tab 切换）。两个监听器同时存在，需要确认事件优先级。
- **快捷键绑定不可配置**: 默认快捷键写死在 `DEFAULT_SHORTCUTS` 数组中，用户无法自定义。
- **部分快捷键未实现**: `Ctrl+S` 的 `saveDraft` handler 在 `AppFull` 中未绑定到实际的保存逻辑，可能是个空操作。

---

## 5. API 客户端层

### 5.1 api/client.js

**路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\api\client.js`

#### 功能描述
统一 API 客户端，封装 `fetch`，提供超时控制、错误统一处理、AbortController 支持。

#### 核心能力
| 能力 | 实现 |
|------|------|
| 基础 URL 拼接 | `url.startsWith('http') ? url : \`${API_BASE_URL}${url}\`` |
| 超时控制 | `AbortController` + `setTimeout` |
| 错误类 | `ApiError` 继承 `Error`，含 `status`/`data` |
| 便捷方法 | `api.get` / `api.post` / `api.put` / `api.delete` |
| 204 处理 | 自动返回 `null` |

#### 问题识别
- **基础 URL 为空**: `API_BASE_URL = ''`（`constants/api.js line 1`），意味着所有请求发到当前域名根路径。这要求前端与后端同域部署，或开发时通过 Vite proxy 转发。
- **请求拦截器缺失**: 无统一添加 token/auth header 的机制，如果未来需要登录态需要每个请求手动处理。
- **无请求去重/缓存**: 相同请求会重复发送，没有 React Query / SWR 的 stale-while-revalidate 能力。
- **与 AppFull 的 fetch 混用**: `AppFull.jsx` 中大量使用裸 `fetch('/api/...')`，未使用 `api/client.js`，导致错误处理不一致、无超时控制。

---

## 6. 数据流与断裂点分析

### 6.1 数据流全景图

```
                        ┌────────────────────┐
                        │   后端 API (同域)    │
                        └─────────┬──────────┘
                                  │
        ┌─────────────────────────┼─────────────────────────┐
        │                         │                         │
        ▼                         ▼                         ▼
 ┌─────────────┐          ┌──────────────┐          ┌──────────────┐
 │ api/client  │          │ 裸 fetch     │          │ 直接 fetch   │
 │ (useEngine  │          │ (AppFull.jsx)│          │ (useWorkflow │
 │ Panel 使用) │          │              │          │ Engine 使用) │
 └──────┬──────┘          └──────┬───────┘          └──────┬───────┘
        │                        │                        │
        ▼                        ▼                        ▼
 ┌─────────────┐          ┌──────────────┐          ┌──────────────┐
 │ 5 个 Zustand│          │ AppFull 局部  │          │ 局部 state   │
 │ Stores      │          │ useState      │          │ (Hooks)      │
 └──────┬──────┘          └──────┬───────┘          └──────┬───────┘
        │                        │                        │
        │    ┌───────────────────┘                        │
        │    │                                              │
        ▼    ▼                                              ▼
 ┌──────────────────────────────────────────────────────────────────┐
 │                         组件消费层                                  │
 │  HomePanel │ LibraryPanel │ WriterView │ 19 引擎面板 │ ...        │
 └──────────────────────────────────────────────────────────────────┘
```

### 6.2 识别到的数据流断裂点

#### 断裂点 1: LibraryPanel 完全使用 Mock 数据（严重）
- **位置**: `src/components/LibraryPanel.jsx:18-22`
- **问题**: `const mockBooks = [{id: 1, title: '仙逆'}, {id: 2, title: '三体'}, ...]` 仅有 3 条硬编码数据，**完全没有调用 `useBookStore.loadBooks()`**。
- **影响**: 1,635 本书的数据虽然在 `useBookStore` 中定义了加载逻辑，但书库 UI 从未消费。用户看到的永远只有 3 本假书。
- **修复**: `LibraryPanel` 应接入 `useBookStore`，在挂载时调用 `loadBooks`，并展示真实的 `books` 数组。

#### 断裂点 2: AppFull 与 Zustand Stores 双重管理（严重）
- **位置**: `AppFull.jsx:63-89` vs `store/useProjectStore.js` / `useAgentStore.js` / `useWriterStore.js`
- **问题**: `AppFull` 用 `useState` 自己管理了 `projects`/`currentProject`/`agentInput`/`agentOutput`/`writingContent`/`writingResult`/`workflowStage`/`workflowResults` 等状态，与 3 个 Zustand Store 的职责完全重叠。
- **影响**: 数据不同步风险。例如 `AppFull` 创建项目后只更新自己的 `projects` state，但 `useProjectStore` 的 `projects` 仍然是旧数据。其他消费 `useProjectStore` 的组件会读到脏数据。
- **修复**: `AppFull` 应统一使用 Zustand Stores，移除所有冗余的 `useState`。

#### 断裂点 3: 裸 fetch 与 api/client 混用（中等）
- **位置**: `AppFull.jsx` 中大量使用 `fetch('/api/...')`（如 `line 123`, `line 172`, `line 204` 等），而 `useEnginePanel` 使用 `api/client.js`。
- **问题**: 错误处理不统一（`AppFull` 中部分 catch 只有 `console.error`，`api/client` 会抛出 `ApiError`）；超时控制缺失；未来如果要加 auth header 需要改两处。
- **修复**: `AppFull` 中的所有 `fetch` 替换为 `api.post`/`api.get`。

#### 断裂点 4: EngineContext 与 useEnginePanel 未桥接（中等）
- **位置**: `src/hooks/useEnginePanel.js` vs `src/core/EngineContext.jsx`
- **问题**: `useEnginePanel` 的 `result` 保存在局部 `useState` 中，`EngineContext` 的 `setEngineResult` 从未被调用。跨面板数据共享只是设计预留，未实际工作。
- **修复**: 在 `useEnginePanel` 的 `onSuccess` 回调中自动调用 `setEngineResult(engineId, result)`。

#### 断裂点 5: Canvas 与 BookStore 无关联（轻微）
- **位置**: `src/store/useCanvasStore.js` vs `src/store/useBookStore.js`
- **问题**: `extractStructure` 需要 `bookId`，但用户已经在 `BookStore` 中选了一本书。两个 Store 之间没有订阅关系，用户需要在 Canvas 中重新选择/输入 bookId。
- **修复**: `useCanvasStore` 增加 `extractStructureFromSelectedBook()` action，自动读取 `useBookStore.selectedBook.id`。

#### 断裂点 6: 快捷键系统冲突（轻微）
- **位置**: `useShortcuts.jsx` vs `AppFull.jsx:101-119`
- **问题**: 两套快捷键监听同时挂在 `window` 上，`AppFull` 的 `Ctrl+K`（命令面板）和 `useShortcuts` 的 `Ctrl+K`（全文搜索）冲突。
- **修复**: 统一到一个快捷键管理器，或明确优先级。

---

## 7. 功能冗余与缺失

### 7.1 功能冗余清单

| 冗余项 | 位置 A | 位置 B | 建议 |
|--------|--------|--------|------|
| 项目列表 | `AppFull.jsx:63` useState | `useProjectStore` | 移除 AppFull 的 state，统一用 Store |
| 项目加载 | `AppFull.jsx:121-136` | `useProjectStore.loadProjects` | 统一用 Store action |
| 项目创建 | `AppFull.jsx:170-187` | `useProjectStore.createProject` | 统一用 Store action |
| Agent 调用 | `AppFull.jsx:189-224` | `useAgentStore.callAgent` | 统一用 Store action |
| 写作生成 | `AppFull.jsx:226-254` | `useWriterStore.generateWithPipeline` | 统一用 Store action |
| 流水线状态 | `AppFull.jsx:86-88` | `useWriterStore` | 统一用 Store |
| 写作内容 | `AppFull.jsx:77` | `WriterPanel` 局部 + 可能的 Store | 需要明确唯一数据源 |
| 统计/打卡 | `HomePanel.jsx` localStorage | 可能的后端统计 | 当前个人使用 OK，但数据孤岛 |

### 7.2 功能缺失清单

| 缺失项 | 影响 | 优先级 |
|--------|------|--------|
| **全局错误边界** | 任何组件崩溃会导致整个应用白屏 | P0 |
| **请求去重/缓存** | 重复切换 Tab 会重复请求相同数据 | P1 |
| **离线能力 / PWA** | 个人使用场景，断网时无法工作 | P2 |
| **Undo/Redo（画布）** | 误删节点不可恢复 | P1 |
| **批量操作** | 1,635 本书需要批量导入/导出/删除 | P2 |
| **数据导出（前端）** | 项目/章节/画布的 JSON/Word 导出 | P1 |
| **搜索索引（书库）** | 1,635 本书的前端全文检索 | P1 |
| **自动保存** | 写作内容仅在手动 Ctrl+S 时保存，意外关闭丢失 | P0 |
| **Token 费用估算** | 工作流执行前不知道会消耗多少 Token | P2 |
| **实时协作（可选）** | 个人使用不要求，但多设备同步需要 | P3 |
| **主题自定义** | 只能切换 dark/light/sepia，无法微调 | P3 |
| **引擎结果持久化** | `EngineContext` 刷新即丢 | P2 |
| **快捷键自定义** | 固定 7 个快捷键，无法修改 | P3 |
| **请求重试机制** | 网络抖动时直接报错，无自动重试 | P2 |
| **数据预加载** | 首页加载时未预加载书库/项目数据，点击 Tab 才请求 | P2 |

---

## 8. 建议的前端数据模型（State Shape）

### 8.1 设计原则

1. **单一数据源**: 每个领域状态只有一个 Store 管理，AppFull 只做"胶水"，不做状态容器。
2. **分片存储**: 按领域拆分 Slice，避免一个巨型 Store。
3. **服务端状态与客户端状态分离**: 服务端状态用 Zustand + 持久化缓存；纯 UI 状态用局部 `useState`。
4. **规范化（Normalization）**: 书库 1,635 本书必须做 ID 索引，避免 O(n) 查找。

### 8.2 建议的 State Shape

```typescript
// ============================================================
// 全局 State 结构（建议）
// ============================================================

interface RootState {
  // ── 用户项目（自己的创作）──
  project: {
    ids: string[];                    // 所有项目 ID 数组
    entities: Record<string, Project>;// 以 ID 为键的映射
    currentId: string | null;       // 当前项目
    chapters: {
      ids: string[];
      entities: Record<string, Chapter>;
      activeId: string | null;
    };
    loading: boolean;
    error: string | null;
  };

  // ── 书库（参考书籍，1,635 本）──
  library: {
    ids: string[];                  // 书籍 ID 数组
    entities: Record<string, Book>; // 规范化映射
    selectedBookId: string | null;
    filters: {
      genre: string | null;
      query: string;
      sortBy: 'title' | 'author' | 'progress';
    };
    pagination: {
      page: number;
      pageSize: number;
      total: number;
    };
    loading: boolean;
    error: string | null;
  };

  // ── 画布（故事板/思维导图）──
  canvas: {
    nodes: Node[];
    edges: Edge[];
    mode: 'mind' | 'imitate' | 'factory';
    factoryStep: number;
    history: {
      past: CanvasSnapshot[];
      future: CanvasSnapshot[];
    }; // 撤销/重做栈
    selectedNodeIds: string[];
  };

  // ── AI 引擎 / Agent ──
  engine: {
    registry: EngineRegistry;       // 静态配置，可扩展
    sharedResults: Record<string, EngineResult>; // 跨面板共享数据
    activePanelId: string | null;
    // 全局调用状态
    globalLoading: boolean;
    globalError: string | null;
  };

  // ── Agent 系统（多 Agent 协作）──
  agent: {
    availableAgents: Agent[];       // 从后端加载，可扩展
    selectedAgentId: string | null;
    conversation: {
      messages: Message[];
      maxHistory: number;           // 40
    };
    config: {
      genre: string;
      platform: string;
      chapterCount: number;
      targetWordCount: number;
    };
  };

  // ── 写作流水线（W0-W5）──
  pipeline: {
    currentStage: 'W0' | 'W1' | 'W2' | 'W3' | 'W4' | 'W5';
    status: PipelineStatus | null;
    results: PipelineResult[];
    // 轮询相关
    pollingInterval: number | null;
    isPolling: boolean;
  };

  // ── 用户设置与主题 ──
  settings: {
    theme: 'dark' | 'light' | 'sepia';
    dailyGoal: number;               // 默认 2000
    shortcuts: Record<string, ShortcutConfig>; // 可自定义快捷键
    editor: {
      fontSize: number;
      lineHeight: number;
      spellCheck: boolean;
      autoSave: boolean;
      autoSaveInterval: number;      // 秒
    };
  };

  // ── 本地统计（不上传，可选）──
  stats: {
    daily: Record<string, { words: number; minutes: number }>;
    streak: { count: number; lastDate: string };
  };
}

// ── 关键实体类型 ──
interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  coverUrl?: string;
  progress: number;       // 0-100
  totalChapters: number;
  worldCodex: WorldCodex; // 角色/地点/关系/事件
  isImported: boolean;    // 是否为用户导入
}

interface Chapter {
  id: string;
  bookId: string;         // 关联书库书籍或项目
  projectId?: string;     // 如果是用户创作章节
  chapterNum: number;
  title: string;
  content: string;
  wordCount: number;
  outline?: string;
  tags: string[];
  status: 'draft' | 'review' | 'published';
  createdAt: number;
  updatedAt: number;
}

interface Project {
  id: string;
  name: string;
  description: string;
  genre: string;
  platform: string;
  targetWordCount: number;
  currentWordCount: number;
  createdAt: number;
  updatedAt: number;
}

interface EngineResult {
  engineId: string;
  result: any;
  timestamp: number;
  chapterNum: number;
  projectId?: string;
}
```

### 8.3 迁移路线图

```
Phase 1（P0 - 数据一致性）
  ├─ 将 AppFull.jsx 中的所有状态管理迁移到对应的 Zustand Store
  ├─ 统一使用 api/client.js，禁止裸 fetch
  └─ LibraryPanel 接入 useBookStore

Phase 2（P1 - 体验优化）
  ├─ 实现书库规范化存储 + 前端搜索索引
  ├─ 添加画布 Undo/Redo（Command 模式）
  ├─ 写作台自动保存（防抖 + localStorage 备份）
  └─ 引擎结果桥接 EngineContext

Phase 3（P2 - 高级能力）
  ├─ 请求缓存层（类似 SWR 的 stale-while-revalidate）
  ├─ 流水线自动轮询封装
  ├─ Token 费用估算 UI
  └─ 数据导出（JSON/Markdown/Word）

Phase 4（P3 - 打磨）
  ├─ 快捷键自定义
  ├─ 主题微调器
  └─ PWA 离线支持
```

---

## 9. 结论与优先级建议

### 9.1 核心结论

1. **状态管理架构设计合理，但执行层面存在严重的"两层皮"问题**。Zustand Stores、React Context、EngineRegistry 的设计都有明确的分层意识，但 `AppFull.jsx` 作为根组件，却用大量 `useState` 自行管理了本应属于 Store 的状态，导致两套数据并行、互不感知。

2. **书库（1,635 本书）是当前最大的功能断裂点**。`useBookStore` 已经定义了完整的 API 映射，但 `LibraryPanel` 完全使用 mock 数据，前端从未真正加载书库。这是用户明确提出的"硬性要求"，必须优先修复。

3. **工作流引擎（useWorkflowEngine）是业务核心，但降级机制过于隐蔽**。Mock 回退在 API 不可用时静默生效，用户无法区分真实生成与模拟数据，容易产生"系统好用但总是不太对"的困惑。

4. **API 客户端封装存在，但未被全面采用**。`AppFull.jsx` 中大量裸 `fetch` 与 `api/client.js` 并存，错误处理和超时控制不一致。

5. **跨面板数据共享（EngineContext）是优秀的设计，但尚未落地**。需要在使用层面将 `useEnginePanel` 与 `EngineContext` 桥接起来。

### 9.2 优先级矩阵

| 优先级 | 事项 | 文件 | 影响面 |
|--------|------|------|--------|
| **P0 - 阻塞** | LibraryPanel 接入真实书库数据 | `LibraryPanel.jsx` + `useBookStore` | 用户核心需求 |
| **P0 - 阻塞** | 统一 AppFull 状态到 Zustand | `AppFull.jsx` + 3 个 Store | 数据一致性 |
| **P0 - 阻塞** | 写作台自动保存（localStorage 备份） | `WriterView.jsx` / `WriterPanel.jsx` | 数据防丢 |
| **P1 - 重要** | 统一使用 api/client.js | `AppFull.jsx` | 稳定性 |
| **P1 - 重要** | 桥接 useEnginePanel → EngineContext | `useEnginePanel.js` | 跨面板协作 |
| **P1 - 重要** | 书库前端搜索/过滤 | `useBookStore` + `LibraryPanel` | 1,635 本书的可用性 |
| **P1 - 重要** | 画布 Undo/Redo | `useCanvasStore` | 用户体验 |
| **P2 - 优化** | Mock 回退增加显式提示 | `useWorkflowEngine.js` | 透明度 |
| **P2 - 优化** | 流水线自动轮询封装 | `useWriterStore` | 易用性 |
| **P2 - 优化** | 请求缓存层 | `api/client.js` | 性能 |
| **P3 - 增强** | 快捷键自定义 | `useShortcuts.jsx` | 个性化 |
| **P3 - 增强** | PWA 离线支持 | 全局 | 多设备 |

---

> **附注**: 本调研仅关注前端逻辑，所有后端 API 假设按现有端点规范实现。如后端存在未实现端点，需另行对齐。
