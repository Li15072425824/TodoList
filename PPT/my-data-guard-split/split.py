#!/usr/bin/env python3
"""DataGuard 单文件原型 → 多文件工程 拆分器（无损 · 字节等价）。

设计
  src/index.html 保留所有"胶水"文本（doctype / html / head 标签 / body 标签 / 块间空白），
  每个被拆出的块在原位置替换为一行标记  <!--@@DG:<相对路径>@@-->，
  build.py 按标记展开拼回，输出与原文件 **逐字节一致**（sha256 校验）。

拆分粒度（按真实 HTML 结构；JS 里的 '<'+'/style>' 之类字面量不会被误判）
  <style>  → src/css/<名字>.css
  <script> → src/js/<名字>.js
  body 顶层 <div class="page" id="page-xxx"> → src/pages/page-xxx.html
  body 顶层其它块（抽屉/蒙层/sprite/构建徽标） → src/blocks/<n>-<id>.html

用法
  python3 split.py [源文件] [输出根目录]
"""
import os, re, sys, json, hashlib, shutil

SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser(
    '~/Downloads/DataGuard-质量档案-原型-v3.html')
ROOT = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, 'src')

MARK_RE = re.compile(r'<!--@@DG:(.*?)@@-->')

TOK = re.compile(
    r'(?P<comment><!--[\s\S]*?-->)'
    r'|(?P<doctype><![^>]*>)'
    r'|(?P<raw><(?P<rawname>script|style|textarea|title)\b[^>]*>[\s\S]*?</(?P=rawname)>)'
    r'|(?P<tag><(?P<close>/)?(?P<name>[a-zA-Z][\w-]*)(?P<attrs>[^>]*)>)',
    re.I)

# HTML void elements（不含 svg 的 path/circle 等：本文件里它们一半带闭合标签，
# 一半写成自闭合，统一按"有闭合标签才算开"处理，见 TOK 分支）
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
        'meta', 'param', 'source', 'track', 'wbr'}


def read(p):
    with open(p, encoding='utf-8', newline='') as f:
        return f.read()


def line_of(s, pos):
    return s.count('\n', 0, pos) + 1


def tokens(s):
    """Yield dict(kind, name, start, end, text) — raw blocks atomic."""
    for m in TOK.finditer(s):
        if m.group('comment'):
            yield dict(kind='comment', name=None, start=m.start(),
                       end=m.end(), text=m.group(0))
        elif m.group('doctype'):
            yield dict(kind='doctype', name='!doctype', start=m.start(),
                       end=m.end(), text=m.group(0))
        elif m.group('raw'):
            yield dict(kind='raw', name=m.group('rawname').lower(), start=m.start(),
                       end=m.end(), text=m.group(0))
        else:
            yield dict(kind='close' if m.group('close') else 'open',
                       name=m.group('name').lower(), start=m.start(), end=m.end(),
                       text=m.group(0),
                       selfclose=m.group('attrs').rstrip().endswith('/'))


def suggest(text, s, pos):
    head = text[:text.find('>') + 1]
    m = re.search(r'data-src="([^"]+)"', head)
    if m:
        return os.path.splitext(os.path.basename(m.group(1)))[0]
    m = re.search(r'id="([^"]+)"', head)
    if m:
        return m.group(1)
    return 'inline-L%05d' % line_of(s, pos)


def safe(x):
    return re.sub(r'[^\w.\-]+', '_', x).strip('_') or 'unnamed'


def title_of(text, kind=''):
    """抽人类可读标题写进 manifest，供 LOCATE.md 用。
    page → 面包屑「质量体检 / 一键体检」；script/style → 开头 /* 注释第一行。"""
    if kind == 'page':
        i = text.find('class="crumb"')
        if i >= 0:
            end = text.find('</div>', i)
            seg = text[i:end] if end > 0 else text[i:i + 600]
            parts = re.split(r'<span[^>]*>\s*/\s*</span>', seg)
            parts = [re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', x)).strip() for x in parts]
            parts = [p for p in parts if p and 'class=' not in p]
            parts = [p for p in parts if p not in ('—', '-')]
            if parts:
                return (' / '.join(parts))[:60]
        if 'page-login' in text[:400]:
            return '登录页'
        m = re.search(r'class="nav-grp-lb"[^>]*>([^<]+)', text)
        if m:
            return m.group(1).strip()[:60]
        return ''
    head = text[:text.find('>') + 1] if text.lstrip().startswith('<') else ''
    body = text[len(head):] if head else text
    m = re.search(r'/\*\s*(.{0,90}?)\s*(\*/|$)', body, re.S)
    if m:
        t = re.sub(r'[\r\n]+', ' ', m.group(1)).strip()
        t = re.sub(r'[=\-·]{2,}', '', t).strip(' =·-/')
        if t:
            return t[:60]
    return ''


class Alloc:
    def __init__(self):
        self.n = {}

    def __call__(self, sub, stem, ext):
        stem = safe(stem)
        cand = '%s/%s%s' % (sub, stem, ext)
        k = self.n.get(cand, 0)
        self.n[cand] = k + 1
        return '%s/%s-%d%s' % (sub, stem, k + 1, ext) if k else cand


def body_blocks(s):
    """Return (body_inner_start, body_inner_end, [(start, end)] of top-level body blocks)."""
    body_open = body_close = None
    for t in tokens(s):
        if t['kind'] == 'open' and t['name'] == 'body' and body_open is None:
            body_open = t['end']
        elif t['kind'] == 'close' and t['name'] == 'body':
            body_close = t['start']
            break
    if body_open is None or body_close is None:
        raise SystemExit('找不到 body 边界')

    blocks, stack, open_pos = [], [], None
    for t in tokens(s):
        if t['start'] < body_open or t['end'] > body_close:
            continue
        k, nm = t['kind'], t['name']
        if k == 'raw':
            # body 级裸 script（未闭合在 head/body 之外的情况不会出现）
            continue
        if k == 'open':
            if nm in VOID or t.get('selfclose'):
                continue
            if not stack:
                open_pos = t['start']
            stack.append((nm, t['start']))
        elif k == 'close':
            if not stack:
                continue
            # 容错配对：向上找最近的同名开标签，丢弃跨层未闭合的（本文件实测 0 次）
            for i in range(len(stack) - 1, -1, -1):
                if stack[i][0] == nm:
                    del stack[i:]
                    break
            if not stack:
                blocks.append((open_pos, t['end']))
                open_pos = None
    if stack:
        raise SystemExit('body 顶层块未闭合: %r' % [x[0] for x in stack][:5])
    return body_open, body_close, blocks


def main():
    s = read(SRC)
    orig_sha = hashlib.sha256(s.encode()).hexdigest()
    if MARK_RE.search(s):
        sys.exit('源文件已含 @@DG 标记，拒绝重复拆分')

    if os.path.isdir(SRC_DIR):
        shutil.rmtree(SRC_DIR)
    for d in ('css', 'js', 'pages', 'blocks'):
        os.makedirs(os.path.join(SRC_DIR, d), exist_ok=True)
    alloc = Alloc()
    manifest = []

    # ---------- pass 1: <style> / <script> 全量抽取 ----------
    pieces, idx = [], 0
    for t in tokens(s):
        if t['kind'] != 'raw' or t['name'] not in ('style', 'script'):
            continue
        idx += 1
        ext = '.css' if t['name'] == 'style' else '.js'
        sub = 'css' if t['name'] == 'style' else 'js'
        rel = alloc(sub, suggest(t['text'], s, t['start']), ext)
        pieces.append((t['start'], t['end'], rel, t['text'], t['name']))

    for st, en, rel, text, kind in pieces:
        opentag = text[:text.find('>') + 1]
        with open(os.path.join(SRC_DIR, rel), 'w', encoding='utf-8', newline='') as f:
            f.write(text[len(opentag):-len('</%s>' % kind)])  # 去掉外层 <style>/<script> 标签
        manifest.append(dict(file=rel, kind=kind, src_line=line_of(s, st),
                             tag=opentag,
                             lines=text.count('\n') + 1, bytes=len(text.encode()),
                             title=title_of(text)))

    s1 = s
    for st, en, rel, *_ in sorted(pieces, key=lambda x: -x[0]):
        s1 = s1[:st] + ('<!--@@DG:%s@@-->' % rel) + s1[en:]

    # ---------- pass 2: body 顶层块 ----------
    _, _, blocks = body_blocks(s1)
    n_page = n_blk = 0
    extracted = []
    for st, en in blocks:
        text = s1[st:en]
        head = text[:text.find('>') + 1]
        attr = dict(re.findall(r'(\w[\w-]*)\s*=\s*"([^"]*)"', head))
        if re.search(r'class="page[ "]', head):
            n_page += 1
            sub, stem = 'pages', attr.get('id') or 'page-%02d' % n_page
            kind = 'page'
        else:
            n_blk += 1
            sub, stem = 'blocks', '%02d-%s' % (n_blk, attr.get('id') or 'block')
            kind = 'block'
        rel = alloc(sub, stem, '.html')
        extracted.append((st, en, rel, text, kind))

    for st, en, rel, text, kind in extracted:
        with open(os.path.join(SRC_DIR, rel), 'w', encoding='utf-8', newline='') as f:
            f.write(text)
        manifest.append(dict(file=rel, kind=kind, src_line=line_of(s, st),
                             lines=text.count('\n') + 1, bytes=len(text.encode()),
                             title=title_of(text, kind)))

    for st, en, rel, *_ in sorted(extracted, key=lambda x: -x[0]):
        s1 = s1[:st] + ('<!--@@DG:%s@@-->' % rel) + s1[en:]

    with open(os.path.join(SRC_DIR, 'index.html'), 'w', encoding='utf-8', newline='') as f:
        f.write(s1)

    meta = dict(source=os.path.abspath(SRC), source_sha256=orig_sha,
                source_bytes=len(s.encode()), source_lines=s.count('\n') + 1,
                marker_tpl='<!--@@DG:{rel}@@-->',
                counts={k: sum(1 for m in manifest if m['kind'] == k)
                        for k in ('style', 'script', 'page', 'block')},
                files=manifest)
    with open(os.path.join(ROOT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print('拆分完成 →', SRC_DIR)
    print('  片段 %d：style %d / script %d / page %d / block %d' %
          (len(manifest), meta['counts']['style'], meta['counts']['script'],
           meta['counts']['page'], meta['counts']['block']))
    print('  index.html 剩 %d 行 / 原 %d 行' %
          (s1.count('\n') + 1, meta['source_lines']))


if __name__ == '__main__':
    main()
