"""
盘古画布 · 统一服务器配置
────────────────────────
所有服务入口 (main.py / engines.py / app_v7) 共享的配置中心。

用法:
    from app.server_config import get_server_config
    cfg = get_server_config()
    uvicorn.run(app, host=cfg.host, port=cfg.port)
"""

from __future__ import annotations
import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import List


@dataclass
class ServerConfig:
    """统一服务器配置"""

    # === 网络 ===
    host: str = "0.0.0.0"
    port: int = 8008

    # === 模式 ===
    demo_mode: bool = False
    debug: bool = False

    # === AI 提供商 ===
    api_base_url: str = "https://api.siliconflow.cn/v1"
    default_model: str = "deepseek-ai/DeepSeek-V4-Flash"

    # === CORS ===
    cors_origins: List[str] = field(default_factory=lambda: [
        "http://localhost:5173",
        "http://localhost:8080",
        "http://localhost:8081",
        "http://localhost:8082",
        "http://localhost:8083",
        "http://localhost:8084",
        "http://localhost:8085",
        "http://localhost:8086",
        "http://localhost:8087",
        "http://localhost:8088",
    ])

    # === 路径 ===
    @property
    def project_root(self) -> Path:
        return Path(__file__).resolve().parent.parent

    @property
    def pangu_root(self) -> Path:
        return self.project_root.parent


def get_server_config() -> ServerConfig:
    """从环境变量构建服务器配置。

    环境变量:
        PANGU_PORT:       服务端口 (默认 8008)
        PANGU_HOST:       绑定地址 (默认 0.0.0.0)
        DEMO_MODE:        演示模式 (true/false)
        DEBUG:            调试模式 (true/false)
        SILICONFLOW_API_KEY:      API Key
        SILICONFLOW_BASE_URL:     API 地址
        SILICONFLOW_MODEL:        默认模型
    """
    return ServerConfig(
        host=os.getenv("PANGU_HOST", "0.0.0.0"),
        port=int(os.getenv("PANGU_PORT", "8008")),
        demo_mode=os.getenv("DEMO_MODE", "false").lower() in ("true", "1", "yes", "on"),
        debug=os.getenv("DEBUG", "false").lower() in ("true", "1", "yes", "on"),
        api_base_url=os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1"),
        default_model=os.getenv("SILICONFLOW_MODEL", "deepseek-ai/DeepSeek-V4-Flash"),
    )


# 项目根目录常量（供其他模块引用）
PROJECT_ROOT = Path(__file__).resolve().parent.parent
PANGU_ROOT = PROJECT_ROOT.parent
