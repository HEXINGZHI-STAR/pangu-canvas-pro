快速测试说明

目标：提供无需额外依赖即可执行的本地烟雾测试步骤，验证后端关键 API。

前提：后端服务已在虚拟环境中启动（示例：127.0.0.1:8005）

启动后端（示例）：

```powershell
Set-Location -LiteralPath 'D:\study\近思录\小说\盘古AI\pangu_canvas_pro\server'
.\venv\Scripts\python.exe start_server.py
```

运行无外部依赖的烟雾测试脚本：

```powershell
Set-Location -LiteralPath 'D:\study\近思录\小说\盘古AI\pangu_canvas_pro\server'
.\venv\Scripts\python.exe tests\run_smoke.py
```

说明：
- `tests/run_smoke.py` 使用标准库发起 HTTP 请求，适合本地快速验证与 CI 前置检查（无需网络安装 pytest）。
- 若需更全面的 `pytest` 集成测试，可在网络可用时在虚拟环境中安装 `pytest` 并运行 `pytest tests/`。
- 前端开发服务器由 `pangu_canvas_pro` 根目录的 `npm run dev` 启动（Vite）。

常见问题：
- 如果端口冲突，检查 `start_server.py` 中的端口或 Vite 的端口。
- 若生成端点返回 422，确认请求体字段与后端 `main.py` 的 Pydantic 模型匹配（例如 `project_id`、`name`/`title` 字段）。
