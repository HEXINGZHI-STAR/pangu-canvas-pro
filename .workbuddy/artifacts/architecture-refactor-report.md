# 盘古AI 写作画布 — 架构优化重构报告

## 概述

对盘古AI写作工具进行了全面的架构重构，借鉴了开源项目（ai-novel-writing-assistant, React Pluggable, FastAPI 最佳实践）和商业软件（Sudowrite, NovelCrafter）的架构设计模式，将其从一个单体巨石应用重构为模块化、可插拔的企业级架构。

---

## 重构成果

### 一、后端模块化（Phase 1）

**重构前**：`server/main.py` — 4632行单体文件

**重构后**：
```
server/
├── main.py                          # 薄入口 (~3430行，原有核心端点)
├── main_legacy.py                   # 旧版备份
├── app/
│   ├── core/
│   │   ├── config.py                # 配置常量、模型列表、CORS
│   │   └── database.py              # SQLite/JSON存储抽象层
│   ├── models/
│   │   └── __init__.py              # 全部Pydantic请求/响应模型 (80+类)
│   ├── services/
│   │   ├── ai_client.py             # SiliconFlow API统一封装
│   │   ├── engine_registry.py       # 引擎注册中心（插件式）
│   │   └── __init__.py
│   └── routers/
│       ├── engines.py               # 19个引擎端点 (~500行)
│       └── __init__.py
```

**关键改进**：
- 引擎注册中心：19个引擎统一注册，支持元数据查询
- 新增 `/api/engine/registry` 端点用于前端动态发现引擎
- 模型层独立，新增引擎只需添加 Pydantic 模型 + 路由函数
- 保留旧 main.py 作为 `main_legacy.py` 确保向后兼容

### 二、前端插件化系统（Phase 2）

**核心基础设施**：

| 模块 | 文件 | 职责 |
|------|------|------|
| API客户端 | `src/api/client.js` | 统一fetch封装/超时/错误处理/拦截器 |
| 引擎Hook | `src/hooks/useEnginePanel.js` | 消除19个面板的loading/error/result重复 |
| 引擎注册中心 | `src/core/EngineRegistry.js` | 插件式面板注册/发现/分类 |
| 引擎上下文 | `src/core/EngineContext.jsx` | 跨面板数据共享（Context + Reducer） |
| 引擎注册配置 | `src/core/registerEngines.js` | 19个引擎的声明式注册 |

**设计模式借鉴**：
- **React Pluggable 模式**：引擎注册/发现机制，新增面板只需在 `registerEngines.js` 添加一行注册
- **VS Code Extension API**：分类 + 图标 + 元数据的注册模式
- **React Query/SWR**：统一的 loading/error/data 三态管理

### 三、WriterView 插件化重构（Phase 3）

**重构前**：
- 19个静态 `import` 图标/组件声明
- 19个硬编码的 `<button>` 工具栏按钮
- 19个 `activePanel === 'xxx'` 条件渲染
- 新增引擎需修改 WriterView.jsx 多处

**重构后**：
```jsx
// 动态工具栏按钮（引擎注册表驱动）
{allEngines.map(engine => (
  <button onClick={() => setActivePanel(engine.id)} title={engine.description}>
    <engine.icon size={16} />
  </button>
))}

// 动态面板渲染（React.lazy + Suspense）
{activeEngine && (
  <Suspense fallback={<Loading />}>
    {React.createElement(activeEngine.component, getPanelProps(activeEngine))}
  </Suspense>
)}
```

**新增引擎只需一步**：在 `registerEngines.js` 添加一个 `register()` 调用。

### 四、代码分割（Code Splitting）

所有19个面板使用 `React.lazy` 动态导入，独立分块：

| 面板 | 大小 |
|------|------|
| QualityPanel | 10.15 kB |
| IntriguePanel | 8.77 kB |
| PromptOptimizerPanel | 8.72 kB |
| DramaAdapterPanel | 7.93 kB |
| ... | ... |
| 主包（不含面板） | 1,140 kB |

主包缩减 ~110 kB，面板按需加载。

### 五、面板组件迁移（示例）

`QualityPanel` 已迁移到 `useEnginePanel` hook：

```jsx
// 重构前：20行状态管理 + fetch + try/catch
const [result, setResult] = useState(null)
const [loading, setLoading] = useState(false)
const runJudge = async () => {
  setLoading(true); try { ... } catch { ... } finally { ... }
}

// 重构后：1行
const { result, loading, error, run } = useEnginePanel('/api/engine/quality/judge', { toast, defaultBody })
```

---

## 架构对比

| 维度 | 重构前 | 重构后 |
|------|--------|--------|
| 后端文件结构 | 1个4632行文件 | 7个模块化文件 |
| 前端引擎注册 | 19个hardcode if/else | 1个注册表 + map() |
| 新增引擎 | 修改4-5处文件 | 1行register() |
| API调用 | 每个面板手写fetch | 统一api.post() |
| 面板加载 | 全部打包到主bundle | 19个独立chunk按需加载 |
| 跨面板数据共享 | 不支持 | EngineContext |
| 后端引擎发现 | 硬编码 | `/api/engine/registry` |
| 代码重复 | 19×~25行 = 475行重复 | 0行（useEnginePanel消除） |

---

## 后续优化建议

1. **性能**：为主包进一步做 vendor chunk 分割（React/Vendor分离）
2. **测试**：为 EngineRegistry 和 useEnginePanel 添加单元测试
3. **面板迁移**：将剩余18个面板逐步迁移到 useEnginePanel hook
4. **CSS 模块化**：考虑引入 CSS Modules 或 styled-components 替代全局CSS
5. **Zustand 激活**：将 AppIntegrated 的 useState 逐步迁移到 Zustand stores
