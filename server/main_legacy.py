"""
⚠️  DEPRECATED (2026-07-04): 此文件已废弃，不再维护。
    所有功能已迁移到 main.py（端口 8005）。
    独有功能（FingerprintLearner、TemplateBridge、intrigue_engine）
    如仍需使用请迁移到 main.py。
    此文件将在下一版本中删除。
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict
import os
import json
import httpx
from dotenv import load_dotenv
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PANGU_ROOT = PROJECT_ROOT.parent
load_dotenv(PROJECT_ROOT / ".env")

import sys
sys.path.insert(0, str(PANGU_ROOT / "knowledge"))
sys.path.insert(0, str(PANGU_ROOT))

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

app = FastAPI(title="盘古画布 AI 代理服务")

# 允许前端跨域访问
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "http://localhost:8081", "http://localhost:8082", "http://localhost:5173"],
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


@app.get("/")
def root():
    return {"message": "盘古画布 AI 代理服务运行中"}


@app.get("/api/models")
def get_models():
    """获取可用模型列表"""
    return {"models": AVAILABLE_MODELS}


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
def list_style_books():
    """获取所有参考书籍列表"""
    try:
        importer = BookImporter()
        books = importer.db.list_books(only_reference=True)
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
    title: str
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
        cursor.execute('''
            INSERT INTO projects (title, genre, mode, description, reference_book_id)
            VALUES (?, ?, ?, ?, ?)
        ''', (req.title, req.genre, req.mode, req.description, req.reference_book_id))
        project_id = cursor.lastrowid
        conn.commit()
        conn.close()
        return {"id": project_id, "title": req.title}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== Pipeline API（五车间流水线） =====================

try:
    from pangu_core.prompt_builder import PromptBuilder
    from pangu_core.pipeline import PipelineContext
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
    characters: list = []
    locations: list = []
    previous_chapters: list = []
    reference_book_id: Optional[int] = None
    canvas_nodes: Optional[dict] = None  # 画布上下文（大纲/角色/场景/Codex）
    continuity_context: Optional[dict] = None  # Continuity Engine：前章衔接 + 活跃角色追踪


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

        mode_rule = f"【{req.mode}模式】节奏紧凑，每章都有钩子"
        platform_rule_map = {
            "qimao": "【七猫】开头要有悬念，结尾留钩子",
            "qidian": "【起点】设定详实，节奏可稍慢",
            "fanqie": "【番茄】节奏极快，爽点密集",
        }
        platform_rule = platform_rule_map.get(req.platform, "【通用】节奏紧凑")

        ctx = PipelineContext(data={
            "chapter_num": req.chapter_num,
            "chapter_task": req.chapter_task,
            "mode_name": req.mode,
            "platform_name": req.platform,
            "title": req.title,
            "quick_mode": True,
            "mode_rule": mode_rule,
            "platform_rule": platform_rule,
            "context_content": context_content,
            "state": {
                "project_info": {
                    "title": req.title,
                    "genre": req.genre,
                    "platform": req.platform
                },
                "characters": req.characters,
                "locations": req.locations
            }
        })

        pb = PromptBuilder()
        system_msg, user_msg = pb.build_system_and_user(ctx, stage_id=req.stage)

        if DEMO_MODE:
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
                "demo_mode": True
            }
        else:
            api_url = os.getenv("DEEPSEEK_API_URL", "https://api.deepseek.com/v1/chat/completions")
            api_key = os.getenv("DEEPSEEK_API_KEY", "")
            model = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")
            
            if not api_key:
                raise HTTPException(status_code=500, detail="未配置API密钥，请设置DEEPSEEK_API_KEY")
            
            headers = {
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            }
            payload = {
                "model": model,
                "messages": [
                    {"role": "system", "content": system_msg},
                    {"role": "user", "content": user_msg}
                ],
                "temperature": 0.8,
                "max_tokens": 4000
            }
            
            try:
                response = httpx.post(api_url, json=payload, headers=headers, timeout=120.0)
                response.raise_for_status()
                result = response.json()
                content = result["choices"][0]["message"]["content"]
                
                return {
                    "success": True,
                    "stage": req.stage,
                    "system_prompt": system_msg,
                    "user_prompt": user_msg,
                    "content": content,
                    "word_count": len(content),
                    "demo_mode": False
                }
            except Exception as e:
                raise HTTPException(status_code=502, detail=f"AI调用失败: {str(e)}")

    except HTTPException:
        raise
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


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
def get_project_stats(project_id: int):
    """聚合项目统计数据（章节/角色/草稿/字数）"""
    import glob as glob_lib
    try:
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


# ===================== P0 引擎唤醒: 质量评审 =====================

class QualityJudgeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 60
    platform: str = "qimao"
    outline_task: str = ""
    genre: str = ""
    previous_summary: str = ""

@app.post("/api/engine/quality/judge")
def engine_quality_judge(req: QualityJudgeRequest):
    """盘古质量评审引擎 — 9维度评分+黑名单+平台硬门"""
    try:
        from pangu_core.quality_judge import QualityJudge, cross_verify
        judge = QualityJudge(platform=req.platform)
        result = judge.evaluate(
            chapter_text=req.text,
            chapter_num=req.chapter_num,
            total_chapters=req.total_chapters,
            outline_task=req.outline_task,
            genre=req.genre,
            previous_summary=req.previous_summary,
        )
        cross = cross_verify(result)
        return {
            "chapter": result.chapter,
            "overall": result.overall,
            "recommendation": result.recommendation,
            "gate_action": result.gate_action,
            "scores": {k: v for k, v in result.scores.items()},
            "issues": result.issues,
            "strengths": result.strengths,
            "blacklist_stats": result.blacklist_stats,
            "style_indicators": result.style_indicators,
            "platform_gate_results": result.platform_gate_results,
            "risk_flags": result.risk_flags,
            "required_fixes": result.required_fixes,
            "foreshadowing_status": result.foreshadowing_status,
            "cross_verify": cross,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P0 引擎唤醒: W2 题材增强 =====================

@app.get("/api/engine/w2/genres")
def engine_w2_genres():
    """获取所有可用题材及基因配置"""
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


class W2EnhanceRequest(BaseModel):
    genre: str = "都市情感"
    chapter_num: int = 1
    chapter_task: str = ""
    protagonist: str = "主角"
    platform: str = "qimao"
    total_chapters: int = 60
    previous_hooks: Optional[List[str]] = None
    villain_layer: str = ""

@app.post("/api/engine/w2/enhance")
def engine_w2_enhance(req: W2EnhanceRequest):
    """构建增强版W2初稿prompt — 融合13题材基因+5钩子+4层反派+节奏曲线"""
    try:
        from pangu_core.w2_enhancer import build_enhanced_w2_prompt, get_villain_for_stage, get_hook_for_chapter
        prompt = build_enhanced_w2_prompt(
            genre=req.genre,
            chapter_num=req.chapter_num,
            chapter_task=req.chapter_task,
            protagonist=req.protagonist,
            platform=req.platform,
            previous_hooks_used=req.previous_hooks,
            villain_layer=req.villain_layer,
            total_chapters=req.total_chapters,
        )
        villain_info = get_villain_for_stage(req.genre, req.chapter_num / max(req.total_chapters, 1))
        hook = get_hook_for_chapter(req.genre, req.chapter_num, req.previous_hooks)

        def _phase_name(cn, tot):
            p = cn / max(tot, 1)
            if p <= 0.15: return "起势段"
            elif p <= 0.45: return "攀升段"
            elif p <= 0.80: return "风暴段"
            return "决战段"

        return {
            "prompt": prompt,
            "meta": {
                "genre": req.genre,
                "chapter": req.chapter_num,
                "phase": _phase_name(req.chapter_num, req.total_chapters),
                "recommended_hook": hook,
                "recommended_villain": villain_info,
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P0 引擎唤醒: 中文校对 =====================

class ProofreadRequest(BaseModel):
    text: str
    use_ai: bool = False
    check_typos: bool = True
    check_de: bool = True
    check_numbers: bool = True

@app.post("/api/engine/proofread")
def engine_proofread(req: ProofreadRequest):
    """中文校对 — 的地得/错别字/数字规范/标点"""
    try:
        from pangu_core.proofreader import proofread
        corrected, report = proofread(
            text=req.text,
            use_ai=req.use_ai,
            check_typos=req.check_typos,
            check_de=req.check_de,
            check_numbers=req.check_numbers,
        )
        return {
            "original": req.text,
            "corrected": corrected,
            "unchanged": (corrected == req.text),
            "total_fixes": report["total_fixes"],
            "report": report,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P1 引擎唤醒: 角色描写增强 =====================

class CharacterItem(BaseModel):
    name: str = ""
    trait: str = ""

class CharacterEnhanceRequest(BaseModel):
    characters: List[CharacterItem] = []
    chapter_context: str = ""

@app.get("/api/engine/character/sensory")
def engine_character_sensory():
    """获取五感描写词库 + 性格外化模板 + 出场模板"""
    try:
        from pangu_core.character_enhancer import (
            SENSORY_WORDS, PERSONALITY_TO_DESCRIPTION,
            CHARACTER_ENTRANCE_TEMPLATES, get_character_description_rules
        )
        return {
            "sensory_words": SENSORY_WORDS,
            "personality_descriptions": {
                k: {"actions": v.get("习惯动作", []), "env_details": v.get("环境细节", []),
                    "conflict": v.get("冲突表现", []), "voice": v.get("声音", []),
                    "physical": v.get("体感", []), "thinking": v.get("思维外化", [])}
                for k, v in PERSONALITY_TO_DESCRIPTION.items()
            },
            "entrance_templates": CHARACTER_ENTRANCE_TEMPLATES,
            "rules": get_character_description_rules(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/engine/character/enhance")
def engine_character_enhance(req: CharacterEnhanceRequest):
    """生成人物描写增强Prompt — 五感叠加+性格外化+出场模板"""
    try:
        from pangu_core.character_enhancer import build_character_enhancement_prompt, get_character_description_rules
        import random

        # Pydantic models -> dicts for engine
        char_dicts = [{"name": c.name, "trait": c.trait} for c in req.characters]
        prompt = build_character_enhancement_prompt(char_dicts)
        rules = get_character_description_rules()

        # 为每个角色匹配性格对应的具体描写建议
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

            # 随机感官锚点
            suggestion["sensory_anchors"] = {
                "视觉": random.choice(SENSORY_WORDS["视觉"]["细节"]),
                "触觉": random.choice(SENSORY_WORDS["触觉"]["动作触感"]),
                "听觉": random.choice(SENSORY_WORDS["听觉"]["声音质感"]),
                "嗅觉": random.choice(SENSORY_WORDS["嗅觉"]["气味"]),
            }
            character_suggestions.append(suggestion)

        return {
            "prompt": prompt,
            "rules": rules,
            "character_suggestions": character_suggestions,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P1 引擎唤醒: 一致性图谱 =====================

class ConsistencyCheckRequest(BaseModel):
    entities: List[dict] = []        # [{name, category, properties, first_seen, last_seen, status}]
    relations: List[dict] = []       # [{source, target, type, chapter}]
    plot_arcs: List[dict] = []       # [{id, description, planted, resolved, status, entities}]
    current_chapter: int = 1

@app.post("/api/engine/consistency/check")
def engine_consistency_check(req: ConsistencyCheckRequest):
    """一致性检查 — 实体冲突/关系矛盾/伏笔遗漏/角色失踪"""
    try:
        from pangu_core.consistency_graph import ConsistencyGraph
        cg = ConsistencyGraph()

        # 加载实体
        for e in req.entities:
            cg.add_entity(
                name=e.get("name", ""),
                category=e.get("category", "character"),
                properties=e.get("properties", {}),
                chapter=e.get("first_seen", 1),
            )
            # 恢复last_seen
            if e.get("name") in cg.entities:
                cg.entities[e["name"]].last_seen_chapter = e.get("last_seen", 1)
                cg.entities[e["name"]].status = e.get("status", "active")

        # 加载关系
        for r in req.relations:
            cg.add_relation(
                source=r.get("source", ""),
                target=r.get("target", ""),
                relation_type=r.get("type", r.get("relation_type", "")),
                chapter=r.get("chapter", r.get("established_chapter", 1)),
            )

        # 加载伏笔
        for arc in req.plot_arcs:
            arc_id = arc.get("id", "")
            cg.add_plot_arc(
                arc_id=arc_id,
                description=arc.get("description", ""),
                chapter=arc.get("planted", arc.get("planted_chapter", 1)),
                entities=arc.get("entities", arc.get("related_entities", [])),
            )
            if arc.get("status") == "resolved":
                cg.resolve_arc(arc_id, arc.get("resolved", arc.get("resolved_chapter", 1)))

        # 执行检查
        issues = cg.check_consistency(current_chapter=req.current_chapter)
        summary = cg.summary()

        issue_list = []
        for iss in issues:
            issue_list.append({
                "type": iss.issue_type,
                "severity": iss.severity,
                "description": iss.description,
                "chapter": iss.chapter,
                "entities": iss.entities,
                "suggestion": iss.suggestion,
            })

        # 统计分析
        sev_counts = {"error": 0, "warning": 0, "info": 0}
        type_counts = {}
        for iss in issues:
            sev_counts[iss.issue_type if iss.issue_type in sev_counts else iss.severity] = \
                sev_counts.get(iss.issue_type if iss.issue_type in sev_counts else iss.severity, 0) + 1
            type_counts[iss.issue_type] = type_counts.get(iss.issue_type, 0) + 1
        # 修正: 按severity统计
        sev_counts = {"error": 0, "warning": 0, "info": 0}
        for iss in issues:
            sev_counts[iss.severity] = sev_counts.get(iss.severity, 0) + 1

        return {
            "summary": summary,
            "total_issues": len(issues),
            "severity_counts": sev_counts,
            "type_counts": type_counts,
            "issues": issue_list,
            "state": cg.export_state(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P1 引擎唤醒: 品味规则 =====================

@app.get("/api/engine/taste/rules")
def engine_taste_rules():
    """获取品味规则 — 通用/小说/对话/动作四类"""
    try:
        from pangu_core.taste_rules import (
            TASTE_RULES, FICTION_TASTE, DIALOGUE_TASTE, ACTION_TASTE,
            get_taste_injection
        )
        return {
            "general": TASTE_RULES,
            "fiction": FICTION_TASTE,
            "dialogue": DIALOGUE_TASTE,
            "action": ACTION_TASTE,
            "combined": get_taste_injection("fiction"),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class TasteScoreRequest(BaseModel):
    text: str

@app.post("/api/engine/taste/score")
def engine_taste_score(req: TasteScoreRequest):
    """评估文本品味分数 — 检查对话标签/形容词/套路词"""
    try:
        from pangu_core.taste_rules import estimate_taste_score
        result = estimate_taste_score(req.text)
        # 附加品味建议
        from pangu_core.taste_rules import TASTE_RULES, FICTION_TASTE
        suggestions = []
        score = result["score"]
        if score >= 90:
            suggestions = ["文笔流畅，品味在线"]
        elif score >= 70:
            suggestions = TASTE_RULES[:3]
        else:
            suggestions = TASTE_RULES[:5]

        return {
            "score": result["score"],
            "issues": result["issues"],
            "suggestions": suggestions,
            "word_count": len(req.text),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P2 引擎唤醒: 术语一致性 =====================

# 全局术语检查器实例（服务生命周期）
_terminology_checker = None
def _get_terminology_checker():
    global _terminology_checker
    if _terminology_checker is None:
        from pangu_core.terminology_checker import TerminologyChecker
        _terminology_checker = TerminologyChecker()
    return _terminology_checker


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

@app.post("/api/engine/terminology/register")
def engine_terminology_register(req: TermRegisterRequest):
    """注册术语 — 手动添加 + 可选自动提取"""
    try:
        tc = _get_terminology_checker()
        registered = []
        auto_matches = []

        # 手动注册
        if req.terms:
            term_dicts = [{"name": t.name, "category": t.category,
                          "aliases": t.aliases, "description": t.description}
                         for t in req.terms]
            tc.register_batch(term_dicts)
            registered = [t.name for t in req.terms]

        # 自动提取
        if req.auto_extract and req.text:
            auto_matches = tc.auto_extract_names(req.text, req.chapter_num)

        return {
            "registered": registered,
            "auto_extracted": auto_matches,
            "stats": tc.stats(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/engine/terminology/check")
def engine_terminology_check(req: TermCheckRequest):
    """检查文本术语一致性"""
    try:
        tc = _get_terminology_checker()
        issues = tc.check(req.text, req.chapter_num)

        issue_list = []
        for iss in issues:
            issue_list.append({
                "chapter": iss.chapter,
                "term": iss.term,
                "canonical": iss.canonical,
                "position": iss.position,
                "context": iss.context,
                "severity": iss.severity,
                "suggestion": iss.suggestion,
            })

        return {
            "issues": issue_list,
            "total_issues": len(issues),
            "stats": tc.stats(),
            "dict": tc.export_dict(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/engine/terminology/dict")
def engine_terminology_dict():
    """获取术语字典"""
    try:
        tc = _get_terminology_checker()
        return {
            "dict_markdown": tc.export_dict(),
            "dict_json": json.loads(tc.export_json()),
            "stats": tc.stats(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/engine/terminology/reset")
def engine_terminology_reset():
    """重置术语检查器"""
    try:
        global _terminology_checker
        from pangu_core.terminology_checker import TerminologyChecker
        _terminology_checker = TerminologyChecker()
        return {"status": "reset", "stats": _terminology_checker.stats()}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P2 引擎唤醒: 上下文路由 =====================

class ContextRouteRequest(BaseModel):
    chapter_num: int = 1
    chapter_task: str = ""
    knowledge_pool: Dict[str, Dict[str, str]] = {}
    max_tokens: int = 2000

@app.post("/api/engine/context/route")
def engine_context_route(req: ContextRouteRequest):
    """上下文路由 — 根据章节需求动态选择知识注入"""
    try:
        from pangu_core.context_router import ContextRouter
        router = ContextRouter(max_tokens=req.max_tokens)
        injection = router.route(
            chapter_num=req.chapter_num,
            chapter_task=req.chapter_task,
            knowledge_pool=req.knowledge_pool,
        )
        stats = router.get_stats()
        return {
            "injection": injection,
            "tokens_estimated": len(injection) // 2,
            "stats": stats,
            "budget": req.max_tokens,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ===================== P2 引擎唤醒: Prompt自优化 =====================

# 全局优化器实例
_prompt_optimizer = None
def _get_prompt_optimizer():
    global _prompt_optimizer
    if _prompt_optimizer is None:
        from pangu_core.prompt_optimizer import PromptOptimizer
        _prompt_optimizer = PromptOptimizer()
    return _prompt_optimizer


class PromptOptimizeRequest(BaseModel):
    scores: Dict[str, float] = {}
    current_chapter: int = 1

@app.post("/api/engine/prompt/optimize")
def engine_prompt_optimize(req: PromptOptimizeRequest):
    """根据质量评分生成优化建议"""
    try:
        opt = _get_prompt_optimizer()
        result = opt.optimize(req.scores, req.current_chapter)

        return {
            "low_dimensions": result.low_dimensions,
            "added_constraints": result.added_constraints,
            "removed_constraints": result.removed_constraints,
            "score_trend": result.score_trend,
            "suggestions": result.suggestions,
            "active_constraints": dict(opt.active_constraints),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/engine/prompt/constraints")
def engine_prompt_constraints():
    """获取下章约束文本"""
    try:
        opt = _get_prompt_optimizer()
        constraints = opt.get_next_chapter_constraints()

        from pangu_core.prompt_optimizer import DIMENSION_FIXES, CONSTRAINT_WEIGHTS
        dim_info = {}
        for dim, fixes in DIMENSION_FIXES.items():
            dim_info[dim] = {
                "fixes": fixes["low"],
                "weight": CONSTRAINT_WEIGHTS.get(dim, 1.0),
            }

        return {
            "constraints": constraints,
            "active_constraints": dict(opt.active_constraints),
            "dimensions": dim_info,
            "history_count": len(opt.history),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/engine/prompt/reset")
def engine_prompt_reset():
    """重置优化器"""
    try:
        global _prompt_optimizer
        from pangu_core.prompt_optimizer import PromptOptimizer
        _prompt_optimizer = PromptOptimizer()
        return {"status": "reset"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P3 引擎端点 — narrative_engine (叙事引擎)
# ============================================================================

class NarrativeAnalyzeRequest(BaseModel):
    text: str
    chapter_num: int = 1
    total_chapters: int = 60

@app.post("/api/engine/narrative/analyze")
def engine_narrative_analyze(req: NarrativeAnalyzeRequest):
    """完整叙事分析：实体提取 + 叙事结构 + 角色人格"""
    try:
        from pangu_core.narrative_engine import NarrativeEngine
        engine = NarrativeEngine()
        result = engine.analyze_chapter(req.text, req.chapter_num, req.total_chapters)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class CharacterProfileRequest(BaseModel):
    text: str
    character_name: str = ""

@app.post("/api/engine/narrative/character")
def engine_narrative_character(req: CharacterProfileRequest):
    """单个角色人格分析（大五人格+原型+说话风格）"""
    try:
        from pangu_core.narrative_engine import analyze_character
        profile = analyze_character(req.text, req.character_name)
        return {
            "name": profile.name,
            "big_five": profile.big_five,
            "dominant": profile.dominant_trait,
            "archetype": profile.archetype,
            "speech": profile.speech_style,
            "emotion": profile.emotional_range,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P3 引擎端点 — plot_enhancer (剧情增强器)
# ============================================================================

class TensionRequest(BaseModel):
    text: str

@app.post("/api/engine/plot/tension")
def engine_plot_tension(req: TensionRequest):
    """张力心电图分析"""
    try:
        from pangu_core.plot_enhancer import analyze_tension_ecg
        result = analyze_tension_ecg(req.text)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class ReversalRequest(BaseModel):
    chapter_num: int = 1
    characters: List[str] = []

@app.post("/api/engine/plot/reversal")
def engine_plot_reversal(req: ReversalRequest):
    """生成反转方案（5种类型根据章节位置加权选择）"""
    try:
        from pangu_core.plot_enhancer import generate_reversal
        result = generate_reversal(req.chapter_num, req.characters)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class BranchesRequest(BaseModel):
    plot_summary: str = ""
    characters: List[str] = []

@app.post("/api/engine/plot/branches")
def engine_plot_branches(req: BranchesRequest):
    """三选一分支探索（Tolkien概念）"""
    try:
        from pangu_core.plot_enhancer import explore_alternate_branches
        result = explore_alternate_branches(req.plot_summary, req.characters)
        return {"branches": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P3 引擎端点 — quality_gate (5步门禁系统)
# ============================================================================

class GateRunRequest(BaseModel):
    text: str
    chapter_num: int = 1
    prev_chapters: Dict[int, str] = {}
    world_rules: List[str] = []

@app.post("/api/engine/gate/run")
def engine_gate_run(req: GateRunRequest):
    """执行5步品质门禁：记忆→一致性→风格→校稿→门禁检查"""
    try:
        from pangu_core.quality_gate import QualityGate
        gate = QualityGate()
        result = gate.run_all(
            req.text, req.chapter_num,
            req.prev_chapters or None,
            req.world_rules or None,
        )
        return {
            "passed": result.passed,
            "total_score": round(result.total_score, 1),
            "blocker_count": result.blocker_count,
            "warnings": result.warnings,
            "steps": {
                k: {
                    "passed": v["passed"] if isinstance(v, dict) else False,
                    "score": v.get("score", 0) if isinstance(v, dict) else 0,
                    "issues": v.get("issues", []) if isinstance(v, dict) else [],
                    "blockers": v.get("blockers", 0) if isinstance(v, dict) else 0,
                }
                for k, v in result.step_results.items()
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P3 引擎端点 — audit_engine (26维审计引擎)
# ============================================================================

class AuditDeterministicRequest(BaseModel):
    text: str

@app.post("/api/engine/audit/deterministic")
def engine_audit_deterministic(req: AuditDeterministicRequest):
    """确定性规则审计（维度20-23，零LLM消耗）：段落等长/套话密度/公式化转折/列表结构"""
    try:
        from pangu_core.audit_engine import DeterministicRuleEngine
        engine = DeterministicRuleEngine()
        results = engine.run_all(req.text)
        summary = {
            "dimensions": {
                20: "段落等长",
                21: "套话密度",
                22: "公式化转折",
                23: "列表式结构",
            },
            "results": [],
            "passed": 0,
            "total": len(results),
            "issues": [],
        }
        for r in results:
            dim = r.get("dimension", 0)
            passed = r.get("passed", False)
            summary["results"].append({
                "dimension": dim,
                "name": summary["dimensions"].get(dim, f"维度{dim}"),
                "passed": passed,
                "issues": r.get("issues", []),
                "details": r.get("details", []),
                "ratio": r.get("ratio", 0),
            })
            if passed:
                summary["passed"] += 1
            summary["issues"].extend(r.get("issues", []))
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class AuditFullRequest(BaseModel):
    text: str
    genre: str = "通用"
    chapter_num: int = 1

@app.post("/api/engine/audit/full")
def engine_audit_full(req: AuditFullRequest):
    """完整审计：确定性规则 + 连续性检查 + 题材规则"""
    try:
        from pangu_core.audit_engine import (
            DeterministicRuleEngine, ContinuityEngine,
            AUDIT_DIMENSIONS, GENRE_DIMENSIONS, GENRE_RULES,
            ANTI_AI_RULES,
        )

        # 确定性规则
        det_engine = DeterministicRuleEngine()
        det_results = det_engine.run_all(req.text)

        # 连续性检查
        cont_engine = ContinuityEngine()
        cont_findings = cont_engine.run_all(req.chapter_num, req.text)

        # 题材特定规则
        genre_dims = GENRE_DIMENSIONS.get(req.genre, GENRE_DIMENSIONS["通用"])
        genre_rules = GENRE_RULES.get(req.genre, {})

        return {
            "deterministic": {
                "results": [
                    {
                        "dimension": r.get("dimension", 0),
                        "passed": r.get("passed", False),
                        "issues": r.get("issues", []),
                        "details": r.get("details", []),
                    }
                    for r in det_results
                ],
                "passed": sum(1 for r in det_results if r.get("passed")),
                "total": len(det_results),
            },
            "continuity": {
                "findings": [
                    {
                        "severity": f.severity,
                        "category": f.category,
                        "message": f.message,
                        "suggestion": f.suggestion,
                        "chapter": f.chapter,
                    }
                    for f in cont_findings
                ],
                "total": len(cont_findings),
            },
            "dimensions": {str(d): AUDIT_DIMENSIONS[d] for d in genre_dims},
            "genre_rules": genre_rules,
            "anti_ai_rules": ANTI_AI_RULES,
            "active_dims": genre_dims,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — model_router (模型路由器)
# ============================================================================

class ModelAnalyzeRequest(BaseModel):
    prompt: str
    task_type: str = "chapter"

@app.post("/api/engine/model/analyze")
def engine_model_analyze(req: ModelAnalyzeRequest):
    """分析任务复杂度，推荐最优模型"""
    try:
        from pangu_core.model_router import score_complexity, ModelRouter
        complexity = score_complexity(req.prompt, req.task_type)
        suggestions = {
            "simple": {"model": "deepseek-chat (轻量)", "max_tokens": 2048, "cost": "¥0.001", "适用": "短文本/质检/简单润色"},
            "medium": {"model": "deepseek-chat (标准)", "max_tokens": 4096, "cost": "¥0.005", "适用": "章节写作/角色描写"},
            "complex": {"model": "deepseek-chat (高token)", "max_tokens": 8192, "cost": "¥0.01", "适用": "长篇生成/综合指导"},
        }
        return {
            "complexity": complexity,
            "prompt_length": len(req.prompt),
            "task_type": req.task_type,
            "suggestion": suggestions.get(complexity, suggestions["medium"]),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — token_compressor (Token压缩器)
# ============================================================================

class TokenCompressRequest(BaseModel):
    prompt: str
    level: str = "medium"  # light / medium / aggressive

@app.post("/api/engine/token/compress")
def engine_token_compress(req: TokenCompressRequest):
    """压缩提示词，减少token消耗"""
    try:
        from pangu_core.token_compressor import compress_prompt, estimate_savings
        compressed = compress_prompt(req.prompt, req.level)
        savings = estimate_savings(req.prompt, compressed)
        return {
            "original": req.prompt[:300] + ("..." if len(req.prompt) > 300 else ""),
            "compressed": compressed[:300] + ("..." if len(compressed) > 300 else ""),
            "level": req.level,
            "savings": savings,
            "full_compressed": compressed,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class TokenEstimateRequest(BaseModel):
    text: str

@app.post("/api/engine/token/estimate")
def engine_token_estimate(req: TokenEstimateRequest):
    """估算文本的token数和费用"""
    try:
        from pangu_core.token_compressor import estimate_savings
        # 估算原始token
        orig_tokens = len(req.text) // 2
        cost = orig_tokens / 1000000 * 1.0
        return {
            "text_length": len(req.text),
            "estimated_tokens": orig_tokens,
            "estimated_cost_rmb": round(cost, 4),
            "note": "中文约2字=1token, DeepSeek约1元/1M input tokens",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — human_fingerprint (人类指纹)
# ============================================================================

class FingerprintLearnRequest(BaseModel):
    ai_text: str
    human_text: str

@app.post("/api/engine/fingerprint/learn")
def engine_fingerprint_learn(req: FingerprintLearnRequest):
    """从AI和人类编辑diff中学习偏好"""
    try:
        from pangu_core.human_fingerprint import get_fingerprint
        fp = get_fingerprint()
        fp.learn(req.ai_text, req.human_text)
        rules = fp.get_rules()
        injection = fp.get_prompt_injection()
        return {
            "edit_count": fp.edit_count,
            "rules": rules,
            "rules_count": len(rules),
            "avoid_count": len([r for r in rules if r["type"] == "avoid"]),
            "prefer_count": len([r for r in rules if r["type"] == "prefer"]),
            "injection": injection,
            "report": fp.report(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/engine/fingerprint/rules")
def engine_fingerprint_rules():
    """获取所有已学习的规则"""
    try:
        from pangu_core.human_fingerprint import get_fingerprint
        fp = get_fingerprint()
        return {
            "edit_count": fp.edit_count,
            "rules": fp.get_rules(),
            "injection": fp.get_prompt_injection(),
            "report": fp.report(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/engine/fingerprint/reset")
def engine_fingerprint_reset():
    """重置学习者"""
    try:
        from pangu_core.human_fingerprint import FingerprintLearner
        import pangu_core.human_fingerprint as hf
        hf._fingerprint = FingerprintLearner()
        return {"status": "reset", "edit_count": 0}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — intrigue_engine (权谋引擎)
# ============================================================================

_intrigue_engine = None

def _get_intrigue_engine():
    global _intrigue_engine
    if _intrigue_engine is None:
        from pangu_core.intrigue_engine import IntrigueEngine
        _intrigue_engine = IntrigueEngine()
    return _intrigue_engine


class IntrigueAddPlayerRequest(BaseModel):
    name: str
    power: int = 50
    goal: str = ""
    hidden_goal: str = ""
    weakness: str = ""

@app.post("/api/engine/intrigue/player/add")
def engine_intrigue_add_player(req: IntrigueAddPlayerRequest):
    """添加权谋玩家"""
    try:
        engine = _get_intrigue_engine()
        engine.add_player(req.name, req.power, req.goal, req.hidden_goal, req.weakness)
        players = [
            {"name": p.name, "power": p.power, "goal": p.goal,
             "allies": list(p.allies), "enemies": list(p.enemies)}
            for p in engine.players.values()
        ]
        return {"players": players, "count": len(engine.players)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class IntrigueRelationRequest(BaseModel):
    a: str
    b: str
    relation: str  # ally / enemy

@app.post("/api/engine/intrigue/relation")
def engine_intrigue_relation(req: IntrigueRelationRequest):
    """设置权谋关系"""
    try:
        engine = _get_intrigue_engine()
        engine.set_relation(req.a, req.b, req.relation)
        players = [
            {"name": p.name, "power": p.power, "goal": p.goal,
             "allies": list(p.allies), "enemies": list(p.enemies)}
            for p in engine.players.values()
        ]
        return {"players": players}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class IntrigueAddClueRequest(BaseModel):
    description: str
    source: str = ""
    points_to: str = ""
    reliability: float = 0.7
    chapter: int = 1

@app.post("/api/engine/intrigue/clue")
def engine_intrigue_add_clue(req: IntrigueAddClueRequest):
    """添加权谋线索"""
    try:
        engine = _get_intrigue_engine()
        cid = engine.add_clue(req.description, req.source, req.points_to, req.reliability, req.chapter)
        clues = [
            {"id": c.id, "description": c.description, "source": c.source,
             "points_to": c.points_to, "reliability": c.reliability, "resolved": c.resolved}
            for c in engine.clues
        ]
        return {"clue_id": cid, "clues": clues, "unresolved": sum(1 for c in engine.clues if not c.resolved)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/engine/intrigue/network")
def engine_intrigue_network():
    """获取权谋网络分析"""
    try:
        engine = _get_intrigue_engine()
        structure = engine.analyze_power_structure()
        players = [
            {"name": p.name, "power": p.power, "goal": p.goal,
             "hidden_goal": p.hidden_goal, "weakness": p.weakness,
             "allies": list(p.allies), "enemies": list(p.enemies)}
            for p in engine.players.values()
        ]
        clues = [
            {"id": c.id, "description": c.description, "points_to": c.points_to,
             "reliability": c.reliability, "resolved": c.resolved}
            for c in engine.clues
        ]
        return {
            "structure": structure,
            "players": players,
            "clues": clues,
            "unresolved_clues": sum(1 for c in engine.clues if not c.resolved),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class IntrigueGenerateRequest(BaseModel):
    chapter_num: int = 1
    protagonist: str = "沈夜"

@app.post("/api/engine/intrigue/generate")
def engine_intrigue_generate(req: IntrigueGenerateRequest):
    """生成章节权谋事件"""
    try:
        engine = _get_intrigue_engine()
        event = engine.generate_chapter_intrigue(req.chapter_num, req.protagonist)
        twist = engine.suggest_plot_twist()
        return {
            "event": {
                "chapter": event.chapter,
                "type": event.type,
                "description": event.description,
                "public_version": event.public_version,
                "truth": event.truth,
                "players_involved": event.players_involved,
            },
            "suggested_twist": twist,
            "clues": [
                {"id": c.id, "description": c.description, "resolved": c.resolved}
                for c in engine.clues
            ],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — drama_adapter (短剧适配器)
# ============================================================================

class DramaConvertRequest(BaseModel):
    text: str
    episode: int = 1
    genre: str = "悬疑"
    title: str = ""
    has_paywall: bool = False
    max_scenes: int = 8

@app.post("/api/engine/drama/convert")
def engine_drama_convert(req: DramaConvertRequest):
    """将小说章节转换为短剧脚本"""
    try:
        from pangu_core.drama_adapter import convert_to_drama, HOOK_PATTERNS
        episode = convert_to_drama(
            req.text, req.episode, req.genre, req.title,
            req.has_paywall, req.max_scenes,
        )
        scenes_data = []
        for s in episode.scenes:
            scenes_data.append({
                "scene_id": s.scene_id,
                "location": s.location,
                "time": s.time,
                "shot_type": s.shot_type,
                "camera": s.camera,
                "dialogue": s.dialogue,
                "action": s.action,
                "emotion": s.emotion,
                "duration_sec": s.duration_sec,
            })
        return {
            "episode": episode.episode,
            "title": episode.title,
            "genre": episode.genre,
            "scenes": scenes_data,
            "scene_count": len(scenes_data),
            "hook_type": episode.hook_type,
            "hook_description": episode.hook_description,
            "total_duration_sec": episode.total_duration_sec,
            "total_duration_min": round(episode.total_duration_sec / 60, 1),
            "paywall_position": episode.paywall_position,
            "hook_options": {k: v["template"] for k, v in HOOK_PATTERNS.items()},
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class DramaSplitRequest(BaseModel):
    text: str
    max_scenes: int = 8

@app.post("/api/engine/drama/split")
def engine_drama_split(req: DramaSplitRequest):
    """仅拆解场景（不生成完整脚本）"""
    try:
        from pangu_core.drama_adapter import (
            _split_into_scenes, _extract_location, _extract_time,
            _extract_dialogue, _detect_emotion,
        )
        scene_texts = _split_into_scenes(req.text, req.max_scenes)
        scenes = []
        for i, st in enumerate(scene_texts):
            dialogues = _extract_dialogue(st)
            scenes.append({
                "scene_id": i + 1,
                "location": _extract_location(st),
                "time": _extract_time(st),
                "dialogue_count": len(dialogues),
                "emotion": _detect_emotion(st),
                "preview": st[:80] + ("..." if len(st) > 80 else ""),
            })
        return {"scenes": scenes, "count": len(scenes)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# P4 引擎端点 — template_bridge (模板桥接器)
# ============================================================================

class BridgeBuildRequest(BaseModel):
    genre: str = "玄幻"
    chapter_num: int = 1
    characters: List[str] = []
    register_knowledge: Dict[str, Dict[str, str]] = {}

@app.post("/api/engine/bridge/build")
def engine_bridge_build(req: BridgeBuildRequest):
    """构建统一W2注入文本（跨引擎知识聚合）"""
    try:
        from pangu_core.template_bridge import TemplateBridge
        bridge = TemplateBridge()

        # 注册用户提供的知识
        for engine, cats in req.register_knowledge.items():
            for cat, content in cats.items():
                bridge.register(engine, cat, content)

        # 构建注入
        chars = [{"name": n, "role": ""} for n in req.characters]
        injection = bridge.build_w2_injection(req.genre, req.chapter_num, chars)

        # 知识汇总
        all_knowledge = {}
        for engine, cats in bridge.knowledge.items():
            all_knowledge[engine] = dict(cats)

        return {
            "injection": injection,
            "knowledge_count": len(all_knowledge),
            "knowledge": all_knowledge,
            "history": [
                {"chapter": h["chapter"], "score": h["score"]}
                for h in bridge.history
            ],
            "effective_patterns": bridge.effective_patterns,
            "ineffective_patterns": bridge.ineffective_patterns,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)