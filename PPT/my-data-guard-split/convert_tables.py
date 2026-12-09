#!/usr/bin/env python3
"""把 tables/*.json 里能无损转换的 raw spec 就地升级为 struct spec。

转换条件（由 dg_table.to_struct 内部校验）：重建结果与原 inner 逐字节一致。
对不上的保持 raw —— build 仍无损，只是该表暂不可按字段改造。

用法: python3 convert_tables.py [--dry-run]
"""
import glob, json, os, sys
import dg_table

ROOT = os.path.dirname(os.path.abspath(__file__))
DRY = '--dry-run' in sys.argv


def main():
    conv = keep = 0
    for p in sorted(glob.glob(os.path.join(ROOT, 'src', 'tables', '*.json'))):
        spec = json.load(open(p, encoding='utf-8'))
        new = dg_table.to_struct(spec)
        if new.get('mode') == 'struct':
            conv += 1
            if not DRY:
                json.dump(new, open(p, 'w', encoding='utf-8'),
                          ensure_ascii=False, indent=1)
        else:
            keep += 1
            print('  保持 raw:', os.path.basename(p))
    print('转换 struct %d | 保持 raw %d' % (conv, keep))


if __name__ == '__main__':
    main()
