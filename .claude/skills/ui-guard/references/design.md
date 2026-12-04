# 岚图（Voyah）数字化 UI/UE 设计规范 · Guard 安全防护色系

> **来源**：MasterGo《岚图数字化UI/UE规范》设计稿「全局UI样式标准」页（间距 / 线条 / 图标 / 按钮 / 字体 / 色彩 六个 frame），逐图层提取的标注值，非二次推测。
> **本 skill 色系**：Guard 安全防护（青蓝绿色系）。主色序列取自《DataGuard 质量档案原型 v3》（#0FA5A5 系），
> 交互态遵循 Voyah 规范方向（hover 变浅 / active 变深）；中立色、语义色板取自 DataGuard 原型实测，字体、间距、圆角与蓝色主版完全一致。
> **用途**：生成 demo / 原型时的唯一视觉依据。配套 token 见 `assets/tokens.css`（`--vx-*`），组件用法见 `references/components.md`。
> 设计稿链接：https://mastergo.com/file/192726801132881?page_id=M （全局UI样式标准页）

---

## 1. 色彩 Color

### 1.1 品牌主色（Guard 安全防护色系）

| Token | 值 | 用途 |
|---|---|---|
| `--vx-primary` | `#0FA5A5` | 主色·常规（按钮、链接、选中态、强调） |
| `--vx-primary-hover` | `#23B7B4` | 主色·悬停（变浅） |
| `--vx-primary-active` | `#0B8A8A` | 主色·深色/按下（变深） |
| `--vx-primary-deep` | `#0B7A7A` | 更深档（pressed 强调、完整性维度标签文字） |
| `--vx-primary-light` | `#4DBCBC` | 更浅档（渐变装饰端点） |
| `--vx-primary-bg` | `#E8F7F6` | 主色·浅色底（选中背景、信息提示底） |
| `--vx-primary-soft` | `#E6F7F6` | 信息提示浅底 / 极浅色块（icon 底、标签） |
| `--vx-primary-bg-strong` | `#D6F1F0` | 浅主色按钮 hover 底 |
| `--vx-primary-bg-strong-active` | `#C9ECEB` | 浅主色按钮按下底 |
| `--vx-primary-line` | `#BFE9E6` | 主色系常态描边（选中/强调边框、虚线框、chip 选中） |
| `--vx-primary-line-hover` | `#66C6C6` | 主色系 hover 描边（选项卡片、chip） |
| `--vx-primary-halo` | `rgba(15,165,165,.10)` | 焦点外圈 `box-shadow: 0 0 0 3px` |
| `--vx-primary-selection` | `rgba(15,165,165,.18)` | 文本选中 `::selection` |
| `--vx-gradient-brand` | `linear-gradient(135deg,#23B7B4,#0B8A8A)` | 进度条 / 品牌渐变 |
| `--vx-gradient-hero` | `linear-gradient(96deg,#0FA5A5 0%,#23B7B4 58%,#4DBCBC 100%)` | Hero 横幅 |

主色系透明度用法：淡底 `rgba(15,165,165,.08~.13)`、光环 `.10~.28`、描边 `.25~.45`、深色遮罩 `.18`（选区）。

### 1.2 中立色 · 文字（深蓝黑体系，非中性灰）

| 层级 | 值 | Token | 用途 |
|---|---|---|---|
| 标题 / 正文 | `#12263F` | `--vx-text-title` / `--vx-text-primary` | 页面标题、卡片标题、正文、表格实体 |
| 次级文字 | `rgba(18,38,63,.68)` | `--vx-text-secondary` | 次级说明、表格辅列、按钮文字、标签 |
| 说明文字 | `rgba(18,38,63,.52)` | `--vx-text-caption` | 注释、时间戳、面包屑、表头辅字 |
| 极弱文字 | `rgba(18,38,63,.28)` | `--vx-text-faint` | 占位符、未选中项、极弱提示 |
| 表头文字 | `#4E5969` | `--vx-text-table-head` | 表格 `<th>`（冷灰蓝，介于次级与说明之间） |
| 禁用/置灰 | `#C6CBD4` | `--vx-text-disabled` | 禁用文字、分页禁用 |

不得使用纯黑 `#000`；原型旧灰体系 `#111/#333/#666/#999` 已作废。

### 1.3 中立色 · 线条（由弱到强）

| 级别 | 值 | Token | 用途 |
|---|---|---|---|
| 一级（最弱） | `#F2F5F9` | `--vx-line-1` | 表格行线、区块内弱分割（虚线/实线） |
| 二级 | `#E9EDF4` | `--vx-line-2` | 卡片 / 表头 / 面板外框 |
| 三级 | `#E6ECF3` | `--vx-line-3` | 控件 / 输入框 / 常规分割线 |
| 四级 | `#C6CBD4` | `--vx-line-4` | 禁用边框 / 强灰线 |
| 五级 | `#0FA5A5` | `--vx-line-5` | 强调描边（选中/主色描边） |
| hover | `#BFE9E6` | `--vx-line-hover` | 控件边框 hover（转向浅主色，非加深灰） |

线宽：实线 `line1` 0.5px / 1px、`line2` 2px、`line3` 3px；另有虚线（dashed，2,2）。常规 UI 用 1px。

### 1.4 中立色 · 填充

| Token | 值 | 用途 |
|---|---|---|
| `--vx-fill-1` | `#F7F9FC` | 表头底、浅色块、信息条 |
| `--vx-fill-2` | `#FAFBFC` | 次级面板底、分页底 |
| `--vx-fill-3` | `#EEF1F5` | 轨道底、中性标签底、步骤圆点 |
| `--vx-fill-hover` | `#F3F4F6` | 通用 hover 底（导航项、按钮项、表格行） |
| `--vx-fill-row-hover` | `#F5F9FF` | 表格行 hover（带淡蓝调） |
| `--vx-fill-selected` | `#E8F7F6` | 选中行底（= `--vx-primary-bg`） |
| `--vx-bg-layout` | `#F6F9FC` | 页面整体底色 |
| `--vx-bg-base` | `#FFFFFF` | 卡片、面板、弹窗底 |
| `--vx-bg-card-alt` | `#FCFDFF` | 卡片内浅色区块（chart-cell / 提示块） |
| `--vx-bg-mask` | `rgba(0,0,0,.45)` | 弹窗遮罩 |
| `--vx-bg-tooltip` | `#122A33` | 深色浮层 / tooltip |
| `--vx-scroll-thumb` / `-hover` | `#D6DCDE` / `#BFC8CB` | 细滚动条 |

### 1.5 语义色板

| 语义 | 主体 | 文字深档 | 浅底 | 描边 | 半透明胶囊底 |
|---|---|---|---|---|---|
| 成功 | `#16A34A` | `#0B7A48` | `#E7F7ED` | `#BFE6CE` | `rgba(22,163,74,.12)` |
| 警告 | `#D97706` | `#B45309` | `#FFF6E6` | `#F3DFB8` | `rgba(217,119,6,.12)` |
| 橙红 | — | `#C2410C` | `#FEF0E6` | `#F5D2B8` | — |
| 错误 | `#DC2626` | `#B42318` | `#FDECEC` | `#F6D9D9` | `rgba(220,38,38,.12)` |
| 错误深档 | — | `#B91C1C` | — | — | — |
| 信息 | `#0284C7` | `#185FA5` | `#E6F1FB` | `#CDE1F4` | `rgba(2,132,199,.12)` |
| 紫色 | `#6D3FC0` | `#6D3FC0` | `#F0EAFB` | `rgba(109,63,192,.25)` | `rgba(109,63,192,.10)` |
| 中性灰蓝 | — | `#4B5563` | `#EEF1F5` | — | — |
| 帮助/提示 | `#0FA5A5` | `#0B8A8A` | `#E6F7F6` | `#BFE9E6` | — |

对应 token：`--vx-success(-dark/-bg/-border/-rgb)`、`--vx-warning/--vx-warning-light/--vx-orange`、`--vx-error(-dark/-deeper/-bg/-border)`、`--vx-info(-dark/-bg/-border)`、`--vx-purple(-light/-bg/-border/-rgb)`、`--vx-neutral-*`、`--vx-help-*`。
警告亮橙 `--vx-warning-light`（#F59E0B）只用于收藏星标、亮色装饰，不作常规警示文字。

### 1.6 质量维度标签（实色底）

| 维度 | 文字 | 底 |
|---|---|---|
| 完整性 | `#0B7A7A` | `#E8F7F6` |
| 准确性 | `#0B8A8A` | `#E4F5F4` |
| 有效性 | `#0B7A48` | `#E7F7ED` |
| 及时性 | `#B45309` | `#FFF6E6` |
| 唯一性 | `#6D3FC0` | `#F0EAFB` |
| 一致性 | `#4B5563` | `#EEF1F5` |

Token：`--vx-dim-{name}-text` / `--vx-dim-{name}-bg`，类 `vx-dim-completeness` 等。

### 1.7 质量等级徽标（A→E）

| 等级 | 文字 | 底 | 描边 |
|---|---|---|---|
| A | `#0B7A48` | `#E7F7ED` | `#BFE6CE` |
| B | `#0B8A8A` | `#E6F7F6` | `#BFE9E6` |
| C | `#B45309` | `#FFF6E6` | `#F3DFB8` |
| D | `#C2410C` | `#FEF0E6` | `#F5D2B8` |
| E | `#DC2626` | `#FDECEC` | `#F6D9D9` |

### 1.8 状态胶囊（四级 + 灰/信息）

通过 `ok` = 绿半透明底 / `confirm` 待确认 = 主色半透明底 / `check` 需复核 = 琥珀半透明底 / `bad` 不通过 = 红半透明底 / `gray` 未开始 = `#F3F4F6` 底 + `--vx-text-caption` / `info` 信息 = 蓝半透明底。胶囊内左侧 5px 圆点用 `currentColor`。

### 1.9 变更记录（相对上一版，2026-12 重新蒸馏）

| 项 | 旧值（已作废） | 新值（原型实测） |
|---|---|---|
| 主色常规 | `#41969F` | `#0FA5A5` |
| 主色 hover | `#67ABB2` | `#23B7B4`（原型实测） |
| 主色 active | `#388189` | `#0B8A8A` |
| 主色深档 | `#306F76` | `#0B7A7A` |
| 主色浅底 | `#E8F2F3` | `#E8F7F6`（选中）/ `#E6F7F6`（提示） |
| 主色描边 | `#B7D7DB` | `#BFE9E6`（常态）/ `#66C6C6`（hover） |
| 文字四级 | `#111/#333/#666/#999` | `#12263F` + `rgba(18,38,63,.68/.52/.28)` |
| 禁用文字 | `#C1C1C1` | `#C6CBD4` |
| 线条五级 | `#EBEBEB/#DEDEDE/#888/#737373/主色` | `#F2F5F9/#E9EDF4/#E6ECF3/#C6CBD4/主色` |
| 填充 | `#FAFAFA/#F3F4F7/#F5F5F5` | `#F7F9FC/#FAFBFC/#EEF1F5` + hover `#F3F4F6` |
| 页面底色 | `#F5F5F5` | `#F6F9FC` |
| 成功 | `#00D115/#00A611/#E3F8E8` | `#16A34A/#0B7A48/#E7F7ED` |
| 警告 | `#FFA800/#EA8C00/#FFF1DB` | `#D97706/#B45309/#FFF6E6` |
| 错误 | `#FF2020/#CF2E2E/#FCEBEA` | `#DC2626/#B42318/#FDECEC` |
| 信息 | `#54A7B2` 系 | `#0284C7/#185FA5/#E6F1FB` |
| 紫色 | `#8F44FF/#5000C8` | `#6D3FC0/#7C4FE0` |
| 链接 hover | `#54A0A9` | `#0B8A8A`（= active，带下划线） |
| 危险按钮 hover/click | `#FF8A5D` / `#CF2E2E` | `#B42318` / `#B91C1C`（原型方向为加深） |
| 徽标红 | `#F04438` | `#DC2626` |

---

## 2. 字体 Typography

### 2.1 字体族

| 类别 | 首选 | 备选 |
|---|---|---|
| 中文 | PingFang SC（Mac/iOS 系统） | Microsoft YaHei（Windows 系统） |
| 英文 | Helvetica Neue | Arial |
| 数字展示 | D-DIN | HarmonyOS Sans / Inter |

Web 通用栈：`-apple-system, "PingFang SC", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif`（见 `--vx-font-family`）。大数字展示（KPI、仪表盘）可用 `--vx-font-family-number: "D-DIN", "HarmonyOS Sans", Inter, sans-serif`。

### 2.2 字号 / 行高（文字层级）

| 文字层级 | 字号 | 字重 | 推荐行高 | 倍数 | 使用场景 |
|---|---|---|---|---|---|
| 页面大标题 | 18~24px | 600 | 32~40px | 1.6~1.7 | 页面顶部标题、重要数据展示（KPI 数字 24px） |
| 标题（卡片 / 弹窗 / 区块） | **14px** | **600** | 22px | 1.57 | 卡片标题、弹窗标题、区块标题、表头 |
| 正文（主字号） | **14px** | 400 / 500 | 22px | 1.57 | 表单、表格单元格、按钮、常规段落、左侧导航栏 |
| 辅助说明 | **12px** | 400 / 500 | 20px | 1.67 | 提示文字、备注、时间戳、列表副行、标签胶囊 |
| 大段描述 | 14~16px | 400 | 24~28px | 1.6~1.75 | 帮助文档、详情页说明 |

**标题与正文同字号、只靠字重分层（强制）**：

- 标题（卡片标题、弹窗标题、区块标题）与正文**同为 14px**，标题字重 **600**、正文 400/500；**不得把标题放大到 16px 来区分层级**。
- 不再存在 13px 这一档：正文基准恒为 **14px**，辅助恒为 **12px**；除图标字形外不得出现 13px。

**表格字号一致性（强制）**：

- **表头 `th` 加粗**：字重固定 **600**（不得用 400/500），与单元格正文靠字重区分。
- **表头与单元格同字号 14px**：`th` 与 `td` 均为 **14px**（不再有「表头比单元格大一档」的 13→14 规则）。表头与其内部元素（排序箭头、辅助标记等）同字号。
- **单元格 `td` 及单元格内嵌元素保持一种字号**（次级说明 `.sub`、等宽数字 `.mono`、状态文字、等级徽标、维度标签文字等）不得比单元格正文小。
- 单元格内的纯图标字形（ⓘ 提示标、▾/▸ 排序箭头、维度色块编号、等级圆点等，位于定宽小方框内）可保持 9~10px，不计入本条。

### 2.3 字重

仅三种：**Regular 400 / Medium 500 / Bold 600**。按钮、气泡等强调文字用 500-600。

---

## 3. 间距 Spacing

### 3.1 基本规则

> **Sn = 4px × n（n 为正整数）**。所有组件的尺寸与距离均取 4 的倍数，避免出现 6、9、11 等非 4 倍数值。
> 相关性越强的元素之间间距越小。

| S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | … | S20 |
|---|---|---|---|---|---|---|---|---|---|
| 4 | 8 | 12 | 16 | 20 | 24 | 28 | 32 | … | 80 |

**最常用四种：S6(24px)、S4(16px)、S3(12px)、S2(8px)**。

### 3.2 组件级建议

- 组件之间间距：**8px**
- 输入框内容 padding：**12px**
- 按钮左右 padding：**16px**

### 3.3 页面 / 弹窗 Padding

| 区域 | 左 | 右 | 上 | 下 |
|---|---|---|---|---|
| 导航 | 24 | 24 | — | — |
| 页面内容 | 24 | 24 | 16 | 24 |
| 弹窗 | 24 | 24 | — | — |
| 卡片 | 16 | 16 | 16 | 16 |
| 输入框内容 | 12 | 12 | 6 | 6 |

对应 token：`--vx-space-1..8` = 4/8/12/16/20/24/28/32px（语义别名 `--vx-space-xxs..xxl`）。

### 3.4 卡片内部结构（强制）

- **卡片标题 ↔ 内容体**：间距 **12px**（无分隔线时用 `margin-bottom:12px`；有分隔线时标题 `padding-bottom:12px` + 分隔线）。
- **卡片内列表区块**：不得在卡片内部再写 `padding:0 ...` 抹掉卡片自身的上内边距（§3.3 卡片 16/16/16/16）。若列表需要贴着标题行，改用「标题行自带 `padding-bottom:12px` + 分隔线」的写法，而不是把区块上边距归零。
- **卡片内子项间距统一**：同一组子项（待办块、提示块、列表项）的纵向间距必须一致，且取 4 倍数（8px 或 12px，推荐 8px）。禁止同一组内出现 9px / 10px / 11px 或 9/9/12 这类不一致值。

### 3.5 列表行（强制）

- **行间距均匀**：同一列表的每一行高度必须一致（行内多行文字 + `align-items:center` 撑高时，用上下 padding 而不是靠子元素高度撑行）。
- **列表行上下 padding**：取 **8px**（密集列表）或 **12px**（常规列表），禁止 9px / 10px / 11px。行与行之间用行线分隔时，不再额外加 margin/gap。
- **行内左右区块**：同一行内左侧文字块与右侧数值/操作块**垂直居中**（`align-items:center`）；若两侧高度差超过一倍，视为行内留白失衡，需检查右侧区块是否误设了独立的上下 padding。
- **列表行内文字**：主行文字 13px、辅助行文字 12px 时，两者间距取 **4px**（`margin-top:4px`），禁止 2px / 3px。

---

## 4. 按钮 Buttons

### 4.1 类型

主要按钮（Primary）、次要按钮（Secondary）、线框按钮（Outline）、危险操作（Danger）、提示按钮（Prompt）、反白按钮（Whiteline）、文字链接（Text-link，主色/深色两种）、虚线按钮（Dashed）。

> 主要与次要按钮共同出现时，**主要按钮在左侧**。

### 4.2 尺寸

| 尺寸 | 高度 | 左右 padding | 圆角 |
|---|---|---|---|
| Large | 40px | 16px（文字+16px×2） | 6px |
| Middle（默认） | 32px | 16px | 6px |
| Small | 24px | 8px（文字+8px×2） | 4px |

### 4.3 图标+文本按钮

icon 尺寸与字体一致，与文字间隔 4px：

| 尺寸 | icon | icon-右 | 下 | 左右 |
|---|---|---|---|---|
| Large | 12px | 8px | 4px | 16px |
| Middle | 8px | 6px | 4px | 16px |
| Small | 8px | 2px | 4px | 8px |

### 4.4 状态矩阵（Normal / Hover / Click / Disabled）

格式：text 文字色 / fill 填充色 / border 边框色。

| 按钮 | Normal | Hover | Click | Disabled |
|---|---|---|---|---|
| 主要 | `#FFF` / `#0FA5A5` / — | `#FFF` / `#23B7B4` / — | `#FFF` / `#0B8A8A` / — | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 次要 | `rgba(18,38,63,.68)` / `#FFF` / `#E6ECF3` | `#0FA5A5` / `#FFF` / `#0FA5A5` | `#0B8A8A` / `#FFF` / `#0B8A8A` | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 浅主色 | `#0B8A8A` / `#E6F7F6` / `#BFE9E6` | `#0B8A8A` / `#D6F1F0` / `#0FA5A5` | `#0B8A8A` / `#C9ECEB` / `#0FA5A5` | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 线框 | `#0FA5A5` / 透明 / `#0FA5A5` | `#23B7B4` / 透明 / `#23B7B4` | `#0B8A8A` / 透明 / `#0B8A8A` | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 危险 | `#FFF` / `#DC2626` / — | `#FFF` / `#B42318` / — | `#FFF` / `#B91C1C` / — | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 提示 | `#FFF` / `#D97706` / — | `#FFF` / `#F59E0B` / — | `#FFF` / `#B45309` / — | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 反白 | `rgba(18,38,63,.68)` / `#FAFBFC` / `#E6ECF3` | `#0FA5A5` / `#FAFBFC` / `#0FA5A5` | `#0B8A8A` / `#FFF` / `#0B8A8A` | `#C6CBD4` / `#FAFBFC` / `#E6ECF3` |
| 文字链接(主色) | `#0FA5A5` | `#0B8A8A` + underline | `#0B8A8A` | `#C6CBD4` |
| 文字链接(深色) | `rgba(18,38,63,.68)` | `#0FA5A5` + underline | `#0B8A8A` | `#C6CBD4` |

规律：**主色系 hover 变浅为 `#23B7B4`、click 变深为 `#0B8A8A`；危险 hover `#B42318` / click `#B91C1C`（加深）；提示 hover `#F59E0B` / click `#B45309`；Disabled 统一 `#C6CBD4 / #FAFBFC / #E6ECF3`**。文字链接 hover `#0B8A8A` 带下划线。

---

## 5. 图标 Icons

### 5.1 分类（设计稿「图标」frame）

| 库 | 风格 | 用途 |
|---|---|---|
| **单色图标库** | 24×24 线性描边图标（1~1.5px stroke，`#333333`/currentColor），按语义分组：基础、安全&防护、办公&文档、编辑、系统… | 界面通用图标（导航、按钮、状态、操作） |
| **深浅渐变图标** | 彩色渐变填充，语义命名（零部件采购、报价方案、车辆返修、隐患排查、培训审批、自动化物流、整车制造、质量管控、售后查询、礼遇商城、设备领用、需求提报、数字化营销、网络权限、研发管控、智能驾驶、商标注册、法务合规、公司用印、案件诉讼、授权委托、一卡通、停车位申请、党群工作…） | 业务模块入口、工作台卡片 |
| **抽象性图标** | 几何抽象图形 | 装饰、loading、空状态插画元素 |
| **文件格式图标** | 彩色：pdf / csv / docx / png·jpg / md / ppt / pptx / zip / xlsx / txt / word / rar | 附件、文件列表 |

### 5.2 尺寸规则

- 图标基准尺寸 **24×24px**（单色库全部为 24 网格）
- 按钮内 icon 与字体同尺寸：Large 12px / Middle 8px / Small 8px（见 §4.3）
- 导航/菜单常用 16~20px，列表行内 16px，空状态插画 48~80px

### 5.3 获取方式

1. **设计稿直接导出**：打开 MasterGo 设计稿「全局UI样式标准 → 图标」frame，选中目标图标 → 右侧「导出」面板 → 选 SVG（优先）或 PNG，倍率 2x/4x → 导出图标。图标按中文语义命名（如「停车位申请」「党群工作」），图层树搜索中文名可直接定位。
2. **代码内联**：单色线性图标建议内联 SVG 并用 `currentColor` 继承文字色，便于 hover/禁用变色。
3. 备选开源库：Ant Design Icons（与组件库同源）风格接近，仅当设计稿缺图标时使用，需保持 24 网格、1.5px 线性风格。

---

## 6. 通用交互状态规律

所有可交互元素的态色遵循同一梯度（除语义色按钮外）：

| 态 | 规律 | 值 |
|---|---|---|
| Normal | 主色常规 | `#0FA5A5` |
| Hover | 主色变浅 | `#23B7B4`（链接 `#0B8A8A` + 下划线） |
| Active/Click | 主色变深 | `#0B8A8A` |
| Disabled | 置灰 | 文字 `#C6CBD4` / 底 `#FAFBFC` / 边 `#E6ECF3` |
| 选中底 | 主色浅底 | `#E8F7F6` |
| Focus | 主色描边 + 光环 | `border #0FA5A5` + `box-shadow 0 0 0 3px rgba(15,165,165,.10)` |

边框 hover 梯度：`#E6ECF3 → #BFE9E6 → #0FA5A5(focus)`。
语义色按钮例外：hover 加深（危险 `#B42318`、提示 `#B45309`）。

---

## 7. Token 对照速查（--vx-*）

| Token | 值 | 来源标注 |
|---|---|---|
| `--vx-primary` / `-hover` / `-active` / `-deep` | `#0FA5A5` / `#23B7B4` / `#0B8A8A` / `#0B7A7A` | 原型 `:root --primary` 系 |
| `--vx-primary-bg` / `-soft` | `#E8F7F6` / `#E6F7F6` | 原型选中底 / 提示底 |
| `--vx-primary-line` / `-line-hover` | `#BFE9E6` / `#66C6C6` | 原型 `--primary-line` / chip hover |
| `--vx-text-title/primary` | `#12263F` | 原型 `--ink` |
| `--vx-text-secondary/caption/faint` | `rgba(18,38,63,.68/.52/.28)` | 原型 `--ink-2/3/4` |
| `--vx-text-disabled` / `--vx-text-table-head` | `#C6CBD4` / `#4E5969` | 原型分页禁用 / 表头 |
| `--vx-line-1..5` | `#F2F5F9/#E9EDF4/#E6ECF3/#C6CBD4/#0FA5A5` | 原型行线/卡片/控件/禁用/主色 |
| `--vx-fill-1/2/3` | `#F7F9FC/#FAFBFC/#EEF1F5` | 原型表头底/分页底/轨道底 |
| `--vx-fill-hover` / `-row-hover` / `-selected` | `#F3F4F6` / `#F5F9FF` / `#E8F7F6` | 原型 hover 体系 |
| `--vx-bg-layout` / `--vx-bg-base` / `--vx-bg-card-alt` | `#F6F9FC` / `#FFF` / `#FCFDFF` | 原型 `--bg` / `--card` |
| `--vx-success(-dark/-bg/-border)` | `#16A34A/#0B7A48/#E7F7ED/#BFE6CE` | 原型 `--green` 系 |
| `--vx-warning(-dark/-light/-bg/-border)` | `#D97706/#B45309/#F59E0B/#FFF6E6/#F3DFB8` | 原型 `--amber` 系 |
| `--vx-error(-dark/-deeper/-bg/-border)` | `#DC2626/#B42318/#B91C1C/#FDECEC/#F6D9D9` | 原型 `--red` 系 |
| `--vx-info(-dark/-bg)` | `#0284C7/#185FA5/#E6F1FB` | 原型 `--info` / 版本标签 |
| `--vx-purple(-light/-bg)` | `#6D3FC0/#7C4FE0/#F0EAFB` | 原型唯一性维度 |
| `--vx-space-1..8` | 4/8/12/16/20/24/28/32px | Sn=4n |
| `--vx-btn-danger-hover` | `#B42318` | 危险按钮 Hover 填充 |
| `--vx-btn-warning` / `-active` | `#D97706` / `#B45309` | 提示按钮 |
| `--vx-outline-text` | `#0FA5A5` | 线框按钮文字色 |
| 控件高度 sm/md/lg | 24/32/40px | 按钮尺寸 |
| 圆角 sm/md/lg | 4/6/8px | 按钮小/大、卡片 |
