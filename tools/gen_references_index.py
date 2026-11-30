#!/usr/bin/env python3
"""Regenerate references/INDEX.md from what is actually on disk.

The Mobbin reference library is gitignored (design reference only, never
redistributed), so its index drifts silently: files are added by
`mobbin_fetch.py`, removed by slot reconciliation, and `<category>.json`
metadata gets overwritten when a category is re-fetched with a different
query set. Deriving the index from the filesystem makes the counts and file
lists self-healing; brand names are merged from the file names (the only
source that cannot be lost by a JSON re-fetch) — JSON `app_name` values are
stale after any re-fetch with fewer queries.

    python -I tools/gen_references_index.py

Zero dependencies.
"""
import datetime
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / "references"
IMG = (".png", ".jpg", ".jpeg", ".webp")
SKIP_BRANDS = {"untitled", "untitle", "unknown", ""}


def brands(files: list[pathlib.Path]) -> list[str]:
    seen: list[str] = []
    for f in files:
        name = re.sub(r"^\d+_", "", f.stem).replace("_", " ").strip()
        if name.lower() in SKIP_BRANDS or name in seen:
            continue
        seen.append(name)
    return sorted(seen, key=str.lower)[:5]


def main() -> int:
    if not ROOT.is_dir():
        print(f"no reference library at {ROOT}")
        return 1
    blocks, total, cats = [], 0, 0
    for cat in sorted(p for p in ROOT.iterdir() if p.is_dir()):
        files = sorted((f for f in cat.iterdir() if f.suffix.lower() in IMG), key=lambda f: f.name)
        total += len(files)
        cats += 1
        brand = brands(files)
        head = f"## {cat.name}({len(files)} 张)\n\n"
        if brand:
            head += f"代表产品(按文件名归并):{'、'.join(brand)}\n\n"
        blocks.append(head + "\n".join(f"- {f.name}" for f in files) + "\n")

    out = (
        "# awesome-ui 参考素材索引(由磁盘重生成,勿手改)\n\n"
        f"生成时间:{datetime.date.today().isoformat()}\n\n"
        "> 仅供设计参考,禁止再分发。\n\n" + "\n".join(blocks)
    )
    (ROOT / "INDEX.md").write_text(out, encoding="utf-8")
    print(f"INDEX.md rebuilt: {cats} categories, {total} images, {len(out)} chars")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
