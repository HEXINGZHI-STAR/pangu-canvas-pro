"""
盘古画布 — 请求/响应模型
将所有 Pydantic 模型从 main.py 提取到此模块
"""
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict


# ===== 通用生成 =====
class GenerateRequest(BaseModel):
    prompt: str
    mode: Literal["script", "character", "novel", "chapter", "outline", "brief", "seed_nodes", "polish"] = "novel"
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2000


class BriefRequest(BaseModel):
    conversation: str
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


class ChatRequest(BaseModel):
    conversation: str
    extracted: dict
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


class SeedNodesRequest(BaseModel):
    brief: dict
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


class GenerateResponse(BaseModel):
    content: str
    model: str
    usage: Optional[dict] = None


# ===== 项目管理 =====
class ProjectCreate(BaseModel):
    title: str
    genre: str = ""
    platform: str = "qimao"
    total_chapters: int = 60
    reference_book_id: Optional[int] = None


class ChapterCreate(BaseModel):
    project_id: int
    title: str = ""
    chapter_num: int = 1
    outline: str = ""
    status: str = "draft"


class CharacterCreate(BaseModel):
    project_id: int
    name: str
    role: str = ""
    traits: str = ""
    background: str = ""
    arc: str = ""
    relationships: str = ""


class LocationCreate(BaseModel):
    project_id: int
    name: str
    description: str = ""
    significance: str = ""


# ===== 风格参考 =====
class StyleGenerateRequest(BaseModel):
    source_book_id: int
    prompt: str
    mode: str = "novel"
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2000


class CanvasFromStructureRequest(BaseModel):
    book_id: int
    volume_indices: Optional[List[int]] = None


class BookRegisterRequest(BaseModel):
    title: str
    author: str = "未知"
    path: Optional[str] = None


# ===== Codex 世界观 =====
class CharacterCodexRequest(BaseModel):
    book_id: int
    name: str
    aliases: str = ""
    role: str = ""
    traits: str = ""
    background: str = ""
    arc: str = ""
    relationships: str = ""
    importance: int = 3
    tags: str = ""


class LocationCodexRequest(BaseModel):
    book_id: int
    name: str
    description: str = ""
    significance: str = ""
    scenes: str = ""
    tags: str = ""


class RelationshipRequest(BaseModel):
    book_id: int
    character_a: str
    character_b: str
    relation_type: str = ""
    description: str = ""
    intensity: int = 3
    development: str = ""


class StoryEventRequest(BaseModel):
    book_id: int
    title: str
    description: str = ""
    event_date: str = ""
    chapter_reference: str = ""
    event_type: str = "plot"
    importance: int = 3


# ===== 流水线 =====
class PipelineGenerateRequest(BaseModel):
    project_id: int
    chapter_num: int = 1
    chapter_task: str = ""
    genre: str = ""
    platform: str = "qimao"
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None


class ReviewRequest(BaseModel):
    text: str
    chapter_num: int = 1
    genre: str = ""
    platform: str = "qimao"


# ===== 草稿 =====
class DraftSaveRequest(BaseModel):
    chapter_id: str
    content: str
    title: str = ""
    word_count: int = 0


# ===== 搜索 =====
class SearchRequest(BaseModel):
    query: str
    scope: str = "all"


# ===== 知识库 =====
class KnowledgeCreateRequest(BaseModel):
    name: str
    category: str = "通用"


class KnowledgeQueryRequest(BaseModel):
    category: Optional[str] = None
    query: Optional[str] = None
    limit: int = 10


# ===== 节拍表 =====
class BeatGenerateRequest(BaseModel):
    template: str = "hero_journey"
    genre: str = ""
    logline: str = ""
    api_key: Optional[str] = None


# ===== 引擎请求模型 =====
class QualityJudgeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 60
    platform: str = "qimao"
    outline_task: str = ""
    genre: str = ""
    previous_summary: str = ""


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
    chapter_text: str
    known_entities: Optional[List[Dict]] = None
    known_relationships: Optional[List[Dict]] = None
    previous_foreshadowings: Optional[List[Dict]] = None
    chapter_num: int = 1


class TasteRuleRequest(BaseModel):
    name: str
    category: str = "custom"
    rule: str
    weight: float = 1.0


class TasteScoreRequest(BaseModel):
    text: str
    active_rules: Optional[List[str]] = None


class TerminologyRegisterRequest(BaseModel):
    terms: List[Dict]
    category: str = "default"


class TerminologyCheckRequest(BaseModel):
    text: str
    category: str = "default"
    threshold: float = 0.8


class ContextRouteRequest(BaseModel):
    chapter_text: str
    chapter_num: int = 1
    previous_context: Optional[str] = None
    knowledge_pool: Optional[List[Dict]] = None
    task_type: str = "write"


class PromptOptimizeRequest(BaseModel):
    base_prompt: str
    chapter_context: str = ""
    genre: str = ""
    chapter_num: int = 1
    target_length: Optional[int] = None
    previous_issues: Optional[List[str]] = None


class NarrativeAnalyzeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 100


class NarrativeCharacterRequest(BaseModel):
    text: str
    character_name: str = ""


class PlotTensionRequest(BaseModel):
    text: str


class PlotReversalRequest(BaseModel):
    text: str
    chapter_num: int = 1
    characters: List[str] = []


class PlotBranchesRequest(BaseModel):
    text: str
    characters: List[str] = []


class GateRunRequest(BaseModel):
    text: str
    chapter_num: int = 1


class AuditDeterministicRequest(BaseModel):
    text: str
    chapter_num: int = 1


class AuditFullRequest(BaseModel):
    text: str
    chapter_num: int = 1
    genre: str = ""
    previous_audits: Optional[List[Dict]] = None


class ModelAnalyzeRequest(BaseModel):
    text: str
    task_type: str = "write"
    budget: str = "free"


class TokenCompressRequest(BaseModel):
    text: str
    level: str = "medium"
    target_tokens: Optional[int] = None


class TokenEstimateRequest(BaseModel):
    text: str
    model: str = "deepseek-ai/DeepSeek-V4-Flash"


class FingerprintLearnRequest(BaseModel):
    original_text: str
    ai_text: str
    label: str = ""


class IntrigueAddPlayerRequest(BaseModel):
    project_id: str
    name: str
    faction: str = ""
    power_level: int = 5
    goal: str = ""
    resources: str = ""
    weakness: str = ""


class IntrigueRelationRequest(BaseModel):
    project_id: str
    player_a: str
    player_b: str
    relation_type: str = ""
    description: str = ""
    intensity: int = 3


class IntrigueClueRequest(BaseModel):
    project_id: str
    name: str
    type: str = ""
    description: str = ""
    planted_by: str = ""
    target: str = ""
    chapter_planted: int = 1
    chapter_revealed: Optional[int] = None


class IntrigueNetworkRequest(BaseModel):
    project_id: str


class IntrigueGenerateRequest(BaseModel):
    project_id: str
    chapter_num: int = 1
    genre: str = ""
    current_events: str = ""


class DramaConvertRequest(BaseModel):
    text: str
    style: str = "standard"
    scene_length: str = "auto"


class DramaSplitRequest(BaseModel):
    text: str
    scene_count: Optional[int] = None


class BridgeBuildRequest(BaseModel):
    chapter_text: str
    chapter_num: int = 1
    genre: str = ""
    characters: List[str] = []
    register_knowledge: Dict[str, Dict[str, str]] = {}
