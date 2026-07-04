from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict, Any
import os
import json
import random
import httpx
from dotenv import load_dotenv
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PANGU_ROOT = PROJECT_ROOT.parent
load_dotenv(PROJECT_ROOT / ".env")

import sys
sys.path.insert(0, str(PANGU_ROOT / "knowledge"))
sys.path.insert(0, str(PANGU_ROOT))

# ===== 全局 PROJECTS_DIR（带 fallback）=====
try:
    from pangu_core.config import PROJECTS_DIR
except ImportError:
    PROJECTS_DIR = PANGU_ROOT / "projects"

try:
    from knowledge.scripts.book_importer import BookImporter
    HAS_BOOK_IMPORTER = True
except ImportError as e:
    HAS_BOOK_IMPORTER = False
    BookImporter = None
    print(f"[WARN] BookImporter 加载失败: {e}")


def get_book_importer():
    if not HAS_BOOK_IMPORTER:
        raise HTTPException(status_code=500, detail="BookImporter 模块未加载，请检查知识库路径配置")
    return BookImporter()

try:
    from pangu_core.style_fingerprint import StyleFingerprint
    from pangu_core.beat_sheet import TEMPLATES as BEAT_TEMPLATES, MODE_OVERRIDES as BEAT_MODE_OVERRIDES
    HAS_PANGU_CORE = True
except ImportError as e:
    HAS_PANGU_CORE = False
    print(f"[WARN] pangu_core 加载失败: {e}")

try:
    from pangu_core.tools.base import ToolRegistry
    from pangu_core.tools.core_tools import ALL_TOOLS
    TOOL_REGISTRY = ToolRegistry()
    TOOL_REGISTRY.register_many(ALL_TOOLS)
    HAS_TOOLS = True
    print(f"[INFO] 工具系统加载成功: {len(ALL_TOOLS)} 个工具已注册")
except ImportError as e:
    import traceback
    HAS_TOOLS = False
    TOOL_REGISTRY = None
    print(f"[WARN] 工具系统加载失败: {e}")
    print(f"[DEBUG] 详细错误:\n{traceback.format_exc()}")

try:
    from pangu_core.guardrails import GuardrailChain
    GUARDRAIL_CHAIN = GuardrailChain()
    HAS_GUARDRAILS = True
    print("[INFO] 护栏系统加载成功")
except ImportError as e:
    import traceback
    HAS_GUARDRAILS = False
    GUARDRAIL_CHAIN = None
    print(f"[WARN] 护栏系统加载失败: {e}")
    print(f"[DEBUG] 详细错误:\n{traceback.format_exc()}")

app = FastAPI(title="盘古画布 AI 代理服务")

# 允许前端跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:8081", "http://localhost:8082", "http://localhost:8083", "http://localhost:8084", "http://localhost:8085", "http://localhost:8086", "http://localhost:8087", "http://localhost:8088", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 默认硅基流动 API
DEFAULT_BASE_URL = "https://api.siliconflow.cn/v1"
DEFAULT_MODEL = "deepseek-ai/DeepSeek-V4-Flash"

# 演示模式：开启后不调用真实大模型，直接返回模拟内容。
# 适合对外公开展示 / GitHub 仓库，避免 API Key 泄露或被滥用。
DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() in ("true", "1", "yes", "on")


def mock_content(mode: str, prompt: str) -> str:
    """演示模式下返回的伪 API 内容，看起来像正文但不含真实模型调用。"""
    if mode == "outline":
        return (
            "1. 牢中惊醒：主角从梦中醒来，发现自己身陷大牢，记忆混乱。\n"
            "2. 梳理线索：利用现代思维回忆案情，发现税银案的关键破绽。\n"
            "3. 首次交锋：借提审之机试探衙门众人，锁定可疑对象。\n"
            "4. 险中求证：在牢房中寻找被忽略的物证，为翻案埋下伏笔。\n"
            "5. 真相初现：关键证据浮出水面，主角开始布局反击。\n"
            "6. 章末钩子：幕后黑手察觉异样，新的危机悄然逼近。"
        )
    if mode == "polish":
        return (
            "【演示模式】以下为润色后的模拟正文\n\n"
            "窗外的风带着几分凉意，烛火随之轻轻摇曳，将牢房的阴影拉得忽长忽短。\n\n"
            "主角缓缓睁开眼，入目是一片昏沉的灰暗。潮湿的空气中混杂着腐朽的气息，远处牢房里传来低沉的私语与铁链拖曳的声响，像是从另一个世界传来的回响。他下意识地攥紧拳头，指甲嵌入掌心，真实的痛感让他清醒地意识到——这不是梦。\n\n"
            "\"这案子，没那么简单。\"他低声自语，眉头紧锁如锁。\n\n"
            "原主的记忆如潮水般涌来：王朝、捕快身份、被栽赃入狱、三日之后便是问斩。他必须在这短短时间内找出翻案的线索。\n\n"
            "他站起身，走到牢门前，借着走廊尽头微弱的火光打量四周。忽然，目光落在墙角一处不起眼的划痕上——那是一道新鲜的刻痕，形状怪异，不似囚犯无聊时留下的痕迹。\n\n"
            "他蹲下身，指尖轻轻抚过那道痕迹，嘴角微微上扬。\n\n"
            "\"原来如此。\"\n\n"
            "夜色渐深，牢狱里的呼吸声渐渐平稳。主角靠在墙边，闭上眼睛，脑海中已开始推演明日的每一步棋局。"
        )
    if mode in ("chapter", "scene", "script", "novel"):
        return (
            "【演示模式】以下为模拟正文示例\n\n"
            "窗外的风带着几分凉意，吹得烛火微微摇曳。\n\n"
            "主角缓缓睁开眼睛，入目的是一片昏暗。空气中弥漫着潮湿与腐朽混杂的气味，耳边传来远处牢房里的低语与铁链拖曳的声响。他下意识地握紧拳头，指甲嵌入掌心，真实的痛感让他意识到——这不是梦。\n\n"
            "\"这案子，没那么简单。\"他低声念出这句话，眉头紧锁。\n\n"
            "原主的记忆如潮水般涌来：王朝、捕快身份、被栽赃入狱、三日之后便是问斩。他必须在这短短时间内找到翻案的线索。\n\n"
            "他站起身，走到牢门前，借着走廊尽头微弱的火光打量四周。忽然，目光落在墙角一处不起眼的划痕上——那是一道新鲜的刻痕，形状怪异，不像是囚犯无聊时留下的。\n\n"
            "他蹲下身，指尖轻轻抚过那道痕迹，嘴角微微上扬。\n\n"
            "\"原来如此。\"\n\n"
            "夜色渐深，牢狱里的呼吸声渐渐平稳。主角靠在墙边，闭上眼睛，脑海中已经开始推演明日的每一步棋。"
        )
    if mode == "character":
        return (
            "【演示模式】角色小传\n\n"
            "核心性格：机敏、隐忍、嘴硬心软，擅长在绝境中寻找突破口。\n"
            "外貌关键词：修长眉眼、常带倦意、指节分明。\n"
            "目标与动机：洗清冤屈，查明真相，保护身边之人。\n"
            "软肋：对故土的疏离感与对认同的渴望。\n"
            "成长弧线：从被动求生到主动布局，最终成为左右风云的关键人物。\n\n"
            "标志性台词：\n"
            "1. \"这案子，没那么简单。\"\n"
            "2. \"让我出去，我给你们一个真相。\""
        )
    if mode == "brief":
        return json.dumps({
            "title": "演示项目",
            "logline": "被冤入狱的主角必须在三日内查明真相，否则难逃一死。",
            "genre": "悬疑 / 探案",
            "audience": "喜欢快节奏推理的网文读者",
            "protagonist": "机敏果敢的穿越者捕快",
            "conflict": "主角与幕后黑手的生死博弈",
            "setting": "架空王朝的阴暗牢狱与朝堂",
            "tone": "压抑中燃",
            "platform": "起点 / 番茄小说",
            "hooks": ["一穿越就入狱的强钩子", "三日限时的紧迫感", "墙角神秘刻痕的伏笔"],
            "next_step": "建议先细化主角关系网和关键场景"
        }, ensure_ascii=False)
    if mode == "seed_nodes":
        return json.dumps({
            "nodes": [
                {"type": "character", "title": "主角", "description": "穿越者捕快，被冤入狱，机敏果敢。"},
                {"type": "scene", "title": "牢狱", "description": "阴暗潮湿，故事开局的牢房。"},
                {"type": "plot", "title": "三日翻案", "description": "主角在三日内找到证据洗清冤屈。"}
            ]
        }, ensure_ascii=False)
    return "【演示模式】当前为伪 API 返回，未调用真实大模型。"



def build_system_prompt(mode: str) -> str:
    """根据生成模式构建系统提示词，作为盘古引擎的轻量脚手架。"""
    base = """你是盘古 AI 写作系统的创作助手。你的职责不是替作者写完整小说，而是帮作者把创意锚定、展开、结构化，让作者保留最终决策权。"""

    if mode == "chat":
        return base + """
你正在进行访谈式对话。每次回复只做两件事：
1. 用一句话确认已捕捉到的关键信息；
2. 提出一个具体、可回答的下一个问题，或给出一条可执行的创作建议。
要求：不要一次性问多个问题；语气像资深编辑，简洁、有洞察力；如果信息已经足够，建议作者点击「生成创作简报」。"""

    if mode == "brief":
        return base + """
请基于作者与你的对话，输出一份「创作简报」。简报是给作者看的脚手架，不是约束。
输出 JSON 格式（不要 markdown 代码块）：
{
  "title": "项目标题，简洁有记忆点",
  "logline": "一句话梗概，包含主角、欲望、阻碍、代价",
  "genre": "题材标签，如 男频悬疑 / 科幻 / 都市异能",
  "audience": "目标读者画像",
  "protagonist": "主角定位，含身份、性格、核心欲望",
  "conflict": "核心冲突，外部事件 + 内心矛盾",
  "setting": "世界观/关键场景一句话",
  "tone": "情绪基调，如 压抑中燃、甜虐、悬疑冷峻",
  "platform": "推荐平台，如 番茄小说 / 起点 / 知乎严选",
  "hooks": ["3-5 个可展开的悬念钩子"],
  "next_step": "给作者的一句话建议"
}
如果信息不足，合理推测并标注「待确认」。
"""

    if mode == "seed_nodes":
        return base + """
请基于创作简报，生成一组画布初始节点（角色、场景、剧情）。
输出 JSON 格式（不要 markdown 代码块）：
{
  "nodes": [
    {"type": "character", "title": "角色名", "description": "50字内角色设定"},
    {"type": "scene", "title": "场景名", "description": "50字内场景氛围"},
    {"type": "plot", "title": "第一章/关键剧情", "description": "80字内剧情方向"}
  ]
}
节点数量 3-6 个，每个节点类型可重复。保持简洁，给作者留下扩充空间。
"""

    if mode == "character":
        return base + """
请基于画布设定生成角色小传。要求：
1. 核心性格用 3 个关键词概括
2. 人物前史不超过 100 字
3. 软肋与成长弧线清晰
4. 给一句标志性台词（中文）
5. 不要写死细节，给作者留下修改空间
"""

    if mode == "chapter":
        return base + """
请基于画布设定生成完整小说章节。要求：
1. 3000-5000 字，专业分段、对话自然
2. 按「起（引入+钩子）→承（推进+冲突升级）→转（反转/高潮）→合（收尾+下章钩子）」展开
3. 注重心理描写、场景渲染、人物互动
4. 结尾必须有悬念或情感落点
"""

    if mode == "polish":
        return base + """
你是一位资深网文编辑。请对作者提供的正文进行润色，要求：
1. 保留原意和情节走向，不增删关键剧情
2. 优化句式节奏，减少口语化重复，提升画面感
3. 让对话更自然，描写更具体
4. 只输出润色后的正文，不要解释修改理由
5. 保持原有分段结构，不要过度扩写
"""

    # novel / script / default
    return base + """
请基于画布设定生成小说内容。要求：
1. 如果是章节：段落分明、对话自然、结尾留钩
2. 如果是剧情大纲：突出冲突、悬念和情绪节奏
3. 注重视角沉浸感，不要上帝视角过度解释
4. 给作者留下二创和扩展空间，不要把所有伏笔都填死
"""

# 免费/低价模型列表
AVAILABLE_MODELS = [
    {"id": "deepseek-ai/DeepSeek-V4-Flash", "name": "DeepSeek-V4-Flash（免费）", "provider": "硅基流动"},
    {"id": "deepseek-ai/DeepSeek-V3", "name": "DeepSeek-V3", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-72B-Instruct", "name": "Qwen2.5-72B", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-7B-Instruct", "name": "Qwen2.5-7B（更快）", "provider": "硅基流动"},
    {"id": "meta-llama/Meta-Llama-3.1-70B-Instruct", "name": "Llama-3.1-70B", "provider": "硅基流动"},
]

INSPIRATION_SEEDS = [
    {"keyword": "穿越", "category": "设定", "desc": "主角从现代穿越到古代/异世界"},
    {"keyword": "重生", "category": "设定", "desc": "主角重生回到过去，弥补遗憾"},
    {"keyword": "系统", "category": "设定", "desc": "主角获得游戏系统/金手指"},
    {"keyword": "修仙", "category": "题材", "desc": "修炼成仙，长生不老"},
    {"keyword": "末世", "category": "题材", "desc": "世界末日，生存挣扎"},
    {"keyword": "星际", "category": "题材", "desc": "太空探索，星际文明"},
    {"keyword": "悬疑", "category": "题材", "desc": "解谜破案，真相追寻"},
    {"keyword": "权谋", "category": "题材", "desc": "朝堂斗争，权力博弈"},
    {"keyword": "都市", "category": "题材", "desc": "现代都市，生活情感"},
    {"keyword": "校园", "category": "题材", "desc": "青春校园，成长故事"},
    {"keyword": "复仇", "category": "情节", "desc": "背负血海深仇，踏上复仇之路"},
    {"keyword": "寻宝", "category": "情节", "desc": "寻找失落宝藏，冒险探险"},
    {"keyword": "卧底", "category": "情节", "desc": "深入敌营，身份隐藏"},
    {"keyword": "逆袭", "category": "情节", "desc": "从底层崛起，打脸逆袭"},
    {"keyword": "守护", "category": "情节", "desc": "守护重要之人/事物"},
    {"keyword": "失忆", "category": "情节", "desc": "失去记忆，寻找真相"},
    {"keyword": "预言", "category": "情节", "desc": "预知未来，改变命运"},
    {"keyword": "契约", "category": "情节", "desc": "签订契约，获得力量"},
    {"keyword": "双生", "category": "情节", "desc": "双胞胎/双重人格"},
    {"keyword": "轮回", "category": "情节", "desc": "无限轮回，寻找出路"},
]

MATERIAL_LIBRARY = [
    {"category": "玄幻功法", "items": ["混沌诀", "九转玄功", "乾坤大挪移", "如来神掌", "九阳神功", "九阴真经", "北冥神功", "独孤九剑", "葵花宝典", "辟邪剑谱"]},
    {"category": "奇幻种族", "items": ["龙族", "精灵", "矮人", "兽人", "吸血鬼", "狼人", "天使", "恶魔", "亡灵", "德鲁伊"]},
    {"category": "科幻设定", "items": ["人工智能", "星际航行", "量子计算机", "基因改造", "虚拟现实", "时间旅行", "平行宇宙", "外星文明", "赛博朋克", "机械飞升"]},
    {"category": "都市职业", "items": ["医生", "律师", "程序员", "特种兵", "侦探", "厨师", "歌手", "画家", "作家", "企业家"]},
    {"category": "历史朝代", "items": ["秦朝", "汉朝", "唐朝", "宋朝", "明朝", "清朝", "三国", "南北朝", "五代十国", "春秋战国"]},
    {"category": "仙侠境界", "items": ["炼气", "筑基", "金丹", "元婴", "化神", "渡劫", "大乘", "仙人", "金仙", "仙帝"]},
    {"category": "悬疑元素", "items": ["密室杀人", "连环凶手", "消失的人", "神秘符号", "诅咒", "通灵", "时间诡计", "叙述性诡计", "暴风雪山庄", "无人生还"]},
    {"category": "情感类型", "items": ["青梅竹马", "欢喜冤家", "一见钟情", "日久生情", "虐恋情深", "破镜重圆", "暗恋成真", "姐弟恋", "师生恋", "跨国恋"]},
]

WRITING_STAGES = [
    {"id": 0, "name": "W0 主旨锚定", "desc": "确定故事核心钩子和冲突"},
    {"id": 1, "name": "W1 设定预处理", "desc": "建立世界观和角色框架"},
    {"id": 2, "name": "W2 正文初稿", "desc": "生成章节初稿内容"},
    {"id": 3, "name": "W3 逻辑质检", "desc": "检查章节逻辑一致性"},
    {"id": 4, "name": "W4 文笔精修", "desc": "优化文字质量"},
    {"id": 5, "name": "W5 导出收尾", "desc": "完成作品收尾"},
]

STAGE_SYSTEM_PROMPTS = {
    0: "你是盘古AI写作系统的【主旨锚定车间】W0。请提炼本章核心钩子、冲突、情绪基调，并返回JSON格式结果。",
    1: "你是盘古AI写作系统的【设定预处理车间】W1。请根据输入建立世界观和角色框架，并返回JSON格式结果。",
    2: "你是盘古AI写作系统的【正文初稿车间】W2。请根据输入生成章节初稿，返回JSON格式结果。",
    3: "你是盘古AI写作系统的【逻辑质检车间】W3。请检查章节逻辑一致性，返回JSON格式结果。",
    4: "你是盘古AI写作系统的【文笔精修车间】W4。请对输入文本进行润色优化，返回JSON格式结果。",
    5: "你是盘古AI写作系统的【导出收尾车间】W5。请将内容整理成最终出版格式，返回JSON格式结果。",
}


class InspirationRequest(BaseModel):
    style: str = "构思"
    keyword: Optional[str] = None
    reference_text: Optional[str] = None
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


class WorkflowRequest(BaseModel):
    stage_id: int
    project_id: str
    input_data: Dict[str, Any]
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


class RandomInspirationRequest(BaseModel):
    count: int = 3
    categories: Optional[List[str]] = None


class MashupInspirationRequest(BaseModel):
    seed1: str
    seed2: str
    seed3: Optional[str] = None
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7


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


class ContinueRequest(BaseModel):
    text: str
    max_length: int = 500
    style: str = "续写"
    temperature: float = 0.7
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None


class OutlineRequest(BaseModel):
    prompt: str
    mode: Literal["chapter", "arc", "character", "scene", "full"] = "chapter"
    chapter_count: int = 10
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 3000


class SearchRequest(BaseModel):
    query: str
    max_results: int = 10


@app.get("/")
def root():
    return {"message": "盘古画布 AI 代理服务运行中"}


@app.get("/api/models")
def get_models():
    """获取可用模型列表"""
    return {"models": AVAILABLE_MODELS}


@app.get("/api/inspiration-seeds")
def get_inspiration_seeds():
    """获取灵感种子列表"""
    return {"seeds": INSPIRATION_SEEDS}


@app.get("/api/material-library")
def get_material_library():
    """获取素材库分类列表"""
    return {"library": MATERIAL_LIBRARY}


@app.get("/api/material-library/{category}")
def get_material_by_category(category: str):
    for item in MATERIAL_LIBRARY:
        if item["category"] == category:
            return {"category": category, "items": item["items"]}
    raise HTTPException(status_code=404, detail="Category not found")


@app.post("/api/inspiration")
async def inspiration_engine(req: InspirationRequest):
    if DEMO_MODE:
        demo_results = {
            "构思": {
                "title": "星空之下的约定",
                "description": "在一个被遗忘的小镇上，少年发现了一本记载着星空秘密的古老书籍。每当夜晚降临，星星会为他指引方向，带领他踏上一段寻找失落文明的冒险之旅。",
                "outline": ["第一章：神秘的古籍", "第二章：星空的召唤", "第三章：踏上征程", "第四章：遇见伙伴", "第五章：揭开真相"]
            },
            "仿写": {
                "title": "青云问道",
                "description": "平凡少年意外获得神秘传承，踏入修仙界。在弱肉强食的世界中，他凭借毅力和智慧，一步步攀登修仙之巅，揭开惊天秘密。",
                "outline": ["第一章：山村少年", "第二章：神秘传承", "第三章：初入宗门", "第四章：崭露头角", "第五章：风云际会"]
            },
            "大纲": {
                "title": "月影传说",
                "description": "江湖中流传着月影阁的传说，据说阁主掌握着足以颠覆天下的秘密。各方势力纷纷觊觎，一场围绕月影阁的阴谋悄然展开。",
                "outline": ["第一卷：月影初现", "第二卷：江湖风云", "第三卷：阴谋重重", "第四卷：真相大白", "第五卷：尘埃落定"]
            },
            "角色": {
                "title": "大漠孤烟",
                "description": "大漠中唯一的客栈，老板娘神秘莫测。往来的旅人各怀心事，在这里上演着一出出悲欢离合的故事。",
                "outline": ["老板娘：神秘女子，来历不明", "书生：进京赶考的落魄秀才", "剑客：身负血海深仇的侠士", "商人：表面和善的走私犯"]
            }
        }
        return {"result": demo_results.get(req.style, demo_results["构思"]), "model": "demo-mode"}

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    prompt_map = {
        "构思": f"请根据关键词「{req.keyword or ''}」构思一部小说，包含小说名称、故事简介和5个章节大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"章节1\", \"章节2\", ...]}}",
        "仿写": f"请根据参考文本「{req.reference_text or ''}」仿写一部风格相似的小说，包含小说名称、故事简介和5个章节大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"章节1\", \"章节2\", ...]}}",
        "大纲": f"请根据关键词「{req.keyword or ''}」生成一部小说的详细大纲，包含书名、简介和5个卷的大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"卷1\", \"卷2\", ...]}}",
        "角色": f"请根据关键词「{req.keyword or ''}」设计一部小说的主要角色设定，包含书名、简介和4个主要角色描述。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"角色1描述\", \"角色2描述\", ...]}}"
    }

    try:
        content = await _call_llm_async(prompt_map.get(req.style, prompt_map["构思"]), "inspiration", api_key, base_url, model, req.temperature, 2500)
        try:
            data = json.loads(content)
            return {"result": data, "model": model}
        except json.JSONDecodeError:
            return {"result": {"title": "灵感生成结果", "description": content, "outline": []}, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"灵感生成失败: {str(e)}")


@app.post("/api/inspiration/random")
async def get_random_inspiration(req: RandomInspirationRequest):
    if req.categories:
        filtered_seeds = [s for s in INSPIRATION_SEEDS if s["category"] in req.categories]
    else:
        filtered_seeds = INSPIRATION_SEEDS

    count = min(req.count, len(filtered_seeds))
    selected = random.sample(filtered_seeds, count) if filtered_seeds else []
    return {"inspirations": selected}


@app.post("/api/inspiration/mashup")
async def get_mashup_inspiration(req: MashupInspirationRequest):
    seeds = [s for s in INSPIRATION_SEEDS if s["keyword"] in [req.seed1, req.seed2, req.seed3]]
    seed_descs = [s["desc"] for s in seeds]

    if DEMO_MODE:
        return {
            "concept": f"{req.seed1} + {req.seed2}" + (f" + {req.seed3}" if req.seed3 else ""),
            "description": f"一个结合{', '.join(seed_descs)}的独特故事概念：主角在{req.seed1}的世界中，通过{req.seed2}获得力量，展开一段传奇冒险。",
            "title": f"{req.seed1}之{req.seed2}",
            "outline": ["第一章：觉醒", "第二章：试炼", "第三章：成长", "第四章：决战", "第五章：新篇"]
        }

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    prompt = (
        f"请基于以下关键词生成一个高质量的故事概念：{req.seed1}、{req.seed2}"
        + (f"、{req.seed3}" if req.seed3 else "")
        + "。返回JSON格式：{\"concept\": \"概念\", \"description\": \"描述\", \"title\": \"标题\", \"outline\": [\"章节1\", ...]}"
    )

    try:
        content = await _call_llm_async(prompt, "mashup", api_key, base_url, model, req.temperature, 2500)
        try:
            data = json.loads(content)
            return {"concept": data.get("concept"), "description": data.get("description"), "title": data.get("title"), "outline": data.get("outline", [])}
        except json.JSONDecodeError:
            return {"concept": "", "description": content, "title": "", "outline": []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创意融合失败: {str(e)}")


@app.post("/api/workflow")
async def run_workflow_stage(req: WorkflowRequest):
    if req.stage_id < 0 or req.stage_id > 5:
        raise HTTPException(status_code=400, detail="Invalid stage ID (0-5)")

    stage = next((item for item in WRITING_STAGES if item["id"] == req.stage_id), None)
    if not stage:
        raise HTTPException(status_code=404, detail="Stage not found")

    system_prompt = STAGE_SYSTEM_PROMPTS.get(req.stage_id, "请完成指定写作阶段任务。")

    if DEMO_MODE:
        demo_results = {
            0: {"hook": "主角发现自己身陷大牢，记忆混乱", "conflict": "穿越者身份与古代环境的冲突", "theme": "真相与救赎", "tone": "悬疑紧张", "expected_payoff": "主角如何逃出牢笼", "suggestion": "建议先建立世界观设定"},
            1: {"world_rules": ["王朝律法森严", "存在修炼体系", "穿越者保留现代记忆"], "characters": [{"name": "林云飞", "personality": "机敏果断", "motivation": "洗清冤屈", "flaw": "过于相信逻辑", "growth_arc": "从理性到感性"}], "locations": [{"name": "京城大牢", "description": "阴暗潮湿的牢房", "atmosphere": "压抑绝望"}], "relationships": [], "suggestion": "建议开始写作第一章"},
            2: {"chapter_content": "窗外的风带着几分凉意，吹得烛火微微摇曳。主角缓缓睁开眼睛，入目的是一片昏暗...", "word_count": 2000, "pov_character": "林云飞", "emotional_beat": "迷茫与决心", "foreshadowing": ["神秘刻痕"], "chapter_hook": "悬念", "quality_check": {"pov_consistency": True, "sensory_details": True, "hook_present": True}},
            3: {"status": "PASS", "assertions_checked": {"character_facts": 10, "timeline_facts": 5, "world_facts": 8, "plot_facts": 6}, "critical_issues": [], "warnings": ["林云飞的背景尚未充分交代"], "new_facts": ["信号频率：每72小时一次"], "suggested_fixes": ["补充主角背景"], "active_plot_threads": ["主线：复仇"]},
            4: {"polished_content": "窗外的风带着几分凉意，烛火随之轻轻摇曳，将牢房的阴影拉得忽长忽短...", "style_analysis": {"avg_sentence_length": 28, "consistency_score": 9.2, "genre_adherence": 9.5}, "changes_made": ["优化句式节奏", "增强画面感"], "suggestions": ["建议检查对话自然度"]},
            5: {"final_content": "【第一章 穿越入狱】\n\n窗外的风带着几分凉意...", "formatting": {"paragraph_spacing": True, "indentation": True, "chapter_headings": True}, "errors_found": [], "export_formats": ["markdown", "docx", "txt"], "final_check": {"complete": True, "ready_for_publish": True}}
        }
        return {"stage_id": req.stage_id, "stage_name": stage["name"], "result": demo_results.get(req.stage_id, {}), "next_stage": req.stage_id + 1 if req.stage_id < 5 else None, "model": "demo-mode"}

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    user_prompt = f"【写作阶段】{stage['name']}\n\n【阶段描述】{stage['desc']}\n\n【输入数据】\n{json.dumps(req.input_data, ensure_ascii=False, indent=2)}\n\n请完成此阶段的写作任务，输出JSON格式结果。"

    try:
        content = await _call_llm_async(user_prompt, f"stage_{req.stage_id}", api_key, base_url, model, req.temperature, 3000)
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            data = {"raw_content": content}
        return {"stage_id": req.stage_id, "stage_name": stage["name"], "result": data, "next_stage": req.stage_id + 1 if req.stage_id < 5 else None, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"工作流执行失败: {str(e)}")


@app.post("/api/search")
async def web_search(req: SearchRequest):
    """联网搜索 - 搜索网络资料，支持写作时实时查资料"""
    search_query = req.query
    max_results = min(req.max_results, 20)

    if DEMO_MODE:
        mock_results = [
            {
                "title": f"关于'{search_query}'的百科介绍",
                "url": f"https://baike.baidu.com/item/{search_query}",
                "summary": f"这是关于'{search_query}'的详细百科介绍，包含历史背景、相关人物、重要事件等信息，可作为写作参考。",
                "source": "百度百科"
            },
            {
                "title": f"{search_query}在文学作品中的应用",
                "url": f"https://zh.wikipedia.org/wiki/{search_query}",
                "summary": f"探讨'{search_query}'在古今中外文学作品中的表现形式和艺术手法，对创作有很大启发。",
                "source": "维基百科"
            },
            {
                "title": f"{search_query}相关新闻报道",
                "url": f"https://news.baidu.com/ns?word={search_query}",
                "summary": f"最新关于'{search_query}'的新闻动态和事件报道，可用于获取最新素材。",
                "source": "百度新闻"
            },
            {
                "title": f"{search_query}的历史演变",
                "url": f"https://history.sina.com.cn/{search_query}",
                "summary": f"'{search_query}'从起源到发展的完整历史脉络，包含重要节点和关键人物。",
                "source": "新浪历史"
            },
        ]
        return {"results": mock_results[:max_results], "total": len(mock_results), "query": search_query}

    try:
        import requests
        
        bing_api_key = os.getenv("BING_SEARCH_API_KEY")
        if bing_api_key:
            bing_url = "https://api.bing.microsoft.com/v7.0/search"
            headers = {"Ocp-Apim-Subscription-Key": bing_api_key}
            params = {
                "q": search_query,
                "count": max_results,
                "mkt": "zh-CN",
                "responseFilter": "Webpages"
            }
            response = requests.get(bing_url, headers=headers, params=params)
            response.raise_for_status()
            data = response.json()
            
            results = []
            for item in data.get("webPages", {}).get("value", []):
                results.append({
                    "title": item.get("name", ""),
                    "url": item.get("url", ""),
                    "summary": item.get("snippet", ""),
                    "source": item.get("displayUrl", "")
                })
            return {"results": results, "total": len(results), "query": search_query}
        else:
            serpapi_key = os.getenv("SERPAPI_KEY")
            if serpapi_key:
                serpapi_url = "https://serpapi.com/search"
                params = {
                    "q": search_query,
                    "num": max_results,
                    "hl": "zh-CN",
                    "gl": "cn",
                    "api_key": serpapi_key
                }
                response = requests.get(serpapi_url, params=params)
                response.raise_for_status()
                data = response.json()
                
                results = []
                for item in data.get("organic_results", []):
                    results.append({
                        "title": item.get("title", ""),
                        "url": item.get("link", ""),
                        "summary": item.get("snippet", ""),
                        "source": item.get("displayed_link", "")
                    })
                return {"results": results, "total": len(results), "query": search_query}
            else:
                raise HTTPException(status_code=400, detail="请配置搜索引擎API Key（BING_SEARCH_API_KEY 或 SERPAPI_KEY）")

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"搜索失败: {str(e)}")


@app.post("/api/continue", response_model=GenerateResponse)
async def continue_writing(req: ContinueRequest):
    """AI续写 - 根据已有内容续写，支持续写/扩写/换写法等模式"""
    if DEMO_MODE:
        mock_content = (
            "\n\n他缓缓站起身来，目光锐利如刀，扫视着眼前的一切。\n\n"
            "空气中弥漫着一股若有若无的危机感，他知道，真正的挑战才刚刚开始。\n\n"
            "脚步声由远及近，沉稳而有力，每一步都像是踏在人心头。\n\n"
            "主角握紧了手中的武器，眼神坚定，准备迎接即将到来的风暴。"
        )
        return GenerateResponse(content=mock_content, model="demo-mode", usage={"demo": True})

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    system_prompt = (
        "你是一位专业的网络小说作家，擅长续写故事。请根据用户提供的现有内容，"
        "按照指定风格继续写作。保持文风一致，情节连贯，能够吸引读者继续阅读。"
        "不要重复已有内容，直接续写。"
    )

    style_map = {
        "续写": "请继续往下写，保持原有风格和节奏",
        "扩写": "请将当前内容扩写，增加细节描写和心理活动",
        "换写法": "请换一种表达方式重写这段内容",
        "反转": "请在续写中加入一个出人意料的反转情节",
        "高潮": "请加快节奏，进入高潮情节",
    }

    style_instructions = style_map.get(req.style, style_map["续写"])

    user_prompt = f"""【写作风格】{req.style}\n\n【风格说明】{style_instructions}\n\n【已有内容】\n{req.text}\n\n【请继续写作】"""

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": req.temperature,
                    "max_tokens": req.max_length,
                    "stream": False
                }
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )

            data = response.json()
            content = data["choices"][0]["message"]["content"]
            usage = data.get("usage")

            return GenerateResponse(content=content, model=model, usage=usage)

    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"续写失败: {str(e)}")


@app.post("/api/outline", response_model=GenerateResponse)
async def generate_outline(req: OutlineRequest):
    """AI大纲生成 - 根据设定生成详细大纲，支持章节大纲、故事弧、角色线、场景列表、完整大纲等模式"""
    if DEMO_MODE:
        mock_outlines = {
            "chapter": (
                "【演示模式】章节大纲示例\n\n"
                "第1章：穿越入狱\n- 主角从现代穿越到古代，发现自己身陷大牢\n- 记忆混乱，逐渐梳理身份和处境\n- 章末钩子：狱卒带来神秘口信\n\n"
                "第2章：狱中求生\n- 利用现代知识分析案情\n- 发现牢房中的隐藏线索\n- 结识神秘狱友\n\n"
                "第3章：初次交锋\n- 借提审之机试探各方势力\n- 与反派首次正面交锋\n- 锁定关键嫌疑人\n\n"
                "第4章：险中取证\n- 在危险中寻找证据\n- 遭遇追杀，险死还生\n- 掌握关键物证\n\n"
                "第5章：真相初现\n- 串联线索，拼凑真相\n- 发现幕后黑手\n- 开始布局反击"
            ),
            "arc": (
                "【演示模式】故事弧大纲示例\n\n"
                "第一卷：入狱翻案（第1-15章）\n- 核心冲突：主角洗刷冤屈\n- 关键事件：穿越→取证→翻案\n- 情感曲线：绝望→希望→胜利\n\n"
                "第二卷：江湖风云（第16-35章）\n- 核心冲突：卷入更大的阴谋\n- 关键事件：结识盟友→揭露阴谋→对抗反派\n- 情感曲线：平静→危机→高潮\n\n"
                "第三卷：朝堂权谋（第36-60章）\n- 核心冲突：权力斗争\n- 关键事件：入京→站队→决战\n- 情感曲线：隐忍→爆发→巅峰"
            ),
            "character": (
                "【演示模式】角色线大纲示例\n\n"
                "主角成长线：\n1. 被动求生阶段（第1-5章）：适应环境，寻找生存之道\n2. 主动反击阶段（第6-15章）：收集证据，洗刷冤屈\n3. 能力觉醒阶段（第16-30章）：发现特殊能力，实力提升\n4. 领袖崛起阶段（第31-60章）：建立势力，影响天下\n\n"
                "反派动机线：\n1. 阴谋布局（第1-10章）：隐藏身份，操纵棋局\n2. 暴露破绽（第11-25章）：被主角发现线索\n3. 疯狂反扑（第26-45章）：动用全部力量追杀\n4. 最终对决（第46-60章）：与主角正面交锋"
            ),
            "scene": (
                "【演示模式】场景大纲示例\n\n"
                "关键场景列表：\n\n"
                "场景1：阴暗牢房\n- 氛围：潮湿、压抑、绝望\n- 功能：故事开端，建立基调\n- 关键元素：神秘刻痕、发霉的稻草、远处的铁链声\n\n"
                "场景2：衙门公堂\n- 氛围：威严、虚伪、紧张\n- 功能：主角与反派初次交锋\n- 关键元素：惊堂木、阴暗的角落、围观人群\n\n"
                "场景3：废弃庙宇\n- 氛围：破败、神秘、危险\n- 功能：秘密会面，获取情报\n- 关键元素：残碑、蛛网、隐藏的地道\n\n"
                "场景4：决战之地\n- 氛围：紧张、壮烈、宿命感\n- 功能：故事高潮，最终对决\n- 关键元素：夕阳、残剑、随风飘动的旗帜"
            ),
            "full": (
                "【演示模式】完整大纲示例\n\n"
                "《狱中神探》完整大纲\n\n"
                "一、故事概述\n被冤入狱的现代侦探穿越到古代，必须在三日内查明真相，否则难逃一死。\n\n"
                "二、核心设定\n- 世界观：架空王朝，吏治腐败\n- 主角：现代侦探穿越者，机敏果敢\n- 核心冲突：主角与幕后黑手的生死博弈\n\n"
                "三、故事弧划分\n1. 第一卷：入狱翻案（第1-15章）\n2. 第二卷：江湖风云（第16-35章）\n3. 第三卷：朝堂权谋（第36-60章）\n\n"
                "四、章节大纲（前10章）\n第1章：穿越入狱\n第2章：狱中求生\n第3章：初次交锋\n...\n\n"
                "五、角色设定\n主角：林云飞，现代刑侦专家\n反派：王知府，表面清廉实则贪污\n\n"
                "六、关键场景\n阴暗牢房、衙门公堂、废弃庙宇、决战之地"
            )
        }
        return GenerateResponse(content=mock_outlines.get(req.mode, mock_outlines["chapter"]), model="demo-mode", usage={"demo": True})

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    mode_instructions = {
        "chapter": f"请生成{req.chapter_count}章的详细章节大纲，每章包含标题、核心事件、章末钩子，格式清晰。",
        "arc": "请将故事划分为若干大卷/故事弧，每个弧包含标题、起止章节、核心主题、关键事件、情感曲线。",
        "character": "请为主角和主要配角生成详细的人物成长线大纲，包含阶段划分、关键转折点、性格变化。",
        "scene": "请列出故事中的关键场景，每个场景包含名称、氛围描述、功能作用、关键元素。",
        "full": f"请生成完整的小说大纲，包含故事概述、核心设定、故事弧划分、前{req.chapter_count}章章节大纲、主要角色设定、关键场景列表。"
    }

    system_prompt = (
        "你是一位专业的小说大纲设计师。请根据用户提供的设定，生成高质量的小说大纲。"
        "要求结构清晰、逻辑严谨、悬念迭起，给作者留下足够的创作空间。"
    )

    user_prompt = f"""【大纲模式】{req.mode}\n\n【模式说明】{mode_instructions[req.mode]}\n\n【设定】\n{req.prompt}\n\n请生成详细大纲："""

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": req.temperature,
                    "max_tokens": req.max_tokens,
                    "stream": False
                }
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )

            data = response.json()
            content = data["choices"][0]["message"]["content"]
            usage = data.get("usage")

            return GenerateResponse(content=content, model=model, usage=usage)

    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"大纲生成失败: {str(e)}")


@app.post("/api/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    """调用大模型生成内容；演示模式下返回伪 API 内容，不消耗真实 Token。"""
    if DEMO_MODE:
        return GenerateResponse(content=mock_content(req.mode, req.prompt), model="demo-mode", usage={"demo": True})

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    system_prompt = build_system_prompt(req.mode)

    user_prompt = f"【生成模式】{req.mode}\n\n{req.prompt}"

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": req.temperature,
                    "max_tokens": req.max_tokens,
                    "stream": False
                }
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )

            data = response.json()
            content = data["choices"][0]["message"]["content"]
            usage = data.get("usage")

            return GenerateResponse(content=content, model=model, usage=usage)

    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成失败: {str(e)}")


@app.post("/api/generate/stream")
async def generate_stream(req: GenerateRequest):
    """流式调用大模型生成内容，实时返回结果"""
    if DEMO_MODE:
        content = mock_content(req.mode, req.prompt)
        from fastapi.responses import StreamingResponse
        async def mock_stream():
            for chunk in [content[:200], content[200:400], content[400:600], content[600:]]:
                yield f"data: {json.dumps({'content': chunk})}\n\n"
        return StreamingResponse(mock_stream(), media_type="text/event-stream")

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    system_prompt = build_system_prompt(req.mode)
    user_prompt = f"【生成模式】{req.mode}\n\n{req.prompt}"

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": req.temperature,
                    "max_tokens": req.max_tokens,
                    "stream": True
                },
                timeout=None
            )

            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )

            from fastapi.responses import StreamingResponse

            async def stream_content():
                buffer = ""
                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        try:
                            data = json.loads(line[6:])
                            if data.get("choices"):
                                delta = data["choices"][0].get("delta", {})
                                content = delta.get("content", "")
                                if content:
                                    buffer += content
                                    if len(buffer) >= 50:
                                        yield f"data: {json.dumps({'content': buffer})}\n\n"
                                        buffer = ""
                        except json.JSONDecodeError:
                            continue
                if buffer:
                    yield f"data: {json.dumps({'content': buffer})}\n\n"
                yield "data: [DONE]\n\n"

            return StreamingResponse(stream_content(), media_type="text/event-stream")

    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成失败: {str(e)}")


async def _call_llm_async(prompt: str, mode: str, api_key: str, base_url: str, model: str, temperature: float, max_tokens: int = 2000) -> str:
    """异步调用大模型，供 brief / seed_nodes 接口复用。"""
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": build_system_prompt(mode)},
                    {"role": "user", "content": prompt}
                ],
                "temperature": temperature,
                "max_tokens": max_tokens,
                "stream": False
            }
        )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]


@app.post("/api/brief")
async def generate_brief(req: BriefRequest):
    """基于对话生成创作简报（盘古 W0 主旨锚定的轻量版）。"""
    if DEMO_MODE:
        return {"brief": json.loads(mock_content("brief", req.conversation)), "model": "demo-mode"}

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    try:
        content = await _call_llm_async(
            req.conversation,
            "brief",
            api_key,
            base_url,
            model,
            req.temperature,
            2000
        )
        try:
            data = json.loads(content)
            return {"brief": data, "model": model}
        except json.JSONDecodeError:
            return {"brief": {"raw": content}, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"简报生成失败: {str(e)}")


@app.post("/api/chat")
async def chat(req: ChatRequest):
    """Agent 访谈对话：基于对话历史和已提取信息，返回下一步问题或建议。"""
    if DEMO_MODE:
        return {"reply": "【演示模式】看起来你已经提供了一个很有趣的设定。接下来我们可以一起细化主角的动机，或者先搭建故事的关键场景。你想从哪一步开始？", "model": "demo-mode"}

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    user = f"【已提取信息】\n{json.dumps(req.extracted, ensure_ascii=False, indent=2)}\n\n【对话历史】\n{req.conversation}\n\n请以上下文继续对话。"

    try:
        content = await _call_llm_async(
            user,
            "chat",
            api_key,
            base_url,
            model,
            req.temperature,
            800
        )
        return {"reply": content, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"对话失败: {str(e)}")


@app.post("/api/seed-nodes")
async def generate_seed_nodes(req: SeedNodesRequest):
    """基于简报生成画布种子节点。"""
    if DEMO_MODE:
        data = json.loads(mock_content("seed_nodes", ""))
        return {"nodes": data.get("nodes", []), "model": "demo-mode"}

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    prompt = f"【创作简报】\n{json.dumps(req.brief, ensure_ascii=False, indent=2)}\n\n请基于以上简报生成画布初始节点。"

    try:
        content = await _call_llm_async(
            prompt,
            "seed_nodes",
            api_key,
            base_url,
            model,
            req.temperature,
            2000
        )
        try:
            data = json.loads(content)
            return {"nodes": data.get("nodes", []), "model": model}
        except json.JSONDecodeError:
            return {"nodes": [], "raw": content, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"种子节点生成失败: {str(e)}")


@app.post("/api/generate-stream")
async def generate_stream(req: GenerateRequest):
    """流式生成（SSE）；演示模式下返回模拟内容的 SSE 流。"""
    from fastapi.responses import StreamingResponse

    if DEMO_MODE:
        async def demo_event_generator():
            content = mock_content(req.mode, req.prompt)
            chunk_size = 20
            for i in range(0, len(content), chunk_size):
                chunk = content[i:i + chunk_size]
                yield f"data: {json.dumps({'choices': [{'delta': {'content': chunk}}]}, ensure_ascii=False)}\n\n"
            yield "data: [DONE]\n\n"
        return StreamingResponse(demo_event_generator(), media_type="text/event-stream")

    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")

    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL

    async def event_generator():
        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream(
                "POST",
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": "你是盘古写作助手。"},
                        {"role": "user", "content": req.prompt}
                    ],
                    "temperature": req.temperature,
                    "max_tokens": req.max_tokens,
                    "stream": True
                }
            ) as response:
                async for line in response.aiter_lines():
                    if line.startswith("data: "):
                        yield f"{line}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


# ============================================================================
# 仿写参考 API
# ============================================================================

class StyleReferenceRequest(BaseModel):
    book_id: Optional[int] = None
    book_title: Optional[str] = None


class StyleGenerateRequest(BaseModel):
    prompt: str
    book_id: Optional[int] = None
    mode: Literal["script", "character", "novel", "chapter", "outline", "polish"] = "novel"
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2000


@app.get("/api/style-reference/books")
def list_style_books(limit: int = Query(None, description="返回数量限制，默认无限制")):
    """获取所有参考书籍列表"""
    try:
        importer = BookImporter()
        books = importer.db.list_books(only_reference=True, limit=limit)
        return {"books": books}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取书籍列表失败: {str(e)}")


@app.get("/api/style-reference/{book_id}")
def get_style_reference(book_id: int):
    """获取指定书籍的仿写参考（文风指纹+样本）"""
    try:
        importer = BookImporter()
        reference = importer.get_writing_reference(book_id)
        if not reference:
            raise HTTPException(status_code=404, detail="书籍不存在")
        return reference
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取仿写参考失败: {str(e)}")


@app.post("/api/style-reference/generate")
async def generate_with_style(req: StyleGenerateRequest):
    """基于仿写参考生成内容"""
    try:
        style_injection = ""
        
        if req.book_id:
            try:
                importer = BookImporter()
                reference = importer.get_writing_reference(req.book_id)
                if reference:
                    style_injection = reference.get('prompt_injection', '')
            except Exception as e:
                print(f"获取仿写参考失败: {e}")
        
        full_prompt = f"{style_injection}\n\n【生成模式】{req.mode}\n\n{req.prompt}"
        
        gen_req = GenerateRequest(
            prompt=full_prompt,
            mode=req.mode,
            api_key=req.api_key,
            base_url=req.base_url,
            model=req.model,
            temperature=req.temperature,
            max_tokens=req.max_tokens
        )
        
        return await generate(gen_req)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"仿写生成失败: {str(e)}")


@app.get("/api/style-reference/{book_id}/chapters")
def list_book_chapters(book_id: int):
    """获取书籍的章节列表"""
    try:
        importer = BookImporter()
        chapters = importer.db.get_chapters(book_id)
        return {"chapters": chapters}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取章节列表失败: {str(e)}")


@app.get("/api/style-reference/{book_id}/chapter/{chapter_id}")
def get_chapter_content(book_id: int, chapter_id: int):
    """获取章节内容"""
    try:
        importer = BookImporter()
        chapters = importer.db.get_chapters(book_id)
        chapter = next((c for c in chapters if c['id'] == chapter_id), None)
        if not chapter:
            raise HTTPException(status_code=404, detail="章节不存在")
        return chapter
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取章节内容失败: {str(e)}")


# ======== P3-2: 风格量化引擎 ========

@app.get("/api/style-reference/{book_id}/style-metrics")
def get_style_metrics(book_id: int):
    """分析参考书风格量化指标

    从已加载的参考书章节中提取可量化指标：
    - 句子长度分布（短/中/长句比例）
    - 对话占比
    - 形容词/副词密度
    - 段落长度
    - 章节字数统计
    - 常用句式/开头模式
    """
    try:
        importer = BookImporter()
        chapters = importer.db.get_chapters(book_id)
        books = importer.db.get_books()
        book = next((b for b in books if b['id'] == book_id), None)
        if not book:
            raise HTTPException(status_code=404, detail="书籍不存在")

        if not chapters:
            return {"book_id": book_id, "book_title": book.get('title', ''), "metrics": None, "message": "该书暂无章节数据"}

        # 收集所有章节文本
        all_text = ""
        chapter_lengths = []
        for ch in chapters:
            content = ch.get('content', '')
            if content:
                all_text += content + "\n"
                chapter_lengths.append(len(content))

        if not all_text.strip():
            return {"book_id": book_id, "book_title": book.get('title', ''), "metrics": None, "message": "所有章节内容为空"}

        import re

        # 1. 句子分割（按 。！？!?\n 切分）
        sentences = re.split(r'[。！？!?\n]+', all_text)
        sentences = [s.strip() for s in sentences if len(s.strip()) > 1]

        sent_lengths = [len(s) for s in sentences]
        avg_sent_len = round(sum(sent_lengths) / len(sent_lengths), 1) if sent_lengths else 0
        short_sents = sum(1 for l in sent_lengths if l < 20)
        medium_sents = sum(1 for l in sent_lengths if 20 <= l <= 50)
        long_sents = sum(1 for l in sent_lengths if l > 50)
        total_sents = len(sent_lengths)

        # 2. 对话占比（检测引号包裹的内容）
        quote_patterns = [r'「[^」]*」', r'『[^』]*』', r'"[^"]*"', r'"[^"]*"', r"'[^']*'"]
        dialogue_chars = 0
        for pattern in quote_patterns:
            for match in re.finditer(pattern, all_text):
                dialogue_chars += len(match.group())
        dialogue_ratio = round(dialogue_chars / max(len(all_text), 1) * 100, 1)

        # 3. 形容词密度（"的"字密度代表修饰程度）
        de_count = all_text.count('的')
        de_density = round(de_count / max(len(all_text), 1) * 100, 2)

        # 4. 段落分析
        paragraphs = re.split(r'\n{2,}', all_text)
        paragraphs = [p.strip() for p in paragraphs if len(p.strip()) > 10]
        para_lengths = [len(p) for p in paragraphs]
        avg_para_len = round(sum(para_lengths) / len(para_lengths), 1) if para_lengths else 0

        # 5. 章节统计
        avg_ch_len = round(sum(chapter_lengths) / len(chapter_lengths), 0) if chapter_lengths else 0
        min_ch_len = min(chapter_lengths) if chapter_lengths else 0
        max_ch_len = max(chapter_lengths) if chapter_lengths else 0

        # 6. 常用开头模式（句首2字的频率统计）
        starter_counter = {}
        for s in sentences:
            if len(s) >= 2:
                starter = s[:2]
                starter_counter[starter] = starter_counter.get(starter, 0) + 1
        top_starters = sorted(starter_counter.items(), key=lambda x: x[1], reverse=True)[:10]

        # 7. 词频特征（助词/连词密度）
        liao_count = all_text.count('了')
        zhe_count = all_text.count('着')
        guo_count = all_text.count('过')
        di_count = all_text.count('地')
        dan_count = all_text.count('但')
        que_count = all_text.count('却')
        bian_count = all_text.count('便')

        total_chars = max(len(all_text), 1)

        # 8. 段落首句长度（判断开篇风格）
        first_sentences = []
        for para in paragraphs[:20]:
            first_sent = re.split(r'[。！？!?]', para)[0]
            if first_sent.strip():
                first_sentences.append(len(first_sent.strip()))

        avg_first_sent_len = round(sum(first_sentences) / len(first_sentences), 1) if first_sentences else 0

        # 9. 感叹号/问号密度（情感强度指标）
        exclaim_count = all_text.count('！') + all_text.count('!')
        question_count = all_text.count('？') + all_text.count('?')
        exclaim_density = round(exclaim_count / total_chars * 1000, 1)
        question_density = round(question_count / total_chars * 1000, 1)

        metrics = {
            "total_chars": len(all_text),
            "total_chapters": len(chapters),
            "chapter_stats": {
                "avg_length": int(avg_ch_len),
                "min_length": min_ch_len,
                "max_length": max_ch_len,
            },
            "sentence": {
                "total_sentences": total_sents,
                "avg_length": avg_sent_len,
                "distribution": {
                    "short_pct": round(short_sents / max(total_sents, 1) * 100, 1),
                    "medium_pct": round(medium_sents / max(total_sents, 1) * 100, 1),
                    "long_pct": round(long_sents / max(total_sents, 1) * 100, 1),
                },
                "style_label": "简约精炼" if avg_sent_len < 25 else ("均衡流畅" if avg_sent_len < 40 else "长句铺陈"),
            },
            "dialogue": {
                "ratio": dialogue_ratio,
                "style_label": "对话驱动型" if dialogue_ratio > 35 else ("均衡型" if dialogue_ratio > 15 else "叙述驱动型"),
            },
            "modifier_density": {
                "de_per_100": de_density,
                "di_per_100": round(di_count / total_chars * 100, 2),
                "style_label": "修饰丰富" if de_density > 4 else ("修饰适中" if de_density > 2.5 else "简洁直白"),
            },
            "paragraph": {
                "avg_length": avg_para_len,
                "style_label": "手机屏友好（短段落）" if avg_para_len < 100 else ("传统叙述（中段落）" if avg_para_len < 250 else "密集排版（长段落）"),
            },
            "emotion_markers": {
                "liao_count": liao_count,
                "zhe_count": zhe_count,
                "guo_count": guo_count,
                "exclaim_per_1k": exclaim_density,
                "question_per_1k": question_density,
                "style_label": "高情感浓度" if exclaim_density > 3 else ("情感适中" if exclaim_density > 1 else "冷静克制"),
            },
            "connectives": {
                "dan_count": dan_count,
                "que_count": que_count,
                "bian_count": bian_count,
            },
            "top_sentence_starters": [
                {"pattern": p, "count": c} for p, c in top_starters
            ],
            "avg_first_sentence_length": avg_first_sent_len,
        }

        return {
            "book_id": book_id,
            "book_title": book.get('title', ''),
            "metrics": metrics,
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"风格分析失败: {str(e)}")


# ============================================================================
# 仿写工厂模式 API
# ============================================================================

class ExtractStructureRequest(BaseModel):
    book_id: int
    layer: Literal["quick", "deep", "detail"] = "quick"
    arc_id: Optional[str] = None
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None


@app.post("/api/style-reference/{book_id}/extract-structure")
async def extract_book_structure(book_id: int, req: ExtractStructureRequest):
    """分层提取书籍结构：
    - quick: 零Token，仅提取章节标题构建骨架大纲
    - deep: 低Token，AI将章节分组为大卷/弧结构
    - detail: 中等Token，分析指定弧的详细内容
    """
    try:
        importer = BookImporter()
        
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM books WHERE id = ?', (book_id,))
        book_row = cursor.fetchone()
        
        if not book_row:
            raise HTTPException(status_code=404, detail="书籍不存在")
        
        book = dict(book_row)
        
        cursor.execute('SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_num', (book_id,))
        chapter_rows = cursor.fetchall()
        conn.close()
        
        if not chapter_rows:
            raise HTTPException(status_code=404, detail="未找到章节")
        
        chapters = [dict(ch) for ch in chapter_rows]
        cached_structure = importer.db.get_book_structure(book_id)
        
        if req.layer == "quick":
            return extract_layer1_quick(book, chapters, cached_structure)
        
        elif req.layer == "deep":
            return await extract_layer2_deep(book, chapters, cached_structure, req)
        
        elif req.layer == "detail":
            return await extract_layer3_detail(book, chapters, cached_structure, req)
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"提取书籍结构失败: {str(e)}")


def extract_layer1_quick(book, chapters, cached_structure):
    """第一层：零Token，纯本地提取章节标题构建骨架大纲"""
    if cached_structure and cached_structure.get('layer1_outline'):
        layer1 = cached_structure['layer1_outline']
    else:
        layer1 = {
            "book_title": book['title'],
            "total_chapters": len(chapters),
            "chapters": [
                {"chapter_num": ch['chapter_num'], "title": ch['title']}
                for ch in chapters
            ]
        }
        importer = BookImporter()
        importer.db.save_book_structure(book['id'], layer1_outline=layer1)
    
    nodes = []
    edges = []
    
    root_node = {
        "id": "root",
        "type": "chapter",
        "title": book['title'],
        "subtitle": f"{len(chapters)}章 · {book.get('word_count', 0)}字",
        "description": book.get('genre', '未知题材'),
        "tags": ["root"]
    }
    nodes.append(root_node)
    
    chapters_per_group = 10
    total_groups = (len(chapters) + chapters_per_group - 1) // chapters_per_group
    
    for group_idx in range(total_groups):
        start_ch = group_idx * chapters_per_group + 1
        end_ch = min((group_idx + 1) * chapters_per_group, len(chapters))
        
        # 语义化分组标题
        group_title = f"第{group_idx + 1}部分"
        group_type_tag = "group"
        total_ch = len(chapters)
        if end_ch <= 5:
            group_title = "开篇"
            group_type_tag = "起"
        elif start_ch >= total_ch - 5:
            group_title = "结局"
            group_type_tag = "合"
        elif group_idx == total_groups // 2:
            group_title = "高潮"
            group_type_tag = "转"
        elif group_idx > 0 and group_idx < total_groups // 2:
            group_title = "发展"
            group_type_tag = "承"

        # 生成组概要描述：收集该组所有章节标题拼接
        group_ch_titles = [chapters[i]['title'] for i in range(start_ch - 1, end_ch)]
        group_summary = f"第{start_ch}-{end_ch}章，涵盖：{'、'.join(group_ch_titles[:5])}"
        if len(group_ch_titles) > 5:
            group_summary += f"等{len(group_ch_titles)}章"

        group_node = {
            "id": f"group_{group_idx}",
            "type": "plot",
            "title": group_title,
            "subtitle": f"第{start_ch}-{end_ch}章",
            "description": group_summary,
            "tags": ["group", group_type_tag]
        }
        nodes.append(group_node)
        edges.append({
            "source": "root",
            "target": f"group_{group_idx}",
            "type": "hierarchy"
        })
        
        # 修复截断Bug：显示该组全部章节，不再硬截断为5章
        for ch_idx in range(start_ch - 1, end_ch):
            ch = chapters[ch_idx]
            # 修复空描述：填入章节标题或摘要
            ch_desc = ch.get('summary', '') or ch['title']
            # 语义标签：从标题推断类型
            emotion_tag = ""
            genre_tag = ""
            ch_title_lower = ch['title'].lower() if ch['title'] else ""
            if any(kw in ch_title_lower for kw in ['战', '斗', '杀', '攻', '对决', '交锋']):
                genre_tag = "战斗"
                emotion_tag = "紧张"
            elif any(kw in ch_title_lower for kw in ['泪', '悲', '伤', '别', '离别', '死亡', '牺牲']):
                genre_tag = "情感"
                emotion_tag = "悲伤"
            elif any(kw in ch_title_lower for kw in ['笑', '欢', '喜', '重逢', '团聚', '胜利']):
                genre_tag = "情感"
                emotion_tag = "温馨"
            elif any(kw in ch_title_lower for kw in ['密', '谜', '暗', '阴谋', '伏', '悬念', '揭秘']):
                genre_tag = "悬疑"
                emotion_tag = "好奇"
            elif any(kw in ch_title_lower for kw in ['谈', '议', '谋', '约定', '联盟', '交易']):
                genre_tag = "对话"
                emotion_tag = "平静"
            elif any(kw in ch_title_lower for kw in ['悟', '修', '练', '突破', '觉醒', '进阶']):
                genre_tag = "修炼"
                emotion_tag = "振奋"

            chapter_node = {
                "id": f"ch_{ch['chapter_num']}",
                "type": "chapter",
                "title": ch['title'],
                "subtitle": f"第{ch['chapter_num']}章",
                "description": ch_desc,
                "tags": ["chapter", genre_tag or "章节", emotion_tag or "待定"]
            }
            nodes.append(chapter_node)
            edges.append({
                "source": f"group_{group_idx}",
                "target": f"ch_{ch['chapter_num']}",
                "type": "hierarchy"
            })
    
    return {
        "layer": "quick",
        "nodes": nodes,
        "edges": edges,
        "token_cost": 0,
        "total_chapters": len(chapters)
    }


def get_book_world_codex(book_id):
    """获取书籍的完整世界观数据（角色、地点、关系、事件）"""
    importer = BookImporter()
    conn = importer.db._get_connection()
    cursor = conn.cursor()
    
    result = {
        "book_id": book_id,
        "characters": [],
        "locations": [],
        "relationships": [],
        "events": []
    }
    
    try:
        cursor.execute('SELECT * FROM world_characters WHERE book_id = ? ORDER BY id', (book_id,))
        result["characters"] = [dict(row) for row in cursor.fetchall()]
        
        cursor.execute('SELECT * FROM world_locations WHERE book_id = ? ORDER BY id', (book_id,))
        result["locations"] = [dict(row) for row in cursor.fetchall()]
        
        cursor.execute('SELECT * FROM world_relationships WHERE book_id = ? ORDER BY id', (book_id,))
        result["relationships"] = [dict(row) for row in cursor.fetchall()]
        
        cursor.execute('SELECT * FROM world_events WHERE book_id = ? ORDER BY event_order, id', (book_id,))
        result["events"] = [dict(row) for row in cursor.fetchall()]
    except Exception as e:
        print(f"[WARN] 获取世界观数据失败: {e}")
    finally:
        conn.close()
    
    return result


@app.get("/api/style-reference/{book_id}/world-codex")
def get_world_codex(book_id: int):
    """获取书籍的完整世界观数据"""
    try:
        cursor = get_book_importer().db._get_connection().cursor()
        cursor.execute('SELECT * FROM books WHERE id = ?', (book_id,))
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="书籍不存在")
        cursor.close()
        return get_book_world_codex(book_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def extract_layer2_deep(book, chapters, cached_structure, req):
    """第二层：低Token，AI将章节标题分组为大卷/弧结构"""
    if cached_structure and cached_structure.get('layer2_arcs'):
        arcs = cached_structure['layer2_arcs']
        return build_nodes_from_arcs(book, arcs)
    
    chapter_titles = "\n".join([
        f"{ch['chapter_num']}. {ch['title']}" 
        for ch in chapters
    ])
    
    system_prompt = """你是一个专业的小说结构分析师。请根据以下章节标题列表，将小说划分为若干大卷/故事弧。

输出格式要求（JSON）：
{
  "arcs": [
    {
      "id": "arc_1",
      "title": "第一卷：入狱翻案",
      "description": "主角穿越入狱，在三天内找到证据洗清冤屈的故事线",
      "start_chapter": 1,
      "end_chapter": 12,
      "chapters": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      "type": "主线推进",
      "key_events": ["主角入狱", "发现线索", "找到证据", "翻案成功"]
    }
  ]
}

要求：
1. 将小说划分为3-6个大卷/故事弧
2. 每个弧要有清晰的主题和起止章节
3. 推测每个弧的关键事件
4. 输出纯JSON格式，不要markdown"""

    user_prompt = f"""书籍信息：
标题：{book['title']}
题材：{book.get('genre', '未知')}
总章节数：{len(chapters)}章

章节标题列表：
{chapter_titles}

请分析以上章节标题，将小说划分为若干大卷/故事弧。"""

    if DEMO_MODE:
        arcs = [
            {
                "id": "arc_1",
                "title": "第一卷：开篇",
                "description": "故事背景介绍，主角登场，核心冲突初现",
                "start_chapter": 1,
                "end_chapter": min(10, len(chapters)),
                "chapters": list(range(1, min(11, len(chapters)+1))),
                "type": "背景铺垫",
                "key_events": ["主角登场", "背景介绍", "冲突初现"]
            },
            {
                "id": "arc_2",
                "title": "第二卷：发展",
                "description": "剧情逐步展开，主角成长，冲突升级",
                "start_chapter": min(11, len(chapters)+1),
                "end_chapter": min(25, len(chapters)),
                "chapters": list(range(min(11, len(chapters)+1), min(26, len(chapters)+1))),
                "type": "主线推进",
                "key_events": ["主角成长", "新角色登场", "冲突升级"]
            },
            {
                "id": "arc_3",
                "title": "第三卷：高潮",
                "description": "故事的最高点，核心冲突爆发",
                "start_chapter": min(26, len(chapters)+1),
                "end_chapter": min(40, len(chapters)),
                "chapters": list(range(min(26, len(chapters)+1), min(41, len(chapters)+1))),
                "type": "高潮爆发",
                "key_events": ["大战爆发", "真相揭露", "生死抉择"]
            }
        ]
        importer = BookImporter()
        importer.db.save_book_structure(book['id'], layer2_arcs=arcs, token_cost=500)
        return build_nodes_from_arcs(book, arcs)
    
    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    
    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL
    
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": 0.3,
                    "max_tokens": 2000,
                    "stream": False
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )
            
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            
            try:
                import re
                json_match = re.search(r'\{[\s\S]*\}', content)
                if json_match:
                    result = json.loads(json_match.group())
                else:
                    result = json.loads(content)
                
                arcs = result.get("arcs", [])
                importer = BookImporter()
                importer.db.save_book_structure(book['id'], layer2_arcs=arcs, token_cost=1500)
                
                return build_nodes_from_arcs(book, arcs)
                
            except json.JSONDecodeError:
                return {"error": "解析AI返回的JSON失败", "raw_content": content}
    
    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")


def build_nodes_from_arcs(book, arcs):
    """根据弧结构构建思维导图节点"""
    nodes = []
    edges = []
    
    root_node = {
        "id": "root",
        "type": "chapter",
        "title": book['title'],
        "subtitle": f"{book.get('chapter_count', 0)}章 · {book.get('word_count', 0)}字",
        "description": book.get('genre', '未知题材'),
        "tags": ["root"]
    }
    nodes.append(root_node)
    
    for arc in arcs:
        arc_node = {
            "id": arc['id'],
            "type": "plot",
            "title": arc['title'],
            "subtitle": f"第{arc['start_chapter']}-{arc['end_chapter']}章",
            "description": arc.get('description', ''),
            "tags": [arc.get('type', 'arc')]
        }
        nodes.append(arc_node)
        edges.append({
            "source": "root",
            "target": arc['id'],
            "type": "hierarchy"
        })
        
        # 修复截断：显示全部关键事件（不再硬截断[:3]）
        for event in arc.get('key_events', [])[:6]:
            event_node = {
                "id": f"{arc['id']}_event_{event[:10]}",
                "type": "plot",
                "title": event,
                "subtitle": "关键事件",
                "description": event,  # 修复空描述：填入事件内容本身
                "tags": ["event", arc.get('type', 'arc')]
            }
            nodes.append(event_node)
            edges.append({
                "source": arc['id'],
                "target": f"{arc['id']}_event_{event[:10]}",
                "type": "hierarchy"
            })
    
    return {
        "layer": "deep",
        "nodes": nodes,
        "edges": edges,
        "arcs": arcs,
        "token_cost": 1500
    }


async def extract_layer3_detail(book, chapters, cached_structure, req):
    """第三层：中等Token，分析指定弧的详细内容"""
    if not req.arc_id:
        raise HTTPException(status_code=400, detail="请指定要分析的弧ID")
    
    arcs = cached_structure.get('layer2_arcs', []) if cached_structure else []
    arc = next((a for a in arcs if a['id'] == req.arc_id), None)
    
    if not arc:
        raise HTTPException(status_code=404, detail="弧不存在")
    
    arc_chapters = [ch for ch in chapters 
                    if ch['chapter_num'] >= arc['start_chapter'] 
                    and ch['chapter_num'] <= arc['end_chapter']]
    
    chapter_contents = ""
    for ch in arc_chapters[:5]:
        content = ch.get('content', '')[:300]
        chapter_contents += f"\n\n【第{ch['chapter_num']}章：{ch['title']}】\n{content}"
    
    system_prompt = """你是一个专业的小说结构分析师。请分析以下故事弧的章节内容，提取详细的大纲节点。

输出格式要求（JSON）：
{
  "arc_title": "弧标题",
  "characters": [
    {"name": "角色名", "description": "角色描述", "role": "主角/配角/反派"}
  ],
  "key_scenes": [
    {"title": "场景名", "description": "场景描述", "importance": "高/中/低"}
  ],
  "plot_points": [
    {"title": "剧情点", "description": "剧情描述", "type": "转折/伏笔/高潮"}
  ],
  "chapter_summaries": [
    {"chapter_num": 1, "title": "章节标题", "summary": "章节概要"}
  ]
}

输出纯JSON格式，不要markdown。"""

    user_prompt = f"""书籍：{book['title']}
故事弧：{arc['title']}（第{arc['start_chapter']}-{arc['end_chapter']}章）
弧描述：{arc.get('description', '')}

章节内容样本：
{chapter_contents}

请提取以上故事弧的详细大纲。"""

    if DEMO_MODE:
        detail = {
            "arc_title": arc['title'],
            "characters": [
                {"name": "主角", "description": "故事的核心人物", "role": "主角"},
                {"name": "关键配角", "description": "辅助主角推进剧情", "role": "配角"}
            ],
            "key_scenes": [
                {"title": "关键场景1", "description": "重要剧情发生地", "importance": "高"},
                {"title": "关键场景2", "description": "另一个重要场景", "importance": "中"}
            ],
            "plot_points": [
                {"title": "转折点", "description": "剧情发生重大转折", "type": "转折"},
                {"title": "高潮点", "description": "冲突达到顶峰", "type": "高潮"}
            ],
            "chapter_summaries": [
                {"chapter_num": ch['chapter_num'], "title": ch['title'], "summary": "章节概要"}
                for ch in arc_chapters[:5]
            ]
        }
        return build_detail_nodes(book, arc, detail)
    
    api_key = req.api_key or os.getenv("SILICONFLOW_API_KEY")
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    
    base_url = (req.base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or os.getenv("SILICONFLOW_MODEL") or DEFAULT_MODEL
    
    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            response = await client.post(
                f"{base_url}/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt}
                    ],
                    "temperature": 0.4,
                    "max_tokens": 3000,
                    "stream": False
                }
            )
            
            if response.status_code != 200:
                raise HTTPException(
                    status_code=response.status_code,
                    detail=f"模型 API 调用失败: {response.text}"
                )
            
            data = response.json()
            content = data["choices"][0]["message"]["content"]
            
            try:
                import re
                json_match = re.search(r'\{[\s\S]*\}', content)
                if json_match:
                    detail = json.loads(json_match.group())
                else:
                    detail = json.loads(content)
                
                importer = BookImporter()
                importer.db.increment_token_cost(book['id'], 2000)
                
                return build_detail_nodes(book, arc, detail)
                
            except json.JSONDecodeError:
                return {"error": "解析AI返回的JSON失败", "raw_content": content}
    
    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"请求模型 API 失败: {str(e)}")


def build_detail_nodes(book, arc, detail):
    """根据详细分析结果构建节点"""
    nodes = []
    edges = []
    
    root_node = {
        "id": "root",
        "type": "chapter",
        "title": book['title'],
        "subtitle": f"{book.get('chapter_count', 0)}章",
        "description": book.get('genre', '未知'),
        "tags": ["root"]
    }
    nodes.append(root_node)
    
    arc_node = {
        "id": arc['id'],
        "type": "plot",
        "title": arc['title'],
        "subtitle": f"第{arc['start_chapter']}-{arc['end_chapter']}章",
        "description": arc.get('description', ''),
        "tags": ["arc", "detail"]
    }
    nodes.append(arc_node)
    edges.append({"source": "root", "target": arc['id'], "type": "hierarchy"})
    
    char_group = {
        "id": "characters",
        "type": "plot",
        "title": "主要角色",
        "subtitle": f"{len(detail.get('characters', []))}位角色",
        "description": f"本章卷出现的{len(detail.get('characters', []))}位核心角色及其定位",
        "tags": ["group", "角色"]
    }
    nodes.append(char_group)
    edges.append({"source": arc['id'], "target": "characters", "type": "hierarchy"})
    
    for char in detail.get('characters', []):
        char_node = {
            "id": f"char_{char['name'][:8]}",
            "type": "character",
            "title": char['name'],
            "subtitle": char.get('role', '角色'),
            "description": char.get('description', ''),
            "tags": [char.get('role', '角色')]
        }
        nodes.append(char_node)
        edges.append({"source": "characters", "target": f"char_{char['name'][:8]}", "type": "hierarchy"})
    
    scene_group = {
        "id": "scenes",
        "type": "plot",
        "title": "关键场景",
        "subtitle": f"{len(detail.get('key_scenes', []))}个场景",
        "description": f"本章卷的{len(detail.get('key_scenes', []))}个关键场景及重要性",
        "tags": ["group", "场景"]
    }
    nodes.append(scene_group)
    edges.append({"source": arc['id'], "target": "scenes", "type": "hierarchy"})
    
    for scene in detail.get('key_scenes', []):
        scene_node = {
            "id": f"scene_{scene['title'][:8]}",
            "type": "scene",
            "title": scene['title'],
            "subtitle": scene.get('importance', '中'),
            "description": scene.get('description', ''),
            "tags": [scene.get('importance', '中')]
        }
        nodes.append(scene_node)
        edges.append({"source": "scenes", "target": f"scene_{scene['title'][:8]}", "type": "hierarchy"})
    
    plot_group = {
        "id": "plot_points",
        "type": "plot",
        "title": "剧情节点",
        "subtitle": f"{len(detail.get('plot_points', []))}个节点",
        "description": f"本章卷的{len(detail.get('plot_points', []))}个核心剧情转折",
        "tags": ["group", "剧情"]
    }
    nodes.append(plot_group)
    edges.append({"source": arc['id'], "target": "plot_points", "type": "hierarchy"})
    
    for plot in detail.get('plot_points', []):
        plot_node = {
            "id": f"plot_{plot['title'][:8]}",
            "type": "plot",
            "title": plot['title'],
            "subtitle": plot.get('type', '剧情'),
            "description": plot.get('description', ''),
            "tags": [plot.get('type', '剧情')]
        }
        nodes.append(plot_node)
        edges.append({"source": "plot_points", "target": f"plot_{plot['title'][:8]}", "type": "hierarchy"})
    
    return {
        "layer": "detail",
        "nodes": nodes,
        "edges": edges,
        "token_cost": 2000
    }


@app.post("/api/canvas/generate-from-structure")
async def generate_canvas_from_structure(req: dict):
    """根据结构数据生成画布节点和边"""
    try:
        nodes = req.get("nodes", [])
        edges = req.get("edges", [])
        
        layouted = get_layouted_elements(nodes, edges, 'LR')
        return {"nodes": layouted["nodes"], "edges": layouted["edges"]}
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"生成画布失败: {str(e)}")


def get_layouted_elements(nodes, edges, direction='LR'):
    """使用dagre布局算法计算节点位置"""
    try:
        import dagre
        dagre_graph = dagre.graphlib.Graph()
        dagre_graph.setDefaultEdgeLabel(lambda: {})
        dagre_graph.setGraph({'rankdir': direction})

        for node in nodes:
            node_id = node.get('id', node.get('nodeId', str(id(node))))
            dagre_graph.setNode(node_id, {
                'width': node.get('width', 200),
                'height': node.get('height', 60)
            })

        for edge in edges:
            dagre_graph.setEdge(edge.get('source'), edge.get('target'))

        dagre.layout(dagre_graph)

        layouted_nodes = []
        for node in nodes:
            node_id = node.get('id', node.get('nodeId', str(id(node))))
            node_with_position = dagre_graph.node(node_id)
            layouted_node = node.copy()
            layouted_node['position'] = {
                'x': node_with_position['x'] - (node.get('width', 200) / 2),
                'y': node_with_position['y'] - (node.get('height', 60) / 2),
            }
            layouted_nodes.append(layouted_node)

        return {'nodes': layouted_nodes, 'edges': edges}
    except ImportError:
        return {'nodes': nodes, 'edges': edges}
    except Exception as e:
        print(f"布局计算失败: {e}")
        return {'nodes': nodes, 'edges': edges}


# ============================================================================
# World Codex API
# ============================================================================

class CharacterRequest(BaseModel):
    book_id: int
    name: str
    role: Optional[str] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None
    backstory: Optional[str] = None
    motivation: Optional[str] = None
    character_arc: Optional[str] = None
    tags: Optional[List[str]] = None


class LocationRequest(BaseModel):
    book_id: int
    name: str
    type: Optional[str] = None
    climate: Optional[str] = None
    culture: Optional[str] = None
    history: Optional[str] = None
    population: Optional[str] = None
    description: Optional[str] = None
    tags: Optional[List[str]] = None


class RelationshipRequest(BaseModel):
    book_id: int
    character_a_id: int
    character_b_id: int
    relationship_type: str
    strength: Optional[str] = None
    description: Optional[str] = None


class StoryEventRequest(BaseModel):
    book_id: int
    title: str
    description: Optional[str] = None
    event_date: Optional[str] = None
    chapter_reference: Optional[int] = None
    event_type: Optional[str] = None
    importance: Optional[str] = None


@app.get("/api/world-codex/{book_id}/characters")
def get_characters(book_id: int):
    """获取书籍的角色列表"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM characters WHERE book_id = ? ORDER BY id', (book_id,))
        rows = cursor.fetchall()
        conn.close()
        characters = []
        for row in rows:
            char = dict(row)
            if char['tags']:
                char['tags'] = json.loads(char['tags'])
            characters.append(char)
        return {"characters": characters}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取角色列表失败: {str(e)}")


@app.get("/api/world-codex/{book_id}/characters/{char_id}")
def get_character(book_id: int, char_id: int):
    """获取单个角色详情"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM characters WHERE id = ? AND book_id = ?', (char_id, book_id))
        row = cursor.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="角色不存在")
        char = dict(row)
        if char['tags']:
            char['tags'] = json.loads(char['tags'])
        return char
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取角色失败: {str(e)}")


@app.post("/api/world-codex/{book_id}/characters")
def create_character(book_id: int, req: CharacterRequest):
    """创建角色"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        tags_json = json.dumps(req.tags) if req.tags else None
        cursor.execute('''
            INSERT INTO characters (book_id, name, role, appearance, personality, backstory, motivation, character_arc, tags)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (book_id, req.name, req.role, req.appearance, req.personality, 
              req.backstory, req.motivation, req.character_arc, tags_json))
        conn.commit()
        char_id = cursor.lastrowid
        conn.close()
        return {"id": char_id, "message": "角色创建成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建角色失败: {str(e)}")


@app.put("/api/world-codex/{book_id}/characters/{char_id}")
def update_character(book_id: int, char_id: int, req: CharacterRequest):
    """更新角色"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        tags_json = json.dumps(req.tags) if req.tags else None
        cursor.execute('''
            UPDATE characters SET name=?, role=?, appearance=?, personality=?, backstory=?, 
                   motivation=?, character_arc=?, tags=?, updated_at=CURRENT_TIMESTAMP
            WHERE id=? AND book_id=?
        ''', (req.name, req.role, req.appearance, req.personality, req.backstory, 
              req.motivation, req.character_arc, tags_json, char_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "角色更新成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"更新角色失败: {str(e)}")


@app.delete("/api/world-codex/{book_id}/characters/{char_id}")
def delete_character(book_id: int, char_id: int):
    """删除角色"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM characters WHERE id=? AND book_id=?', (char_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "角色删除成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除角色失败: {str(e)}")


@app.get("/api/world-codex/{book_id}/locations")
def get_locations(book_id: int):
    """获取书籍的地点列表"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM locations WHERE book_id = ? ORDER BY id', (book_id,))
        rows = cursor.fetchall()
        conn.close()
        locations = []
        for row in rows:
            loc = dict(row)
            if loc['tags']:
                loc['tags'] = json.loads(loc['tags'])
            locations.append(loc)
        return {"locations": locations}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取地点列表失败: {str(e)}")


@app.post("/api/world-codex/{book_id}/locations")
def create_location(book_id: int, req: LocationRequest):
    """创建地点"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        tags_json = json.dumps(req.tags) if req.tags else None
        cursor.execute('''
            INSERT INTO locations (book_id, name, type, climate, culture, history, population, description, tags)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (book_id, req.name, req.type, req.climate, req.culture, 
              req.history, req.population, req.description, tags_json))
        conn.commit()
        loc_id = cursor.lastrowid
        conn.close()
        return {"id": loc_id, "message": "地点创建成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建地点失败: {str(e)}")


@app.put("/api/world-codex/{book_id}/locations/{loc_id}")
def update_location(book_id: int, loc_id: int, req: LocationRequest):
    """更新地点"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        tags_json = json.dumps(req.tags) if req.tags else None
        cursor.execute('''
            UPDATE locations SET name=?, type=?, climate=?, culture=?, history=?, 
                   population=?, description=?, tags=?, updated_at=CURRENT_TIMESTAMP
            WHERE id=? AND book_id=?
        ''', (req.name, req.type, req.climate, req.culture, req.history, 
              req.population, req.description, tags_json, loc_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "地点更新成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"更新地点失败: {str(e)}")


@app.delete("/api/world-codex/{book_id}/locations/{loc_id}")
def delete_location(book_id: int, loc_id: int):
    """删除地点"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM locations WHERE id=? AND book_id=?', (loc_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "地点删除成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除地点失败: {str(e)}")


@app.get("/api/world-codex/{book_id}/relationships")
def get_relationships(book_id: int):
    """获取角色关系列表"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT r.*, ca.name as char_a_name, cb.name as char_b_name
            FROM character_relationships r
            JOIN characters ca ON r.character_a_id = ca.id
            JOIN characters cb ON r.character_b_id = cb.id
            WHERE r.book_id = ? ORDER BY r.id
        ''', (book_id,))
        rows = cursor.fetchall()
        conn.close()
        relationships = [dict(row) for row in rows]
        return {"relationships": relationships}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取关系列表失败: {str(e)}")


@app.post("/api/world-codex/{book_id}/relationships")
def create_relationship(book_id: int, req: RelationshipRequest):
    """创建角色关系"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO character_relationships (book_id, character_a_id, character_b_id, relationship_type, strength, description)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (book_id, req.character_a_id, req.character_b_id, 
              req.relationship_type, req.strength, req.description))
        conn.commit()
        rel_id = cursor.lastrowid
        conn.close()
        return {"id": rel_id, "message": "关系创建成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建关系失败: {str(e)}")


@app.delete("/api/world-codex/{book_id}/relationships/{rel_id}")
def delete_relationship(book_id: int, rel_id: int):
    """删除角色关系"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM character_relationships WHERE id=? AND book_id=?', (rel_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "关系删除成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除关系失败: {str(e)}")


@app.get("/api/world-codex/{book_id}/events")
def get_story_events(book_id: int):
    """获取事件时间线"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM story_events WHERE book_id = ? ORDER BY event_date, id', (book_id,))
        rows = cursor.fetchall()
        conn.close()
        events = [dict(row) for row in rows]
        return {"events": events}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取事件列表失败: {str(e)}")


@app.post("/api/world-codex/{book_id}/events")
def create_story_event(book_id: int, req: StoryEventRequest):
    """创建故事事件"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO story_events (book_id, title, description, event_date, chapter_reference, event_type, importance)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (book_id, req.title, req.description, req.event_date, 
              req.chapter_reference, req.event_type, req.importance))
        conn.commit()
        event_id = cursor.lastrowid
        conn.close()
        return {"id": event_id, "message": "事件创建成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建事件失败: {str(e)}")


@app.put("/api/world-codex/{book_id}/events/{event_id}")
def update_story_event(book_id: int, event_id: int, req: StoryEventRequest):
    """更新故事事件"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE story_events SET title=?, description=?, event_date=?, chapter_reference=?, 
                   event_type=?, importance=?
            WHERE id=? AND book_id=?
        ''', (req.title, req.description, req.event_date, req.chapter_reference, 
              req.event_type, req.importance, event_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "事件更新成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"更新事件失败: {str(e)}")


@app.delete("/api/world-codex/{book_id}/events/{event_id}")
def delete_story_event(book_id: int, event_id: int):
    """删除故事事件"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM story_events WHERE id=? AND book_id=?', (event_id, book_id))
        conn.commit()
        conn.close()
        return {"message": "事件删除成功"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除事件失败: {str(e)}")

# ===================== 深度书籍分析 API =====================

ANALYSIS_MODELS = {
    "structure": "deepseek-ai/DeepSeek-V4-Flash",
    "character": "Qwen/Qwen3.6-35B",
    "style": "deepseek-ai/DeepSeek-V3.2",
    "theme": "deepseek-ai/DeepSeek-V4-Flash",
}


def init_book_analyses_table():
    """初始化书籍分析表"""
    importer = BookImporter()
    conn = importer.db._get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS book_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL UNIQUE,
            structure_analysis TEXT,
            character_analysis TEXT,
            style_analysis TEXT,
            theme_analysis TEXT,
            status TEXT DEFAULT 'pending',
            progress REAL DEFAULT 0,
            token_cost INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    conn.close()


init_book_analyses_table()


@app.get("/api/style-reference/{book_id}/analysis")
def get_book_analysis(book_id: int):
    """获取书籍分析结果"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM book_analyses WHERE book_id = ?', (book_id,))
        row = cursor.fetchone()
        conn.close()

        if not row:
            return {"status": "not_started", "progress": 0}

        analysis = dict(row)
        for key in ['structure_analysis', 'character_analysis', 'style_analysis', 'theme_analysis']:
            if analysis.get(key):
                analysis[key] = json.loads(analysis[key])

        return analysis
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取分析结果失败: {str(e)}")


@app.post("/api/style-reference/{book_id}/deep-analysis")
async def deep_analyze_book(book_id: int):
    """深度分析书籍：结构+人物+文风+主题 四个维度"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()

        cursor.execute('SELECT * FROM books WHERE id = ?', (book_id,))
        book_row = cursor.fetchone()
        if not book_row:
            raise HTTPException(status_code=404, detail="书籍不存在")
        book = dict(book_row)

        cursor.execute('SELECT * FROM chapters WHERE book_id = ? ORDER BY chapter_num', (book_id,))
        chapter_rows = cursor.fetchall()
        conn.close()

        if not chapter_rows:
            raise HTTPException(status_code=404, detail="未找到章节")

        chapters = [dict(ch) for ch in chapter_rows]

        update_analysis_status(book_id, "analyzing", 0, 0)

        results = {}
        total_tokens = 0

        # 1. 结构分析
        print("开始结构分析...")
        structure = await analyze_structure(book, chapters)
        results["structure"] = structure
        total_tokens += structure.get("token_cost", 0)
        update_analysis_status(book_id, "analyzing", 25, total_tokens)

        # 2. 人物分析
        print("开始人物分析...")
        characters = await analyze_characters(book, chapters)
        results["characters"] = characters
        total_tokens += characters.get("token_cost", 0)
        update_analysis_status(book_id, "analyzing", 50, total_tokens)

        # 3. 文风分析
        print("开始文风分析...")
        style = await analyze_style_deep(book, chapters)
        results["style"] = style
        total_tokens += style.get("token_cost", 0)
        update_analysis_status(book_id, "analyzing", 75, total_tokens)

        # 4. 主题分析
        print("开始主题分析...")
        theme = await analyze_theme(book, chapters)
        results["theme"] = theme
        total_tokens += theme.get("token_cost", 0)
        update_analysis_status(book_id, "completed", 100, total_tokens)

        importer2 = BookImporter()
        conn2 = importer2.db._get_connection()
        cursor2 = conn2.cursor()
        cursor2.execute('''
            UPDATE book_analyses SET
                structure_analysis = ?,
                character_analysis = ?,
                style_analysis = ?,
                theme_analysis = ?,
                status = 'completed',
                progress = 100,
                token_cost = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE book_id = ?
        ''', (
            json.dumps(results["structure"], ensure_ascii=False),
            json.dumps(results["characters"], ensure_ascii=False),
            json.dumps(results["style"], ensure_ascii=False),
            json.dumps(results["theme"], ensure_ascii=False),
            total_tokens,
            book_id
        ))
        conn2.commit()
        conn2.close()

        return {
            "status": "completed",
            "progress": 100,
            "token_cost": total_tokens,
            "analysis": results
        }

    except Exception as e:
        update_analysis_status(book_id, "failed", 0, 0, error=str(e))
        raise HTTPException(status_code=500, detail=f"深度分析失败: {str(e)}")


def update_analysis_status(book_id, status, progress, token_cost, error=None):
    """更新分析状态"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT id FROM book_analyses WHERE book_id = ?', (book_id,))
        exists = cursor.fetchone()

        if exists:
            cursor.execute('''
                UPDATE book_analyses SET status = ?, progress = ?, token_cost = ?, updated_at = CURRENT_TIMESTAMP
                WHERE book_id = ?
            ''', (status, progress, token_cost, book_id))
        else:
            cursor.execute('''
                INSERT INTO book_analyses (book_id, status, progress, token_cost)
                VALUES (?, ?, ?, ?)
            ''', (book_id, status, progress, token_cost))

        conn.commit()
        conn.close()
    except Exception as e:
        print(f"更新分析状态失败: {e}")


async def analyze_structure(book, chapters):
    """分析书籍结构"""
    if DEMO_MODE:
        return {
            "total_chapters": len(chapters),
            "structure_type": "三幕结构",
            "volumes": [
                {"name": "第一卷：开篇", "chapters": f"第1-{len(chapters)//4}章", "summary": "主角登场，世界观展开，核心冲突初现"},
                {"name": "第二卷：发展", "chapters": f"第{len(chapters)//4+1}-{len(chapters)//2}章", "summary": "主角成长，冲突升级，重要配角登场"},
                {"name": "第三卷：高潮", "chapters": f"第{len(chapters)//2+1}-{len(chapters)*3//4}章", "summary": "冲突激化，主角遭遇重大挫折"},
                {"name": "第四卷：结局", "chapters": f"第{len(chapters)*3//4+1}-{len(chapters)}章", "summary": "最终决战，主角蜕变，故事落幕"}
            ],
            "key_plot_points": ["开篇伏笔", "第一次转折", "中期危机", "高潮决战", "结局收束"],
            "narrative_pace": "中快节奏",
            "token_cost": 0
        }

    chapter_titles = "\n".join([f"第{ch['chapter_num']}章: {ch['title']}" for ch in chapters[:100]])
    prompt = f"""请分析这本小说的结构：
书名：《{book['title']}》
总章节数：{len(chapters)}
前100章标题：
{chapter_titles}

请以JSON格式输出：
{{
  "structure_type": "结构类型（如三幕结构、起承转合、多卷式等）",
  "volumes": [{{"name": "卷名", "chapters": "章节范围", "summary": "此卷内容概要"}}],
  "key_plot_points": ["关键转折点1", "关键转折点2", ...],
  "narrative_pace": "叙事节奏描述",
  "pacing_analysis": "节奏分析"
}}"""

    content, tokens = await call_siliconflow(prompt, ANALYSIS_MODELS["structure"], max_tokens=2000)
    try:
        result = json.loads(content)
    except:
        result = {"raw": content}
    result["total_chapters"] = len(chapters)
    result["token_cost"] = tokens
    return result


async def analyze_characters(book, chapters):
    """分析人物"""
    if DEMO_MODE:
        return {
            "main_characters": [
                {"name": "主角", "role": "主角", "personality": "坚韧不拔，冷静睿智", "background": "身世神秘，身负重任", "growth_arc": "从弱到强，心性成长"},
                {"name": "女主角", "role": "女主角", "personality": "聪慧善良，外柔内刚", "background": "名门之后", "growth_arc": "陪伴主角成长"},
                {"name": "反派", "role": "反派", "personality": "野心勃勃，冷酷无情", "background": "昔日好友黑化", "growth_arc": "从正入邪"}
            ],
            "supporting_characters": ["重要配角A", "重要配角B", "导师型角色", "对手型角色"],
            "relationship_web": "主角与女主角：恋人关系；主角与反派：对立关系；主角与导师：师徒关系",
            "character_diversity": "角色类型丰富，覆盖正邪两面",
            "token_cost": 0
        }

    sample_content = "\n\n".join([ch.get('content', '')[:500] for ch in chapters[:20] if ch.get('content')])
    prompt = f"""请分析这本小说的人物：
书名：《{book['title']}》
前20章内容片段：
{sample_content[:8000]}

请以JSON格式输出：
{{
  "main_characters": [
    {{"name": "姓名", "role": "角色定位", "personality": "性格特点", "background": "背景故事", "growth_arc": "成长弧线"}}
  ],
  "supporting_characters": ["配角1", "配角2", ...],
  "relationship_web": "人物关系简要描述",
  "character_diversity": "角色多样性分析",
  "writing_technique": "人物塑造手法分析"
}}"""

    content, tokens = await call_siliconflow(prompt, ANALYSIS_MODELS["character"], max_tokens=3000)
    try:
        result = json.loads(content)
    except:
        result = {"raw": content}
    result["total_chapters_analyzed"] = min(20, len(chapters))
    result["token_cost"] = tokens
    return result


async def analyze_style_deep(book, chapters):
    """深度文风分析"""
    if DEMO_MODE:
        return {
            "sentence_style": {
                "avg_length": 25,
                "style": "长短句结合，节奏明快"
            },
            "vocabulary": {
                "level": "中等偏上",
                "features": "用词精准，描写细腻"
            },
            "narrative_style": "第三人称全知视角",
            "dialogue_ratio": 0.35,
            "description_ratio": 0.45,
            "inner_thought_ratio": 0.2,
            "overall_style": "写实风格，注重细节描写，人物对话生动",
            "signature_phrases": ["常见口头禅", "标志性表达方式"],
            "token_cost": 0
        }

    sample_text = "\n\n".join([ch.get('content', '') for ch in chapters[:10] if ch.get('content')])[:12000]
    prompt = f"""请深度分析这本小说的文风：
书名：《{book['title']}》
前10章内容样本：
{sample_text}

请以JSON格式输出：
{{
  "sentence_style": {{"avg_length": 25, "style": "句式风格描述"}},
  "vocabulary": {{"level": "词汇水平", "features": "用词特点"}},
  "narrative_style": "叙事视角和风格",
  "dialogue_ratio": 0.35,
  "description_ratio": 0.45,
  "inner_thought_ratio": 0.2,
  "overall_style": "整体文风概括",
  "signature_phrases": ["标志性表达1", "标志性表达2"],
  "rhythm_analysis": "节奏分析"
}}"""

    content, tokens = await call_siliconflow(prompt, ANALYSIS_MODELS["style"], max_tokens=2000)
    try:
        result = json.loads(content)
    except:
        result = {"raw": content}
    result["sample_size"] = f"前{min(10, len(chapters))}章"
    result["token_cost"] = tokens
    return result


async def analyze_theme(book, chapters):
    """分析主题"""
    if DEMO_MODE:
        return {
            "main_theme": "成长与蜕变",
            "sub_themes": ["友情", "爱情", "正义与邪恶", "自我救赎"],
            "conflict_type": "正邪对立 + 内心挣扎",
            "emotional_tone": "热血激昂，略带悲情",
            "common_tropes": ["升级流", "逆袭", "师徒传承", "身世之谜"],
            "core_message": "通过不懈努力和坚定信念，最终实现自我价值",
            "target_audience": "青少年至青年读者",
            "token_cost": 0
        }

    chapter_summaries = "\n".join([f"第{ch['chapter_num']}章: {ch['title']}" for ch in chapters[:50]])
    sample_content = "\n\n".join([ch.get('content', '')[:300] for ch in chapters[:10] if ch.get('content')])[:5000]
    prompt = f"""请分析这本小说的主题：
书名：《{book['title']}》
前50章标题：
{chapter_summaries}

前10章内容样本：
{sample_content}

请以JSON格式输出：
{{
  "main_theme": "核心主题",
  "sub_themes": ["副主题1", "副主题2", ...],
  "conflict_type": "冲突类型",
  "emotional_tone": "情感基调",
  "common_tropes": ["常见桥段1", "常见桥段2", ...],
  "core_message": "核心思想",
  "target_audience": "目标读者群",
  "genre_elements": "题材元素分析"
}}"""

    content, tokens = await call_siliconflow(prompt, ANALYSIS_MODELS["theme"], max_tokens=2000)
    try:
        result = json.loads(content)
    except:
        result = {"raw": content}
    result["token_cost"] = tokens
    return result


async def call_siliconflow(prompt, model=None, max_tokens=1000, temperature=0.7):
    """调用硅基流动 API，返回 (内容, token数)"""
    api_key = os.getenv("SILICONFLOW_API_KEY")
    base_url = os.getenv("SILICONFLOW_BASE_URL", DEFAULT_BASE_URL)
    if model is None:
        model = os.getenv("SILICONFLOW_MODEL", DEFAULT_MODEL)

    if not api_key:
        raise HTTPException(status_code=400, detail="未配置 SILICONFLOW_API_KEY")

    url = f"{base_url}/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "你是专业的文学分析师，擅长分析小说的结构、人物、文风和主题。请严格按照JSON格式输出分析结果。"},
            {"role": "user", "content": prompt}
        ],
        "max_tokens": max_tokens,
        "temperature": temperature,
        "stream": False
    }

    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(url, headers=headers, json=payload)
        if resp.status_code != 200:
            raise HTTPException(status_code=500, detail=f"AI调用失败: {resp.status_code} {resp.text}")
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        usage = data.get("usage", {})
        total_tokens = usage.get("total_tokens", 0)
        return content, total_tokens


# ===================== 项目管理 API =====================

def init_projects_db():
    """初始化项目数据库表"""
    importer = BookImporter()
    conn = importer.db._get_connection()
    cursor = conn.cursor()
    
    # 项目表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            genre TEXT,
            mode TEXT,
            status TEXT DEFAULT 'draft',
            description TEXT,
            cover_image TEXT,
            world_setting TEXT,
            style_profile TEXT,
            reference_book_id INTEGER,
            total_words INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 章节表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS project_chapters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            chapter_num INTEGER NOT NULL,
            title TEXT,
            summary TEXT,
            content TEXT,
            beat_sheet TEXT,
            status TEXT DEFAULT 'outline',
            word_count INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 角色表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS project_characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            role_type TEXT,
            appearance TEXT,
            personality TEXT,
            background TEXT,
            motivation TEXT,
            growth_arc TEXT,
            properties TEXT,
            avatar TEXT,
            status TEXT DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 地点表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS project_locations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            location_type TEXT,
            description TEXT,
            climate TEXT,
            culture TEXT,
            history TEXT,
            population TEXT,
            properties TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 关系表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS project_relations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            source_name TEXT NOT NULL,
            target_name TEXT NOT NULL,
            relation_type TEXT,
            description TEXT,
            strength REAL DEFAULT 1.0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 伏笔表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS project_foreshadows (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            description TEXT,
            planted_chapter INTEGER,
            revealed_chapter INTEGER,
            status TEXT DEFAULT 'planted',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    conn.commit()
    conn.close()


init_projects_db()


class ProjectCreateRequest(BaseModel):
    # 前端可能发送 `name` 字段，后端历史字段为 `title`，两者兼容处理
    title: Optional[str] = None
    name: Optional[str] = None
    genre: Optional[str] = None
    mode: Optional[str] = "general"
    description: Optional[str] = None
    reference_book_id: Optional[int] = None


@app.get("/api/projects")
def list_projects():
    """获取项目列表"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM projects ORDER BY updated_at DESC')
        rows = cursor.fetchall()
        conn.close()
        return {"projects": [dict(row) for row in rows]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/projects/{project_id}")
def get_project(project_id: int):
    """获取项目详情"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM projects WHERE id = ?', (project_id,))
        row = cursor.fetchone()
        conn.close()
        if not row:
            raise HTTPException(status_code=404, detail="项目不存在")
        return dict(row)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/projects")
def create_project(req: ProjectCreateRequest):
    """创建新项目"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        # 兼容前端传入的 `name` 字段
        title_val = req.title or req.name or "Untitled"
        cursor.execute('''
            INSERT INTO projects (title, genre, mode, description, reference_book_id)
            VALUES (?, ?, ?, ?, ?)
        ''', (title_val, req.genre, req.mode, req.description, req.reference_book_id))
        project_id = cursor.lastrowid
        conn.commit()
        conn.close()
        # 返回兼容前端的字段 `name`，同时保留 `title` 以兼容其他调用者
        return {"id": project_id, "name": title_val, "title": title_val}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== Pipeline API（五车间流水线） =====================

try:
    from pangu_core.prompt_builder import PromptBuilder
    from pangu_core.pipeline import PipelineConfig, PipelineContext, WritingPipeline
    from pangu_core.config import BASE_DIR, PROJECTS_DIR
    HAS_PANGU_PIPELINE = True
except ImportError as e:
    HAS_PANGU_PIPELINE = False
    print(f"[WARN] pangu_core pipeline 加载失败: {e}")


class PipelineGenerateRequest(BaseModel):
    title: str = "新小说"
    genre: str = "玄幻"
    mode: str = "general"
    platform: str = "qimao"
    chapter_num: int = 1
    chapter_task: str = ""
    stage: str = "W2"
    quick_mode: bool = False        # 快捷模式标记（前端快捷写作传True）
    characters: list = []
    locations: list = []
    previous_chapters: list = []
    reference_book_id: Optional[int] = None
    canvas_nodes: Optional[dict] = None  # 画布上下文（大纲/角色/场景/Codex）
    continuity_context: Optional[dict] = None  # Continuity Engine：前章衔接 + 活跃角色追踪
    enable_rag: bool = False        # Phase 2预留：是否自动RAG检索
    run_full_pipeline: bool = False  # Phase 2预留：是否执行完整流水线


@app.post("/api/pipeline/generate")
def pipeline_generate(req: PipelineGenerateRequest):
    """使用五车间Pipeline生成章节内容

    Args:
        req: 生成请求参数
    Returns:
        生成结果，包含prompt和生成的内容
    """
    if not HAS_PANGU_PIPELINE:
        raise HTTPException(status_code=500, detail="pangu_core pipeline 未加载")

    try:
        # 构建上下文
        context_content = ""
        if req.previous_chapters:
            context_content = "## 前面的章节（上下文参考）\n\n"
            for ch in req.previous_chapters[-2:]:
                context_content += f"### 第{ch.get('num', 0)}章\n\n"
                content = ch.get('content', '')[:1500]
                context_content += content
                if len(ch.get('content', '')) > 1500:
                    context_content += "\n...（本章内容较长，只显示前1500字）"
                context_content += "\n\n"

        # 注入画布上下文（大纲→成文打通）
        canvas_context = ""
        if req.canvas_nodes:
            cn = req.canvas_nodes
            # 章节大纲信息
            chapter_info = cn.get('chapter', {})
            if chapter_info:
                canvas_context += "## 参考大纲\n\n"
                if isinstance(chapter_info, dict):
                    canvas_context += f"- 章节标题：{chapter_info.get('title', '')}\n"
                    canvas_context += f"- 章节描述：{chapter_info.get('description', '')}\n"
                    canvas_context += f"- 章节标签：{'、'.join(chapter_info.get('tags', []))}\n\n"
                elif isinstance(chapter_info, list):
                    for ch_node in chapter_info:
                        canvas_context += f"- {ch_node.get('subtitle', '')} {ch_node.get('title', '')}：{ch_node.get('description', '')}\n"
                    canvas_context += "\n"
            # 角色信息
            characters_info = cn.get('characters', [])
            if characters_info:
                canvas_context += "## 参考角色\n\n"
                for char in characters_info:
                    if isinstance(char, dict):
                        canvas_context += f"- {char.get('title', char.get('name', ''))}（{char.get('subtitle', char.get('role', ''))}）：{char.get('description', '')}\n"
                canvas_context += "\n"
            # 场景信息
            scenes_info = cn.get('scenes', [])
            if scenes_info:
                canvas_context += "## 参考场景\n\n"
                for scene in scenes_info:
                    if isinstance(scene, dict):
                        canvas_context += f"- {scene.get('title', '')}（{scene.get('subtitle', '')}）：{scene.get('description', '')}\n"
                canvas_context += "\n"
            # World Codex数据
            world_codex = cn.get('world_codex', {})
            if world_codex:
                wc_chars = world_codex.get('characters', [])
                wc_locs = world_codex.get('locations', [])
                if wc_chars:
                    canvas_context += "## 参考书角色原型\n\n"
                    for wc in wc_chars[:5]:
                        if isinstance(wc, dict):
                            canvas_context += f"- {wc.get('name', '')}（{wc.get('role', '')}）：{wc.get('personality', wc.get('backstory', ''))}\n"
                    canvas_context += "\n"
                if wc_locs:
                    canvas_context += "## 参考书场景原型\n\n"
                    for wl in wc_locs[:5]:
                        if isinstance(wl, dict):
                            canvas_context += f"- {wl.get('name', '')}（{wl.get('type', '')}）：{wl.get('description', '')}\n"
                    canvas_context += "\n"

        # 合并上下文
        if canvas_context:
            context_content = canvas_context + context_content

        # Continuity Engine: 前章衔接 + 活跃角色追踪
        continuity_block = ""
        cc = req.continuity_context or {}
        if cc:
            prev_summary = cc.get('previous_chapter_summary', '')
            next_preview = cc.get('next_chapter_preview', '')
            active_characters = cc.get('active_characters', [])

            if prev_summary:
                continuity_block += "## 前章衔接提示\n\n"
                continuity_block += f"{prev_summary}\n\n"
                continuity_block += "⚠️ 写作要求：本章开头需承接前章结尾，保持情节连贯、角色状态一致。\n\n"

            if next_preview:
                continuity_block += "## 下章预告\n\n"
                continuity_block += f"{next_preview}\n\n"
                continuity_block += "⚠️ 写作要求：本章结尾需为下章铺垫悬念或钩子。\n\n"

            if active_characters:
                continuity_block += "## 活跃角色追踪\n\n"
                continuity_block += "以下是本章应出场或需保持状态一致的角色：\n\n"
                for ac in active_characters:
                    name = ac.get('name', ac.get('title', ''))
                    role = ac.get('role', ac.get('subtitle', ''))
                    state = ac.get('current_state', ac.get('description', ''))
                    continuity_block += f"- **{name}**（{role}）：{state}\n"
                continuity_block += "\n⚠️ 写作要求：确保这些角色的性格、动机、位置与前章保持一致，避免设定漂移。\n\n"

        if continuity_block:
            context_content = continuity_block + context_content

        # 使用PipelineConfig工厂方法加载真实mode_rule和platform_rule
        project_dir = str(PROJECTS_DIR / "default")  # 快捷模式使用默认项目目录
        if req.quick_mode:
            config = PipelineConfig.from_quick_mode(
                project_dir=project_dir,
                chapter=req.chapter_num,
                task=req.chapter_task,
                mode=req.mode,
                platform=req.platform,
            )
        else:
            config = PipelineConfig.from_workshop_mode(
                project_dir=project_dir,
                chapter=req.chapter_num,
                task=req.chapter_task,
                mode=req.mode,
                platform=req.platform,
            )
        # ========== 实例化 WritingPipeline ==========
        # WritingPipeline.__init__() 会注册所有 Stage 并调用 _init_context() 从 state.json
        # 加载基础上下文。随后我们用 web 请求构建的更丰富上下文覆盖默认值。
        pipeline = WritingPipeline(config)

        # ========== 注入 web 请求的额外上下文 ==========
        # _init_context() 只从 state.json 加载基础版本，web 请求的数据更丰富，需覆盖注入。
        pipeline.context.set("context_content", context_content)
        pipeline.context.set("title", req.title)
        pipeline.context.set("mode_name", req.mode)
        pipeline.context.set("platform_name", req.platform)
        pipeline.context.set("quick_mode", req.quick_mode)
        pipeline.context.set("mode_rule", config.mode_rule)
        pipeline.context.set("platform_rule", config.platform_rule)

        # 注入 state 中的项目信息、角色和地点（覆盖 _init_context 的默认值）
        state = pipeline.context.get("state", {})
        if not isinstance(state, dict):
            state = {}
        project_info = state.get("project_info", {})
        if not isinstance(project_info, dict):
            project_info = {}
        project_info["title"] = req.title
        project_info["genre"] = req.genre
        project_info["platform"] = req.platform
        state["project_info"] = project_info
        if req.characters:
            state["characters"] = req.characters
        if req.locations:
            state["locations"] = req.locations
        # 确保 progress 字段存在（W5 _update_state 会写入）
        if "progress" not in state:
            state["progress"] = {"total_words": 0, "current_chapter": req.chapter_num}
        pipeline.context.set("state", state)

        # ========== DEMO_MODE 处理 ==========
        # DEMO 模式下不调用真实 AI，但仍构建 W2 prompt 供前端调试展示。
        if DEMO_MODE:
            try:
                pb = PromptBuilder()
                system_msg, user_msg = pb.build_system_and_user(pipeline.context, stage_id="W2")
            except Exception:
                system_msg, user_msg = "", ""

            demo_text = f"""
（DEMO模式）第{req.chapter_num}章 示例内容

这是五车间流水线生成的示例内容。
当前阶段：{req.stage}
题材：{req.genre}
模式：{req.mode}
平台：{req.platform}

【任务：{req.chapter_task}

（实际使用时请配置真实API密钥以获取真实生成内容。）
""".strip()
            return {
                "success": True,
                "stage": req.stage,
                "system_prompt": system_msg,
                "user_prompt": user_msg,
                "content": demo_text,
                "word_count": len(demo_text),
                "demo_mode": True,
                "pipeline_mode": False,
            }

        # ========== 运行 Pipeline ==========
        # pipeline.run() 按 active_stages 顺序执行：
        #   快速模式(quick_mode=True):  W0 → W2 → W4（W4后自动触发投影+DB写入）
        #   工坊模式(quick_mode=False): W0 → W1 → W2 → W3 → W4 → W5
        # W0 锚定数据(anchor_data) → W2 初稿(draft) → W4 润色(final) 自动通过
        # PipelineContext.stage_outputs 传递，无需手动干预。
        result = pipeline.run()

        # ========== 从 PipelineResult 映射到 API 响应 ==========
        chapter_content = result.chapter_content or ""

        # 降级处理：pipeline 未产出内容时返回错误
        if not chapter_content:
            error_detail = "; ".join(result.errors) if result.errors else "Pipeline未生成内容"
            raise HTTPException(
                status_code=500,
                detail=f"Pipeline执行失败: {error_detail}",
            )

        return {
            "success": result.success,
            "stage": "pipeline",          # 不再是单个stage，而是完整pipeline
            "system_prompt": "",           # pipeline内部各stage有自己的prompt，不再返回单个
            "user_prompt": "",
            "content": chapter_content,
            "word_count": len(chapter_content),
            "warnings": result.warnings,
            "errors": result.errors,
            "pipeline_stages": list(pipeline.context.stage_outputs.keys()),
            "pipeline_mode": True,
            "demo_mode": False,
        }

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/pipeline/generate/stream")
async def pipeline_generate_stream(req: PipelineGenerateRequest):
    """Pipeline SSE streaming端点 — 逐步推送每个Stage的结果。

    SSE事件类型:
    - stage_start: Stage开始执行（含stage标识和进度文案）
    - stage_complete: Stage执行完成（含截断预览的输出结果）
    - quality_loop: 飞轮循环结果（仅工坊模式）
    - pipeline_complete: Pipeline整体完成（含最终完整内容）
    - error: 执行异常

    与同步端点 /api/pipeline/generate 共享同一套Pipeline逻辑，
    仅通过 on_stage_complete callback 将中间结果逐次推送给前端。
    """
    from fastapi.responses import StreamingResponse
    import asyncio

    if not HAS_PANGU_PIPELINE:
        raise HTTPException(status_code=500, detail="pangu_core pipeline 未加载")

    # 预先构建上下文（与同步端点完全一致）
    context_content = ""
    if req.previous_chapters:
        context_content = "## 前面的章节（上下文参考）\n\n"
        for ch in req.previous_chapters[-2:]:
            context_content += f"### 第{ch.get('num', 0)}章\n\n"
            content = ch.get('content', '')[:1500]
            context_content += content
            if len(ch.get('content', '')) > 1500:
                context_content += "\n...（本章内容较长，只显示前1500字）"
            context_content += "\n\n"

    canvas_context = ""
    if req.canvas_nodes:
        cn = req.canvas_nodes
        chapter_info = cn.get('chapter', {})
        if chapter_info:
            canvas_context += "## 参考大纲\n\n"
            if isinstance(chapter_info, dict):
                canvas_context += f"- 章节标题：{chapter_info.get('title', '')}\n"
                canvas_context += f"- 章节描述：{chapter_info.get('description', '')}\n"
                canvas_context += f"- 章节标签：{'、'.join(chapter_info.get('tags', []))}\n\n"
            elif isinstance(chapter_info, list):
                for ch_node in chapter_info:
                    canvas_context += f"- {ch_node.get('subtitle', '')} {ch_node.get('title', '')}：{ch_node.get('description', '')}\n"
                canvas_context += "\n"
        characters_info = cn.get('characters', [])
        if characters_info:
            canvas_context += "## 参考角色\n\n"
            for char in characters_info:
                if isinstance(char, dict):
                    canvas_context += f"- {char.get('title', char.get('name', ''))}（{char.get('subtitle', char.get('role', ''))}）：{char.get('description', '')}\n"
            canvas_context += "\n"
        scenes_info = cn.get('scenes', [])
        if scenes_info:
            canvas_context += "## 参考场景\n\n"
            for scene in scenes_info:
                if isinstance(scene, dict):
                    canvas_context += f"- {scene.get('title', '')}（{scene.get('subtitle', '')}）：{scene.get('description', '')}\n"
            canvas_context += "\n"
        world_codex = cn.get('world_codex', {})
        if world_codex:
            wc_chars = world_codex.get('characters', [])
            wc_locs = world_codex.get('locations', [])
            if wc_chars:
                canvas_context += "## 参考书角色原型\n\n"
                for wc in wc_chars[:5]:
                    if isinstance(wc, dict):
                        canvas_context += f"- {wc.get('name', '')}（{wc.get('role', '')}）：{wc.get('personality', wc.get('backstory', ''))}\n"
                canvas_context += "\n"
            if wc_locs:
                canvas_context += "## 参考书场景原型\n\n"
                for wl in wc_locs[:5]:
                    if isinstance(wl, dict):
                        canvas_context += f"- {wl.get('name', '')}（{wl.get('type', '')}）：{wl.get('description', '')}\n"
                canvas_context += "\n"

    if canvas_context:
        context_content = canvas_context + context_content

    continuity_block = ""
    cc = req.continuity_context or {}
    if cc:
        prev_summary = cc.get('previous_chapter_summary', '')
        next_preview = cc.get('next_chapter_preview', '')
        active_characters = cc.get('active_characters', [])
        if prev_summary:
            continuity_block += "## 前章衔接提示\n\n"
            continuity_block += f"{prev_summary}\n\n"
            continuity_block += "⚠️ 写作要求：本章开头需承接前章结尾，保持情节连贯、角色状态一致。\n\n"
        if next_preview:
            continuity_block += "## 下章预告\n\n"
            continuity_block += f"{next_preview}\n\n"
            continuity_block += "⚠️ 写作要求：本章结尾需为下章铺垫悬念或钩子。\n\n"
        if active_characters:
            continuity_block += "## 活跃角色追踪\n\n"
            continuity_block += "以下是本章应出场或需保持状态一致的角色：\n\n"
            for ac in active_characters:
                name = ac.get('name', ac.get('title', ''))
                role = ac.get('role', ac.get('subtitle', ''))
                state = ac.get('current_state', ac.get('description', ''))
                continuity_block += f"- **{name}**（{role}）：{state}\n"
            continuity_block += "\n⚠️ 写作要求：确保这些角色的性格、动机、位置与前章保持一致，避免设定漂移。\n\n"

    if continuity_block:
        context_content = continuity_block + context_content

    project_dir = str(PROJECTS_DIR / "default")
    if req.quick_mode:
        config = PipelineConfig.from_quick_mode(
            project_dir=project_dir,
            chapter=req.chapter_num,
            task=req.chapter_task,
            mode=req.mode,
            platform=req.platform,
        )
    else:
        config = PipelineConfig.from_workshop_mode(
            project_dir=project_dir,
            chapter=req.chapter_num,
            task=req.chapter_task,
            mode=req.mode,
            platform=req.platform,
        )

    # Stage名称映射（用于前端展示中文进度文案）
    STAGE_LABELS = {
        "W0": "主旨锚定",
        "W1": "设定展开",
        "W2": "初稿生成",
        "W3": "质量门禁",
        "W4": "精修润色",
        "W5": "导出发布",
    }

    async def event_generator():
        """SSE事件生成器 — 通过asyncio.Queue实时推送每个Stage结果

        核心设计：
        - pipeline.run() 在后台线程（asyncio.to_thread）执行
        - on_stage_complete callback 将事件放入 asyncio.Queue
        - event_generator 从 Queue 实时读取并 yield，实现逐Stage推送
        - pipeline完成后推送最终pipeline_complete事件
        """
        # Queue用于实时推送Stage事件
        event_queue = asyncio.Queue()
        pipeline_error = None

        def on_stage_complete_callback(stage_id: str, output):
            """回调函数：在每个Stage完成时将事件放入Queue

            注意：此回调在pipeline.run()的同步线程中调用，
            使用 put_nowait 而非 await put（非async函数）。
            """
            try:
                event_queue.put_nowait({
                    "type": "stage_complete",
                    "stage": stage_id,
                    "label": STAGE_LABELS.get(stage_id, stage_id),
                    "result": output.to_dict(),
                })
            except Exception as e:
                # Queue满或其他异常，记录但不中断pipeline
                print(f"  [{stage_id}] Queue put失败: {e}")

        try:
            # DEMO模式：推送模拟事件（已有实时效果，无需Queue改造）
            if DEMO_MODE:
                demo_stages = ["W0", "W2", "W4"] if req.quick_mode else ["W0", "W1", "W2", "W3", "W4", "W5"]
                for stage_id in demo_stages:
                    yield f"data: {json.dumps({'type': 'stage_start', 'stage': stage_id, 'label': STAGE_LABELS.get(stage_id, stage_id)}, ensure_ascii=False)}\n\n"
                    await asyncio.sleep(0.3)  # 模拟Stage执行耗时

                    demo_output = {
                        "stage_id": stage_id,
                        "success": True,
                        "data": {"content": f"[DEMO] {STAGE_LABELS.get(stage_id, stage_id)}阶段完成"},
                        "warnings": [],
                        "errors": [],
                    }
                    yield f"data: {json.dumps({'type': 'stage_complete', 'stage': stage_id, 'result': demo_output}, ensure_ascii=False)}\n\n"

                final_content = f"（DEMO模式）第{req.chapter_num}章 示例内容\n\n这是五车间流水线生成的示例内容。\n题材：{req.genre}\n模式：{req.mode}\n平台：{req.platform}\n【任务：{req.chapter_task}】"
                yield f"data: {json.dumps({'type': 'pipeline_complete', 'final_content': final_content, 'word_count': len(final_content), 'success': True, 'demo_mode': True}, ensure_ascii=False)}\n\n"
                return

            # 实例化Pipeline
            pipeline = WritingPipeline(config)
            pipeline.context.set("context_content", context_content)
            pipeline.context.set("title", req.title)
            pipeline.context.set("mode_name", req.mode)
            pipeline.context.set("platform_name", req.platform)
            pipeline.context.set("quick_mode", req.quick_mode)
            pipeline.context.set("mode_rule", config.mode_rule)
            pipeline.context.set("platform_rule", config.platform_rule)

            state = pipeline.context.get("state", {})
            if not isinstance(state, dict):
                state = {}
            project_info = state.get("project_info", {})
            if not isinstance(project_info, dict):
                project_info = {}
            project_info["title"] = req.title
            project_info["genre"] = req.genre
            project_info["platform"] = req.platform
            state["project_info"] = project_info
            if req.characters:
                state["characters"] = req.characters
            if req.locations:
                state["locations"] = req.locations
            if "progress" not in state:
                state["progress"] = {"total_words": 0, "current_chapter": req.chapter_num}
            pipeline.context.set("state", state)

            # 推送 pipeline_start 事件
            yield f"data: {json.dumps({'type': 'pipeline_start', 'active_stages': list(config.active_stages)}, ensure_ascii=False)}\n\n"

            # 在后台线程中运行pipeline.run()，callback通过Queue实时推送
            pipeline_task = asyncio.create_task(
                asyncio.to_thread(
                    pipeline.run,
                    on_stage_complete=on_stage_complete_callback,
                )
            )

            # 实时从Queue读取Stage事件并推送
            while True:
                # 短超时检查：0.5秒内Queue有事件则立即推送，
                # 无事件则检查pipeline是否完成
                try:
                    event = await asyncio.wait_for(event_queue.get(), timeout=0.5)
                    yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    # Queue无新事件，检查pipeline是否完成
                    if pipeline_task.done():
                        break
                    # pipeline还在运行，继续等待下一个Stage事件
                    continue

            # Pipeline已完成，获取结果
            try:
                result = pipeline_task.result()
            except Exception as e:
                import traceback
                traceback.print_exc()
                yield f"data: {json.dumps({'type': 'error', 'message': f'Pipeline执行异常: {str(e)}'}, ensure_ascii=False)}\n\n"
                return

            # 飞轮结果（仅工坊模式有）
            quality_loop_result = result.quality_loop_result
            if quality_loop_result:
                yield f"data: {json.dumps({'type': 'quality_loop', 'result': quality_loop_result}, ensure_ascii=False)}\n\n"

            # 最终完成事件 — 包含完整内容（不截断）
            final_content = result.chapter_content or ""
            if not final_content:
                yield f"data: {json.dumps({'type': 'error', 'message': 'Pipeline未生成内容', 'errors': result.errors}, ensure_ascii=False)}\n\n"
            else:
                yield f"data: {json.dumps({'type': 'pipeline_complete', 'final_content': final_content, 'word_count': len(final_content), 'success': result.success, 'warnings': result.warnings, 'errors': result.errors, 'pipeline_stages': list(pipeline.context.stage_outputs.keys()), 'demo_mode': False}, ensure_ascii=False)}\n\n"

        except Exception as e:
            import traceback
            traceback.print_exc()
            yield f"data: {json.dumps({'type': 'error', 'message': str(e)}, ensure_ascii=False)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/api/pipeline/status")
def pipeline_status():
    """获取Pipeline状态"""
    return {
        "pipeline_available": HAS_PANGU_PIPELINE,
        "stages": [
            {"id": "W0", "name": "主旨锚定", "desc": "确定本章核心目标和情绪走向"},
            {"id": "W1", "name": "设定展开", "desc": "角色/场景/世界观准备"},
            {"id": "W2", "name": "初稿生成", "desc": "核心写作，产出初稿"},
            {"id": "W3", "name": "质量门禁", "desc": "10维质量检测"},
            {"id": "W4", "name": "精修润色", "desc": "多版本融合+文风统一"},
            {"id": "W5", "name": "导出发布", "desc": "最终输出+数据入库"},
        ],
        "prompt_builder_layers": 17,
        "demo_mode": DEMO_MODE
    }


@app.get("/api/modes")
def list_modes():
    """读取 modes/ 目录下所有 JSON，返回模式列表"""
    if not HAS_PANGU_PIPELINE:
        return {"modes": []}

    modes_dir = BASE_DIR / "modes"
    if not modes_dir.exists():
        return {"modes": []}

    # 模式分类映射
    category_map = {
        "mystery": "悬疑", "rule_mystery": "悬疑", "folk_horror": "悬疑",
        "romance": "言情", "female_solo": "言情",
        "urban_power": "都市", "reality_revenge": "都市",
        "healing_life": "治愈", "healing_life_v2": "治愈", "general": "治愈", "retro_life": "治愈",
        "history_scholar": "历史",
        "cinematic": "影视", "hk_cinema_styles": "影视", "script_drama": "影视",
        "crazy_lit": "特殊",
    }

    modes_list = []
    for json_file in sorted(modes_dir.glob("*.json")):
        # 排除modules子目录中的文件
        if json_file.parent.name == "modules":
            continue
        try:
            data = json.loads(json_file.read_text(encoding="utf-8"))
            mode_id = data.get("mode_id", json_file.stem)
            category = category_map.get(mode_id, "通用")
            modes_list.append({
                "mode_id": mode_id,
                "name": data.get("name", mode_id),
                "description": data.get("description", ""),
                "category": category,
            })
        except Exception:
            continue

    return {"modes": modes_list}


@app.delete("/api/projects/{project_id}")
def delete_project(project_id: int):
    """删除项目"""
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('DELETE FROM projects WHERE id = ?', (project_id,))
        cursor.execute('DELETE FROM project_chapters WHERE project_id = ?', (project_id,))
        cursor.execute('DELETE FROM project_characters WHERE project_id = ?', (project_id,))
        cursor.execute('DELETE FROM project_locations WHERE project_id = ?', (project_id,))
        cursor.execute('DELETE FROM project_relations WHERE project_id = ?', (project_id,))
        cursor.execute('DELETE FROM project_foreshadows WHERE project_id = ?', (project_id,))
        conn.commit()
        conn.close()
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# 项目角色 CRUD
@app.get("/api/projects/{project_id}/characters")
def list_project_characters(project_id: int):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM project_characters WHERE project_id = ? ORDER BY id', (project_id,))
        rows = cursor.fetchall()
        conn.close()
        return {"characters": [dict(row) for row in rows]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/projects/{project_id}/locations")
def list_project_locations(project_id: int):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM project_locations WHERE project_id = ? ORDER BY id', (project_id,))
        rows = cursor.fetchall()
        conn.close()
        return {"locations": [dict(row) for row in rows]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class CharacterRequest(BaseModel):
    name: str
    role_type: Optional[str] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None
    background: Optional[str] = None
    motivation: Optional[str] = None
    growth_arc: Optional[str] = None


@app.post("/api/projects/{project_id}/characters")
def add_project_character(project_id: int, req: CharacterRequest):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO project_characters (project_id, name, role_type, appearance, personality, background, motivation, growth_arc)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (project_id, req.name, req.role_type, req.appearance, req.personality, req.background, req.motivation, req.growth_arc))
        char_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return {"id": char_id, "name": req.name}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# 项目章节 CRUD
@app.get("/api/projects/{project_id}/chapters")
def list_project_chapters(project_id: int):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM project_chapters WHERE project_id = ? ORDER BY chapter_num', (project_id,))
        rows = cursor.fetchall()
        conn.close()
        return {"chapters": [dict(row) for row in rows]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class ChapterRequest(BaseModel):
    chapter_num: int
    title: Optional[str] = None
    summary: Optional[str] = None
    content: Optional[str] = None


@app.post("/api/projects/{project_id}/chapters")
def add_project_chapter(project_id: int, req: ChapterRequest):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO project_chapters (project_id, chapter_num, title, summary)
            VALUES (?, ?, ?, ?)
        ''', (project_id, req.chapter_num, req.title, req.summary))
        chapter_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return {"id": chapter_id, "chapter_num": req.chapter_num}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/api/projects/{project_id}/chapters/{chapter_id}")
def update_project_chapter(project_id: int, chapter_id: int, req: ChapterRequest):
    try:
        importer = BookImporter()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE project_chapters SET title = ?, summary = ?, content = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND project_id = ?
        ''', (req.title, req.summary, req.content, chapter_id, project_id))
        conn.commit()
        conn.close()
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== 知识库 API =====================

KNOWLEDGE_DIR = Path(__file__).resolve().parent.parent.parent / "knowledge" / "references"


@app.get("/api/knowledge/categories")
def list_knowledge_categories():
    """获取知识库分类"""
    categories = []
    if KNOWLEDGE_DIR.exists():
        for item in sorted(KNOWLEDGE_DIR.iterdir()):
            if item.is_dir():
                file_count = len(list(item.glob("*.md"))) + len(list(item.glob("*.csv")))
                categories.append({
                    "name": item.name,
                    "file_count": file_count,
                    "path": str(item.name)
                })
    return {"categories": categories}


@app.get("/api/knowledge/category/{category}")
def list_knowledge_files(category: str):
    """获取某分类下的文件列表"""
    cat_dir = KNOWLEDGE_DIR / category
    if not cat_dir.exists():
        raise HTTPException(status_code=404, detail="分类不存在")
    
    files = []
    for f in sorted(cat_dir.iterdir()):
        if f.is_file() and f.suffix in ['.md', '.csv']:
            files.append({
                "name": f.name,
                "type": f.suffix[1:],
                "size": f.stat().st_size
            })
    return {"files": files}


@app.get("/api/knowledge/file/{category}/{filename}")
def get_knowledge_file(category: str, filename: str):
    """读取知识库文件内容"""
    file_path = KNOWLEDGE_DIR / category / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    
    try:
        content = file_path.read_text(encoding='utf-8')
        return {
            "name": filename,
            "category": category,
            "content": content,
            "type": file_path.suffix[1:]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/knowledge/search")
def search_knowledge(q: str, category: Optional[str] = None, limit: int = 10):
    """搜索知识库（关键词匹配，后续可升级为RAG向量检索）"""
    results = []
    
    def search_dir(directory, cat_name):
        if not directory.exists():
            return
        for f in directory.iterdir():
            if f.is_file() and f.suffix in ['.md', '.csv']:
                try:
                    content = f.read_text(encoding='utf-8')
                    if q.lower() in content.lower():
                        lines = content.split('\n')
                        snippet = ""
                        for i, line in enumerate(lines):
                            if q.lower() in line.lower():
                                start = max(0, i-1)
                                end = min(len(lines), i+2)
                                snippet = '\n'.join(lines[start:end])
                                break
                        results.append({
                            "name": f.name,
                            "category": cat_name,
                            "snippet": snippet[:200],
                            "score": content.lower().count(q.lower())
                        })
                except:
                    pass
    
    if category:
        search_dir(KNOWLEDGE_DIR / category, category)
    else:
        for cat_dir in KNOWLEDGE_DIR.iterdir():
            if cat_dir.is_dir():
                search_dir(cat_dir, cat_dir.name)
    
    results.sort(key=lambda x: x["score"], reverse=True)
    return {"results": results[:limit]}


# ===================== 节拍表 API =====================

@app.get("/api/beat-sheet/templates")
def get_beat_templates():
    """获取节拍表模板"""
    return {
        "templates": BEAT_TEMPLATES if HAS_PANGU_CORE else {},
        "mode_overrides": BEAT_MODE_OVERRIDES if HAS_PANGU_CORE else {},
        "pangu_core_available": HAS_PANGU_CORE
    }


@app.post("/api/beat-sheet/generate")
async def generate_beat_sheet(
    project_id: int,
    chapter_num: int,
    chapter_summary: str,
    mode: str = "general",
    stage: str = "early"
):
    """生成章节节拍表"""
    try:
        project = get_project(project_id)
        
        prompt = f"""请为以下章节生成 Beat Sheet（故事节拍表）：

项目：《{project.get('title', '')}》
章节：第{chapter_num}章
章节概要：{chapter_summary}
阶段：{stage}（golden_three/early/middle/late）
模式：{mode}

请以JSON格式输出，包含3-5个beat：
{{
  "beats": [
    {{"beat": "节拍名称", "goal": "目标", "mood": "情绪", "words": 预估字数}}
  ]
}}"""

        content, tokens = await call_siliconflow(prompt, max_tokens=1500)
        
        try:
            result = json.loads(content)
        except:
            result = {"raw": content}
        
        result["token_cost"] = tokens
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ======== P2-5: 5+1 AI 评审团 ========

class ReviewRequest(BaseModel):
    chapter_content: str = ""      # 待评审章节内容
    chapter_task: str = ""         # 章节任务/大纲
    title: str = ""                # 书名
    genre: str = "玄幻"            # 题材
    reference_style: str = ""      # 参考风格描述（用于+1风格一致性）
    mode: str = "general"          # 模式


@app.post("/api/pipeline/review")
def pipeline_review(req: ReviewRequest):
    """5+1 AI 评审团：6个维度评审章节质量

    5 个内容维度：
    1. 逻辑一致性 - 情节漏洞、前后矛盾、伏笔回收
    2. 节奏 - 拖沓/仓促、场景转换、信息密度
    3. 人物一致性 - 角色性格漂移、行为动机
    4. 语言质量 - 可读性、修辞、对话自然度
    5. 情感张力 - 情绪曲线、感染力、读者共鸣

    +1 风格维度：
    6. 风格一致性 - 仿写风格与参考书的匹配度
    """
    if not req.chapter_content:
        raise HTTPException(status_code=400, detail="请提供待评审的章节内容")

    # 构建 5+1 评审 Prompt
    review_prompt = f"""你是一个专业的 AI 小说评审团，请从以下 6 个维度评审这段小说章节内容。

【章节信息】
书名：《{req.title}》
题材：{req.genre}
模式：{req.mode}
章节任务：{req.chapter_task or '无'}

【参考风格】（仅用于风格一致性评审）
{req.reference_style or '无参考风格，请根据题材的普遍标准判断'}

【待评审章节内容】
---
{req.chapter_content[:8000]}
---

【评审要求】
请严格按照以下 JSON 格式输出评审结果（不要包含其他文字）：

```json
{{
  "overall_score": 7.5,
  "overall_comment": "综合评语，2-3句话",
  "dimensions": [
    {{
      "id": "logic",
      "name": "逻辑一致性",
      "icon": "🧩",
      "score": 8,
      "comment": "该维度的具体评语",
      "issues": ["发现的具体问题1", "发现的具体问题2"],
      "suggestions": ["改进建议1", "改进建议2"]
    }},
    ...
  ],
  "top_strengths": ["本章最大亮点1", "亮点2", "亮点3"],
  "top_weaknesses": ["最需改进的问题1", "问题2"]
}}
```

6 个维度：
- logic: 逻辑一致性（情节是否有漏洞、前后矛盾？伏笔是否回收？因果链是否清晰？）
- pacing: 节奏感（是否拖沓或仓促？场景转换是否自然？信息密度是否合理？是否每 ~1500 字有一个小钩子？）
- character: 人物一致性（角色性格是否稳定？行为动机是否合理？对话是否符合人设？）
- language: 语言质量（是否有语病/重复词？修辞是否恰当？对话是否自然？是否有"水字数"嫌疑？）
- emotion: 情感张力（情绪曲线是否有起伏？高潮是否到位？读者能否产生共鸣？）
- style: 风格一致性（是否与参考风格匹配？文风是否统一？仿写质量如何？）

评分标准：1-3=严重问题，4-5=有待改进，6-7=基本合格，8-9=优秀，10=完美
请基于内容本身客观评分，不要因为无参考风格而压低风格分。

只输出 JSON，不要输出任何其他内容！"""

    if DEMO_MODE:
        import random
        r = lambda: round(random.uniform(5, 9), 1)
        demo_result = {
            "overall_score": round(sum(r() for _ in range(6)) / 6, 1),
            "overall_comment": "（DEMO）本章总体完成度较好，情节推进有力，但在节奏控制和人物深度方面还有提升空间。",
            "dimensions": [
                {
                    "id": "logic", "name": "逻辑一致性", "icon": "🧩",
                    "score": r(), "comment": "情节因果链基本清晰，无明显漏洞。",
                    "issues": ["第3段处时间线存在轻微跳跃，建议补充过渡"], 
                    "suggestions": ["增加1-2句时间过渡描写，使时序更清晰"]
                },
                {
                    "id": "pacing", "name": "节奏感", "icon": "⏱️",
                    "score": r(), "comment": "整体节奏尚可，但中段略有拖沓。",
                    "issues": ["第5-8段信息密度偏低，可精简约15%"], 
                    "suggestions": ["合并第5-6段，压缩叙述性过渡", "在每1500字处增加小悬念"]
                },
                {
                    "id": "character", "name": "人物一致性", "icon": "🎭",
                    "score": r(), "comment": "主要角色性格保持稳定。",
                    "issues": ["配角对话语气与设定人设不完全匹配"], 
                    "suggestions": ["回顾角色设定卡，核对配角语言风格"]
                },
                {
                    "id": "language", "name": "语言质量", "icon": "✍️",
                    "score": r(), "comment": "语言流畅，但存在少量重复用词。",
                    "issues": ["'说道'出现12次，可多样化处理"], 
                    "suggestions": ["使用'低声道''冷声''叹道'等变体替代部分'说道'"]
                },
                {
                    "id": "emotion", "name": "情感张力", "icon": "💥",
                    "score": r(), "comment": "情感铺垫到位，高潮部分有感染力。",
                    "issues": ["开篇情绪铺垫可再加厚，让转折更有分量"], 
                    "suggestions": ["在开篇增加1段内心独白，铺垫情绪基底"]
                },
                {
                    "id": "style", "name": "风格一致性", "icon": "🎨",
                    "score": r(), "comment": "与目标风格基本匹配。",
                    "issues": ["部分描写句过长，与参考风格的精炼特点略有差距"], 
                    "suggestions": ["将超过30字的长描写句拆分为2-3短句"]
                }
            ],
            "top_strengths": ["情节推进有张力", "主要角色刻画到位", "对话生动"],
            "top_weaknesses": ["中段节奏偏慢", "需减少重复用词", "配角深度可加强"]
        }
        return {"success": True, "demo_mode": True, "review": demo_result}

    # 真实模式：调用 LLM
    api_url = os.getenv("DEEPSEEK_API_URL", "https://api.deepseek.com/v1/chat/completions")
    api_key = os.getenv("DEEPSEEK_API_KEY", "")
    model = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

    if not api_key:
        raise HTTPException(status_code=500, detail="未配置API密钥，请设置DEEPSEEK_API_KEY")

    try:
        response = httpx.post(
            api_url,
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": "你是一个专业的小说评审AI。请严格按照要求的JSON格式输出评审结果，不要输出任何其他内容。"},
                    {"role": "user", "content": review_prompt}
                ],
                "temperature": 0.3,
                "max_tokens": 3000
            },
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            },
            timeout=120.0
        )
        response.raise_for_status()
        result = response.json()
        content = result["choices"][0]["message"]["content"]

        # 解析 JSON（去除可能的 markdown 代码块包裹）
        json_str = content.strip()
        if json_str.startswith("```"):
            lines = json_str.split("\n")
            json_str = "\n".join(lines[1:-1] if lines[-1].strip() == "```" else lines[1:])
        review = json.loads(json_str)

        return {"success": True, "demo_mode": False, "review": review}

    except json.JSONDecodeError:
        return {"success": True, "demo_mode": False, "review": {"raw": content, "parse_error": True}}
    except httpx.HTTPError as e:
        raise HTTPException(status_code=502, detail=f"AI调用失败: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== 章节草稿管理 API =====================

import uuid as uuid_lib
from datetime import datetime

DRAFTS_DIR = PROJECT_ROOT / "drafts"
DRAFTS_DIR.mkdir(parents=True, exist_ok=True)


def _get_drafts_file(book_id: str) -> Path:
    safe_id = "".join(c for c in book_id if c.isalnum() or c in "-_.")
    return DRAFTS_DIR / f"{safe_id}.json"


def _load_drafts(book_id: str) -> list:
    fpath = _get_drafts_file(book_id)
    if fpath.exists():
        try:
            return json.loads(fpath.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, IOError):
            return []
    return []


def _save_drafts(book_id: str, drafts: list):
    fpath = _get_drafts_file(book_id)
    fpath.write_text(json.dumps(drafts, ensure_ascii=False, indent=2), encoding="utf-8")


class DraftSaveRequest(BaseModel):
    book_id: str
    chapter_num: int = 1
    title: str = ""
    content: str = ""
    stage: str = "W2"
    review: Optional[dict] = None


class DraftResponse(BaseModel):
    id: str
    book_id: str
    chapter_num: int
    title: str
    content: str
    stage: str
    word_count: int
    review: Optional[dict] = None
    created_at: str
    updated_at: str


@app.post("/api/drafts", response_model=DraftResponse)
def save_draft(req: DraftSaveRequest):
    drafts = _load_drafts(req.book_id)
    now = datetime.now().isoformat()

    new_draft = {
        "id": str(uuid_lib.uuid4())[:8],
        "book_id": req.book_id,
        "chapter_num": req.chapter_num,
        "title": req.title,
        "content": req.content,
        "stage": req.stage,
        "word_count": len(req.content),
        "review": req.review,
        "created_at": now,
        "updated_at": now,
    }
    drafts.append(new_draft)
    _save_drafts(req.book_id, drafts)
    return new_draft


@app.get("/api/drafts/{book_id}")
def list_drafts(book_id: str):
    drafts = _load_drafts(book_id)
    drafts.sort(key=lambda d: d.get("created_at", ""), reverse=True)
    return {"drafts": drafts, "total": len(drafts)}


@app.get("/api/drafts/{book_id}/{draft_id}")
def get_draft(book_id: str, draft_id: str):
    drafts = _load_drafts(book_id)
    for d in drafts:
        if d["id"] == draft_id:
            return d
    raise HTTPException(status_code=404, detail="草稿未找到")


@app.put("/api/drafts/{book_id}/{draft_id}")
def update_draft(book_id: str, draft_id: str, req: DraftSaveRequest):
    drafts = _load_drafts(book_id)
    for d in drafts:
        if d["id"] == draft_id:
            d["title"] = req.title
            d["content"] = req.content
            d["stage"] = req.stage
            d["word_count"] = len(req.content)
            d["review"] = req.review
            d["updated_at"] = datetime.now().isoformat()
            _save_drafts(book_id, drafts)
            return d
    raise HTTPException(status_code=404, detail="草稿未找到")


@app.delete("/api/drafts/{book_id}/{draft_id}")
def delete_draft(book_id: str, draft_id: str):
    drafts = _load_drafts(book_id)
    new_drafts = [d for d in drafts if d["id"] != draft_id]
    if len(new_drafts) == len(drafts):
        raise HTTPException(status_code=404, detail="草稿未找到")
    _save_drafts(book_id, new_drafts)
    return {"success": True}


# ===================== P5-3 全文搜索 =====================

class SearchRequest(BaseModel):
    q: str
    book_id: Optional[str] = None
    project_id: Optional[int] = None
    scope: Literal["all", "drafts", "codex"] = "all"


@app.post("/api/search")
def fulltext_search(req: SearchRequest):
    results = []
    q = req.q.strip()
    if not q or len(q) < 1:
        return {"results": [], "total": 0}

    if req.scope in ("all", "drafts"):
        book_ids = []
        if req.book_id:
            book_ids = [req.book_id]
        elif req.project_id:
            book_ids = [str(req.project_id)]
        else:
            if DRAFTS_DIR.exists():
                for f in DRAFTS_DIR.glob("*.json"):
                    book_ids.append(f.stem)

        for bid in book_ids:
            drafts = _load_drafts(bid)
            for d in drafts:
                content = d.get("content", "")
                title = d.get("title", "")
                if q.lower() in content.lower() or q.lower() in title.lower():
                    idx = content.lower().find(q.lower())
                    start = max(0, idx - 30)
                    end = min(len(content), idx + len(q) + 60)
                    snippet = content[start:end]
                    if start > 0:
                        snippet = "..." + snippet
                    if end < len(content):
                        snippet = snippet + "..."
                    results.append({
                        "type": "draft",
                        "source": "草稿: " + (title or "第{}章".format(d.get("chapter_num", "?"))),
                        "snippet": snippet,
                        "book_id": bid,
                        "draft_id": d["id"],
                    })

    if req.scope in ("all", "codex"):
        try:
            importer = get_book_importer()
            conn = importer.db._get_connection()
            cursor = conn.cursor()

            if req.project_id:
                cursor.execute(
                    "SELECT name, role, description FROM project_characters WHERE project_id = ?",
                    (req.project_id,))
                char_rows = cursor.fetchall()
                for row in char_rows:
                    rowd = dict(row)
                    text = f"{rowd.get('name','')} {rowd.get('role','')} {rowd.get('description','')}"
                    if q.lower() in text.lower():
                        results.append({
                            "type": "character",
                            "source": f"角色: {rowd.get('name','')}",
                            "snippet": rowd.get('description', '')[:120],
                            "book_id": str(req.project_id),
                        })

            conn.close()
        except Exception as e:
            print(f"[SEARCH] Codex search error: {e}")

    return {"results": results, "total": len(results)}


# ===================== P5-4 批量全书导出 =====================

@app.get("/api/drafts/{book_id}/export")
def export_all_drafts(book_id: str):
    """聚合所有章节草稿为完整书稿"""
    drafts = _load_drafts(book_id)
    if not drafts:
        raise HTTPException(status_code=404, detail="暂无草稿可导出")
    drafts.sort(key=lambda d: (d.get("chapter_num", 0), d.get("created_at", "")))

    proj_title = book_id
    try:
        importer = get_book_importer()
        conn = importer.db._get_connection()
        cursor = conn.cursor()
        cursor.execute('SELECT title FROM projects WHERE id = ?', (int(book_id) if book_id.isdigit() else 0,))
        row = cursor.fetchone()
        if row:
            proj_title = row["title"]
        conn.close()
    except Exception:
        pass

    toc_lines = [f"《{proj_title}》\n", "=" * 40 + "\n\n", "目  录\n\n"]
    chapter_contents = []

    for d in drafts:
        ch_title = d.get("title", f"第{d.get('chapter_num', '?')}章")
        toc_lines.append(f"  {ch_title}\n")
        chapter_contents.append({
            "title": ch_title,
            "content": d.get("content", ""),
            "word_count": d.get("word_count", 0),
        })

    total_words = sum(c["word_count"] for c in chapter_contents)
    toc_lines.append(f"\n  总字数：{total_words:,}\n")
    toc_lines.append("=" * 40 + "\n\n\n")

    full_text = "".join(toc_lines)
    for ch in chapter_contents:
        full_text += f"\n\n{'─' * 40}\n\n"
        full_text += f"  {ch['title']}\n\n"
        full_text += ch['content']

    word_doc = {"title": proj_title, "chapters": chapter_contents, "total_words": total_words}
    return {"full_text": full_text, "toc": "".join(toc_lines), "doc": word_doc}


# ===================== P5-1 写作仪表盘 =====================

@app.get("/api/projects/{project_id}/stats")
def get_project_stats(project_id: str):
    """聚合项目统计数据（章节/角色/草稿/字数）"""
    import glob as glob_lib
    try:
        if project_id.lower() == "demo":
            return {
                "project_id": "demo",
                "title": "盘古AI演示项目",
                "total_chapters": 20,
                "chapters_with_content": 5,
                "total_characters_count": 12,
                "total_words": 45000,
                "draft_count": 8,
                "avg_review_score": 8.5,
                "last_activity": "",
                "genre": "玄幻",
                "reference_chapters": 380,
            }
        
        try:
            project_id = int(project_id)
        except ValueError:
            raise HTTPException(status_code=404, detail="项目不存在")
            
        importer = get_book_importer()
        conn = importer.db._get_connection()
        cursor = conn.cursor()

        cursor.execute('SELECT * FROM projects WHERE id = ?', (project_id,))
        proj = cursor.fetchone()
        if not proj:
            conn.close()
            raise HTTPException(status_code=404, detail="项目不存在")
        proj = dict(proj)

        cursor.execute('SELECT COUNT(*) as cnt FROM project_chapters WHERE project_id = ?', (project_id,))
        chap_count = cursor.fetchone()["cnt"]

        cursor.execute(
            'SELECT COUNT(*) as cnt, COALESCE(SUM(LENGTH(content)),0) as total_chars FROM project_chapters WHERE project_id = ? AND content IS NOT NULL',
            (project_id,))
        chap_stats = cursor.fetchone()
        chapters_with_content = chap_stats["cnt"]
        total_chapter_chars = chap_stats["total_chars"]

        cursor.execute('SELECT COUNT(*) as cnt FROM project_characters WHERE project_id = ?', (project_id,))
        char_count = cursor.fetchone()["cnt"]

        conn.close()

        book_id = str(project_id)
        drafts = _load_drafts(book_id)
        draft_count = len(drafts)
        draft_total_words = sum(d.get("word_count", 0) for d in drafts)
        avg_review_score = 0.0
        scored = [d["review"]["overall_score"] for d in drafts if d.get("review") and d["review"].get("overall_score")]
        if scored:
            avg_review_score = round(sum(scored) / len(scored), 1)

        reference_chapters = 0
        if proj.get("reference_book_id"):
            try:
                ref_book_id = str(proj["reference_book_id"])
                cursor2 = get_book_importer().db._get_connection().cursor()
                cursor2.execute('SELECT COUNT(*) as cnt FROM chapters WHERE book_id = ?', (ref_book_id,))
                reference_chapters = cursor2.fetchone()["cnt"]
                cursor2.connection.close()
            except Exception:
                pass

        last_activity = ""
        if drafts:
            last_activity = max(d.get("updated_at", d.get("created_at", "")) for d in drafts)

        return {
            "project_id": project_id,
            "title": proj.get("title", ""),
            "genre": proj.get("genre", ""),
            "total_chapters": chap_count,
            "chapters_with_content": chapters_with_content,
            "total_characters_count": char_count,
            "total_words": draft_total_words + (total_chapter_chars or 0),
            "draft_count": draft_count,
            "avg_review_score": avg_review_score,
            "reference_chapters": reference_chapters,
            "last_activity": last_activity,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== 引擎端点（模块化架构） =====================
# 所有引擎端点已迁移到 app.routers.engines 模块
# 通过引擎注册中心实现插件式管理

# 注意：PANGU_ROOT 中有一个 app.py 与 server/app/ 包冲突
# 需要临时调整 sys.path 以确保正确导入
_pangu_root = str(PANGU_ROOT)
_had_pangu = _pangu_root in sys.path
if _had_pangu:
    sys.path.remove(_pangu_root)

from app.routers.engines import router as engine_router
from app.services.engine_registry import get_all_engines, ENGINE_REGISTRY

if _had_pangu:
    sys.path.insert(0, _pangu_root)

app.include_router(engine_router)


# ===================== 资源管理 API =====================

try:
    from pangu_core.resource_manager import get_resource_manager
    HAS_RESOURCE_MANAGER = True
except ImportError as e:
    HAS_RESOURCE_MANAGER = False
    print(f"[WARN] ResourceManager 加载失败: {e}")


def get_resource_manager_instance():
    if not HAS_RESOURCE_MANAGER:
        raise HTTPException(status_code=500, detail="资源管理器模块未加载")
    return get_resource_manager()


@app.get("/api/resources/stats")
def get_resources_stats():
    """获取所有资源统计信息"""
    try:
        rm = get_resource_manager_instance()
        return rm.stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取资源统计失败: {str(e)}")


@app.get("/api/resources/library")
def get_library(genre: Optional[str] = None, query: Optional[str] = None):
    """获取书籍库列表"""
    try:
        rm = get_resource_manager_instance()
        if query:
            books = rm.search_library(query)
        elif genre:
            books = rm.scan_library(genre)
        else:
            books = rm.scan_library()
        
        return {
            "books": [
                {
                    "title": b.title,
                    "author": b.author,
                    "genre": b.genre,
                    "size": b.size,
                    "chapters": b.chapters,
                    "word_count": b.word_count
                } for b in books
            ],
            "categories": rm.get_library_categories()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取书籍库失败: {str(e)}")


@app.get("/api/resources/library/categories")
def get_library_categories():
    """获取书籍库分类"""
    try:
        rm = get_resource_manager_instance()
        return {"categories": rm.get_library_categories()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取分类失败: {str(e)}")


@app.get("/api/resources/materials")
def get_materials(category: Optional[str] = None):
    """获取素材库列表"""
    try:
        rm = get_resource_manager_instance()
        materials = rm.scan_materials(category)
        
        return {
            "materials": [
                {
                    "name": m.name,
                    "category": m.category,
                    "size": m.size,
                    "type": m.type
                } for m in materials
            ],
            "categories": rm.get_materials_categories()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取素材库失败: {str(e)}")


@app.get("/api/resources/materials/categories")
def get_materials_categories():
    """获取素材库分类"""
    try:
        rm = get_resource_manager_instance()
        return {"categories": rm.get_materials_categories()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取分类失败: {str(e)}")


@app.get("/api/resources/projects")
def get_projects():
    """获取项目库列表"""
    try:
        rm = get_resource_manager_instance()
        projects = rm.scan_projects()
        
        return {
            "projects": [
                {
                    "name": p.name,
                    "size": p.size,
                    "files": p.files
                } for p in projects
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取项目库失败: {str(e)}")


@app.get("/api/resources/projects/{project_name}/files")
def get_project_files(project_name: str):
    """获取项目文件列表"""
    try:
        rm = get_resource_manager_instance()
        files = rm.get_project_files(project_name)
        if not files:
            raise HTTPException(status_code=404, detail="项目不存在或无文件")
        return {"files": files}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取项目文件失败: {str(e)}")


@app.get("/api/resources/tools")
def get_tools():
    """获取工具库列表"""
    try:
        rm = get_resource_manager_instance()
        tools = rm.scan_tools()
        
        return {
            "tools": [
                {
                    "name": t.name,
                    "type": t.type,
                    "has_readme": t.has_readme,
                    "description": t.description
                } for t in tools
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取工具库失败: {str(e)}")


# ===================== 盘古Agent API =====================

try:
    from pangu_core.pangu_agent import get_pangu_agent
    HAS_PANGU_AGENT = True
except ImportError as e:
    HAS_PANGU_AGENT = False
    print(f"[WARN] PanguAgent 加载失败: {e}")


def get_agent():
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="盘古Agent模块未加载")
    return get_pangu_agent()


# ===================== 盘古AgentOrchestrator & 统一网关 =====================

HAS_ORCHESTRATOR = False
try:
    from pangu_core.agent_orchestrator import AgentOrchestrator, AgentType
    HAS_ORCHESTRATOR = True
except ImportError as e:
    print(f"[WARN] AgentOrchestrator 加载失败: {e}")

HAS_UNIFIED_GATEWAY = False
try:
    from pangu_core.unified_api import UnifiedAPIGateway, APIRequest
    HAS_UNIFIED_GATEWAY = True
except ImportError as e:
    print(f"[WARN] UnifiedAPIGateway 加载失败: {e}")

_orchestrator_instance = None
def get_orchestrator():
    global _orchestrator_instance
    if not HAS_ORCHESTRATOR:
        raise HTTPException(status_code=500, detail="AgentOrchestrator模块未加载")
    if _orchestrator_instance is None:
        _orchestrator_instance = AgentOrchestrator()
    return _orchestrator_instance

_gateway_instance = None
def get_gateway():
    global _gateway_instance
    if not HAS_UNIFIED_GATEWAY:
        raise HTTPException(status_code=500, detail="UnifiedAPIGateway模块未加载")
    if _gateway_instance is None:
        _gateway_instance = UnifiedAPIGateway()
    return _gateway_instance


# ===================== 盘古Agent API 端点 =====================


@app.post("/api/agent/chat")
def agent_chat(message: Dict[str, Any]):
    """与盘古Agent对话"""
    try:
        agent = get_agent()
        user_input = message.get("message", "")
        project_dir = message.get("project_dir", "")
        
        if project_dir:
            agent.set_project(project_dir)
        
        response = agent.chat(user_input)
        
        return {
            "success": True,
            "content": response.content,
            "task_id": response.task_id,
            "action_type": response.action_type,
            "suggestions": response.suggestions,
            "data": response.data
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent对话失败: {str(e)}")


@app.post("/api/agent/write")
def agent_write(request: Dict[str, Any]):
    """Agent写作接口"""
    try:
        agent = get_agent()
        
        project_dir = request.get("project_dir", "")
        # ===== 自动注入默认project_dir =====
        if not project_dir:
            project_dir = str(PROJECTS_DIR / "default")
        chapter_num = request.get("chapter_num", 1)
        chapter_task = request.get("chapter_task", "")
        mode = request.get("mode", "general")
        
        if project_dir:
            agent.set_project(project_dir)
        
        result = agent.writing.write_chapter(project_dir, chapter_num, chapter_task, mode)
        
        return {
            "success": result.get("success", False),
            "chapter_content": result.get("chapter_content", ""),
            "word_count": result.get("word_count", 0),
            "warnings": result.get("warnings", []),
            "errors": result.get("errors", []),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"写作失败: {str(e)}")


@app.post("/api/agent/analyze")
def agent_analyze(request: Dict[str, Any]):
    """Agent分析接口"""
    try:
        agent = get_agent()
        
        text = request.get("text", "")
        chapter_num = request.get("chapter_num", 1)
        total_chapters = request.get("total_chapters", 60)
        
        result = agent.analysis.analyze_chapter(text, chapter_num, total_chapters)
        
        return {
            "success": True,
            "analysis": result,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"分析失败: {str(e)}")


@app.post("/api/agent/brainstorm")
def agent_brainstorm(request: Dict[str, Any]):
    """Agent头脑风暴接口"""
    try:
        agent = get_agent()
        
        topic = request.get("topic", "")
        focus_area = request.get("focus_area", "all")
        count = request.get("count", 5)
        
        result = agent.creative.brainstorm(topic, focus_area, count)
        
        return {
            "success": True,
            "topic": result.get("topic", ""),
            "questions": result.get("questions", []),
            "focus_area": result.get("focus_area", ""),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"头脑风暴失败: {str(e)}")


@app.post("/api/agent/proofread")
def agent_proofread(request: Dict[str, Any]):
    """Agent校稿接口"""
    try:
        agent = get_agent()
        
        text = request.get("text", "")
        
        result = agent.optimization.proofread(text)
        
        return {
            "success": True,
            "corrections": result.get("corrections", []),
            "corrected_text": result.get("corrected_text", ""),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"校稿失败: {str(e)}")


@app.get("/api/agent/tasks/{task_id}")
def agent_task_status(task_id: str):
    """获取Agent任务状态"""
    try:
        agent = get_agent()
        task = agent.get_task_status(task_id)
        
        if not task:
            raise HTTPException(status_code=404, detail="任务不存在")
        
        return {
            "id": task.id,
            "intent": task.intent.value,
            "description": task.description,
            "status": task.status.value,
            "priority": task.priority,
            "result": task.result,
            "error": task.error,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取任务状态失败: {str(e)}")


@app.delete("/api/agent/tasks")
def agent_clear_tasks():
    """清空Agent任务"""
    try:
        agent = get_agent()
        agent.clear_tasks()
        
        return {"success": True, "message": "任务已清空"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"清空任务失败: {str(e)}")


@app.post("/api/agent/chat/stream")
async def agent_chat_stream(message: Dict[str, Any]):
    """与盘古Agent对话（流式响应）"""
    from fastapi.responses import StreamingResponse
    
    try:
        agent = get_agent()
        user_input = message.get("message", "")
        project_dir = message.get("project_dir", "")
        model_key = message.get("model", "")
        
        if project_dir:
            agent.set_project(project_dir)
        
        async def generate():
            async for chunk in agent.chat_stream(user_input, model_key=model_key):
                yield f"data: {json.dumps({'content': chunk}, ensure_ascii=False)}\n\n"
            yield "data: [DONE]\n\n"
        
        return StreamingResponse(generate(), media_type="text/event-stream")
    
    except HTTPException:
        raise
    except Exception as e:
        async def error_stream():
            yield f"data: {json.dumps({'error': str(e)}, ensure_ascii=False)}\n\n"
            yield "data: [DONE]\n\n"
        return StreamingResponse(error_stream(), media_type="text/event-stream", status_code=500)


# ===================== 设置 API =====================

class SettingsRequest(BaseModel):
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2000


@app.get("/api/settings")
def get_settings():
    """获取当前设置"""
    return {
        "api_key": os.getenv("SILICONFLOW_API_KEY", ""),
        "base_url": os.getenv("SILICONFLOW_BASE_URL", DEFAULT_BASE_URL),
        "model": os.getenv("SILICONFLOW_MODEL", DEFAULT_MODEL),
        "temperature": float(os.getenv("AI_TEMPERATURE", "0.7")),
        "max_tokens": int(os.getenv("AI_MAX_TOKENS", "2000")),
        "demo_mode": DEMO_MODE,
        "available_models": AVAILABLE_MODELS,
    }


@app.post("/api/settings")
def update_settings(req: SettingsRequest):
    """更新设置（保存到环境变量或配置文件）"""
    try:
        env_path = PROJECT_ROOT / ".env"
        env_lines = []
        
        if env_path.exists():
            env_lines = env_path.read_text(encoding='utf-8').split('\n')
        
        def update_or_add(key: str, value: str):
            for i, line in enumerate(env_lines):
                if line.startswith(f"{key}="):
                    env_lines[i] = f"{key}={value}"
                    return
            env_lines.append(f"{key}={value}")
        
        if req.api_key is not None:
            update_or_add("SILICONFLOW_API_KEY", req.api_key)
        
        if req.base_url is not None:
            update_or_add("SILICONFLOW_BASE_URL", req.base_url)
        
        if req.model is not None:
            update_or_add("SILICONFLOW_MODEL", req.model)
        
        update_or_add("AI_TEMPERATURE", str(req.temperature))
        update_or_add("AI_MAX_TOKENS", str(req.max_tokens))
        
        env_path.write_text('\n'.join(env_lines), encoding='utf-8')
        
        return {
            "success": True,
            "message": "设置已保存",
            "settings": {
                "api_key": req.api_key or os.getenv("SILICONFLOW_API_KEY", ""),
                "base_url": req.base_url or os.getenv("SILICONFLOW_BASE_URL", DEFAULT_BASE_URL),
                "model": req.model or os.getenv("SILICONFLOW_MODEL", DEFAULT_MODEL),
                "temperature": req.temperature,
                "max_tokens": req.max_tokens,
            }
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"保存设置失败: {str(e)}")


@app.get("/api/settings/validate-api-key")
async def validate_api_key(api_key: str, model: str = DEFAULT_MODEL):
    """验证API Key是否有效"""
    if not api_key:
        return {"valid": False, "message": "请提供API Key"}
    
    test_url = f"{DEFAULT_BASE_URL}/chat/completions"
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                test_url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": model,
                    "messages": [{"role": "user", "content": "hello"}],
                    "max_tokens": 10
                }
            )
        
        if response.status_code == 200:
            return {"valid": True, "message": "API Key有效"}
        elif response.status_code == 401:
            return {"valid": False, "message": "API Key无效或已过期"}
        elif response.status_code == 402:
            return {"valid": False, "message": "账户余额不足"}
        else:
            return {"valid": False, "message": f"验证失败: HTTP {response.status_code}"}
    
    except httpx.RequestError as e:
        return {"valid": False, "message": f"网络错误: {str(e)}"}
    except Exception as e:
        return {"valid": False, "message": f"验证失败: {str(e)}"}


@app.get("/api/agent/health")
def agent_health():
    """检查Agent健康状态"""
    if not HAS_PANGU_AGENT:
        return {"status": "unavailable", "reason": "PanguAgent模块未加载"}
    
    try:
        agent = get_agent()
        modules = {
            "writing": "loaded",
            "analysis": "loaded",
            "creative": "loaded",
            "optimization": "loaded",
            "memory": "loaded",
            "resource": "loaded",
            "character": "loaded",
            "worldview": "loaded",
        }
        if agent.imitation:
            modules["imitation"] = "loaded"
            modules["book_count"] = len(agent.imitation.matcher.profiles)
        else:
            modules["imitation"] = "not_loaded"
        
        return {
            "status": "healthy",
            "modules": modules,
            "version": "v3.1",
        }
    except Exception as e:
        return {"status": "unhealthy", "reason": str(e)}


class ImitateRequest(BaseModel):
    book_title: str
    text: str = ""
    task: str = "write"


class SimilarBooksRequest(BaseModel):
    text: str = ""
    genre: str = ""
    top_k: int = 5


class StyleProfileRequest(BaseModel):
    book_title: str


@app.get("/api/agent/imitation/books")
def get_imitation_books():
    """获取所有可仿写的书籍列表"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        if not agent.imitation:
            raise HTTPException(status_code=500, detail="仿写引擎未加载")
        
        books = agent.imitation.get_all_books()
        genres = agent.imitation.get_genres()
        
        return {
            "success": True,
            "books": books,
            "genres": genres,
            "total": len(books),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取书籍列表失败: {str(e)}")


@app.post("/api/agent/imitation/find-similar")
def find_similar_books(request: SimilarBooksRequest):
    """找到与文本风格相似的书籍"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        if not agent.imitation:
            raise HTTPException(status_code=500, detail="仿写引擎未加载")
        
        result = agent._execute_find_similar_books({
            "text": request.text,
            "genre": request.genre,
            "top_k": request.top_k,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"查找相似书籍失败: {str(e)}")


@app.post("/api/agent/imitation/style-profile")
def get_style_profile(request: StyleProfileRequest):
    """获取指定书籍的风格档案"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        if not agent.imitation:
            raise HTTPException(status_code=500, detail="仿写引擎未加载")
        
        result = agent._execute_get_style_profile({
            "book_title": request.book_title,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取风格档案失败: {str(e)}")


@app.post("/api/agent/imitation/write")
def imitate_writing(request: ImitateRequest):
    """根据参考书籍风格仿写"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        if not agent.imitation:
            raise HTTPException(status_code=500, detail="仿写引擎未加载")
        
        result = agent._execute_imitate_writing({
            "book_title": request.book_title,
            "text": request.text,
            "task": request.task,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"仿写失败: {str(e)}")


class RagSearchRequest(BaseModel):
    query: str
    project_dir: str = ""
    top_k: int = 5


class QualityCheckRequest(BaseModel):
    text: str
    title: str = ""
    genre: str = ""


class ConsistencyCheckRequest(BaseModel):
    text: str
    project_dir: str


class PipelineRequest(BaseModel):
    project_dir: str
    chapter_num: int = 1
    chapter_task: str = ""
    mode: str = "general"
    platform: str = "qimao"
    quick_mode: bool = True


@app.post("/api/agent/rag/search")
def rag_search(request: RagSearchRequest):
    """RAG知识检索"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        result = agent._execute_rag_search({
            "query": request.query,
            "project_dir": request.project_dir,
            "top_k": request.top_k,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG检索失败: {str(e)}")


@app.post("/api/agent/quality/check")
def quality_check(request: QualityCheckRequest):
    """质量检查"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        result = agent._execute_quality_check({
            "text": request.text,
            "title": request.title,
            "genre": request.genre,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"质量检查失败: {str(e)}")


@app.post("/api/agent/consistency/validate")
def consistency_check(request: ConsistencyCheckRequest):
    """一致性校验"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        result = agent._execute_consistency_check({
            "text": request.text,
            "project_dir": request.project_dir,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"一致性校验失败: {str(e)}")


@app.post("/api/agent/pipeline/run")
def run_pipeline(request: PipelineRequest):
    """运行写作管线"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        result = agent._execute_run_pipeline({
            "project_dir": request.project_dir,
            "chapter_num": request.chapter_num,
            "chapter_task": request.chapter_task,
            "mode": request.mode,
            "platform": request.platform,
            "quick_mode": request.quick_mode,
        })
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"管线运行失败: {str(e)}")


@app.get("/api/agent/models")
def get_models():
    """获取可用模型列表"""
    try:
        from pangu_core.model_router import ModelRouter
        
        router = ModelRouter()
        models = router.get_available_models()
        
        return {
            "success": True,
            "models": models,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "models": [],
        }


@app.get("/api/agent/tasks")
def get_tasks():
    """获取任务列表"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        tasks = []
        for task_id, task in agent._active_tasks.items():
            tasks.append({
                "id": task_id,
                "intent": task.intent.value,
                "description": task.description,
                "status": task.status.value,
                "priority": task.priority,
            })
        
        return {
            "success": True,
            "tasks": tasks,
            "count": len(tasks),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取任务列表失败: {str(e)}")


@app.get("/api/agent/memory/stats")
def get_memory_stats():
    """获取记忆统计信息"""
    if not HAS_PANGU_AGENT:
        raise HTTPException(status_code=500, detail="PanguAgent模块未加载")
    
    try:
        agent = get_agent()
        stats = agent.memory.get_memory_stats("")
        
        return {
            "success": True,
            "stats": stats,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取记忆统计失败: {str(e)}")


# ===================== AgentOrchestrator API =====================

@app.post("/api/agent/orchestrate")
def agent_orchestrate(message: Dict[str, Any]):
    """AgentOrchestrator 多Agent协作入口"""
    if not HAS_ORCHESTRATOR:
        raise HTTPException(status_code=500, detail="AgentOrchestrator模块未加载")
    
    try:
        orchestrator = get_orchestrator()
        user_input = message.get("message", "")
        agent_type = message.get("agent_type", "")
        context = message.get("context", {})
        
        # ===== 自动注入默认project_dir =====
        if "project_dir" not in context or not context["project_dir"]:
            context["project_dir"] = str(PROJECTS_DIR / "default")
        if "genre" not in context:
            context["genre"] = "玄幻"
        if "chapter_num" not in context:
            context["chapter_num"] = 1
        if "mode" not in context:
            context["mode"] = "玄幻"
        
        if agent_type:
            # 指定Agent类型路由
            agent = orchestrator.get_agent(AgentType(agent_type))
            result = agent.run(user_input, context)
        else:
            # 自动路由
            result = orchestrator.route(user_input, context)
        
        return {
            "success": result.success,
            "content": result.content,
            "data": result.data,
            "error": result.error,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"无效的Agent类型: {str(e)}")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AgentOrchestrator执行失败: {str(e)}")


@app.post("/api/agent/orchestrate/stream")
async def agent_orchestrate_stream(message: Dict[str, Any]):
    """AgentOrchestrator SSE流式协作"""
    if not HAS_ORCHESTRATOR:
        raise HTTPException(status_code=500, detail="AgentOrchestrator模块未加载")
    
    from fastapi.responses import StreamingResponse
    import asyncio
    
    async def generate():
        try:
            orchestrator = get_orchestrator()
            user_input = message.get("message", "")
            context = message.get("context", {})
            result = orchestrator.route(user_input, context)
            
            if result.success and result.content:
                chunk_size = 50
                content = result.content
                for i in range(0, len(content), chunk_size):
                    chunk = content[i:i+chunk_size]
                    yield f"data: {json.dumps({'type': 'chunk', 'content': chunk}, ensure_ascii=False)}\n\n"
                    await asyncio.sleep(0.02)
                
                yield f"data: {json.dumps({'type': 'done', 'data': result.data}, ensure_ascii=False)}\n\n"
            else:
                yield f"data: {json.dumps({'type': 'error', 'error': result.error}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)}, ensure_ascii=False)}\n\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")


# ===================== AgentDashboard 兼容端点 =====================

@app.post("/api/agent")
def agent_dashboard(message: Dict[str, Any]):
    """AgentDashboard面板入口 - 支持5Agent选择+写作"""
    user_input = message.get("message", "")
    agent_type = message.get("agent_type", "")
    genre = message.get("genre", "玄幻")
    platform = message.get("platform", "")
    chapter_count = message.get("chapter_count", 1)
    target_words = message.get("target_words", 3000)
    context = message.get("context", {})
    
    # 如果有AgentOrchestrator，优先使用它
    if HAS_ORCHESTRATOR:
        try:
            orchestrator = get_orchestrator()
            orch_context = context.copy()
            orch_context["genre"] = genre
            orch_context["platform"] = platform
            orch_context["chapter_count"] = chapter_count
            orch_context["target_words"] = target_words
            
            if agent_type:
                try:
                    agent = orchestrator.get_agent(AgentType(agent_type))
                    result = agent.run(user_input, orch_context)
                except (ValueError, KeyError):
                    result = orchestrator.route(user_input, orch_context)
            else:
                result = orchestrator.route(user_input, orch_context)
            
            return {
                "success": result.success,
                "content": result.content,
                "data": result.data,
                "error": result.error,
                "agent_type": agent_type,
            }
        except Exception as e:
            print(f"[AgentDashboard] Orchestrator fallback, error: {e}")
    
    # 降级到PanguAgent v3.1
    if HAS_PANGU_AGENT:
        try:
            agent = get_agent()
            full_prompt = f"题材: {genre}\n"
            if platform:
                full_prompt += f"目标平台: {platform}\n"
            full_prompt += f"章节数: {chapter_count}\n"
            full_prompt += f"目标字数: {target_words}\n\n"
            full_prompt += user_input
            
            if agent_type == "architect":
                result = agent.brainstorm(full_prompt, context)
            elif agent_type == "scribe":
                result = agent.write(full_prompt, None, context)
            elif agent_type == "editor":
                result = agent.analyze(full_prompt, context)
            elif agent_type == "guardian":
                result = agent.analyze(full_prompt, context)
            elif agent_type == "curator":
                result = agent.brainstorm(full_prompt, context)
            else:
                result = agent.chat(full_prompt, context)
            
            return {
                "success": result.get("success", True),
                "content": result.get("content", result.get("response", "")),
                "data": result.get("data", {}),
                "error": result.get("error", ""),
                "agent_type": agent_type,
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Agent执行失败: {str(e)}")
    
    raise HTTPException(status_code=500, detail="无可用Agent模块")


# ===================== 统一API网关 v2 =====================

@app.post("/api/v2/agent/query")
async def unified_agent_query(message: Dict[str, Any]):
    """统一API网关入口 - 自动注入宪法+路由"""
    if not HAS_UNIFIED_GATEWAY:
        raise HTTPException(status_code=500, detail="UnifiedAPIGateway模块未加载")
    
    try:
        gateway = get_gateway()
        task_type = message.get("task_type", "chat")
        project_id = message.get("project_id", "")
        project_dir = message.get("project_dir", "")
        payload = message.get("payload", {})
        ctx = message.get("context", {})
        
        request = APIRequest(
            task_type=task_type,
            project_id=project_id,
            project_dir=project_dir,
            payload=payload,
            context=ctx,
        )
        
        response = gateway.process_request(request)
        
        return response.to_dict()
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"统一网关执行失败: {str(e)}")


@app.post("/api/v2/agent/query/stream")
async def unified_agent_query_stream(message: Dict[str, Any]):
    """统一API网关 SSE流式"""
    if not HAS_UNIFIED_GATEWAY:
        raise HTTPException(status_code=500, detail="UnifiedAPIGateway模块未加载")
    
    from fastapi.responses import StreamingResponse
    
    async def generate():
        try:
            gateway = get_gateway()
            task_type = message.get("task_type", "chat")
            project_id = message.get("project_id", "")
            project_dir = message.get("project_dir", "")
            payload = message.get("payload", {})
            ctx = message.get("context", {})
            
            request = APIRequest(
                task_type=task_type,
                project_id=project_id,
                project_dir=project_dir,
                payload=payload,
                context=ctx,
            )
            
            async for chunk in gateway.process_request_stream(request):
                yield f"data: {json.dumps({'type': 'chunk', 'content': chunk}, ensure_ascii=False)}\n\n"
            
            yield f"data: {json.dumps({'type': 'done'}, ensure_ascii=False)}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)}, ensure_ascii=False)}\n\n"
    
    return StreamingResponse(generate(), media_type="text/event-stream")


# ===== 补充CRUD端点 =====

@app.get("/api/agent/agents")
def get_agents_list():
    """获取Agent列表"""
    agents = [
        {"id": "scribe", "name": "写作助手", "role": "Prose Craftsman", "description": "深POV写作、对话创作、感官描写"},
        {"id": "editor", "name": "编辑助手", "role": "Quality Guardian", "description": "文本润色、风格优化、结构精修"},
        {"id": "architect", "name": "架构助手", "role": "Story Architect", "description": "大纲设计、世界观构建、情节编排"},
        {"id": "guardian", "name": "质检助手", "role": "Consistency Guardian", "description": "一致性检查、人设验证、逻辑审查"},
        {"id": "curator", "name": "风格助手", "role": "Style Curator", "description": "风格档案、文风匹配、风格指纹"},
    ]
    return {"success": True, "agents": agents}


@app.post("/api/resources/projects")
def create_project(request: Dict[str, Any]):
    """创建新项目"""
    project_name = request.get("name", "new_project")
    project_dir = PROJECTS_DIR / project_name
    project_dir.mkdir(parents=True, exist_ok=True)
    default_state = {
        "project_info": {
            "title": request.get("title", project_name),
            "genre": request.get("genre", "玄幻"),
            "platform": request.get("platform", "qimao"),
            "total_chapters": 60,
            "current_chapter": 1,
        },
        "characters": request.get("characters", []),
        "locations": request.get("locations", []),
        "progress": {"total_words": 0, "current_chapter": 1},
    }
    with open(project_dir / "state.json", "w", encoding="utf-8") as f:
        json.dump(default_state, f, ensure_ascii=False, indent=2)
    return {"success": True, "project": {"name": project_name, "dir": str(project_dir)}}


@app.get("/api/resources/projects/{project_id}/chapters")
def get_chapters(project_id: str):
    """获取项目章节列表"""
    project_dir = PROJECTS_DIR / project_id
    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="项目不存在")
    chapters = []
    state_file = project_dir / "state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            state = json.load(f)
        progress = state.get("progress", {})
        current_ch = progress.get("current_chapter", 0)
        for i in range(1, current_ch + 1):
            ch_file = project_dir / f"chapter_{i}.txt"
            if ch_file.exists():
                content = ch_file.read_text(encoding="utf-8")
                chapters.append({
                    "id": i, "num": i, "title": f"第{i}章",
                    "content_preview": content[:200], "word_count": len(content),
                })
    return {"success": True, "chapters": chapters}


@app.post("/api/resources/projects/{project_id}/chapters")
def create_chapter(project_id: str, request: Dict[str, Any]):
    """创建/保存章节"""
    project_dir = PROJECTS_DIR / project_id
    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="项目不存在")
    chapter_num = request.get("num", request.get("chapter_num", 1))
    title = request.get("title", f"第{chapter_num}章")
    content = request.get("content", "")
    ch_file = project_dir / f"chapter_{chapter_num}.txt"
    ch_file.write_text(content, encoding="utf-8")
    # 更新state.json
    state_file = project_dir / "state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            state = json.load(f)
        state.setdefault("progress", {})["current_chapter"] = max(
            state.get("progress", {}).get("current_chapter", 0), chapter_num)
        state["progress"]["total_words"] = state["progress"].get("total_words", 0) + len(content)
        with open(state_file, "w", encoding="utf-8") as f:
            json.dump(state, f, ensure_ascii=False, indent=2)
    return {"success": True, "chapter": {"id": chapter_num, "title": title, "word_count": len(content)}}


@app.get("/api/resources/projects/{project_id}/chapters/{chapter_id}")
def get_chapter_detail(project_id: str, chapter_id: str):
    """获取章节详情"""
    project_dir = PROJECTS_DIR / project_id
    ch_file = project_dir / f"chapter_{chapter_id}.txt"
    if not ch_file.exists():
        raise HTTPException(status_code=404, detail="章节不存在")
    content = ch_file.read_text(encoding="utf-8")
    return {"success": True, "chapter": {"id": chapter_id, "content": content, "word_count": len(content)}}


@app.put("/api/resources/projects/{project_id}/chapters/{chapter_id}")
def update_chapter(project_id: str, chapter_id: str, request: Dict[str, Any]):
    """更新章节"""
    project_dir = PROJECTS_DIR / project_id
    ch_file = project_dir / f"chapter_{chapter_id}.txt"
    content = request.get("content", "")
    ch_file.write_text(content, encoding="utf-8")
    return {"success": True, "chapter": {"id": chapter_id, "word_count": len(content)}}


@app.delete("/api/resources/projects/{project_id}/chapters/{chapter_id}")
def delete_chapter(project_id: str, chapter_id: str):
    """删除章节"""
    project_dir = PROJECTS_DIR / project_id
    ch_file = project_dir / f"chapter_{chapter_id}.txt"
    if ch_file.exists():
        ch_file.unlink()
    return {"success": True}


@app.get("/api/resources/projects/{project_id}/characters")
def get_characters(project_id: str):
    """获取项目角色列表"""
    project_dir = PROJECTS_DIR / project_id
    state_file = project_dir / "state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            state = json.load(f)
        chars = state.get("characters", [])
        # 兼容 Pipeline 的 dict 格式: {"protagonist": {}, "key_characters": [...]}
        if isinstance(chars, dict):
            flat = []
            if chars.get("protagonist"):
                flat.append(chars["protagonist"])
            flat.extend(chars.get("key_characters", []))
            chars = flat
        return {"success": True, "characters": chars}
    return {"success": True, "characters": []}


@app.post("/api/resources/projects/{project_id}/characters")
def create_character(project_id: str, request: Dict[str, Any]):
    """创建角色"""
    project_dir = PROJECTS_DIR / project_id
    state_file = project_dir / "state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            state = json.load(f)
    else:
        state = {"characters": [], "project_info": {}}
    chars = state.get("characters", [])
    if isinstance(chars, dict):
        # Pipeline格式: {"protagonist": {}, "key_characters": [...]}
        if "key_characters" not in chars:
            chars["key_characters"] = []
        chars["key_characters"].append(request)
    elif isinstance(chars, list):
        chars.append(request)
    else:
        # 兜底：既非 dict 也非 list，重置为 list
        chars = [request]
    state["characters"] = chars
    with open(state_file, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False, indent=2)
    return {"success": True, "character": request}


@app.get("/api/resources/projects/{project_id}/inspirations")
def get_inspirations(project_id: str):
    """获取灵感列表"""
    project_dir = PROJECTS_DIR / project_id
    insp_file = project_dir / "inspirations.json"
    if insp_file.exists():
        with open(insp_file, "r", encoding="utf-8") as f:
            return {"success": True, "inspirations": json.load(f)}
    return {"success": True, "inspirations": []}


@app.post("/api/resources/projects/{project_id}/inspirations")
def create_inspiration(project_id: str, request: Dict[str, Any]):
    """创建灵感"""
    project_dir = PROJECTS_DIR / project_id
    insp_file = project_dir / "inspirations.json"
    inspirations = []
    if insp_file.exists():
        with open(insp_file, "r", encoding="utf-8") as f:
            inspirations = json.load(f)
    request["id"] = len(inspirations) + 1
    inspirations.append(request)
    with open(insp_file, "w", encoding="utf-8") as f:
        json.dump(inspirations, f, ensure_ascii=False, indent=2)
    return {"success": True, "inspiration": request}


@app.get("/api/resources/projects/{project_id}/stats")
def get_project_stats(project_id: str):
    """获取项目统计"""
    project_dir = PROJECTS_DIR / project_id
    state_file = project_dir / "state.json"
    if state_file.exists():
        with open(state_file, "r", encoding="utf-8") as f:
            state = json.load(f)
        progress = state.get("progress", {})
        return {
            "success": True,
            "stats": {
                "total_words": progress.get("total_words", 0),
                "current_chapter": progress.get("current_chapter", 0),
                "chapters_written": progress.get("chapters_written", 0),
                "character_count": len(state.get("characters", [])),
            }
        }
    return {"success": True, "stats": {"total_words": 0, "current_chapter": 0, "chapters_written": 0, "character_count": 0}}


# ============ 🆕 结构化工具系统端点 ============

class ToolListItem(BaseModel):
    name: str
    description: str
    category: str
    permission: str

class ToolExecuteRequest(BaseModel):
    arguments: Dict[str, Any] = {}

class ToolExecuteResponse(BaseModel):
    success: bool
    result: Dict[str, Any] = {}
    error: str = ""
    tool_name: str = ""
    execution_time_ms: int = 0


@app.get("/api/tools", response_model=List[ToolListItem])
async def list_tools():
    """列出所有可用的结构化工具"""
    if not HAS_TOOLS or not TOOL_REGISTRY:
        return []
    
    tools = []
    for name in TOOL_REGISTRY.list_all():
        tool = TOOL_REGISTRY.get(name)
        if tool:
            tools.append(ToolListItem(
                name=tool.name,
                description=tool.description,
                category=tool.category,
                permission=tool.permission.value,
            ))
    return tools


@app.post("/api/tools/{tool_name}", response_model=ToolExecuteResponse)
async def execute_tool(tool_name: str, req: ToolExecuteRequest):
    """执行指定的结构化工具"""
    import time
    start = time.time()
    
    if not HAS_TOOLS or not TOOL_REGISTRY:
        return ToolExecuteResponse(
            success=False,
            error="工具系统未加载",
            tool_name=tool_name,
        )
    
    tool = TOOL_REGISTRY.get(tool_name)
    if not tool:
        return ToolExecuteResponse(
            success=False,
            error=f"工具 '{tool_name}' 不存在。可用: {', '.join(TOOL_REGISTRY.list_all())}",
            tool_name=tool_name,
        )
    
    # 护栏检查 (输入)
    if HAS_GUARDRAILS and GUARDRAIL_CHAIN:
        try:
            input_check = await GUARDRAIL_CHAIN.check_input(json.dumps(req.arguments))
            if input_check.action.value == "block":
                return ToolExecuteResponse(
                    success=False,
                    error=f"输入被护栏拦截: {input_check.reason}",
                    tool_name=tool_name,
                )
        except Exception:
            pass  # 护栏失败不阻止执行
    
    try:
        import asyncio
        # 执行工具
        result = await tool.execute(**req.arguments)
        elapsed = int((time.time() - start) * 1000)
        
        # 确保结果是可序列化的
        if not isinstance(result, dict):
            result = {"output": str(result)}
        
        return ToolExecuteResponse(
            success=True,
            result=result,
            tool_name=tool_name,
            execution_time_ms=elapsed,
        )
    except Exception as e:
        elapsed = int((time.time() - start) * 1000)
        return ToolExecuteResponse(
            success=False,
            error=str(e),
            tool_name=tool_name,
            execution_time_ms=elapsed,
        )


@app.get("/api/tools/categories")
async def list_tool_categories():
    """列出工具类别"""
    if not HAS_TOOLS or not TOOL_REGISTRY:
        return []
    return TOOL_REGISTRY.categories


# ============ 健康检查 ============
@app.get("/api/health")
async def health_check():
    """通用健康检查端点，返回各模块加载状态 + 降级追踪"""
    import platform

    # 降级追踪状态（阶段2.1：降级可观测化）
    degradation_status = None
    try:
        from pangu_core.degradation_tracker import get_degradation_tracker
        tracker = get_degradation_tracker()
        healthy, msg, details = tracker.health_status()
        degradation_status = {
            "healthy": healthy,
            "message": msg,
            "total_degradations": details.get("total_degradations", 0),
            "layers_affected": details.get("layers_affected", []),
            "components_affected": details.get("components_affected", []),
            "recent_events": [
                e.to_dict() for e in tracker.get_recent(5)
            ] if tracker.has_degradations() else [],
        }
    except Exception as e:
        degradation_status = {
            "healthy": True,
            "message": f"DegradationTracker 不可用: {e}",
            "total_degradations": -1,
        }

    return {
        "status": "degraded" if (
            degradation_status and not degradation_status.get("healthy", True)
        ) else "ok",
        "service": "盘古画布 AI 代理服务",
        "version": "2.0.0",
        "python": platform.python_version(),
        "modules": {
            "pangu_core": HAS_PANGU_CORE,
            "book_importer": HAS_BOOK_IMPORTER,
            "tools": HAS_TOOLS,
            "guardrails": HAS_GUARDRAILS,
        },
        "demo_mode": DEMO_MODE,
        "degradation": degradation_status,
    }


# ============ 启动 ============
if __name__ == "__main__":
    import argparse
    import uvicorn
    
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8005, help="Server port")
    args = parser.parse_args()
    
    uvicorn.run(app, host="0.0.0.0", port=args.port)
