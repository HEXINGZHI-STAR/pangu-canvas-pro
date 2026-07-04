"""
盘古画布 — 核心配置
"""
import os
from pathlib import Path
from dotenv import load_dotenv

# 项目路径
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
PANGU_ROOT = PROJECT_ROOT.parent
load_dotenv(PROJECT_ROOT / ".env")

import sys
sys.path.insert(0, str(PANGU_ROOT / "knowledge"))
sys.path.insert(0, str(PANGU_ROOT))

# AI 配置
DEFAULT_BASE_URL = "https://api.siliconflow.cn/v1"
DEFAULT_MODEL = "deepseek-ai/DeepSeek-V4-Flash"

DEMO_MODE = os.getenv("DEMO_MODE", "false").lower() in ("true", "1", "yes", "on")

# 可用模型
AVAILABLE_MODELS = [
    {"id": "deepseek-ai/DeepSeek-V4-Flash", "name": "DeepSeek-V4-Flash（免费）", "provider": "硅基流动"},
    {"id": "deepseek-ai/DeepSeek-V3", "name": "DeepSeek-V3", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-72B-Instruct", "name": "Qwen2.5-72B", "provider": "硅基流动"},
    {"id": "Qwen/Qwen2.5-7B-Instruct", "name": "Qwen2.5-7B（更快）", "provider": "硅基流动"},
    {"id": "meta-llama/Meta-Llama-3.1-70B-Instruct", "name": "Llama-3.1-70B", "provider": "硅基流动"},
]

# 分析模型
ANALYSIS_MODELS = {
    "structure": "deepseek-ai/DeepSeek-V4-Flash",
    "character": "Qwen/Qwen3.6-35B",
    "style": "deepseek-ai/DeepSeek-V3.2",
    "theme": "deepseek-ai/DeepSeek-V4-Flash",
}

# CORS 允许的前端地址
CORS_ORIGINS = ["http://localhost:8080", "http://localhost:8081", "http://localhost:8082", "http://localhost:5173"]
