#!/usr/bin/env python3
"""把 src/ 下的片段按 @@DG 标记拼回单文件 HTML，并校验与源文件字节等价。

用法:
  python3 build.py [输出文件名]      # 默认 dist/DataGuard.html
  python3 build.py --check           # 只拼装 + 校验，不落盘
"""
import os, re, sys, json, hashlib

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC_DIR = os.path.join(ROOT, 'src')
INDEX = os.path.join(SRC_DIR, 'index.html')
MARK_RE = re.compile(r'<!--@@DG:(.*?)@@-->')


def main():
    args = [a for a in sys.argv[1:]]
    check_only = '--check' in args
    args = [a for a in args if not a.startswith('--')]
    out = args[0] if args else os.path.join(ROOT, 'dist', 'DataGuard.html')

    index = open(INDEX, encoding='utf-8', newline='').read()
    meta_path = os.path.join(ROOT, 'manifest.json')
    meta = json.load(open(meta_path, encoding='utf-8')) if os.path.isfile(meta_path) else {}
    tags = {m['file']: m.get('tag') for m in meta.get('files', [])}

    missing, depth_guard = [], 0

    def repl(m):
        rel = m.group(1)
        p = os.path.join(SRC_DIR, rel)
        if not os.path.isfile(p):
            missing.append(rel)
            return m.group(0)
        body = open(p, encoding='utf-8', newline='').read()
        if MARK_RE.search(body):
            depth_guard += 1  # 片段里又出现标记 → 嵌套，拒绝
            return body
        tag = tags.get(rel)
        if tag:
            return tag + body + '</%s>' % tag[1:tag.find('>')].split()[0].lower()
        return body

    html = MARK_RE.sub(repl, index)
    if missing:
        sys.exit('缺少片段文件:\n  ' + '\n  '.join(missing))
    if depth_guard:
        sys.exit('片段内容里含 @@DG 标记（疑似嵌套/污染）')

    got = hashlib.sha256(html.encode()).hexdigest()
    want = meta.get('source_sha256')
    same = (want == got)

    print('拼装完成：%d 字符 / %d 行' % (len(html), html.count('\n') + 1))
    if want:
        print('sha256 %s (期望 %s)' % (got[:16], want[:16]))
        print('字节等价：' + ('✅ 一致' if same else '❌ 不一致'))
    else:
        print('（无 manifest 基线，跳过校验）sha256=%s' % got[:16])

    if check_only:
        return 0 if (same or not want) else 1
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='') as f:
        f.write(html)
    print('已写出 →', os.path.abspath(out))
    return 0 if (same or not want) else 1


if __name__ == '__main__':
    sys.exit(main())
