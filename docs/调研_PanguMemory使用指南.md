# 调研报告 · PanguMemory 使用指南

> 报告时间：2026-07-04
> 报告人：Trae AI（GLM-5.2）
> 调研对象：`pangu_core/memory_layers.py`（三层记忆系统）
> 目的：为其他 AI 提供三层记忆系统的完整接入指南，**本报告不修改任何代码**

---

## 一、系统概览

### 1.1 三层记忆架构

根据 `project_memory.md` 中的记录，PanguMemory 采用三层记忆架构：

| 层级 | 中文名 | 权重 | 容量 | 衰减策略 | 用途 |
|------|--------|------|------|----------|------|
| Working | 工作记忆 | 45% | 50 | 章节结束清空 | 当前章节即时状态 |
| Episodic | 情节记忆 | 30% | 200 | 按时间衰减 | 近期章节事件 |
| Semantic | 语义记忆 | 25% | 1000 | 永不衰减 | 长期事实知识 |

### 1.2 核心约束（来自 project_memory）

- **Memory system (memory_layers.py) must be activated in all Agent processes, particularly during chapter writing and editing**
- **Orchestrator协作链执行结果必须调用 memory.commit_memory() 写入项目记忆**
- **PanguAgent创建/更新角色时必须同步写入PanguMemory的Semantic层和Scratchpad**

---

## 二、记忆条目结构

### 2.1 标准条目格式

```python
{
    "id": "mem_xxx",                    # 唯一ID
    "type": "character_state",          # 条目类型（见 2.2）
    "layer": "working",                 # 所属层
    "content": "林云飞位于书房，心情愤怒",  # 内容
    "importance": 4,                    # 重要度 1-5
    "chapter": 12,                      # 章节号
    "timestamp": "2026-07-04T10:00:00", # 时间戳
    "metadata": {                       # 扩展元数据
        "character_id": "char_001",
        "scene_id": "scene_005"
    }
}
```

### 2.2 条目类型清单（10 种）

| 类型 | 中文名 | 默认层 | 说明 |
|------|--------|--------|------|
| character_state | 角色状态 | working | 当前位置、心情、状态 |
| scene_change | 场景变化 | working | 场景切换、地点变更 |
| action_event | 动作事件 | working | 当前章节发生的动作 |
| plot_event | 剧情事件 | episodic | 已发生的剧情节点 |
| character_development | 角色成长 | episodic | 能力/性格变化 |
| relationship_change | 关系变化 | episodic | 角色间关系变化 |
| world_rule | 世界规则 | semantic | 世界观固定规则 |
| character_profile | 角色档案 | semantic | 角色基础设定 |
| location_info | 地点信息 | semantic | 地点固定信息 |
| foreshadowing | 伏笔 | semantic | 已埋设/已回收伏笔 |

### 2.3 重要度等级（5 级）

| 等级 | 数值 | 标签 | 颜色 | 说明 |
|------|------|------|------|------|
| CRITICAL | 5 | 关键 | #e74c3c | 必须记住，影响后续剧情 |
| HIGH | 4 | 重要 | #e67e22 | 重要信息，强烈推荐注入 |
| MEDIUM | 3 | 一般 | #f1c40f | 一般信息，按需注入 |
| LOW | 2 | 次要 | #27ae60 | 次要信息，预算紧张时可省略 |
| TRIVIAL | 1 | 琐碎 | #95a5a6 | 可省略，仅作记录 |

---

## 三、后端接入指南

### 3.1 基础用法

```python
from pangu_core.memory_layers import PanguMemory

# 初始化（每个项目一个实例）
memory = PanguMemory(project_id="demo")

# 写入工作记忆（章节内）
memory.commit_memory({
    "type": "character_state",
    "layer": "working",
    "content": "林云飞位于书房，心情愤怒",
    "importance": 4,
    "chapter": 12,
})

# 写入情节记忆（章节结束）
memory.commit_memory({
    "type": "plot_event",
    "layer": "episodic",
    "content": "林云飞与师父决裂，离开宗门",
    "importance": 5,
    "chapter": 12,
})

# 写入语义记忆（永久）
memory.commit_memory({
    "type": "character_profile",
    "layer": "semantic",
    "content": "林云飞，男，21岁，剑修，师父为张道人",
    "importance": 5,
})
```

### 3.2 检索记忆

```python
# 按章节检索
entries = memory.retrieve_by_chapter(chapter_num=12)

# 按类型检索
entries = memory.retrieve_by_type(entry_type="character_state")

# 按重要度过滤
entries = memory.retrieve_by_importance(min_importance=3)

# 按角色检索
entries = memory.retrieve_by_character(character_id="char_001")

# 综合检索（推荐）
entries = memory.retrieve(
    chapter_num=12,
    character_ids=["char_001", "char_002"],
    scene_ids=["scene_005"],
    layers=["working", "episodic"],
    min_importance=2,
    limit=20,
)
```

### 3.3 在 Agent 协作链中接入

根据 project_memory 约束：
> Orchestrator协作链执行结果必须调用 memory.commit_memory() 写入项目记忆

```python
from pangu_core.memory_layers import PanguMemory
from pangu_core.agent_orchestrator import AgentOrchestrator, AgentType

class WritingPipeline:
    def __init__(self, project_id):
        self.memory = PanguMemory(project_id=project_id)
        self.orchestrator = AgentOrchestrator(project_id=project_id)

    async def run(self, chapter_num, task):
        # 1. 写作前：检索相关记忆
        context = self.memory.retrieve(
            chapter_num=chapter_num,
            min_importance=3,
            limit=20,
        )

        # 2. 执行协作链
        result = await self.orchestrator.collaborate(
            agents=[AgentType.SCRIBE, AgentType.EDITOR, AgentType.GUARDIAN],
            context=context,
            task=task,
        )

        # 3. 写作后：写入项目记忆（关键约束）
        self.memory.commit_memory({
            "type": "plot_event",
            "layer": "episodic",
            "content": result.draft_summary,
            "importance": 4,
            "chapter": chapter_num,
        })

        return result
```

### 3.4 在 PanguAgent 角色管理中接入

根据 project_memory 约束：
> PanguAgent创建/更新角色时必须同步写入PanguMemory的Semantic层和Scratchpad

```python
from pangu_core.memory_layers import PanguMemory

class PanguAgent:
    def __init__(self, project_id):
        self.memory = PanguMemory(project_id=project_id)

    def create_character(self, character_data):
        # 1. 创建角色（业务逻辑）
        character = self._save_character(character_data)

        # 2. 同步写入 Semantic 层（关键约束）
        self.memory.commit_memory({
            "type": "character_profile",
            "layer": "semantic",
            "content": f"{character.name}，{character.gender}，{character.age}岁，"
                       f"{character.cultivation_level}，{character.background}",
            "importance": 5,
            "metadata": {"character_id": character.id},
        })

        # 3. 同步写入 Scratchpad（关键约束）
        self.memory.update_scratchpad(
            key=f"character_{character.id}",
            value=character.to_dict(),
        )

        return character

    def update_character(self, character_id, updates):
        # 1. 更新角色
        character = self._update_character(character_id, updates)

        # 2. 同步更新 Semantic 层
        self.memory.commit_memory({
            "type": "character_development",
            "layer": "episodic",
            "content": f"{character.name} 发生变化: {updates}",
            "importance": 4,
            "metadata": {"character_id": character.id},
        })

        # 3. 更新 Scratchpad
        self.memory.update_scratchpad(
            key=f"character_{character.id}",
            value=character.to_dict(),
        )

        return character
```

### 3.5 在 GuardianAgent 一致性检查中接入

根据 project_memory 约束：
> GuardianAgent的consistency_check必须正确传递_project_context参数

```python
from pangu_core.memory_layers import PanguMemory

class GuardianAgent:
    def __init__(self, project_id):
        self.memory = PanguMemory(project_id=project_id)

    def consistency_check(self, chapter_text, chapter_num):
        # 1. 从记忆中提取角色档案
        character_profiles = self.memory.retrieve_by_type("character_profile")

        # 2. 从记忆中提取世界规则
        world_rules = self.memory.retrieve_by_type("world_rule")

        # 3. 从记忆中提取伏笔
        foreshadowings = self.memory.retrieve_by_type("foreshadowing")

        # 4. 构建 _project_context
        _project_context = {
            "characters": character_profiles,
            "world_rules": world_rules,
            "foreshadowings": foreshadowings,
            "chapter_num": chapter_num,
        }

        # 5. 执行一致性检查（必须传递 _project_context）
        issues = self._check_consistency(chapter_text, _project_context)
        return issues
```

---

## 四、前端接入指南

### 4.1 使用 memoryHelpers.js

```javascript
import {
  MEMORY_LAYERS,
  calculateTokenBudget,
  formatMemoryEntry,
  sortByImportance,
  groupByLayer,
  buildMemoryPromptSection,
  summarizeMemory,
} from '../utils/memoryHelpers'

// 1. 计算 Token 预算分配
const budget = calculateTokenBudget(2000)
// { working: 900, episodic: 600, semantic: 500 }

// 2. 格式化记忆条目
const text = formatMemoryEntry({
  type: 'character_state',
  content: '林云飞位于书房，心情愤怒',
  importance: 4,
  chapter: 12,
})
// "[角色状态][重要] 第12章 林云飞位于书房，心情愤怒"

// 3. 按重要度排序
const sorted = sortByImportance(entries)

// 4. 按层分组
const grouped = groupByLayer(entries)
// { working: [...], episodic: [...], semantic: [...] }

// 5. 生成 Prompt 注入片段
const promptSection = buildMemoryPromptSection(entries, 'episodic')
```

### 4.2 在 React 组件中使用

```jsx
import { useMemo } from 'react'
import {
  MEMORY_LAYERS,
  MEMORY_LAYER_ORDER,
  getMemoryLayerName,
  getMemoryLayerColor,
  groupByLayer,
  summarizeMemory,
} from '../utils/memoryHelpers'

function MemoryPanel({ entries }) {
  const grouped = useMemo(() => groupByLayer(entries), [entries])
  const stats = useMemo(() => summarizeMemory(entries), [entries])

  return (
    <div className="memory-panel">
      <h3>三层记忆系统</h3>
      <div className="stats">
        总条目: {stats.total} | 平均重要度: {stats.avgImportance.toFixed(2)}
      </div>
      {MEMORY_LAYER_ORDER.map((layerId) => {
        const layer = MEMORY_LAYERS[layerId]
        const layerEntries = grouped[layerId] ?? []
        return (
          <div key={layerId} style={{ borderColor: layer.color }}>
            <h4 style={{ color: layer.color }}>
              {layer.name} ({layerEntries.length})
            </h4>
            <p className="description">{layer.description}</p>
            <ul>
              {layerEntries.map((entry) => (
                <li key={entry.id}>{formatMemoryEntry(entry)}</li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
```

### 4.3 与 PromptBuilder 协同

```javascript
import { applyStagePreset, estimateTokens } from './promptHelpers'
import {
  calculateTokenBudget,
  buildMemoryPromptSection,
} from './memoryHelpers'

// 1. 获取 W2 阶段的层启用状态
const layerStates = applyStagePreset('W2')

// 2. 估算总 Token 预算
const totalTokens = estimateTokens(layerStates)

// 3. 计算记忆层（L11）的 Token 分配
const memoryBudget = calculateTokenBudget(totalTokens * 0.3)  // 假设记忆占 30%

// 4. 按预算裁剪记忆条目
const trimmed = {
  working: trimToTokenBudget(
    sortByImportance(entriesByLayer.working),
    memoryBudget.working
  ),
  episodic: trimToTokenBudget(
    sortByImportance(entriesByLayer.episodic),
    memoryBudget.episodic
  ),
  semantic: trimToTokenBudget(
    sortByImportance(entriesByLayer.semantic),
    memoryBudget.semantic
  ),
}

// 5. 生成 Prompt 片段
const prompt = [
  buildMemoryPromptSection(trimmed.working, 'working'),
  buildMemoryPromptSection(trimmed.episodic, 'episodic'),
  buildMemoryPromptSection(trimmed.semantic, 'semantic'),
].filter(Boolean).join('\n\n')
```

---

## 五、API 端点参考

### 5.1 已有端点

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/agent/memory/{project_id}` | GET | 获取项目记忆 |

### 5.2 建议新增端点（供其他 AI 实现时参考）

| 端点 | 方法 | 描述 | 请求体 |
|------|------|------|--------|
| `/api/memory/{project_id}` | GET | 获取所有记忆 | `?layer=&type=&min_importance=&limit=` |
| `/api/memory/{project_id}/commit` | POST | 写入记忆 | `{type, layer, content, importance, chapter}` |
| `/api/memory/{project_id}/retrieve` | POST | 综合检索 | `{chapter_num, character_ids, scene_ids, layers, min_importance, limit}` |
| `/api/memory/{project_id}/scratchpad` | GET | 获取 Scratchpad | - |
| `/api/memory/{project_id}/scratchpad` | PUT | 更新 Scratchpad | `{key, value}` |
| `/api/memory/{project_id}/stats` | GET | 记忆统计 | - |
| `/api/memory/{project_id}/clear/working` | POST | 清空工作记忆 | - |

---

## 六、最佳实践

### 6.1 记忆注入时机

| 时机 | 操作 | 层 |
|------|------|----|
| 章节开始 | 检索 working + episodic | 注入到 PromptBuilder L11 |
| 章节进行中 | 实时更新 working | 不注入，仅记录 |
| 章节结束 | working → episodic 迁移 | 清空 working |
| 角色创建/更新 | 写入 semantic | 永久存储 |
| 伏笔埋设 | 写入 semantic | 永久存储 |
| 伏笔回收 | 更新 semantic | 标记已回收 |

### 6.2 Token 预算控制

```python
# 后端示例：在 PromptBuilder 中控制 Token 预算
def build_memory_prompt(memory, total_budget):
    # 1. 按权重分配预算
    budgets = {
        "working": int(total_budget * 0.45),
        "episodic": int(total_budget * 0.30),
        "semantic": int(total_budget * 0.25),
    }

    # 2. 各层按重要度排序后裁剪
    sections = []
    for layer, budget in budgets.items():
        entries = memory.retrieve_by_layer(layer)
        sorted_entries = sorted(entries, key=lambda e: -e.importance)
        trimmed = trim_to_budget(sorted_entries, budget)
        sections.append(build_section(trimmed, layer))

    return "\n\n".join(sections)
```

### 6.3 记忆衰减策略

```python
# 后端示例：情节记忆按时间衰减
def decay_episodic_memory(memory, current_chapter):
    entries = memory.retrieve_by_layer("episodic")
    for entry in entries:
        chapter_diff = current_chapter - entry.chapter
        if chapter_diff > 50:
            # 50 章前的记忆，重要度降 2 级
            entry.importance = max(1, entry.importance - 2)
        elif chapter_diff > 20:
            # 20 章前的记忆，重要度降 1 级
            entry.importance = max(1, entry.importance - 1)

        # 重要度为 0 的删除
        if entry.importance <= 0:
            memory.delete(entry.id)
```

### 6.4 与 ConsistencyGraph 协同

```python
# 后端示例：一致性检查时从记忆中获取上下文
def consistency_check(memory, chapter_text, chapter_num):
    # 1. 从 semantic 层获取固定规则
    world_rules = memory.retrieve_by_type("world_rule")
    character_profiles = memory.retrieve_by_type("character_profile")

    # 2. 从 episodic 层获取近期事件
    recent_events = memory.retrieve(
        layers=["episodic"],
        min_importance=3,
        limit=50,
    )

    # 3. 从 semantic 层获取伏笔
    foreshadowings = memory.retrieve_by_type("foreshadowing")

    # 4. 构建检查上下文
    context = {
        "world_rules": world_rules,
        "characters": character_profiles,
        "recent_events": recent_events,
        "foreshadowings": foreshadowings,
    }

    # 5. 调用 ConsistencyGraph 检查
    return consistency_graph.check(chapter_text, context)
```

---

## 七、与其他资源协同

### 7.1 与规则文件协同

| 规则文件 | 用途 | 协同方式 |
|---------|------|---------|
| `character_rules.json` | 角色一致性规则 | character_profile 类型记忆校验 |
| `world_rules.json` | 世界规则一致性 | world_rule 类型记忆校验 |
| `plot_rules.json` | 情节规则一致性 | plot_event / foreshadowing 记忆校验 |

### 7.2 与前端工具协同

| 工具文件 | 协同方式 |
|---------|---------|
| `memoryHelpers.js` | 前端展示和 Token 预算 |
| `promptHelpers.js` | L11 记忆层注入 |
| `consistencyHelpers.js` | 一致性检查结果展示 |
| `qualityHelpers.js` | Step 1 记忆更新展示 |

### 7.3 与 Agent 协同

| Agent | 记忆使用方式 |
|-------|-------------|
| ARCHITECT | 写入 world_rule / character_profile |
| SCRIBE | 检索 working + episodic，写入 plot_event |
| EDITOR | 检索 character_profile，更新 character_development |
| GUARDIAN | 检索 semantic 层，执行 consistency_check |
| CURATOR | 管理所有记忆的增删改查 |

---

## 八、常见问题

### 8.1 记忆条目过多导致 Token 超限

**解决方案**：
1. 按重要度排序，仅注入 importance >= 3 的条目
2. 使用 `trimToTokenBudget` 在预算内裁剪
3. 按 45/30/25 比例分配三层预算

### 8.2 工作记忆未及时清空

**解决方案**：
- 章节结束时强制调用 `memory.clear_layer("working")`
- 工作记忆迁移到情节记忆：`memory.migrate("working", "episodic")`

### 8.3 角色档案未同步到 Semantic 层

**解决方案**：
- 根据 project_memory 约束，PanguAgent 创建/更新角色时必须同步写入
- 参见本指南 3.4 节的代码示例

### 8.4 协作链结果未写入记忆

**解决方案**：
- 根据 project_memory 约束，Orchestrator 协作链执行结果必须调用 `memory.commit_memory()`
- 参见本指南 3.3 节的代码示例

---

## 九、检查清单

接入 PanguMemory 时请逐项确认：

- [ ] 已创建 PanguMemory 实例（每个项目一个）
- [ ] 在 WritingPipeline.run() 中章节结束后调用 commit_memory()
- [ ] 在 PanguAgent.create_character() 中同步写入 Semantic 层和 Scratchpad
- [ ] 在 PanguAgent.update_character() 中同步更新 Semantic 层和 Scratchpad
- [ ] 在 GuardianAgent.consistency_check() 中正确传递 _project_context 参数
- [ ] 在 PromptBuilder L11 层注入记忆
- [ ] 按 45/30/25 比例分配 Token 预算
- [ ] 章节结束时清空 working 层
- [ ] 重要度分级使用 1-5 数值
- [ ] 记忆条目包含 type/layer/content/importance 字段

---

> 报告结束。其他 AI 可根据本指南接入 PanguMemory，如需进一步配合请通过项目协同渠道联系。
