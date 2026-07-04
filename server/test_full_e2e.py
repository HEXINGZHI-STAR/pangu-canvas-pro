#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""盘古AI 全功能端到端测试 — 8大模块 30+测试用例"""

import requests
import json
import time
import sys
import os
import traceback

# 修复Windows GBK编码问题，强制UTF-8输出
os.environ["PYTHONIOENCODING"] = "utf-8"
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
sys.stderr.reconfigure(encoding="utf-8", errors="replace")

BASE = "http://localhost:8005"
TIMEOUT_DEFAULT = 30
results = []
session = requests.Session()


def test(name, method, path, body=None, timeout=TIMEOUT_DEFAULT, expected_status=200):
    """执行单个测试，支持 GET/POST/PUT/DELETE"""
    url = f"{BASE}{path}"
    start = time.time()
    try:
        if method == "GET":
            r = session.get(url, timeout=timeout)
        elif method == "POST":
            r = session.post(url, json=body, timeout=timeout)
        elif method == "PUT":
            r = session.put(url, json=body, timeout=timeout)
        elif method == "DELETE":
            r = session.delete(url, timeout=timeout)
        else:
            raise ValueError(f"Unsupported method: {method}")

        elapsed = time.time() - start
        status = r.status_code

        try:
            data = r.json()
        except Exception:
            data = {"raw": r.text[:300]}

        # 判断成功：HTTP 200 且无显式 error 字段
        has_error = False
        error_msg = ""
        if isinstance(data, dict):
            if data.get("error"):
                has_error = True
                error_msg = str(data["error"])[:150]
            elif data.get("detail") and status != 200:
                has_error = True
                error_msg = str(data["detail"])[:150]
            elif data.get("success") is False:
                has_error = True
                error_msg = data.get("message", "success=False")[:150]

        success = (status == expected_status) and not has_error

        # 提取关键信息用于报告
        info = ""
        if isinstance(data, dict):
            keys = list(data.keys())
            if "content" in data:
                content = str(data.get("content", ""))
                info = f"content_len={len(content)} | keys={keys[:6]}"
            elif "books" in data:
                info = f"books_count={len(data['books'])} | keys={keys[:6]}"
            elif "chapters" in data:
                ch = data["chapters"]
                info = f"chapters_count={len(ch) if isinstance(ch, list) else 'obj'} | keys={keys[:6]}"
            elif "characters" in data:
                ch = data["characters"]
                info = f"characters_count={len(ch) if isinstance(ch, list) else 'obj'} | keys={keys[:6]}"
            elif "agents" in data:
                info = f"agents_count={len(data['agents'])} | keys={keys[:6]}"
            elif "models" in data:
                info = f"models_count={len(data['models'])} | keys={keys[:6]}"
            elif "total" in data:
                info = f"total={data['total']} | keys={keys[:6]}"
            elif "results" in data:
                info = f"results_count={len(data['results'])} | keys={keys[:6]}"
            elif has_error:
                info = f"ERROR: {error_msg}"
            else:
                info = f"keys={keys[:6]}"
            # 记录完整响应供调试（仅前200字符）
            data_preview = json.dumps(data, ensure_ascii=False)[:200]
        else:
            info = str(data)[:150]
            data_preview = str(data)[:200]

        result = "PASS" if success else "FAIL"
        results.append({
            "name": name,
            "result": result,
            "status": status,
            "info": info,
            "elapsed": f"{elapsed:.1f}s",
            "method": method,
            "path": path,
            "data_preview": data_preview if not success else "",
        })

        marker = "OK" if success else "XX"
        print(f"  [{result}] [{marker}] {name}: HTTP {status} ({elapsed:.1f}s) | {info}")
        if not success and data_preview:
            print(f"         Response: {data_preview}")
        return data

    except requests.exceptions.Timeout:
        elapsed = time.time() - start
        results.append({
            "name": name, "result": "ERROR", "status": 0,
            "info": f"Timeout after {timeout}s",
            "elapsed": f"{elapsed:.1f}s", "method": method, "path": path,
            "data_preview": "",
        })
        print(f"  [ERROR] [T] {name}: Timeout after {timeout}s")
        return None
    except Exception as e:
        elapsed = time.time() - start
        err = str(e)[:150]
        results.append({
            "name": name, "result": "ERROR", "status": 0,
            "info": err, "elapsed": f"{elapsed:.1f}s",
            "method": method, "path": path, "data_preview": "",
        })
        print(f"  [ERROR] [X] {name}: {err}")
        return None


# ================================================================
# 主测试流程
# ================================================================

print("=" * 70)
print("  盘古AI 全功能端到端测试 (E2E Test Suite)")
print("  Backend: " + BASE)
print("  Time: " + time.strftime("%Y-%m-%d %H:%M:%S"))
print("=" * 70)

# ── 模块1: 基础连通性 ──
print("\n" + "─" * 50)
print("  模块1: 基础连通性")
print("─" * 50)
test("1.1 健康检查", "GET", "/api/agent/health")
test("1.2 模型列表", "GET", "/api/agent/models")
test("1.3 Agent列表", "GET", "/api/agent/agents")

# ── 模块2: 资源管理 ──
print("\n" + "─" * 50)
print("  模块2: 资源管理")
print("─" * 50)
test("2.1 项目列表", "GET", "/api/resources/projects")
test("2.2 章节列表", "GET", "/api/resources/projects/default/chapters")
test("2.3 角色列表", "GET", "/api/resources/projects/default/characters")
test("2.4 项目统计", "GET", "/api/resources/projects/default/stats")
test("2.5 灵感列表", "GET", "/api/resources/projects/default/inspirations")
lib_data = test("2.6 书库列表", "GET", "/api/resources/library")
test("2.7 书库分类筛选", "GET", "/api/resources/library?genre=科幻奇幻")
test("2.8 资源总统计", "GET", "/api/resources/stats")

# ── 模块3: 仿写引擎（重点） ──
print("\n" + "─" * 50)
print("  模块3: 仿写引擎 (重点测试)")
print("─" * 50)
imitation_books = test("3.1 仿写参考书籍列表", "GET", "/api/agent/imitation/books")

# 先执行 find-similar 获取真实书名，用于后续 style-profile 和 write 测试
similar_data = test("3.2 查找相似书籍", "POST", "/api/agent/imitation/find-similar",
     {"text": "修仙者踏入禁地获得古老传承", "top_k": 5}, timeout=60)

# 优先从 find-similar 结果获取书名（已验证可靠），其次从 imitation/books 获取
book_title = None
if similar_data and isinstance(similar_data, dict):
    sim_books = similar_data.get("books", [])
    if isinstance(sim_books, list):
        for b in sim_books[:10]:
            if isinstance(b, dict) and b.get("title"):
                book_title = b["title"]
                break
            elif isinstance(b, str):
                book_title = b
                break

if not book_title and imitation_books and isinstance(imitation_books, dict):
    books = imitation_books.get("books", [])
    if isinstance(books, list):
        for b in books[:10]:
            if isinstance(b, dict) and b.get("title"):
                book_title = b["title"]
                break
            elif isinstance(b, str):
                book_title = b
                break

if book_title:
    print(f"  -> 选取测试书籍: [{book_title}]")
else:
    print("  [!] 未获取到书名，将使用默认值")
    book_title = "凡人修仙传"

test("3.3 获取风格档案", "POST", "/api/agent/imitation/style-profile",
     {"book_title": book_title}, timeout=60)
test("3.4 仿写写作", "POST", "/api/agent/imitation/write",
     {"book_title": book_title, "text": "少年踏入山门", "task": "write"}, timeout=90)

# ── 模块4: Agent聊天 ──
print("\n" + "─" * 50)
print("  模块4: Agent聊天")
print("─" * 50)
test("4.1 Agent聊天", "POST", "/api/agent/chat",
     {"message": "你好"}, timeout=30)

# ── 模块5: Agent编排 ──
print("\n" + "─" * 50)
print("  模块5: Agent编排 (多意图)")
print("─" * 50)
test("5.1 编排-写作意图", "POST", "/api/agent/orchestrate",
     {"message": "写一段200字的修仙开头", "context": {}}, timeout=180)
test("5.2 编排-分析意图", "POST", "/api/agent/orchestrate",
     {"message": "分析一下这段文字的风格：天空湛蓝如洗", "context": {}}, timeout=60)
test("5.3 编排-编辑意图", "POST", "/api/agent/orchestrate",
     {"message": "润色这段文字：他走了过去", "context": {}}, timeout=60)

# ── 模块6: Pipeline生成 ──
print("\n" + "─" * 50)
print("  模块6: Pipeline生成")
print("─" * 50)
test("6.1 Pipeline快速生成", "POST", "/api/pipeline/generate",
     {"title": "测试", "genre": "玄幻", "mode": "quick", "chapter_num": 1,
      "chapter_task": "主角初入修行", "quick_mode": True}, timeout=180)
test("6.2 Pipeline状态", "GET", "/api/pipeline/status")
test("6.3 Pipeline模式列表", "GET", "/api/modes")

# ── 模块7: 高级功能 ──
print("\n" + "─" * 50)
print("  模块7: 高级功能")
print("─" * 50)
test("7.1 RAG搜索", "POST", "/api/agent/rag/search",
     {"query": "修炼境界", "top_k": 5}, timeout=30)
test("7.2 质量检查", "POST", "/api/agent/quality/check",
     {"text": "天空湛蓝如洗，白云悠悠飘荡。少年站在山门前，心中忐忑不安。"}, timeout=60)
test("7.3 一致性验证", "POST", "/api/agent/consistency/validate",
     {"text": "主角叫张三", "project_dir": "D:\\study\\近思录\\小说\\盘古AI\\projects\\default"}, timeout=60)
test("7.4 记忆统计", "GET", "/api/agent/memory/stats")

# ── 模块8: CRUD操作 ──
print("\n" + "─" * 50)
print("  模块8: CRUD操作")
print("─" * 50)
test("8.1 创建章节", "POST", "/api/resources/projects/default/chapters",
     {"num": 99, "title": "测试章节", "content": "这是测试内容"})
test("8.2 读取章节", "GET", "/api/resources/projects/default/chapters/99")
test("8.3 更新章节", "PUT", "/api/resources/projects/default/chapters/99",
     {"content": "更新后的内容"})
test("8.4 删除章节", "DELETE", "/api/resources/projects/default/chapters/99")
test("8.5 创建角色", "POST", "/api/resources/projects/default/characters",
     {"name": "测试角色", "role": "配角", "personality": "沉稳"})
test("8.6 任务列表", "GET", "/api/agent/tasks")

# ================================================================
# 汇总报告
# ================================================================
print("\n" + "=" * 70)
print("  测试汇总报告")
print("=" * 70)

total = len(results)
passed = sum(1 for r in results if r["result"] == "PASS")
failed = sum(1 for r in results if r["result"] == "FAIL")
errors = sum(1 for r in results if r["result"] == "ERROR")
rate = passed / total * 100 if total > 0 else 0

print(f"\n  总计: {total} | [OK] 通过: {passed} | [X] 失败: {failed} | [!] 错误: {errors}")
print(f"  通过率: {rate:.1f}%")

# 按模块统计
print("\n  按模块统计:")
modules = {
    "模块1-基础连通性": results[0:3],
    "模块2-资源管理": results[3:11],
    "模块3-仿写引擎": results[11:15],
    "模块4-Agent聊天": results[15:16],
    "模块5-Agent编排": results[16:19],
    "模块6-Pipeline": results[19:22],
    "模块7-高级功能": results[22:26],
    "模块8-CRUD操作": results[26:32],
}
for mod_name, mod_results in modules.items():
    if not mod_results:
        continue
    mod_pass = sum(1 for r in mod_results if r["result"] == "PASS")
    mod_total = len(mod_results)
    mod_rate = mod_pass / mod_total * 100 if mod_total > 0 else 0
    status_icon = "[OK]" if mod_rate == 100 else ("[!]" if mod_rate >= 50 else "[X]")
    print(f"    {status_icon} {mod_name}: {mod_pass}/{mod_total} ({mod_rate:.0f}%)")

# 失败/错误详情
if failed > 0 or errors > 0:
    print("\n  " + "─" * 50)
    print("  失败/错误详情:")
    print("  " + "─" * 50)
    for r in results:
        if r["result"] != "PASS":
            print(f"\n  [{r['result']}] {r['name']}")
            print(f"    方法: {r['method']} {r['path']}")
            print(f"    HTTP状态: {r['status']} | 耗时: {r['elapsed']}")
            print(f"    信息: {r['info']}")
            if r.get("data_preview"):
                print(f"    响应: {r['data_preview']}")

# 分类路由建议
print("\n  " + "─" * 50)
print("  智能路由判定")
print("  " + "─" * 50)

source_bugs = []
test_issues = []
env_issues = []

for r in results:
    if r["result"] == "PASS":
        continue
    name = r["name"]
    info = r["info"]
    status = r["status"]

    # 路由判定逻辑
    if status == 0 and "Timeout" in info:
        env_issues.append((name, info, "AI调用超时，可能是模型响应慢或网络问题"))
    elif status == 404:
        env_issues.append((name, info, "端点不存在(404)，需确认API路由"))
    elif status == 422:
        test_issues.append((name, info, "请求参数不匹配(422)，需调整测试请求体"))
    elif status == 500:
        source_bugs.append((name, info, "服务器内部错误(500)，源码Bug"))
    elif status == 200 and ("error" in info.lower() or "success=false" in info.lower()):
        source_bugs.append((name, info, "接口返回200但包含error字段，逻辑Bug"))
    elif status in (401, 403):
        env_issues.append((name, info, "权限/认证问题"))
    else:
        source_bugs.append((name, info, f"非预期状态码({status})"))

if source_bugs:
    print(f"\n  [BUG] 需要工程师(Alex)修复的源码Bug ({len(source_bugs)}个):")
    for name, info, reason in source_bugs:
        print(f"    • {name}: {reason}")
        print(f"      详情: {info}")

if test_issues:
    print(f"\n  [FIX] 测试脚本问题 ({len(test_issues)}个):")
    for name, info, reason in test_issues:
        print(f"    • {name}: {reason}")
        print(f"      详情: {info}")

if env_issues:
    print(f"\n  [ENV] 环境问题 ({len(env_issues)}个):")
    for name, info, reason in env_issues:
        print(f"    • {name}: {reason}")
        print(f"      详情: {info}")

if not source_bugs and not test_issues and not env_issues:
    print("\n  [ALL PASS] 所有测试通过！无需路由。")

print("\n" + "=" * 70)
print("  测试结束")
print("=" * 70)

# 退出码
sys.exit(0 if failed == 0 and errors == 0 else 1)
