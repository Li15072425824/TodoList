#!/usr/bin/env python3
"""把 JS 里手拼的静态表格骨架替换为 DGTable.head(spec) 调用。

只做「骨架复用」，不动行内容：JS 里 `<table…>…<thead>…</thead><tbody>`
这一段静态字面量换成 `DGTable.head({...})`，后面 `+ rows + '</tbody></table>'`
之类的动态拼接保持原样。替换后原文件里不再出现 `<table` 骨架。

spec 内联到调用处（不引外部 JSON），原文件仍是"打开就能读"的单文件。
用法: python3 migrate_js_tables.py [--check]
"""
import json
import os
import shutil
import sys

import scan_js_tables as s

ROOT = os.path.dirname(os.path.abspath(__file__))
JS_DIR = os.path.join(ROOT, 'src', 'js')
BACKUP = '/tmp/dg-js-before-table-migrate'


def js_spec(spec):
    """spec → 紧凑 JS 对象字面量（保持属性顺序，双引号转义）。"""
    out = {}
    for k in ('mode', 'attrs', 'seams', 'cols', 'colRaw', 'head', 'theadRaw', 'body'):
        if k in spec:
            out[k] = spec[k]
    return json.dumps(out, ensure_ascii=False, separators=(',', ':'))


def main():
    check = '--check' in sys.argv
    if not os.path.isdir(BACKUP):
        shutil.copytree(JS_DIR, BACKUP)

    n = 0
    for name in sorted(os.listdir(JS_DIR)):
        if not name.endswith('.js'):
            continue
        path = os.path.join(JS_DIR, name)
        text = open(path, encoding='utf-8', newline='').read()
        spans = []
        for m in s.TABLE.finditer(text):
            r = s.scan_literals(text, m.start())
            if not r:
                continue
            val, end, _ = r
            spec = s.split_static(val)
            got = s.render_head(spec)
            if got != val:
                print('  ⚠ %s L%d 渲染不一致，跳过' %
                      (name, text.count('\n', 0, m.start()) + 1))
                continue
            spans.append((m.start(), end, val, spec, text.count('\n', 0, m.start()) + 1))

        if not spans:
            continue
        out = text
        for start, end, val, spec, line in sorted(spans, key=lambda x: -x[0]):
            call = "DGTable.head(%s)" % js_spec(spec)
            out = out[:start] + call + out[end:]
            n += 1
            print('  %-22s L%-5d 骨架 → DGTable.head()' % (name, line))
        if not check:
            with open(path, 'w', encoding='utf-8', newline='') as f:
                f.write(out)
    print('替换 %d 处' % n)


if __name__ == '__main__':
    main()
