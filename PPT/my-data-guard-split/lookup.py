#!/usr/bin/env python3
"""生成 LOCATE.md ——「我要改 X → 只读这几个文件」速查表。

用法
  python3 lookup.py               # 生成/刷新 LOCATE.md
  python3 lookup.py 工单         # 按关键词检索：命中的页面/脚本/样式

打分依据（启发式）：
  page 片段的 id / class / onXxx() 函数名 → 在哪个 js 里被大量引用、在哪个 css 里被选择器匹配
"""
import os, re, json, sys, collections

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
OUT = os.path.join(ROOT, 'LOCATE.md')

GENERIC_IDS = {'app', 'main', 'content', 'topbar', 'crumb', 'sidePanel', 'side-panel'}
GENERIC_CLS = {'page', 'app', 'main', 'content', 'sidebar', 'topbar', 'btn', 'card',
               'row', 'col', 'wrap', 'box', 'on', 'active', 'flex'}


def read(p):
    with open(p, encoding='utf-8', newline='') as f:
        return f.read()


def ids_of(t):
    return set(re.findall(r'\bid="([^"]+)"', t))


def classes_of(t):
    out = set()
    for m in re.findall(r'\bclass="([^"]*)"', t):
        out.update(w for w in m.split() if w)
    return out


def funcs_of(t):
    return set(re.findall(
        r'\bon(?:click|input|change|keydown|keyup|blur|focus|submit|mouseenter)="([A-Za-z_$][\w$]*)\s*\(', t))


def load():
    meta = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    files = {m['file']: m for m in meta['files']}
    by = lambda kind: sorted(f for f, m in files.items() if m['kind'] == kind)
    return meta, files, by('page'), by('script'), by('style'), by('block')


def score(pages, scripts, styles, ptxt, jtxt, ctxt):
    """For each page, rank scripts/styles by lexical evidence."""
    all_ids = collections.Counter()
    for t in ptxt.values():
        all_ids.update(ids_of(t))
    common = {i for i, n in all_ids.items() if n >= 4}  # 出现在 4+ 页的 id 视为通用

    res = {}
    for p, t in ptxt.items():
        pids = {i for i in ids_of(t) if i not in GENERIC_IDS and i not in common}
        if not pids:
            pids = {i for i in ids_of(t) if i not in GENERIC_IDS}
        pcls = {c for c in classes_of(t) if c not in GENERIC_CLS}
        pfn = funcs_of(t)

        js = []
        for s in scripts:
            b = jtxt[s]
            hit = sum(1 for i in pids if re.search(r'[#\'"(\s.]%s[\'"\s),]' % re.escape(i), b))
            fhit = sum(1 for f in pfn if re.search(r'\b%s\b' % re.escape(f), b))
            js.append((hit * 3 + fhit * 2, hit, fhit, s))
        js.sort(key=lambda x: (-x[0], x[3]))
        top_js = [(s, h, f) for sc, h, f, s in js if sc > 0][:3]

        cs = []
        for s in styles:
            b = ctxt[s]
            hit = sum(1 for c in pcls if re.search(r'\.%s(?![\w-])' % re.escape(c), b))
            idhit = sum(1 for i in pids if re.search(r'#%s(?![\w-])' % re.escape(i), b))
            cs.append((hit + idhit * 2, s))
        cs.sort(key=lambda x: -x[0])
        top_css = [s for sc, s in cs if sc > 0][:3]
        res[p] = (top_js, top_css)
    return res


def table_index():
    """tables/*.json → (文件名, 摘要)；摘要取 id / class / 表头首列，方便肉眼定位。"""
    d, out = os.path.join(SRC, 'tables'), []
    if not os.path.isdir(d):
        return out
    for n in sorted(os.listdir(d)):
        if not n.endswith('.json'):
            continue
        s = json.load(open(os.path.join(d, n), encoding='utf-8'))
        bits = [n[:-5]]
        for k, v in s.get('attrs') or []:
            if k == 'id' and v:
                bits.append('#' + v)
            elif k == 'class' and v:
                bits.append('.' + v.replace(' ', '.'))
        if s.get('head'):
            bits.append('表头「%s…」' % ' '.join(str(s['head'][0]).split())[:16])
        elif s.get('theadRaw'):
            m = re.search(r'<th[^>]*>([\s\S]{1,40})</th>', s['theadRaw'])
            if m:
                txt = ' '.join(re.sub(r'<[^>]+>', '', m.group(1)).split())[:16]
                if txt:
                    bits.append('表头「%s…」' % txt)
        out.append((n, ' · '.join(bits)))
    return out


def render(meta, files, pages, scripts, styles, blocks, res):
    idx_lines = files['index.html']['lines'] if 'index.html' in files else read(
        os.path.join(SRC, 'index.html')).count('\n') + 1
    tables = table_index()
    L = ['# DataGuard 原型 · 改动定位速查', '',
         '> `lookup.py` 自动生成。要改哪页就读下面那一行的文件，**不要通读 `src/index.html`**（它只有 %d 行骨架+标记）。'
         % idx_lines, '']
    for p in pages:
        m = files[p]
        pid = re.search(r'id="(page-[\w-]+)"', ptxt_get(p))
        title = (m.get('title') or '').strip()
        name = (pid.group(1)[5:] if pid else os.path.basename(p)[:-5])
        L.append('## `%s`%s' % (name, (' · ' + title) if title else ''))
        L.append('- 页面 HTML：`src/%s` — %d行/%dB' % (p, m['lines'], m['bytes']))
        for s, h, f in res[p][0]:
            t = files[s].get('title', '')
            L.append('- 逻辑 JS：`src/%s` — %d行%s' %
                     (s, files[s]['lines'], (' · ' + t) if t else ''))
        for s in res[p][1]:
            L.append('- 样式 CSS：`src/%s` — %d行' % (s, files[s]['lines']))
        L.append('')
    L.append('## 弹窗 / 抽屉 / 蒙层 / 全局块')
    for b in blocks:
        t = files[b].get('title', '')
        L.append('- `src/%s` — %d行%s' % (b, files[b]['lines'], (' · ' + t) if t else ''))
    L += ['', '## 表格（规格在独立 JSON，页面里只有一行指令）']
    for tbl_name, meta in tables:
        L.append('- `src/tables/%s` — %s' % (tbl_name, meta))
    L += ['', '> 改表头/列宽/整表样式 → 改 `src/tables/*.json`；',
          '> 改行动态逻辑 → 改对应页面的 JS；组件 API 见 `README.md`「表格公共组件」。', '']
    L += ['', '## 全局', '- 入口壳 `src/index.html` — %d行' % idx_lines,
          '- 全量清单 `manifest.json`（每片段的源行号/行数/字节数/标题）',
          '- 表格组件 `extras/js/dg-table.js`（运行时 DGTable）/ 渲染器 `dg_table.py`', '']
    return '\n'.join(L)


_ptxt = {}


def ptxt_get(p):
    return _ptxt.get(p, '')


def main():
    global _ptxt
    meta, files, pages, scripts, styles, blocks = load()
    ptxt = {p: read(os.path.join(SRC, p)) for p in pages}
    jtxt = {s: read(os.path.join(SRC, s)) for s in scripts}
    ctxt = {s: read(os.path.join(SRC, s)) for s in styles}
    _ptxt = ptxt
    res = score(pages, scripts, styles, ptxt, jtxt, ctxt)

    kw = ' '.join(sys.argv[1:]).strip().lower()
    if kw:
        hits = []
        for p in pages:
            t = ptxt[p].lower()
            n = t.count(kw)
            if n:
                hits.append((n, p))
        for s in scripts:
            n = jtxt[s].lower().count(kw)
            if n:
                hits.append((n, s))
        for s in styles:
            n = ctxt[s].lower().count(kw)
            if n:
                hits.append((n, s))
        tdir = os.path.join(SRC, 'tables')
        if os.path.isdir(tdir):
            for n in sorted(os.listdir(tdir)):
                if n.endswith('.json'):
                    c = read(os.path.join(tdir, n)).lower().count(kw)
                    if c:
                        hits.append((c, 'tables/' + n))
        if not hits:
            print('无命中：', kw)
            return
        for n, f in sorted(hits, key=lambda x: -x[0])[:12]:
            meta = files.get(f) or {}
            print('%5d×  src/%s  %s' % (n, f, meta.get('title', '') or
                                        ('表格 spec' if f.startswith('tables/') else '')))
        return

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(render(meta, files, pages, scripts, styles, blocks, res))
    print('已生成', OUT)


if __name__ == '__main__':
    main()
