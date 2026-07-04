CHANGELOG — 盘古画布后端修复与测试

2026-07-04  作者: 自动化助理

变更摘要:
- 在 `server/main.py` 中补充并对齐前端所需的 API：
  - 新增 `/api/inspiration`、`/api/inspiration/random`、`/api/inspiration/mashup`、`/api/workflow`（参考 `main_openwrite.py` 实现）。
  - 将 `INSPIRATION_SEEDS`、`MATERIAL_LIBRARY` 的返回格式与前端 `AppFull.jsx` 预期保持一致。
  - 修复 `/api/projects` 创建接口兼容前端 `name` 字段（同时保留 `title` 返回值）。
  - 添加 `/api/projects/{project_id}/locations` 路由。
- 添加基础集成/烟雾测试：
  - `server/tests/run_smoke.py`：无第三方依赖的快速 smoke 测试脚本（已在本地通过）。
  - `server/tests/test_api_smoke.py`：更完整的 pytest 风格测试文件（网络环境可安装 pytest 后运行）。
- 启动脚本与运行指南：
  - `server/start_server.py` 用于以 Uvicorn 启动后端（端口 8005）。
  - `server/TESTING.md` 包含运行 smoke 测试的步骤说明。

后续建议:
- CI: 在可联网环境下安装 `pytest` 并将 `tests/` 整体纳入 CI（GitHub Actions / Azure Pipelines）。
- 将 `test_api_smoke.py` 的依赖（requests）加入 `requirements-dev.txt`，并提供一个 `make test` 或 `npm run test` 入口。
- 若需，我可以将 `run_smoke.py` 转为 GitHub Actions 步骤（无需额外依赖，只需启动服务并运行脚本）。
