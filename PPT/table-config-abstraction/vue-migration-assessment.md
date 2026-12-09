# 「先转 Vue、再打包回 HTML」方案评估

- 评估对象：`PPT/my-data-guard-split`（DataGuard 质量档案原型）
- 评估问题：把现有单文件 HTML 原型改写成 Vue 工程、再由 Vue 打包输出单 HTML，是否能让后续编辑（尤其表格）更顺手？
- 日期：2026-12-09

## 0. 一句话结论

**方向对，但需要拆成两个问题**：表格层用 Vue 收益高、风险可控；整站重写成 Vue 是"重写 591 个全局函数"的量级，而不是"换个模板语法"。推荐 **Vue 只接管表格层（B 方案）**，其余保持现状，增量迁移。

## 1. 现状实测（成本基线）

| 指标 | 数值 |
|---|---|
| 页面 | 23 个 `.page`，全部同时挂载在同一个 HTML；`.page.active{display:block}` 切换 |
| 脚本 | 23 个 `<script>` 一次性加载，无模块边界 |
| JS | 11,231 行；**591 个 `function` 声明**；**393 个 distinct `window.*` 名字** |
| 事件绑定 | **682 个 `onclick`**，其中 **274 个不同的根函数**；仅 4.7% 是内联逻辑 |
| DOM 耦合 | `getElementById` 505 次、`querySelector*` 302 次、`.innerHTML=` 235 次 |
| 动态行为 | `addEventListener` 55 次、`setTimeout` 62 次、`localStorage` 15 次 |
| 网络 | `fetch/XHR` 仅 1 次（基本无接口层） |
| CSS | 5,944 行 / 15 个文件，全部是**全局 class**（`.tbl`/`.fname`/`.stt`/`.dimtag`…，cell 内 65 个 class） |
| 构建 | 纯 Python `build.py`（标记展开 + sha256 校验），**零 Node 工具链**（无 package.json） |
| 交付产物 | `dist/DataGuard.html` 1.5 MB 单文件；README 要求保持 CRLF |
| 溯源 | `data-page-node-id` 1,946 处（MasterGo 设计稿锚点），**无任何消费方** |
| 表格 | 30 张已 JSON spec 化 + 22 处 JS 手拼 `DGTable.head` |

## 2. Vue 在「表格」上真实能带来什么

| 现有痛点（实测） | Vue 对应能力 | 收益 |
|---|---|---|
| 11 套分页器 + 4 张表静态死链 | 一个 `Pager.vue`，`props: total/size/page` + `emit` | 11→1，状态天然响应式 |
| 45% 的格子是混合标记（504/1118） | **具名插槽 / 作用域插槽**替代字符串拼接 | 自定义 cell 不必拼 HTML |
| 列配置 + 列显隐靠 `.cells[n]` 下标（`setCol`） | `v-for` 按 key 渲染 + `v-if` 显隐 | 列可增删不再错位 |
| 235 次 `innerHTML=` | `v-for` + 模板 | 去手写拼接 |
| 65 个 cell class 冲突 | SFC `scoped` / CSS Module | 词表可收敛（但要重写样式） |
| 20 个动态填充器写法各异 | 一个 `<DgTable :spec :rows>` | 统一入口 |

## 3. Vue 方案的代价与坑（按严重度）

1. **重写量 ≠ 表格量**。591 个函数 / 393 个 window 名字 / 682 个 onclick 里，绝大多数不在表格里。全量 Vue 意味着把 `it2.js`(1,756 行)、`inline-L08689.js`(2,590 行) 等全部重写成组件，**这是重写，不是迁移**。
2. **全局状态桥接**。`OBTBL`/`OBSel`/`OBINFO` 是跨文件隐式全局（34/32/11 次引用）。Vue 想要响应式 store，老代码想要裸全局，混用时需要显式 `window` 桥（`window.toast` 106 次 onclick 依赖它）。
3. **单文件 / 离线约束**。需 `vite-plugin-singlefile` 全量内联，避免 `file://` 下 module CORS 失败；Vue 运行时约 40–90 KB(gz)，1.5 MB 再长大可接受。
4. **CRLF 契约**。Vite 输出 LF，若交付仍要求 CRLF（README 明确要求），需后处理。
5. **设计稿溯源**。Vue 模板会丢 `data-page-node-id`（1,946 处）；若还要跟 MasterGo 做设计走查/C2D 同步，**重构后即断开**。
6. **样式冲突**。现有 15 个全局 CSS（5,944 行）强依赖全局类名；SFC scoped 与它并存会出现"继承不到 / 优先级打架"。要么保留全局 CSS（则 Vue 的样式隔离收益为 0），要么重写样式（大工程）。
7. **构建链叠加**。目前是"零依赖 Python"。引入 Vue 后要么替换成 Vite（丢掉 sha/CRLF 校验模型），要么双链并存（Python 拼装 + Vite 子包），复杂度上升。
8. **回归判据**。dist sha256 已漂移（`79555342…` ≠ `69f9c0ba…`），逐字节回归本来就失效；Vue 化后只能用"逐表 HTML 快照 diff"做回归——可接受，但需要新建。

## 4. 三档方案对比

| 方案 | 内容 | 工作量 | 风险 | 编辑体验提升 |
|---|---|---|---|---|
| **A. 全量 Vue 重写** | 23 页全部 SFC 化，Vite 打包单 HTML | 很大（≥ 591 函数重写 + 样式重构） | 高（回归面广、溯源丢失） | 整体最好 |
| **B. Vue 只接管表格层（推荐）** | 保留老壳与老 JS；表格用 `<DgTable>` 组件，Vite/Python 并行；逐表迁移 | 中（30 表可一个个迁） | 中低（边界清晰，可回滚） | 表格编辑提升 ~90% |
| **C. 不上 Vue，强化 DGTable** | 纯 JS 补 `renderer` 注册表 + 完整 `pager` + 表头对象化 | 小 | 低 | 表格编辑提升 ~60% |
| **D. 免构建 Vue** | 内联 `vue.global.prod.js`，只挂表格组件，保留 build.py 单链 | 小中 | 中（模板编译在浏览器，调试弱） | ~70%，零 Node 依赖 |

## 5. 推荐落地切片（若要验证 B 方案）

选**一个页面**做试点，不要先动全局：

- 目标页：`page-list`（14 列、列显隐、排序、行点击、分页——把所有难点集中在一处）
- 做法：
  1. 把 `page-list-00.json` 转成 Vue 版 spec（`columns[{key,title,width,sort,render}]` + `rows[]`）；
  2. 写 `<DgTable>` + `<DgPager>` 两个组件；
  3. 用 Vite 单文件打包，**只在 dist 内联这两个组件**；老页面保持原样；
  4. 建立"逐表 HTML 快照 diff"作为回归，替代失效的 sha。
- 验收标准：改列/加列/隐藏列/换分页尺寸/点行跳转，全部只改 spec JSON，且不影响其余 22 页。

## 6. 结论

- 「Vue 打包回 HTML」这条路径**在表格层是明显值得的**（响应式分页、插槽化 cell、key 化列，正好对上现存 11 套分页、45% 混合 cell、下标耦合三大痛点）。
- 但**不要一步到位全站 Vue**：真正的成本在 591 个全局函数和 5,944 行全局 CSS，不在表格。
- 实操建议：**B 方案 + page-list 试点**，先拿到"表格编辑变好"的确定性收益，再决定要不要推进全量。
- 若设计稿同步（`data-page-node-id`）还有价值，**不要做全量重写**，只做表格层。

> 注：`research-report` skill 在当前环境未安装，已按项目兜底规则直接产出并归档本报告。
