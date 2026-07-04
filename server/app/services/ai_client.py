"""
盘古画布 — AI 客户端服务层
封装 SiliconFlow / DeepSeek API 调用
"""
import os
import json
import httpx
from app.core.config import DEFAULT_BASE_URL, DEFAULT_MODEL, DEMO_MODE


def mock_content(mode: str, prompt: str) -> str:
    """演示模式下返回的伪 API 内容"""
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
            "主角缓缓睁开眼，入目是一片昏沉的灰暗。潮湿的空气中混杂着腐朽的气息……"
        )
    if mode in ("chapter", "scene", "script", "novel"):
        return (
            "【演示模式】以下为模拟正文示例\n\n"
            "窗外的风带着几分凉意，吹得烛火微微摇曳。\n\n"
            "主角缓缓睁开眼睛，入目的是一片昏暗……"
        )
    if mode == "character":
        return (
            "【演示模式】角色小传\n\n"
            "核心性格：机敏、隐忍、嘴硬心软，擅长在绝境中寻找突破口。\n"
            "外貌关键词：修长眉眼、常带倦意、指节分明。\n"
            "目标与动机：洗清冤屈，查明真相，保护身边之人。"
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
    """根据生成模式构建系统提示词"""
    base = "你是盘古 AI 写作系统的创作助手。你的职责不是替作者写完整小说，而是帮作者把创意锚定、展开、结构化，让作者保留最终决策权。"

    prompts = {
        "chat": base + "\n你正在进行访谈式对话。每次回复只做两件事：\n1. 用一句话确认已捕捉到的关键信息；\n2. 提出一个具体、可回答的下一个问题，或给出一条可执行的创作建议。\n要求：不要一次性问多个问题；语气像资深编辑，简洁、有洞察力；如果信息已经足够，建议作者点击「生成创作简报」。",
        "brief": base + '\n请基于作者与你的对话，输出一份「创作简报」。输出 JSON 格式（不要 markdown 代码块）：\n{"title": "项目标题","logline": "一句话梗概","genre": "题材标签",...}。如果信息不足，合理推测并标注「待确认」。',
        "seed_nodes": base + '\n请基于创作简报，生成一组画布初始节点（角色、场景、剧情）。输出 JSON 格式：\n{"nodes": [{"type": "character", "title": "角色名", "description": "50字内"}, ...]}。节点数量 3-6 个。',
        "character": base + "\n请基于画布设定生成角色小传。要求：\n1. 核心性格用 3 个关键词概括\n2. 人物前史不超过 100 字\n3. 软肋与成长弧线清晰\n4. 给一句标志性台词（中文）",
        "chapter": base + "\n请基于画布设定生成完整小说章节。要求：\n1. 3000-5000 字，专业分段、对话自然\n2. 按「起→承→转→合」展开\n3. 注重心理描写、场景渲染、人物互动\n4. 结尾必须有悬念或情感落点",
        "polish": base + "\n你是一位资深网文编辑。请对作者提供的正文进行润色，要求：\n1. 保留原意和情节走向\n2. 优化句式节奏，减少口语化重复\n3. 让对话更自然，描写更具体\n4. 只输出润色后的正文",
    }

    return prompts.get(mode, base + "\n请基于画布设定生成小说内容。")


async def call_siliconflow(prompt: str, model: str = None, max_tokens: int = 2000,
                           temperature: float = 0.7, system_prompt: str = None,
                           api_key: str = None, base_url: str = None,
                           cache_key: str = None, prompt_cache = None) -> tuple:
    """调用 SiliconFlow API，返回 (content, token_cost, cache_meta)

    Args:
        prompt: 用户消息内容
        model: 模型名
        max_tokens: 最大token数
        temperature: 温度参数
        system_prompt: 系统提示词
        api_key: API密钥
        base_url: API基础URL
        cache_key: 可选缓存key，配合prompt_cache使用
        prompt_cache: 可选 PromptCache 实例，用于缓存prompt前缀

    Returns:
        (content, tokens, cache_meta) 其中 cache_meta = {"cache_hit": bool, "tokens_saved": int, "cache_key": str}
        当无缓存参数时，cache_meta默认 {"cache_hit": False, "tokens_saved": 0, "cache_key": ""}
    """
    api_key = api_key or os.getenv("SILICONFLOW_API_KEY")
    base_url = (base_url or os.getenv("SILICONFLOW_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
    model = model or DEFAULT_MODEL

    # 缓存集成逻辑
    cache_meta = {"cache_hit": False, "tokens_saved": 0, "cache_key": cache_key or ""}
    effective_prompt = prompt

    if prompt_cache is not None and cache_key is not None:
        cached_prefix = prompt_cache.get_cached_prefix(cache_key)
        if cached_prefix is not None:
            # 缓存命中：拼接 cached_prefix + 增量prompt
            effective_prompt = cached_prefix + "\n\n" + prompt
            cache_meta["cache_hit"] = True
            cache_meta["tokens_saved"] = len(cached_prefix) // 2

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": effective_prompt})

    async with httpx.AsyncClient(timeout=180.0) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "messages": messages,
                "max_tokens": max_tokens,
                "temperature": temperature,
            },
        )
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        tokens = data.get("usage", {}).get("total_tokens", 0)
        return content, tokens, cache_meta
