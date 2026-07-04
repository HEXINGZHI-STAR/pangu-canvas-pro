"""
盘古画布 — 引擎路由
所有 19 个引擎的 API 端点，使用 FastAPI APIRouter
函数体直接来自 main_legacy.py 的已验证实现
"""
import sys, os, json
from pathlib import Path
from typing import Dict, List, Optional

PANGU_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
if PANGU_ROOT not in sys.path:
    sys.path.insert(0, PANGU_ROOT)

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/engine", tags=["引擎"])

# ===================== Pydantic 请求模型 =====================

class QualityJudgeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 60
    platform: str = "qimao"
    genre: str = "玄幻"

class W2EnhanceRequest(BaseModel):
    genre: str = "都市情感"
    chapter_num: int = 1
    chapter_task: str = ""
    protagonist: str = "主角"
    platform: str = "qimao"
    total_chapters: int = 60
    previous_hooks: Optional[List[str]] = None
    villain_layer: str = ""

class ProofreadRequest(BaseModel):
    text: str
    use_ai: bool = False
    check_typos: bool = True
    check_de: bool = True
    check_numbers: bool = True

class CharacterItem(BaseModel):
    name: str = ""
    trait: str = ""

class CharacterEnhanceRequest(BaseModel):
    characters: List[CharacterItem] = []
    chapter_context: str = ""

class ConsistencyCheckRequest(BaseModel):
    entities: List[dict] = []
    relations: List[dict] = []
    plot_arcs: List[dict] = []
    current_chapter: int = 1

class TasteScoreRequest(BaseModel):
    text: str

class TermItem(BaseModel):
    name: str = ""
    category: str = "人物"
    aliases: List[str] = []
    description: str = ""

class TermRegisterRequest(BaseModel):
    terms: List[TermItem] = []
    auto_extract: bool = False
    text: str = ""
    chapter_num: int = 1

class TermCheckRequest(BaseModel):
    text: str
    chapter_num: int = 1

class ContextRouteRequest(BaseModel):
    chapter_num: int = 1
    chapter_task: str = ""
    knowledge_pool: Dict[str, Dict[str, str]] = {}
    max_tokens: int = 2000

class PromptOptimizeRequest(BaseModel):
    scores: Dict[str, float] = {}
    current_chapter: int = 1

class NarrativeAnalyzeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 60

class CharacterProfileRequest(BaseModel):
    text: str
    character_name: str = ""

class TensionRequest(BaseModel):
    text: str

class ReversalRequest(BaseModel):
    chapter_num: int = 1
    characters: List[str] = []

class BranchesRequest(BaseModel):
    plot_summary: str = ""
    characters: List[str] = []

class GateRunRequest(BaseModel):
    text: str
    chapter_num: int = 1
    prev_chapters: Dict[int, str] = {}
    world_rules: List[str] = []

class AuditDeterministicRequest(BaseModel):
    text: str

class AuditFullRequest(BaseModel):
    text: str
    genre: str = "通用"
    chapter_num: int = 1

class ModelAnalyzeRequest(BaseModel):
    prompt: str
    task_type: str = "chapter"

class TokenCompressRequest(BaseModel):
    prompt: str
    level: str = "medium"

class TokenEstimateRequest(BaseModel):
    text: str

class FingerprintLearnRequest(BaseModel):
    ai_text: str
    human_text: str

class IntrigueAddPlayerRequest(BaseModel):
    name: str
    power: int = 50
    goal: str = ""
    hidden_goal: str = ""
    weakness: str = ""

class IntrigueRelationRequest(BaseModel):
    a: str
    b: str
    relation: str

class IntrigueAddClueRequest(BaseModel):
    description: str
    source: str = ""
    points_to: str = ""
    reliability: float = 0.7
    chapter: int = 1

class IntrigueGenerateRequest(BaseModel):
    chapter_num: int = 1
    protagonist: str = "沈夜"

class DramaConvertRequest(BaseModel):
    text: str
    episode: int = 1
    genre: str = "悬疑"
    title: str = ""
    has_paywall: bool = False
    max_scenes: int = 8

class DramaSplitRequest(BaseModel):
    text: str
    max_scenes: int = 8

class BridgeBuildRequest(BaseModel):
    genre: str = "玄幻"
    chapter_num: int = 1
    characters: List[str] = []
    register_knowledge: Dict[str, Dict[str, str]] = {}

# ===================== 全局实例缓存 =====================

_terminology_checker = None
def _get_terminology_checker():
    global _terminology_checker
    if _terminology_checker is None:
        from pangu_core.terminology_checker import TerminologyChecker
        _terminology_checker = TerminologyChecker()
    return _terminology_checker

_prompt_optimizer = None
def _get_prompt_optimizer():
    global _prompt_optimizer
    if _prompt_optimizer is None:
        from pangu_core.prompt_optimizer import PromptOptimizer
        _prompt_optimizer = PromptOptimizer()
    return _prompt_optimizer

_intrigue_engine = None
def _get_intrigue_engine():
    global _intrigue_engine
    if _intrigue_engine is None:
        from pangu_core.intrigue_engine import IntrigueEngine
        _intrigue_engine = IntrigueEngine()
    return _intrigue_engine

# ===================== 引擎注册表 =====================

@router.get("/registry")
def engine_registry():
    from app.services.engine_registry import get_all_engines, ENGINE_REGISTRY
    return {"engines": get_all_engines(), "total": len(ENGINE_REGISTRY)}

@router.get("/registry/{engine_id}")
def engine_registry_detail(engine_id: str):
    from app.services.engine_registry import get_engine_info
    info = get_engine_info(engine_id)
    if not info:
        raise HTTPException(status_code=404, detail=f"引擎 '{engine_id}' 未注册")
    return info


# ===================== 通用引擎调度 (v2.0) =====================

class EngineDispatchRequest(BaseModel):
    action: str = "run"
    payload: dict = {}


@router.post("/registry/{engine_id}/dispatch")
def engine_registry_dispatch(engine_id: str, req: EngineDispatchRequest):
    """通用引擎调度端点 — 前端可动态调用任意已注册引擎。

    消除了为每个引擎手写路由的需求。引擎面板只需:
        POST /api/engine/registry/{engine_id}/dispatch
        {"action": "run", "payload": {...}}

    示例:
        POST /api/engine/registry/quality/dispatch
        {"action": "run", "payload": {"text": "...", "chapter_num": 1}}

    与现有专用端点（/api/engine/quality/judge 等）并存，
    专用端点提供更精细的参数校验和文档，通用端点用于快速接入。
    """
    from app.services.engine_registry import dispatch_engine

    result = dispatch_engine(engine_id, req.action, **req.payload)
    if not result.get("success"):
        raise HTTPException(
            status_code=500 if "加载失败" in str(result.get("error", "")) else 400,
            detail=result.get("error", "调度失败"),
        )
    return result


# ===================== P0: quality_judge =====================

@router.post("/quality/judge")
def engine_quality_judge(req: QualityJudgeRequest):
    try:
        from pangu_core.quality_judge import QualityJudge
        judge = QualityJudge()
        result = judge.evaluate(req.text, req.chapter_num, req.total_chapters, genre=req.genre)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P0: w2_enhancer =====================

@router.get("/w2/genres")
def engine_w2_genres():
    try:
        from pangu_core.w2_enhancer import GENRE_GENES, HOOK_TYPES, VILLAIN_SYSTEM, RHYTHM_CURVE
        return {
            "genres": GENRE_GENES,
            "hook_types": HOOK_TYPES,
            "villain_system": VILLAIN_SYSTEM.strip(),
            "rhythm_curve": RHYTHM_CURVE.strip(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/w2/enhance")
def engine_w2_enhance(req: W2EnhanceRequest):
    try:
        from pangu_core.w2_enhancer import build_enhanced_w2_prompt
        from pangu_core.w2_enhancer import GENRE_GENES, HOOK_TYPES, SHUANGWEN_RULES, WRITING_CONSTITUTION, RHYTHM_CURVE
        hook = ""
        villain_info = ""
        try:
            prompt = build_enhanced_w2_prompt(
                genre=req.genre, chapter_num=req.chapter_num, chapter_task=req.chapter_task,
                protagonist=req.protagonist, platform=req.platform,
                previous_hooks_used=req.previous_hooks, villain_layer=req.villain_layer,
                total_chapters=req.total_chapters,
            )
        except Exception:
            # Fallback when SQLite DB is not available
            prompt = f"## {req.genre} 题材增强\n章节{req.chapter_num}: {req.chapter_task}\n主角: {req.protagonist}\n\n{WRITING_CONSTITUTION}"
        def _phase_name(cn, tot):
            p = cn / max(tot, 1)
            if p <= 0.15: return "起势段"
            elif p <= 0.45: return "攀升段"
            elif p <= 0.80: return "风暴段"
            return "决战段"
        return {
            "prompt": prompt,
            "meta": {"genre": req.genre, "chapter": req.chapter_num,
                     "phase": _phase_name(req.chapter_num, req.total_chapters),
                     "recommended_hook": hook, "recommended_villain": villain_info}
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P0: proofreader =====================

@router.post("/proofread")
def engine_proofread(req: ProofreadRequest):
    try:
        from pangu_core.proofreader import proofread
        corrected, report = proofread(text=req.text, use_ai=req.use_ai,
            check_typos=req.check_typos, check_de=req.check_de, check_numbers=req.check_numbers)
        return {"original": req.text, "corrected": corrected,
                "unchanged": (corrected == req.text), "total_fixes": report["total_fixes"], "report": report}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P1: character_enhancer =====================

@router.get("/character/sensory")
def engine_character_sensory():
    try:
        from pangu_core.character_enhancer import SENSORY_WORDS, PERSONALITY_TO_DESCRIPTION, CHARACTER_ENTRANCE_TEMPLATES, get_character_description_rules
        return {
            "sensory_words": SENSORY_WORDS,
            "personality_descriptions": {
                k: {"actions": v.get("习惯动作", []), "env_details": v.get("环境细节", []),
                    "conflict": v.get("冲突表现", []), "voice": v.get("声音", []),
                    "physical": v.get("体感", []), "thinking": v.get("思维外化", [])}
                for k, v in PERSONALITY_TO_DESCRIPTION.items()},
            "entrance_templates": CHARACTER_ENTRANCE_TEMPLATES,
            "rules": get_character_description_rules(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/character/enhance")
def engine_character_enhance(req: CharacterEnhanceRequest):
    try:
        from pangu_core.character_enhancer import build_character_enhancement_prompt, get_character_description_rules
        import random
        char_dicts = [{"name": c.name, "trait": c.trait} for c in req.characters]
        prompt = build_character_enhancement_prompt(char_dicts)
        rules = get_character_description_rules()
        character_suggestions = []
        for char in req.characters[:5]:
            name = char.name or "未知"
            trait = char.trait or ""
            suggestion = {"name": name, "trait": trait, "entrance_tip": "", "actions": [], "flaw_suggestion": ""}
            from pangu_core.character_enhancer import PERSONALITY_TO_DESCRIPTION, SENSORY_WORDS
            if trait in PERSONALITY_TO_DESCRIPTION:
                td = PERSONALITY_TO_DESCRIPTION[trait]
                suggestion["actions"] = td.get("习惯动作", [])[:3]
                suggestion["env_details"] = td.get("环境细节", [])[:2]
            suggestion["sensory_anchors"] = {
                "视觉": random.choice(SENSORY_WORDS["视觉"]["细节"]),
                "触觉": random.choice(SENSORY_WORDS["触觉"]["动作触感"]),
                "听觉": random.choice(SENSORY_WORDS["听觉"]["声音质感"]),
                "嗅觉": random.choice(SENSORY_WORDS["嗅觉"]["气味"]),
            }
            character_suggestions.append(suggestion)
        return {"prompt": prompt, "rules": rules, "character_suggestions": character_suggestions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P1: consistency_graph =====================

@router.post("/consistency/check")
def engine_consistency_check(req: ConsistencyCheckRequest):
    try:
        from pangu_core.consistency_graph import ConsistencyGraph
        cg = ConsistencyGraph()
        for e in req.entities:
            cg.add_entity(name=e.get("name",""), category=e.get("category","character"),
                          properties=e.get("properties",{}), chapter=e.get("first_seen",1))
            if e.get("name") in cg.entities:
                cg.entities[e["name"]].last_seen_chapter = e.get("last_seen", 1)
                cg.entities[e["name"]].status = e.get("status", "active")
        for rel in req.relations:
            cg.add_relation(source=rel.get("source",""), target=rel.get("target",""),
                           relation_type=rel.get("type",""), chapter=rel.get("chapter",1),
                           strength=rel.get("strength",1.0))
        for arc in req.plot_arcs:
            arc_id = arc.get("id", "")
            cg.add_plot_arc(arc_id=arc_id, description=arc.get("description",""),
                            chapter=arc.get("planted",arc.get("planted_chapter",1)),
                            entities=arc.get("entities",arc.get("related_entities",[])))
            if arc.get("status") == "resolved":
                cg.resolve_arc(arc_id, arc.get("resolved",arc.get("resolved_chapter",1)))
        issues = cg.check_consistency(current_chapter=req.current_chapter)
        summary = cg.summary()
        issue_list = [{"type": iss.issue_type, "severity": iss.severity, "description": iss.description,
                       "chapter": iss.chapter, "entities": iss.entities, "suggestion": iss.suggestion} for iss in issues]
        sev_counts = {"error": 0, "warning": 0, "info": 0}
        type_counts = {}
        for iss in issues:
            sev_counts[iss.severity] = sev_counts.get(iss.severity, 0) + 1
            type_counts[iss.issue_type] = type_counts.get(iss.issue_type, 0) + 1
        return {"summary": summary, "total_issues": len(issues), "severity_counts": sev_counts,
                "type_counts": type_counts, "issues": issue_list, "state": cg.export_state()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P1: taste_rules =====================

@router.get("/taste/rules")
def engine_taste_rules():
    try:
        from pangu_core.taste_rules import TASTE_RULES, FICTION_TASTE, DIALOGUE_TASTE, ACTION_TASTE, get_taste_injection
        return {"general": TASTE_RULES, "fiction": FICTION_TASTE, "dialogue": DIALOGUE_TASTE,
                "action": ACTION_TASTE, "combined": get_taste_injection("fiction")}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/taste/score")
def engine_taste_score(req: TasteScoreRequest):
    try:
        from pangu_core.taste_rules import estimate_taste_score, TASTE_RULES, FICTION_TASTE
        result = estimate_taste_score(req.text)
        score = result["score"]
        suggestions = (["文笔流畅，品味在线"] if score >= 90 else TASTE_RULES[:3] if score >= 70 else TASTE_RULES[:5])
        return {"score": result["score"], "issues": result["issues"], "suggestions": suggestions, "word_count": len(req.text)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P2: terminology_checker =====================

@router.post("/terminology/register")
def engine_terminology_register(req: TermRegisterRequest):
    try:
        tc = _get_terminology_checker()
        registered = []; auto_matches = []
        if req.terms:
            term_dicts = [{"name": t.name, "category": t.category, "aliases": t.aliases, "description": t.description} for t in req.terms]
            tc.register_batch(term_dicts)
            registered = [t.name for t in req.terms]
        if req.auto_extract and req.text:
            auto_matches = tc.auto_extract_names(req.text, req.chapter_num)
        return {"registered": registered, "auto_extracted": auto_matches, "stats": tc.stats()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/terminology/check")
def engine_terminology_check(req: TermCheckRequest):
    try:
        tc = _get_terminology_checker()
        issues = tc.check(req.text, req.chapter_num)
        issue_list = [{"chapter": iss.chapter, "term": iss.term, "canonical": iss.canonical,
                       "position": iss.position, "context": iss.context, "severity": iss.severity,
                       "suggestion": iss.suggestion} for iss in issues]
        return {"issues": issue_list, "total_issues": len(issues), "stats": tc.stats(), "dict": tc.export_dict()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/terminology/dict")
def engine_terminology_dict():
    try:
        tc = _get_terminology_checker()
        return {"dict_markdown": tc.export_dict(), "dict_json": json.loads(tc.export_json()), "stats": tc.stats()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/terminology/reset")
def engine_terminology_reset():
    try:
        global _terminology_checker
        from pangu_core.terminology_checker import TerminologyChecker
        _terminology_checker = TerminologyChecker()
        return {"status": "reset", "stats": _terminology_checker.stats()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P2: context_router =====================

@router.post("/context/route")
def engine_context_route(req: ContextRouteRequest):
    try:
        from pangu_core.context_router import ContextRouter
        router_inst = ContextRouter(max_tokens=req.max_tokens)
        injection = router_inst.route(chapter_num=req.chapter_num, chapter_task=req.chapter_task,
                                       knowledge_pool=req.knowledge_pool)
        stats = router_inst.get_stats()
        return {"injection": injection, "tokens_estimated": len(injection) // 2, "stats": stats, "budget": req.max_tokens}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P2: prompt_optimizer =====================

@router.post("/prompt/optimize")
def engine_prompt_optimize(req: PromptOptimizeRequest):
    try:
        opt = _get_prompt_optimizer()
        result = opt.optimize(req.scores, req.current_chapter)
        return {"low_dimensions": result.low_dimensions, "added_constraints": result.added_constraints,
                "removed_constraints": result.removed_constraints, "score_trend": result.score_trend,
                "suggestions": result.suggestions, "active_constraints": dict(opt.active_constraints)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/prompt/constraints")
def engine_prompt_constraints():
    try:
        opt = _get_prompt_optimizer()
        constraints = opt.get_next_chapter_constraints()
        from pangu_core.prompt_optimizer import DIMENSION_FIXES, CONSTRAINT_WEIGHTS
        dim_info = {dim: {"fixes": fixes["low"], "weight": CONSTRAINT_WEIGHTS.get(dim, 1.0)} for dim, fixes in DIMENSION_FIXES.items()}
        return {"constraints": constraints, "active_constraints": dict(opt.active_constraints),
                "dimensions": dim_info, "history_count": len(opt.history)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/prompt/reset")
def engine_prompt_reset():
    try:
        global _prompt_optimizer
        from pangu_core.prompt_optimizer import PromptOptimizer
        _prompt_optimizer = PromptOptimizer()
        return {"status": "reset"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P3: narrative_engine =====================

@router.post("/narrative/analyze")
def engine_narrative_analyze(req: NarrativeAnalyzeRequest):
    try:
        from pangu_core.narrative_engine import NarrativeEngine
        engine = NarrativeEngine()
        result = engine.analyze_chapter(req.text, req.chapter_num, req.total_chapters)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/narrative/character")
def engine_narrative_character(req: CharacterProfileRequest):
    try:
        from pangu_core.narrative_engine import analyze_character
        profile = analyze_character(req.text, req.character_name)
        return {"name": profile.name, "big_five": profile.big_five, "dominant": profile.dominant_trait,
                "archetype": profile.archetype, "speech": profile.speech_style, "emotion": profile.emotional_range}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P3: plot_enhancer =====================

@router.post("/plot/tension")
def engine_plot_tension(req: TensionRequest):
    try:
        from pangu_core.plot_enhancer import analyze_tension_ecg
        result = analyze_tension_ecg(req.text)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/plot/reversal")
def engine_plot_reversal(req: ReversalRequest):
    try:
        from pangu_core.plot_enhancer import generate_reversal
        result = generate_reversal(req.chapter_num, req.characters)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/plot/branches")
def engine_plot_branches(req: BranchesRequest):
    try:
        from pangu_core.plot_enhancer import explore_alternate_branches
        result = explore_alternate_branches(req.plot_summary, req.characters)
        return {"branches": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P3: quality_gate =====================

@router.post("/gate/run")
def engine_gate_run(req: GateRunRequest):
    try:
        from pangu_core.quality_gate import QualityGate
        gate = QualityGate()
        result = gate.run_all(req.text, req.chapter_num, req.prev_chapters or None, req.world_rules or None)
        return {"passed": result.passed, "total_score": round(result.total_score, 1),
                "blocker_count": result.blocker_count, "warnings": result.warnings,
                "steps": {k: {"passed": v["passed"] if isinstance(v, dict) else False,
                              "score": v.get("score",0) if isinstance(v,dict) else 0,
                              "issues": v.get("issues",[]) if isinstance(v,dict) else [],
                              "blockers": v.get("blockers",0) if isinstance(v,dict) else 0}
                          for k, v in result.step_results.items()}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P3: audit_engine =====================

@router.post("/audit/deterministic")
def engine_audit_deterministic(req: AuditDeterministicRequest):
    try:
        from pangu_core.audit_engine import DeterministicRuleEngine
        engine = DeterministicRuleEngine()
        results = engine.run_all(req.text)
        dim_names = {20: "段落等长", 21: "套话密度", 22: "公式化转折", 23: "列表式结构"}
        summary = {"dimensions": dim_names, "results": [], "passed": 0, "total": len(results), "issues": []}
        for r in results:
            dim = r.get("dimension", 0)
            passed = r.get("passed", False)
            summary["results"].append({"dimension": dim, "name": dim_names.get(dim, f"维度{dim}"),
                "passed": passed, "issues": r.get("issues", []), "details": r.get("details", []),
                "ratio": r.get("ratio", 0)})
            if passed: summary["passed"] += 1
            summary["issues"].extend(r.get("issues", []))
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/audit/full")
def engine_audit_full(req: AuditFullRequest):
    try:
        from pangu_core.audit_engine import DeterministicRuleEngine, ContinuityEngine, AUDIT_DIMENSIONS, GENRE_DIMENSIONS, GENRE_RULES, ANTI_AI_RULES
        det_engine = DeterministicRuleEngine()
        det_results = det_engine.run_all(req.text)
        cont_engine = ContinuityEngine()
        cont_findings = cont_engine.run_all(req.chapter_num, req.text)
        genre_dims = GENRE_DIMENSIONS.get(req.genre, GENRE_DIMENSIONS["通用"])
        genre_rules = GENRE_RULES.get(req.genre, {})
        return {
            "deterministic": {"results": [{"dimension": r.get("dimension",0), "passed": r.get("passed",False),
                "issues": r.get("issues",[]), "details": r.get("details",[])} for r in det_results],
                "passed": sum(1 for r in det_results if r.get("passed")), "total": len(det_results)},
            "continuity": {"findings": [{"severity": f.severity, "category": f.category, "message": f.message,
                "suggestion": f.suggestion, "chapter": f.chapter} for f in cont_findings], "total": len(cont_findings)},
            "dimensions": {str(d): AUDIT_DIMENSIONS[d] for d in genre_dims},
            "genre_rules": genre_rules, "anti_ai_rules": ANTI_AI_RULES, "active_dims": genre_dims,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: model_router =====================

@router.post("/model/analyze")
def engine_model_analyze(req: ModelAnalyzeRequest):
    try:
        from pangu_core.model_router import score_complexity
        complexity = score_complexity(req.prompt, req.task_type)
        suggestions = {
            "simple": {"model": "deepseek-chat (轻量)", "max_tokens": 2048, "cost": "¥0.001", "适用": "短文本/质检/简单润色"},
            "medium": {"model": "deepseek-chat (标准)", "max_tokens": 4096, "cost": "¥0.005", "适用": "章节写作/角色描写"},
            "complex": {"model": "deepseek-chat (高token)", "max_tokens": 8192, "cost": "¥0.01", "适用": "长篇生成/综合指导"},
        }
        return {"complexity": complexity, "prompt_length": len(req.prompt), "task_type": req.task_type,
                "suggestion": suggestions.get(complexity, suggestions["medium"])}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: token_compressor =====================

@router.post("/token/compress")
def engine_token_compress(req: TokenCompressRequest):
    try:
        from pangu_core.token_compressor import compress_prompt, estimate_savings
        compressed = compress_prompt(req.prompt, req.level)
        savings = estimate_savings(req.prompt, compressed)
        return {"original": req.prompt[:300] + ("..." if len(req.prompt) > 300 else ""),
                "compressed": compressed[:300] + ("..." if len(compressed) > 300 else ""),
                "level": req.level, "savings": savings, "full_compressed": compressed}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/token/estimate")
def engine_token_estimate(req: TokenEstimateRequest):
    try:
        orig_tokens = len(req.text) // 2
        cost = orig_tokens / 1000000 * 1.0
        return {"text_length": len(req.text), "estimated_tokens": orig_tokens,
                "estimated_cost_rmb": round(cost, 4),
                "note": "中文约2字=1token, DeepSeek约1元/1M input tokens"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: human_fingerprint =====================

@router.post("/fingerprint/learn")
def engine_fingerprint_learn(req: FingerprintLearnRequest):
    try:
        from pangu_core.human_fingerprint import get_fingerprint
        fp = get_fingerprint()
        fp.learn(req.ai_text, req.human_text)
        rules = fp.get_rules()
        injection = fp.get_prompt_injection()
        return {"edit_count": fp.edit_count, "rules": rules, "rules_count": len(rules),
                "avoid_count": len([r for r in rules if r["type"] == "avoid"]),
                "prefer_count": len([r for r in rules if r["type"] == "prefer"]),
                "injection": injection, "report": fp.report()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/fingerprint/rules")
def engine_fingerprint_rules():
    try:
        from pangu_core.human_fingerprint import get_fingerprint
        fp = get_fingerprint()
        return {"edit_count": fp.edit_count, "rules": fp.get_rules(), "injection": fp.get_prompt_injection(), "report": fp.report()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/fingerprint/reset")
def engine_fingerprint_reset():
    try:
        from pangu_core.human_fingerprint import FingerprintLearner
        import pangu_core.human_fingerprint as hf
        hf._fingerprint = FingerprintLearner()
        return {"status": "reset", "edit_count": 0}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: intrigue_engine =====================

@router.post("/intrigue/player/add")
def engine_intrigue_add_player(req: IntrigueAddPlayerRequest):
    try:
        engine = _get_intrigue_engine()
        engine.add_player(req.name, req.power, req.goal, req.hidden_goal, req.weakness)
        players = [{"name": p.name, "power": p.power, "goal": p.goal, "allies": list(p.allies), "enemies": list(p.enemies)} for p in engine.players.values()]
        return {"players": players, "count": len(engine.players)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/intrigue/relation")
def engine_intrigue_relation(req: IntrigueRelationRequest):
    try:
        engine = _get_intrigue_engine()
        engine.set_relation(req.a, req.b, req.relation)
        players = [{"name": p.name, "power": p.power, "goal": p.goal, "allies": list(p.allies), "enemies": list(p.enemies)} for p in engine.players.values()]
        return {"players": players}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/intrigue/clue")
def engine_intrigue_add_clue(req: IntrigueAddClueRequest):
    try:
        engine = _get_intrigue_engine()
        cid = engine.add_clue(req.description, req.source, req.points_to, req.reliability, req.chapter)
        clues = [{"id": c.id, "description": c.description, "source": c.source,
                  "points_to": c.points_to, "reliability": c.reliability, "resolved": c.resolved} for c in engine.clues]
        return {"clue_id": cid, "clues": clues, "unresolved": sum(1 for c in engine.clues if not c.resolved)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/intrigue/network")
def engine_intrigue_network():
    try:
        engine = _get_intrigue_engine()
        structure = engine.analyze_power_structure()
        players = [{"name": p.name, "power": p.power, "goal": p.goal, "hidden_goal": p.hidden_goal,
                     "weakness": p.weakness, "allies": list(p.allies), "enemies": list(p.enemies)} for p in engine.players.values()]
        clues = [{"id": c.id, "description": c.description, "points_to": c.points_to,
                  "reliability": c.reliability, "resolved": c.resolved} for c in engine.clues]
        return {"structure": structure, "players": players, "clues": clues,
                "unresolved_clues": sum(1 for c in engine.clues if not c.resolved)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/intrigue/generate")
def engine_intrigue_generate(req: IntrigueGenerateRequest):
    try:
        engine = _get_intrigue_engine()
        event = engine.generate_chapter_intrigue(req.chapter_num, req.protagonist)
        twist = engine.suggest_plot_twist()
        return {"event": {"chapter": event.chapter, "type": event.type, "description": event.description,
                "public_version": event.public_version, "truth": event.truth, "players_involved": event.players_involved},
                "suggested_twist": twist,
                "clues": [{"id": c.id, "description": c.description, "resolved": c.resolved} for c in engine.clues]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: drama_adapter =====================

@router.post("/drama/convert")
def engine_drama_convert(req: DramaConvertRequest):
    try:
        from pangu_core.drama_adapter import convert_to_drama, HOOK_PATTERNS
        episode = convert_to_drama(req.text, req.episode, req.genre, req.title, req.has_paywall, req.max_scenes)
        scenes_data = []
        for s in episode.scenes:
            scenes_data.append({"scene_id": s.scene_id, "location": s.location, "time": s.time,
                "shot_type": s.shot_type, "camera": s.camera, "dialogue": s.dialogue,
                "action": s.action, "emotion": s.emotion, "duration_sec": s.duration_sec})
        return {"episode": episode.episode, "title": episode.title, "genre": episode.genre,
                "scenes": scenes_data, "scene_count": len(scenes_data),
                "hook_type": episode.hook_type, "hook_description": episode.hook_description,
                "total_duration_sec": episode.total_duration_sec,
                "total_duration_min": round(episode.total_duration_sec / 60, 1),
                "paywall_position": episode.paywall_position,
                "hook_options": {k: v["template"] for k, v in HOOK_PATTERNS.items()}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/drama/split")
def engine_drama_split(req: DramaSplitRequest):
    try:
        from pangu_core.drama_adapter import _split_into_scenes, _extract_location, _extract_time, _extract_dialogue, _detect_emotion
        scene_texts = _split_into_scenes(req.text, req.max_scenes)
        scenes = []
        for i, st in enumerate(scene_texts):
            dialogues = _extract_dialogue(st)
            scenes.append({"scene_id": i + 1, "location": _extract_location(st),
                "time": _extract_time(st), "dialogue_count": len(dialogues),
                "emotion": _detect_emotion(st), "preview": st[:80] + ("..." if len(st) > 80 else "")})
        return {"scenes": scenes, "count": len(scenes)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== P4: template_bridge =====================

@router.post("/bridge/build")
def engine_bridge_build(req: BridgeBuildRequest):
    try:
        from pangu_core.template_bridge import TemplateBridge
        bridge = TemplateBridge()
        for engine, cats in req.register_knowledge.items():
            for cat, content in cats.items():
                bridge.register(engine, cat, content)
        chars = [{"name": n, "role": ""} for n in req.characters]
        injection = bridge.build_w2_injection(req.genre, req.chapter_num, chars)
        all_knowledge = {}
        for engine, cats in bridge.knowledge.items():
            all_knowledge[engine] = dict(cats)
        return {"injection": injection, "knowledge_count": len(all_knowledge),
                "knowledge": all_knowledge,
                "history": [{"chapter": h["chapter"], "score": h["score"]} for h in bridge.history],
                "effective_patterns": bridge.effective_patterns, "ineffective_patterns": bridge.ineffective_patterns}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ===================== 一键自动化流水线 =====================

class PipelineRunRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 100
    genre: str = "玄幻"
    platform: str = "qimao"
    stages: List[str] = ["quality", "proofread", "gate", "audit"]
    quality_loop_enabled: bool = True  # MVP新增: 是否启用质量飞轮（默认True）

@router.post("/pipeline/run")
def engine_pipeline_run(req: PipelineRunRequest):
    """一键全流程：质量评审 → 校对 → 门禁 → 审计 → 飞轮（可选）"""
    try:
        import time
        results = {}
        current_text = req.text
        total_score = 0
        start_time = time.time()

        # Stage 1: 质量评审
        if "quality" in req.stages:
            try:
                from pangu_core.quality_judge import QualityJudge
                judge = QualityJudge()
                qr = judge.evaluate(req.text, req.chapter_num, req.total_chapters, genre=req.genre)
                results["quality"] = {
                    "overall": qr.overall if hasattr(qr, 'overall') else qr.get("overall", 0),
                    "recommendation": qr.recommendation if hasattr(qr, 'recommendation') else qr.get("recommendation", ""),
                    "scores": qr.scores if hasattr(qr, 'scores') else qr.get("scores", {}),
                    "issues": qr.issues if hasattr(qr, 'issues') else qr.get("issues", []),
                    "feedback": qr.feedback.to_dict() if hasattr(qr, 'feedback') and qr.feedback and hasattr(qr.feedback, 'to_dict') else {},
                }
                total_score += results["quality"].get("overall", 0)
            except Exception as e:
                results["quality"] = {"error": str(e), "overall": 0}

        # ===== MVP新增: 质量飞轮逻辑 =====
        quality_loop_result = {}
        if req.quality_loop_enabled and "quality" in req.stages:
            quality_overall = results.get("quality", {}).get("overall", 0)
            threshold = 2.5
            if quality_overall < threshold:
                try:
                    from pangu_core.quality_judge import QualityJudge
                    from pangu_core.stages import W2DraftStage
                    from pangu_core.pipeline import PipelineContext, StageOutput
                    from pangu_core.data_contracts import QualityFeedback, FixSuggestion

                    feedback_data = results.get("quality", {}).get("feedback", {})
                    feedback = QualityFeedback(
                        low_dimensions=feedback_data.get("low_dimensions", []),
                        fix_suggestions=[FixSuggestion(**s) for s in feedback_data.get("fix_suggestions", [])],
                        success_patterns=feedback_data.get("success_patterns", []),
                        remaining_issues=feedback_data.get("remaining_issues", []),
                    )

                    w2 = W2DraftStage()
                    context = PipelineContext(data={
                        "state": {},
                        "chapter_num": req.chapter_num,
                        "chapter_task": f"第{req.chapter_num}章",
                        "memory": None,
                    })

                    # 飞轮修正（最多2轮）
                    for round_num in range(2):
                        rewritten = w2.rewrite(current_text, feedback, context)
                        if rewritten and len(rewritten.strip()) >= 100:
                            current_text = rewritten

                        # 再评估
                        judge2 = QualityJudge()
                        qr2 = judge2.evaluate(current_text, req.chapter_num, req.total_chapters, genre=req.genre)
                        new_overall = qr2.overall if hasattr(qr2, 'overall') else qr2.get("overall", 0)

                        if new_overall >= threshold:
                            quality_loop_result = {
                                "status": "pass",
                                "rounds": round_num + 1,
                                "final_score": new_overall,
                                "original_score": quality_overall,
                            }
                            break
                        else:
                            # 更新feedback继续修正
                            if hasattr(qr2, 'feedback') and qr2.feedback:
                                feedback = qr2.feedback

                    if not quality_loop_result:
                        quality_loop_result = {
                            "status": "partial",
                            "rounds": 2,
                            "final_score": new_overall if 'new_overall' in dir() else quality_overall,
                            "original_score": quality_overall,
                            "remaining_issues": feedback.remaining_issues if hasattr(feedback, 'remaining_issues') else [],
                        }

                    results["quality_loop"] = quality_loop_result
                except Exception as e:
                    results["quality_loop"] = {"error": str(e), "status": "error"}

        # Stage 2: 校对
        if "proofread" in req.stages:
            try:
                from pangu_core.proofreader import proofread
                corrected, report = proofread(text=current_text, use_ai=False)
                results["proofread"] = {
                    "corrected": corrected,
                    "total_fixes": report.get("total_fixes", 0),
                    "unchanged": corrected == current_text,
                }
                if corrected != current_text:
                    current_text = corrected
            except Exception as e:
                results["proofread"] = {"error": str(e), "total_fixes": 0}

        # Stage 3: 门禁
        if "gate" in req.stages:
            try:
                from pangu_core.quality_gate import QualityGate
                gate = QualityGate()
                gr = gate.run_all(current_text, req.chapter_num, None, None)
                results["gate"] = {
                    "passed": gr.passed,
                    "total_score": round(gr.total_score, 1),
                    "blocker_count": gr.blocker_count,
                    "warnings": gr.warnings[:10] if gr.warnings else [],
                }
                total_score += results["gate"]["total_score"]
            except Exception as e:
                results["gate"] = {"error": str(e), "passed": False}

        # Stage 4: 审计
        if "audit" in req.stages:
            try:
                from pangu_core.audit_engine import DeterministicRuleEngine
                det = DeterministicRuleEngine()
                dr = det.run_all(current_text)
                results["audit"] = {
                    "total_checks": len(dr),
                    "issues_found": sum(1 for r in dr if not r.get("passed", True)),
                    "details": [{"dimension": r.get("dimension", 0), "passed": r.get("passed", False)} for r in dr],
                }
            except Exception as e:
                results["audit"] = {"error": str(e)}

        elapsed = round(time.time() - start_time, 1)

        # 结论
        gate_passed = results.get("gate", {}).get("passed", True)
        quality_ok = results.get("quality", {}).get("overall", 0) >= 2.5
        proofread_ok = results.get("proofread", {}).get("total_fixes", 0) <= 10

        if not gate_passed: verdict = "门禁拦截"
        elif not quality_ok: verdict = "质量不足，需要修订"
        elif not proofread_ok: verdict = "校对问题较多，建议修订"
        else: verdict = "可发布"

        return {
            "chapter": req.chapter_num,
            "verdict": verdict,
            "total_score": round(total_score, 1),
            "stages_run": list(results.keys()),
            "results": results,
            "elapsed_seconds": elapsed,
            "text_final": current_text if not results.get("proofread", {}).get("unchanged", True) else req.text,
            "quality_loop_result": quality_loop_result,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== MVP新增: 缓存统计端点 =====================

@router.get("/cache/stats")
def engine_cache_stats():
    """返回全局缓存统计信息"""
    try:
        from pangu_core.prompt_cache import get_prompt_cache
        cache = get_prompt_cache()
        stats = cache.get_stats()
        return {"code": 0, "data": stats, "message": "ok"}
    except Exception as e:
        return {"code": 1, "data": {}, "message": str(e)}


@router.post("/cache/flush")
def engine_cache_flush(req: dict = None):
    """清空指定项目的缓存（或全量清空）"""
    try:
        from pangu_core.prompt_cache import get_prompt_cache
        cache = get_prompt_cache()
        project_id = (req or {}).get("project_id", "")
        if project_id:
            result = cache.invalidate(project_id)
        else:
            result = cache.flush()
        return {"code": 0, "data": result, "message": "ok"}
    except Exception as e:
        return {"code": 1, "data": {}, "message": str(e)}


# ======================== 系统健康检查 ========================

@router.get("/health")
def engine_health():
    """全系统健康检查 — 诊断核心模块状态、mock泄漏、降级事件。

    整合 meta_experts 诊测基础设施，一次返回所有核心模块的真实状态。
    供 Dashboard 和 CI/CD 使用。
    """
    import sys
    from datetime import datetime

    modules_status = {}
    critical_modules = [
        "pangu_core.story_contracts",
        "pangu_core.memory_layers",
        "pangu_core.rag_engine",
        "pangu_core.rag_hybrid",
        "pangu_core.prompt_builder",
        "pangu_core.pipeline",
        "pangu_core.agent_orchestrator",
        "pangu_core.guardrails",
        "pangu_core.w2_enhancer",
        "pangu_core.unified_api",
    ]

    for mod_name in critical_modules:
        mod = sys.modules.get(mod_name)
        if mod is None:
            modules_status[mod_name] = {"status": "not_loaded", "is_mock": False}
        else:
            mod_type = str(type(mod))
            is_mock = "mock" in mod_type.lower() or "magicmock" in mod_type.lower()
            modules_status[mod_name] = {
                "status": "mock_leaked" if is_mock else "healthy",
                "is_mock": is_mock,
            }

    mock_leaks = [k for k, v in modules_status.items() if v["is_mock"]]

    # 尝试加载 meta_experts 进行深度诊断
    diagnosis = None
    try:
        from pangu_core.meta_experts.meta_orchestrator import MetaOptimizationOrchestrator
        from pangu_core.meta_experts.pipeline_diagnostics_expert import PipelineDiagnosticsExpert
        from pangu_core.meta_experts.infrastructure_health_expert import InfrastructureHealthExpert

        orch = MetaOptimizationOrchestrator()
        orch.register_expert(PipelineDiagnosticsExpert())
        orch.register_expert(InfrastructureHealthExpert())
        report = orch.run_full_diagnosis(
            target_dirs=[str(Path(__file__).resolve().parent.parent.parent.parent)],
            context={"project_id": "system_health"},
        )
        diagnosis = {
            "total_findings": report.total_findings,
            "severity_distribution": report.severity_distribution,
            "summary": report.summary,
            "action_items": report.action_items[:10],
        }
    except Exception as e:
        diagnosis = {"error": str(e)}

    # 降级追踪器状态
    degradation_status = None
    try:
        from pangu_core.degradation_tracker import get_degradation_tracker
        tracker = get_degradation_tracker()
        is_healthy, health_msg, health_details = tracker.health_status()
        degradation_status = {
            "healthy": is_healthy,
            "message": health_msg,
            "total_events": health_details.get("total", 0),
            "by_layer": health_details.get("by_layer", {}),
            "recent_count": tracker.count_since(3600),
        }
    except Exception:
        pass

    overall = "critical" if mock_leaks else ("degraded" if degradation_status and not degradation_status["healthy"] else ("degraded" if diagnosis and diagnosis.get("total_findings", 0) > 5 else "healthy"))

    return {
        "status": overall,
        "timestamp": datetime.now().isoformat(),
        "modules": modules_status,
        "mock_leaks": mock_leaks,
        "diagnosis": diagnosis,
        "degradation": degradation_status,
        "degradation_note": (
            "检测到 mock 对象泄漏！请运行 pytest 后重启服务。"
            if mock_leaks else None
        ),
    }


# ======================== 统一 Agent 入口 ========================

class AgentQueryRequest(BaseModel):
    task_type: str = "chat"  # brainstorm/write/edit/analyze/validate/plan/character/worldview/style/memory/chat/editor
    project_dir: str = ""
    project_id: str = ""
    payload: dict = {}
    context: dict = {}


@router.post("/agent/query")
def engine_agent_query(req: AgentQueryRequest):
    """统一 Agent 查询入口 — 所有请求经过 UnifiedGateway 获得：
    1. 项目宪法自动注入 (Constitution)
    2. 四层记忆检索 (Memory)
    3. 三级护栏链 (Guardrails)
    4. 意图路由到对应处理器

    这是盘古 API v2 的核心入口，替代分散的 /api/generate、/api/outline 等端点。
    """
    try:
        from pangu_core.unified_api import APIRequest, get_gateway

        gateway = get_gateway()
        api_req = APIRequest(
            task_type=req.task_type,
            project_id=req.project_id,
            project_dir=req.project_dir,
            payload=req.payload,
            context=req.context,
        )
        response = gateway.process_request(api_req)

        return {
            "success": response.success,
            "content": response.content,
            "data": response.data,
            "task_id": response.task_id,
            "action_type": response.action_type,
            "suggestions": response.suggestions,
            "issues": response.issues,
            "error": response.error,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "content": "",
            "data": {},
        }


@router.get("/agent/task-types")
def engine_agent_task_types():
    """返回所有支持的任务类型及其描述"""
    return {
        "task_types": {
            "brainstorm": "头脑风暴 — 生成创意方向",
            "write": "写章节 — 通过 Pipeline(W0-W5) 生成章节",
            "edit": "编辑 — 校对/增强/风格优化",
            "analyze": "分析 — 章节分析/质量评估",
            "validate": "验证 — 一致性检查",
            "plan": "规划 — 大纲/角色设计",
            "character": "角色管理 — CRUD",
            "worldview": "世界观管理 — 规则/力量体系",
            "style": "风格分析 — 风格指纹",
            "memory": "记忆检索 — 四层记忆查询",
            "chat": "对话 — 项目上下文感知的对话",
            "editor": "编辑审稿 — EditorAgent 全面审校",
        }
    }
