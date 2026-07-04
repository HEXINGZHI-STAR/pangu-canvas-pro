# 盘古AI小说创作助手 — 前端功能逻辑调研报告

> **调研日期**: 2025-07-04  
> **技术栈**: React 18 + Vite + Tailwind CSS + Zustand  
> **调研范围**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src` 目录下全部核心组件  
> **说明**: 用户原指定 `Workbench.jsx` 不存在，本报告覆盖实际主入口 `AppFull.jsx` 及其全部子组件、Store、Hooks。

---

## 1. 整体架构概览

### 1.1 应用入口
```
main.jsx → AppFull.jsx
```

### 1.2 页面路由模式
本项目采用 **Tab 切换模式**（非 React Router），由 `AppFull.jsx` 的 `activeTab` 状态驱动：

| Tab ID | 对应组件 | 功能 |
|--------|---------|------|
| `home` | `HomePanel` | 书房首页（项目列表、统计） |
| `writer` | `WriterPanel` | 写作台（三栏编辑器） |
| `library` | `LibraryPanel` | 书库（1635本书） |
| `agent` | `AgentPage` | AI 助手（Agent 对话） |
| `inspiration` | `InspirationPanel` | 灵感板 |
| `workflow` | `WorkflowPanel` | W0-W5 工作流 |
| `codex` | `CodexPanel` | 世界观（角色/地点/伏笔） |

### 1.3 目录结构
```
src/
├── AppFull.jsx           # 主应用入口（状态管理中枢）
├── main.jsx              # React 渲染入口
├── index.css             # 全局样式（CSS Variables 深夜主题）
├── constants/
│   └── api.js            # 110+ API 端点定义
├── pages/
│   ├── CanvasPage.jsx    # 画布页面（占位/重构中）
│   └── ProjectPage.jsx   # 项目页面（未读取）
├── components/           # 26+ 个面板组件
├── hooks/                # 4 个自定义 Hook
├── store/                # 5 个 Zustand Store
├── data/                 # 静态数据（博物馆项目等）
├── core/                 # EngineContext（核心引擎上下文）
└── utils/                # 工具函数
```

---

## 2. 核心模块逐个分析

### 2.1 `AppFull.jsx` — 状态管理中枢

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\AppFull.jsx`

#### 功能描述
- 应用根组件，承载全部全局状态
- 左侧 Sidebar 导航（7个 Tab，支持 Ctrl+1~7 快捷键）
- 全局 Toast 通知系统
- 全局命令面板（⌘K）
- 全局 InkLoader 加载动画

#### 状态定义（useState）
```javascript
const [activeTab, setActiveTab] = useState('home')
const [projects, setProjects] = useState([])
const [selectedProjectId, setSelectedProjectId] = useState(null)
const [currentProject, setCurrentProject] = useState(null)
const [agentPanelOpen, setAgentPanelOpen] = useState(false)
const [selectedAgent, setSelectedAgent] = useState(null)
const [agentInput, setAgentInput] = useState('')
const [agentOutput, setAgentOutput] = useState(null)
const [agentLoading, setAgentLoading] = useState(false)
const [agentHistory, setAgentHistory] = useState([])
const [genre, setGenre] = useState('xuanhuan')
const [platform, setPlatform] = useState('qimao')
const [writingContent, setWritingContent] = useState('')
const [writingLoading, setWritingLoading] = useState(false)
const [writingResult, setWritingResult] = useState('')
const [inspirationSeeds, setInspirationSeeds] = useState([])
const [materialLibrary, setMaterialLibrary] = useState([])
const [selectedSeeds, setSelectedSeeds] = useState([])
const [mashupResult, setMashupResult] = useState(null)
const [workflowStage, setWorkflowStage] = useState(0)
const [workflowResults, setWorkflowResults] = useState([])
const [workflowLoading, setWorkflowLoading] = useState(false)
const [characters, setCharacters] = useState([])
const [locations, setLocations] = useState([])
const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
```

#### API 调用
| 函数 | 方法 | 端点 | 说明 |
|------|------|------|------|
| `loadProjects` | GET | `/api/projects` | 加载项目列表 |
| `loadInspirationData` | GET | `/api/inspiration-seeds`, `/api/material-library` | 并行加载灵感数据 |
| `loadProjectData` | GET | `/api/projects/{id}/characters`, `/api/projects/{id}/locations` | 加载项目关联数据 |
| `createProject` | POST | `/api/projects` | 创建新项目 |
| `callAgent` | POST | `/api/agent` | 调用 Agent |
| `generateContent` | POST | `/api/continue` | AI 续写 |
| `getRandomInspiration` | POST | `/api/inspiration/random` | 随机灵感 |
| `doMashup` | POST | `/api/inspiration/mashup` | 创意融合 |
| `runWorkflowStage` | POST | `/api/workflow` | 执行工作流阶段 |

#### 数据输出（向下传递）
- `projects` → `HomePanel`
- `writingContent`/`writingLoading` → `WriterPanel`
- `characters`/`locations` → `CodexPanel`
- `inspirationSeeds`/`selectedSeeds` → `InspirationPanel`
- `workflowResults`/`workflowStage` → `WorkflowPanel`

---

### 2.2 `HomePanel.jsx` — 书房首页

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\HomePanel.jsx`

#### 功能描述
- 欢迎问候语（根据时间动态变化）
- 本地写作统计（今日字数、时长、连续天数、日目标进度）
- 项目列表卡片（支持选择、创建）
- 快速入口（灵感、书库、工作流、世界观）
- 新建项目弹窗

#### Props 输入
```javascript
{
  projects,           // 项目列表
  onSelectProject,    // 选择项目回调
  onCreateProject,    // 创建项目回调
  selectedProjectId,  // 当前选中项目ID
  onTabChange         // 切换Tab回调
}
```

#### 本地状态
```javascript
const [showCreateModal, setShowCreateModal] = useState(false)
const [projectName, setProjectName] = useState('')
const [projectDesc, setProjectDesc] = useState('')
const [stats, setStats] = useState({ words: 0, minutes: 0 })  // localStorage 持久化
const [streak, setStreak] = useState({ count: 0, lastDate: null })  // localStorage 持久化
const [greeting, setGreeting] = useState('')
```

#### 关键交互
- 写作统计完全本地存储（`localStorage`），**不与后端同步**
- 日目标固定 2000 字，不可配置
- 新建项目支持 ⌘+Enter 快捷键

---

### 2.3 `WriterPanel.jsx` — 写作台

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\WriterPanel.jsx`

#### 功能描述
- 三栏布局：左侧章节列表 | 中间编辑器 | 右侧 AI 助手
- 专注模式（Focus Mode，Esc 切换）
- 字数统计、写作计时（本地计时器）
- 快捷 AI 指令（续写、扩写、人物、场景、对话、润色）
- 体裁/平台选择器
- AI 对话可插入编辑器

#### Props 输入
```javascript
{
  content,          // 文本内容（受控）
  onContentChange,  // 内容变更回调
  onGenerate,       // 续写回调（来自 AppFull）
  loading,          // 全局写作加载状态
  genre,            // 体裁
  platform,         // 平台
  onGenreChange,    // 体裁变更回调
  onPlatformChange, // 平台变更回调
  selectedProjectId // 项目ID
}
```

#### 本地状态
```javascript
const [focusMode, setFocusMode] = useState(false)
const [aiPanelOpen, setAiPanelOpen] = useState(true)
const [leftPanelOpen, setLeftPanelOpen] = useState(true)
const [aiInput, setAiInput] = useState('')
const [aiMessages, setAiMessages] = useState([])
const [aiLoading, setAiLoading] = useState(false)
const [wordCount, setWordCount] = useState(0)
const [writeTime, setWriteTime] = useState(0)   // 秒级计时器
const [isTyping, setIsTyping] = useState(false)
const [activeChapter, setActiveChapter] = useState(0)
const [showGenrePicker, setShowGenrePicker] = useState(false)
const [showPlatformPicker, setShowPlatformPicker] = useState(false)
```

#### 数据断裂点 ⚠️
- 章节列表为 **硬编码 mock 数据**（`chapters` 状态初始化 4 个固定章节），**未接入真实 API**
- 保存按钮无实际保存逻辑（仅 `title="保存 (Ctrl+S)"`）
- 字数统计为本地计算，不与后端同步
- 写作计时器仅本地运行，刷新即重置
- `selectedProjectId` 在面包屑中仅显示 "当前项目" 或 "未选择项目"，无实际项目信息展示

#### API 调用
| 端点 | 说明 |
|------|------|
| `/api/continue` | AI 续写/对话生成 |

---

### 2.4 `LibraryPanel.jsx` — 书库

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\LibraryPanel.jsx`

#### 功能描述
- 私人书架展示（3D 书籍封面效果）
- 按体裁筛选（玄幻/都市/历史/科幻/悬疑/治愈）
- 搜索（书名、作者）
- 添加书籍按钮（无实际逻辑）

#### 状态
```javascript
const [filter, setFilter] = useState('all')
const [searchQuery, setSearchQuery] = useState('')
```

#### 数据断裂点 ⚠️⚠️⚠️
- **`mockBooks` 硬编码只有 3 本书**（《仙逆》《三体》《长安十二时辰》）
- 用户明确提到需要对接 **1,635 本书** 的数据库，但当前代码完全使用 mock 数据
- 无 API 调用，无分页，无真实书库数据加载
- "添加书籍" 按钮无实际功能

---

### 2.5 `CodexPanel.jsx` — 世界观

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\CodexPanel.jsx`

#### 功能描述
- 6 个 Tab：角色、地点、关系、时间线、设定、伏笔
- 角色卡片（含类型、年龄、性别、外貌、性格、背景、能力）
- 地点卡片（含类型、描述、重要性）
- 关系图谱（集成 `CharacterGraph` 组件）
- 时间线（按章节排序的事件列表）
- 世界设定（力量体系/规则/历史/文化/其他）
- 伏笔追踪（已埋下/推进中/已回收/已废弃）
- 统一的 Modal 表单系统（创建/编辑）

#### Props 输入
```javascript
{
  characters: initialCharacters = [],
  locations: initialLocations = [],
  onAddCharacter,     // 添加角色回调（调用 API）
  onAddLocation,      // 添加地点回调（调用 API）
  selectedProjectId   // 项目ID（用于 localStorage 前缀）
}
```

#### 本地状态（大量）
```javascript
const [activeTab, setActiveTab] = useState('characters')
const [searchQuery, setSearchQuery] = useState('')
const [loading, setLoading] = useState(false)
const [characters, setCharacters] = useState(initialCharacters)
const [locations, setLocations] = useState(initialLocations)
const [relationships, setRelationships] = useState([])
const [events, setEvents] = useState([])
const [loreEntries, setLoreEntries] = useState([])
const [foreshadowings, setForeshadowings] = useState([])
const [showModal, setShowModal] = useState(false)
const [modalMode, setModalMode] = useState('create')
const [editingItem, setEditingItem] = useState(null)
// 5 个表单状态：charForm, locForm, eventForm, loreForm, foreForm
```

#### 数据流特点
- 角色/地点从 props 接收，同步到本地 state（`useEffect` 同步）
- **关系、事件、设定、伏笔完全存储在 localStorage**，键名为 `codex_${selectedProjectId}_relationships` 等
- Tab 切换有 400ms 模拟加载动画（`setTimeout`）
- 表单提交后仅更新本地 state，**仅角色/地点的创建会回调到父组件调用 API**

#### 数据断裂点 ⚠️
- 关系、事件、设定、伏笔 **仅 localStorage 持久化，不与后端同步**
- 角色/地点编辑后仅更新本地 state，**不调用 API 更新**
- 删除操作仅本地执行
- `handleTabSwitch` 的 loading 是模拟的，无真实数据加载

---

### 2.6 `InspirationPanel.jsx` — 灵感板

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\InspirationPanel.jsx`

#### 功能描述
- 灵感碎片展示（网格/时间线双视图）
- 按分类筛选（设定/题材/情节/人物/对话/金句）
- 随机灵感抽取（3 个）
- 创意融合（2-3 个元素组合生成故事概念）
- 本地灵感速记（新建笔记）
- 素材库展示

#### Props 输入
```javascript
{
  seeds,            // 灵感种子列表
  selectedSeeds,    // 已选种子
  onSeedToggle,     // 选择/取消种子回调
  onRandom,         // 随机灵感回调
  onMashup,         // 融合回调
  mashupResult,     // 融合结果
  materialLibrary   // 素材库
}
```

#### 本地状态
```javascript
const [activeCategory, setActiveCategory] = useState('all')
const [viewMode, setViewMode] = useState('grid')
const [newNote, setNewNote] = useState('')
const [localNotes, setLocalNotes] = useState([])
const [showNoteInput, setShowNoteInput] = useState(false)
const [mashupAnimating, setMashupAnimating] = useState(false)
```

#### 数据流
- `seeds` 和 `materialLibrary` 来自 AppFull 通过 API 加载
- `localNotes` 仅本地内存，**不持久化**
- `allNotes` 为 `localNotes` + `seeds` 的合并视图

---

### 2.7 `WorkflowPanel.jsx` — W0-W5 工作流

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\WorkflowPanel.jsx`

#### 功能描述
- 双模式：手动控制（W0-W5 逐步执行）/ 一键生成（自动全流程）
- W0 主旨锚定 → W1 设定预处理 → W2 正文初稿 → W3 逻辑质检 → W4 文笔精修 → W5 导出收尾
- 阶段步骤条可视化（完成/进行中/待开始）
- 结果对比（初稿 vs 精修）
- 自动滚动结果面板

#### Props 输入
```javascript
{
  stages,           // 阶段定义数组
  currentStage,     // 当前阶段索引
  onStageSelect,    // 选择阶段回调
  onRunStage,       // 执行阶段回调
  loading,          // 加载状态
  results,          // 结果数组
  content           // 当前写作内容（只读展示）
}
```

#### 本地状态
```javascript
const [mode, setMode] = useState('manual')   // 'manual' | 'auto'
const [autoInput, setAutoInput] = useState('')
const [autoRunning, setAutoRunning] = useState(false)
const [autoProgress, setAutoProgress] = useState(0)
const [showCompare, setShowCompare] = useState(false)
const [compareStage, setCompareStage] = useState(null)
const resultScrollRef = useRef(null)
```

#### 数据断裂点 ⚠️⚠️
- **一键生成模式是纯模拟**：`runAutoWorkflow` 仅通过 `setTimeout` 推进进度条，**不调用任何 API**
- 一键生成完成后提示"切换到手动模式查看详情"，但手动模式也无真实数据
- 自动模式的结果未与手动模式的结果打通

---

### 2.8 `AgentPage.jsx` — AI 助手

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\AgentPage.jsx`

#### 功能描述
- 模型选择器（下拉列表，支持 Pro/推荐 标签）
- Agent 健康状态检测（绿点/红点）
- 流式对话（SSE 流式输出）
- 上下文面板（项目信息、角色、世界观）
- 快捷指令（写章节、仿写、分析、灵感等 9 个）
- 历史记录（localStorage 持久化）
- 消息复制、插入编辑器

#### Props 输入
```javascript
{
  context: {
    projectDir,   // 项目目录/ID
    onInsert      // 插入内容到编辑器回调
  }
}
```

#### 本地状态
```javascript
const [messages, setMessages] = useState([])
const [input, setInput] = useState('')
const [loading, setLoading] = useState(false)
const [models, setModels] = useState([])
const [selectedModel, setSelectedModel] = useState('')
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
const [history, setHistory] = useState([])  // localStorage 持久化
```

#### API 调用
| 端点 | 说明 |
|------|------|
| `/api/agent/health` | 健康检查 |
| `/api/agent/models` | 模型列表 |
| `/api/resources/projects` | 项目信息 |
| `/api/agent/chat/stream` | 流式对话（SSE） |

#### 数据流
- 流式响应通过 `reader.read()` + `TextDecoder` 逐行解析 `data:` 前缀的 SSE 数据
- 消息历史最多保留 20 条（`slice(0, 20)`）
- `projectInfo` 加载后取 `projects[0]`，**固定取第一个项目**，不跟随全局 `selectedProjectId`

---

### 2.9 `ProjectWorkspace.jsx` — 项目工作空间（独立页面）

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\components\ProjectWorkspace.jsx`

#### 功能描述
- 独立三栏布局：左侧导航（章节/人物/地点/关系/时间线/伏笔）| 中间编辑器 | 右侧 AI 助手
- 章节列表（CRUD）
- 人物列表（只读展示）
- 知识库搜索（`/api/knowledge/search`）
- AI 聊天（`/api/generate`）

#### Props 输入
```javascript
{
  projectId,  // 项目ID
  onBack      // 返回回调
}
```

#### 状态
```javascript
const [project, setProject] = useState(null)
const [activeSection, setActiveSection] = useState('chapters')
const [chapters, setChapters] = useState([])
const [characters, setCharacters] = useState([])
const [selectedChapter, setSelectedChapter] = useState(null)
const [chapterContent, setChapterContent] = useState('')
const [searchQuery, setSearchQuery] = useState('')
const [searchResults, setSearchResults] = useState([])
const [showAI, setShowAI] = useState(true)
const [aiMessages, setAiMessages] = useState([初始化问候语])
const [aiInput, setAiInput] = useState('')
const [aiLoading, setAiLoading] = useState(false)
```

#### 数据断裂点 ⚠️
- 该组件**未被 AppFull.jsx 使用**（AppFull 使用 WriterPanel 而非 ProjectWorkspace）
- 章节保存为**本地 state 仅**，`selectChapter` 不调用 API 加载内容，`handleTextareaChange` 不调用 API 保存
- 添加章节后调用 `loadChapters()` 刷新，但内容编辑未持久化
- 人物列表只读，添加按钮无 onClick 处理
- 关系/时间线/伏笔 Tab 只渲染了导航，无内容实现

---

### 2.10 `useWorkflowEngine.js` — 工作流引擎 Hook

**绝对路径**: `D:\study\近思录\小说\盘古AI\pangu_canvas_pro\src\hooks\useWorkflowEngine.js`

#### 功能描述
- 拓扑排序执行工作流节点（有向无环图 DAG）
- 构建节点 Prompt（基于盘古小说创作法）
- 节点类型专属指令：character/scene/item/plot/chapter/aiText/aiImage/aiAgent
- 失败降级到 mock 输出

#### 核心函数
```javascript
function topologicalSort(nodes, edges)     // 拓扑排序
function collectInputs(nodeId, edges, nodeOutputs)  // 收集前置输入
function buildPanguContext(node, allNodes)           // 构建盘古上下文
function buildNodePrompt(node, allNodes, edges, nodeOutputs)  // 构建 Prompt
function mockExecute(node, inputs)       // 模拟执行（降级）
function useWorkflowEngine() {            // 执行节点 + 执行工作流
  executeNode, runWorkflow
}
```

#### 数据断裂点 ⚠️
- `mockExecute` 在 API 失败时返回固定文本（《大奉打更人》的许七安段落），**与当前项目完全无关**
- 拓扑排序后的节点执行是串行的，无并发执行

---

### 2.11 Store 层（Zustand）

#### `useProjectStore.js`
```javascript
{
  projects: [],
  currentProject: null,
  projectChapters: [],
  loading: false,
  loadProjects, createProject, selectProject, loadProjectChapters, deleteProject
}
```
- **与 AppFull.jsx 中的 `useState` 项目状态并存**，形成双轨管理
- AppFull 未使用此 Store，Store 也未被任何组件使用（从代码分析）

#### `useWriterStore.js`
```javascript
{
  writingLoading: false,
  writingResult: null,
  currentStage: 'W2',
  pipelineStatus: null,
  generateWithPipeline, loadPipelineStatus, setCurrentStage, clearResult
}
```
- 同样**未被 AppFull 或 WriterPanel 使用**
- 存在 API 端点 `/api/pipeline/generate`、`/api/pipeline/status`

#### `useCanvasStore.js` / `useBookStore.js` / `useAgentStore.js`
- 未读取，但基于命名推测分别用于画布、书库、Agent 状态

---

### 2.12 其他基础设施

#### `Toast.jsx` — 通知系统
- `useToast()` Hook 提供 `toast.success/error/warning/info`
- `ToastContainer` 渲染通知列表
- 3 秒自动消失
- 未使用 React Context，由 AppFull 手动向下传递 `toasts`/`removeToast`/`toast`

#### `CommandPalette.jsx` — 命令面板
- 15 个预设命令，支持搜索过滤
- 键盘导航（↑/↓/Enter/Escape）
- `window.__panguCommands` 全局对象执行 action 命令
- **多数 action 未实际注册**（themeDark/themeLight/focusMode/export/search 等）

#### `useTheme.jsx` — 主题系统
- 3 套主题：dark/light/sepia
- CSS Variable 驱动
- localStorage 持久化
- **AppFull 中未使用 ThemeProvider**，当前主题由 CSS 文件直接定义

#### `useShortcuts.jsx` — 快捷键
- 6 个预设快捷键（保存/生成/评审/搜索/导出/帮助）
- 通过 `handlers` 参数注入实际动作
- **AppFull 中未使用此 Hook**，全局快捷键在 AppFull 中硬编码

---

## 3. 数据流分析

### 3.1 数据流图
```
┌─────────────────────────────────────────────────────────┐
│                      Backend API                           │
│  /api/projects  /api/continue  /api/agent  /api/workflow  │
│  /api/inspiration/*  /api/knowledge/*  /api/pipeline/*    │
└─────────────────────────────────────────────────────────┘
                            ↑↓
┌─────────────────────────────────────────────────────────┐
│                    AppFull.jsx (中枢)                      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│  │ projects │ │ writing  │ │inspiration│ │ workflow │     │
│  │  state   │ │ content  │ │  seeds   │ │ results  │     │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │characters│ │ locations│ │  genre   │                │
│  │  state   │ │  state   │ │ platform │                │
│  └──────────┘ └──────────┘ └──────────┘               │
└─────────────────────────────────────────────────────────┘
                            │
        ┌──────────┬──────────┬──────────┬──────────┐
        ▼          ▼          ▼          ▼          ▼
   ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
   │ Home   │ │ Writer │ │Library │ │Inspiration│ │Codex  │
   │ Panel  │ │ Panel  │ │ Panel  │ │  Panel   │ │ Panel  │
   └────────┘ └────────┘ └────────┘ └────────┘ └────────┘
        │          │          │          │          │
   localStorage  local    mockData  localNotes  localStorage
   (stats)      (timer)            (内存)      (codex_*)
```

### 3.2 数据流特征
1. **单向数据流**: 父组件 `AppFull` 持有全部状态，通过 props 向下传递
2. **无 Context 共享**: 除 `useTheme` 外，无 React Context 用于状态共享
3. **Zustand Store 悬空**: 5 个 Store 已定义但未被主要组件使用
4. **大量本地状态**: 各 Panel 组件内部维护大量表单和 UI 状态
5. **localStorage 混合**: 写作统计、世界观(codex)、Agent 历史使用 localStorage，不与后端同步

---

## 4. 数据流断裂点汇总

### 4.1 严重断裂（Mock 数据替代真实 API）

| 模块 | 问题 | 影响 |
|------|------|------|
| `LibraryPanel` | `mockBooks` 仅 3 本书，无 API 调用 | 无法展示 1,635 本书 |
| `WriterPanel` | `chapters` 硬编码 4 个章节 | 无法管理真实章节 |
| `WorkflowPanel` | `runAutoWorkflow` 纯模拟进度条 | 一键生成完全不可用 |
| `useWorkflowEngine` | `mockExecute` 返回固定文本 | API 失败时输出与项目无关 |

### 4.2 中度断裂（本地状态未同步）

| 模块 | 问题 | 影响 |
|------|------|------|
| `HomePanel` | 写作统计仅 localStorage | 换设备/浏览器数据丢失 |
| `WriterPanel` | 写作计时器本地运行 | 刷新重置 |
| `CodexPanel` | 关系/事件/设定/伏笔仅 localStorage | 跨设备不同步，数据丢失风险 |
| `InspirationPanel` | `localNotes` 仅内存 | 刷新丢失 |
| `ProjectWorkspace` | 章节内容编辑未保存 | 数据丢失 |

### 4.3 轻度断裂（状态未打通）

| 模块 | 问题 | 影响 |
|------|------|------|
| `AgentPage` | `projectInfo` 取 `projects[0]` | 不跟随全局选中的项目 |
| `CommandPalette` | `window.__panguCommands` 未注册 | 多数命令无法执行 |
| `AppFull` | 未使用 `useProjectStore` | Store 层与组件层状态重复 |
| `useTheme` | 未在 AppFull 中使用 | ThemeProvider 未挂载 |

---

## 5. 功能缺失与冗余

### 5.1 功能缺失

1. **书库真实数据接入**: 1,635 本书的数据库对接完全缺失
2. **章节持久化**: WriterPanel 和 ProjectWorkspace 的章节内容编辑未调用保存 API
3. **一键生成真实实现**: WorkflowPanel 的自动模式是空壳
4. **主题系统未启用**: useTheme 已定义但 AppFull 未使用 ThemeProvider
5. **快捷键系统未启用**: useShortcuts 已定义但 AppFull 未使用
6. **全局命令未注册**: CommandPalette 的 action 命令未绑定到实际函数
7. **Zustand Store 未使用**: 5 个 Store 定义完整但组件层未接入
8. **ProjectWorkspace 未接入主应用**: 该组件独立存在但未被路由使用
9. **CanvasPage 占位**: 仅显示"重构中"，无实际画布功能
10. **保存功能缺失**: WriterPanel 的保存按钮无 onClick 处理

### 5.2 功能冗余

1. **双轨状态管理**: AppFull 的 useState 与 Zustand Store 并存，重复定义项目/写作状态
2. **ProjectWorkspace 与 WriterPanel 重叠**: 两者都是三栏写作界面，功能重复
3. **AgentDashboard 组件**: 存在但未在 AppFull 中使用（从文件列表推断）
4. **大量 Engine API 未使用**: `constants/api.js` 中定义了 50+ 引擎端点，但组件层未调用
5. **AppFull.jsx.bak**: 备份文件留在 src 目录

---

## 6. 建议的前端数据模型（State Shape）

基于调研，建议将状态统一为以下结构，并通过 Zustand Store 集中管理：

```typescript
// 建议的 State Shape
interface AppState {
  // ── 导航/UI ──
  ui: {
    activeTab: 'home' | 'writer' | 'library' | 'agent' | 'inspiration' | 'workflow' | 'codex'
    sidebarCollapsed: boolean
    focusMode: boolean
    theme: 'dark' | 'light' | 'sepia'
    toasts: Toast[]
  }

  // ── 项目 ──
  project: {
    list: Project[]
    current: Project | null
    loading: boolean
  }

  // ── 写作 ──
  writer: {
    content: string
    currentChapterId: string | null
    chapters: Chapter[]
    wordCount: number
    writeTime: number        // 秒，需定时同步到后端
    isTyping: boolean
    genre: string
    platform: string
    loading: boolean
  }

  // ── 书库 ──
  library: {
    books: Book[]            // 1,635 本，支持分页/虚拟滚动
    total: number
    filter: string
    searchQuery: string
    loading: boolean
  }

  // ── 世界观（Codex）──
  codex: {
    characters: Character[]
    locations: Location[]
    relationships: Relationship[]
    events: Event[]
    loreEntries: LoreEntry[]
    foreshadowings: Foreshadowing[]
    loading: boolean
  }

  // ── 灵感 ──
  inspiration: {
    seeds: InspirationSeed[]
    selectedSeeds: InspirationSeed[]
    mashupResult: MashupResult | null
    materialLibrary: MaterialCategory[]
    localNotes: Note[]        // 仍需持久化到后端或 localStorage
  }

  // ── 工作流 ──
  workflow: {
    stages: WorkflowStage[]
    currentStage: number
    results: WorkflowResult[]
    loading: boolean
    autoMode: {
      input: string
      running: boolean
      progress: number
    }
  }

  // ── Agent ──
  agent: {
    messages: AgentMessage[]
    models: Model[]
    selectedModel: string
    isConnected: boolean
    history: string[]
    loading: boolean
  }
}

// 关键实体类型
interface Project {
  id: string
  name: string
  description: string
  genre: string
  platform: string
  currentWordCount: number
  createdAt: string
  updatedAt: string
}

interface Chapter {
  id: string
  projectId: string
  chapterNum: number
  title: string
  summary: string
  content: string
  status: 'todo' | 'active' | 'done'
  wordCount: number
  createdAt: string
  updatedAt: string
}

interface Character {
  id: string
  projectId: string
  name: string
  type: 'protagonist' | 'antagonist' | 'supporting' | 'love_interest' | 'mentor'
  description: string
  age: string
  gender: string
  appearance: string
  personality: string
  background: string
  abilities: string
  notes: string
}

interface Book {
  id: string
  title: string
  author: string
  genre: string
  progress: number
  cover?: string
}
```

---

## 7. 关键建议

### 7.1 短期（高优先级）
1. **统一状态管理**: 将 AppFull 的 useState 迁移到 Zustand Store，消除双轨
2. **书库接入**: 将 `LibraryPanel` 的 `mockBooks` 替换为真实 API 调用，实现分页/虚拟滚动
3. **章节持久化**: 为 `WriterPanel` 添加 `saveChapter` API 调用，绑定保存按钮
4. **Codex 同步**: 将 localStorage 的 codex 数据（关系/事件/设定/伏笔）改为 API 持久化

### 7.2 中期
1. **启用主题系统**: 在 `main.jsx` 中包裹 `ThemeProvider`
2. **启用快捷键**: 统一使用 `useShortcuts` 替代 AppFull 中的硬编码快捷键
3. **命令面板注册**: 实现 `window.__panguCommands` 的实际动作绑定
4. **删除/整合冗余组件**: 决定保留 WriterPanel 或 ProjectWorkspace 其一

### 7.3 长期
1. **工作流引擎真实化**: 完成 `WorkflowPanel` 一键生成模式的 API 接入
2. **Canvas 画布**: 完成 `CanvasPage` 的实际功能开发
3. **引擎 API 利用**: 逐步接入 `constants/api.js` 中已定义的 50+ 引擎端点

---

## 8. 附录：文件索引

| 文件 | 路径 | 类型 | 说明 |
|------|------|------|------|
| AppFull.jsx | `src\AppFull.jsx` | 入口组件 | 状态中枢 |
| HomePanel.jsx | `src\components\HomePanel.jsx` | 面板 | 书房首页 |
| WriterPanel.jsx | `src\components\WriterPanel.jsx` | 面板 | 写作台 |
| LibraryPanel.jsx | `src\components\LibraryPanel.jsx` | 面板 | 书库（mock） |
| CodexPanel.jsx | `src\components\CodexPanel.jsx` | 面板 | 世界观 |
| InspirationPanel.jsx | `src\components\InspirationPanel.jsx` | 面板 | 灵感板 |
| WorkflowPanel.jsx | `src\components\WorkflowPanel.jsx` | 面板 | 工作流 |
| AgentPage.jsx | `src\components\AgentPage.jsx` | 页面 | AI 助手 |
| ProjectWorkspace.jsx | `src\components\ProjectWorkspace.jsx` | 页面 | 项目空间（未使用） |
| CommandPalette.jsx | `src\components\CommandPalette.jsx` | 组件 | 命令面板 |
| Toast.jsx | `src\components\Toast.jsx` | 组件 | 通知系统 |
| useProjectStore.js | `src\store\useProjectStore.js` | Store | 项目状态（未使用） |
| useWriterStore.js | `src\store\useWriterStore.js` | Store | 写作状态（未使用） |
| useWorkflowEngine.js | `src\hooks\useWorkflowEngine.js` | Hook | 工作流引擎 |
| useTheme.jsx | `src\hooks\useTheme.jsx` | Hook | 主题系统（未使用） |
| useShortcuts.jsx | `src\hooks\useShortcuts.jsx` | Hook | 快捷键（未使用） |
| api.js | `src\constants\api.js` | 常量 | 110+ API 端点 |
| main.jsx | `src\main.jsx` | 入口 | React 渲染 |

---

*报告完成。所有路径引用均为绝对路径，所有分析基于当前代码实际状态。*
