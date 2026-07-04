# 服务层
from .ai_client import call_siliconflow, mock_content, build_system_prompt
from .engine_registry import ENGINE_REGISTRY, get_all_engines, get_engine_info, register_engine
