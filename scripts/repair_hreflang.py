#!/usr/bin/env python3
"""Remove unsupported Cebuano hreflang annotations while preserving lang attributes."""
from __future__ import annotations
from html import unescape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent

def attrs(tag: str) -> dict[str, str]:
    return {k.lower(): unescape(v) for k, v in re.findall(r'''([\w:-]+)\s*=\s*["']([^"']*)["']''', tag)}

def update(path: Path) -> bool:
    text = path.read_text(encoding="utf-8")
    lang = re.search(r'<html\b[^>]*\blang=["\']([^"\']+)', text, re.I)
    cebuano = bool(lang and lang.group(1).lower().startswith("ceb-"))
    def clean(m: re.Match[str]) -> str:
        tag=m.group(0); a=attrs(tag)
        if "alternate" not in a.get("rel", "").lower().split() or not a.get("hreflang"): return tag
        if cebuano or a["hreflang"].lower()=="ceb-ph": return ""
        return tag
    new=re.sub(r'<link\b[^>]*>', clean, text, flags=re.I)
    if new!=text:path.write_text(new,encoding="utf-8");return True
    return False

def main():
    changed=[p for p in ROOT.rglob("*.html") if "accounting" not in p.parts and update(p)]
    print(f"Removed unsupported hreflang annotations from {len(changed)} pages.")

if __name__=="__main__": main()
