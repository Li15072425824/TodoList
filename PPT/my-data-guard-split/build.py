#!/usr/bin/env python3
"""把 src/ 下的片段按 @@DG 标记拼回单文件 HTML，并校验与源文件字节等价。

两阶段：
  1. @@DG-TABLE:tables/xxx.json@@  → 按 spec 渲染 table markup
       mode=raw    逐字还原 inner（保证无损）
       mode=struct 由 cls/style/cols/head/body 结构化生成（便于统一改造）
  2. @@DG:<相对路径>@@            → 展开片段文件（style/script 自动补回原标签）

用法:
  python3 build.py [输出文件名]      # 默认 dist/DataGuard.html
  python3 build.py --check           # 只拼装 + 校验，不落盘
"""
import os, re, sys, json, hashlib
import dg_table

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, 'src')
INDEX = os.path.join(SRC_DIR, 'index.html')
MARK_RE = re.compile(r'<!--@@DG:(.*?)@@-->')
TABLE_RE = re.compile(r'<!--@@DG-TABLE:(.*?)@@-->')

TABLE_CACHE = {}


def load_spec(rel):
    if rel in TABLE_CACHE:
        return TABLE_CACHE[rel]
    p = os.path.join(SRC_DIR, rel)
    spec = json.load(open(p, encoding='utf-8')) if os.path.isfile(p) else None
    TABLE_CACHE[rel] = spec
    return spec


def expand_tables(text, missing):
    def repl(m):
        rel = m.group(1)
        spec = load_spec(rel)
        if spec is None:
            missing.append(rel)
            return m.group(0)
        return dg_table.render_spec(spec)
    return TABLE_RE.sub(repl, text)


EXTRAS = os.path.join(ROOT, 'extras', 'js', 'dg-table.js')
INJECT_ANCHOR = '</body>'


def inject_component(html, warn):
    """把运行时组件注入到 </body> 之前。
    源文件不含它 → 不注入，保证 sha256 与原始文件一致；
    源文件已引用 DGTable 但缺组件 → 注入（sha256 自然不同，属预期）。"""
    if not os.path.isfile(EXTRAS):
        return html
    if not re.search(r'\bDGTable\.', html):
        return html
    js = open(EXTRAS, encoding='utf-8', newline='').read()
    i = html.rfind(INJECT_ANCHOR)
    if i < 0:
        warn.append('找不到 </body>，组件未注入')
        return html
    block = '<script>\r\n/* DGTable 运行时（extras/js/dg-table.js） */\r\n' + js + '</script>'
    return html[:i] + block + html[i:]


def main():
    args = [a for a in sys.argv[1:]]
    check_only = '--check' in args
    args = [a for a in args if not a.startswith('--')]
    out = args[0] if args else os.path.join(ROOT, 'dist', 'DataGuard.html')

    index = open(INDEX, encoding='utf-8', newline='').read()
    meta_path = os.path.join(ROOT, 'manifest.json')
    meta = json.load(open(meta_path, encoding='utf-8')) if os.path.isfile(meta_path) else {}
    tags = {f['file']: f.get('tag') for f in meta.get('files', [])}

    missing, depth_guard = [], 0

    # 阶段 1：表格 spec（表格标记可能出现在页面片段里，所以先展开 index，再展开片段）
    index = expand_tables(index, missing)

    def repl(m):
        rel = m.group(1)
        p = os.path.join(SRC_DIR, rel)
        if not os.path.isfile(p):
            missing.append(rel)
            return m.group(0)
        body = open(p, encoding='utf-8', newline='').read()
        if MARK_RE.search(body):
            depth_guard += 1
            return body
        body = expand_tables(body, missing)   # 片段内部也可能含表格标记
        tag = tags.get(rel)
        if tag:
            return tag + body + '</%s>' % tag[1:tag.find('>')].split()[0].lower()
        return body

    html = MARK_RE.sub(repl, index)

    if missing:
        sys.exit('缺少文件:\n  ' + '\n  '.join(missing))
    if depth_guard:
        sys.exit('片段内容里含 @@DG 标记（疑似嵌套/污染）')

    warn = []
    got = hashlib.sha256(html.encode()).hexdigest()
    want = meta.get('source_sha256')
    same = (want == got)
    print('拼装完成：%d 字符 / %d 行' % (len(html), html.count('\n') + 1))
    if want:
        print('sha256 %s (期望 %s)' % (got[:16], want[:16]))
        print('字节等价：' + ('✅ 一致' if same else '❌ 不一致'))

    html = inject_component(html, warn)
    for w in warn:
        print('  ⚠', w)
    if not same and want:
        print('（源文件已改动，sha256 差异属预期；差分核对 ↓）')

    if check_only:
        return 0 if (same or not want) else 1

    if check_only:
        return 0 if (same or not want) else 1
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print('已写出 →', os.path.abspath(out))
    return 0 if (same or not want) else 1


if __name__ == '__main__':
    sys.exit(main())
