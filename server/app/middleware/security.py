"""
盘古画布 · 安全中间件
─────────────────────
基于深度调研报告第 3.4 节「严重安全问题」设计。

防护层级:
  1. 路径遍历防护 — 阻止 project_name 中的 ../ 等危险字符
  2. API Key 注入告警 — 检测并警告客户端传入 api_key 的行为
  3. base_url SSRF 防护 — 限制允许的 AI API 域名
  4. 请求速率限制 — 基于 IP 的简单令牌桶
  5. 安全状态端点 — /api/security/status 暴露安全配置

用法:
    from app.middleware.security import SecurityMiddleware, add_security_to_app
    add_security_to_app(app)
"""

from __future__ import annotations

import os
import re
import time
import threading
from collections import defaultdict
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware


# ================================================================
# 路径遍历防护
# ================================================================

FORBIDDEN_PATH_PATTERNS = [
    r"\.\./",           # ../ 目录遍历
    r"\.\.\\",          # ..\ Windows
    r"~",               # 用户目录
    r"/etc/",           # 系统文件
    r"C:\\Windows",     # Windows 系统目录
    r"cmd\.exe",        # 命令注入
    r"<script",         # XSS
    r"\{\{.*?\}\}",     # SSTI (Jinja2)
]


def validate_project_name(name: str) -> bool:
    """检查项目名是否包含路径遍历或其他危险字符。

    允许: 字母、数字、中文、下划线、连字符、空格
    """
    if not name:
        return False
    for pattern in FORBIDDEN_PATH_PATTERNS:
        if re.search(pattern, name, re.IGNORECASE):
            return False
    # 只允许安全字符
    if re.search(r"[^\w一-鿿\- _\.]", name):
        return False
    return True


# ================================================================
# base_url SSRF 防护
# ================================================================

# 允许的 AI API 域名白名单
ALLOWED_API_DOMAINS = {
    "api.siliconflow.cn",
    "api.deepseek.com",
    "api.openai.com",
    "api.anthropic.com",
    "dashscope.aliyuncs.com",
    "api.moonshot.cn",
    "open.bigmodel.cn",
    "api.baichuan-ai.com",
    "api.minimax.chat",
    "ark.cn-beijing.volces.com",
    "localhost",
    "127.0.0.1",
}


def validate_api_base_url(url: str) -> bool:
    """检查 API base_url 是否在允许的白名单内。

    防止客户端通过 base_url 发起 SSRF 攻击。
    """
    if not url:
        return True  # 使用默认值，允许
    try:
        from urllib.parse import urlparse
        hostname = urlparse(url).hostname
        if not hostname:
            return False
        # 检查是否在白名单内
        for allowed in ALLOWED_API_DOMAINS:
            if hostname == allowed or hostname.endswith("." + allowed):
                return True
        return False
    except Exception:
        return False


# ================================================================
# 速率限制（简单令牌桶）
# ================================================================

class RateLimiter:
    """基于 IP 的简单令牌桶限流器。"""

    def __init__(self, requests_per_minute: int = 60):
        self.rpm = requests_per_minute
        self._buckets: dict = defaultdict(lambda: {"tokens": requests_per_minute, "last_refill": time.time()})
        self._lock = threading.Lock()

    def is_allowed(self, client_ip: str) -> bool:
        now = time.time()
        with self._lock:
            bucket = self._buckets[client_ip]
            elapsed = now - bucket["last_refill"]

            # 每 60 秒补充令牌
            if elapsed >= 60:
                bucket["tokens"] = self.rpm
                bucket["last_refill"] = now
            elif elapsed > 0:
                refill = int(elapsed / 60 * self.rpm)
                bucket["tokens"] = min(self.rpm, bucket["tokens"] + refill)
                bucket["last_refill"] = now

            if bucket["tokens"] > 0:
                bucket["tokens"] -= 1
                return True
            return False

    def cleanup(self):
        """清理超过 5 分钟未活跃的 IP 记录。"""
        now = time.time()
        with self._lock:
            stale = [ip for ip, b in self._buckets.items() if now - b["last_refill"] > 300]
            for ip in stale:
                del self._buckets[ip]


_rate_limiter = RateLimiter(requests_per_minute=60)


# ================================================================
# FastAPI 中间件
# ================================================================

class SecurityMiddleware(BaseHTTPMiddleware):
    """统一安全中间件。

    在请求进入路由前执行:
      1. 路径遍历检测
      2. 速率限制检查
      3. API Key 注入告警
    """

    async def dispatch(self, request: Request, call_next):
        client_ip = request.client.host if request.client else "unknown"

        # 1. 速率限制
        if not _rate_limiter.is_allowed(client_ip):
            return JSONResponse(
                status_code=429,
                content={"detail": "请求过于频繁，请稍后再试", "retry_after": 30},
                headers={"Retry-After": "30", "X-RateLimit-Remaining": "0"},
            )

        # 2. 路径遍历检测（仅对包含 project_name 的请求体）
        if request.method in ("POST", "PUT", "PATCH"):
            try:
                body = await request.body()
                if body:
                    import json
                    try:
                        data = json.loads(body)
                        for key, value in self._iter_strings(data):
                            if key in ("project_name", "name", "project_id") and isinstance(value, str):
                                if not validate_project_name(value):
                                    return JSONResponse(
                                        status_code=400,
                                        content={"detail": f"参数 {key} 包含不安全字符"},
                                    )
                    except json.JSONDecodeError:
                        pass  # 非 JSON 请求体，跳过
            except Exception:
                pass  # 请求体读取失败，不阻塞

        # 继续处理
        response = await call_next(request)

        # 添加安全头
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-RateLimit-Remaining"] = str(
            _rate_limiter._buckets.get(client_ip, {}).get("tokens", 0)
        )

        return response

    @staticmethod
    def _iter_strings(obj, prefix=""):
        """递归遍历 JSON 对象中的所有字符串字段。"""
        if isinstance(obj, dict):
            for k, v in obj.items():
                if isinstance(v, str):
                    yield k, v
                elif isinstance(v, (dict, list)):
                    yield from SecurityMiddleware._iter_strings(v, k)
        elif isinstance(obj, list):
            for item in obj:
                yield from SecurityMiddleware._iter_strings(item, prefix)


# ================================================================
# API Key 保护检查（中间件不拦截，由路由层调用）
# ================================================================

def check_api_key_injection(request_data: dict) -> Optional[str]:
    """检查请求数据中是否包含客户端注入的 api_key。

    报告 3.4 节指出: 所有 Pydantic 模型包含可选 api_key 字段，
    允许客户端注入自己的 API Key。此函数返回告警信息。

    Returns:
        告警消息，或 None（没有注入风险）
    """
    api_key = request_data.get("api_key")
    base_url = request_data.get("base_url")

    warnings = []
    if api_key:
        warnings.append(
            "客户端传入了 api_key 参数。"
            "建议从环境变量读取，避免密钥泄露。"
        )
    if base_url and not validate_api_base_url(base_url):
        warnings.append(
            f"客户端传入了未授权的 base_url: {base_url}。"
            "已阻止此请求以防止 SSRF 攻击。"
        )
    return "; ".join(warnings) if warnings else None


# ================================================================
# 集成函数
# ================================================================

def add_security_to_app(app: FastAPI):
    """将安全中间件挂载到 FastAPI 应用。

    Usage:
        app = FastAPI()
        add_security_to_app(app)
    """
    app.add_middleware(SecurityMiddleware)

    @app.get("/api/security/status")
    def security_status():
        """安全状态端点 — 返回当前安全配置。"""
        return {
            "middleware": "active",
            "path_traversal_protection": True,
            "rate_limiting": f"{_rate_limiter.rpm} req/min per IP",
            "allowed_api_domains": sorted(ALLOWED_API_DOMAINS),
            "api_key_injection_warning": (
                "客户端不应在请求体中传入 api_key。"
                "请使用环境变量或认证中间件。"
            ),
            "recommendations": [
                "移除 Pydantic 模型中的 api_key/base_url 可选字段",
                "添加 JWT 或 API Key Header 认证",
                "收紧 CORS origins 到具体域名",
            ],
        }
