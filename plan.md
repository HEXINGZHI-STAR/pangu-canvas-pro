# 盘古AI 执行计划

## 当前状态
- 前端：pangu_canvas_pro（React + Vite）已能正常运行
- 后端：FastAPI（app_v7.py）提供主要API
- 数据库：1,635本书，项目/章节表已创建

## 执行路线图

### 阶段A：前端体验优化（本周）

| # | 任务 | 优先级 | 预估时间 | 状态 |
|---|------|--------|----------|------|
| A1 | Agent 角色专属快捷按钮 | P1 | 30min | 🔄 进行中 |
| A2 | Agent 对话持久化到 localStorage | P1 | 20min | ⏳ 待做 |
| A3 | 书库点击打开抽屉修复验证 | P1 | 5min | ⏳ 待验证 |
| A4 | Agent Markdown 消息渲染 | P2 | 20min | ⏳ 待做 |
| A5 | 快捷按钮有对话后隐藏 | P2 | 15min | ⏳ 待做 |

### 阶段B：后端Bug修复（下周）

| # | 任务 | 优先级 | 预估时间 | 状态 |
|---|------|--------|----------|------|
| B1 | api_gateway.py 添加 max_cost_rmb | P1 | 10min | ⏳ 待做 |
| B2 | w2_enhancer.py 创建空类或修复import | P1 | 10min | ⏳ 待做 |
| B3 | stages.py 修复 field() 和 platform 命名 | P1 | 15min | ⏳ 待做 |
| B4 | prompt_builder.py 角色动态读取 | P1 | 15min | ⏳ 待做 |

### 阶段C：架构统一（下下周）

| # | 任务 | 优先级 | 预估时间 | 状态 |
|---|------|--------|----------|------|
| C1 | 统一 api_gateway + ai_client | P2 | 2天 | ⏳ 待做 |
| C2 | 统一 WritingStateManager → ChapterStateManager | P2 | 1天 | ⏳ 待做 |
| C3 | 选择性接入死代码（audit_engine, quality_gate） | P3 | 3天 | ⏳ 待做 |

## 执行原则
1. 每做完一个任务立即构建并测试
2. 前端优先于后端（用户能直接看到效果）
3. 不追求完美，先能跑通再优化
4. 死代码不全部接入，只接有明确价值的

## 今日目标
- [ ] A1 Agent 角色专属快捷按钮
- [ ] A2 Agent 对话持久化
- [ ] A3 验证书库修复
- [ ] B1-B4 后端Bug修复（如时间允许）
