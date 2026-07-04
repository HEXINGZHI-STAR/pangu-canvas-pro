import re
from pathlib import Path
from remove_unused_css import parse_top_level_blocks

ROOT = Path("d:/study/近思录/小说/盘古AI/pangu_canvas_pro")
CSS_FILE = ROOT / "src" / "index.css"

css_text = CSS_FILE.read_text(encoding="utf-8")
blocks = parse_top_level_blocks(css_text)

# Keyframes confirmed unused across all project CSS
unused_keyframes = {
    "page-turn-enter", "page-turn-exit", "shortcut-badge-out",
    "sidebar-glow", "background-breathe", "cursor-blink",
    "loading-pulse", "focus-enter", "modal-fade-in", "modal-slide-up"
}

kept = []
removed = []
for block in blocks:
    # Find @keyframes definition in this block
    match = re.search(r"@keyframes\s+([a-zA-Z0-9_\-]+)", block)
    if match:
        name = match.group(1)
        if name in unused_keyframes:
            removed.append((name, block))
            continue
    kept.append(block)

new_css = "".join(kept)
new_css = re.sub(r"\n{3,}", "\n\n", new_css)
CSS_FILE.write_text(new_css, encoding="utf-8")

print(f"Removed {len(removed)} unused keyframes")
for name, _ in removed:
    print(f"  - {name}")
print(f"New index.css lines: {len(new_css.splitlines())}")
