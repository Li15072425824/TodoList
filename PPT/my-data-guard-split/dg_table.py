#!/usr/bin/env python3
"""表格 spec 渲染器（Python 侧）。

唯一格式定义在这里；src/js/dg-table.js 是它的 JS 孪生实现。
改表格骨架格式 → 只改这两处。

spec 字段:
  mode    "raw" | "struct"
  attrs   [["class","…"],["data-page-node-id","…"],["style","…"]]（原顺序，逐字回写）
  cls/id/style  attrs 的派生视图（改样式时直接改 attrs 里的同名项）
  inner   mode=raw 时逐字还原的内部标记
  layout  "fixed" → 自动补 table-layout:fixed
  seams   {"pre","mid1","mid2","post"}  结构件之间的原始空白，保证逐字节一致
  cols    ["18%", ...]  列宽；colRaw 则整段 colgroup 原样输出
  head    ["体检ID", ...] 纯文本列头；theadRaw 则整段 thead 原样输出
  body    tbody 段（含行），原样保留
  empty   {"text", "colspan", "cls", "pad", "action":{"onclick","label"}}
"""


import re

# table 内部结构切分：前导空白 → colgroup? → 中间 → thead? → 中间 → tbody → 尾部
INNER_RE = re.compile(
    r'(?P<pre>[\s\S]*?)'
    r'(?:(?P<col><colgroup[^>]*>[\s\S]*?</colgroup>)(?P<mid1>[\s\S]*?))?'
    r'(?P<thead><thead[^>]*>[\s\S]*?</thead>)?'
    r'(?P<mid2>[\s\S]*?)'
    r'(?P<tbody><tbody[^>]*>[\s\S]*?</tbody>)'
    r'(?P<post>[\s\S]*)')


def esc_text(s):
    return (str(s).replace('&', '&amp;').replace('<', '&lt;')
            .replace('>', '&gt;').replace('"', '&quot;'))


def render_open_tag(spec):
    if spec.get('attrs') is not None:
        pairs = [list(a) for a in spec['attrs']]
        if spec.get('layout') == 'fixed' and not any(
                'table-layout' in (v or '') for k, v in pairs if k == 'style'):
            for a in pairs:
                if a[0] == 'style':
                    a[1] = (a[1] + ';' if a[1] and not a[1].rstrip().endswith(';') else a[1]) + 'table-layout:fixed;'
                    break
            else:
                pairs.append(['style', 'table-layout:fixed;'])
        body = ''.join(' %s="%s"' % (k, v) for k, v in pairs)
        return '<table%s>' % (' ' + body.lstrip() if body else '')
    attrs = []
    if spec.get('cls'):
        attrs.append('class="%s"' % spec['cls'])
    if spec.get('id'):
        attrs.append('id="%s"' % spec['id'])
    style = spec.get('style')
    if spec.get('layout') == 'fixed' and 'table-layout' not in (style or ''):
        style = (style + ';' if style and not style.rstrip().endswith(';') else style) + 'table-layout:fixed;'
    if style:
        attrs.append('style="%s"' % style)
    return '<table%s>' % (''.join(' ' + a for a in attrs))


def render_colgroup(spec):
    if spec.get('colRaw'):
        return spec['colRaw']
    cols = spec.get('cols')
    if not cols:
        return ''
    cells = ''.join('<col style="width:%s">' % w for w in cols)
    return '<colgroup>%s</colgroup>' % cells


def render_thead(spec):
    if spec.get('theadRaw'):
        return spec['theadRaw']
    if spec.get('headRaw'):
        return '<thead><tr>%s</tr></thead>' % spec['headRaw'].strip()
    head = spec.get('head')
    if not head:
        return ''
    return '<thead><tr>%s</tr></thead>' % ''.join(
        '<th>%s</th>' % esc_text(h) for h in head)


def ncols_of(spec):
    if spec.get('cols'):
        return len(spec['cols'])
    if spec.get('head'):
        return len(spec['head'])
    if spec.get('headRaw'):
        return len(spec['headRaw'].split('<th')) - 1
    import re
    m = re.search(r'colspan="(\d+)"', spec.get('body') or '')
    return int(m.group(1)) if m else 1


def render_empty_row(spec):
    e = spec.get('empty')
    if not e:
        return ''
    if isinstance(e, str):
        return e
    cls = e.get('cls')
    extra = (' class="%s"' % cls) if cls else ''
    pad = e.get('pad', '18px')
    html = '<tr%s><td colspan="%d" style="text-align:center;color:var(--ink-4);padding:%s;font-size:11.5px;">%s' % (
        extra, e.get('colspan', ncols_of(spec)), pad, esc_text(e.get('text', '')))
    a = e.get('action')
    if a:
        html += ' <span class="link" onclick="%s">%s</span>' % (
            a['onclick'], esc_text(a.get('label', '查看')))
    return html + '</td></tr>'


def render_body(spec):
    """mode=struct 时用 body（tbody 开标签 + 行）重建；empty 行插在最前。"""
    body = spec.get('body') or '<tbody></tbody>'
    if not spec.get('empty'):
        return body
    import re
    m = re.match(r'(<tbody[^>]*>)([\s\S]*)', body)
    if m:
        return m.group(1) + render_empty_row(spec) + m.group(2)
    return '<tbody>' + render_empty_row(spec) + '</tbody>'


def render_head(spec):
    """输出到 <tbody> 之前的骨架：JS 里「表头静态 + 行动态拼接」用这个。"""
    s = spec.get('seams') or {}
    return (render_open_tag(spec) + s.get('pre', '')
            + render_colgroup(spec) + s.get('mid1', '')
            + render_thead(spec) + s.get('mid2', ''))


def render(spec):
    """struct 模式：按 spec 生成完整 table（不含 wrap）。
    seams 保存结构件之间的原始空白，保证与源文件逐字节一致。"""
    return render_head(spec) + render_body(spec) + (spec.get('seams') or {}).get('post', '') + '</table>'


def render_raw(spec):
    """raw 模式：开标签用原始属性串，内部逐字还原 —— 保证逐字节一致。"""
    return '<table' + (spec.get('open') or '') + '>' + (spec.get('inner') or '') + '</table>'


def render_spec(spec):
    return render(spec) if spec.get('mode') == 'struct' else render_raw(spec)


def split_inner(inner):
    """确定性切分 table 内部：按标签出现位置取段，不依赖正则歧义分支。"""
    def span(open_tag, close_tag):
        i = inner.find(open_tag)
        if i < 0:
            return None
        j = inner.find(close_tag, i)
        return i, j + len(close_tag) if j >= 0 else -1

    col = span('<colgroup', '</colgroup>')
    thead = span('<thead', '</thead>')
    tbody = span('<tbody', '</tbody>')
    if tbody is None or tbody[1] < 0:
        return None
    d = {'pre': inner[:col[0]] if col else (inner[:thead[0]] if thead else inner[:tbody[0]]),
         'col': inner[col[0]:col[1]] if col else '',
         'mid1': inner[col[1]:thead[0]] if col and thead else
                 (inner[col[1]:tbody[0]] if col else ''),
         'thead': inner[thead[0]:thead[1]] if thead else '',
         'mid2': inner[thead[1]:tbody[0]] if thead else '',
         'tbody': inner[tbody[0]:tbody[1]],
         'post': inner[tbody[1]:]}
    return d


def to_struct(spec):
    """raw spec → struct spec。只有重建后逐字节一致才转换，否则原样返回。"""
    if spec.get('mode') != 'raw':
        return spec
    inner = spec.get('inner') or ''
    d = split_inner(inner)
    if not d:
        return spec
    attrs = re.findall(r'([\w-]+)="([^"]*)"', spec.get('open') or '')
    out = {
        'name': spec.get('name'), 'source': spec.get('source'),
        'mode': 'struct',
        'attrs': [[k, v] for k, v in attrs],
        'seams': {k: d[k] for k in ('pre', 'mid1', 'mid2', 'post')},
        'body': d['tbody'],
        'open': spec.get('open'), 'inner': inner,   # 保留，便于回退/对照
    }
    cls = re.search(r'\bclass="([^"]*)"', spec.get('open') or '')
    tid = re.search(r'(?<!\bdata-page-node-)id="([^"]*)"', spec.get('open') or '')
    sty = re.search(r'\bstyle="([^"]*)"', spec.get('open') or '')
    if cls:
        out['cls'] = cls.group(1)
    if tid:
        out['id'] = tid.group(1)
    if sty:
        out['style'] = sty.group(1)
    if d['col']:
        widths = re.findall(r'<col style="width:([^"]+)">', d['col'])
        if re.fullmatch(r'<colgroup>(?:<col style="width:[^"]+">)*</colgroup>', d['col']):
            out['cols'] = widths
        else:
            out['colRaw'] = d['col']
    if d['thead']:
        ths = re.findall(r'<th>([^<]*)</th>', d['thead'])
        if re.fullmatch(r'<thead><tr>(?:<th>[^<]*</th>)+</tr></thead>', d['thead']):
            out['head'] = ths
        else:
            out['theadRaw'] = d['thead']
    if render(out) != '<table' + (spec.get('open') or '') + '>' + inner + '</table>':
        return spec
    return out


if __name__ == '__main__':
    import sys, json
    spec = json.load(open(sys.argv[1], encoding='utf-8'))
    print(render_spec(spec))
