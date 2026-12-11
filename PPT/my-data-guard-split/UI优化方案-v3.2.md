# DataGuard 原型 · 按《岚图数字化 UI 标准化规范 v3.2》优化方案

> 目标工程：`/Users/lixing/WorkRep/TodoList/PPT/my-data-guard-split`
> 规范：`/Users/lixing/WorkRep/TodoList/PPT/ui-spec-review/岚图数字化UI标准化规范-v3.2-精简版.md`
> 原则：只改视觉（颜色 / 字号 / 字重 / 行高 / 圆角 / 间距 / 投影 / 组件外观 / 动效），
> 不动内容、布局结构、交互流程、默认态（规范 0.1）。壳子层（侧栏 / 顶栏 / 内容区 / 卡片 / 筛选 / 表格）按规范 0.1-5 可调整。

---

## 一、现状审计（v3.2 差距）

| 项 | 现状 | v3.2 要求 | 差距 |
|---|---|---|---|
| 品牌色 | `--primary:#0FA5A5`（Guard 青绿） | `--vx-primary:#3773DB` 单一色板，无换肤 | 全站色相需替换 |
| Token 源 | 4 处重复 `:root`，值不一致（lantu / inline-L00009 / dg33.theme / v4） | 单一 Token 真源（1.12 总表） | 需收敛 |
| 正文字号 | `--fs-body:13px`，`td` 10.5px、`th` 12px | 正文 14px / 22px；表格 th、td 同为 14px | 主体全面偏小 |
| 字号档位 | 9 / 9.5 / 10 / 10.5 / 11 / 11.5 / 12.5 / 13px 大量混排（1527 处 font-size） | 仅 12 / 14 / 16 / 18–24 档；10/11px 仅限登记例外 | 规格外档位过多 |
| 字体 | 外链 Noto Sans SC + JetBrains Mono | PingFang SC 正文栈 + 数字 number 栈 + tabular-nums | 需移除外链、统一数字栈 |
| 硬编码色值 | CSS 1223 处 hex，页面内联 58 处 | 颜色只允许 Token（白/透明除外） | 需替换或登记例外 |
| 圆角 | 3/4/5/6/7/8/9/10/11/12/14/50% 混用 | 2/4/6/8/12/16/9999 | 需收敛 |
| 外壳 | 侧栏 210/216/208 不定、顶栏 52/56 不定、顶栏有 1px 下边框 | 侧栏 208 + 右缘 1px 纯白；顶栏 56 纯白 + 投影、无边框 | 需统一 |
| 内容区 | `--bg:#F6F9FC`/`#F5F6F7` | `#F4F4F6` | 需统一 |
| 卡片 | 多种 border + shadow 混用 | 白卡、圆角 8、内边距 16、无描边、`0 1px 15px rgba(0,0,0,.05)` | 需统一 |
| 表格 | 行线 `#F2F4F8`、表头 12px | 虚线 `#EBEBEB`、表头 14/550、数据 14/500 | 需统一 |
| 原生控件 | 32 处 `<select>` 原生弹层 | 必须自绘 select-picker；原生 select 为 0 | 需组件化替换 |
| 滚动条 | 各容器各自 `::-webkit-scrollbar`，8px 灰条 | 统一悬浮滑块 6px，静止淡出，可拖拽 | 需统一封装 |
| 动效 | 0.13/0.14/0.15/0.16/0.18/0.25/0.4s + ease | 4 档 duration + 3 条 easing（禁 ease / linear 例外） | 需替换 |
| z-index | 60/85/94/95/99/130/170/9990/9999/10000/20000/99999 | 7 档 Token（0/100/200/1000/1100/1200/1300） | 需收敛 |

> 页面/文件量：23 个页面、15 个 CSS、23 个 JS、`dist/DataGuard.html` 约 1.74MB。
> 本工程已建好拆分 + 构建链（`build.py`），适合做“Token 收敛 + 覆盖层”式改造，而不是逐页重写。

---

## 二、关键决策点（需拍板）

### 决策 1 · 品牌色

| 方案 | 做法 | 影响 |
|---|---|---|
| **A（推荐，按规范）** | 全站切 `#3773DB` 蓝色单一色板，删除青绿体系 | 完全符合 v3.2 1.1；DataGuard 失去模块色身份 |
| B（保留身份） | 保留 `#0FA5A5`，按规范附录 F.X17 登记为“原型定制色”例外 | 与 1.1“全站只有一套品牌色”冲突，需走变更流程登记 |

> 规范 v3.2 明确删除 24 套皮肤与换肤、品牌色唯一真源为 demo `tokens.css`（`--vx-primary*`）。
> 默认按 **A** 执行；如要保留 Guard 青绿，请明确指出，我按 B 登记例外实现。

### 决策 2 · 外部字体

- 规范 1.5 要求正文 `PingFang SC / Helvetica Neue / 微软雅黑`，数字 `number` 栈 + `tabular-nums`。
- 现状 `index.html` 外链 `Noto Sans SC` + `JetBrains Mono`（两处）。
- 建议：**移除外链**，统一系统字体栈；`--mono` 映射到 `--font-family-number`。

### 决策 3 · 首批范围

- 建议先做 **P1 Token 层 + P2 壳子/表格/卡片**：不改页面结构与交互，视觉收益最大、风险最低。
- 自绘 `select-picker`（32 处原生 select）与悬浮滑块作为 P3，单独验收。

---

## 三、优化策略：兼容层，而不是逐页重写

不直接改 23 个页面里 528 处内联样式，而是：

1. **新增单一 Token 源** `src/css/tokens-v32.css`
   - 写入 v3.2 全部 Token（颜色 / 字体 / 字号 / 间距 / 圆角 / 阴影 / 动效 / z-index）。
2. **旧变量映射层**（同一文件末尾）
   ```css
   --primary: var(--vx-primary);
   --primary-hover: var(--vx-primary-hover);
   --primary-active: var(--vx-primary-active);
   --primary-soft: var(--vx-primary-bg);
   --ink: var(--vx-text-primary);
   --ink-2: var(--vx-text-secondary);
   --bg: var(--vx-bg-page);
   --card: var(--vx-bg-container);
   --line: var(--vx-line-1);
   --mono: var(--vx-font-family-number);
   ...
   ```
   → 旧 CSS 一行不改也能整体换色，先把“色相/字体/圆角”拉到规范。
3. **组件覆盖层** `src/css/spec-v32.css`（最后加载）
   - 顶栏 / 侧栏 / 内容区 / 卡片 / 表格 / 筛选 / 分页 / 按钮 / 状态标签 / 滚动条。
   - 只写规范差异项，不复制现有样式。
4. **构建接入**
   - `src/index.html` 在现有 CSS 之后插入两个 `<!--@@DG:css/...@@-->` 标记。
   - `manifest.json` 补两个文件条目（tag=`<style>`）。
   - `build.py` 无需改动。
5. **基线保护**
   - 改造前记录 `dist/DataGuard.html` sha256；每阶段 `python3 build.py --check`。
   - 兼容层可一键回退（删除两个 CSS 文件与 index 两行标记）。

---

## 四、分阶段执行

### P1 · Token 与全局排版（预计改动 3–4 个文件）

- 新建 `src/css/tokens-v32.css`：
  - 颜色：品牌 6 值、中性 13 阶、功能色 5 族 3 档、图表 8 色。
  - 字体：`--font-family`、`--font-family-number`；移除 `--mono` 外链依赖。
  - 字号：`--fs-body:14px/22px`、`--fs-aux:12px/20px`、`--fs-title:16px/24px`。
  - 间距 `S1~S20`、圆角 2/4/6/8/12/16/9999、阴影 3 条、动效 4+3、z-index 7 档。
  - 旧变量→新 Token 全量映射。
- 新建 `src/css/spec-v32.css`：先写全局规则
  - `body{font:14px/22px var(--font-family);color:#222}`
  - `h1..h6` 字重/字号收敛；数字容器挂 number 栈 + `tabular-nums`。
  - 删除 `transition:all/ease` 类规则，替换为 Token 动效。
- 修改 `src/index.html`：移除 2 处外部字体 `<link>`；追加 2 个 CSS 标记。
- 修改 `manifest.json`：登记新文件。

**验收**：全站主色变 `#3773DB`；正文 14px；不再加载 Noto/JetBrains；console 无 error。

### P2 · 壳子 / 表格 / 卡片 / 筛选 / 分页（1–2 个文件，集中在 spec-v32.css）

- 侧栏：208px、右缘 1px `#FFF`、Logo 区 56px、菜单 16px icon、hover `#ECF1F9`。
- 顶栏：56px 纯白、阴影 `0 2px 10px rgba(0,0,0,.05)`、去边框；面包屑 12px。
- 内容区：`#F4F4F6`、>1440 左右 20 / 上 16 / 下 20；≤1440 四边 16。
- 卡片：白底、圆角 8、内边距 16、无描边、`0 1px 15px rgba(0,0,0,.05)`；卡间距 16。
- 表格：
  - th 14/550 `#555`，td 14/500 `#222`；表头下无分割线；
  - 行线虚线 `#EBEBEB`；无外围描边；复选框 12px；
  - 数值列左对齐 + tabular-nums；编号列 90px；操作列右对齐。
- 筛选：4 列网格、label 80px 右对齐带冒号、条件间距 16、查询/重置 32px。
- 分页：靠右、页码 24×24、字号 14、圆角 4、与表格间距 12（不叠加）。
- 状态标签：统一 24 高、全胶囊圆角 12、12/500；映射到 6 类语义。
- 按钮：小 28 / 中 32 / 大 40；`btn-query`→primary、`btn-ghost`→default 的尺寸/色值对齐。
- 滚动条：先隐藏原生条，统一 6px 悬浮滑块样式（可拖拽逻辑放到 P3）。

**验收**：列表页 / 首页 / 详情页截图与规范逐条对照（0.5 的 14 条）。

### P3 · 控件与交互（组件化）

- `select-picker`：32 处原生 `<select>` → 自绘（trigger + popover + menu-item）；分页“每页条数”、筛选下拉、规则配置下拉优先。
- `DateSelect`：确认无原生 `type="date"`；如有则替换。
- 悬浮滑块 `FloatingScrollbar` / `setupScrollbar`：内容区、表格、抽屉、弹窗、下拉统一。
- 动效 Token 全量替换（4 档 + 3 easing），加 `prefers-reduced-motion`。
- 焦点环 / 错误态 / sticky 表头 / 骨架屏（1.13 拟定值）。
- 刷新状态保持（4.3）：hash + `history.replaceState` try/catch。

**验收**：原生 select/date 弹层 = 0；滑块统一；动效 grep 无 `ease`/`linear`（机械运动除外）。

### P4 · 清理与交付

- 清理规格外字号/圆角/hex（按文件分批），保留附录 F 登记例外。
- `python3 build.py` 产出 `dist/DataGuard.html`。
- 自检 grep 门禁：
  ```bash
  grep -rn "#[0-9A-Fa-f]\{6\}" src/css src/pages | grep -v "var(--"   # 应为 0（白/透明除外）
  grep -rn "font-size:\(9\|9.5\|10\|10.5\|11\|11.5\|12.5\|13\)px" src/css src/pages  # 仅登记例外
  grep -rn "transition:.*\(ease\|linear\)" src/css                      # 仅机械运动
  grep -rn "z-index:[0-9]" src/css | grep -v "var(--"                  # 应为 0
  grep -rn "<select" src/pages src/blocks                              # 应为 0
  ```
- 交付说明按附录 G.2 模板输出，列出偏离点、修复点、例外引用、TODO(spec-gap)。

---

## 五、风险与回退

| 风险 | 处理 |
|---|---|
| 覆盖层与页面内联样式冲突 | 覆盖层用最后加载 + 必要 `!important`；逐页截图验收 |
| 品牌色切换后语义色对比度 | 按 1.3 三档取色；标签属 F.X18e 豁免 |
| 32 处原生 select 改造影响交互 | P3 单独做，逐页回归；保留原 `onchange` 逻辑 |
| 构建 sha256 变化 | 预期行为；以“可运行 + 视觉验收”为准，不再要求字节等价 |
| 现有 Vue 表格迁移 | 不需要改：`DgTable.js` 复用同一套 class，Token/覆盖层自动生效 |

---

## 六、建议执行顺序

1. 确认决策 1（品牌色 A/B）与决策 2（移除外链）。
2. 执行 P1 + P2，产出第一版 `dist/DataGuard.html` 与截图对照。
3. 评审通过后做 P3（select-picker / 滑块 / 动效）。
4. P4 清理与交付说明。

> 当前默认建议：**A + 移除外链 + 先做 P1/P2**。