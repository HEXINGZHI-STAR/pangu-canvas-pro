"""
盘古画布 — 引擎注册中心（插件式架构 + 运行时调度）
统一管理 19 个写作引擎的发现、实例化和元数据

v2.0 新增: 运行时懒加载 + 实例缓存 + 通用调度
"""

from __future__ import annotations

import importlib
import threading
from typing import Any, Callable, Dict, Optional


# ================================================================
# 元数据注册
# ================================================================

ENGINE_REGISTRY: Dict[str, dict] = {}

ENGINE_CATEGORIES = {
    "quality":     {"name": "质量管控",   "icon": "Shield",      "order": 0},
    "enhance":     {"name": "写作增强",   "icon": "Sparkles",    "order": 1},
    "narrative":   {"name": "叙事结构",   "icon": "GitGraph",    "order": 2},
    "consistency": {"name": "一致性",     "icon": "GitBranch",   "order": 3},
    "style":       {"name": "风格品味",   "icon": "Palette",     "order": 4},
    "context":     {"name": "上下文管理", "icon": "Brain",       "order": 5},
    "special":     {"name": "专项能力",   "icon": "Target",      "order": 6},
}


def register_engine(engine_id: str, name: str, description: str, icon: str,
                    category: str, module_path: str, class_name: str = None,
                    is_global_singleton: bool = False):
    """注册一个引擎到注册表"""
    ENGINE_REGISTRY[engine_id] = {
        "id": engine_id,
        "name": name,
        "description": description,
        "icon": icon,
        "category": category,
        "module_path": module_path,
        "class_name": class_name,
        "is_global_singleton": is_global_singleton,
    }


def get_engine_info(engine_id: str) -> Optional[dict]:
    """获取引擎元数据"""
    return ENGINE_REGISTRY.get(engine_id)


def get_all_engines() -> list:
    """获取所有注册引擎的元数据列表"""
    result = []
    for eid, info in ENGINE_REGISTRY.items():
        cat = ENGINE_CATEGORIES.get(info["category"], {})
        result.append({
            "id": eid,
            "name": info["name"],
            "description": info["description"],
            "icon": info["icon"],
            "category": info["category"],
            "categoryName": cat.get("name", info["category"]),
            "categoryOrder": cat.get("order", 99),
        })
    return sorted(result, key=lambda x: (x["categoryOrder"], x["id"]))


# ================================================================
# 运行时调度 (v2.0 新增)
# ================================================================

_instance_cache: Dict[str, Any] = {}
_cache_lock = threading.Lock()


def _import_and_instantiate(module_path: str, class_name: str = None) -> Any:
    """动态导入模块并返回实例或模块。

    Args:
        module_path: 如 "pangu_core.quality_judge"
        class_name: 如需实例化则指定类名, None 则返回模块本身

    Returns:
        类实例、模块对象、或 None（导入失败）
    """
    try:
        mod = importlib.import_module(module_path)
        if class_name:
            cls = getattr(mod, class_name)
            return cls()
        return mod
    except (ImportError, AttributeError) as e:
        print(f"[EngineRegistry] 加载引擎失败: {module_path}"
              + (f".{class_name}" if class_name else "")
              + f" — {e}")
        return None


def get_engine_instance(engine_id: str) -> Any:
    """获取引擎运行时实例（懒加载 + 单例缓存）。

    - 标记 is_global_singleton 的引擎（如 TerminologyChecker）
      在全局缓存，所有请求共享
    - 其他引擎每次返回新实例

    Args:
        engine_id: 注册表中的引擎 ID

    Returns:
        引擎实例/模块，或 None
    """
    info = ENGINE_REGISTRY.get(engine_id)
    if not info:
        return None

    module_path = info["module_path"]
    class_name = info["class_name"]
    is_singleton = info.get("is_global_singleton", False)

    if is_singleton:
        with _cache_lock:
            if engine_id not in _instance_cache:
                _instance_cache[engine_id] = _import_and_instantiate(module_path, class_name)
            return _instance_cache[engine_id]

    # 非单例：返回新实例
    return _import_and_instantiate(module_path, class_name)


def dispatch_engine(engine_id: str, action: str = None, **payload) -> dict:
    """通用引擎调度 — 动态导入并调用。

    根据 action 参数决定调用哪个方法:
        action=None  → 返回引擎信息
        action="run" → 调用实例（如果是可调用对象）
        action=方法名 → 调用实例的指定方法

    Returns:
        {"success": bool, "data": ..., "error": str}
    """
    info = ENGINE_REGISTRY.get(engine_id)
    if not info:
        return {"success": False, "error": f"未知引擎: {engine_id}"}

    instance = get_engine_instance(engine_id)
    if instance is None:
        return {"success": False, "error": f"引擎加载失败: {info['module_path']}"}

    try:
        if action is None:
            # 仅返回引擎信息
            return {"success": True, "data": get_engine_info(engine_id)}

        if action == "run" or action == "__call__":
            if callable(instance):
                result = instance(**payload)
            else:
                return {"success": False, "error": f"引擎 {engine_id} 不可直接调用"}
        elif hasattr(instance, action):
            method = getattr(instance, action)
            result = method(**payload)
        else:
            return {"success": False,
                    "error": f"引擎 {engine_id} 不支持操作 '{action}'"}

        # 标准化返回
        if isinstance(result, dict):
            return {"success": True, "data": result}
        return {"success": True, "data": {"result": str(result)}}

    except Exception as e:
        return {"success": False, "error": str(e)}


def flush_cache():
    """清空单例缓存（用于测试重置）"""
    with _cache_lock:
        _instance_cache.clear()


# ================================================================
# 注册 19 个引擎
# ================================================================

register_engine("quality", "质量评审", "9维度评分+黑名单+平台硬门", "Shield",
                "quality", "pangu_core.quality_judge", "QualityJudge")
register_engine("w2", "W2题材增强", "13题材基因+5钩子+4层反派+节奏曲线", "Zap",
                "enhance", "pangu_core.w2_enhancer")
register_engine("proofread", "中文校对", "的地得/错别字/数字规范/标点", "CheckCircle2",
                "quality", "pangu_core.proofreader")
register_engine("character", "角色描写", "五感词库+大五人格+出场模板", "User",
                "enhance", "pangu_core.character_enhancer")
register_engine("consistency", "一致性检查", "实体冲突/关系矛盾/伏笔遗漏", "GitBranch",
                "consistency", "pangu_core.consistency_graph", "ConsistencyGraph")
register_engine("taste", "品味规则", "4类规则库+品味评分", "Palette",
                "style", "pangu_core.taste_rules")
register_engine("terminology", "术语一致", "术语库+自动提取+一致性检查", "Type",
                "consistency", "pangu_core.terminology_checker", "TerminologyChecker", True)
register_engine("contextRouter", "上下文路由", "知识池+引擎选择+Token预算", "Brain",
                "context", "pangu_core.context_router", "ContextRouter")
register_engine("promptOptimizer", "Prompt优化", "9维度+趋势分析+约束管理", "Sliders",
                "context", "pangu_core.prompt_optimizer", "PromptOptimizer")
register_engine("narrative", "叙事引擎", "实体提取+英雄之旅+大五人格", "Compass",
                "narrative", "pangu_core.narrative_engine", "NarrativeEngine")
register_engine("plot", "剧情增强", "张力心电图+反转生成+分支探索", "Zap",
                "narrative", "pangu_core.plot_enhancer", "PlotEnhancer")
register_engine("gate", "质量门禁", "5步门禁:记忆→一致性→风格→校稿→放行", "ShieldCheck",
                "quality", "pangu_core.quality_gate", "QualityGate")
register_engine("audit", "审计引擎", "规则审计+完整审计+去AI味", "ShieldAlert",
                "quality", "pangu_core.audit_engine")
register_engine("modelRouter", "模型路由", "复杂度分析+模型推荐", "Cpu",
                "context", "pangu_core.model_router")
register_engine("tokenCompressor", "Token压缩", "轻/中/激进三级+费用估算", "Minimize2",
                "context", "pangu_core.token_compressor")
register_engine("fingerprint", "人类指纹", "AI原文对比学习", "Fingerprint",
                "style", "pangu_core.human_fingerprint")
register_engine("intrigue", "权谋引擎", "势力/网络/事件三层架构", "Network",
                "special", "pangu_core.intrigue_engine", "IntrigueEngine")
register_engine("drama", "短剧适配", "小说转拍摄脚本", "Film",
                "special", "pangu_core.drama_adapter", "DramaAdapter")
register_engine("bridge", "模板桥接", "跨引擎知识注册", "Layers",
                "context", "pangu_core.template_bridge", "TemplateBridge")

# 自动化流水线（特殊引擎：串联 quality_judge + proofreader + quality_gate + audit）
register_engine("pipeline", "智能流水线", "一键全流程：质量→校对→门禁→审计", "Play",
                "quality", None, None)
