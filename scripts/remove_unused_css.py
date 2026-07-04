import re
import sys
from pathlib import Path

ROOT = Path("d:/study/近思录/小说/盘古AI/pangu_canvas_pro")
CSS_FILE = ROOT / "src" / "index.css"
BACKUP_FILE = ROOT / "src" / "index.css.bak"

# Known migrated namespaces (prefixes or exact patterns)
MIGRATED_PREFIXES = [
    "app-full", "app-sidebar", "sidebar-",
    "home-", "project-card",
    "writer-panel", "writer-sidebar", "writer-main",
    "library-panel", "library-header", "book-grid", "book-card",
    "agent-",
    "inspiration-",
    "codex-",
    "workflow-", "stage-",
    "command-palette-", "cmd-",
    "toast-",
    "ink-loader-",
]

# Always keep selectors containing these tokens
ALWAYS_KEEP_TOKENS = [
    "ProseMirror", "prosemirror", "tiptap", "ProseMirror",
    "::-webkit-scrollbar", ":focus-visible",
]

# Global element selectors to keep (if no class)
GLOBAL_SELECTORS = ["*", "html", "body", "#root", "button", "input", "textarea", "select", "img"]

def is_migrated_class(name):
    for prefix in MIGRATED_PREFIXES:
        if name.startswith(prefix):
            return True
    return False

def should_keep_block(block, jsx_index, module_css_classes, mode="all"):
    """Determine if a CSS block should be kept."""
    text = block.strip()
    if not text:
        return False
    
    first_line = text.splitlines()[0].strip()
    
    # Keep @import and @tailwind directives
    if first_line.startswith("@import") or first_line.startswith("@tailwind"):
        return True
    
    # Keep @keyframes (conservative)
    if first_line.startswith("@keyframes"):
        return True
    
    # Keep @media blocks for now (complex)
    if first_line.startswith("@media"):
        return True
    
    # Keep blocks with always-keep tokens
    for token in ALWAYS_KEEP_TOKENS:
        if token in text:
            return True
    
    # Extract class selectors
    classes = set(re.findall(r"\.([a-zA-Z_][a-zA-Z0-9_\-]*|\-[a-zA-Z0-9_\-]+)", text))
    
    # If no classes, keep global element rules
    if not classes:
        for sel in GLOBAL_SELECTORS:
            if first_line.startswith(sel):
                return True
        return True
    
    # Mode "migrated": remove if any selector class matches migrated namespaces
    if classes and any(is_migrated_class(c) for c in classes):
        return False
    
    if mode == "migrated":
        return True
    
    # Mode "all": a class is "used" only if it appears in JSX/JS files
    for c in classes:
        if c in jsx_index:
            return True
    
    return False

def extract_class_like_tokens_from_strings(content):
    """Extract potential class name tokens from string literals and template literals.
    
    This is more precise than whole-file tokenization because it avoids matching
    variable names like 'active', 'user', etc.
    """
    tokens = set()
    
    # Regular string literals: "..." or '...'
    for quote in ('"', "'"):
        pattern = re.compile(rf"{quote}((?:[^\\{quote}]|\\.)*?){quote}")
        for match in pattern.finditer(content):
            string_content = match.group(1)
            # Split by whitespace and common separators
            for part in re.split(r"[\s\n\r\t`'\"{}()\[\]+|&:=,;]+", string_content):
                part = part.strip()
                if part and re.match(r"^[a-zA-Z_][a-zA-Z0-9_\-]*$", part):
                    tokens.add(part)
                # Also handle kebab-case classes separated by spaces
                for sub in part.split():
                    sub = sub.strip()
                    if sub and re.match(r"^[a-zA-Z_][a-zA-Z0-9_\-]*$", sub):
                        tokens.add(sub)
    
    # Template literals: `...`
    pattern = re.compile(r"`((?:[^`\\]|\\.)*?)`")
    for match in pattern.finditer(content):
        string_content = match.group(1)
        # Remove ${...} interpolations for class name extraction
        string_content = re.sub(r"\$\{[^}]*\}", " ", string_content)
        for part in re.split(r"[\s\n\r\t`'\"{}()\[\]+|&:=,;]+", string_content):
            part = part.strip()
            if part and re.match(r"^[a-zA-Z_][a-zA-Z0-9_\-]*$", part):
                tokens.add(part)
            for sub in part.split():
                sub = sub.strip()
                if sub and re.match(r"^[a-zA-Z_][a-zA-Z0-9_\-]*$", sub):
                    tokens.add(sub)
    
    # Also include object keys that look like class names: { 'foo': true, foo: true }
    # clsx style object: clsx({ active: condition })
    # This is harder; we'll keep whole-file tokens for a few known patterns
    
    return tokens

def build_source_indices():
    """Build indices from JSX/JS and module.css separately."""
    jsx_index = set()
    for ext in ("jsx", "js"):
        for f in ROOT.glob(f"src/**/*.{ext}"):
            content = f.read_text(encoding="utf-8")
            # Primary: tokens from string/template literals (class names, clsx args)
            jsx_index.update(extract_class_like_tokens_from_strings(content))
            # Secondary: object keys in clsx/cn/classNames calls like { active: cond }
            # Pattern: clsx/cn/classNames( ... { key: value } ... )
            for match in re.finditer(r"(clsx|cn|classNames)\s*\(\s*\{([^}]*)\}", content, re.S):
                obj_content = match.group(2)
                keys = re.findall(r"([a-zA-Z_][a-zA-Z0-9_\-]*)\s*:", obj_content)
                jsx_index.update(keys)
    
    module_css_classes = set()
    for f in ROOT.glob("src/**/*.module.css"):
        content = f.read_text(encoding="utf-8")
        words = set(re.findall(r"[a-zA-Z0-9_\-]+", content))
        module_css_classes.update(words)
    
    return jsx_index, module_css_classes

def parse_top_level_blocks(css_text):
    """Parse CSS into top-level blocks using brace counting."""
    blocks = []
    current = []
    depth = 0
    in_string = False
    string_char = None
    
    for line in css_text.splitlines(keepends=True):
        current.append(line)
        
        i = 0
        while i < len(line):
            ch = line[i]
            if in_string:
                if ch == string_char and (i == 0 or line[i-1] != '\\'):
                    in_string = False
                    string_char = None
            elif ch in ('"', "'"):
                in_string = True
                string_char = ch
            elif ch == '{':
                depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0 and len(current) > 0:
                    blocks.append("".join(current))
                    current = []
            i += 1
    
    if current:
        blocks.append("".join(current))
    
    return blocks

def main(mode="all", dry_run=False):
    print(f"Mode: {mode}, dry_run: {dry_run}")
    
    jsx_index, module_css_classes = build_source_indices()
    print(f"JSX/JS index size: {len(jsx_index)} tokens")
    print(f"Module CSS class tokens: {len(module_css_classes)}")
    
    css_text = CSS_FILE.read_text(encoding="utf-8")
    blocks = parse_top_level_blocks(css_text)
    print(f"Parsed {len(blocks)} top-level blocks")
    
    kept = []
    removed = []
    for block in blocks:
        if should_keep_block(block, jsx_index, module_css_classes, mode):
            kept.append(block)
        else:
            removed.append(block)
    
    original_lines = len(css_text.splitlines())
    
    if dry_run:
        print(f"Would remove {len(removed)} blocks")
        print(f"Original lines: {original_lines}")
        new_css = "".join(kept)
        new_lines = len(new_css.splitlines())
        print(f"Would reduce to: {new_lines} lines ({original_lines - new_lines} removed)")
        return
    
    new_css = "".join(kept)
    new_css = re.sub(r"\n{3,}", "\n\n", new_css)
    CSS_FILE.write_text(new_css, encoding="utf-8")
    
    new_lines = len(new_css.splitlines())
    print(f"Removed {len(removed)} blocks")
    print(f"Original lines: {original_lines}")
    print(f"New lines: {new_lines}")
    print(f"Reduced by: {original_lines - new_lines} lines")
    
    log_path = ROOT / "scripts" / "removed_css_log.txt"
    with open(log_path, "w", encoding="utf-8") as f:
        f.write(f"Mode: {mode}\n")
        f.write(f"Removed {len(removed)} blocks ({original_lines - new_lines} lines)\n\n")
        for i, block in enumerate(removed, 1):
            f.write(f"\n--- Removed Block {i} ---\n")
            f.write(block)
            f.write("\n")

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    dry = len(sys.argv) > 2 and sys.argv[2] == "--dry"
    main(mode, dry)
