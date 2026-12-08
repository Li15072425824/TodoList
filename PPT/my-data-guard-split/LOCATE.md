# DataGuard 原型 · 改动定位速查

> `lookup.py` 自动生成。要改哪页就读下面那一行的文件，**不要通读 `src/index.html`**（它只有 152 行骨架+标记）。

## `alertcfg` · 告警配置
- 页面 HTML：`src/pages/page-alertcfg.html` — 33行/3257B
- 逻辑 JS：`src/js/inline-L19969.js` — 147行 · P2 · 告警/工单配置 + MCP服务 + 标准版本灰度
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/lantu.css` — 537行

## `alerts` · 告警列表
- 页面 HTML：`src/pages/page-alerts.html` — 123行/15007B
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dm_bindable_badge_style.css` — 248行

## `checkup` · 体检记录
- 页面 HTML：`src/pages/page-checkup.html` — 120行/25928B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/reqrec.js` — 416行 · v41 · 数据表中文名（与报告/档案口径一致，用于「数据表中文名」列）
- 逻辑 JS：`src/js/dg33.js` — 1159行 · 右栏标题对齐第30次定稿：「中文名 · 表/字段维度规则」
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/inline-L05117.css` — 346行

## `ckrpt` · 体检记录 / 表维度
- 页面 HTML：`src/pages/page-ckrpt.html` — 54行/6545B
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/dg33.js` — 1159行 · 右栏标题对齐第30次定稿：「中文名 · 表/字段维度规则」
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.css` — 813行

## `detail` · 表质量档案 / 车型主数据（dwd_plm_vehicle_model）
- 页面 HTML：`src/pages/page-detail.html` — 52行/21404B
- 逻辑 JS：`src/js/dg33.js` — 1159行 · 右栏标题对齐第30次定稿：「中文名 · 表/字段维度规则」
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.css` — 813行

## `home`
- 页面 HTML：`src/pages/page-home.html` — 79行/9316B
- 逻辑 JS：`src/js/inline-L19493.js` — 159行 · P0 · 工单处理闭环 + 治理成效回流
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/inline-L05117.css` — 346行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行

## `intake` · 接入治理
- 页面 HTML：`src/pages/page-intake.html` — 9行/1900B
- 逻辑 JS：`src/js/intake.js` — 290行 · 演示数据
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/lantu.css` — 537行

## `list` · 表质量档案 · 事实层优先
- 页面 HTML：`src/pages/page-list.html` — 183行/24209B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/dg33.js` — 1159行 · 右栏标题对齐第30次定稿：「中文名 · 表/字段维度规则」
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/dg33.css` — 813行

## `login` · 登录页
- 页面 HTML：`src/pages/page-login.html` — 30行/32170B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/inline-L19431.js` — 61行 · v82 飞书扫码登录 demo 交互
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.css` — 813行

## `monitor` · 监控任务管理
- 页面 HTML：`src/pages/page-monitor.html` — 48行/10426B
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 逻辑 JS：`src/js/intake.js` — 290行 · 演示数据
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/lantu.css` — 537行

## `newmon` · 新建质量监控
- 页面 HTML：`src/pages/page-newmon.html` — 9行/1524B
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/lantu.css` — 537行

## `onboard` · 一键体检
- 页面 HTML：`src/pages/page-onboard.html` — 592行/58044B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/onboard.js` — 579行 · 左侧目录树
- 逻辑 JS：`src/js/pertable.js` — 501行 · 表清单渲染
- 样式 CSS：`src/css/lantu.css` — 537行
- 样式 CSS：`src/css/v4.css` — 623行
- 样式 CSS：`src/css/dg33.theme.css` — 948行

## `rulelist` · 规则列表
- 页面 HTML：`src/pages/page-rulelist.html` — 46行/6648B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dgStdDialog.css` — 524行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行

## `standards` · 标准库 / — 标准定义
- 页面 HTML：`src/pages/page-standards.html` — 118行/37106B
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/inline-L19787.js` — 102行 · P1-2 · 标准→规则一键生成 + 变更影响分析
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/dgStdDialog.css` — 524行

## `stdsvc` · 标准服务
- 页面 HTML：`src/pages/page-stdsvc.html` — 79行/8905B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dgStdDialog.css` — 524行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行

## `stdsvc2` · 标准服务
- 页面 HTML：`src/pages/page-stdsvc2.html` — 167行/14949B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/inline-L19653.js` — 133行 · P1-1 · 标准校验服务 POST /validate + 符合度评分
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 样式 CSS：`src/css/dgStdDialog.css` — 524行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行

## `tablecfg` · 通用规则配置
- 页面 HTML：`src/pages/page-tablecfg.html` — 382行/58758B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dm_bindable_badge_style.css` — 248行

## `tableq` · 表质量详情
- 页面 HTML：`src/pages/page-tableq.html` — 9行/1521B
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/lantu.css` — 537行

## `templatecfg` · 业务规则配置
- 页面 HTML：`src/pages/page-templatecfg.html` — 254行/34760B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/lantu.css` — 537行

## `templates` · 规则模板与分组
- 页面 HTML：`src/pages/page-templates.html` — 219行/29373B
- 逻辑 JS：`src/js/inline-L08689.js` — 2594行 · 页面切换
- 逻辑 JS：`src/js/it2.js` — 1757行 · v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一）
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/lantu.css` — 537行

## `ticket` · 工单列表
- 页面 HTML：`src/pages/page-ticket.html` — 40行/4565B
- 逻辑 JS：`src/js/inline-L19493.js` — 159行 · P0 · 工单处理闭环 + 治理成效回流
- 逻辑 JS：`src/js/inline-L20117.js` — 326行 · 新手指引全套 L0~L4 · 自包含，不改现有页面结构
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/lantu.css` — 537行

## `ticketcfg` · 工单配置
- 页面 HTML：`src/pages/page-ticketcfg.html` — 33行/3329B
- 逻辑 JS：`src/js/inline-L19969.js` — 147行 · P2 · 告警/工单配置 + MCP服务 + 标准版本灰度
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/lantu.css` — 537行

## `verify` · 复验记录
- 页面 HTML：`src/pages/page-verify.html` — 24行/2166B
- 逻辑 JS：`src/js/inline-L19493.js` — 159行 · P0 · 工单处理闭环 + 治理成效回流
- 逻辑 JS：`src/js/ckrpt.js` — 487行 · v37q · 指标卡内等级胶囊（复用 rp-gd 色阶）
- 逻辑 JS：`src/js/home.js` — 109行 · 与接入流程对接
- 样式 CSS：`src/css/dg33.theme.css` — 948行
- 样式 CSS：`src/css/inline-L00009.css` — 1124行
- 样式 CSS：`src/css/lantu.css` — 537行

## 弹窗 / 抽屉 / 蒙层 / 全局块
- `src/blocks/01-qlMask.html` — 6行
- `src/blocks/02-obRuleMask.html` — 1行
- `src/blocks/03-obRulePop.html` — 19行
- `src/blocks/04-ckMask.html` — 1行
- `src/blocks/05-stMask.html` — 22行
- `src/blocks/06-stCronMask.html` — 41行
- `src/blocks/07-reqMask.html` — 69行
- `src/blocks/08-block.html` — 1行
- `src/blocks/09-tblRptModal.html` — 1行
- `src/blocks/10-obRptMask.html` — 14行
- `src/blocks/11-obNewMask.html` — 1行
- `src/blocks/12-obNewModal.html` — 60行
- `src/blocks/13-rlMask.html` — 1行
- `src/blocks/14-rlModal.html` — 79行
- `src/blocks/15-stCronAllMask.html` — 51行
- `src/blocks/16-rrMask.html` — 6行
- `src/blocks/17-dgBuildBadge.html` — 1行
- `src/blocks/18-fdMask.html` — 6行
- `src/blocks/19-tkMask.html` — 6行
- `src/blocks/20-rkMask.html` — 6行
- `src/blocks/21-fsMask.html` — 21行

## 全局
- 入口壳 `src/index.html` — 152行
- 全量清单 `manifest.json`（每片段的源行号/行数/字节数/标题）
