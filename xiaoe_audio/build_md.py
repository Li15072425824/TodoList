import os, json, re
BASE = "/Users/lixing/WorkRep/TodoList/xiaoe_audio"
TXT = f"{BASE}/txt"
OUT = "/Users/lixing/WorkRep/TodoList/丁叔音频文字稿"
os.makedirs(OUT, exist_ok=True)
manifest = json.load(open(f"{BASE}/audio_urls.json"))
def safe(s): return "".join(c for c in s if c not in '/\\:*?"<>|').strip()
safe_re = None
END = '。？！?!'
CONNECT = ('就','那','所以','而','但是','另外','接下来','然后','此时','如果','你','这','他','她','我','因为','同时','这些','这个','那种','这种','好','也','还','当','在','第','既','并','而且','但','可')

def _sents(p):
    parts, buf = [], ''
    for ch in p:
        buf += ch
        if ch in END:
            parts.append(buf)
            buf = ''
    if buf.strip():
        if parts:
            parts[-1] += buf
        else:
            parts.append(buf)
    return [x.strip() for x in parts if x.strip()]

def _split_on_connect(p, lo=110, hi=250):
    """在连接词处切分。只插入换行，不增删任何字符。"""
    cut = None
    for i in range(lo, min(hi, len(p))):
        if p.startswith(CONNECT, i):
            cut = i
    if cut is None:
        for i in range(lo, min(hi + 60, len(p))):
            if p[i] in '，,;；':
                cut = i + 1
    if cut is None and len(p) > hi:
        cut = hi
    return (p[:cut], p[cut:]) if cut else None

def _rebalance(para, target=190, hard_max=340):
    out, rest = [], para
    while len(rest) > hard_max:
        r = _split_on_connect(rest, lo=int(target * 0.55), hi=hard_max)
        if not r:
            break
        head, rest = r
        out.append(head)
    out.append(rest)
    return out

def paragraphs(text, target=None):
    """按句子重组为可读段落；转写缺失句号的长串按连接词切成短段。
    只调整换行（空白），绝不修改正文任何字符。"""
    target = target or 190
    merged = []
    for s in _sents(text):
        if merged and len(s) <= 14:
            merged[-1] += s
        else:
            merged.append(s)
    blocks = []
    for s in merged:
        if len(s) > 340:
            parts_, rest = [], s
            while len(rest) > 340:
                sp = _split_on_connect(rest, lo=120, hi=300)
                if not sp:
                    break
                parts_.append(sp[0])
                rest = sp[1]
            parts_.append(rest)
            blocks.extend(parts_)
        else:
            blocks.append(s)
    out, buf = [], ''
    for s in blocks:
        buf += s
        if len(buf) >= target:
            out.append(buf)
            buf = ''
    if buf:
        out.append(buf)
    if len(out) > 1 and len(out[-1]) < 50:
        out[-2] += out[-1]
        out.pop()
    final = []
    for p in out:
        final.extend(_rebalance(p))
    if len(final) > 1 and len(final[-1]) < 50:
        final[-2] += final[-1]
        final.pop()
    return '\n\n'.join(final)
def fmt_ts(sec):
    sec = int(sec)
    return f"{sec//3600:02d}:{(sec%3600)//60:02d}:{sec%60:02d}" if sec>=3600 else f"{sec//60:02d}:{sec%60:02d}"
cols = {}
seen = set()
for x in manifest:
    k = (x["col"], x["title"])
    if k in seen: continue
    seen.add(k)
    cols.setdefault(x["col"], []).append(x["title"])
for col, titles in cols.items():
    parts = [f"# {col} · 音频文字稿", f"\n> 来源：小鹅通「{col}」专栏，共 {len(titles)} 期。音频自动转写（Whisper large-v3-turbo），可能有少量识别误差。"]
    for t in titles:
        path = os.path.join(TXT, f"{col}_{safe(t)}.txt")
        if not os.path.exists(path): parts.append(f"\n---\n\n## {t}\n\n（转写缺失）"); continue
        text = open(path).read().strip()
        segex = path.replace(".txt", ".seg.json")
        segs = json.load(open(segex)) if os.path.exists(segex) else []
        dur = segs[-1]["e"] if segs else 0
        parts.append(f"\n---\n\n## {t}\n\n*时长约 {fmt_ts(dur)} · {len(text)} 字*\n\n{paragraphs(text)}")
    mdpath = os.path.join(OUT, f"{col}_文字稿.md")
    open(mdpath, "w").write("\n".join(parts).strip() + "\n")
    print("wrote", mdpath)
idx = ["# 丁叔音频文字稿 · 总目录", "\n本文档由小鹅通「充电日：价值」「治聊室v3.0」两个专栏的音频自动转写整理。"]
for col, titles in cols.items():
    idx.append(f"\n## {col}（{len(titles)} 期）\n")
    for t in titles: idx.append(f"- {t}")
open(os.path.join(OUT, "README.md"), "w").write("\n".join(idx).strip() + "\n")
print("wrote README")
