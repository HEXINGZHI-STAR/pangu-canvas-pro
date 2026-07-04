# 盘古AI v3.0 开源工具深度调研 & 融合整合方案

> 调研日期：2026-07-01
> 对标：OpenWrite / WareWoolf / ai-novel-writing-assistant (AsheGeisha) / NovelCrafter / SillyTavern
> 内部资产：pangu_core 18个引擎模块 + data_bridge 16,579本书数据

---

## 一、核心发现：盘古AI已经是一座"沉睡的金矿"

### 1.1 pangu_core 引擎全景（18个模块，全部完工但零接入）

| # | 模块 | 融合的开源概念 | 功能 | 前端接入状态 |
|---|------|--------------|------|-------------|
| 1 | `consistency_graph.py` | **InkOS** 快照 + **LaoTzu Writer** 因果DAG | 实体一致性检查、关系矛盾检测、伏笔生命周期管理、世界状态快照/diff | ❌ 零接入 |
| 2 | `quality_judge.py` | **novel-writer-plugin** 9维评分 + **AutoNovel** ABC伏笔 | 9维质量评分、120条AI黑名单检测、4平台硬性门槛、5视角交叉验证 | ❌ 零接入 |
| 3 | `narrative_engine.py` | **FABLE** NER + **ai_writers_workshop** 英雄之旅 + **CharacterGPT** 大五人格 | 实体提取、12阶段英雄之旅分析、角色大五人格重建 | ❌ 零接入 |
| 4 | `w2_enhancer.py` | **short-drama** 题材基因 + **novel-writer** Spec-Kit + **ai-novel-lab** 爽文定律 | 13题材基因、5种钩子系统、4层反派体系、章节节奏曲线 | ❌ 零接入 |
| 5 | `character_enhancer.py` | 11,000+本玄幻小说分析 | 五感描写词库、大五人格→行为映射、5种出场模板 | ❌ 零接入 |
| 6 | `proofreader.py` | **pycorrector** + **ai-proofread** | 中文校对：的地得、错别字、数字规范、标点规范 | ❌ 零接入 |
| 7 | `prompt_optimizer.py` | **SPO** 自监督提示优化 | 基于评分反馈自动调整写作约束，趋势追踪 | ❌ 零接入 |
| 8 | `terminology_checker.py` | **GalTransl** GPT字典 | 人名/地名/物品名一致性检查，Levenshtein变体检测 | ❌ 零接入 |
| 9 | `human_fingerprint.py` | **DiversityTuning** | 学习作者编辑偏好（删了什么/加了什么），生成个性化prompt注入 | ❌ 零接入 |
| 10 | `intrigue_engine.py` | **AI_Diplomacy** 多Agent博弈 + 狄仁杰侦探 | 权谋网络构建、背叛检测、自动生成章节级权谋事件 | ❌ 零接入 |
| 11 | `drama_adapter.py` | **huobao-drama** 短剧引擎 | 小说→短剧脚本转换、AI配音分配、社交媒体推广片段生成 | ❌ 零接入 |
| 12 | `plot_enhancer.py` | **StoryDaemon** 张力追踪 + **Tolkien** 分支 + **PlotPilot** 伏笔注册 | 张力心电图、反转生成、替代分支探索 | ❌ 零接入 |
| 13 | `taste_rules.py` | **taste-skill** 品味系统 | 7条通用品味规则 + 小说/对话/动作专项规则 | ❌ 零接入 |
| 14 | `context_router.py` | **OpenCE** + **Kontxt** + **Context Diamond** | 21引擎动态选择，解决知识过载，多因素相关性评分 | ❌ 零接入 |
| 15 | `model_router.py` | **ModelCascade** | 任务复杂度评估→自动选择最优模型降本 | ❌ 零接入 |
| 16 | `token_compressor.py` | **Headroom** | 提示词token压缩60-95%，三级压缩策略 | ❌ 零接入 |
| 17 | `template_bridge.py` | GEPA + CrewAI | 多引擎中央聚合器，跨引擎知识查询，协作知识池 | ❌ 零接入 |
| 18 | `data_bridge.py` | 16,579本真实书籍 SQLite | 题材风格档案、平台基准、质量校准、相似书推荐 | ❌ 零接入 |

### 1.2 当前接入情况

**已接入前端的pangu_core模块（仅3个）：**
- `style_fingerprint.py` — 12维文风指纹分析
- `beat_sheet.py` — 节拍表模板库
- `BookImporter` — 书籍导入分析

**其余15个引擎模块 + 3个桥接/工具模块 = 18个模块完全闲置！**

---

## 二、开源竞品对标分析

### 2.1 OpenWrite (ilrein) — 对标结果

| OpenWrite功能 | 盘古现状 | 差距 |
|--------------|---------|------|
| Codex系统（角色/地点/传说/情节点） | 已有Codex数据库+前端UI（CodexView） | ✅ 基本对齐 |
| AI助手（了解项目上下文） | 已有CopilotPanel雏形 | ⚠️ 上下文感知弱 |
| 多AI提供商（OpenRouter/OpenAI/Anthropic/Ollama等7个） | 仅硅基流动+DeepSeek | ❌ 需扩展 |
| 自动保存+实时字数 | 有 | ✅ 对齐 |
| API Key AES-GCM加密 | 无 | ❌ 缺失 |
| 导出 Markdown/DOCX/EPUB | 仅TXT | ❌ 不足 |
| 故事画布（可视化情节） | 已有React Flow画布 | ✅ 对齐 |
| 流式AI响应 | 有（SSE） | ✅ 对齐 |

### 2.2 WareWoolf — 对标结果

| WareWoolf功能 | 盘古现状 | 差距 |
|--------------|---------|------|
| 极简三面板（章节目录/编辑器/笔记） | 新版Shell已有三栏布局 | ✅ 对齐 |
| 纯键盘操作 | ShortcutHelp面板 | ✅ 对齐 |
| Corkboard（软木板卡片系统） | CorkboardView已实现 | ✅ 对齐 |
| Outliner大纲工具 | 有 | ✅ 对齐 |
| .epub导出 | 无 | ❌ 需补充 |
| .docx导出+封面页 | 仅TXT | ❌ 需补充 |
| MarkdownFic格式 | 无 | ⚠️ 可考虑 |
| 每章独立文件（性能优化） | JSON文件存储 | ⚠️ 不同方案 |
| writerDeck优化（文件管理/WiFi/电池） | 桌面Web应用 | ⚠️ 定位不同 |
| Alt键唤出菜单（无可见菜单） | 有顶部标题栏 | ⚠️ 设计选择 |

### 2.3 ai-novel-writing-assistant (AsheGeisha) — 对标结果

这是目前最全面的开源AI写作系统，15个写作阶段，与盘古的重叠度极高：

| ai-novel功能 | 盘古对应模块 | 差距 |
|-------------|-------------|------|
| **AI自动导演开书**（灵感→多套方向候选） | 无专门模块 | ❌ 需新增 |
| **项目设定/Novel Setup**（目标读者/卖点/前30章承诺） | 无 | ❌ 需新增 |
| **故事宏观规划**（整本走向/阶段升级/长线兑现） | BeatSheet | ⚠️ 可以扩展 |
| **角色准备**（卷级职责/关系阶段/缺席风险/AI角色阵容） | character_enhancer.py | ❌ 引擎已有，UI未接入 |
| **卷战略/卷骨架**（分卷方式/每卷使命/升级节点/尾钩子） | 无 | ❌ 需新增 |
| **节奏/拆章**（节奏板/开卷抓手/章节列表批生成） | beat_sheet.py | ⚠️ 可以扩展 |
| **章节执行**（三栏主路径/流式输出/审计视角） | Pipeline API | ✅ 已对齐 |
| **写法引擎**（写法资产保存/绑定/试写/反AI规则） | style_fingerprint + taste_rules.py | ⚠️ engine已有，UI未接入 |
| **世界观系统**（结构化资产/深化问答/一致性检查） | consistency_graph.py + terminology_checker.py | ❌ engine已有，UI未接入 |
| **知识库RAG**（文档管理/向量检索/拆书回灌） | 文档中提及但未实现 | ❌ 需开发 |
| **拆书分析**（结构化知识提取/文风转写法资产） | data_bridge已有16,579本书 | ❌ engine已有，UI未接入 |
| **整本生产主链**（状态追踪/失败原因/下一步建议） | Pipeline | ⚠️ 可扩展 |
| **任务中心**（后台任务/排队/执行状态） | 无 | ❌ 需新增 |
| **流派管理**（推进模式/兑现方式/冲突边界） | w2_enhancer的13题材基因 | ❌ engine已有，UI未接入 |

---

## 三、外部工具可借鉴的独特能力

### 3.1 NovelCrafter — Codex智能填充

NovelCrafter最独特的功能是**用AI自动填充Codex空白**——输入角色名，自动生成外貌、性格、背景故事；输入地点，自动生成环境描写。这在盘古中完全可以用 character_enhancer + w2_enhancer 实现。

### 3.2 SillyTavern — WorldInfo/Lorebook

SillyTavern的**WorldInfo（世界书）**系统是一个触发器驱动的上下文注入系统——当AI输出中出现某个关键词时，自动注入对应的世界观信息。这与盘古的 context_router.py 概念高度重叠，但SillyTavern的UI设计更直观。

### 3.3 WareWoolf — Corkboard + .epub

WareWoolf用纯文本Markdown文件做Corkboard（project_corkboard.txt），兼作大纲工具。这种"一个文件同时是大纲、卡片墙、工作记录"的思路值得学习。其.epub导出功能也极其实用。

---

## 四、融合整合方案：三阶段唤醒

### Phase 1: "唤醒沉睡引擎" — 将已有pangu_core模块接入前端（优先级最高）

这些模块代码已写完、测试过、有文档，只是没有UI。接入成本最低，收益最大。

#### W1: 写作增强线（4个模块）

| 模块 → UI | 功能描述 | 接入方式 |
|-----------|---------|---------|
| `w2_enhancer.py` → WriterView侧边栏 | 题材基因选择器 + 钩子类型切换 + 反派层级滑块 + 节奏曲线可视化 | 前端新增 W2ConfigPanel 组件 |
| `character_enhancer.py` → CodexView角色详情 | 角色卡片增加"感官档案"标签 + 出场模板预览 + 性格外化建议 | 扩展 CodexView 角色卡片 |
| `taste_rules.py` → 全局writing setting | 品味规则开关面板（7条通用规则可选启用） | 前端新增 TasteSettings 面板 |
| `proofreader.py` → WriterView工具栏 | "一键校对"按钮 + 校对报告弹窗（的地得/错别字/数字规范高亮） | 新增API端点 + 前端 ProofreadPanel |

#### W1: 质量保障线（3个模块）

| 模块 → UI | 功能描述 | 接入方式 |
|-----------|---------|---------|
| `quality_judge.py` → WriterView评审面板 | 9维评分雷达图 + 120条AI黑名单检测结果 + 平台合规检查 | 新增API端点 + 前端 QualityPanel 组件 |
| `consistency_graph.py` → CodexView一致性面板 | 实体一致性热力图 + 伏笔追踪时间线 + 世界状态快照对比 | 新增API端点 + 前端 ConsistencyPanel |
| `terminology_checker.py` → CodexView术语面板 | 术语注册表 + 别名检测 + 变体告警 | 扩展 CodexView |

#### W2: 智能编排线（4个模块）

| 模块 → UI | 功能描述 | 接入方式 |
|-----------|---------|---------|
| `context_router.py` → Pipeline设置 | 21引擎知识注入开关面板 + Token预算滑块 | 新增 RouterConfig 组件 |
| `model_router.py` → 全局API设置 | 多模型配置 + 自动路由策略 + 成本统计 | 扩展 API设置面板 |
| `token_compressor.py` → Pipeline设置 | 压缩级别选择（轻/中/激进） + 预估节省量 | 集成到 RouterConfig |
| `prompt_optimizer.py` → Pipeline反馈环 | 各维度评分趋势图 + 约束变更历史 | 新增 OptimizationPanel |

### Phase 2: "融合外部精华" — 借鉴开源工具的最佳实践

#### W3: 灵感与规划增强（借鉴 ai-novel-writing-assistant）

| 新功能 | 借鉴来源 | 实现方式 |
|--------|---------|---------|
| **AI导演开书** | ai-novel 的自动导演 | 灵感输入 → LLM生成3-5套方向候选 → 用户选择/反馈修正 |
| **Novel Setup** | ai-novel 的项目设定 | 目标读者/核心卖点/阅读感受/前N章承诺的表单式引导 |
| **卷战略规划** | ai-novel 的卷骨架 | 分卷面板 + 每卷使命/升级节点/尾钩子编辑 |
| **流派管理** | ai-novel + w2_enhancer | 13题材基因可视化选择 + 推进模式配置 |

#### W3-W4: Codex智能填充（借鉴 NovelCrafter）

| 新功能 | 实现方式 |
|--------|---------|
| **AI自动生成角色** | character_enhancer生成外貌/性格/背景 → 用户确认/修改 |
| **AI自动生成地点** | LLM根据题材自动生成场景描写 + 五感细节 |
| **AI填充传说条目** | consistency_graph的世界状态 → 自动生成前后因果 |
| **Codex→AI上下文自动注入** | 类似SillyTavern WorldInfo，写作时自动注入相关Codex条目 |

#### W4: 多格式导出（借鉴 WareWoolf）

| 新功能 | 实现方式 |
|--------|---------|
| **Markdown导出** | 章节→标准Markdown（含元数据frontmatter） |
| **.docx导出** | python-docx生成，含封面页 + 页眉页码 |
| **.epub导出** | ebooklib生成电子书，含目录 + 封面 |
| **MarkdownFic导出** | WareWoolf兼容的轻量标记格式 |

### Phase 3: "Agent化全流程" — 多Agent协作系统

#### W5-W8: 六Agent协作（借鉴 ai-novel + CrewAI + template_bridge）

| Agent | 职责 | 依赖引擎 |
|-------|------|---------|
| **灵感Agent** | 从灵感生成多套方向候选 | w2_enhancer题材基因 |
| **大纲Agent** | 构建故事主线/节拍结构 | beat_sheet + narrative_engine英雄之旅 |
| **角色Agent** | 生成角色设定/关系网 | character_enhancer + consistency_graph |
| **章节Agent** | 按大纲+Codex生成正文 | w2_enhancer + template_bridge |
| **编辑Agent** | 润色+评审+校对 | quality_judge + proofreader + taste_rules |
| **推广Agent** | 书名/简介/推广文案/短剧脚本 | drama_adapter |
| **协调Agent** | 调度+状态管理+质量门控 | context_router + prompt_optimizer |

---

## 五、技术实施细节

### 5.1 后端API新增端点（为18个引擎每个暴露API）

```python
# 写作增强
POST /api/engine/w2/enhance          # w2_enhancer 生成增强prompt
POST /api/engine/character/enhance   # character_enhancer 角色描写增强
POST /api/engine/taste/check         # taste_rules 品味评分
POST /api/engine/proofread           # proofreader 校对

# 质量保障
POST /api/engine/quality/judge       # quality_judge 9维评审
POST /api/engine/consistency/check   # consistency_graph 一致性检查
POST /api/engine/terminology/check   # terminology_checker 术语检查

# 智能编排
POST /api/engine/context/route       # context_router 知识路由
POST /api/engine/model/route         # model_router 模型路由
POST /api/engine/token/compress      # token_compressor 压缩

# 分析与规划
POST /api/engine/narrative/analyze   # narrative_engine 叙事分析
POST /api/engine/plot/enhance        # plot_enhancer 剧情增强
POST /api/engine/intrigue/generate   # intrigue_engine 权谋生成

# 数据与指纹
POST /api/engine/fingerprint/learn   # human_fingerprint 学习
GET  /api/engine/data/genre-styles   # data_bridge 题材风格
GET  /api/engine/data/benchmarks     # data_bridge 平台基准
```

### 5.2 前端组件对应关系

```
src/components/
├── WritingEnhance/
│   ├── W2ConfigPanel.jsx       ← w2_enhancer
│   ├── TasteSettings.jsx       ← taste_rules
│   ├── ProofreadPanel.jsx      ← proofreader
│   └── OptimizationPanel.jsx   ← prompt_optimizer
├── Quality/
│   ├── QualityRadar.jsx        ← quality_judge
│   ├── ConsistencyPanel.jsx    ← consistency_graph
│   └── TermPanel.jsx           ← terminology_checker
├── Intelligence/
│   ├── RouterConfig.jsx        ← context_router + token_compressor
│   └── ModelConfig.jsx         ← model_router
├── Planning/
│   ├── DirectorMode.jsx        ← AI导演（新）
│   ├── NovelSetup.jsx          ← 项目设定（新）
│   └── VolumePlanner.jsx       ← 卷战略（新）
└── Export/
    ├── ExportPanel.jsx         ← 多格式导出（新）
    └── DramaAdapter.jsx        ← drama_adapter
```

---

## 六、优先级排序

按"投入产出比"排列：

| 优先级 | 模块 | 已有代码 | 前端工作量 | 用户价值 | 预估周期 |
|--------|------|---------|-----------|---------|---------|
| **P0** | quality_judge → 评审面板 | ✅ 1,500行 | 小（1组件） | 极高 | 1天 |
| **P0** | w2_enhancer → 题材配置 | ✅ 800行 | 中（1组件） | 极高 | 1.5天 |
| **P0** | proofreader → 一键校对 | ✅ 200行 | 小（1组件） | 高 | 0.5天 |
| **P1** | character_enhancer → 角色增强 | ✅ 300行 | 中（扩展CodexView） | 高 | 1天 |
| **P1** | consistency_graph → 一致性面板 | ✅ 600行 | 中（1组件） | 高 | 1.5天 |
| **P1** | taste_rules → 品味设置 | ✅ 100行 | 小（1组件） | 中 | 0.5天 |
| **P2** | terminology_checker → 术语面板 | ✅ 300行 | 小（扩展） | 中 | 0.5天 |
| **P2** | context_router → 路由配置 | ✅ 400行 | 中 | 中 | 1天 |
| **P2** | prompt_optimizer → 反馈环 | ✅ 200行 | 中 | 中 | 1天 |
| **P3** | narrative_engine → 叙事分析 | ✅ 800行 | 大（3组件） | 中 | 2天 |
| **P3** | drama_adapter → 短剧适配 | ✅ 700行 | 中（1组件） | 中 | 1天 |
| **P3** | plot_enhancer → 剧情增强 | ✅ 400行 | 中 | 中 | 1天 |
| **P3** | human_fingerprint → 学习 | ✅ 200行 | 小（1组件） | 低（需积累数据） | 1天 |
| **P3** | intrigue_engine → 权谋 | ✅ 600行 | 大 | 低（特定题材） | 2天 |
| **P3** | model_router + token_compressor | ✅ 300行 | 小 | 中（成本节省） | 1天 |
| **P4** | AI导演 + Novel Setup（新） | 需从零开发 | 大 | 极高 | 3天 |
| **P4** | 多Agent协作系统 | 需从零开发 | 大 | 极高 | 5天 |
| **P4** | 多格式导出（.docx/.epub） | 需从零开发 | 中 | 高 | 2天 |

**总计预估：约25个工作日覆盖全部P0-P4。**

---

## 七、结论

盘古AI当前最大的问题不是"功能不够"，而是**"宝藏已埋好，但没挖出来"**——pangu_core的18个引擎模块代码质量高、设计有深度、与开源项目对标清晰，但全部闲置在后端，前端零接入。

建议立即从**P0三个模块**开始（quality_judge评审面板 + w2_enhancer题材配置 + proofreader一键校对），这3个模块加起来前端工作量不到3天，但能让写作体验有质的飞跃。
