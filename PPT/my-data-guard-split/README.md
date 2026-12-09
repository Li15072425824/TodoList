# DataGuard 质量档案原型 · 拆分工程

把 1.6MB / 20,443 行的单文件 HTML 拆成可局部编辑的工程，**打包出来的 `dist/DataGuard.html` 与原文件逐字节一致**（sha256 校验）。

## 目录

```
my-data-guard-split/
├── src/
│   ├── index.html          # 152 行骨架：只保留 doctype/head/body 标签 + @@DG 标记
│   ├── css/    (15 个)     # 每个 <style> 一块，不带外层标签
│   ├── js/     (23 个)     # 每个 <script> 一块，不带外层标签
│   ├── pages/  (23 个)     # 每个 .page 页面一块
│   └── blocks/ (21 个)     # 抽屉/蒙层/侧栏 sprite/构建徽标等顶层块
│   └── tables/ (30 个)     # 静态表格 spec（JSON），页面对应位置只剩一行 @@DG-TABLE 指令
├── extras/
│   ├── js/dg-table.js      # ★ 表格公共组件（运行时 DGTable），构建时按需注入 dist
│   └── jstables/ (22 个)   # JS 内手拼表格的骨架 spec（存档 + 复核用）
├── manifest.json           # 全量清单：源行号 / 行数 / 字节数 / 标题 / 原 <style> 标签
├── LOCATE.md               # ★ 改动定位速查：改哪页 → 只读哪几个文件
├── split.py                # 源单文件 → src/ （一次性的，改了源文件再跑）
├── build.py                # src/ → dist/DataGuard.html（每次改完跑）
├── dg_table.py             # 表格 spec 渲染器（Python 端，构建期用）
├── split_tables.py         # 静态 <table> → src/tables/*.json（一次性）
├── convert_tables.py       # raw spec → struct spec（可读化，自校验）
├── scan_js_tables.py       # 扫描 JS 静态表格骨架 → extras/jstables/
├── migrate_js_tables.py    # JS 静态骨架 → DGTable.head(spec) 调用
├── dedup_css.py            # 删除可证明安全的 CSS 重复规则
└── dist/                   # 产物
```

标记格式：`<!--@@DG:css/dg33.css@@-->`，`build.py` 按标记原位展开。

## 日常流程

```bash
# 1. 查：要改的东西在哪个文件（关键词检索，秒出结果）
python3 lookup.py 工单

# 2. 改：只打开命中的 1-2 个文件，不要读 index.html 全文
#    —— 改页面结构   → src/pages/page-xxx.html
#    —— 改交互逻辑   → src/js/xxx.js
#    —— 改样式       → src/css/xxx.css

# 3. 拼：生成可交付单文件并校验
python3 build.py                 # → dist/DataGuard.html
python3 build.py --check         # 只校验不落盘
```

## 为什么改文件会快这么多

| | 原单文件 | 拆分后 |
|---|---|---|
| 改一个页面前必须读 | 39 万 token（超 2 倍上下文） | 页面 HTML 0.2~1.5 万 token + 1 个 JS 文件 |
| 巨型页 | `page-onboard` 7,317 行 / `page-newmon` 4,998 行 | 最大 592 行 |
| 定位方式 | 全文搜索、逐页比对 | `lookup.py 关键词` 一行出结果 |

## 表格公共组件（DGTable）

全站表格（静态 30 张 + JS 动态拼接 22 处骨架）已集中到一套 spec + 一个渲染器。

### 三种用法

**1. 静态表：在页面里写一行指令**

```html
<!--@@DG-TABLE:tables/page-list-01.json@@-->
```

`build.py` 在构建期用 `dg_table.py` 把 spec 展开成完整 `<table>`；产物与拆分前逐字节一致。
改表头/列宽/整体样式只改这个 JSON，不用动页面。

spec 字段（`mode: struct` 时可读写法）：

```json
{
  "mode": "struct",
  "attrs": [["class", "tbl"], ["id", "tblList"]],
  "cols": [120, "auto", 96],            // 或 colRaw: "<colgroup>…</colgroup>"
  "head": ["表名", "负责人", "状态"],      // 或 theadRaw: "<thead>…</thead>"
  "body": "<tbody>…</tbody>",
  "empty": {"text": "暂无数据", "action": {"label": "去添加", "onclick": "goAdd()"}}
}
```

**2. 动态表（表头静态 + 行动态拼接）：用骨架**

```js
el.innerHTML = DGTable.head(spec) + rowsHtml + '</tbody></table>';
```

JS 里 22 处原手拼的 `<table…><thead>…` 骨架已替换成 `DGTable.head({…})`，
行的业务逻辑原样保留。静态文本存 `extras/jstables/` 备查。

**3. 整表 / 骨架+数据渲染：组件还有更省事的入口**

```js
DGTable.render('tblBox', spec);            // 整张表写进 #tblBox
DGTable.paint('tblBox', spec, list, fn);   // 骨架由 spec 管，行由 fn(item) 生成单元格数组
DGTable.rows(list, item => [item.name, item.owner]);   // 字符串=转义文本，对象={text,cls}，"<td…>"=原样
DGTable.pager({total, size, page, onGo});  // 统一分页条
```

### 一致性保证

- `dg_table.py` 与 `extras/js/dg-table.js` 是同一份 spec 的两个实现，
  30 张静态表两边渲染结果逐字节相同（`python3 -c` 对照脚本输出「不一致 0」）。
- `migrate_js_tables.py` 替换前先用 `DGTable.head(spec)` 严格比对原静态文本，
  22/22 逐字节相等才落盘。
- `dg-table.js` 只在源码出现 `DGTable.` 时注入 `dist`，未使用则不加，sha256 不受影响。

## 约定与注意

1. **不要往 `src/index.html` 里塞页面内容**。页面进 `src/pages/`，弹窗进 `src/blocks/`，
   然后手工在 index.html 对应位置加一行 `<!--@@DG:pages/page-xxx.html@@-->`。
2. **新增文件后**跑一次 `python3 lookup.py` 刷新 `LOCATE.md`，再跑 `python3 build.py`。
3. **不要重复跑 `split.py`**：它会 `rm -rf src/` 重新从源文件拆分，会覆盖手工改动。
   只有"想把最新版单文件重新拆一次"时才跑（先备份 src/）。
4. 片段文件里去掉了外层 `<style>` / `<script>` 标签（方便编辑器识别语言），
   原标签存在 `manifest.json` 的 `tag` 字段，`build.py` 拼回时自动补上。
5. `build.py --check` 的 sha256 只在 `src/` 未被手工修改时等于原文件值；
   改了 src 后应显示"不一致"，这是预期行为，不是错误。
6. 源文件是 CRLF 换行。用编辑器改片段时如果被转成 LF，`build.py` 仍能拼出可运行文件，
   但 sha256 会对不上——交付前用 `file dist/DataGuard.html` 确认仍是 CRLF。

## 源文件

`~/Downloads/DataGuard-质量档案-原型-v3.html`（CRLF 换行，1,594,341 字节）
sha256 `69f9c0baa7967edd…`（完整值见 `manifest.json`）

> 脚本以 `newline=''` 读写，CRLF 原样保留，因此 `cmp` 可以逐字节比对通过。

## 下一步（可选的进一步提速）

当前拆分是**按 HTML 结构**切的，已经解决了 90% 的痛点。若还想再拆：

- `page-onboard.html`（592 行）可按 4 个步骤条拆成 `ob-step1~4.html`
- `js/inline-L08689.js`（2,594 行，页面切换 + 侧栏）可拆成 `nav.js` / `sidebar.js`
- `blocks/` 里的 `01-qlMask` 等 1 行小文件是纯占位，可合并
