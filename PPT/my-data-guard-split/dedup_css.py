#!/usr/bin/env python3
"""删除 CSS 重复规则 —— 只删逻辑上等价、可证明安全的副本。

判定准则（比"同选择器同声明"更严格）：
  · 选择器全站所有的声明（跨 15 个 CSS、跨每个文件内的所有出现）**必须完全相同**，
    且该选择器在全站只出现一次「约束集」。
  · 只处理顶层规则（大括号深度 0），@media 内的规则一律保留。
  · 每个选择器保留 **最后一次出现**，删除前面的副本。这样无论删前还是删后，
    "同选择器最后一条胜出"的层叠结果完全不变。
  · 选择器有 2 种及以上声明时，整组跳过 —— 那是跨文件的覆盖链，删任何一条都可能
    改变渲染结果（实测：删 .tbl th 的一个副本会让表头行高 36px→35px）。

用法: python3 dedup_css.py [--dry-run]
"""
import os, re, sys, json, collections

ROOT = os.path.dirname(os.path.abspath(__file__))
CSS_DIR = os.path.join(ROOT, 'src', 'css')
DRY = '--dry-run' in sys.argv

COMMENT = re.compile(r'/\*[\s\S]*?\*/')
RULE = re.compile(r'(?P<sel>[^{}]+)\{(?P<body>[^{}]*)\}')


def parse(path):
    raw = open(path, encoding='utf-8', newline='').read()
    blank = COMMENT.sub(lambda m: ' ' * len(m.group(0)), raw)
    dep, deps = 0, [0] * (len(raw) + 1)
    for i, ch in enumerate(blank):
        deps[i] = dep
        if ch == '{':
            dep += 1
        elif ch == '}':
            dep = max(0, dep - 1)
    rules = []
    for m in RULE.finditer(blank):
        if deps[m.start()] != 0:
            continue
        sel = ' '.join(m.group('sel').split())
        if not sel or sel.startswith('@'):
            continue
        body = ' '.join(m.group('body').split())
        st = m.start('sel') + (len(m.group('sel')) - len(m.group('sel').lstrip()))
        rules.append(dict(sel=sel, body=body, start=st, end=m.end()))
    return raw, rules


def main():
    meta = json.load(open(os.path.join(ROOT, 'manifest.json'), encoding='utf-8'))
    order = [os.path.basename(f['file']) for f in meta['files']
             if f['file'].endswith('.css')]

    parsed = {n: parse(os.path.join(CSS_DIR, n)) for n in order}
    bodies = collections.defaultdict(set)
    for raw, rules in parsed.values():
        for r in rules:
            bodies[r['sel']].add(r['body'])
    single = {s for s, v in bodies.items() if len(v) == 1}

    n_cut = n_bytes = 0
    for name in order:
        raw, rules = parsed[name]
        if not rules:
            continue
        last_idx = {}
        for i, r in enumerate(rules):
            last_idx[r['sel']] = i
        cuts = []
        for i, r in enumerate(rules):
            if r['sel'] in single and last_idx[r['sel']] > i:
                cuts.append(r)          # 同选择器在后面还有一份，这一份必被覆盖
        if not cuts:
            continue
        n_cut += len(cuts)
        n_bytes += sum(r['end'] - r['start'] for r in cuts)
        if not DRY:
            out = raw
            for r in sorted(cuts, key=lambda x: -x['start']):
                out = out[:r['start']] + out[r['end']:]
            with open(os.path.join(CSS_DIR, name), 'w',
                      encoding='utf-8', newline='') as f:
                f.write(out)
        print('  %-26s 删除 %4d 条（保留 %4d 条）' %
              (name, len(cuts), len(rules) - len(cuts)))
    print('合计删除 %d 条同选择器被后者覆盖的副本 / %d 字节' % (n_cut, n_bytes))


if __name__ == '__main__':
    main()
