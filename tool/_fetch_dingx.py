#!/usr/bin/env python3
"""抓取 blog.dingx.cc「认知」分类文章（10 篇）并转换为 Markdown -> tool/丁叔博客/"""
import os
import re
import html
import json
import urllib.request
from html.parser import HTMLParser

SITE = "https://blog.dingx.cc"
INDEX_URL = SITE + "/archive/?category=%E8%AE%A4%E7%9F%A5"
OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "丁叔博客")
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"}


def fetch(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode("utf-8", "ignore")


def plain(frag):
    frag = re.sub(r"<[^>]+>", "", frag)
    frag = html.unescape(frag).replace("​", "")
    return re.sub(r"\s+", " ", frag).strip()


def strip_svg(frag):
    return re.sub(r"<svg.*?</svg>", "", frag, flags=re.S)


def extract(doc):
    info = {}
    title_m = re.search(r'<div data-pagefind-body data-pagefind-weight="10"[^>]*>([^<]+)', doc)
    info["title"] = html.unescape(title_m.group(1).strip()) if title_m else "untitled"

    m = re.search(r'<div class="text-sm">(\d+) 字</div>', doc)
    info["words"] = m.group(1) if m else ""
    m = re.search(r'<div class="text-sm">(\d+) 分钟</div>', doc)
    info["minutes"] = m.group(1) if m else ""
    m = re.search(r'<meta name="description" content="([^"]*)"', doc)
    info["description"] = html.unescape(m.group(1)) if m else ""

    # meta row (dates / category / tags)
    start = doc.find('class="post-meta-root')
    meta = strip_svg(doc[start:start + 6000]) if start != -1 else ""
    dates = re.findall(r'<span class="text-50 text-sm font-medium"[^>]*>(\d{4}-\d{2}-\d{2})</span>', meta)
    info["pub"] = dates[0] if dates else ""
    info["category"] = ""
    info["tags"] = []
    m = re.search(r'href="/archive/\?category=[^"]*"[^>]*>(.*?)</a>', meta, re.S)
    if m:
        info["category"] = plain(m.group(1))
    for t in re.findall(r'href="/archive/\?tag=[^"]*"[^>]*>(.*?)</a>', meta, re.S):
        v = plain(t)
        if v and v not in info["tags"]:
            info["tags"].append(v)

    # JSON-LD for category / updated date
    for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>', doc, re.S):
        try:
            data = json.loads(blk)
        except Exception:
            continue
        objs = data if isinstance(data, list) else [data]
        for o in objs:
            if isinstance(o, dict) and o.get("articleSection") and not info["category"]:
                info["category"] = o["articleSection"]
            if isinstance(o, dict) and o.get("dateModified"):
                info["updated"] = o["dateModified"][:10]

    # cover image
    m = re.search(r'<div id="post-cover".*?<img src="([^"]+)"', doc, re.S)
    info["cover"] = m.group(1) if m else ""

    # body
    bstart = doc.find('<div data-pagefind-body class="prose')
    body = doc[bstart:]
    body = body[body.find(">") + 1:]
    cuts = [body.find('<div class="mb-6 rounded-xl'), body.find("</footer>"), body.find("文章分享")]
    cuts = [c for c in cuts if c != -1]
    if cuts:
        body = body[:min(cuts)]
    body = re.sub(r"<a class=\"anchor\" href=\"#[^\"]*\"><span class=\"anchor-icon\"[^>]*>#</span></a>", "", body)
    body = re.sub(r"<span class=\"anchor-icon\"[^>]*>#</span>", "", body)
    body = re.sub(r"<a href=\"#[^\"]*\"[^>]*><span>#</span></a>", "", body)
    info["body"] = body
    return info


class MD(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
        self.stack = []
        self.in_pre = False
        self.in_table = False
        self.rows = []
        self.row = []
        self.cell = None
        self.h_levels = []
        self.seen_heads = []

    # ---------- helpers ----------
    def add(self, s):
        self.out.append(s)

    def blank(self):
        if self.out and not self.out[-1].endswith("\n\n"):
            self.add("\n\n")

    # ---------- parser hooks ----------
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "br":
            self.add("\n")
            return
        if tag == "hr":
            self.blank()
            self.add("---\n\n")
            return
        if tag == "img":
            src = a.get("src", "")
            alt = a.get("alt", "")
            if src:
                self.blank()
                self.add(f"![{alt}]({src})\n\n")
            return
        if tag == "figure":
            self.blank()
            return
        if tag == "figcaption":
            # caption text usually duplicates the image alt -> skip it
            self.stack.append("figcaption")
            return
        if tag == "table":
            self.in_table = True
            self.rows, self.row = [], []
            return
        if self.in_table:
            if tag == "tr":
                self.row = []
            elif tag in ("td", "th"):
                self.cell = []
            return
        if self.in_pre:
            self.stack.append(tag)
            return
        self.stack.append(tag)
        if re.fullmatch(r"h[1-6]", tag):
            self.blank()
            lv = {"h1": 2, "h2": 2, "h3": 3, "h4": 4, "h5": 5, "h6": 6}[tag]
            self.add("\n" + "#" * lv + " ")
        elif tag == "ul":
            self.blank()
        elif tag == "ol":
            self.blank()
        elif tag == "li":
            # list marker; ordered lists still use '-'
            self.add("\n- ")
        elif tag == "blockquote":
            self.blank()
        elif tag == "pre":
            self.blank()
            self.add("```\n")
            self.in_pre = True
        elif tag == "code" and not self.in_pre:
            self.add("`")
        elif tag == "strong":
            self.add("**")
        elif tag == "em":
            self.add("*")

    def handle_endtag(self, tag):
        if tag in ("br", "hr", "img"):
            return
        if self.in_table:
            if tag in ("td", "th"):
                self.row.append(" ".join(self.cell).strip() if self.cell else "")
                self.cell = None
            elif tag == "tr":
                self.rows.append(self.row)
            elif tag == "table":
                self.in_table = False
                if self.rows:
                    widths = [len(r) for r in self.rows]
                    n = max(widths)
                    self.blank()
                    for i, r in enumerate(self.rows):
                        r += [""] * (n - len(r))
                        self.add("| " + " | ".join(v.replace("|", "\\|") for v in r) + " |\n")
                        if i == 0:
                            self.add("|" + "|".join([" --- "] * n) + "|\n")
                    self.add("\n")
            return
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        if self.in_pre and tag == "pre":
            self.in_pre = False
            self.add("\n```\n\n")
            return
        if re.fullmatch(r"h[1-6]", tag):
            self.add("\n\n")
        elif tag == "figure":
            self.add("\n\n")
        elif tag == "figcaption":
            self.add("\n\n")
        elif tag == "p":
            self.blank()
        elif tag in ("ul", "ol"):
            self.blank()
        elif tag == "blockquote":
            self.blank()
        elif tag == "code" and not self.in_pre:
            self.add("`")
        elif tag == "strong":
            self.add("**")
        elif tag == "em":
            self.add("*")

    def handle_data(self, data):
        if self.in_table and self.cell is not None:
            self.cell.append(re.sub(r"\s+", " ", html.unescape(data)).strip())
            return
        if self.in_pre:
            self.add(data)
            return
        if self.stack and self.stack[-1] == "figcaption":
            return
        self.add(re.sub(r"\s+", " ", html.unescape(data)))

    # ---------- finalize ----------
    def result(self):
        txt = "".join(self.out)
        txt = re.sub(r"[ \t]+\n", "\n", txt)
        txt = re.sub(r"\n[ \t]+", "\n", txt)
        txt = re.sub(r"\n{3,}", "\n\n", txt)
        txt = txt.replace("​", "")
        # collapse nested emphasis (** ** -> **) produced by <strong><strong>
        txt = re.sub(r"\*{4,}", "**", txt)
        txt = re.sub(r"\*\*\s*\*\*", "", txt)
        # clean empty headings / stray markers
        txt = re.sub(r"\n#+\s*\n", "\n", txt)
        return txt.strip()


def safe(name):
    return re.sub(r'[/\\:*?"<>|\s]', "-", name).strip("-")


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    doc = fetch(INDEX_URL)
    posts = []
    for m in re.finditer(r'href="(/posts/[^"]+)"', doc):
        if m.group(1) not in posts:
            posts.append(m.group(1))
    # keep only 认知 category posts (sitemap order), verify via page
    print(f"found {len(posts)} post links")

    written = []
    for path in posts:
        url = SITE + path
        try:
            d = fetch(url)
        except Exception as e:
            print("FAIL", url, e)
            continue
        info = extract(d)
        if info["category"] != "认知":
            print("SKIP (category=%s):" % info["category"], url)
            continue
        md_body = MD()
        md_body.feed(info["body"])
        body = md_body.result()
        # drop duplicate title line at the top of body
        body = re.sub(r"^#{1,3}\s*" + re.escape(info["title"]) + r"\s*\n+", "", body)

        fm = [
            "---",
            f'title: "{info["title"]}"',
            "author: 丁叔",
            f"date: {info['pub']}",
            f"updated: {info.get('updated', info['pub'])}",
            f"category: {info['category']}",
            f"tags: [{', '.join(info['tags'])}]",
            f"words: {info['words']}",
            f"reading_time: {info['minutes']} 分钟",
        ]
        if info["cover"]:
            fm.append(f"cover: {info['cover']}")
        fm += [f"source: {url}", "license: CC BY-NC-SA 4.0", "---", ""]

        md = "\n".join(fm) + f"# {info['title']}\n\n"
        if info["description"]:
            md += f"> {info['description']}\n\n"
        md += body + "\n\n---\n\n"
        md += (
            "## 文章信息\n\n| 项 | 内容 |\n|---|---|\n"
            "| 作者 | 丁叔 |\n"
            f"| 发布日期 | {info['pub']} |\n"
            f"| 最后更新 | {info.get('updated', info['pub'])} |\n"
            f"| 分类 | {info['category']} |\n"
            f"| 标签 | {', '.join(info['tags']) or '—'} |\n"
            f"| 字数 | {info['words']} 字 |\n"
            f"| 阅读时长 | {info['minutes']} 分钟 |\n"
            "| 许可协议 | CC BY-NC-SA 4.0 |\n"
            f"| 原文链接 | {url} |\n"
        )
        fname = safe(info["title"]) + ".md"
        with open(os.path.join(OUT_DIR, fname), "w", encoding="utf-8") as f:
            f.write(md)
        written.append((info["pub"], info["title"], fname, info["words"], info["minutes"]))
        print("OK", info["pub"], info["title"], "->", fname, f"tags={info['tags']}")

    written.sort(reverse=True)
    idx = ["---", "title: 丁叔博客·认知分类", f"source: {INDEX_URL}", "---", "",
           "# 丁叔博客 · 认知分类", "", f"共 {len(written)} 篇文章（按发布时间倒序）", "",
           "| 发布日期 | 标题 | 字数 | 阅读 |", "|---|---|---|---|"]
    for pub, title, fname, words, minutes in written:
        idx.append(f"| {pub} | [{title}](./{fname}) | {words} | {minutes} 分钟 |")
    idx.append("")
    with open(os.path.join(OUT_DIR, "00-索引.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(idx))
    print("written", len(written))


if __name__ == "__main__":
    main()
