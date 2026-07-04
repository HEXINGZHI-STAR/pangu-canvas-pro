# 盘古画布 Pro 深度调研报告（供优化 AI 参考）

> 调研时间：2026-07-04
> 调研范围：前端架构 + 后端架构 + 状态管理 + 历史报告整合
> 项目路径：`d:\study\近思录\小说\盘古AI\pangu_canvas_pro`

---

## 一、项目本质与核心矛盾

### 1.1 项目定位

盘古画布 Pro 是一款**面向中文网文工业化的全栈 AI 创作平台**，定位为"从工具到空间"的创作操作系统。技术储备 SSS 级（95/100），数据资产 SSS 级（92/100），但**产品化成熟度仅 D 级（25/100），价值释放不足 10%**。

**一句话诊断**："拿着金饭碗要饭 — 技术储备顶级、数据资产丰厚，但产品化严重滞后"。

### 1.2 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 前端框架 | React | 18.3 |
| 构建工具 | Vite | 6.1 |
| 画布 | @xyflow/react | 12.4（**未使用**） |
| UI 库 | Ant Design | 6.5 |
| 样式 | Tailwind CSS | 3.4 |
| 状态管理 | Zustand | 5.0 |
| 富文本 | TipTap | 3.27 |
| 图表 | d3 | 7（CharacterGraph 使用） |
| 路由 | react-router-dom | 7.18（**未使用**） |
| 后端 | FastAPI | 0.115 |
| HTTP | httpx | 0.27 |
| AI | OpenAI 兼容协议（硅基流动/DeepSeek） | - |

### 1.3 核心矛盾

**"开发完成度 vs 整合度"的巨大鸿沟**：

- 已开发：22 个引擎面板（含注册中心）、完整画布基础设施、统一 API 客户端、6 个 Zustand store、18 个后端引擎、42 个 API 端点
- 已整合：7 个页面 + 5 个基础组件 + 6 个 store
- **约 60% 的前端代码处于死代码状态**
- **80+ 后端模块前端利用率 <10%**

---

## 二、前端架构现状

### 2.1 主应用 AppFull.jsx（624 行）

- **架构**：单文件 Tab 切换，无路由库
- **7 个 Tab**：home / writer / library / agent / inspiration / workflow / codex
- **状态订阅**：顶部一次性订阅约 30 个 store 切片
- **API 调用**：10+ 个 fetch 直接写在组件内
- **常量**：AGENTS/GENRES/PLATFORMS/WRITING_STAGES 硬编码在组件顶部

### 2.2 页面清单

| 页面 | 行数 | 是否接入 | 关键问题 |
|------|------|---------|---------|
| HomePanel | 433 | ✅ | 唯一使用 CSS Modules 的规范者 |
| WriterPanel | 1623 | ✅ | 内嵌 930 行 `<style>`，重复定义 CSS 变量 |
| LibraryPanel | 1592 | ✅ | 内嵌 917 行 `<style>` |
| CodexPanel | 1859 | ✅ | 内联 style 644 行 |
| AgentPage | 900 | ✅ | 流式 SSE，对话持久化到 localStorage |
| InspirationPanel | 1472 | ✅ | 内嵌 1012 行 `<style>` |
| WorkflowPanel | 1953 | ✅ | 内嵌 1250 行 `<style>`（最长） |
| ProjectPage | 1336 | ❌ | 重复定义 AGENTS/GENRES，使用旧 CSS 变量名 |
| CodexPage | 127 | ❌ | 完全依赖 useBookStore |
| CanvasPage | 10 | ❌ | 仅占位符"重构中..." |

### 2.3 重大发现：引擎面板系统完全孤立

**22 个引擎面板 + 注册中心 + 上下文 + API 客户端全部是死代码**：

- `src/core/registerEngines.js` 无人导入
- `src/core/EngineRegistry.js` 无人导入
- `src/core/EngineContext.jsx` 的 `SharedEngineProvider` 从未挂载
- 22 个面板（QualityPanel, W2ConfigPanel, ProofreadPanel, CharacterPanel, ConsistencyPanel, TastePanel, TerminologyPanel, ContextRouterPanel, PromptOptimizerPanel, NarrativePanel, PlotEnhancerPanel, QualityGatePanel, AuditPanel, ModelRouterPanel, TokenCompressorPanel, FingerprintPanel, IntriguePanel, DramaAdapterPanel, TemplateBridgePanel, SmartDashboard, SearchPanel, AgentDashboard）全部未被引用
- `src/hooks/engine.js`（useEnginePanel）仅被这些孤立面板使用
- `src/api/client.js`（统一 API 客户端）仅被 useEnginePanel 使用

### 2.4 画布系统完全缺失

- `CanvasPage.jsx` 仅 10 行占位符
- React Flow（@xyflow/react）在依赖中但源码**零使用**
- 已开发但未接入的基础设施：
  - `src/constants/nodeTypes.js`（9 种节点类型，159 行）
  - `src/utils/layout.js`（dagre 自动布局，129 行）
  - `src/hooks/workflow.js`（完整工作流引擎，327 行）
  - `src/store/canvas.js`（React Flow 风格状态，68 行）

### 2.5 样式系统混乱

| 问题 | 影响 |
|------|------|
| index.css 243KB | 超大，难以维护 |
| 4 个页面内嵌巨型 `<style>`（930-1250 行） | 无法缓存，重复定义变量 |
| WriterPanel 重新定义 --void/--elevated/--amber | 与 theme.css 冲突 |
| ProjectPage 使用旧变量名 | 与其他页面不一致 |
| 仅 2 个组件用 CSS Modules | 风格不统一 |

---

## 三、后端架构现状

### 3.1 入口文件矩阵（三套并行）

| 入口 | 行数 | 状态 | 端口 |
|------|------|------|------|
| `server/main.py` | 5880 | **当前主入口** | 8008 |
| `server/main_legacy.py` | ~4500 | 旧版遗留 | - |
| `server/main_openwrite.py` | 2044 | 旧版遗留 | 8005 |
| `server/start_server.py` | 4 | 启动脚本 | 8005 |

### 3.2 API 端点规模

**共 126 个端点**（含 28 个引擎路由）：
- 基础工具类：10 个
- AI 生成类：7 个
- 书库与风格参考：13 个
- World Codex CRUD：16 个
- 项目管理：11 个
- Pipeline 生成：4 个
- 草稿与知识：8 个
- 资源管理：13 个
- 盘古 Agent API：20+ 个
- AgentOrchestrator & 统一网关：5 个
- 设置与工具：6 个
- 引擎路由（/api/engine/*）：28 个

### 3.3 引擎系统

**19 个引擎 + 1 个流水线**，分 8 大类：
- 质量管控：quality, proofread, gate, audit
- 写作增强：w2, character
- 一致性：consistency, terminology
- 风格品味：taste, fingerprint
- 上下文管理：contextRouter, promptOptimizer, modelRouter, tokenCompressor, bridge
- 叙事结构：narrative, plot
- 专项能力：intrigue, drama
- 智能流水线：pipeline

**关键问题**：`ENGINE_REGISTRY` 只存元数据，**不参与运行时调度**。每个路由端点手动 import 并实例化引擎，注册表名不副实。

### 3.4 严重安全问题

1. **客户端可注入 API Key**：所有 Pydantic 模型包含可选 `api_key` 和 `base_url` 字段
2. **无认证机制**：所有 API 完全开放
3. **CORS 过度宽松**：`allow_methods=["*"]`, `allow_headers=["*"]`
4. **路径遍历风险**：`project_name` 未校验
5. **SSRF 风险**：`base_url` 允许任意 URL
6. **`.env` 文件可被 API 修改**：`/api/settings` POST 直接写 `.env`

### 3.5 性能瓶颈

1. **httpx.AsyncClient 未复用**：每次请求新建 TCP 连接
2. **引擎实例无单例缓存**：除 3 个外，每次请求都 new
3. **伪流式 SSE**：AgentOrchestrator 先同步等待完整结果，再分块推送
4. **SQLite 无连接池**：`BookImporter().db._get_connection()` 每次新建连接

### 3.6 数据存储（完全基于文件系统）

| 数据类型 | 存储方式 | 路径 |
|---------|---------|------|
| 项目宪法 | JSON | `server/.story-system/MASTER_SETTING.json` |
| 章节简报 | JSON | `server/.story-system/chapters/chapter_XXX.json` |
| 项目状态 | JSON | `projects/{id}/state.json` |
| 章节正文 | TXT | `projects/{id}/chapter_{N}.txt` |
| 书库元数据 | SQLite | `novel_reference.db` |
| 草稿 | JSON | `data/drafts/{book_id}.json` |
| 章节投影 | JSON | `server/test/.projections/chXXXX_*.json` |

**无统一 ORM，无迁移机制，无连接池**。

---

## 四、状态管理现状

### 4.1 六个 Zustand Store

| Store | 职责 | 问题 |
|-------|------|------|
| project.js | 项目管理 | worldCodex 与 book 重复，使用裸 fetch |
| writer.js | 写作状态 | writingContent 全局单一，无法多章节同编 |
| agent.js | Agent 配置 | 唯一无异步 action 的 store |
| book.js | 书籍数据 | worldCodex 与 project 重复 |
| inspiration.js | 灵感库 | localStorage 持久化分散 |
| canvas.js | 画布节点 | **完全死代码，无消费方** |

### 4.2 死代码清单

| 文件 | 状态 |
|------|------|
| `store/canvas.js` | 完全未使用 |
| `core/EngineContext.jsx` | SharedEngineProvider 从未挂载 |
| `store/index.js` | 聚合导出形同虚设 |
| `pages/CanvasPage.jsx` | 占位页 |
| `pages/ProjectPage.jsx` | 1336 行未被引用 |
| `pages/CodexPage.jsx` | 127 行未被引用 |
| `AppFull.jsx.bak` | 旧版备份 |
| `index.css.bak` | 旧样式备份 |

### 4.3 API 调用三套并存

| 调用方式 | 使用位置 | 问题 |
|---------|---------|------|
| `api/client.js` | 仅 useEnginePanel | 设计良好但被架空 |
| 裸 fetch（store action） | 所有 store | 无超时、无错误格式化 |
| 裸 fetch（AppFull 内） | 6 个函数 | 与 store action 逻辑重复 |

### 4.4 AppFull 过度订阅

- 顶部订阅约 30 个 store 切片
- `writingContent` 高频变化导致整个应用树频繁 reconcile
- 大量稳定的 setter 函数被无意义订阅
- props 透传链路过长，子组件同时从 props 和 store 获取数据

### 4.5 持久化策略混乱

| 数据 | 持久化位置 |
|------|----------|
| 写作统计 | writer store 内部 localStorage |
| 灵感笔记 | inspiration store 模块级 |
| Agent 对话 | **AgentPage 组件内**（非 store） |
| 主题 | theme store 模块级 |
| 项目世界观 | project store |
| Codex 关系/事件/伏笔 | **CodexPanel 组件内**（非 store） |

---

## 五、历史报告核心发现

### 5.1 V4.0 评级

| 维度 | 评级 | 分数 |
|------|------|------|
| 技术储备 | SSS | 95/100 |
| 数据资产 | SSS | 92/100 |
| 产品化成熟度 | D | 25/100 |
| API 完整度 | D | 30/100 |
| 测试覆盖率 | F | 5/100 |

### 5.2 前端 7 个 P0 阻塞问题

1. AppFull 是 God Component（624 行，原报告说 748 行）
2. 5 个 Zustand Store 全部未被 AppFull 消费（注：现已接入，但仍有大量重复逻辑）
3. 书库使用硬编码 mock（注：现已接入真实数据）
4. 写作台章节硬编码
5. 保存功能缺失
6. 一键生成是假功能（纯模拟）
7. Dashboard.jsx 是死代码

### 5.3 模块间数据断裂

"中枢孤岛 + Store 孤岛"双重断裂：
- 书库 ↔ 写作台：完全断裂
- 书库 ↔ 世界观：完全断裂
- 写作台 ↔ 世界观：完全断裂
- 灵感板 ↔ 写作台：完全断裂

### 5.4 QualityGate 实现深度不足

| 步骤 | 实现度 | 问题 |
|------|--------|------|
| Step 1 记忆更新 | 40% | 无实体提取 |
| Step 2 一致性检查 | 25% | 仅 10 个姓氏正则，误报率高 |
| Step 3 风格校准 | 30% | 仅 7 个 AI 味词，未接入 StyleFingerprint |
| Step 4 校稿润色 | 20% | 仅 3 个常见词检查 |
| Step 5 门禁检查 | 100% | 逻辑正确 |

### 5.5 PromptBuilder 17 层注入链

- 完全实现：5 层（29.4%）
- 部分实现：6 层（35.3%）
- 待实现：6 层（35.3%）— L08 角色状态、L09 伏笔线索、L10 故事合约、L11 记忆层、L12 RAG 检索、L15 数据库上下文

### 5.6 四大根因

1. **历史包袱（35%）**：8 个历史版本"重起炉灶"
2. **技术自嗨（25%）**：后端驱动开发，做了用不上的功能
3. **集成债务（25%）**：80+ 模块各自为政
4. **产品思维缺失（15%）**：功能堆砌而非场景串联

---

## 六、核心优化方向（按优先级）

### P0 立即处理（1-2 周）

#### 1. 拆解 AppFull God Component

```
AppFull.jsx (624行)
  ↓ 拆分为
AppShell.jsx          (布局骨架 + Sidebar，<100行)
useTabNavigation.js   (Tab 状态 + 快捷键)
useAppActions.js      (迁移到 store 或 api 层)
constants/agents.js   (AGENTS 常量集中)
constants/genres.js   (GENRES 常量集中)
constants/platforms.js
```

#### 2. 接入引擎面板系统

22 个引擎面板已开发完成，接入方式：
- 在 `AppFull.jsx` 导入 `registerEngines.js`
- 用 `SharedEngineProvider` 包裹应用
- 在 WriterPanel 右侧或新增"引擎"Tab 渲染面板工具栏
- 立即获得质量评审、校对、一致性检查等 22 个功能

#### 3. 统一 API 调用路径

- 所有 store action 的裸 fetch → `api.get/post/put/delete`
- 删除 AppFull 中重复的 fetch 逻辑
- 为长时间操作添加 AbortController 支持

#### 4. 删除死代码

- `store/canvas.js`（或在 CanvasPage 实现时再启用）
- `core/EngineContext.jsx`（或真正挂载）
- `pages/ProjectPage.jsx`、`pages/CodexPage.jsx`、`pages/CanvasPage.jsx`
- `AppFull.jsx.bak`、`index.css.bak`

#### 5. 解决 worldCodex 重复

- project.worldCodex → 重命名为 `projectCodex`
- 或合并到单一 store，用 `source: 'project' | 'book'` 区分

### P1 短期处理（2-4 周）

#### 6. 优化 AppFull 订阅

- 使用 `useShallow` 批量订阅稳定函数
- 高频变化的 `writingContent` 下沉到 WriterPanel 内部订阅
- 目标：AppFull 订阅数从 30 降到 5 以下

#### 7. 画布系统决策

二选一：
- **方案 A（实现）**：用 @xyflow/react 实现 CanvasPage，消费已就绪的 canvas.js + nodeTypes.js + layout.js + workflow.js
- **方案 B（瘦身）**：移除 @xyflow/react、dagre 依赖，删除相关文件

#### 8. 样式系统重构

- 4 个页面的内嵌 `<style>` 提取为 `.module.css`
- 删除 WriterPanel 中重复的 CSS 变量定义
- 拆分 243KB 的 index.css 为按模块的小文件
- 统一使用 CSS Modules 或 Tailwind

#### 9. 五车间流水线前端接入

- W0-W5 六车间 UI 化
- 实时进度、断点续跑、流式输出
- 这是 V3.0 报告的"第一优先级"

#### 10. 模块间通信协议

- 解决"中枢孤岛 + Store 孤岛"双重断裂
- 优先打通：书库↔写作台、写作台↔世界观

### P2 中期处理（1-2 月）

#### 11. 后端安全加固

- 移除请求体中的 `api_key`/`base_url` 字段
- 添加认证中间件（JWT 或 API Key Header）
- 收紧 CORS
- 输入校验防路径遍历

#### 12. 后端拆分 main.py

```
server/app/
├── main.py              (仅 FastAPI 初始化)
├── schemas/             (Pydantic 模型)
├── routers/             (按功能拆分)
│   ├── engines.py
│   ├── agent.py
│   ├── pipeline.py
│   ├── resources.py
│   └── ...
├── services/
├── middleware/
│   ├── auth.py
│   ├── logging.py
│   └── rate_limit.py
```

#### 13. QualityGate 深度实现

- Step 2：接入 ConsistencyGraph，废弃姓氏正则
- Step 3：接入 StyleFingerprint + Burrows' Delta
- Step 4：扩展规则库 + 接入 Proofreader

#### 14. PromptBuilder 补全 6 层

L08 角色状态、L09 伏笔线索、L10 故事合约、L11 记忆层、L12 RAG 检索、L15 数据库上下文

#### 15. 数学引擎可视化

- Burrows' Delta 风格距离图
- 人物关系网络图（已有 D3.js）
- 情绪曲线、张力包络图
- 这是"杀手级"差异化能力

### P3 长期演进（3-6 月）

#### 16. 数据持久化

- 引入 SQLAlchemy + Alembic，替换 JSON 文件存储
- PostgreSQL（生产）+ SQLite（开发）
- Redis 缓存层

#### 17. 真流式 SSE

将 AgentOrchestrator.route() 改造为 async def route_stream()，实现 token 级流式。

#### 18. 测试体系

- 单元测试：pytest + pytest-asyncio，覆盖率 > 80%
- 集成测试：testcontainers
- CI/CD：GitHub Actions

#### 19. 引入路由

利用已安装的 react-router-dom，Tab 切换改为 URL 路由，支持浏览器前进/后退。

#### 20. EngineRegistry 真正生效

将 engines.py 的端点改造为通用调度：
```python
@router.post("/{engine_id}/{action}")
def engine_dispatch(engine_id, action, payload):
    engine = registry.get_engine(engine_id)
    return getattr(engine, action)(**payload)
```

---

## 七、关键文件路径速查表

### 前端

| 文件 | 路径 | 行数 |
|------|------|------|
| 主应用 | `src/AppFull.jsx` | 624 |
| 应用入口 | `src/main.jsx` | 10 |
| 主样式 | `src/index.css` | 243KB |
| 项目 Store | `src/store/project.js` | - |
| 写作 Store | `src/store/writer.js` | - |
| Agent Store | `src/store/agent.js` | - |
| 书籍 Store | `src/store/book.js` | - |
| 灵感 Store | `src/store/inspiration.js` | - |
| 画布 Store（死代码） | `src/store/canvas.js` | 68 |
| 引擎注册（死代码） | `src/core/registerEngines.js` | 119 |
| 引擎上下文（死代码） | `src/core/EngineContext.jsx` | - |
| API 客户端 | `src/api/client.js` | 110 |
| API 端点常量 | `src/constants/api.js` | 115 |
| 节点类型 | `src/constants/nodeTypes.js` | 159 |
| 工作流 Hook | `src/hooks/workflow.js` | 327 |
| 引擎面板 Hook | `src/hooks/engine.js` | - |
| 写作面板 | `src/pages/WriterPanel.jsx` | 1623 |
| 书库面板 | `src/pages/LibraryPanel.jsx` | 1592 |
| 世界观面板 | `src/pages/CodexPanel.jsx` | 1859 |
| 工作流面板 | `src/pages/WorkflowPanel.jsx` | 1953 |
| 灵感面板 | `src/pages/InspirationPanel.jsx` | 1472 |
| Agent 面板 | `src/pages/AgentPage.jsx` | 900 |
| 首页 | `src/pages/HomePanel.jsx` | 433 |
| 画布页（占位） | `src/pages/CanvasPage.jsx` | 10 |

### 后端

| 文件 | 路径 | 行数 |
|------|------|------|
| 主入口 | `server/main.py` | 5880 |
| 旧版入口 | `server/main_legacy.py` | ~4500 |
| OpenWrite 入口 | `server/main_openwrite.py` | 2044 |
| 配置 | `server/app/core/config.py` | 40 |
| 数据库 | `server/app/core/database.py` | 53 |
| 引擎路由 | `server/app/routers/engines.py` | 1157 |
| AI 客户端 | `server/app/services/ai_client.py` | 142 |
| 引擎注册表 | `server/app/services/engine_registry.py` | 101 |
| 回归测试 | `server/test_bug_regression.py` | 129 |
| E2E 测试 | `server/test_full_e2e.py` | ~400 |
| 依赖 | `server/requirements.txt` | 5 |

---

## 八、给优化 AI 的核心建议

### 8.1 战略原则

1. **集成优先，拒绝造新轮子**：80+ 后端模块已够用，问题不在"缺能力"，而在"能力没接进来"
2. **每个改动指向"提升价值释放率"**：从 <10% 提升到 50%+
3. **避免技术自嗨**：每个改动都要问"用户能用上吗？"
4. **不再重起炉灶**：在 pangu_canvas_pro 基础上演进

### 8.2 战术重点

**本次优化应聚焦"整合"而非"新增"**：

1. **前端整合**：接入 22 个孤立引擎面板 + 拆解 AppFull + 统一 API 调用
2. **数据打通**：mock → 真实数据 + 模块间通信协议
3. **后端能力前端化**：18 引擎真正可用 + QualityGate 深度实现
4. **产品体验串联**：场景化而非功能化

### 8.3 风险规避

- 不新建项目，在现有基础上演进
- 不新增模块，除非激活已有能力
- 每个新增功能必须同步接入前端
- 注意配置文件同步（.claude/settings.json、.claude.json、VS Code settings.json）

### 8.4 决策点

以下决策需要明确：

1. **画布系统是否实现？** 如果是，用 @xyflow/react + 已就绪的 canvas.js/nodeTypes.js/layout.js/workflow.js；如果否，移除依赖
2. **引擎面板如何接入？** 新增"引擎"Tab，还是集成到 WriterPanel 右侧
3. **三套后端入口是否统一？** 保留 main.py，废弃 main_legacy.py 和 main_openwrite.py
4. **数据存储是否升级？** 继续用 JSON 文件，还是引入 SQLAlchemy + PostgreSQL

---

## 九、总结

盘古画布 Pro 是一个**技术储备顶级但产品化严重滞后**的项目。核心问题不是"缺功能"，而是**"已开发功能未整合"**：

- 前端 60% 死代码（22 引擎面板 + 画布系统 + 注册中心）
- 后端 main.py 5880 行巨石 + 三套入口并存
- 状态管理三套 API 调用并存 + worldCodex 重复
- 模块间数据完全断裂

**突破路径**：集成、集成、再集成。

1. 前端架构统一（拆 AppFull + 接 Zustand + 接引擎面板）
2. 数据流打通（mock → 真实 + 模块间通信）
3. 后端能力前端化（18 引擎真正可用 + QualityGate 深度实现）
4. 产品体验串联（场景化而非功能化）

**优化 AI 的使命**：让已有的顶级能力真正能被用户用上。每一个改动都应该指向"提升价值释放率"这一个目标 — 从当前的 <10% 提升到 50%+。

---

**报告完成。** 本报告基于前端架构、后端架构、状态管理、历史报告四个维度的深度调研整合而成，可作为本次优化的战略依据。
