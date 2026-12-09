#!/usr/bin/env python3
"""把静态 <table> 抽取为 tables/*.json spec，并验证「原文 → spec → 重建」字节级一致。

保守策略：只有重建结果与原文 **逐字节相同** 才抽成 spec；
任何对不上（结构、缩进、属性顺序）都跳过并报告。
拆分后 build.py 拼回仍是 sha256 一致的单文件。

用法: python3 split_tables.py [--dry-run]
"""
import os, re, sys, json

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
TABLES = os.path.join(SRC, 'tables')
DRY = '--dry-run' in sys.argv

TABLE_RE = re.compile(r'<table([^>]*)>([\s\S]*?)</table>', re.I)
# table 内部：前导空白 → colgroup? → 中间 → thead → 中间 → tbody → 尾部
INNER_RE = re.compile(
    r'(?P<pre>[\s\S]*?)'
    r'(?:(?P<col><colgroup[^>]*>[\s\S]*?</colgroup>)(?P<mid1>[\s\S]*?))?'
    r'(?P<thead><thead[^>]*>[\s\S]*?</thead>)'
    r'(?P<mid2>[\s\S]*?)'
    r'(?P<tbody><tbody[^>]*>[\s\S]*?</tbody>)'
    r'(?P<post>[\s\S]*)')


def parse_open(attrs):
    """只认 class / style / 真 id（id="..."），绝不把 data-page-node-id 当 id。"""
    cls = re.search(r'\bclass="([^"]*)"', attrs)
    tid = re.search(r'(?<!\bdata-page-node-)id="([^"]*)"', attrs)
    style = re.search(r'\bstyle="([^"]*)"', attrs)
    return (cls.group(1) if cls else None,
            tid.group(1) if tid else None,
            style.group(1) if style else None)


def rebuild(open_attrs, parts):
    return ('<table' + open_attrs + '>'
            + ''.join(parts[k] for k in
                      ('pre', 'col', 'mid1', 'thead', 'mid2', 'tbody', 'post'))
            + '</table>')


def main():
    os.makedirs(TABLES, exist_ok=True)
    files = []
    for sub in ('pages', 'blocks'):
        d = os.path.join(SRC, sub)
        files += sorted(os.path.join(d, f) for f in os.listdir(d))

    total = ok = skipped = 0
    notes = []

    for path in files:
        text = open(path, encoding='utf-8', newline='').read()
        hits = list(TABLE_RE.finditer(text))
        if not hits:
            continue
        base = os.path.splitext(os.path.basename(path))[0]

        out, cursor = [], 0
        for idx, m in enumerate(hits):
            total += 1
            original, inner, open_attrs = m.group(0), m.group(2), m.group(1)
            parts = INNER_RE.match(inner)
            if not parts:
                skipped += 1
                notes.append((os.path.basename(path), idx, '内部结构不匹配'))
                continue
            d = {k: (v or '') for k, v in parts.groupdict().items()}
            if rebuild(open_attrs, d) != original:
                skipped += 1
                notes.append((os.path.basename(path), idx, '重建不等价'))
                continue

            cls, tid, style = parse_open(open_attrs)
            name = '%s-%02d' % (base, idx)
            spec = {
                'name': name,
                'source': '%s/%s' % (os.path.basename(os.path.dirname(path)),
                                     os.path.basename(path)),
                # open 保存原始属性串（含 data-page-node-id 等全部属性、原顺序），
                # raw 模式直接用它，保证重建逐字节一致
                'open': open_attrs,
                'cls': cls, 'id': tid, 'style': style,
                'inner': inner,
                'mode': 'raw',
            }
            out.append((m.start(), m.end(), name, spec))
            ok += 1

        for st, en, name, spec in reversed(out):
            text = text[:st] + ('<!--@@DG-TABLE:tables/%s.json@@-->' % name) + text[en:]
            if not DRY:
                with open(os.path.join(TABLES, name + '.json'), 'w', encoding='utf-8') as f:
                    json.dump(spec, f, ensure_ascii=False, indent=1)
        if not DRY:
            with open(path, 'w', encoding='utf-8', newline='') as f:
                f.write(text)

    print('扫描表格 %d | 抽为 spec %d | 跳过 %d' % (total, ok, skipped))
    for n in notes:
        print('  ⚠', n)


if __name__ == '__main__':
    main()
