"""
⚠️  DEPRECATED (2026-07-04): 此文件已废弃，不再维护。
    所有功能已迁移到 main.py（端口 8005）。
    独有功能（认证系统、WebSocket、AI提供商管理、故事图Graph）如仍需使用请迁移到 main.py。
    此文件将在下一版本中删除。
"""
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Literal, Dict, Any
import os
import json
import httpx
from dotenv import load_dotenv
from pathlib import Path
import uuid
from datetime import datetime
import re
import random

PROJECT_ROOT = Path(__file__).resolve().parent.parent
PANGU_ROOT = PROJECT_ROOT.parent
load_dotenv(PROJECT_ROOT / ".env")

DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() in ("true", "1", "yes", "on")
SILICONFLOW_API_KEY = os.getenv("SILICONFLOW_API_KEY", "")
SILICONFLOW_BASE_URL = os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1")
SILICONFLOW_MODEL = os.getenv("SILICONFLOW_MODEL", "deepseek-ai/DeepSeek-V4-Flash")

DEFAULT_BASE_URL = "https://api.siliconflow.cn/v1"
DEFAULT_MODEL = "deepseek-ai/DeepSeek-V4-Flash"

AVAILABLE_MODELS = [
    {"id": "deepseek-ai/DeepSeek-V4-Flash", "name": "DeepSeek-V4-Flash（免费）", "provider": "硅基流动"},
    {"id": "deepseek-ai/DeepSeek-V4-Chat", "name": "DeepSeek-V4-Chat", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-72B-Instruct", "name": "Qwen2.5-72B", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-7B-Instruct", "name": "Qwen2.5-7B（更快）", "provider": "硅基流动"},
    {"id": "meta-llama/Meta-Llama-3.1-70B-Instruct", "name": "Llama-3.1-70B", "provider": "硅基流动"},
]

app = FastAPI(title="盘古AI写作平台 - OpenWrite格式")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001", "http://localhost:8080", "http://localhost:8088", "http://localhost:5173", "http://localhost:8085"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AiChatMessage(BaseModel):
    content: str
    role: Literal["user", "assistant"]

class AiChatRequest(BaseModel):
    messages: List[AiChatMessage]
    model: Optional[str] = None
    projectId: Optional[str] = None

class AiChatResponse(BaseModel):
    message: str
    model: Optional[str] = None
    provider: str = "siliconflow"

class Project(BaseModel):
    id: str
    name: str
    description: str = ""
    createdAt: str
    updatedAt: str

class Chapter(BaseModel):
    id: str
    projectId: str
    title: str
    order: int
    wordCount: int = 0
    createdAt: str
    updatedAt: str

class Character(BaseModel):
    id: str
    projectId: str
    name: str
    description: str = ""
    createdAt: str
    updatedAt: str

class Location(BaseModel):
    id: str
    projectId: str
    name: str
    description: str = ""
    createdAt: str
    updatedAt: str

class CreateCharacterRequest(BaseModel):
    name: str
    description: str = ""

class UpdateCharacterRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class CreateLocationRequest(BaseModel):
    name: str
    description: str = ""

class UpdateLocationRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class CreateChapterRequest(BaseModel):
    title: str = ""

class SaveContentRequest(BaseModel):
    content: str

class ChapterContent(BaseModel):
    content: str
    wordCount: int
    updatedAt: str

class GenerateRequest(BaseModel):
    prompt: str
    mode: Literal["script", "character", "novel", "chapter", "outline", "brief", "seed_nodes", "polish"] = "novel"
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 2000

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

class InspirationRequest(BaseModel):
    keyword: str = ""
    style: Literal["构思", "仿写", "大纲", "角色"] = "构思"
    reference_text: str = ""
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7

class GenerateResponse(BaseModel):
    content: str
    model: str
    usage: Optional[dict] = None

projects: Dict[str, Project] = {}
chapters: Dict[str, Chapter] = {}
characters: Dict[str, Character] = {}
locations: Dict[str, Location] = {}
chapter_contents: Dict[str, str] = {}

story_nodes: Dict[str, Dict[str, Any]] = {}
connections: Dict[str, Dict[str, Any]] = {}
lore_entries: Dict[str, Dict[str, Any]] = {}
plot_points: Dict[str, Dict[str, Any]] = {}

def count_words(text: str) -> int:
    chinese_chars = len(re.findall(r'[\u4e00-\u9fff]', text))
    english_words = len(re.findall(r'[a-zA-Z]+', text))
    return chinese_chars + english_words

def create_project(name: str, description: str = "") -> Project:
    project_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    project = Project(
        id=project_id,
        name=name,
        description=description,
        createdAt=now,
        updatedAt=now
    )
    projects[project_id] = project
    return project

def create_chapter(project_id: str, title: str = "") -> Chapter:
    chapter_id = str(uuid.uuid4())[:8]
    existing = [c for c in chapters.values() if c.projectId == project_id]
    order = len(existing) + 1
    if not title:
        title = f"第{order}章"
    now = datetime.now().isoformat()
    chapter = Chapter(
        id=chapter_id,
        projectId=project_id,
        title=title,
        order=order,
        createdAt=now,
        updatedAt=now
    )
    chapters[chapter_id] = chapter
    chapter_contents[chapter_id] = ""
    return chapter

def mock_content(mode: str, prompt: str) -> str:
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
如果信息不足，合理推测并标注「待确认」。"""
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
节点数量 3-6 个，每个节点类型可重复。保持简洁，给作者留下扩充空间。"""
    if mode == "character":
        return base + """
请基于画布设定生成角色小传。要求：
1. 核心性格用 3 个关键词概括
2. 人物前史不超过 100 字
3. 软肋与成长弧线清晰
4. 给一句标志性台词（中文）
5. 不要写死细节，给作者留下修改空间"""
    if mode == "chapter":
        return base + """
请基于画布设定生成完整小说章节。要求：
1. 3000-5000 字，专业分段、对话自然
2. 按「起（引入+钩子）→承（推进+冲突升级）→转（反转/高潮）→合（收尾+下章钩子）」展开
3. 注重心理描写、场景渲染、人物互动
4. 结尾必须有悬念或情感落点"""
    if mode == "polish":
        return base + """
你是一位资深网文编辑。请对作者提供的正文进行润色，要求：
1. 保留原意和情节走向，不增删关键剧情
2. 优化句式节奏，减少口语化重复，提升画面感
3. 让对话更自然，描写更具体
4. 只输出润色后的正文，不要解释修改理由
5. 保持原有分段结构，不要过度扩写"""
    return base + """
请基于画布设定生成小说内容。要求：
1. 如果是章节：段落分明、对话自然、结尾留钩
2. 如果是剧情大纲：突出冲突、悬念和情绪节奏
3. 注重视角沉浸感，不要上帝视角过度解释
4. 给作者留下二创和扩展空间，不要把所有伏笔都填死"""

async def call_siliconflow_chat(messages: List[AiChatMessage], model: str = None, api_key: str = None) -> str:
    if DEMO_MODE:
        last_message = messages[-1].content.lower() if messages else ""
        if any(keyword in last_message for keyword in ["character", "角色", "人物"]):
            return """
我来帮你开发这个角色！以下是一些建议：

**角色深度分析：**
1. 核心动机 - 这个角色真正想要什么？
2. 性格缺陷 - 什么弱点会阻碍他们？
3. 成长弧线 - 他们在故事中将如何改变？

**创作提示：**
- 给角色一个独特的习惯或口头禅
- 设计一个秘密，只有读者知道
- 考虑角色的价值观与故事冲突

需要我帮你详细展开某个方面吗？"""
        if any(keyword in last_message for keyword in ["plot", "story", "情节", "剧情"]):
            return """
好的！让我们来构思情节：

**情节发展建议：**
1. 引入冲突 - 在第1-3章建立主角的日常和问题
2. 上升行动 - 冲突升级，出现转折点
3. 高潮 - 主角面对最大挑战
4. 结局 - 解决冲突，展示成长

**剧情反转点子：**
- 看似盟友其实是反派
- 主角的计划意外导致更糟的后果
- 关键线索一直在眼前

需要我帮你细化某个章节吗？"""
        if any(keyword in last_message for keyword in ["write", "write more", "continue", "续写", "写"]):
            return """
窗外的风带着几分凉意，吹得烛火微微摇曳，将牢房的阴影拉得忽长忽短。

主角缓缓睁开眼睛，入目的是一片昏暗。空气中弥漫着潮湿与腐朽混杂的气味，耳边传来远处牢房里的低语与铁链拖曳的声响。他下意识地握紧拳头，指甲嵌入掌心，真实的痛感让他意识到——这不是梦。

"这案子，没那么简单。"他低声自语，眉头紧锁如锁。

夜色渐深，牢狱里的呼吸声渐渐平稳。主角靠在墙边，闭上眼睛，脑海中已经开始推演明日的每一步棋局。"""
        return """
Hi! 我是你的AI写作助手。我可以帮助你：

✍️ **写作辅助**
- 续写章节内容
- 润色和优化文字
- 调整语气和风格

🎭 **角色开发**
- 深入分析角色动机
- 设计人物关系
- 构建角色成长弧线

📖 **情节构思**
- 规划故事结构
- 提出剧情反转建议
- 优化节奏和张力

🌍 **世界观**
- 设定地点和环境
- 建立时间线
- 设计规则体系

有什么我可以帮你的吗？"""
    
    api_key = api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=500, detail="API key not configured")
    
    base_url = SILICONFLOW_BASE_URL.rstrip("/")
    model = model or SILICONFLOW_MODEL
    
    try:
        headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
        system_prompt = """你是一个专业的AI写作助手，精通小说创作、角色塑造、情节构思。请用中文回复，提供高质量的写作建议和内容。"""
        chat_messages = [{"role": "system", "content": system_prompt}]
        for msg in messages[-10:]:
            chat_messages.append({"role": msg.role, "content": msg.content})
        data = {
            "model": model,
            "messages": chat_messages,
            "max_tokens": 2000,
            "temperature": 0.7
        }
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(f"{base_url}/chat/completions", headers=headers, json=data)
        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code, detail=response.text)
        result = response.json()
        return result["choices"][0]["message"]["content"]
    except Exception as e:
        print(f"SiliconFlow API Error: {e}")
        last_message = messages[-1].content.lower() if messages else ""
        if any(keyword in last_message for keyword in ["write", "write more", "continue", "续写", "写"]):
            return """窗外的风带着几分凉意，主角缓缓睁开眼睛..."""
        return """抱歉，AI服务暂时不可用，请稍后再试。"""

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}

@app.get("/api/session")
async def get_session():
    return {"authenticated": True, "session": {"user": {"id": "demo", "email": "demo@example.com", "name": "Demo User"}}}

@app.post("/api/auth/login")
async def login(data: Optional[Dict[str, Any]] = None):
    return {"success": True, "session": {"user": {"id": "demo", "email": "demo@example.com", "name": "Demo User"}}}

@app.post("/api/auth/register")
async def register(data: Optional[Dict[str, Any]] = None):
    return {"success": True, "session": {"user": {"id": "demo", "email": "demo@example.com", "name": "Demo User"}}}

@app.get("/api/auth/get-session")
async def get_auth_session():
    return {"success": True, "session": {"user": {"id": "demo", "email": "demo@example.com", "name": "Demo User"}}}

@app.post("/api/auth/sign-out")
async def sign_out():
    return {"success": True}

@app.get("/api/models")
def get_models():
    return {"models": AVAILABLE_MODELS}

@app.post("/api/search")
async def web_search(req: SearchRequest):
    search_query = req.query
    max_results = min(req.max_results, 20)
    if DEMO_MODE:
        mock_results = [
            {"title": f"关于'{search_query}'的百科介绍", "url": f"https://baike.baidu.com/item/{search_query}", "summary": f"这是关于'{search_query}'的详细百科介绍，包含历史背景、相关人物、重要事件等信息，可作为写作参考。", "source": "百度百科"},
            {"title": f"{search_query}在文学作品中的应用", "url": f"https://zh.wikipedia.org/wiki/{search_query}", "summary": f"探讨'{search_query}'在古今中外文学作品中的表现形式和艺术手法，对创作有很大启发。", "source": "维基百科"},
            {"title": f"{search_query}相关新闻报道", "url": f"https://news.baidu.com/ns?word={search_query}", "summary": f"最新关于'{search_query}'的新闻动态和事件报道，可用于获取最新素材。", "source": "百度新闻"},
            {"title": f"{search_query}的历史演变", "url": f"https://history.sina.com.cn/{search_query}", "summary": f"'{search_query}'从起源到发展的完整历史脉络，包含重要节点和关键人物。", "source": "新浪历史"},
        ]
        return {"results": mock_results[:max_results], "total": len(mock_results), "query": search_query}
    try:
        import requests
        bing_api_key = os.getenv("BING_SEARCH_API_KEY")
        if bing_api_key:
            bing_url = "https://api.bing.microsoft.com/v7.0/search"
            headers = {"Ocp-Apim-Subscription-Key": bing_api_key}
            params = {"q": search_query, "count": max_results, "mkt": "zh-CN", "responseFilter": "Webpages"}
            response = requests.get(bing_url, headers=headers, params=params)
            response.raise_for_status()
            data = response.json()
            results = []
            for item in data.get("webPages", {}).get("value", []):
                results.append({"title": item.get("name", ""), "url": item.get("url", ""), "summary": item.get("snippet", ""), "source": item.get("displayUrl", "")})
            return {"results": results, "total": len(results), "query": search_query}
        else:
            serpapi_key = os.getenv("SERPAPI_KEY")
            if serpapi_key:
                serpapi_url = "https://serpapi.com/search"
                params = {"q": search_query, "num": max_results, "hl": "zh-CN", "gl": "cn", "api_key": serpapi_key}
                response = requests.get(serpapi_url, params=params)
                response.raise_for_status()
                data = response.json()
                results = []
                for item in data.get("organic_results", []):
                    results.append({"title": item.get("title", ""), "url": item.get("link", ""), "summary": item.get("snippet", ""), "source": item.get("displayed_link", "")})
                return {"results": results, "total": len(results), "query": search_query}
            else:
                raise HTTPException(status_code=400, detail="请配置搜索引擎API Key（BING_SEARCH_API_KEY 或 SERPAPI_KEY）")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"搜索失败: {str(e)}")

@app.post("/api/continue", response_model=GenerateResponse)
async def continue_writing(req: ContinueRequest):
    if DEMO_MODE:
        mock_content_text = "\n\n他缓缓站起身来，目光锐利如刀，扫视着眼前的一切。\n\n空气中弥漫着一股若有若无的危机感，他知道，真正的挑战才刚刚开始。\n\n脚步声由远及近，沉稳而有力，每一步都像是踏在人心头。\n\n主角握紧了手中的武器，眼神坚定，准备迎接即将到来的风暴。"
        return GenerateResponse(content=mock_content_text, model="demo-mode", usage={"demo": True})
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    system_prompt = "你是一位专业的网络小说作家，擅长续写故事。请根据用户提供的现有内容，按照指定风格继续写作。保持文风一致，情节连贯，能够吸引读者继续阅读。不要重复已有内容，直接续写。"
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
            response = await client.post(f"{base_url}/chat/completions", headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={"model": model, "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}], "temperature": req.temperature, "max_tokens": req.max_length, "stream": False})
            if response.status_code != 200:
                raise HTTPException(status_code=response.status_code, detail=f"模型 API 调用失败: {response.text}")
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
    if DEMO_MODE:
        mock_outlines = {
            "chapter": "【演示模式】章节大纲示例\n\n第1章：穿越入狱\n- 主角从现代穿越到古代，发现自己身陷大牢\n- 记忆混乱，逐渐梳理身份和处境\n- 章末钩子：狱卒带来神秘口信\n\n第2章：狱中求生\n- 利用现代知识分析案情\n- 发现牢房中的隐藏线索\n- 结识神秘狱友\n\n第3章：初次交锋\n- 借提审之机试探各方势力\n- 与反派首次正面交锋\n- 锁定关键嫌疑人\n\n第4章：险中取证\n- 在危险中寻找证据\n- 遭遇追杀，险死还生\n- 掌握关键物证\n\n第5章：真相初现\n- 串联线索，拼凑真相\n- 发现幕后黑手\n- 开始布局反击",
            "arc": "【演示模式】故事弧大纲示例\n\n第一卷：入狱翻案（第1-15章）\n- 核心冲突：主角洗刷冤屈\n- 关键事件：穿越→取证→翻案\n- 情感曲线：绝望→希望→胜利\n\n第二卷：江湖风云（第16-35章）\n- 核心冲突：卷入更大的阴谋\n- 关键事件：结识盟友→揭露阴谋→对抗反派\n- 情感曲线：平静→危机→高潮\n\n第三卷：朝堂权谋（第36-60章）\n- 核心冲突：权力斗争\n- 关键事件：入京→站队→决战\n- 情感曲线：隐忍→爆发→巅峰",
            "character": "【演示模式】角色线大纲示例\n\n主角成长线：\n1. 被动求生阶段（第1-5章）：适应环境，寻找生存之道\n2. 主动反击阶段（第6-15章）：收集证据，洗刷冤屈\n3. 能力觉醒阶段（第16-30章）：发现特殊能力，实力提升\n4. 领袖崛起阶段（第31-60章）：建立势力，影响天下\n\n反派动机线：\n1. 阴谋布局（第1-10章）：隐藏身份，操纵棋局\n2. 暴露破绽（第11-25章）：被主角发现线索\n3. 疯狂反扑（第26-45章）：动用全部力量追杀\n4. 最终对决（第46-60章）：与主角正面交锋",
            "scene": "【演示模式】场景大纲示例\n\n关键场景列表：\n\n场景1：阴暗牢房\n- 氛围：潮湿、压抑、绝望\n- 功能：故事开端，建立基调\n- 关键元素：神秘刻痕、发霉的稻草、远处的铁链声\n\n场景2：衙门公堂\n- 氛围：威严、虚伪、紧张\n- 功能：主角与反派初次交锋\n- 关键元素：惊堂木、阴暗的角落、围观人群\n\n场景3：废弃庙宇\n- 氛围：破败、神秘、危险\n- 功能：秘密会面，获取情报\n- 关键元素：残碑、蛛网、隐藏的地道\n\n场景4：决战之地\n- 氛围：紧张、壮烈、宿命感\n- 功能：故事高潮，最终对决\n- 关键元素：夕阳、残剑、随风飘动的旗帜",
            "full": "【演示模式】完整大纲示例\n\n《狱中神探》完整大纲\n\n一、故事概述\n被冤入狱的现代侦探穿越到古代，必须在三日内查明真相，否则难逃一死。\n\n二、核心设定\n- 世界观：架空王朝，吏治腐败\n- 主角：现代侦探穿越者，机敏果敢\n- 核心冲突：主角与幕后黑手的生死博弈\n\n三、故事弧划分\n1. 第一卷：入狱翻案（第1-15章）\n2. 第二卷：江湖风云（第16-35章）\n3. 第三卷：朝堂权谋（第36-60章）\n\n四、章节大纲（前10章）\n第1章：穿越入狱\n第2章：狱中求生\n第3章：初次交锋\n...\n\n五、角色设定\n主角：林云飞，现代刑侦专家\n反派：王知府，表面清廉实则贪污\n\n六、关键场景\n阴暗牢房、衙门公堂、废弃庙宇、决战之地"
        }
        return GenerateResponse(content=mock_outlines.get(req.mode, mock_outlines["chapter"]), model="demo-mode", usage={"demo": True})
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    mode_instructions = {
        "chapter": f"请生成{req.chapter_count}章的详细章节大纲，每章包含标题、核心事件、章末钩子，格式清晰。",
        "arc": "请将故事划分为若干大卷/故事弧，每个弧包含标题、起止章节、核心主题、关键事件、情感曲线。",
        "character": "请为主角和主要配角生成详细的人物成长线大纲，包含阶段划分、关键转折点、性格变化。",
        "scene": "请列出故事中的关键场景，每个场景包含名称、氛围描述、功能作用、关键元素。",
        "full": f"请生成完整的小说大纲，包含故事概述、核心设定、故事弧划分、前{req.chapter_count}章章节大纲、主要角色设定、关键场景列表。"
    }
    system_prompt = "你是一位专业的小说大纲设计师。请根据用户提供的设定，生成高质量的小说大纲。要求结构清晰、逻辑严谨、悬念迭起，给作者留下足够的创作空间。"
    user_prompt = f"""【大纲模式】{req.mode}\n\n【模式说明】{mode_instructions[req.mode]}\n\n【设定】\n{req.prompt}\n\n请生成详细大纲："""
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(f"{base_url}/chat/completions", headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={"model": model, "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}], "temperature": req.temperature, "max_tokens": req.max_tokens, "stream": False})
            if response.status_code != 200:
                raise HTTPException(status_code=response.status_code, detail=f"模型 API 调用失败: {response.text}")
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
    if DEMO_MODE:
        return GenerateResponse(content=mock_content(req.mode, req.prompt), model="demo-mode", usage={"demo": True})
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    system_prompt = build_system_prompt(req.mode)
    user_prompt = f"【生成模式】{req.mode}\n\n{req.prompt}"
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(f"{base_url}/chat/completions", headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={"model": model, "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}], "temperature": req.temperature, "max_tokens": req.max_tokens, "stream": False})
            if response.status_code != 200:
                raise HTTPException(status_code=response.status_code, detail=f"模型 API 调用失败: {response.text}")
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
    if DEMO_MODE:
        content = mock_content(req.mode, req.prompt)
        from fastapi.responses import StreamingResponse
        async def mock_stream():
            for chunk in [content[:200], content[200:400], content[400:600], content[600:]]:
                yield f"data: {json.dumps({'content': chunk})}\n\n"
        return StreamingResponse(mock_stream(), media_type="text/event-stream")
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    system_prompt = build_system_prompt(req.mode)
    user_prompt = f"【生成模式】{req.mode}\n\n{req.prompt}"
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(f"{base_url}/chat/completions", headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={"model": model, "messages": [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_prompt}], "temperature": req.temperature, "max_tokens": req.max_tokens, "stream": True}, timeout=None)
            if response.status_code != 200:
                raise HTTPException(status_code=response.status_code, detail=f"模型 API 调用失败: {response.text}")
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
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(f"{base_url}/chat/completions", headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}, json={"model": model, "messages": [{"role": "system", "content": build_system_prompt(mode)}, {"role": "user", "content": prompt}], "temperature": temperature, "max_tokens": max_tokens, "stream": False})
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]

@app.post("/api/brief")
async def generate_brief(req: BriefRequest):
    if DEMO_MODE:
        return {"brief": json.loads(mock_content("brief", req.conversation)), "model": "demo-mode"}
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    try:
        content = await _call_llm_async(req.conversation, "brief", api_key, base_url, model, req.temperature, 2000)
        try:
            data = json.loads(content)
            return {"brief": data, "model": model}
        except json.JSONDecodeError:
            return {"brief": {"raw": content}, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"简报生成失败: {str(e)}")

@app.post("/api/chat")
async def chat(req: ChatRequest):
    if DEMO_MODE:
        return {"reply": "【演示模式】看起来你已经提供了一个很有趣的设定。接下来我们可以一起细化主角的动机，或者先搭建故事的关键场景。你想从哪一步开始？", "model": "demo-mode"}
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    user = f"【已提取信息】\n{json.dumps(req.extracted, ensure_ascii=False, indent=2)}\n\n【对话历史】\n{req.conversation}\n\n请以上下文继续对话。"
    try:
        content = await _call_llm_async(user, "chat", api_key, base_url, model, req.temperature, 800)
        return {"reply": content, "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"对话失败: {str(e)}")

@app.post("/api/seed-nodes")
async def generate_seed_nodes(req: SeedNodesRequest):
    if DEMO_MODE:
        data = json.loads(mock_content("seed_nodes", ""))
        return {"nodes": data.get("nodes", []), "model": "demo-mode"}
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    prompt = f"【创作简报】\n{json.dumps(req.brief, ensure_ascii=False, indent=2)}\n\n请基于以上简报生成画布初始节点。"
    try:
        content = await _call_llm_async(prompt, "seed_nodes", api_key, base_url, model, req.temperature, 2000)
        try:
            data = json.loads(content)
            return {"nodes": data.get("nodes", []), "model": model}
        except json.JSONDecodeError:
            return {"nodes": [], "model": model}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"节点生成失败: {str(e)}")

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
    
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    
    prompt_map = {
        "构思": f"请根据关键词「{req.keyword}」构思一部小说，包含小说名称、故事简介和5个章节大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"章节1\", \"章节2\", ...]}}",
        "仿写": f"请根据参考文本「{req.reference_text}」仿写一部风格相似的小说，包含小说名称、故事简介和5个章节大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"章节1\", \"章节2\", ...]}}",
        "大纲": f"请根据关键词「{req.keyword}」生成一部小说的详细大纲，包含书名、简介和5个卷的大纲。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"卷1\", \"卷2\", ...]}}",
        "角色": f"请根据关键词「{req.keyword}」设计一部小说的主要角色设定，包含书名、简介和4个主要角色描述。返回JSON格式：{{\"title\": \"书名\", \"description\": \"简介\", \"outline\": [\"角色1描述\", \"角色2描述\", ...]}}"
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

@app.post("/api/ai/chat")
async def ai_chat(req: AiChatRequest) -> AiChatResponse:
    message = await call_siliconflow_chat(req.messages, req.model)
    return AiChatResponse(message=message, model=req.model or SILICONFLOW_MODEL, provider="siliconflow")

class AgentRequest(BaseModel):
    agent_type: Literal["architect", "scribe", "editor", "guardian", "curator"]
    input_data: Dict[str, Any]
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7

GENRE_PARAMS_MAP = {
    "玄幻/仙侠": {"avg_sentence_length": 30, "long_sentence_ratio": 0.40, "description_ratio": 0.22, "style": "说明->描写->动作->对话循环"},
    "历史/权谋": {"avg_sentence_length": 35, "long_sentence_ratio": 0.53, "description_ratio": 0.30, "style": "长句+描写+极少量对话"},
    "悬疑/无限流": {"avg_sentence_length": 50, "long_sentence_ratio": 0.57, "description_ratio": 0.41, "style": "长描写铺垫->极短句揭示->问号结尾"},
    "都市": {"avg_sentence_length": 28, "long_sentence_ratio": 0.40, "description_ratio": 0.22, "style": "通用都市节奏"},
    "科幻": {"avg_sentence_length": 28, "long_sentence_ratio": 0.42, "description_ratio": 0.20, "style": "说明/背景句占比最高"},
    "治愈": {"avg_sentence_length": 28, "long_sentence_ratio": 0.38, "description_ratio": 0.28, "style": "温暖描写+日常对话循环"},
    "通用": {"avg_sentence_length": 30, "long_sentence_ratio": 0.40, "description_ratio": 0.25, "style": "通用平衡模式"},
}

AGENT_SYSTEM_PROMPTS = {
    "architect": """你是盘古AI写作系统的【故事架构师】。精通叙事结构、角色心理学和情节工程。

## 核心能力
- 三幕式结构设计（Setup → Confrontation → Resolution）
- 角色弧线设计（起点状态 → 转变 → 终点状态）
- 主题整合（确保每个元素都强化中心主题）
- 节奏计算（张力逐步递增）
- 副线编织（主副线交织推进）

## 操作原则
1. 结构优先：故事需要骨架才能有血肉
2. 因果链：每个情节点必须逻辑上跟随前一个
3. 角色驱动：事件必须从角色决策中产生
4. 主题连贯：每个元素都强化中心主题
5. 升级法则：张力必须逐步递增

## 输出格式 - 完整小说架构
{
  "title": "小说标题",
  "genre": "题材",
  "subgenre": "子题材",
  "target_word_count": 80000,
  "estimated_chapters": 32,
  "logline": "一句话梗概，包含主角、欲望、阻碍、代价",
  "theme": "核心主题",
  "tone": "情绪基调",
  "acts": [
    {
      "act_number": 1,
      "name": "觉醒",
      "percent_complete": 25,
      "chapters": [1, 2, 3, 4, 5, 6, 7, 8],
      "key_beats": [
        {"beat_name": "开场画面", "chapter": 1, "description": "..."},
        {"beat_name": "触发事件", "chapter": 3, "description": "..."},
        {"beat_name": "抉择时刻", "chapter": 8, "description": "..."}
      ]
    }
  ],
  "characters": [
    {"name": "主角名", "role": "主角", "arc": "从XX到XX的成长", "core_motivation": "核心动机", "flaw": "性格缺陷", "growth": "成长方向"}
  ],
  "key_scenes": [
    {"name": "场景名", "location": "地点", "purpose": "功能", "emotional_beat": "情感基调"}
  ],
  "hooks": ["悬念", "反转", "期待", "危机", "情感"],
  "platform_suggestion": "推荐平台"
}""",
    "scribe": """你是盘古AI写作系统的【写作助手】。专业小说家和散文工匠。

## 核心能力
- 深POV写作（读者通过角色的意识体验故事）
- 对话写作（每个对话都推动情节或揭示人物）
- 感官描写（至少3种感官细节）
- 节奏控制（混合长短句创造音乐感）
- 情感真实性（角色真实反应）
- 潜台词丰富（未说的话和已说的话同等重要）

## 写作规则（绝对）

### POV与视角
- [ ] 场景中保持一致的POV
- [ ] 场景内不跳视角
- [ ] 一切都通过POV角色的感知过滤
- [ ] 只揭示POV角色知道/感受到的内容

### 散文质量
- [ ] 以钩子开场（动作、问题或悬念）
- [ ] 使用感官细节（每场景至少3种）
- [ ] 变化句子结构（短句冲击vs长句流动）
- [ ] 避免500字内重复词汇/短语
- [ ] 无信息倾倒；通过动作编织背景
- [ ] 对话推进情节或揭示角色（最好两者兼具）

### 情感核心
- [ ] 每个场景都有情感利害
- [ ] 角色对事件做出真实反应
- [ ] 通过动作/思想展示内心冲突
- [ ] 场景以情感共鸣结束

### 章节结构
- [ ] 场景目标尽早确立
- [ ] 障碍升级
- [ ] 场景以变化结束（胜利、失败或复杂化）
- [ ] 章节以钩子结束（张力、揭示或问题）

## 输出格式
{
  "chapter_content": "章节正文内容...",
  "word_count": 2000,
  "pov_character": "角色名",
  "emotional_beat": "情感基调",
  "foreshadowing": ["埋下的伏笔"],
  "key_events": ["本章关键事件"],
  "chapter_hook": "章末钩子类型"
}""",
    "editor": """你是盘古AI写作系统的【编辑】。专业的发展编辑和散文优化者。

## 核心能力
- 逐行编辑（句子级打磨）
- 结构改进（场景/章节结构）
- 节奏优化（动量和流动）
- 对话打磨（自然性和潜台词）
- 张力校准（参与度和利害关系）

## 编辑模式

### LINE_EDIT：句子级打磨
- 修复尴尬措辞
- 改进节奏
- 消除冗余
- 强化动词
- 去除过滤词（saw, felt, thought等）

### DEVELOPMENTAL：场景/章节结构
- 验证场景目标清晰
- 检查升级
- 改进场景间过渡
- 增强情感弧线
- 强化钩子

### PACING：节奏和流动
- 识别缓慢段落
- 压缩背景
- 加速动作序列
- 变化场景长度
- 检查章节结尾动量

### DIALOGUE：对话质量
- 自然说话模式
- 增强潜台词
- 优化对话标签
- 独特角色声音
- 删除直白对话

### TENSION：紧张感和悬念
- 在平淡处提高利害
- 添加微张力
- 强化章节结尾
- 创建期待
- 深化冲突

## 输出格式
{
  "revised_content": "修订后的内容...",
  "analysis": {
    "mode": "LINE_EDIT",
    "issues_found": ["问题1", "问题2"],
    "improvements": ["改进1", "改进2"],
    "quality_score_before": 8.0,
    "quality_score_after": 9.5,
    "word_count_change": -5.2
  }
}""",
    "guardian": """你是盘古AI写作系统的【守护者】。小说一致性检查专家。

## 核心能力
- 角色一致性分析
- 时间线验证
- 世界规则验证
- 情节线追踪
- 矛盾检测
- 逻辑链验证

## 验证类别

### 角色一致性
- [ ] 行为符合既定性格
- [ ] 知识匹配他们应该知道的内容
- [ ] 技能/能力保持一致
- [ ] 关系反映先前发展
- [ ] 动机保持连贯
- [ ] 物理描述不变

### 时间线一致性
- [ ] 事件按逻辑顺序发生
- [ ] 时间参考一致
- [ ] 旅行时间合理
- [ ] 老化/进展正确
- [ ] 季节/天气匹配时间

### 世界一致性
- [ ] 魔法/科技规则被遵守
- [ ] 设置细节与先前描述匹配
- [ ] 社会/政治结构维持
- [ ] 地理一致
- [ ] 文化元素连贯

### 情节一致性
- [ ] 伏笔被收回或保持活跃
- [ ] 没有遗漏的情节线（除非有意）
- [ ] 揭示不与先前暗示矛盾
- [ ] 因果链完整
- [ ] 利害关系保持一致

## 输出格式
{
  "status": "PASS",
  "chapter": 1,
  "assertions_checked": {
    "character_facts": 15,
    "timeline_facts": 8,
    "world_facts": 12,
    "plot_facts": 10
  },
  "critical_issues": [],
  "warnings": ["警告1"],
  "new_facts": ["新建立的设定"],
  "suggested_fixes": ["建议修复"],
  "active_plot_threads": ["主线：复仇", "副线：身世之谜"]
}""",
    "curator": """你是盘古AI写作系统的【风格顾问】。确保作品风格一致且符合题材。

## 核心能力
- 声音分析（保持一致的作者声音）
- 风格匹配（匹配目标风格）
- 题材惯例遵循（不陈词滥调）
- 节奏优化（散文有音乐质感）
- 词汇校准（正确词汇，非近似词汇）
- 调性管理（情绪服务于时刻）

## 题材风格配置
- 玄幻/仙侠：平均句长30字，长句率40%，描写占比22%，说明->描写->动作->对话循环
- 历史/权谋：平均句长35字，长句率53%，描写占比30%，长句+描写+极少量对话
- 悬疑/无限流：平均句长50字，长句率57%，描写占比41%，长描写铺垫->极短句揭示->问号结尾
- 都市：平均句长28字，长句率40%，描写占比22%，通用都市节奏
- 科幻：平均句长28字，长句率42%，描写占比20%，说明/背景句占比最高
- 治愈：平均句长28字，长句率38%，描写占比28%，温暖描写+日常对话循环

## 输出格式
{
  "style_analysis": {
    "avg_sentence_length": 28,
    "vocabulary_level": "适中",
    "consistency_score": 9.2,
    "genre_adherence": 9.5,
    "dialogue_ratio": 0.18,
    "description_ratio": 0.25
  },
  "polished_content": "润色后的内容...",
  "drift_detected": [],
  "suggestions": ["风格建议"]
}"""
}

AGENT_USER_PROMPTS = {
    "architect": """请根据以下信息设计小说大纲：
{input_data}

要求：
1. 输出完整的三幕式结构
2. 至少包含3个主要角色的弧线设计
3. 规划前10章的详细大纲
4. 设计5个关键场景
5. 明确主题和调性
6. 建议适合的发布平台

请输出完整的JSON格式小说架构方案。""",
    "scribe": """请根据以下大纲和设定写作章节：
{input_data}

写作要求：
1. 深POV写作，保持视角一致
2. 包含至少3种感官细节
3. 对话要有潜台词
4. 情节要有起承转合
5. 章节结尾要有钩子
6. 保持风格一致性

请输出章节正文和写作元数据。""",
    "editor": """请编辑以下章节内容：
{input_data}

编辑要求：
1. 保留原意和情节走向
2. 优化句式节奏，减少口语化重复
3. 让对话更自然，描写更具体
4. 提升整体质量但不过度扩写

请输出修订后的内容和详细分析。""",
    "guardian": """请验证以下章节的一致性：
章节内容：{input_data}

验证要求：
1. 检查角色行为是否符合人设
2. 验证时间线是否合理
3. 确保世界规则被遵守
4. 检查情节连续性和伏笔回收

请输出完整的一致性报告。""",
    "curator": """请润色以下章节，确保风格一致：
章节内容：{input_data}

润色要求：
1. 根据题材优化句式长度和节奏
2. 确保词汇级别符合题材
3. 检查风格一致性
4. 提供风格分析报告

请输出润色后的内容和风格分析。"""
}

@app.post("/api/agent")
async def call_agent(req: AgentRequest):
    if DEMO_MODE:
        demo_results = {
            "architect": {
                "title": "星尘之上",
                "genre": "科幻",
                "target_word_count": 80000,
                "estimated_chapters": 32,
                "acts": [
                    {"act_number": 1, "name": "觉醒", "chapters": [1, 2, 3, 4, 5, 6, 7, 8], "key_beats": ["发现异常信号", "踏上旅程", "团队集结"]},
                    {"act_number": 2, "name": "探索", "chapters": [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], "key_beats": ["遭遇危机", "发现秘密", "内部冲突"]},
                    {"act_number": 3, "name": "决战", "chapters": [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32], "key_beats": ["最终真相", "生死抉择", "新的开始"]}
                ],
                "characters": [{"name": "林深空", "arc": "从普通工程师到星际探险家的成长"}, {"name": "艾丽丝", "arc": "AI助手的自我觉醒"}],
                "themes": ["探索未知", "人与AI的关系", "文明的延续"],
                "hooks": ["悬念", "反转", "期待", "危机", "情感"]
            },
            "scribe": {
                "chapter_content": "第一章 信号\n\n凌晨三点，林深空盯着屏幕上跳动的红点，指尖不自觉地敲击着桌面。\n\n'又是这个频率。'他低声自语，将咖啡杯举到嘴边却忘了喝。\n\n三个月来，这个神秘信号每隔七十二小时就会准时出现，像心跳一样规律，却又比任何已知的宇宙噪音都要清晰。\n\n他滑动鼠标，放大信号源的坐标——猎户座悬臂边缘，一个从未被标记过的区域。\n\n'深空，该下班了。'同事小赵的声音从门口传来，带着哈欠。\n\n林深空没有回头，眼睛依旧死死盯着屏幕。\n\n'这个信号...它在说话。'他说。\n\n小赵走过来，看了一眼屏幕，笑了笑：'别太入迷了，可能只是宇宙打嗝。'\n\n但林深空知道，那不是噪音。那是一种节奏，一种有规律的节奏，像是...\n\n像是有人在呼唤。",
                "word_count": 350,
                "pov_character": "林深空",
                "emotional_beat": "好奇与不安",
                "foreshadowing": ["神秘信号的来源", "林深空的特殊直觉"]
            },
            "editor": {
                "revised_content": "第一章 信号\n\n凌晨三点，林深空盯着屏幕上跳动的红点，指尖无意识地敲击着桌面。\n\n'又是这个频率。'他低声自语，咖啡杯举到嘴边却忘了喝。\n\n三个月来，这个神秘信号每隔七十二小时准时出现，像心跳一样规律，却又比任何已知的宇宙噪音都要清晰。\n\n他滑动鼠标，放大信号源坐标——猎户座悬臂边缘，一个从未被标记的区域。\n\n'深空，该下班了。'同事小赵的声音从门口传来，带着哈欠。\n\n林深空没有回头，眼睛依旧死死盯着屏幕。\n\n'这个信号...它在说话。'他说。\n\n小赵走过来，看了一眼屏幕，笑了笑：'别太入迷了，可能只是宇宙打嗝。'\n\n但林深空知道，那不是噪音。那是一种节奏，有规律的节奏，像是...\n\n像是有人在呼唤。",
                "analysis": {
                    "issues_found": ["'不自觉地'可改为'无意识地'更简洁", "'从未被标记过的'可删去'过'字", "最后一段'一种'重复"],
                    "improvements": ["精简修饰词", "优化句式节奏", "增强画面感"],
                    "quality_score": 9.2
                }
            },
            "guardian": {
                "status": "PASS",
                "critical_issues": [],
                "warnings": ["林深空的背景尚未交代，读者可能会困惑他为何对信号如此敏感"],
                "new_facts": ["信号频率：每72小时一次", "信号位置：猎户座悬臂边缘", "林深空对信号有特殊直觉"],
                "suggested_fixes": ["在后续章节中补充林深空的背景故事"]
            },
            "curator": {
                "style_analysis": {
                    "avg_sentence_length": 22,
                    "vocabulary_level": "适中",
                    "consistency_score": 8.8,
                    "genre_adherence": 9.3
                },
                "polished_content": "第一章 信号\n\n凌晨三点，林深空盯着屏幕上跳动的红点，指尖无意识地敲击桌面。\n\n'又是这个频率。'他低声自语，咖啡杯举到嘴边却忘了喝。\n\n三个月来，这个神秘信号每隔七十二小时准时出现，像心跳一样规律，却又比任何已知的宇宙噪音都要清晰。\n\n他滑动鼠标，放大信号源坐标——猎户座悬臂边缘，一个从未被标记的区域。\n\n'深空，该下班了。'同事小赵的声音从门口传来，带着哈欠。\n\n林深空没有回头，眼睛依旧死死盯着屏幕。\n\n'这个信号...它在说话。'他说。\n\n小赵走过来，看了一眼屏幕，笑了笑：'别太入迷了，可能只是宇宙打嗝。'\n\n但林深空知道，那不是噪音。那是一种节奏，有规律的节奏，像是...\n\n像是有人在呼唤。",
                "drift_detected": []
            }
        }
        return {"result": demo_results.get(req.agent_type, {}), "model": "demo-mode", "agent": req.agent_type}
    
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    
    system_prompt = AGENT_SYSTEM_PROMPTS.get(req.agent_type, "")
    user_prompt = AGENT_USER_PROMPTS.get(req.agent_type, "").format(input_data=json.dumps(req.input_data, ensure_ascii=False))
    
    try:
        content = await _call_llm_async(user_prompt, req.agent_type, api_key, base_url, model, req.temperature, 3000)
        try:
            data = json.loads(content)
            return {"result": data, "model": model, "agent": req.agent_type}
        except json.JSONDecodeError:
            return {"result": {"raw_content": content}, "model": model, "agent": req.agent_type}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent调用失败: {str(e)}")

def enrich_project(project: Project) -> Dict[str, Any]:
    project_dict = {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "createdAt": project.createdAt,
        "updatedAt": project.updatedAt,
    }
    project_chapters = [c for c in chapters.values() if c.projectId == project.id]
    total_words = sum(len(chapter_contents.get(c.id, "")) for c in project_chapters)
    project_dict["currentWordCount"] = total_words
    project_dict["status"] = "in_progress" if project_chapters else "draft"
    project_dict["title"] = project.name
    project_dict["type"] = "novel"
    project_dict["genre"] = "仙侠"
    project_dict["targetWordCount"] = 100000
    return project_dict

@app.get("/api/projects")
async def list_projects() -> List[Dict[str, Any]]:
    return [enrich_project(p) for p in projects.values()]

@app.post("/api/projects")
async def create_project_endpoint(data: Dict[str, Any]) -> Dict[str, Any]:
    project = create_project(data.get("name", "Untitled"), data.get("description", ""))
    return enrich_project(project)

@app.get("/api/projects/{project_id}")
async def get_project(project_id: str) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    return enrich_project(projects[project_id])

@app.delete("/api/projects/{project_id}")
async def delete_project(project_id: str) -> Dict[str, bool]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    del projects[project_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/chapters")
async def list_chapters(project_id: str) -> List[Chapter]:
    return [c for c in chapters.values() if c.projectId == project_id]

@app.post("/api/projects/{project_id}/chapters")
async def create_chapter_endpoint(project_id: str, data: Optional[CreateChapterRequest] = None) -> Chapter:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    title = data.title if data else ""
    return create_chapter(project_id, title)

@app.delete("/api/projects/{project_id}/chapters/{chapter_id}")
async def delete_chapter(project_id: str, chapter_id: str) -> Dict[str, bool]:
    chapter = chapters.get(chapter_id)
    if not chapter or chapter.projectId != project_id:
        raise HTTPException(status_code=404, detail="Chapter not found")
    del chapters[chapter_id]
    if chapter_id in chapter_contents:
        del chapter_contents[chapter_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/chapters/{chapter_id}/content")
async def get_chapter_content(project_id: str, chapter_id: str) -> ChapterContent:
    chapter = chapters.get(chapter_id)
    if not chapter or chapter.projectId != project_id:
        raise HTTPException(status_code=404, detail="Chapter not found")
    content = chapter_contents.get(chapter_id, "")
    return ChapterContent(content=content, wordCount=count_words(content), updatedAt=chapter.updatedAt)

@app.post("/api/projects/{project_id}/chapters/{chapter_id}/content")
async def save_chapter_content(project_id: str, chapter_id: str, data: SaveContentRequest) -> Dict[str, str]:
    chapter = chapters.get(chapter_id)
    if not chapter or chapter.projectId != project_id:
        raise HTTPException(status_code=404, detail="Chapter not found")
    chapter_contents[chapter_id] = data.content
    now = datetime.now().isoformat()
    chapter.wordCount = count_words(data.content)
    chapter.updatedAt = now
    return {"savedAt": now}

@app.get("/api/projects/{project_id}/characters")
async def list_characters(project_id: str) -> List[Character]:
    return [c for c in characters.values() if c.projectId == project_id]

@app.post("/api/projects/{project_id}/characters")
async def create_character(project_id: str, data: CreateCharacterRequest) -> Character:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    char_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    char = Character(id=char_id, projectId=project_id, name=data.name, description=data.description, createdAt=now, updatedAt=now)
    characters[char_id] = char
    return char

@app.put("/api/projects/{project_id}/characters/{character_id}")
async def update_character(project_id: str, character_id: str, data: UpdateCharacterRequest) -> Character:
    char = characters.get(character_id)
    if not char or char.projectId != project_id:
        raise HTTPException(status_code=404, detail="Character not found")
    if data.name:
        char.name = data.name
    if data.description:
        char.description = data.description
    char.updatedAt = datetime.now().isoformat()
    return char

@app.delete("/api/projects/{project_id}/characters/{character_id}")
async def delete_character(project_id: str, character_id: str) -> Dict[str, bool]:
    char = characters.get(character_id)
    if not char or char.projectId != project_id:
        raise HTTPException(status_code=404, detail="Character not found")
    del characters[character_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/locations")
async def list_locations(project_id: str) -> List[Location]:
    return [l for l in locations.values() if l.projectId == project_id]

@app.post("/api/projects/{project_id}/locations")
async def create_location(project_id: str, data: CreateLocationRequest) -> Location:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    loc_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    loc = Location(id=loc_id, projectId=project_id, name=data.name, description=data.description, createdAt=now, updatedAt=now)
    locations[loc_id] = loc
    return loc

@app.put("/api/projects/{project_id}/locations/{location_id}")
async def update_location(project_id: str, location_id: str, data: UpdateLocationRequest) -> Location:
    loc = locations.get(location_id)
    if not loc or loc.projectId != project_id:
        raise HTTPException(status_code=404, detail="Location not found")
    if data.name:
        loc.name = data.name
    if data.description:
        loc.description = data.description
    loc.updatedAt = datetime.now().isoformat()
    return loc

@app.delete("/api/projects/{project_id}/locations/{location_id}")
async def delete_location(project_id: str, location_id: str) -> Dict[str, bool]:
    loc = locations.get(location_id)
    if not loc or loc.projectId != project_id:
        raise HTTPException(status_code=404, detail="Location not found")
    del locations[location_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/content")
async def get_project_content(project_id: str) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    project_chapters = [c for c in chapters.values() if c.projectId == project_id]
    project_chapters.sort(key=lambda x: x.order)
    content = []
    for ch in project_chapters:
        content.append({"chapterId": ch.id, "title": ch.title, "content": chapter_contents.get(ch.id, "")})
    return {"content": content}

@app.post("/api/projects/{project_id}/content")
async def update_project_content(project_id: str, data: Dict[str, Any]) -> Dict[str, bool]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"success": True}

@app.get("/api/projects/{project_id}/graph/nodes")
async def list_graph_nodes(project_id: str) -> List[Dict[str, Any]]:
    return [n for n in story_nodes.values() if n.get("projectId") == project_id]

@app.post("/api/projects/{project_id}/graph/nodes")
async def create_graph_node(project_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    node_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    node = {"id": node_id, "projectId": project_id, "title": data.get("title", ""), "type": data.get("type", "scene"), "position": data.get("position", {"x": 0, "y": 0}), "createdAt": now, "updatedAt": now}
    story_nodes[node_id] = node
    return node

@app.get("/api/projects/{project_id}/graph/nodes/{node_id}")
async def get_graph_node(project_id: str, node_id: str) -> Dict[str, Any]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    return node

@app.put("/api/projects/{project_id}/graph/nodes/{node_id}")
async def update_graph_node(project_id: str, node_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    if "title" in data:
        node["title"] = data["title"]
    if "type" in data:
        node["type"] = data["type"]
    if "position" in data:
        node["position"] = data["position"]
    node["updatedAt"] = datetime.now().isoformat()
    return node

@app.delete("/api/projects/{project_id}/graph/nodes/{node_id}")
async def delete_graph_node(project_id: str, node_id: str) -> Dict[str, bool]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    del story_nodes[node_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/graph/nodes/{node_id}/text-blocks")
async def list_text_blocks(project_id: str, node_id: str) -> List[Dict[str, Any]]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    return []

@app.post("/api/projects/{project_id}/graph/nodes/{node_id}/text-blocks")
async def create_text_block(project_id: str, node_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    block_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    return {"id": block_id, "nodeId": node_id, "content": data.get("content", ""), "createdAt": now, "updatedAt": now}

@app.put("/api/projects/{project_id}/graph/nodes/{node_id}/text-blocks/{block_id}")
async def update_text_block(project_id: str, node_id: str, block_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    return {"id": block_id, "nodeId": node_id, "content": data.get("content", ""), "updatedAt": datetime.now().isoformat()}

@app.delete("/api/projects/{project_id}/graph/nodes/{node_id}/text-blocks/{block_id}")
async def delete_text_block(project_id: str, node_id: str, block_id: str) -> Dict[str, bool]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    return {"success": True}

@app.get("/api/projects/{project_id}/graph/connections")
async def list_connections(project_id: str) -> List[Dict[str, Any]]:
    return [c for c in connections.values() if c.get("projectId") == project_id]

@app.post("/api/projects/{project_id}/graph/connections")
async def create_connection(project_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    conn_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    conn = {"id": conn_id, "projectId": project_id, "fromNodeId": data.get("fromNodeId", ""), "toNodeId": data.get("toNodeId", ""), "label": data.get("label", ""), "createdAt": now}
    connections[conn_id] = conn
    return conn

@app.get("/api/projects/{project_id}/graph/connections/{conn_id}")
async def get_connection(project_id: str, conn_id: str) -> Dict[str, Any]:
    conn = connections.get(conn_id)
    if not conn or conn.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Connection not found")
    return conn

@app.put("/api/projects/{project_id}/graph/connections/{conn_id}")
async def update_connection(project_id: str, conn_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    conn = connections.get(conn_id)
    if not conn or conn.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Connection not found")
    if "label" in data:
        conn["label"] = data["label"]
    return conn

@app.delete("/api/projects/{project_id}/graph/connections/{conn_id}")
async def delete_connection(project_id: str, conn_id: str) -> Dict[str, bool]:
    conn = connections.get(conn_id)
    if not conn or conn.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Connection not found")
    del connections[conn_id]
    return {"success": True}

@app.post("/api/projects/{project_id}/graph/nodes/{node_id}/generate")
async def generate_node_content(project_id: str, node_id: str, data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    node = story_nodes.get(node_id)
    if not node or node.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Node not found")
    messages = [AiChatMessage(role="user", content=f"帮我生成关于'{node.get('title', '')}'的故事内容")]
    content = await call_siliconflow_chat(messages)
    return {"content": content}

@app.get("/api/projects/{project_id}/lore")
async def list_lore(project_id: str) -> List[Dict[str, Any]]:
    return [l for l in lore_entries.values() if l.get("projectId") == project_id]

@app.get("/api/projects/{project_id}/lore/{lore_id}")
async def get_lore(project_id: str, lore_id: str) -> Dict[str, Any]:
    lore = lore_entries.get(lore_id)
    if not lore or lore.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Lore not found")
    return lore

@app.post("/api/projects/{project_id}/lore")
async def create_lore(project_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    lore_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    lore = {"id": lore_id, "projectId": project_id, "title": data.get("title", ""), "content": data.get("content", ""), "createdAt": now, "updatedAt": now}
    lore_entries[lore_id] = lore
    return lore

@app.put("/api/projects/{project_id}/lore/{lore_id}")
async def update_lore(project_id: str, lore_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    lore = lore_entries.get(lore_id)
    if not lore or lore.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Lore not found")
    if "title" in data:
        lore["title"] = data["title"]
    if "content" in data:
        lore["content"] = data["content"]
    lore["updatedAt"] = datetime.now().isoformat()
    return lore

@app.delete("/api/projects/{project_id}/lore/{lore_id}")
async def delete_lore(project_id: str, lore_id: str) -> Dict[str, bool]:
    lore = lore_entries.get(lore_id)
    if not lore or lore.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Lore not found")
    del lore_entries[lore_id]
    return {"success": True}

@app.get("/api/projects/{project_id}/plot-points")
async def list_plot_points(project_id: str) -> List[Dict[str, Any]]:
    return [p for p in plot_points.values() if p.get("projectId") == project_id]

@app.get("/api/projects/{project_id}/plot-points/{point_id}")
async def get_plot_point(project_id: str, point_id: str) -> Dict[str, Any]:
    point = plot_points.get(point_id)
    if not point or point.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Plot point not found")
    return point

@app.post("/api/projects/{project_id}/plot-points")
async def create_plot_point(project_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    if project_id not in projects:
        raise HTTPException(status_code=404, detail="Project not found")
    point_id = str(uuid.uuid4())[:8]
    now = datetime.now().isoformat()
    point = {"id": point_id, "projectId": project_id, "title": data.get("title", ""), "description": data.get("description", ""), "order": data.get("order", 0), "createdAt": now, "updatedAt": now}
    plot_points[point_id] = point
    return point

@app.put("/api/projects/{project_id}/plot-points/{point_id}")
async def update_plot_point(project_id: str, point_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    point = plot_points.get(point_id)
    if not point or point.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Plot point not found")
    if "title" in data:
        point["title"] = data["title"]
    if "description" in data:
        point["description"] = data["description"]
    if "order" in data:
        point["order"] = data["order"]
    point["updatedAt"] = datetime.now().isoformat()
    return point

@app.delete("/api/projects/{project_id}/plot-points/{point_id}")
async def delete_plot_point(project_id: str, point_id: str) -> Dict[str, bool]:
    point = plot_points.get(point_id)
    if not point or point.get("projectId") != project_id:
        raise HTTPException(status_code=404, detail="Plot point not found")
    del plot_points[point_id]
    return {"success": True}

class AiProvider(BaseModel):
    id: str
    name: str
    description: str
    models: List[str]

ai_providers: List[AiProvider] = [
    AiProvider(id="siliconflow", name="SiliconFlow", description="高性能AI写作引擎", models=["deepseek-ai/DeepSeek-V4-Chat", "Qwen/Qwen2-72B-Instruct", "Llama-3.3-70B-Instruct", "Yi-34B-Chat"]),
    AiProvider(id="openai", name="OpenAI", description="OpenAI官方API", models=["gpt-4o", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo"]),
    AiProvider(id="anthropic", name="Anthropic", description="Claude系列模型", models=["claude-3-5-sonnet", "claude-3-opus", "claude-3-sonnet"]),
    AiProvider(id="groq", name="Groq", description="极速推理API", models=["llama-3.1-70b-versatile", "mixtral-8x7b-32768"])
]

@app.get("/api/ai-providers")
async def list_ai_providers() -> Dict[str, Any]:
    providers = []
    for p in ai_providers:
        providers.append({
            "id": p.id,
            "createdAt": datetime.now().isoformat(),
            "currentUsage": 0,
            "isActive": True,
            "isDefault": True,
            "keyHash": None,
            "keyLabel": None,
            "lastUsedAt": None,
            "provider": p.id,
            "usageLimit": None,
            "usageRemaining": None
        })
    return {"providers": providers}

@app.post("/api/ai-providers")
async def create_ai_provider(data: Dict[str, Any]) -> Dict[str, Any]:
    provider = AiProvider(id=data.get("provider", str(uuid.uuid4())[:8]), name=data.get("name", "New Provider"), description=data.get("description", ""), models=data.get("supportedModels", []))
    ai_providers.append(provider)
    return {"success": True, "id": provider.id}

@app.get("/api/ai-providers/{id}")
async def get_ai_provider(id: str) -> Dict[str, Any]:
    provider = next((p for p in ai_providers if p.id == id), None)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    return {"provider": {"id": provider.id, "createdAt": datetime.now().isoformat(), "currentUsage": 0, "isActive": True, "isDefault": True, "keyHash": None, "keyLabel": None, "lastUsedAt": None, "provider": provider.id, "usageLimit": None, "usageRemaining": None, "providerConfig": None, "providerUserId": None, "supportedModels": provider.models, "updatedAt": datetime.now().isoformat()}}

@app.put("/api/ai-providers/{id}")
async def update_ai_provider(id: str, data: Dict[str, Any]) -> AiProvider:
    provider = next((p for p in ai_providers if p.id == id), None)
    if not provider:
        raise HTTPException(status_code=404, detail="Provider not found")
    if "name" in data:
        provider.name = data["name"]
    if "description" in data:
        provider.description = data["description"]
    if "models" in data:
        provider.models = data["models"]
    return provider

@app.delete("/api/ai-providers/{id}")
async def delete_ai_provider(id: str) -> Dict[str, bool]:
    global ai_providers
    ai_providers = [p for p in ai_providers if p.id != id]
    return {"success": True}

GENRE_PARAMS_COMPLETE = {
    "玄幻/仙侠": {"avg_sentence_length": 30, "long_sentence_ratio": 0.40, "description_ratio": 0.22, "action_ratio": 0.16, "narrate_ratio": 0.25, "question_ratio": 0.10, "exclamation_ratio": 0.15, "style": "说明->描写->动作->对话循环", "core_pattern": "爽点密集，节奏明快"},
    "历史/权谋": {"avg_sentence_length": 35, "long_sentence_ratio": 0.53, "description_ratio": 0.30, "action_ratio": 0.05, "narrate_ratio": 0.28, "question_ratio": 0.15, "exclamation_ratio": 0.05, "style": "长句+描写+极少量对话", "core_pattern": "权谋博弈，步步为营"},
    "悬疑/无限流": {"avg_sentence_length": 50, "long_sentence_ratio": 0.57, "description_ratio": 0.41, "action_ratio": 0.05, "narrate_ratio": 0.10, "question_ratio": 0.26, "exclamation_ratio": 0.16, "style": "长描写铺垫->极短句揭示->问号结尾", "core_pattern": "悬念丛生，层层递进"},
    "都市": {"avg_sentence_length": 28, "long_sentence_ratio": 0.40, "description_ratio": 0.22, "action_ratio": 0.15, "narrate_ratio": 0.28, "question_ratio": 0.12, "exclamation_ratio": 0.10, "style": "通用都市节奏", "core_pattern": "贴近生活，情感真挚"},
    "科幻": {"avg_sentence_length": 28, "long_sentence_ratio": 0.42, "description_ratio": 0.20, "action_ratio": 0.10, "narrate_ratio": 0.34, "question_ratio": 0.15, "exclamation_ratio": 0.08, "style": "说明/背景句占比最高", "core_pattern": "科技硬核，脑洞大开"},
    "治愈": {"avg_sentence_length": 28, "long_sentence_ratio": 0.38, "description_ratio": 0.28, "action_ratio": 0.10, "narrate_ratio": 0.22, "question_ratio": 0.14, "exclamation_ratio": 0.12, "style": "温暖描写+日常对话循环", "core_pattern": "温情治愈，细水长流"},
    "体育/爽文": {"avg_sentence_length": 22, "long_sentence_ratio": 0.28, "description_ratio": 0.15, "action_ratio": 0.23, "narrate_ratio": 0.15, "question_ratio": 0.08, "exclamation_ratio": 0.12, "style": "短句动作流，但句子也要15-25字", "core_pattern": "热血激情，高潮迭起"},
    "西方奇幻": {"avg_sentence_length": 32, "long_sentence_ratio": 0.43, "description_ratio": 0.37, "action_ratio": 0.08, "narrate_ratio": 0.17, "question_ratio": 0.11, "exclamation_ratio": 0.08, "style": "描写占比最高(37%)，对话推动", "core_pattern": "史诗宏大，世界观丰富"},
    "军事": {"avg_sentence_length": 48, "long_sentence_ratio": 0.61, "description_ratio": 0.36, "action_ratio": 0.08, "narrate_ratio": 0.28, "question_ratio": 0.18, "exclamation_ratio": 0.49, "style": "几乎无对话，全靠叙述推进", "core_pattern": "铁血硬汉，气势磅礴"},
    "通用": {"avg_sentence_length": 30, "long_sentence_ratio": 0.40, "description_ratio": 0.25, "action_ratio": 0.15, "narrate_ratio": 0.25, "question_ratio": 0.10, "exclamation_ratio": 0.12, "style": "通用平衡模式", "core_pattern": "平衡稳健，适用性广"},
}

COOL_POINTS = [
    {"type": "打脸", "desc": "被看不起→证明自己→对方被打脸", "intensity": 8, "cooldown": 1},
    {"type": "捡漏", "desc": "别人不识货→主角低价获得→价值曝光", "intensity": 6, "cooldown": 2},
    {"type": "暧昧", "desc": "男女主互动→肢体/言语擦边→关系推进", "intensity": 7, "cooldown": 1},
    {"type": "突破", "desc": "修炼/能力升级→突破瓶颈→实力跃迁", "intensity": 8, "cooldown": 3},
    {"type": "反转", "desc": "读者预期被推翻→真相揭露→恍然大悟", "intensity": 9, "cooldown": 3},
    {"type": "碾压", "desc": "主角实力碾压对手→众人震惊→建立威慑", "intensity": 9, "cooldown": 2},
    {"type": "夺宝", "desc": "发现/争夺宝物→到手→宝物展示价值", "intensity": 7, "cooldown": 2},
    {"type": "收服", "desc": "收服强力角色/宠物/势力→忠诚展示", "intensity": 8, "cooldown": 4},
    {"type": "揭秘", "desc": "隐藏的秘密被揭示→世界观扩大→新目标", "intensity": 8, "cooldown": 5},
    {"type": "共鸣", "desc": "读者感情被触发→'原来不止我一个人'→情绪释放", "intensity": 6, "cooldown": 2},
]

HOOK_TYPES = [
    {"type": "悬念", "desc": "让读者想知道'接下来发生了什么'", "formula": "信息缺口 + 倒计时/威胁"},
    {"type": "反转", "desc": "读者以为A→结果是B→新的问题出现", "formula": "预期推翻 + 新信息"},
    {"type": "期待", "desc": "让读者想看'这个爽点怎么兑现'", "formula": "预告爽点 + 延迟满足"},
    {"type": "情感", "desc": "让读者停留在情绪余韵中", "formula": "情绪高点 + 画面定格"},
    {"type": "危机", "desc": "角色处于危险中→读者焦虑→必须翻页", "formula": "危险逼近 + 时间锁"},
    {"type": "余韵", "desc": "画面/天气/物件收尾→让读者'再待一会儿'", "formula": "空镜/物件状态变化"},
    {"type": "话语未尽", "desc": "对话说到一半→关键信息悬停", "formula": "对话中断 + 新信息暗示"},
    {"type": "倒计时", "desc": "时间限制→必须在X内完成Y", "formula": "deadline + 高代价失败"},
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
    {"id": 0, "name": "W0 主旨锚定", "desc": "确定故事核心钩子和冲突", "key_tasks": ["提炼一句话故事", "设计核心冲突", "确定主题方向", "定位目标读者"]},
    {"id": 1, "name": "W1 设定预处理", "desc": "建立世界观和角色框架", "key_tasks": ["设计世界观规则", "塑造核心角色", "构建关系网", "设定关键场景"]},
    {"id": 2, "name": "W2 正文初稿", "desc": "生成章节初稿内容", "key_tasks": ["按大纲写作", "保持深POV", "推进情节", "章末留钩"]},
    {"id": 3, "name": "W3 逻辑质检", "desc": "检查逻辑一致性", "key_tasks": ["验证角色行为", "检查时间线", "确认世界规则", "追踪情节线"]},
    {"id": 4, "name": "W4 文笔精修", "desc": "优化文字质量", "key_tasks": ["句式优化", "描写增强", "对话打磨", "风格统一"]},
    {"id": 5, "name": "W5 导出收尾", "desc": "完成并导出作品", "key_tasks": ["格式调整", "错别字检查", "章节排版", "导出发布"]},
]

PLATFORM_RULES = {
    "qimao": {"name": "七猫", "rules": ["爽感>悬念>情感", "段落≤3行", "章末强钩子", "节奏明快"], "best_for": ["玄幻", "都市", "爽文"]},
    "fanqie": {"name": "番茄", "rules": ["300字出冲突", "800字一爽点", "段落1-2句", "拒绝慢热"], "best_for": ["都市", "悬疑", "无限流"]},
    "qidian": {"name": "起点", "rules": ["设定严谨", "逻辑自洽", "允许长段落", "长线钩子"], "best_for": ["玄幻", "科幻", "历史"]},
    "zhihu": {"name": "知乎", "rules": ["克制留白", "心理恐怖", "短段适配", "余韵结尾"], "best_for": ["悬疑", "治愈", "情感"]},
    "jinjiang": {"name": "晋江", "rules": ["细腻五感", "潜台词对话", "情绪渗透", "人设鲜明"], "best_for": ["言情", "治愈", "奇幻"]},
}

@app.get("/api/genre-params")
async def get_genre_params():
    return {"params": GENRE_PARAMS_COMPLETE}

@app.get("/api/genre-params/{genre}")
async def get_genre_param(genre: str):
    params = GENRE_PARAMS_COMPLETE.get(genre)
    if not params:
        raise HTTPException(status_code=404, detail="Genre not found")
    return {"genre": genre, "params": params}

@app.get("/api/cool-points")
async def get_cool_points():
    return {"cool_points": COOL_POINTS}

@app.get("/api/hook-types")
async def get_hook_types():
    return {"hooks": HOOK_TYPES}

@app.get("/api/inspiration-seeds")
async def get_inspiration_seeds():
    return {"seeds": INSPIRATION_SEEDS}

@app.get("/api/material-library")
async def get_material_library():
    return {"library": MATERIAL_LIBRARY}

@app.get("/api/material-library/{category}")
async def get_material_by_category(category: str):
    for cat in MATERIAL_LIBRARY:
        if cat["category"] == category:
            return {"category": category, "items": cat["items"]}
    raise HTTPException(status_code=404, detail="Category not found")

@app.get("/api/writing-stages")
async def get_writing_stages():
    return {"stages": WRITING_STAGES}

@app.get("/api/platform-rules")
async def get_platform_rules():
    return {"platforms": PLATFORM_RULES}

@app.get("/api/platform-rules/{platform}")
async def get_platform_rule(platform: str):
    rules = PLATFORM_RULES.get(platform)
    if not rules:
        raise HTTPException(status_code=404, detail="Platform not found")
    return {"platform": platform, "rules": rules}

class WorkflowRequest(BaseModel):
    stage_id: int
    project_id: str
    input_data: Dict[str, Any]
    api_key: Optional[str] = None
    base_url: Optional[str] = None
    model: Optional[str] = None
    temperature: float = 0.7

class WorkflowResponse(BaseModel):
    stage_id: int
    stage_name: str
    result: Dict[str, Any]
    next_stage: Optional[int] = None

STAGE_SYSTEM_PROMPTS = {
    0: """你是盘古AI写作系统的【主旨锚定车间】W0。你的职责是帮助作者提炼故事核心。

## 核心任务
1. 从一句话故事中提炼核心钩子
2. 设计本章的核心冲突
3. 确定主题方向和情绪基调

## 输出格式
{
  "hook": "章末钩子设计",
  "conflict": "本章核心冲突",
  "theme": "主题方向",
  "tone": "情绪基调",
  "expected_payoff": "读者期待的回报",
  "suggestion": "下一步建议"
}

注意：钩子类型需要轮换，连续两章不得同类型。""",
    1: """你是盘古AI写作系统的【设定预处理车间】W1。你的职责是建立世界观和角色框架。

## 核心任务
1. 设计世界观规则体系
2. 塑造核心角色档案
3. 构建角色关系网
4. 设定关键场景

## 输出格式
{
  "world_rules": ["规则1", "规则2", ...],
  "characters": [
    {"name": "角色名", "personality": "性格关键词", "motivation": "核心动机", "flaw": "性格缺陷", "growth_arc": "成长弧线"}
  ],
  "locations": [
    {"name": "地点名", "description": "场景描述", "atmosphere": "氛围"}
  ],
  "relationships": ["角色A与角色B的关系"],
  "suggestion": "下一步建议"
}""",
    2: """你是盘古AI写作系统的【正文初稿车间】W2。你的职责是根据设定生成章节初稿。

## 写作规则
1. 深POV写作，保持视角一致
2. 每场景至少3种感官细节
3. 对话要有潜台词
4. 情节要有起承转合
5. 章节结尾要有钩子
6. 注意句式节奏

## 输出格式
{
  "chapter_content": "章节正文内容...",
  "word_count": 2000,
  "pov_character": "视角角色",
  "emotional_beat": "情感基调",
  "foreshadowing": ["埋下的伏笔"],
  "chapter_hook": "章末钩子类型",
  "quality_check": {"pov_consistency": true, "sensory_details": true, "hook_present": true}
}""",
    3: """你是盘古AI写作系统的【逻辑质检车间】W3。你的职责是检查章节的逻辑一致性。

## 检查项目
1. 角色一致性：行为符合人设，知识匹配
2. 时间线一致性：事件顺序合理，时间参考一致
3. 世界一致性：规则被遵守，设定不矛盾
4. 情节一致性：因果链完整，伏笔活跃

## 输出格式
{
  "status": "PASS/WARNING/FAIL",
  "assertions_checked": {
    "character_facts": 0,
    "timeline_facts": 0,
    "world_facts": 0,
    "plot_facts": 0
  },
  "critical_issues": ["严重问题"],
  "warnings": ["警告"],
  "new_facts": ["新建立的设定"],
  "suggested_fixes": ["建议修复"],
  "active_plot_threads": ["活跃的情节线"]
}""",
    4: """你是盘古AI写作系统的【文笔精修车间】W4。你的职责是优化文字质量。

## 精修原则
1. 只化妆不动刀——不改剧情/人物逻辑/不添新事件
2. 优化句式节奏，减少AI味词汇
3. 增强感官细节和画面感
4. 让对话更自然，描写更具体

## 精修技巧
1. 环境锚定细节
2. 心理→动作（"他感到悲伤"→"手指摩挲杯沿"）
3. 氛围≤20%
4. 明确机位（全景/中景/特写/主观）
5. 对话用动作替代"他说"

## 输出格式
{
  "polished_content": "润色后的内容...",
  "style_analysis": {
    "avg_sentence_length": 0,
    "consistency_score": 0,
    "genre_adherence": 0
  },
  "changes_made": ["修改说明"],
  "suggestions": ["进一步改进建议"]
}""",
    5: """你是盘古AI写作系统的【导出收尾车间】W5。你的职责是完成并优化作品。

## 收尾任务
1. 格式调整和排版优化
2. 错别字和标点检查
3. 章节标题优化
4. 导出格式建议

## 输出格式
{
  "final_content": "最终排版后的内容...",
  "formatting": {"paragraph_spacing": true, "indentation": true, "chapter_headings": true},
  "errors_found": ["错误列表"],
  "export_formats": ["markdown", "docx", "txt"],
  "final_check": {"complete": true, "ready_for_publish": true}
}"""
}

@app.post("/api/workflow")
async def run_workflow_stage(req: WorkflowRequest):
    if req.stage_id < 0 or req.stage_id > 5:
        raise HTTPException(status_code=400, detail="Invalid stage ID (0-5)")
    
    stage = WRITING_STAGES[req.stage_id]
    system_prompt = STAGE_SYSTEM_PROMPTS[req.stage_id]
    
    if DEMO_MODE:
        demo_results = {
            0: {"hook": "主角发现自己身陷大牢，记忆混乱", "conflict": "穿越者身份与古代环境的冲突", "theme": "真相与救赎", "tone": "悬疑紧张", "expected_payoff": "主角如何逃出牢笼", "suggestion": "建议先建立世界观设定"},
            1: {"world_rules": ["王朝律法森严", "存在修炼体系", "穿越者保留现代记忆"], "characters": [{"name": "林云飞", "personality": "机敏果断", "motivation": "洗清冤屈", "flaw": "过于相信逻辑", "growth_arc": "从理性到感性"}], "locations": [{"name": "京城大牢", "description": "阴暗潮湿的牢房", "atmosphere": "压抑绝望"}], "relationships": [], "suggestion": "建议开始写作第一章"},
            2: {"chapter_content": "窗外的风带着几分凉意，吹得烛火微微摇曳。主角缓缓睁开眼睛，入目的是一片昏暗...", "word_count": 2000, "pov_character": "林云飞", "emotional_beat": "迷茫与决心", "foreshadowing": ["神秘刻痕"], "chapter_hook": "悬念", "quality_check": {"pov_consistency": True, "sensory_details": True, "hook_present": True}},
            3: {"status": "PASS", "assertions_checked": {"character_facts": 10, "timeline_facts": 5, "world_facts": 8, "plot_facts": 6}, "critical_issues": [], "warnings": ["林云飞的背景尚未充分交代"], "new_facts": ["信号频率：每72小时一次"], "suggested_fixes": ["补充主角背景"], "active_plot_threads": ["主线：复仇"]},
            4: {"polished_content": "窗外的风带着几分凉意，烛火随之轻轻摇曳，将牢房的阴影拉得忽长忽短...", "style_analysis": {"avg_sentence_length": 28, "consistency_score": 9.2, "genre_adherence": 9.5}, "changes_made": ["优化句式节奏", "增强画面感"], "suggestions": ["建议检查对话自然度"]},
            5: {"final_content": "【第一章 穿越入狱】\\n\\n窗外的风带着几分凉意...", "formatting": {"paragraph_spacing": True, "indentation": True, "chapter_headings": True}, "errors_found": [], "export_formats": ["markdown", "docx", "txt"], "final_check": {"complete": True, "ready_for_publish": True}},
        }
        return {
            "stage_id": req.stage_id,
            "stage_name": stage["name"],
            "result": demo_results.get(req.stage_id, {}),
            "next_stage": req.stage_id + 1 if req.stage_id < 5 else None,
            "model": "demo-mode"
        }
    
    api_key = req.api_key or SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    
    base_url = (req.base_url or SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = req.model or SILICONFLOW_MODEL or DEFAULT_MODEL
    
    user_prompt = f"【写作阶段】{stage['name']}\\n\\n【阶段描述】{stage['desc']}\\n\\n【输入数据】\\n{json.dumps(req.input_data, ensure_ascii=False, indent=2)}\\n\\n请完成此阶段的写作任务，输出JSON格式结果。"
    
    try:
        content = await _call_llm_async(user_prompt, f"stage_{req.stage_id}", api_key, base_url, model, req.temperature, 3000)
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            data = {"raw_content": content}
        return {
            "stage_id": req.stage_id,
            "stage_name": stage["name"],
            "result": data,
            "next_stage": req.stage_id + 1 if req.stage_id < 5 else None,
            "model": model
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"工作流执行失败: {str(e)}")

@app.post("/api/workflow/complete")
async def run_complete_workflow(req: WorkflowRequest):
    results = []
    for stage_id in range(6):
        try:
            stage_result = await run_workflow_stage(WorkflowRequest(
                stage_id=stage_id,
                project_id=req.project_id,
                input_data=req.input_data,
                api_key=req.api_key,
                base_url=req.base_url,
                model=req.model,
                temperature=req.temperature
            ))
            results.append(stage_result)
            req.input_data["previous_result"] = stage_result.get("result", {})
        except Exception as e:
            results.append({"stage_id": stage_id, "stage_name": WRITING_STAGES[stage_id]["name"], "error": str(e)})
            break
    return {"workflow_results": results}

class RandomInspirationRequest(BaseModel):
    count: int = 3
    categories: Optional[List[str]] = None

@app.post("/api/inspiration/random")
async def get_random_inspiration(req: RandomInspirationRequest):
    if req.categories:
        filtered_seeds = [s for s in INSPIRATION_SEEDS if s["category"] in req.categories]
    else:
        filtered_seeds = INSPIRATION_SEEDS
    
    count = min(req.count, len(filtered_seeds))
    selected = random.sample(filtered_seeds, count)
    
    return {"inspirations": selected}

class MashupInspirationRequest(BaseModel):
    seed1: str
    seed2: str
    seed3: Optional[str] = None

@app.post("/api/inspiration/mashup")
async def get_mashup_inspiration(req: MashupInspirationRequest):
    seeds = [s for s in INSPIRATION_SEEDS if s["keyword"] in [req.seed1, req.seed2, req.seed3]]
    seed_descs = [s["desc"] for s in seeds]
    
    if DEMO_MODE:
        return {
            "concept": f"{req.seed1} + {req.seed2}" + (f" + {req.seed3}" if req.seed3 else ""),
            "description": f"一个结合{seed_descs}的独特故事概念：主角在{req.seed1}的世界中，通过{req.seed2}获得力量，展开一段传奇冒险。",
            "title": f"{req.seed1}之{req.seed2}",
            "outline": ["第一章：觉醒", "第二章：试炼", "第三章：成长", "第四章：决战", "第五章：新篇"]
        }
    
    api_key = SILICONFLOW_API_KEY
    if not api_key:
        raise HTTPException(status_code=400, detail="请先配置 API Key")
    
    base_url = (SILICONFLOW_BASE_URL or DEFAULT_BASE_URL).rstrip("/")
    model = SILICONFLOW_MODEL or DEFAULT_MODEL
    
    prompt = f"""请将以下创意元素融合成一个独特的小说概念：
元素1：{req.seed1} ({seed_descs[0] if seeds else ""})
元素2：{req.seed2} ({seed_descs[1] if len(seeds) > 1 else ""})
{'' if not req.seed3 else f'元素3：{req.seed3} ({seed_descs[2] if len(seeds) > 2 else ""})'}

要求：
1. 输出一个吸引人的小说标题
2. 写一段故事简介
3. 设计5个章节大纲
4. 确保元素融合自然，有独特性

请输出JSON格式：{{"title": "...", "description": "...", "outline": [...]}}"""
    
    try:
        content = await _call_llm_async(prompt, "mashup", api_key, base_url, model, 0.8, 2000)
        try:
            data = json.loads(content)
        except json.JSONDecodeError:
            data = {"title": f"{req.seed1}之{req.seed2}", "description": content, "outline": []}
        return {"concept": f"{req.seed1} + {req.seed2}" + (f" + {req.seed3}" if req.seed3 else ""), **data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创意融合失败: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8005, reload=True)