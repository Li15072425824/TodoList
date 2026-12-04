# Voyah Design 组件用法参考

> 本文档中的类名均来自 `assets/tokens.css`（`vx-` 前缀）。本 skill 为 **Guard 安全防护色系**（主色 #0FA5A5）。
> token 值来源：《DataGuard 质量档案原型 v3》实测（色彩）+ Voyah Design 组件库（组件结构）。
> 写 demo 时：**先复制 `assets/tokens.css` 到 demo 同目录**，`<link>` 引入，再按本文片段组装。

## 通用规则

- 颜色一律用 `var(--vx-*)`，禁止出现 token 之外的色值
- 正文 14px / 辅助 12px（无 13px 档）/ 卡片·弹窗·区块标题同为 14px 但字重 600 / 页面大标题与 KPI 数字 18-24px；文字色 `--vx-text-title > primary > secondary > caption > faint`（深蓝黑 #12263F + 三档透明度）
- 控件高度：默认 32px，大 40px，小 24px
- 页面底色 `--vx-bg-layout`(#F6F9FC)，内容卡片白底
- 主色 `#0FA5A5`：hover 变浅 `#23B7B4`，按下变深 `#0B8A8A`，选中浅底 `#E8F7F6`，提示浅底 `#E6F7F6`

## 组件 → token 速查

| Token 组 | 变量 |
|---|---|
| 主色 | `--vx-primary` `--vx-primary-hover` `--vx-primary-active` `--vx-primary-deep` `--vx-primary-bg` `--vx-primary-soft` `--vx-primary-line` |
| 文字 | `--vx-text-title`/`-primary`(#12263F) `--vx-text-secondary`(68%) `--vx-text-caption`(52%) `--vx-text-faint`(28%) `--vx-text-table-head`(#4E5969) |
| 线条 | `--vx-line-1`(#F2F5F9 行线) `--vx-line-2`(#E9EDF4 卡片/表头) `--vx-line-3`(#E6ECF3 控件) `--vx-line-4`(#C6CBD4 禁用) `--vx-line-5`(主色) `--vx-line-hover`(#BFE9E6) |
| 填充 | `--vx-fill-1`(#F7F9FC) `--vx-fill-2`(#FAFBFC) `--vx-fill-3`(#EEF1F5) `--vx-fill-hover`(#F3F4F6) `--vx-fill-row-hover`(#F5F9FF) |
| 成功/警告/错误/信息/紫色 | `--vx-success(-dark/-bg/-border)` / `--vx-warning(-dark/-light/-bg/-border)` / `--vx-error(-dark/-bg/-border)` / `--vx-info(-dark/-bg)` / `--vx-purple(-light/-bg)` |
| 业务语义 | `--vx-status-*-bg`（状态胶囊）`--vx-dim-*`（维度标签）`--vx-grade-a..e`（等级徽标） |
| 圆角 | xs2 / sm4(Tag,等级) / md6(Button,Input) / lg8(Card,会话项) / xl12(Bubble,Prompts) / pill100(Switch) / sender20 |
| 阴影 | `--vx-shadow-card`（卡片）`--vx-shadow-primary`（主按钮）`--vx-shadow-modal` / `-drawer` / `-2` / `-sender` / `-bubble` |

---

## Button 按钮

```html
<button class="vx-btn vx-btn-primary">主按钮</button>
<button class="vx-btn vx-btn-default">默认按钮</button>
<button class="vx-btn vx-btn-dashed">虚线按钮</button>
<button class="vx-btn vx-btn-text">文本按钮</button>
<button class="vx-btn vx-btn-link">链接按钮</button>
<button class="vx-btn vx-btn-primary vx-btn-lg">大按钮</button>
<button class="vx-btn vx-btn-primary vx-btn-sm">小按钮</button>
<button class="vx-btn vx-btn-primary" disabled>禁用</button>
```

要点：主按钮白字 500 字重；文本按钮是胶囊圆角(pill)；默认按钮 hover 变主色边框；浅主色按钮 `vx-btn-soft` 用于「配置」类次级主操作。
链接态色：链接 hover `--vx-btn-link-hover`(#0B8A8A)、点击 `--vx-primary-active`(#0B8A8A)、禁用 `#C6CBD4`。
补充类型：`vx-btn-danger`（危险，hover `#B42318` / click `#B91C1C`）、`vx-btn-prompt`（提示橙，hover `#F59E0B` / click `#B45309`）。主要+次要并排时主要在左。禁用态统一 `#C6CBD4/#FAFBFC/#E6ECF3`（tokens.css 已内置）。

## 图标

- 通用单色图标：24×24 线性 SVG，内联 + `currentColor`（随文字色 hover/禁用变色）
- 按钮内 icon 与字体同尺寸（Large 12 / Middle 8 / Small 8px），与文字间隔 4px
- 业务模块彩色图标（零部件采购、停车位申请、党群工作等）与文件格式图标：从 MasterGo「全局UI样式标准 → 图标」frame 按中文名搜索后导出 SVG/PNG @2x
- 详细规则见 `references/design.md` §5

## Input 输入框

```html
<input class="vx-input" placeholder="请输入" />
```

要点：边框 `--vx-line-3`，hover 转浅主色 `--vx-line-hover`(#BFE9E6)，focus 主色描边 + `--vx-primary-bg` 外圈。

## Card 卡片

```html
<div class="vx-card">
  <div class="vx-card-head">
    <span class="vx-card-title">卡片标题</span>
    <button class="vx-btn vx-btn-text vx-btn-sm">更多</button>
  </div>
  <div class="vx-card-body">卡片内容</div>
</div>
```

## Tag 标签

```html
<span class="vx-tag">默认</span>
<span class="vx-tag vx-tag-primary">主色</span>
<span class="vx-tag vx-tag-success">成功</span>
<span class="vx-tag vx-tag-warning">警告</span>
<span class="vx-tag vx-tag-error">错误</span>
```

> Tag 变体：`vx-tag-primary` `vx-tag-success` `vx-tag-warning` `vx-tag-error` `vx-tag-info` `vx-tag-purple`。

## 业务语义组件（质量档案类页面核心）

### 状态胶囊（细小状态，半透明底）

```html
<span class="vx-status vx-status-ok">通过</span>
<span class="vx-status vx-status-confirm">待确认</span>
<span class="vx-status vx-status-check">需复核</span>
<span class="vx-status vx-status-bad">不通过</span>
<span class="vx-status vx-status-gray">未开始</span>
<span class="vx-status vx-status-info">校准中</span>
```

变体：`ok`(绿) / `confirm`(主色) / `check`(琥珀) / `bad`(红) / `gray`(中性) / `info`(蓝)。左侧 5px 圆点由 `::before` 生成，颜色随 `currentColor`。

### 质量维度标签（实色底，表格内）

```html
<span class="vx-dim vx-dim-completeness">完整性</span>
<span class="vx-dim vx-dim-accuracy">准确性</span>
<span class="vx-dim vx-dim-validity">有效性</span>
<span class="vx-dim vx-dim-timeliness">及时性</span>
<span class="vx-dim vx-dim-uniqueness">唯一性</span>
<span class="vx-dim vx-dim-consistency">一致性</span>
```

### 质量等级徽标（A→E）

```html
<span class="vx-grade vx-grade-a">A</span>
<span class="vx-grade vx-grade-b">B</span>
<span class="vx-grade vx-grade-c">C</span>
<span class="vx-grade vx-grade-d">D</span>
<span class="vx-grade vx-grade-e">E</span>
```

### 表格数据卡（原型高频形态）

```html
<div class="vx-card">
  <div class="vx-card-head">
    <span class="vx-card-title">规则清单</span>
    <button class="vx-btn vx-btn-soft vx-btn-sm">配置</button>
  </div>
  <table class="vx-table">
    <thead><tr><th>规则</th><th>维度</th><th>强度</th><th>状态</th></tr></thead>
    <tbody>
      <tr><td>主键唯一</td><td><span class="vx-dim vx-dim-uniqueness">唯一性</span></td><td>强</td><td><span class="vx-status vx-status-ok">通过</span></td></tr>
    </tbody>
  </table>
</div>
```

表格样式约定（`.vx-table` 基类在 tokens.css）：`th` 背景 `--vx-fill-1`、文字 `--vx-text-table-head`、字重 600、底部 `--vx-line-2`；`td` 文字 `--vx-text-secondary`、行线 `--vx-line-1`；行 hover 底 `--vx-fill-row-hover`；选中行底 `--vx-fill-selected`。

**表格字号（强制）**：`th` 与 `td` **同为 14px**，表头仅靠**字重 600** 区分层级（不放大字号）；`td` 及单元格内文字（`.sub`/`.mono`/状态/等级/维度标签）保持 td 字号，不得更小。行高由上下 padding 决定，取 8px 或 12px；同一表格每行高度一致。

## Alert 提示

```html
<div class="vx-alert vx-alert-info"><span class="vx-alert-icon">ℹ</span><span>提示内容</span></div>
<div class="vx-alert vx-alert-success"><span class="vx-alert-icon">✓</span><span>成功内容</span></div>
<div class="vx-alert vx-alert-warning"><span class="vx-alert-icon">⚠</span><span>警告内容</span></div>
<div class="vx-alert vx-alert-error"><span class="vx-alert-icon">✕</span><span>错误内容</span></div>
```

## Switch / Checkbox / Radio

```html
<input type="checkbox" class="vx-switch" checked />
<label class="vx-checkbox"><input type="checkbox" checked /><span class="vx-checkbox-box">✓</span>选项</label>
<label class="vx-radio"><input type="radio" name="r" checked /><span class="vx-radio-box"></span>选项</label>
```

## Avatar / Badge / Tabs / Segmented

```html
<span class="vx-avatar vx-avatar-primary">岚</span>
<span class="vx-badge"><span class="vx-avatar">A</span><span class="vx-badge-count">5</span></span>
<div class="vx-tabs">
  <span class="vx-tab vx-tab-active">标签一</span>
  <span class="vx-tab">标签二</span>
</div>
<div class="vx-segmented">
  <span class="vx-segmented-item vx-segmented-item-selected">日</span>
  <span class="vx-segmented-item">周</span>
  <span class="vx-segmented-item">月</span>
</div>
```

---

# AI 对话组件（Ant Design X 风格）

## Bubble 对话气泡（对话页面核心）

```html
<!-- AI 消息：灰底 filled -->
<div class="vx-bubble">
  <span class="vx-avatar vx-avatar-primary vx-bubble-avatar">岚</span>
  <div class="vx-bubble-main">
    <div class="vx-bubble-header">Voyah 助手</div>
    <div class="vx-bubble-content vx-bubble-filled">你好，我是岚图助手。</div>
    <div class="vx-bubble-footer">复制 · 重新生成</div>
  </div>
</div>

<!-- 用户消息：主色填充，右对齐 -->
<div class="vx-bubble vx-bubble-user">
  <span class="vx-avatar">我</span>
  <div class="vx-bubble-main">
    <div class="vx-bubble-content">帮我查一下今天的日程</div>
  </div>
</div>
```

变体：`vx-bubble-filled`(灰底) / `vx-bubble-outlined`(描边) / `vx-bubble-shadow`(阴影)。
气泡圆角 12px，padding 12px 20px，min-height 46px，字重 500。

## Sender 输入框

```html
<div class="vx-sender">
  <button class="vx-btn vx-btn-text">📎</button>
  <textarea class="vx-sender-input" rows="1" placeholder="输入消息，Enter 发送"></textarea>
  <button class="vx-sender-send">发送</button>
</div>
```

要点：胶囊圆角 20px + 柔和阴影，focus-within 边框变主色；禁用态浅蓝底灰字。

## Conversations 会话列表（侧边栏）

```html
<div class="vx-conversations">
  <div class="vx-conversation-item vx-conversation-item-active">当前会话</div>
  <div class="vx-conversation-item">历史会话 A</div>
  <div class="vx-conversation-item">历史会话 B</div>
</div>
```

## Welcome 欢迎语

```html
<div class="vx-welcome">
  <span class="vx-welcome-icon">🚗</span>
  <div>
    <div class="vx-welcome-title">你好，我是岚图助手</div>
    <div class="vx-welcome-description">今天想聊点什么？</div>
  </div>
</div>
```

## Prompts 提示集（快捷指令）

```html
<div class="vx-prompts">
  <div class="vx-prompt-item"><span class="vx-prompt-icon">📊</span>分析本月销量数据</div>
  <div class="vx-prompt-item"><span class="vx-prompt-icon">📝</span>生成周报</div>
</div>
```

## ThoughtChain 思维链（执行过程）

```html
<div class="vx-thought-chain">
  <div class="vx-thought-item"><span class="vx-thought-status vx-thought-status-done"></span>解析用户意图</div>
  <div class="vx-thought-item"><span class="vx-thought-status vx-thought-status-running"></span>查询数据库</div>
  <div class="vx-thought-item"><span class="vx-thought-status vx-thought-status-error"></span>生成报告失败</div>
</div>
```

## Notification 通知卡片

```html
<div class="vx-notification">
  <span>🔔</span>
  <div>
    <div class="vx-notification-title">通知标题</div>
    <div class="vx-notification-description">通知描述内容</div>
  </div>
</div>
```

---

# 标准 AI 对话页面骨架

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>岚图助手</title>
<link rel="stylesheet" href="./tokens.css" />
<style>
  .app { display: flex; height: 100vh; background: var(--vx-bg-layout); }
  .sidebar { width: 260px; background: var(--vx-bg-base); border-right: 1px solid var(--vx-line-1); padding: var(--vx-space-md); display: flex; flex-direction: column; gap: var(--vx-space-md); }
  .main { flex: 1; display: flex; flex-direction: column; }
  .chat { flex: 1; overflow-y: auto; max-width: 800px; width: 100%; margin: 0 auto; padding: var(--vx-space-xl) var(--vx-space-md); }
  .footer { padding: var(--vx-space-md); }
  .footer .vx-sender { max-width: 800px; margin: 0 auto; }
</style>
</head>
<body>
<div class="app">
  <aside class="sidebar">
    <button class="vx-btn vx-btn-primary">新建会话</button>
    <div class="vx-conversations">
      <div class="vx-conversation-item vx-conversation-item-active">当前会话</div>
      <div class="vx-conversation-item">历史会话</div>
    </div>
  </aside>
  <main class="main">
    <div class="chat">
      <div class="vx-welcome">…</div>
      <div class="vx-prompts">…</div>
      <!-- 气泡列表 -->
    </div>
    <div class="footer">
      <div class="vx-sender">…</div>
    </div>
  </main>
</div>
</body>
</html>
```

# 设计稿原始 token（DataGuard 原型 v3 对照）

| 原型 token | 值 | 用途 |
|---|---|---|
| `--primary` / `--primary-hover` / `--primary-active` | #0FA5A5 / #23B7B4 / #0B8A8A | 主色三档 |
| `--primary-dark` / `--primary-deep` | #0B8A8A / #0B7A7A | 深档 |
| `--primary-soft` / 选中底 | #E6F7F6 / #E8F7F6 | 浅底 |
| `--primary-line` | #BFE9E6 | 主色描边 |
| `--ink` / `--ink-2` / `--ink-3` / `--ink-4` | #12263F / rgba(18,38,63,.68/.52/.28) | 文字四级 |
| `--line` / `--line-2` | #E6ECF3 / #F0F4F8 | 控件线 / 弱分割 |
| `--bg` / `--card` | #F6F9FC / #FFFFFF | 页面底 / 卡片 |
| `--green` / `--green-deep` | #16A34A / #0B7A48（原 #15803D 归一） | 成功 |
| `--amber` / `--amber-deep` | #D97706 / #B45309 | 警告 |
| `--red` / `--red-deep` | #DC2626 / #B91C1C（错误文字用 #B42318） | 错误 |
| `--info` | #0284C7（信息文字 #185FA5） | 信息 |
| 紫色 | #6D3FC0 / #7C4FE0 | 唯一性 / 强调 |
| 维度六色 | 见 design.md §1.6 | dimtag |
| 等级五档 | 见 design.md §1.7 | ql-g / grade |
| 禁用 | 文字 #C6CBD4 / 底 #FAFBFC / 边 #E6ECF3 | Disabled |
| 间距规则 | Sn = 4px × n；常用 S2/S3/S4/S6 = 8/12/16/24 | 间距 |
| 字体 | PingFang SC（系统栈回退） | 字体 |
