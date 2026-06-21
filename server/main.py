from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional, Literal
import os
import json
import httpx
from dotenv import load_dotenv
from pathlib import Path

# 显式加载项目根目录的 .env，确保无论从哪启动都能读到配置
PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")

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
DEFAULT_MODEL = "deepseek-ai/DeepSeek-V2.5"

# 演示模式：开启后不调用真实大模型，直接返回模拟内容。
# 适合对外公开展示 / GitHub 仓库，避免 API Key 泄露或被滥用。
DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() in ("true", "1", "yes", "on")


def mock_content(mode: str, prompt: str) -> str:
    """演示模式下返回的伪 API 内容，看起来像正文但不含真实模型调用。"""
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
    {"id": "deepseek-ai/DeepSeek-V2.5", "name": "DeepSeek-V2.5", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-72B-Instruct", "name": "Qwen2.5-72B", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-7B-Instruct", "name": "Qwen2.5-7B（更快）", "provider": "硅基流动"},
    {"id": "meta-llama/Meta-Llama-3.1-70B-Instruct", "name": "Llama-3.1-70B", "provider": "硅基流动"},
    {"id": "THUDM/glm-4-9b-chat", "name": "GLM-4-9B", "provider": "硅基流动"},
]


class GenerateRequest(BaseModel):
    prompt: str
    mode: Literal["script", "character", "novel", "chapter", "brief", "seed_nodes"] = "novel"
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
        async with httpx.AsyncClient(timeout=60.0) as client:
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
    async with httpx.AsyncClient(timeout=60.0) as client:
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
            # 把模拟内容切分成小段，模拟流式输出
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

    # 简化的流式响应
    async def event_generator():
        async with httpx.AsyncClient(timeout=60.0) as client:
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


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)