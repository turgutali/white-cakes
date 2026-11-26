#!/usr/bin/env python3
"""Fill missing Open Graph and X share metadata on static HTML pages."""
from __future__ import annotations
from html import escape, unescape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent

def get(text: str, attr: str, key: str) -> str:
    m = re.search(rf'<meta\s+{attr}="{re.escape(key)}"\s+content="([^"]*)"', text, re.I)
    return unescape(m.group(1)) if m else ""

def set_meta(text: str, attr: str, key: str, value: str) -> str:
    value = escape(value, quote=True)
    pattern = rf'(<meta\s+{attr}="{re.escape(key)}"\s+content=")[^"]*(")'
    if re.search(pattern, text, re.I):
        return re.sub(pattern, lambda m: m.group(1) + value + m.group(2), text, count=1, flags=re.I)
    return text.replace("</head>", f'  <meta {attr}="{key}" content="{value}">\n</head>', 1)

def main() -> None:
    changed = 0
    for path in ROOT.rglob("*.html"):
        if "accounting" in path.parts: continue
        text = path.read_text(encoding="utf-8")
        title = unescape(re.search(r"<title>(.*?)</title>", text, re.S).group(1)).strip() if re.search(r"<title>(.*?)</title>", text, re.S) else "The White Cakes - Cebu"
        desc = get(text, "name", "description") or "Made-to-order celebration cakes in Cebu City, Mandaue, and Lapu-Lapu."
        canonical_match = re.search(r'<link\s+rel="canonical"\s+href="([^"]+)"', text, re.I)
        canonical = canonical_match.group(1) if canonical_match else ""
        image = get(text, "property", "og:image") or "https://www.thewhitecakes.com/assets/og.webp"
        alt = get(text, "property", "og:image:alt") or "Cake by The White Cakes - Cebu"
        before = text
        text = set_meta(text, "property", "og:title", get(text, "property", "og:title") or title)
        text = set_meta(text, "property", "og:description", get(text, "property", "og:description") or desc)
        if canonical: text = set_meta(text, "property", "og:url", get(text, "property", "og:url") or canonical)
        text = set_meta(text, "property", "og:type", get(text, "property", "og:type") or ("article" if path.parent.name == "journal" and path.name != "index.html" else "website"))
        text = set_meta(text, "property", "og:site_name", get(text, "property", "og:site_name") or "The White Cakes - Cebu")
        text = set_meta(text, "property", "og:image", image)
        text = set_meta(text, "property", "og:image:alt", alt)
        text = set_meta(text, "name", "twitter:card", get(text, "name", "twitter:card") or "summary_large_image")
        text = set_meta(text, "name", "twitter:title", get(text, "name", "twitter:title") or title)
        text = set_meta(text, "name", "twitter:description", get(text, "name", "twitter:description") or desc)
        text = set_meta(text, "name", "twitter:image", get(text, "name", "twitter:image") or image)
        text = set_meta(text, "name", "twitter:image:alt", get(text, "name", "twitter:image:alt") or alt)
        if text != before: path.write_text(text, encoding="utf-8"); changed += 1
    print(f"Completed social metadata on {changed} pages.")

if __name__ == "__main__": main()
