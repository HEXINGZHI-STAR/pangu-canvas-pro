"""
盘古画布 — 数据库层
封装 BookImporter 的 SQLite 访问
"""
import sqlite3
import json
import os
from pathlib import Path
from fastapi import HTTPException

# 尝试加载 BookImporter
try:
    from knowledge.scripts.book_importer import BookImporter
    HAS_BOOK_IMPORTER = True
except ImportError:
    HAS_BOOK_IMPORTER = False
    BookImporter = None


def get_db():
    """获取数据库连接（通过 BookImporter）"""
    if not HAS_BOOK_IMPORTER:
        raise HTTPException(status_code=500, detail="BookImporter 模块未加载，请检查知识库路径配置")
    return BookImporter().db._get_connection()


def get_importer():
    """获取 BookImporter 实例"""
    if not HAS_BOOK_IMPORTER:
        raise HTTPException(status_code=500, detail="BookImporter 模块未加载，请检查知识库路径配置")
    return BookImporter()


# ===== JSON 文件存储（草稿） =====
DRAFTS_DIR = Path(__file__).resolve().parent.parent.parent / "data" / "drafts"
DRAFTS_DIR.mkdir(parents=True, exist_ok=True)


def get_drafts_file(book_id):
    return DRAFTS_DIR / f"{book_id}.json"


def load_drafts(book_id):
    f = get_drafts_file(book_id)
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    return []


def save_drafts(book_id, drafts):
    get_drafts_file(book_id).write_text(
        json.dumps(drafts, ensure_ascii=False, indent=2), encoding="utf-8"
    )
