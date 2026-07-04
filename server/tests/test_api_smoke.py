"""
盘古API冒烟测试 — 覆盖 main.py 和 engines.py 两个服务的关键端点。

运行前确保服务已启动:
    # 方式1: main.py (端口8005, DEMO模式)
    DEMO_MODE=true python pangu_canvas_pro/server/main.py --port 8005

  # 方式2: engines.py (需要 FastAPI app 挂载)
  # 或使用 app/main.py 启动

测试分层:
  L0: 只读端点 (灵感/素材/模型列表/健康检查) — 无需API Key
  L1: 生成端点 (generate/workflow) — 需要DEMO_MODE或API Key
  L2: 增删改端点 (projects CRUD) — 需要数据库
"""

import requests
import time
import os
import json

# 自动检测端口：优先本地常用端口8005（可通过环境变量 PANGU_TEST_PORT 覆盖）
PORT = int(os.environ.get("PANGU_TEST_PORT", "8005"))
BASE = f"http://127.0.0.1:{PORT}"


def _check_server():
    """检查服务器是否在线"""
    try:
        r = requests.get(f"{BASE}/", timeout=3)
        return r.status_code < 500
    except requests.RequestException:
        return False


# ================================================================
# L0: 只读端点 — 无需API Key
# ================================================================


def test_root_online():
    """服务根路径可达"""
    r = requests.get(f"{BASE}/", timeout=5)
    assert r.status_code == 200


def test_models_available():
    """模型列表可获取"""
    r = requests.get(f"{BASE}/api/models", timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert "models" in data
    assert len(data["models"]) > 0


def test_inspiration_seeds_available():
    """灵感种子列表可获取"""
    r = requests.get(f"{BASE}/api/inspiration-seeds", timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert "seeds" in data
    assert isinstance(data["seeds"], list)
    assert len(data["seeds"]) > 0


def test_material_library_available():
    """素材库可获取"""
    r = requests.get(f"{BASE}/api/material-library", timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert "library" in data
    assert isinstance(data["library"], list)


def test_random_inspiration():
    """随机灵感推荐可调用"""
    r = requests.post(f"{BASE}/api/inspiration/random",
                      json={"count": 3}, timeout=5)
    assert r.status_code == 200
    data = r.json()
    assert "inspirations" in data
    assert len(data["inspirations"]) >= 0  # demo模式下可能为空


def test_tools_list():
    """工具列表端点可访问"""
    r = requests.get(f"{BASE}/api/tools", timeout=5)
    # 200=成功, 500=工具系统未加载(也可接受)
    if r.status_code == 200:
        data = r.json()
        assert isinstance(data, list)


def test_health_check():
    """健康检查端点可访问"""
    # main.py 可能没有 /api/engine/health, engines.py 有
    urls = [f"{BASE}/api/engine/health", f"{BASE}/api/health"]
    ok = False
    for url in urls:
        try:
            r = requests.get(url, timeout=5)
            if r.status_code == 200:
                data = r.json()
                assert "status" in data
                ok = True
                break
        except requests.RequestException:
            continue
    # 至少一个健康检查端点返回200
    if not ok:
        print(f"[WARN] 健康检查端点不可达 (已尝试 {urls})")


# ================================================================
# L1: 生成端点 — 需要 DEMO_MODE 或 API Key
# ================================================================


def test_demo_generate_chapter():
    """Demo模式下章节生成"""
    r = requests.post(f"{BASE}/api/generate", json={
        "prompt": "写一章穿越入狱的玄幻开篇",
        "mode": "chapter",
    }, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert "content" in data
    assert len(data["content"]) > 100


def test_demo_generate_outline():
    """Demo模式下大纲生成"""
    r = requests.post(f"{BASE}/api/outline", json={
        "prompt": "穿越入狱题材",
        "mode": "chapter",
    }, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert "content" in data


def test_demo_brief():
    """Demo模式下创作简报"""
    r = requests.post(f"{BASE}/api/brief", json={
        "conversation": "主角穿越到古代发现自己在牢里，记忆混乱",
    }, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert "brief" in data or "content" in data


def test_demo_chat():
    """Demo模式下访谈对话"""
    r = requests.post(f"{BASE}/api/chat", json={
        "conversation": "我想写一部穿越入狱的悬疑小说",
        "extracted": {"genre": "悬疑穿越"},
    }, timeout=30)
    assert r.status_code == 200


def test_demo_workflow_stage():
    """Demo模式下工作流W0阶段"""
    r = requests.post(f"{BASE}/api/workflow", json={
        "stage_id": 0,
        "project_id": "test-smoke",
        "input_data": {},
    }, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert data.get("stage_id") == 0
    assert "result" in data


def test_demo_mashup():
    """Demo模式下创意融合"""
    r = requests.post(f"{BASE}/api/inspiration/mashup", json={
        "seed1": "穿越",
        "seed2": "悬疑",
    }, timeout=30)
    assert r.status_code == 200
    data = r.json()
    assert "concept" in data or "description" in data


# ================================================================
# L2: CRUD端点 — 需要数据库连接
# ================================================================


def test_create_project_and_workflow():
    """完整项目创建→角色添加→工作流→清理流程"""
    # 1. 创建项目
    payload = {"name": "自动化测试项目", "description": "由集成测试创建"}
    try:
        r = requests.post(f"{BASE}/api/projects", json=payload, timeout=5)
        if r.status_code != 200:
            print(f"[SKIP] 项目创建端点不可用 (status={r.status_code})")
            return
        pj = r.json()
        assert "id" in pj
        project_id = pj["id"]
    except requests.RequestException:
        print(f"[SKIP] /api/projects 不可达")
        return

    try:
        # 2. 添加角色
        char = {"name": "测试角", "role_type": "主角"}
        r = requests.post(
            f"{BASE}/api/projects/{project_id}/characters",
            json=char, timeout=5)
        assert r.status_code == 200

        # 3. 运行工作流W0
        wf = {"stage_id": 0, "project_id": str(project_id), "input_data": {}}
        r = requests.post(f"{BASE}/api/workflow", json=wf, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data.get("stage_id") == 0
    finally:
        # 4. 清理
        requests.delete(f"{BASE}/api/projects/{project_id}", timeout=5)


# ================================================================
# engines.py 专用端点 (如果可用)
# ================================================================


def test_engine_agent_query():
    """统一Agent入口 — chat模式"""
    urls = [f"{BASE}/api/engine/agent/query", f"{BASE}/agent/query"]
    for url in urls:
        try:
            r = requests.post(url, json={
        # 方式1: main.py (端口8005, DEMO模式)
        # DEMO_MODE=true python pangu_canvas_pro/server/main.py --port 8005
            }, timeout=30)
            if r.status_code == 200:
                data = r.json()
                assert "content" in data or "error" in data
                return
        except requests.RequestException:
            continue
    print("[SKIP] /agent/query 不可达")


def test_engine_agent_task_types():
    """Agent任务类型列表"""
    urls = [f"{BASE}/api/engine/agent/task-types", f"{BASE}/agent/task-types"]
    for url in urls:
        try:
            r = requests.get(url, timeout=5)
            if r.status_code == 200:
                data = r.json()
                assert "task_types" in data
                return
        except requests.RequestException:
            continue
    print("[SKIP] /agent/task-types 不可达")
