import re
from pathlib import Path

ROOT = Path("d:/study/近思录/小说/盘古AI/pangu_canvas_pro")
CSS_FILE = ROOT / "src" / "index.css"

css_text = CSS_FILE.read_text(encoding="utf-8")

# Find all @keyframes definitions in index.css
keyframes = re.findall(r"@keyframes\s+([a-zA-Z0-9_\-]+)\s*\{", css_text)
print(f"Found {len(keyframes)} keyframes in index.css:")
for k in keyframes:
    print(f"  {k}")

# Find all animation references across all CSS files
all_refs = set()
for f in ROOT.rglob("*.css"):
    if ".bak" in f.name:
        continue
    content = f.read_text(encoding="utf-8")
    refs = re.findall(r"animation:\s*([a-zA-Z0-9_\-]+)", content)
    refs.extend(re.findall(r"animation-name:\s*([a-zA-Z0-9_\-]+)", content))
    all_refs.update(refs)

print(f"\nAnimation references across all CSS: {len(all_refs)}")
for a in sorted(all_refs):
    print(f"  {a}")

unused = [k for k in keyframes if k not in all_refs]
print(f"\nUnused keyframes in index.css ({len(unused)}):")
for k in unused:
    print(f"  {k}")
