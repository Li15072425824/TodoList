---
name: ui-guard
description: 按岚图（Voyah）UI/UE 规范生成 Guard 安全防护色系（青绿色系，主色 #0FA5A5）的 demo HTML 页面。当用户要求生成该色系的 demo / 原型 / 示例页面（如数据质量管理平台 DataGuard 的质量体检 / 质量监控 / 规则管理 / 质量档案类页面）时必须使用本 skill。
---

# DataGuard Demo 生成规范（Guard 安全防护色系）

本 skill 是 `voyah-demo`（蓝色主版 #3773DB）的 **Guard 安全防护色系变体**。色值体系已按《DataGuard 质量档案原型 v3》（2026-11 BUILD）重新蒸馏，替换了上一版基于「数据产品矩阵路演版调色板」的过期色值（旧主色 #41969F / 旧文字灰 #111/#333/#666/#999 / 旧语义色 #00D115 等已作废）。组件结构、字体栈、间距节奏、圆角梯度、AI 对话组件沿用 Voyah Design 规范。

## 色系定位

| Skill | 色系 | 主色 | 适用场景 |
|---|---|---|---|
| voyah-demo | 标准蓝 | #3773DB | 通用 Voyah 系统页面 |
| **ui-guard** | 青绿 | #0FA5A5 | 数据质量管理、安全防护、质量体检/档案类页面 |
| ui-work | 青绿 | #419F93 | Guard 安全防护（数据工坊/开发工作台类页面） |
| ui-ops | 蓝灰 | #41809F | 运维管控类页面 |
| ui-agent | 深蓝灰 | #416A9F | 智能体/Agent 类页面 |

## 使用步骤（必须按顺序执行）

1. **复制样式文件**：把本 skill 目录下的 `assets/tokens.css` 复制到 demo 输出目录（与 HTML 同级），并在 HTML `<head>` 中 `<link rel="stylesheet" href="./tokens.css" />`。
2. **读组件参考**：读 `references/components.md`，按其中的 `vx-*` 类名和 HTML 片段组装页面。
3. **生成 demo HTML**：单文件优先（HTML + 内联 `<style>` 布局代码），引入 tokens.css。

## 硬性规则（颜色）

- **颜色只允许用 `var(--vx-*)`**，不得出现 tokens.css 之外的硬编码色值（白色 `#fff`/透明除外）
- 主色恒为 `--vx-primary`（#0FA5A5）：hover 用 `--vx-primary-hover`（#23B7B4，变浅），按下用 `--vx-primary-active`（#0B8A8A，变深），选中/激活浅底用 `--vx-primary-bg`（#E8F7F6），信息提示浅底用 `--vx-primary-soft`（#E6F7F6）
- 更深档 `--vx-primary-deep`（#0B7A7A）用于 pressed 强调或体系色（完整性维度标签），不作常规交互态
- 主色描边：常态 `--vx-primary-line`（#BFE9E6），hover/强调 `--vx-primary-line-hover`（#66C6C6）；浅主色按钮（「配置」类）用 `vx-btn-soft`（浅主色底/文字/描边，颜色见 tokens.css）
- **文字是深蓝黑体系，不是纯灰**：标题/正文 `--vx-text-title` / `--vx-text-primary`（#12263F）；次级 68% 透明度、说明 52%、占位/极弱 28%（均为 `rgba(18,38,63,x)`）；禁用 `--vx-text-disabled`（#C6CBD4）；表头 `--vx-text-table-head`（#4E5969）。不得使用纯黑 `#000`
- 线条由弱到强：表格行线 `--vx-line-1`(#F2F5F9) → 卡片/表头 `--vx-line-2`(#E9EDF4) → 控件/输入框 `--vx-line-3`(#E6ECF3) → 禁用 `--vx-line-4`(#C6CBD4) → 强调 `--vx-line-5`(主色)
- 背景：页面底色 `--vx-bg-layout`(#F6F9FC)，卡片白底 `--vx-bg-base`，卡片内浅色区块 `--vx-bg-card-alt`(#FCFDFF)；通用 hover 底 `--vx-fill-hover`(#F3F4F6)，表格行 hover `--vx-fill-row-hover`(#F5F9FF)，选中行 `--vx-fill-selected`(#E8F7F6)
- 语义色（以「文字深档 + 浅底」成对使用，浅底不是纯色板）：
  - 成功：文字 `--vx-success-dark`(#0B7A48) / 底 `--vx-success-bg`(#E7F7ED) / 主体图标 `--vx-success`(#16A34A)
  - 警告：文字 `--vx-warning-dark`(#B45309) / 底 `--vx-warning-bg`(#FFF6E6) / 主体 `--vx-warning`(#D97706)
  - 错误：文字 `--vx-error-dark`(#B42318) / 底 `--vx-error-bg`(#FDECEC) / 主体 `--vx-error`(#DC2626)；必填星号用 `--vx-error`
  - 信息：文字 `--vx-info-dark`(#185FA5) / 底 `--vx-info-bg`(#E6F1FB) / 主体 `--vx-info`(#0284C7)
  - 紫色：文字 `--vx-purple`(#6D3FC0) / 底 `--vx-purple-bg`(#F0EAFB)
- 交互态：主色系 **hover 变浅、点击变深**（符合 Voyah 规则）；**语义色按钮（危险/提示）hover 加深**（原型惯例）。禁用统一 `--vx-btn-disabled-*`
- 质量维度标签、质量等级徽标必须有实色底：用 `vx-dim-*`（完整性/准确性/有效性/及时性/唯一性/一致性）与 `vx-grade-a..e`，不得自创色值
- 状态胶囊用 `vx-status-*`（ok / confirm / check / bad / gray / info），细小标签用半透明底（`--vx-status-*-bg`）
- 需要图标时：单色线性图标内联 24×24 SVG + `currentColor`（1~1.5px stroke）；业务彩色图标从 MasterGo 图标库导出（design.md §5）

## 硬性规则（非颜色）

- 间距按 4px 网格（Sn=4n）：组件间 8px、输入框内容 12px、按钮左右 16px、卡片 16px、页面/弹窗 24px
- 列表与卡片内部（design.md §3.4/§3.5）：卡片标题↔内容体 12px；卡片内子项间距统一（8 或 12px，不得 9/10/11px 或不一致）；列表行上下 padding 8 或 12px、每行等高；列表行主/辅文字间距 4px；卡片内区块不得用 `padding:0` 抹掉卡片上边距
- 字号口径（design.md §2.2）：正文 **14px**、辅助 **12px**（无 13px 档）；标题（卡片/弹窗/区块）与正文同为 14px、字重 **600**，只靠字重区分层级；仅页面大标题/KPI 数字可用 18~24px
- 表格字号（design.md §2.2）：`th` 与 `td` 同为 **14px**，表头仅靠字重 **600** 区分；`td` 及单元格内文字与 td 同字号、不得更小；定宽小方框内的纯图标字形可保持 9~10px
- 圆角按组件类型：Button/Input 6px、Card/会话项 8px、气泡/Prompts 12px、Switch 胶囊、Sender 20px
- 页面底色 `--vx-bg-layout`(#F6F9FC)，内容区白底卡片；正文字号 14px、辅助 12px，控件高度默认 32px
- AI 对话类 demo 必须用 Bubble（AI 灰底左对齐 / 用户主色右对齐）+ Sender + Conversations 布局，参考 components.md 的「标准 AI 对话页面骨架」
- 不要引入外部 UI 框架（Bootstrap/Tailwind 等）；少量布局 CSS 写在 demo 内联 `<style>` 里

## 组件覆盖范围

与 `voyah-demo` 完全一致（基础组件 + AI 对话组件，`vx-*` 类名），另加数据质量类业务组件（状态胶囊 `vx-status-*`、维度标签 `vx-dim-*`、等级徽标 `vx-grade-*`），见 references/components.md。未覆盖的组件用 token 自行组合：白底 + `--vx-line-2` 边框 + 8px 圆角 + 12/16px 内边距。

## 与原型的关系说明

色值来源《DataGuard 质量档案原型 v3》（v32/v33 主题层 `:root` 与全文件高频色值统计）。原型中 `--primary-hover: #23B7B4` 本身即「变浅」值，与本 skill 的交互态方向一致，无需修正。原型残留的旧色（#389E0D、#F04438、#8F44FF、#00D115 等）已统一归并到本 skill 的语义色（见 design.md §1.9 变更记录）。原型后续更新时，按同样方法重新蒸馏并同步 tokens.css。
