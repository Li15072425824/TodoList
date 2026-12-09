#!/usr/bin/env python3
"""扫描 JS 里静态拼接的表格骨架，抽出可交给 DGTable.head(spec) 的片段。

做法：在 JS 源码里定位每个 `'<table …'` 字符串字面量，向后沿 `'…' + '…'` 吃掉
连续的字面量，停在第一个动态表达式（`+ rows +` / `+ b.cols.map(...)`）之前。
把这段静态文本按 HTML 结构切成 attrs / colgroup / thead，产出 spec。
生成的 spec 用 extras/js/dg-table.js 的 DGTable.head() 验证：
渲染结果 == 原静态文本，才算抽取成功。

产出：extras/jstables/<文件>.L<行>.json（放 extras，重建 src 时不会丢）
用法：python3 scan_js_tables.py [--verify-only]
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
JS_DIR = os.path.join(ROOT, 'src', 'js')
OUT_DIR = os.path.join(ROOT, 'extras', 'jstables')
COMP = os.path.join(ROOT, 'extras', 'js', 'dg-table.js')

LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'")
PLUS = re.compile(r'\s*\+\s*')
TABLE = re.compile(r"'<table")


def unescape(lit):
    return lit.replace("\\'", "'").replace('\\\\', '\\')


def scan_literals(text, start):
    """从 start 处的 '<table 开始，返回 (静态文本, 结束偏移, 字面量个数)。"""
    m = LIT.match(text, start)
    if not m:
        return None
    val, i, n = unescape(m.group(1)), m.end(), 1
    while True:
        pm = PLUS.match(text, i)
        if not pm:
            return val, i, n
        nxt = LIT.match(text, pm.end())
        if not nxt:
            return val, i, n
        val += unescape(nxt.group(1))
        i, n = nxt.end(), n + 1


def split_static(val):
    """把静态文本切成 attrs / colRaw / theadRaw，返回 spec 或 None。"""
    if not val.startswith('<table'):
        return None
    gt = val.find('>')
    open_attrs = val[len('<table'):gt]
    rest = val[gt + 1:]

    m = re.search(r'([\w-]+)="([^"]*)"', open_attrs) if False else None
    attrs = re.findall(r'([\w-]+)="([^"]*)"', open_attrs)

    spec = {'mode': 'struct', 'attrs': [[k, v] for k, v in attrs],
            'seams': {'pre': '', 'mid1': '', 'mid2': ''}}

    # 依次剔除 colgroup / thead，before_thead 保存它们之前的空白
    pre, before_thead = '', rest
    col = re.search(r'<colgroup[^>]*>[\s\S]*?</colgroup>', rest)
    if col:
        pre, before_thead = rest[:col.start()], rest[col.end():]
        spec['colRaw'] = col.group(0)
    spec['seams']['pre'] = pre
    spec['seams']['mid1'] = ''

    thead = re.search(r'<thead[^>]*>[\s\S]*?</thead>', before_thead)
    if thead:
        spec['seams']['mid1'] = before_thead[:thead.start()]
        spec['theadRaw'] = thead.group(0)
        before_thead = before_thead[thead.end():]
    spec['seams']['mid2'] = before_thead
    return spec


def render_head(spec):
    """用 node 跑 DGTable.head，返回渲染串（失败返回 None）。"""
    js = (
        "const fs=require('fs');global.window=global;"
        "eval(fs.readFileSync(%r,'utf8'));"
        "const s=JSON.parse(fs.readFileSync(0,'utf8'));"
        "process.stdout.write(global.DGTable.head(s));"
    ) % COMP
    p = subprocess.run(['node', '-e', js], input=json.dumps(spec),
                       capture_output=True, text=True)
    return p.stdout if p.returncode == 0 else None


def main():
    verify_only = '--verify-only' in sys.argv
    os.makedirs(OUT_DIR, exist_ok=True)
    ok = fail = 0
    for name in sorted(os.listdir(JS_DIR)):
        if not name.endswith('.js'):
            continue
        text = open(os.path.join(JS_DIR, name), encoding='utf-8', newline='').read()
        for m in TABLE.finditer(text):
            line = text.count('\n', 0, m.start()) + 1
            r = scan_literals(text, m.start())
            if not r:
                continue
            val, end, nlit = r
            spec = split_static(val)
            if not spec:
                continue
            spec['name'] = '%s.L%d' % (name, line)
            spec['source'] = 'src/js/' + name

            # 强校验：DGTable.head(spec) 必须逐字节等于 JS 里的静态文本
            got = render_head(spec)
            good = (got == val)
            if good:
                ok += 1
                if not verify_only:
                    json.dump({k: v for k, v in spec.items()},
                              open(os.path.join(OUT_DIR, spec['name'] + '.json'),
                                   'w', encoding='utf-8'),
                              ensure_ascii=False, indent=1)
            else:
                fail += 1
                print('  ✗ %s L%d 渲染校验失败' % (name, line))
    print('抽取成功 %d | 失败 %d' % (ok, fail))


if __name__ == '__main__':
    main()
