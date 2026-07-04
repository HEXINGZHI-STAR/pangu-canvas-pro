# 合并建议与变更汇总（2026-07-04）

## 概要

本建议由自动化助理整理，目标是把最近由自动化/AI 提交的改动整理为可审阅的合并建议（PR 草稿）。主要改动集中在后端 `server/`、新增引擎路由、前端大量文件补全与 CI workflow。该分支仅包含本次合并建议文档，便于在 GitHub 上发起 PR 并开展人工审查。

## 关键改动（来自最近提交）

- 新增/重构后端路由：`server/main.py`、`server/app/routers/engines.py`（19+ 引擎端点）
- 添加无依赖烟雾测试：`server/tests/run_smoke.py`（已将默认端口设为 8005）
- 添加 pytest 风格集成测试：`server/tests/test_api_smoke.py`
- CI 工作流：`.github/workflows/smoke-tests.yml`（在 8005 启动服务并运行 smoke 测试）
- 文档与说明：`server/TESTING.md`, `server/CHANGELOG.md`
- 大量前端文件（`src/`）与演示数据加入/重构
- 保留两个已弃用的实现参考：`server/main_openwrite.py`、`server/main_legacy.py`

## 已识别的问题与冲突点

1. 端口不一致：历史上存在在 `8008` 启动的实例（legacy/openwrite），CI 与 smoke 测试使用 `8005`。已将 `run_smoke.py` 默认端口改为 `8005` 以与 CI 保持一致。
2. 多份实现并存：`main.py`, `main_openwrite.py`, `main_legacy.py` 均含重复或相似路由，需决定保留/合并策略以免维护成本增加。
3. 部分功能分散在 `server/app/...`（引擎）和 `main.py`，需要确认最终路由设计（是否暴露单一入口 `/api/*`，或保留 `/api/engine/*` 作为引擎集）。
4. 依赖与测试：完整的 pytest 集成测试需要在 CI 环境安装 `pytest`、`requests` 等，当前 smoke 测试无需依赖已足够用于快速验证。
5. 文档与责任归属：大量文件由自动化生成/拷贝，需人工核查内容（前端/后端实现契约、样式、敏感信息等）。

## 建议的合并与审核步骤

1. 在 PR 中包含下列检查项（Checklist）：
   - [ ] 确认 `server/main.py` 为最终主服务入口，或列出需合并 `main_openwrite.py` / `main_legacy.py` 的功能清单。
   - [ ] 验证 `/api/*` 路由与前端 `src/AppFull.jsx` 的契约一致（字段名/返回结构）。
   - [ ] 运行 smoke 测试（`python server/tests/run_smoke.py`）并记录输出。
   - [ ] 在联网 CI 环境里安装并运行 `pytest server/tests/test_api_smoke.py`（如果需要更全面覆盖）。
   - [ ] 代码风格与静态检查（可选）。

2. 合并策略建议（分两阶段）：
   - Phase 1（快速合并）: 接受 CI smoke-tests 已通过的变更（`main.py`、`engines.py`、smoke 脚本、CI workflow、文档）。
   - Phase 2（收敛与清理）: 在单独分支逐步迁移/合并 `main_openwrite.py` / `main_legacy.py` 的独有功能到 `main.py`，并最终删除弃用文件；同时把 `requirements-dev.txt` / `pytest` 集成加入 CI。

## PR 标题与描述建议

Title: feat(server): add engines router, smoke tests and CI workflow

Description: |
  本 PR 包含自动化/AI 提交的后端与前端初步合并：
  - 添加 `server/app/routers/engines.py`（引擎集合）并补齐 `server/main.py` 的路由契约；
  - 引入无依赖 smoke 测试 `server/tests/run_smoke.py`（默认端口 8005）并在 CI 中运行；
  - 新增 GitHub Actions workflow `.github/workflows/smoke-tests.yml`；
  请在合并前完成 PR checklist 中列出的校验项。

## 快速复现与验证命令

本地运行 smoke 测试：
```powershell
Set-Location -LiteralPath 'D:\study\近思录\小说\盘古AI\pangu_canvas_pro\server'
.\venv\Scripts\python.exe start_server.py   # 启动服务（端口 8005）
.\venv\Scripts\python.exe tests\run_smoke.py  # 运行 smoke 测试
```

在联网 CI 上运行更完整测试：
```bash
python -m venv venv
source venv/bin/activate
pip install -r server/requirements.txt  # 如果需要
pip install pytest requests
pytest -q server/tests/test_api_smoke.py
```

## 请求 Reviewer 指导

建议指派后端负责人审阅 `server/main.py` 与 `server/app/routers/engines.py` 的路由合并方案，并指示是否需要把 `main_openwrite.py` / `main_legacy.py` 中的特性逐条迁移。

---

（此文件由自动化助理生成，分支：`review/merge-proposal-2026-07-04`）
