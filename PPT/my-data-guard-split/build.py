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

Vue 增量迁移（免构建）：
  3. <!--@@DG-VUE:tables/xxx.json@@-->
     → <script type="application/json" id="dg-spec-xxx">{src/vue/tables/xxx}</script>
     若产物含该标记，build 会在 </body> 前依次注入
     vue.global.prod.js、src/vue/DgTable.js、src/vue/mount.js
     未使用该标记的产物完全不受影响（不注入、sha256 不变）。
"""
import os, re, sys, json, hashlib
import dg_table

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, 'src')
INDEX = os.path.join(SRC_DIR, 'index.html')
MARK_RE = re.compile(r'<!--@@DG:(.*?)@@-->')
TABLE_RE = re.compile(r'<!--@@DG-TABLE:(.*?)@@-->')
VUE_RE = re.compile(r'<!--@@DG-VUE:(.*?)@@-->')

TABLE_CACHE = {}

VUE_SPECS = []          # 本产物用到的 Vue 表 id（用于注入运行时）
VUE_SPEC_DIR = os.path.join(SRC_DIR, 'vue', 'tables')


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


def expand_vue(text, missing):
    """@@DG-VUE:tables/xxx.json@@ → 内嵌 spec 的 script 标签。

    spec 不是直接塞原文件：先取 src/vue/tables/<same>（Vue 模型），
    没有则回落到 spec_to_vue 的即时转换？——不。刻意只认已转换的 Vue 模型，
    保证 '哪些表已经切到 Vue' 在文件系统上可见、可审查。"""
    def repl(m):
        rel = m.group(1)
        dst = os.path.join(VUE_SPEC_DIR, os.path.basename(rel))
        if not os.path.isfile(dst):
            missing.append('src/vue/tables/' + os.path.basename(rel))
            return m.group(0)
        spec = json.load(open(dst, encoding='utf-8'))
        sid = spec.get('id') or os.path.splitext(os.path.basename(rel))[0]
        VUE_SPECS.append(sid)
        payload = json.dumps(spec, ensure_ascii=False, separators=(',', ':'))
        return ('<script type="application/json" id="dg-spec-%s">%s</script>'
                % (sid, payload.replace('</', '<\\/')))

    return VUE_RE.sub(repl, text)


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


VUE_RUNTIME = os.path.join(ROOT, 'extras', 'js', 'vue.global.prod.js')
VUE_COMPONENT = os.path.join(SRC_DIR, 'vue', 'DgTable.js')
VUE_MOUNT = os.path.join(SRC_DIR, 'vue', 'mount.js')


def to_crlf(text):
    """运行时文件以 LF 源码维护，拼进 CRLF 产物前统一换行。"""
    return text.replace('\r\n', '\n').replace('\n', '\r\n')


def inject_vue(html, warn):
    """产物里用了 @@DG-VUE 标记 → 在 </body> 前注入 Vue 运行时 + 组件 + 挂载脚本。
    没用标记的产物完全不碰，sha256 保持原样。"""
    if not VUE_SPECS:
        return html
    parts = []
    for path, label in ((VUE_RUNTIME, 'Vue 3 全局运行时'),
                        (VUE_COMPONENT, 'DgTable 组件（src/vue/DgTable.js）'),
                        (VUE_MOUNT, 'Vue 挂载（src/vue/mount.js）')):
        if not os.path.isfile(path):
            warn.append('缺少 %s，Vue 组件未注入' % path)
            return html
        src = to_crlf(open(path, encoding='utf-8', newline='').read())
        # 脚本正文里出现字面量 </script> 会让 HTML 解析器提前闭合标签，
        # 转义成 <\/script>（JS 里字符串/注释中两者语义等价）
        src = src.replace('</script>', '<\\/script>')
        parts.append('<script>\r\n/* %s */\r\n%s</script>' % (label, src))
    i = html.rfind(INJECT_ANCHOR)
    if i < 0:
        warn.append('找不到 </body>，Vue 组件未注入')
        return html
    return html[:i] + '\r\n'.join(parts) + html[i:]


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
        body = expand_vue(body, missing)      # 片段内部也可能含 Vue 表格标记
        body = expand_tables(body, missing)   # 片段内部也可能含表格标记
        tag = tags.get(rel)
        if tag:
            return tag + body + '</%s>' % tag[1:tag.find('>')].split()[0].lower()
        return body

    html = MARK_RE.sub(repl, index)
    html = expand_vue(html, missing)   # 片段展开完再扫一次，覆盖叶片级标记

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
    if VUE_SPECS:
        print('Vue 表格：%d 张（%s）' % (len(VUE_SPECS), ', '.join(VUE_SPECS)))
    html = inject_vue(html, warn)
    for w in warn:
        print('  ⚠', w)
    if not same and want:
        print('（源文件已改动，sha256 差异属预期；差分核对 ↓）')

    if check_only:
        return 0 if (same or not want) else 1

    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print('已写出 →', os.path.abspath(out))
    return 0 if (same or not want) else 1


if __name__ == '__main__':
    sys.exit(main())
