#!/usr/bin/env python3
"""Bug 回归测试 — 验证 QA 发现的 4 个源码 Bug 是否已修复"""
import requests
import json
import sys

BASE = "http://127.0.0.1:8005"
results = []

def test(name, passed, detail=""):
    status = "PASS" if passed else "FAIL"
    results.append((name, passed, detail))
    print(f"  [{status}] {name}" + (f" — {detail}" if detail else ""))

# === BUG-1: /api/agent/models — router.list_models() → get_available_models() ===
print("\n=== BUG-1: 模型列表端点 ===")
try:
    r = requests.get(f"{BASE}/api/agent/models", timeout=10)
    data = r.json()
    test("BUG-1: /api/agent/models 返回成功", data.get("success") is True)
    test("BUG-1: models 是列表且非空", isinstance(data.get("models"), list) and len(data["models"]) > 0,
         f"{len(data.get('models', []))} 个模型")
except Exception as e:
    test("BUG-1: /api/agent/models", False, str(e))

# === BUG-2: EditorAgent.run() 返回 TaskResult ===
print("\n=== BUG-2: EditorAgent 协作模式 ===")
try:
    # 通过 AgentOrchestrator 的协作端点测试
    r = requests.post(f"{BASE}/api/agent/orchestrate", json={
        "task": "审查这段文字的质量",
        "context": {
            "text": "林风站在山巅，俯瞰着下方的云海翻涌。他手中的长剑微微颤抖，仿佛在感应着什么。远处的天际线上，一道暗红色的光芒正在缓缓升起，带着某种不祥的预兆。",
            "title": "第一章 山雨欲来",
            "genre": "玄幻",
            "mode": "工坊",
        },
        "mode": "collaboration"
    }, timeout=60)
    data = r.json()
    # 只要不500就是通过（EditorAgent 返回 dict 会导致 500）
    test("BUG-2: 协作模式不崩溃 (非500)", r.status_code != 500,
         f"status={r.status_code}")
    if r.status_code == 200:
        test("BUG-2: 返回包含结果", "result" in str(data) or "content" in str(data) or "success" in str(data))
    else:
        test("BUG-2: 返回包含结果", False, f"response: {str(data)[:200]}")
except Exception as e:
    test("BUG-2: EditorAgent 协作模式", False, str(e))

# === BUG-3: ConsistencyGraph 接受 project_dir 参数 ===
print("\n=== BUG-3: ConsistencyGraph 参数兼容 ===")
try:
    from pangu_core.consistency_graph import ConsistencyGraph
    # 测试带 project_dir 参数构造
    cg = ConsistencyGraph(project_dir="/tmp/test_project")
    test("BUG-3: ConsistencyGraph(project_dir=...) 不报错", True)
    test("BUG-3: project_dir 被正确存储", cg.project_dir == "/tmp/test_project")
    # 测试不带参数构造
    cg2 = ConsistencyGraph()
    test("BUG-3: ConsistencyGraph() 无参也不报错", True, f"project_dir={cg2.project_dir}")
except Exception as e:
    test("BUG-3: ConsistencyGraph 参数", False, str(e))

# === BUG-4: characters 字段 dict/list 类型兼容 ===
print("\n=== BUG-4: 角色创建/查询 类型兼容 ===")
try:
    # 1. GET — 测试 dict 格式归一化
    r = requests.get(f"{BASE}/api/resources/projects/default/characters", timeout=10)
    data = r.json()
    test("BUG-4: GET characters 返回成功", data.get("success") is True)
    chars = data.get("characters")
    test("BUG-4: GET characters 返回列表", isinstance(chars, list),
         f"type={type(chars).__name__}, len={len(chars) if isinstance(chars, list) else 'N/A'}")
    
    # 2. POST — 测试创建角色（dict 格式 state.json 下）
    test_char = {
        "name": "测试角色_回归",
        "role": "supporting",
        "personality": "沉稳冷静",
        "description": "回归测试用角色"
    }
    r = requests.post(f"{BASE}/api/resources/projects/default/characters", json=test_char, timeout=10)
    data = r.json()
    test("BUG-4: POST character 返回成功", data.get("success") is True)
    
    # 3. 再 GET 确认角色已添加
    r = requests.get(f"{BASE}/api/resources/projects/default/characters", timeout=10)
    data = r.json()
    chars = data.get("characters", [])
    found = any(c.get("name") == "测试角色_回归" for c in chars if isinstance(c, dict))
    test("BUG-4: 新角色出现在列表中", found, f"total={len(chars)}")
except Exception as e:
    test("BUG-4: characters 类型兼容", False, str(e))

# === 额外回归: Pipeline 写作端点 ===
print("\n=== 额外: Pipeline 快速写作 ===")
try:
    r = requests.post(f"{BASE}/api/agent/orchestrate", json={
        "task": "写一个玄幻开头",
        "context": {
            "genre": "玄幻",
            "mode": "快速",
            "chapter_num": 1,
        },
        "mode": "pipeline"
    }, timeout=90)
    data = r.json()
    test("Pipeline: orchestrate 不500", r.status_code != 500, f"status={r.status_code}")
    if r.status_code == 200:
        content = data.get("result", data.get("content", ""))
        test("Pipeline: 返回非空内容", len(str(content)) > 50, f"len={len(str(content))}")
    else:
        test("Pipeline: 返回非空内容", False, str(data)[:200])
except Exception as e:
    test("Pipeline: 快速写作", False, str(e))

# === 汇总 ===
print("\n" + "=" * 60)
total = len(results)
passed = sum(1 for _, p, _ in results if p)
failed = total - passed
print(f"回归测试结果: {passed}/{total} PASS ({passed/total*100:.1f}%)")
if failed > 0:
    print(f"\n失败项:")
    for name, p, detail in results:
        if not p:
            print(f"  ❌ {name}: {detail}")
sys.exit(0 if failed == 0 else 1)
