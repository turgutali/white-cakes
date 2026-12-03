#!/usr/bin/env python3
"""Dependency-free production smoke checks for The White Cakes public pages."""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urljoin

BASE = os.environ.get("WHITECAKES_BASE_URL", "https://www.thewhitecakes.com").rstrip("/")
PAGES = ["/", "/bento-cakes-cebu/", "/about/", "/journal/what-is-a-bento-cake.html", "/order/"]
AGENTS = {
    "standard browser-like GET": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
    "SIMULATED Googlebot UA (not verified crawler traffic)": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "SIMULATED Bingbot UA (not verified crawler traffic)": "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
    "SIMULATED OAI-SearchBot UA (not verified crawler traffic)": "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot",
}
REQUIRED_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), geolocation=(), microphone=()",
}
CHALLENGE = re.compile(r"captcha|verify you are human|attention required|challenge-platform|cloudflare turnstile", re.I)


class RedirectCounter(urllib.request.HTTPRedirectHandler):
    def __init__(self) -> None:
        self.count = 0
        super().__init__()

    def redirect_request(self, *args, **kwargs):  # type: ignore[no-untyped-def]
        self.count += 1
        return super().redirect_request(*args, **kwargs)


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.meta: list[dict[str, str]] = []
        self.canonicals: list[str] = []
        self.jsonld: list[str] = []
        self._jsonld: list[str] = []
        self._in_jsonld = False
        self._in_h1 = False
        self._in_main = False
        self.h1_parts: list[str] = []
        self.main_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:  # type: ignore[no-untyped-def]
        values = {str(key): str(value or "") for key, value in attrs}
        if tag == "meta":
            self.meta.append(values)
        elif tag == "link" and "canonical" in values.get("rel", "").lower().split():
            self.canonicals.append(values.get("href", ""))
        elif tag == "script" and values.get("type", "").lower() == "application/ld+json":
            self._in_jsonld = True
            self._jsonld = []
        elif tag == "h1":
            self._in_h1 = True
        elif tag == "main":
            self._in_main = True

    def handle_endtag(self, tag: str) -> None:
        if tag == "script" and self._in_jsonld:
            self.jsonld.append("".join(self._jsonld))
            self._in_jsonld = False
        elif tag == "h1":
            self._in_h1 = False
        elif tag == "main":
            self._in_main = False

    def handle_data(self, data: str) -> None:
        if self._in_jsonld:
            self._jsonld.append(data)
        if self._in_h1:
            self.h1_parts.append(data)
        if self._in_main:
            self.main_parts.append(data)


failures = 0


def record(ok: bool, label: str, detail: str = "") -> None:
    global failures
    print(f"{'PASS' if ok else 'FAIL'} {label}{': ' + detail if detail else ''}")
    failures += not ok


def get(url: str, user_agent: str):
    redirects = RedirectCounter()
    opener = urllib.request.build_opener(redirects)
    request = urllib.request.Request(url, headers={"User-Agent": user_agent})
    started = time.perf_counter()
    try:
        response = opener.open(request, timeout=25)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        body = response.read()
        elapsed_ms = (time.perf_counter() - started) * 1000
        return response.status, response.geturl(), response.headers.get("Content-Type", ""), body, response.headers, redirects.count, elapsed_ms


for path in PAGES:
    requested = urljoin(BASE + "/", path.lstrip("/"))
    for label, agent in AGENTS.items():
        try:
            status, final, content_type, body, headers, redirects, elapsed = get(requested, agent)
        except Exception as error:
            record(False, f"{label} {requested}", str(error))
            continue

        record(status == 200, f"{label} {requested}", f"HTTP {status}; redirects={redirects}; {elapsed:.0f} ms; {content_type}")
        record("text/html" in content_type.lower(), f"HTML content type {requested}")
        parsed = PageParser()
        raw = body.decode("utf-8", errors="replace")
        parsed.feed(raw)
        robots = next((item.get("content", "") for item in parsed.meta if item.get("name", "").lower() == "robots"), "index, follow")
        indexable = "noindex" not in robots.lower() and "noindex" not in (headers.get("X-Robots-Tag") or "").lower()
        record(indexable, f"indexability directive {requested}")
        record(bool(parsed.h1_parts) and len(" ".join(parsed.main_parts).strip()) > 150, f"essential server HTML {requested}")
        canonical_ok = len(parsed.canonicals) == 1 and urljoin(final, parsed.canonicals[0]) == final
        record(canonical_ok, f"canonical matches final URL {requested}", ", ".join(parsed.canonicals))
        schema_ok = bool(parsed.jsonld)
        for block in parsed.jsonld:
            try:
                json.loads(block)
            except json.JSONDecodeError:
                schema_ok = False
        record(schema_ok, f"JSON-LD parses {requested}", f"{len(parsed.jsonld)} block(s)")
        record(not CHALLENGE.search(raw), f"no challenge evidence in response {requested}")
        for header, expected in REQUIRED_HEADERS.items():
            record(headers.get(header) == expected, f"{header} {requested}", str(headers.get(header)))


legacy = BASE + "/how-to-brief-a-custom-cake-cebu/"
destination = BASE + "/journal/how-to-brief-a-custom-cake-cebu.html"
try:
    status, final, content_type, _, _, redirects, elapsed = get(legacy, AGENTS["standard browser-like GET"])
    record(status == 200 and final == destination and redirects == 1, f"legacy 404 redirect {legacy}", f"HTTP {status}; final={final}; redirects={redirects}; {elapsed:.0f} ms; {content_type}")
except Exception as error:
    record(False, f"legacy 404 redirect {legacy}", str(error))

faq_legacy = BASE + "/faq/index.html"
faq_destination = BASE + "/faq/"
try:
    status, final, content_type, _, _, redirects, elapsed = get(faq_legacy, AGENTS["standard browser-like GET"])
    record(status == 200 and final == faq_destination and redirects == 1, f"FAQ canonical redirect {faq_legacy}", f"HTTP {status}; final={final}; redirects={redirects}; {elapsed:.0f} ms; {content_type}")
except Exception as error:
    record(False, f"FAQ canonical redirect {faq_legacy}", str(error))


for path in ("/robots.txt", "/sitemap.xml", "/llms.txt"):
    url = BASE + path
    try:
        status, final, content_type, body, _, redirects, elapsed = get(url, AGENTS["standard browser-like GET"])
        record(status == 200, f"discovery resource {url}", f"HTTP {status}; redirects={redirects}; {elapsed:.0f} ms; {content_type}")
        if path == "/robots.txt":
            text = body.decode("utf-8", errors="replace")
            for agent in ("Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot", "ClaudeBot", "PerplexityBot"):
                record(bool(re.search(rf"(?im)^User-agent:\s*{re.escape(agent)}\s*$", text)), f"robots.txt declares {agent}")
            record("https://www.thewhitecakes.com/sitemap.xml" in text, "robots.txt names production sitemap")
        elif path == "/sitemap.xml":
            try:
                root = ET.fromstring(body)
                namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
                count = len(root.findall("s:url", namespace))
                record(count > 0, "sitemap XML parses", f"{count} URL(s)")
            except ET.ParseError as error:
                record(False, "sitemap XML parses", str(error))
        else:
            record(b"# The White Cakes" in body, "llms.txt has expected site identity")
    except Exception as error:
        record(False, f"discovery resource {url}", str(error))

print(f"\nResult: {'PASS' if failures == 0 else 'FAIL'} ({failures} failed check(s))")
sys.exit(1 if failures else 0)
