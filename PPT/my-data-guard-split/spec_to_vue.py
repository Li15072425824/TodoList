#!/usr/bin/env python3
"""把现有的 dg_table spec（mode=struct）转换成 Vue 组件用的数据模型。

设计目标：
  1. 无损 —— 所有文本、class、内联 style、**data-page-node-id 溯源锚点**全部保留
  2. 可读 —— 单元格变成 {type, ...value} 对象，而不是一整串 HTML
  3. 可回退 —— 原 spec 文件不动，转换产物独立存放，随时可切回

用法:
  python3 spec_to_vue.py src/tables/page-templatecfg-01.json \
                          src/vue/tables/page-templatecfg-01.json
"""
import json
import os
import re
import sys

NID = 'data-page-node-id'


def attrs_of(tag_open):
    """从 '<td class="x" data-page-node-id="y">' 里取 attrs dict。"""
    out = {}
    for k, v in re.findall(r'([\w:-]+)="([^"]*)"', tag_open):
        out[k] = v
    return out


def node_id(attrs):
    return attrs.get(NID)


def classify_cell(inner, attrs):
    """识别单元格形态，返回 {type, ...}。

    支持的形态（覆盖本次试点 + 后续可逐步扩展）：
      fname   <div class="fname"><b>主</b><span>副</span></div>
      badge   <span class="stt ok|lv lv-w|...">文本</span>
      mono    <span style="font-family:var(--mono)…">文本</span>
      text    纯文本
      custom  其它 → 原样保留 HTML（兜底，永不丢内容）
    """
    s = inner.strip()
    base = {}                       # base[*] 描述 <td> 自身
    if node_id(attrs):
        base['nodeId'] = node_id(attrs)
    if attrs.get('class'):
        base['cls'] = attrs['class']
    if attrs.get('style'):
        base['style'] = attrs['style']
    # 内层元素自己的 class/style 用 elCls / elStyle，避免覆盖 <td> 的

    # fname：<div class="fname"><b>…</b><span>…</span></div>
    m = re.fullmatch(
        r'<div([^>]*class="fname"[^>]*)>(<b([^>]*)>([\s\S]*?)</b>)(<span([^>]*)>([\s\S]*?)</span>)</div>',
        s)
    if m:
        div_attrs = attrs_of('<div' + m.group(1) + '>')
        b_attrs = attrs_of('<b' + m.group(3) + '>')
        span_attrs = attrs_of('<span' + m.group(6) + '>')
        return dict(base, type='fname',
                    main=m.group(4).strip(), mainNodeId=node_id(b_attrs),
                    sub=m.group(7).strip(), subNodeId=node_id(span_attrs),
                    divNodeId=node_id(div_attrs))

    # badge：<span class="stt ok">…</span> / <span class="lv lv-w">…</span>
    m = re.fullmatch(r'<span([^>]*class="([^"]+)"[^>]*)>([^<]*)</span>', s)
    if m:
        a = attrs_of('<span' + m.group(1) + '>')
        cls = a.get('class', '')
        if re.match(r'(stt|st|lv|dimtag|ql-g|layer|tag-s|ob-fsbadge|num|faint|skip)', cls):
            kind = 'badge' if re.match(r'(stt|st|lv|dimtag|ql-g|layer|tag-s|ob-fsbadge)', cls) else 'styled'
            return dict(base, type=kind, elCls=cls,
                        text=m.group(3),
                        elNodeId=node_id(a),
                        elStyle=a.get('style') or None)

    # 带 style 的纯 span（等宽字体 / 小号说明文字等）
    m = re.fullmatch(r'<span([^>]*)>([^<]*)</span>', s)
    if m:
        a = attrs_of('<span' + m.group(1) + '>')
        return dict(base, type='styled', elCls=a.get('class') or None,
                    elStyle=a.get('style') or None, text=m.group(2),
                    elNodeId=node_id(a))

    if '<' not in s:
        return dict(base, type='text', text=s)

    # 兜底：原样 HTML（下次转换时再逐个升级为具体 type）
    return dict(base, type='custom', html=s)


def convert(spec):
    if spec.get('mode') != 'struct':
        raise SystemExit('只支持 mode=struct 的 spec（raw 模式先跑 convert_tables.py）')

    table_attrs = dict((k, v) for k, v in (spec.get('attrs') or []))
    model = {
        'id': spec.get('name') or spec.get('id') or 'table',
        'source': spec.get('source'),
        'table': {
            'cls': table_attrs.get('class'),
            'style': table_attrs.get('style'),
            'nodeId': table_attrs.get(NID),
            'layout': spec.get('layout'),
        },
        'seams': spec.get('seams'),
    }

    # ---- colgroup ----
    col_raw = spec.get('colRaw') or ''
    if col_raw:
        m = re.search(r'<colgroup([^>]*)>([\s\S]*?)</colgroup>', col_raw)
        widths = re.findall(r'<col[^>]*style="width:([^"]+)"', m.group(2)) if m else []
        model['colgroup'] = {'nodeId': node_id(attrs_of('<colgroup' + (m.group(1) if m else '') + '>')),
                             'widths': widths}

    # ---- thead ----
    thead_raw = spec.get('theadRaw') or ''
    if thead_raw:
        m = re.search(r'<thead([^>]*)>([\s\S]*?)</thead>', thead_raw)
        thead_attrs = attrs_of('<thead' + (m.group(1) if m else '') + '>')
        inner = m.group(2) if m else ''
        tr = re.search(r'<tr([^>]*)>([\s\S]*?)</tr>', inner)
        tr_attrs = attrs_of('<tr' + (tr.group(1) if tr else '') + '>')
        ths = []
        for th in re.finditer(r'<th([^>]*)>([\s\S]*?)</th>', tr.group(2) if tr else ''):
            a = attrs_of('<th' + th.group(1) + '>')
            ths.append({'title': th.group(2).strip(),
                        'nodeId': node_id(a),
                        'style': a.get('style'),
                        'cls': a.get('class')})
        model['head'] = {'nodeId': node_id(thead_attrs),
                         'rowNodeId': node_id(tr_attrs),
                         'cells': ths}

    # ---- head（cols/head 数组形态，无 theadRaw 时由 dg_table 生成的表）----
    if 'head' not in model and isinstance(spec.get('head'), list):
        model['head'] = {'nodeId': None, 'rowNodeId': None,
                         'cells': [{'title': t, 'nodeId': None, 'cls': None, 'style': None}
                                   for t in spec['head']]}
    if 'colgroup' not in model and spec.get('cols'):
        model['colgroup'] = {'nodeId': None, 'widths': list(spec['cols'])}

    # ---- rows ----
    body = spec.get('body') or ''
    m = re.search(r'(<tbody[^>]*>)([\s\S]*)</tbody>', body)
    tbody_attrs = attrs_of(m.group(1)) if m else {}
    rows = []
    for tr in re.finditer(r'<tr([^>]*)>([\s\S]*?)</tr>', m.group(2) if m else ''):
        tr_attrs = attrs_of('<tr' + tr.group(1) + '>')
        cells = []
        for td in re.finditer(r'<td([^>]*)>([\s\S]*?)</td>', tr.group(2)):
            td_attrs = attrs_of('<td' + td.group(1) + '>')
            cells.append(classify_cell(td.group(2), td_attrs))
        rows.append({'nodeId': node_id(tr_attrs), 'cells': cells})
    model['tbody'] = {'nodeId': node_id(tbody_attrs), 'id': tbody_attrs.get('id')}
    model['rows'] = rows
    return model


def main():
    if len(sys.argv) < 3:
        sys.exit('用法: spec_to_vue.py <src.json> <out.json>')
    src, out = sys.argv[1], sys.argv[2]
    model = convert(json.load(open(src, encoding='utf-8')))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(model, f, ensure_ascii=False, indent=1)
    kinds = {}
    for r in model['rows']:
        for c in r['cells']:
            kinds[c['type']] = kinds.get(c['type'], 0) + 1
    print('已转换 → %s' % out)
    print('  行数 %d · 单元格类型分布 %s' % (len(model['rows']), kinds))


if __name__ == '__main__':
    main()
