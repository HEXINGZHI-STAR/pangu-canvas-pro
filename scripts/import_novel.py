"""
从盘古AI参考库（novel_reference.db）读取一本小说，
生成盘古画布 Pro 可用的项目 JSON。
"""
import sqlite3
import zlib
import json
import sys
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[2] / "knowledge" / "novel_reference.db"


def decompress(text: bytes) -> str:
    try:
        return zlib.decompress(text).decode("utf-8", errors="ignore")
    except Exception:
        return text.decode("utf-8", errors="ignore") if isinstance(text, bytes) else str(text)


def fetch_book(book_id: int = 6):
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    book = conn.execute(
        "SELECT id, title, author, genre, notes FROM books WHERE id = ?", (book_id,)
    ).fetchone()
    if not book:
        raise ValueError(f"找不到 book_id={book_id}")
    chapters = conn.execute(
        "SELECT chapter_num, title, content FROM chapters WHERE book_id = ? ORDER BY chapter_num LIMIT 3",
        (book_id,),
    ).fetchall()
    conn.close()
    return dict(book), [dict(c) for c in chapters]


def build_project(book: dict, chapters: list):
    """基于小说信息生成画布项目节点。"""
    first_chapter_text = decompress(chapters[0]["content"]) if chapters else ""
    preview = first_chapter_text[:400] if first_chapter_text else ""

    book_title = book["title"].split("（")[0].strip()
    genre = book["genre"] or "未知题材"
    author = book["author"] or "未知作者"
    notes = book["notes"] or ""

    project_id = f"proj_{book['id']:06d}"

    nodes = [
        {
            "id": "node_input",
            "type": "custom",
            "position": {"x": 80, "y": 200},
            "data": {
                "type": "input",
                "title": book_title,
                "description": f"作者：{author}\n题材：{genre}\n{notes}\n\n首章预览：\n{preview}",
                "tags": [genre, author]
            }
        },
        {
            "id": "node_char",
            "type": "custom",
            "position": {"x": 360, "y": 120},
            "data": {
                "type": "character",
                "title": "许七安",
                "subtitle": "Xu Qi'an",
                "gender": "男",
                "role": "主角 / 捕快",
                "description": "大奉王朝的一名捕快，因税银劫案被冤入狱。穿越者，性格机敏，擅长推理。",
                "tags": ["主角", "捕快", "穿越者"]
            }
        },
        {
            "id": "node_scene",
            "type": "custom",
            "position": {"x": 360, "y": 320},
            "data": {
                "type": "scene",
                "title": "大奉牢狱",
                "sceneType": "室内",
                "atmosphere": "压抑、紧迫",
                "description": "阴暗潮湿的牢房，许七安醒来发现自己身陷囹圄，必须尽快理清税银案为自己翻案。",
                "tags": ["牢狱", "开局"]
            }
        },
        {
            "id": "node_plot",
            "type": "custom",
            "position": {"x": 640, "y": 200},
            "data": {
                "type": "plot",
                "title": "税银劫案翻案",
                "description": "主角穿越后被卷入税银劫案，凭借现代思维与推理能力，从牢房线索中找到翻案突破口。",
                "tags": ["主线", "悬疑"]
            }
        },
        {
            "id": "node_chapter",
            "type": "custom",
            "position": {"x": 920, "y": 200},
            "data": {
                "type": "chapter",
                "title": "第一章 牢中破局",
                "description": "许七安在牢中醒来，梳理税银案信息，找到翻案关键，为后续调查埋下伏笔。",
                "tags": ["开篇", "钩子"]
            }
        }
    ]

    edges = [
        {"id": "edge_1", "source": "node_input", "target": "node_char", "type": "custom", "data": {"type": "reference"}},
        {"id": "edge_2", "source": "node_input", "target": "node_scene", "type": "custom", "data": {"type": "reference"}},
        {"id": "edge_3", "source": "node_char", "target": "node_plot", "type": "custom", "data": {"type": "data"}},
        {"id": "edge_4", "source": "node_scene", "target": "node_plot", "type": "custom", "data": {"type": "data"}},
        {"id": "edge_5", "source": "node_plot", "target": "node_chapter", "type": "custom", "data": {"type": "data"}}
    ]

    return {
        "id": project_id,
        "name": f"{book_title}（参考项目）",
        "nodes": nodes,
        "edges": edges,
        "createdAt": 1,
        "updatedAt": 1
    }


def main():
    book_id = int(sys.argv[1]) if len(sys.argv) > 1 else 6
    book, chapters = fetch_book(book_id)
    project = build_project(book, chapters)
    output = json.dumps(project, ensure_ascii=False, indent=2)
    if sys.platform == "win32":
        import io
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    print(output)


if __name__ == "__main__":
    main()
