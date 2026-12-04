#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
基于 ui-guard 色板（重新蒸馏自 DataGuard v3）优化当前 demo：
1) CSS 块 / 内联 style / JS 模板串中的硬编码色 → var(--vx-*)
2) 注入标准 token 层（与 ui-guard/assets/tokens.css 同源）+ 原型变量别名层
   顺序：先替换，后注入 token（避免 token 自身被二次替换）
用法： python3 optimize_dataguard.py <源 html> <输出 html>
"""
import re
import sys
from pathlib import Path

SRC = Path(sys.argv[1])
DST = Path(sys.argv[2])
text = SRC.read_text(encoding="utf-8")

# ---------------------------------------------------------------------------
# A. 色值 → vx token 映射表（按原型实测上下文人工归并，334 个 hex → 语义 token）
# ---------------------------------------------------------------------------
C = {
    # 主色系
    "#0FA5A5": "--vx-primary", "#23B7B4": "--vx-primary-hover",
    "#0B8A8A": "--vx-primary-active", "#0B7A7A": "--vx-primary-deep",
    "#4DBCBC": "--vx-primary-light", "#0E8C8C": "--vx-primary-active",
    "#127F80": "--vx-primary-active", "#0F8383": "--vx-primary-active",
    "#0B7C5B": "--vx-success-dark",
    "#71CACA": "--vx-primary-line-hover", "#66C6C6": "--vx-primary-line-hover",
    "#A8DEDC": "--vx-primary-line", "#9FD8D1": "--vx-primary-line-hover",
    "#8FD9D4": "--vx-primary-line-hover", "#BDE0DC": "--vx-primary-line",
    "#B9E2DF": "--vx-primary-line", "#BFE9E6": "--vx-primary-line",
    "#C7E6E6": "--vx-primary-line", "#CFE8E4": "--vx-primary-line",
    "#CDE9E9": "--vx-primary-line", "#C9ECEB": "--vx-primary-bg-strong-active",
    "#D6F1F0": "--vx-primary-bg-strong", "#D6F0EE": "--vx-primary-bg-strong",
    "#D8F1F0": "--vx-primary-bg-strong",
    "#E8F7F6": "--vx-primary-bg", "#E6F7F6": "--vx-primary-soft",
    "#E5F5F4": "--vx-dim-completeness-bg", "#E9F5F4": "--vx-dim-completeness-bg",
    "#E9F5F3": "--vx-dim-completeness-bg", "#E4F5F4": "--vx-dim-accuracy-bg",
    "#E7F5F4": "--vx-dim-accuracy-bg", "#E9F6F5": "--vx-dim-completeness-bg",
    "#E2F3F1": "--vx-fill-teal-deep", "#EEF8F7": "--vx-primary-soft",
    "#EDF9F9": "--vx-primary-soft", "#F0FAF9": "--vx-primary-soft",
    "#F4FBFB": "--vx-primary-soft", "#F4FCFB": "--vx-primary-bg",
    "#F7FCFC": "--vx-primary-soft", "#EAF7F7": "--vx-primary-soft",
    "#F4FAFA": "--vx-primary-soft", "#F1FAF9": "--vx-primary-bg",
    "#F2FAFA": "--vx-primary-soft", "#F1F8F8": "--vx-fill-teal",
    "#F2FAF8": "--vx-primary-soft", "#EDF8F6": "--vx-primary-soft",
    "#F9FDFD": "--vx-primary-soft", "#E8F1EE": "--vx-primary-soft",
    "#F7F9F9": "--vx-primary-soft", "#F0F9F9": "--vx-primary-soft",
    "#F3F9F9": "--vx-primary-soft",

    # 文字 / 纯白 / 浮层
    "#12263F": "--vx-text-primary", "#1B1F23": "--vx-text-primary",
    "#0F172A": "--vx-text-primary", "#101828": "--vx-bg-tooltip",
    "#111827": "--vx-bg-tooltip", "#122A33": "--vx-bg-tooltip",
    "#4E5969": "--vx-text-table-head", "#5A6672": "--vx-text-table-head",
    "#9AA5AE": "--vx-text-table-head", "#4B5563": "--vx-neutral-text",
    "#8A9499": "--vx-text-table-head", "#B0B7C3": "--vx-text-disabled",
    "#C6CBD4": "--vx-text-disabled", "#D1D5DB": "--vx-text-disabled",

    # 线条 / 浅灰底
    "#E9EDF4": "--vx-line-2", "#F0F4F8": "--vx-line-2", "#F0F2F6": "--vx-line-2",
    "#E5EAF2": "--vx-line-2", "#E3EAF4": "--vx-line-2", "#E1E5EA": "--vx-line-2",
    "#E1E6EE": "--vx-line-2", "#E7EAEE": "--vx-line-2", "#E8EDF5": "--vx-line-2",
    "#EDF3F3": "--vx-line-2", "#E9EDED": "--vx-line-2", "#EEF0F4": "--vx-fill-3",
    "#E7EAEC": "--vx-line-3", "#E6ECF3": "--vx-line-3", "#E6EAEC": "--vx-line-3",
    "#C9D3E0": "--vx-line-4", "#C9D2E0": "--vx-line-4", "#D9E2EC": "--vx-line-4",
    "#CBD9D9": "--vx-line-4", "#CDD6D6": "--vx-line-4", "#DCE4E4": "--vx-line-4",
    "#DDEEEC": "--vx-line-4", "#CFD7D9": "--vx-line-4", "#CFD8D8": "--vx-line-4",
    "#C3CBCC": "--vx-line-4", "#C2CBC7": "--vx-line-4", "#C9D3D3": "--vx-line-4",
    "#C9D6D6": "--vx-line-4", "#D6DEE0": "--vx-line-4", "#DCE2E4": "--vx-line-4",
    "#DCE3E3": "--vx-line-4", "#DFE5E6": "--vx-line-4", "#DFE5E9": "--vx-line-4",
    "#DDE8E8": "--vx-line-4", "#CBD2DE": "--vx-line-4", "#CDD5DE": "--vx-line-4",
    "#D6DCDE": "--vx-line-4", "#BFC8CB": "--vx-line-4", "#F2F5F9": "--vx-line-1",
    "#F3F5F8": "--vx-line-1", "#F3F6F7": "--vx-line-1", "#F4F6F7": "--vx-line-1",
    "#F1F4F6": "--vx-line-1", "#F1F5F9": "--vx-line-1", "#F2F5F7": "--vx-line-1",
    "#F2F6F6": "--vx-line-1", "#F2F6F8": "--vx-line-1", "#F4F7F7": "--vx-line-1",
    "#F5F7F7": "--vx-line-1", "#F6F8F8": "--vx-line-1", "#F8FAFA": "--vx-line-1",
    "#EDF0F1": "--vx-line-1", "#F1F1F3": "--vx-line-1", "#F0F1F3": "--vx-line-1",

    # 填充 / 基底
    "#F7F9FC": "--vx-fill-1", "#F7F9FB": "--vx-fill-1", "#F7F8FA": "--vx-fill-1",
    "#F7F8F9": "--vx-fill-1", "#F6F9FC": "--vx-bg-layout", "#F5F6F7": "--vx-bg-layout",
    "#F8FAFC": "--vx-fill-1", "#F8FAFD": "--vx-fill-1", "#F8FBFB": "--vx-fill-1",
    "#F3F6FC": "--vx-fill-1", "#F3F6FA": "--vx-fill-1", "#F3F6F8": "--vx-fill-1",
    "#F2F7FC": "--vx-fill-1", "#F2F8FA": "--vx-fill-1", "#F1F4FA": "--vx-fill-3",
    "#F1F4F9": "--vx-fill-3", "#F2F4F8": "--vx-fill-3", "#EEF1F5": "--vx-fill-3",
    "#F2F4F4": "--vx-fill-3", "#F2F4F7": "--vx-fill-3", "#F2F5FA": "--vx-fill-3",
    "#F2F5F6": "--vx-fill-3", "#F1F4F8": "--vx-fill-3", "#EFF4F4": "--vx-neutral-bg",
    "#FAFBFC": "--vx-fill-2", "#F9FAFB": "--vx-fill-2", "#F5F7FA": "--vx-fill-2",
    "#F3F5F6": "--vx-fill-2", "#F4F6FA": "--vx-fill-1", "#F5F6FA": "--vx-fill-2",
    "#F4F7FA": "--vx-fill-2", "#F5FAFF": "--vx-fill-1", "#F8FCFF": "--vx-fill-1",
    "#F8FCFE": "--vx-fill-1", "#F8FDFE": "--vx-fill-1", "#F8FAFF": "--vx-fill-1",
    "#F8FBFE": "--vx-fill-1", "#FAFCFF": "--vx-fill-2", "#FAFBFE": "--vx-fill-2",
    "#FAFBFA": "--vx-fill-2", "#FAFBFD": "--vx-fill-2", "#FAFCFE": "--vx-fill-2",
    "#FBFDFF": "--vx-fill-2", "#FBFCFF": "--vx-bg-card-alt",
    "#FBFCFD": "--vx-fill-2", "#FBFCFE": "--vx-bg-card-alt",
    "#FCFDFF": "--vx-bg-card-alt", "#FCFDFD": "--vx-bg-card-alt",
    "#FCFDFE": "--vx-bg-base", "#FDFEFE": "--vx-bg-base", "#FEFEFE": "--vx-bg-base",
    "#FDFDFD": "--vx-bg-base", "#FCFCFD": "--vx-bg-base",
    "#F3F4F6": "--vx-fill-hover", "#F5F9FF": "--vx-fill-row-hover",
    "#F6F9FF": "--vx-fill-row-hover", "#F8FAFE": "--vx-fill-row-hover",
    "#F6FAFF": "--vx-fill-row-hover", "#F7FAFE": "--vx-fill-row-hover",
    "#F7FAFF": "--vx-primary-soft", "#F7FBFF": "--vx-primary-soft",
    "#F4F6F6": "--vx-fill-2", "#EFF8FF": "--vx-info-bg", "#EFF2F4": "--vx-fill-3",
    "#F0F3F4": "--vx-fill-3", "#F2F4F5": "--vx-fill-3", "#F3F4F4": "--vx-fill-3",

    # 成功
    "#16A34A": "--vx-success", "#15803D": "--vx-success-dark",
    "#2BA471": "--vx-success", "#1F8A5E": "--vx-success-dark",
    "#0B7A48": "--vx-success-dark", "#389E0D": "--vx-success-dark",
    "#0F6E56": "--vx-success-dark", "#1F8056": "--vx-success-dark",
    "#1F7A50": "--vx-success-dark", "#149E62": "--vx-success-dark",
    "#0E8A55": "--vx-success-dark", "#2E9E63": "--vx-success",
    "#34AE76": "--vx-success", "#2E9B8F": "--vx-dim-accuracy-text",
    "#E1F5EE": "--vx-success-bg", "#E8F5EA": "--vx-success-bg",
    "#E8F5EE": "--vx-success-bg", "#E5F5EC": "--vx-success-bg",
    "#E7F7ED": "--vx-success-bg", "#E8F6EE": "--vx-success-bg",
    "#E9F7F0": "--vx-success-bg", "#E9F7F1": "--vx-success-bg",
    "#EAF7EF": "--vx-success-bg", "#EAF7F0": "--vx-success-bg",
    "#F0F9EB": "--vx-success-bg", "#F3FAF6": "--vx-success-bg",
    "#F3FBF6": "--vx-success-bg", "#E7F7EE": "--vx-success-bg",
    "#EDF8F2": "--vx-success-bg", "#F2FBF5": "--vx-success-bg",
    "#C9E9DF": "--vx-success-border", "#BFE6CE": "--vx-success-border",
    "#CFECDF": "--vx-success-border", "#CDE9D8": "--vx-success-border",
    "#D6EADE": "--vx-success-border", "#C8E7B0": "--vx-success-border",
    "#BCE4CE": "--vx-success-border",

    # 警告 / 橙
    "#D97706": "--vx-warning", "#D9822B": "--vx-warning",
    "#C07B0A": "--vx-warning", "#E8912D": "--vx-warning",
    "#F59E0B": "--vx-warning-light", "#F0A44A": "--vx-warning-light",
    "#E8A33D": "--vx-warning-light", "#F0B26B": "--vx-warning-light",
    "#F6D69B": "--vx-warning-light", "#E2A445": "--vx-warning",
    "#B45309": "--vx-warning-dark", "#B4690E": "--vx-warning-dark",
    "#A66A00": "--vx-warning-dark", "#A16508": "--vx-warning-dark",
    "#9A6410": "--vx-warning-dark", "#946200": "--vx-warning-dark",
    "#B4740A": "--vx-warning-dark", "#B07A2A": "--vx-warning-dark",
    "#C2620E": "--vx-orange", "#EA580C": "--vx-orange", "#C2660F": "--vx-orange",
    "#FFF6E6": "--vx-warning-bg", "#FFF4E5": "--vx-warning-bg",
    "#FFF8E8": "--vx-warning-bg", "#FEF5E7": "--vx-warning-bg",
    "#FEF5E8": "--vx-warning-bg", "#FEF6E0": "--vx-warning-bg",
    "#FEF3C7": "--vx-warning-bg", "#FFF6DF": "--vx-warning-bg",
    "#FCF2E4": "--vx-warning-bg", "#FDF1E2": "--vx-warning-bg",
    "#FCF2E2": "--vx-warning-bg", "#FDF3E4": "--vx-warning-bg",
    "#FDF4E3": "--vx-warning-bg", "#FEF3E8": "--vx-warning-bg",
    "#FFF7EC": "--vx-warning-bg", "#FFF0E2": "--vx-orange-bg",
    "#FDF7F2": "--vx-orange-bg", "#FEF0E6": "--vx-orange-bg",
    "#FCF3E6": "--vx-warning-bg", "#FEF4E6": "--vx-warning-bg",
    "#FDF9F1": "--vx-warning-bg", "#FEF6E8": "--vx-warning-bg",
    "#FFFBF3": "--vx-warning-bg", "#FFFBF7": "--vx-orange-bg",
    "#FFF9F0": "--vx-warning-bg", "#FEFDF8": "--vx-warning-bg",
    "#FFF8EE": "--vx-warning-bg", "#FEF7EA": "--vx-warning-bg",
    "#F3DFB8": "--vx-warning-border", "#FCE4A6": "--vx-warning-border",
    "#F6DFA0": "--vx-warning-border", "#F0DDB4": "--vx-warning-border",
    "#F3E3D3": "--vx-warning-border", "#F6E3D2": "--vx-warning-border",
    "#F0DFC2": "--vx-warning-border", "#F7CBA4": "--vx-warning-border",
    "#FCD9B6": "--vx-warning-border", "#F5D2B8": "--vx-grade-d-border",

    # 错误 / 红
    "#DC2626": "--vx-error", "#D54941": "--vx-error", "#D93F3F": "--vx-error",
    "#E5493A": "--vx-error", "#D64550": "--vx-error", "#EA7B7B": "--vx-error",
    "#B5342D": "--vx-error-deeper", "#B42318": "--vx-error-dark",
    "#B91C1C": "--vx-error-deeper", "#C53030": "--vx-error-deeper",
    "#C0342F": "--vx-error-deeper",
    "#FDECEC": "--vx-error-bg", "#FDECEA": "--vx-error-bg",
    "#FDEDED": "--vx-error-bg", "#FCE8E6": "--vx-error-bg",
    "#FDE8E8": "--vx-error-bg", "#FFF1F0": "--vx-error-bg",
    "#FFF7F7": "--vx-error-bg", "#FFF9F9": "--vx-error-bg",
    "#FEF6F6": "--vx-error-bg", "#FFF5F5": "--vx-error-bg",
    "#FFFBFB": "--vx-error-bg", "#FFF4F4": "--vx-error-bg",
    "#FDF3F3": "--vx-error-bg", "#FCE9E9": "--vx-error-bg",
    "#F6D9D9": "--vx-error-border", "#F3C9C9": "--vx-error-border",
    "#F6C9C9": "--vx-error-border", "#F2C6C6": "--vx-error-border",
    "#F5C6C6": "--vx-error-border", "#F0D3D3": "--vx-error-border",
    "#F3D2D2": "--vx-error-border", "#FCA5A5": "--vx-error-border",
    "#FEE2E2": "--vx-error-border", "#FDE0DD": "--vx-error-border",

    # 信息 / 蓝
    "#0284C7": "--vx-info", "#185FA5": "--vx-info-dark", "#199E9E": "--vx-info",
    "#2563EB": "--vx-info", "#3B6ED0": "--vx-info", "#1D5C8A": "--vx-info-dark",
    "#4FA6E8": "--vx-info", "#2E7CF6": "--vx-info", "#1D77B8": "--vx-info",
    "#E6F1FB": "--vx-info-bg", "#EFF8FF": "--vx-info-bg", "#EEF3FD": "--vx-info-bg",
    "#EAF3FB": "--vx-info-bg", "#D6E2F8": "--vx-info-border",
    "#C9E5FF": "--vx-info-border", "#CDE1F4": "--vx-info-border",
    "#DEEBF8": "--vx-info-bg", "#EAF2F9": "--vx-info-bg",
    "#E8F4FD": "--vx-info-bg", "#EDF2FA": "--vx-info-bg",

    # 长尾补色（原型零散色，按用途就近归并）
    "#F8FBFF": "--vx-fill-teal", "#F4F7FC": "--vx-fill-1", "#CCEAE7": "--vx-primary-line",
    "#E9EDF3": "--vx-fill-hover", "#FEF0C7": "--vx-warning-bg", "#FAFAFA": "--vx-fill-2",
    "#FBFEFE": "--vx-primary-bg", "#FAFBFF": "--vx-fill-1", "#FDF1E4": "--vx-warning-bg",
    "#EEF2F2": "--vx-fill-3", "#C6CFCF": "--vx-text-disabled", "#E2EFEF": "--vx-fill-teal-deep",
    "#EEF7F6": "--vx-primary-soft", "#EAF2F2": "--vx-fill-teal-deep", "#F1F3F5": "--vx-fill-hover",
    "#A56A00": "--vx-warning-dark", "#F2F7FF": "--vx-info-bg", "#F5FCFC": "--vx-fill-teal",
    "#F4F8FF": "--vx-fill-1", "#CFEDEB": "--vx-primary-line", "#F1F6F6": "--vx-fill-teal",
    "#9BB6B6": "--vx-text-secondary", "#C2410C": "--vx-grade-d-text", "#047857": "--vx-success-dark",
    "#EEF1F4": "--vx-fill-3", "#FFFAFA": "--vx-error-bg", "#F4FCFC": "--vx-fill-teal",
    "#DCEEEC": "--vx-primary-line", "#F1FAFA": "--vx-primary-soft", "#FBFDFD": "--vx-bg-card-alt",
    "#EAF6F6": "--vx-primary-soft", "#FDEFE0": "--vx-orange-bg", "#F4FBFA": "--vx-fill-teal",
    "#8FD8D2": "--vx-primary-line-hover", "#41809F": "--vx-info-dark", "#419F93": "--vx-primary-deep",
    "#C8D2DE": "--vx-line-4", "#F4F8F8": "--vx-fill-teal", "#FDEEE2": "--vx-orange-bg",
    "#F5D3B8": "--vx-grade-d-border", "#F7F9FA": "--vx-fill-1", "#C9D2DC": "--vx-line-4",
    "#F3A33B": "--vx-warning-light", "#F2F8F8": "--vx-fill-teal", "#FAFDFC": "--vx-fill-teal",
    "#F3FBFB": "--vx-primary-soft", "#E0A94F": "--vx-warning-light", "#D97757": "--vx-orange",
    # 品牌 logo / SVG 造型色（统一到 Guard 青绿 + 语义绿）
    "#1E3A4A": "--vx-primary-deep", "#7AD0CD": "--vx-primary-line-hover",
    "#3E9A8C": "--vx-primary-active", "#7FB8AC": "--vx-primary-line-hover",
    "#52C41A": "--vx-success-dark", "#69BD7C": "--vx-success-dark",
    "#1F8056": "--vx-success-dark",
    "#D6E4F0": "--vx-code-text",
    "#19ADAA": "--vx-dim-uniqueness-text", "#7A6FF0": "--vx-dim-validity-text",
    "#2FA84F": "--vx-dim-consistency-text", "#F6D69B": "--vx-warning-light",

    # 紫
    "#6D3FC0": "--vx-purple", "#7C4FE0": "--vx-purple-light",
    "#6A4BB5": "--vx-purple", "#7B6BE8": "--vx-purple-light",
    "#4C51BF": "--vx-purple", "#5B5FC7": "--vx-purple-light",
    "#6C8AE4": "--vx-dim-consistency-text",
    "#F0EAFB": "--vx-purple-bg", "#F1ECFB": "--vx-purple-bg",
    "#EDF0FB": "--vx-purple-bg", "#F3F0FC": "--vx-purple-bg",
    "#EFEAF7": "--vx-purple-bg",
}

# rgba 三元组 → rgb token
RGB = {
    (15, 165, 165): "--vx-primary-rgb", (11, 122, 122): "--vx-primary-deep-rgb",
    (18, 38, 63): "--vx-text-rgb", (15, 23, 42): "--vx-text-rgb",
    (9, 18, 52): "--vx-text-rgb", (16, 185, 129): "--vx-success-rgb",
    (22, 163, 74): "--vx-success-rgb", (239, 68, 68): "--vx-error-rgb",
    (220, 38, 38): "--vx-error-rgb", (255, 77, 79): "--vx-error-rgb",
    (245, 158, 11): "--vx-warning-light-rgb", (250, 173, 20): "--vx-warning-light-rgb",
    (217, 119, 6): "--vx-warning-rgb", (180, 83, 9): "--vx-warning-dark-rgb",
    (2, 132, 199): "--vx-info-rgb", (109, 63, 192): "--vx-purple-rgb",
    (20, 28, 33): "--vx-shadow-rgb", (46, 124, 246): "--vx-info-rgb",
}

# ---------------------------------------------------------------------------
# B. 先做几处「按语义整体替换」的特殊映射
# ---------------------------------------------------------------------------
# ① 维度图例色 DC：统一按 ui-guard 六维度色
text = re.sub(
    r"var DC=\{'完整性':'#0FA5A5','唯一性':'#7A6BE8','准确性':'#2E9B8F','一致性':'#6C8AE4','有效性':'#E8912D','及时性':'#B07A2A'\};",
    "var DC={'完整性':'var(--vx-dim-completeness-text)','唯一性':'var(--vx-dim-uniqueness-text)',"
    "'准确性':'var(--vx-dim-accuracy-text)','一致性':'var(--vx-dim-consistency-text)',"
    "'有效性':'var(--vx-dim-validity-text)','及时性':'var(--vx-dim-timeliness-text)'};",
    text,
)
# ② 规则维度文字色 DIMC
text = re.sub(
    r"var DIMC=\{'完整性':'#0B7A7A','有效性':'#0B7A48','及时性':'#B45309','唯一性':'#6D3FC0','准确性':'#0B8A8A','一致性':'#4B5563'\};",
    "var DIMC={'完整性':'var(--vx-dim-completeness-text)','有效性':'var(--vx-dim-validity-text)',"
    "'及时性':'var(--vx-dim-timeliness-text)','唯一性':'var(--vx-dim-uniqueness-text)',"
    "'准确性':'var(--vx-dim-accuracy-text)','一致性':'var(--vx-dim-consistency-text)'};",
    text,
)
# ③ 第二处维度色表 DIM_COLOR（四维度原为另一套色，统一归并到 ui-guard 六维度色）
text = re.sub(
    r"var DIM_COLOR = \{\s*'完整性': '#0FA5A5', '唯一性': '#19ADAA', '有效性': '#7A6FF0',\s*"
    r"'准确性': '#E8912D', '一致性': '#2FA84F', '及时性': '#B45309'\s*\};",
    "var DIM_COLOR = {\n    '完整性': 'var(--vx-dim-completeness-text)', "
    "'唯一性': 'var(--vx-dim-uniqueness-text)', '有效性': 'var(--vx-dim-validity-text)',\n    "
    "'准确性': 'var(--vx-dim-accuracy-text)', '一致性': 'var(--vx-dim-consistency-text)', "
    "'及时性': 'var(--vx-dim-timeliness-text)'\n  };",
    text,
)
# ④ 等级徽章运行时色（A 绿 / C 黄 / D 橙 / E 红）
text = text.replace(
    "b.style.color = g === 'A' ? '#149E62' : (g === 'B' ? 'var(--primary)'\n"
    "      : (g === 'C' ? '#D97706' : (g === 'D' ? '#EA580C' : '#D93F3F')));",
    "b.style.color = g === 'A' ? 'var(--vx-grade-a-text)' : (g === 'B' ? 'var(--vx-grade-b-text)'\n"
    "      : (g === 'C' ? 'var(--vx-grade-c-text)' : (g === 'D' ? 'var(--vx-grade-d-text)' : 'var(--vx-grade-e-text')));",
)

TOKENS = """/* ============================================================
   ui-guard · Guard 安全防护色系（青绿色系，主色 #0FA5A5）
   本层为权威 token（与 .claude/skills/ui-guard/assets/tokens.css 同源），
   并把原型历史上的 --primary-* / --ink-* / --line* 等变量统一指回 vx token，
   使原 demo 里的全部 var() 引用解析到同一套色板。
   ============================================================ */
:root{
  /* —— 品牌主色（Guard 青绿） —— */
  --vx-primary:#0FA5A5; --vx-primary-hover:#23B7B4; --vx-primary-active:#0B8A8A;
  --vx-primary-deep:#0B7A7A; --vx-primary-light:#4DBCBC;
  --vx-primary-bg:#E8F7F6; --vx-primary-soft:#E6F7F6;
  --vx-primary-bg-strong:#D6F1F0; --vx-primary-bg-strong-active:#C9ECEB;
  --vx-primary-line:#BFE9E6; --vx-primary-line-hover:#66C6C6;
  --vx-primary-rgb:15,165,165; --vx-primary-deep-rgb:11,122,122;
  --vx-primary-halo:rgba(15,165,165,.10);
  --vx-primary-selection:rgba(15,165,165,.18);
  --vx-gradient-brand:linear-gradient(135deg,#23B7B4 0%,#0B8A8A 100%);
  --vx-gradient-hero:linear-gradient(96deg,#0FA5A5 0%,#23B7B4 58%,#4DBCBC 100%);

  /* —— 文字（深蓝黑 #12263F + 三档透明度） —— */
  --vx-text-title:#12263F; --vx-text-primary:#12263F; --vx-text-rgb:18,38,63; --vx-shadow-rgb:20,28,33;
  --vx-text-secondary:rgba(18,38,63,.68); --vx-text-caption:rgba(18,38,63,.52);
  --vx-text-soft:rgba(18,38,63,.45); --vx-text-faint:rgba(18,38,63,.28);
  --vx-text-ghost:rgba(18,38,63,.34);
  --vx-text-disabled:#C6CBD4; --vx-text-table-head:#4E5969; --vx-text-inverse:#FFFFFF;
  --vx-code-text:#D6E4F0;
  --vx-scroll-thumb:#D6DCDE; --vx-scroll-thumb-hover:#BFC8CB;

  /* —— 线条（由弱到强） —— */
  --vx-line-1:#F2F5F9; --vx-line-2:#E9EDF4; --vx-line-3:#E6ECF3;
  --vx-line-4:#C6CBD4; --vx-line-5:#0FA5A5; --vx-line-hover:#BFE9E6; --vx-line-primary:#0FA5A5;

  /* —— 填充与背景 —— */
  --vx-fill-1:#F7F9FC; --vx-fill-2:#FAFBFC; --vx-fill-3:#EEF1F5;
  --vx-fill-hover:#F3F4F6; --vx-fill-row-hover:#F5F9FF; --vx-fill-selected:#E8F7F6;
  --vx-fill-teal:#F2F8F8; --vx-fill-teal-deep:#E2F3F1;
  --vx-bg-base:#FFFFFF; --vx-bg-layout:#F6F9FC; --vx-bg-card-alt:#FCFDFF;
  --vx-bg-mask:rgba(0,0,0,.45); --vx-bg-tooltip:#122A33;

  /* —— 语义色（深档文字 + 浅底） —— */
  --vx-success:#16A34A; --vx-success-dark:#0B7A48; --vx-success-bg:#E7F7ED;
  --vx-success-border:#BFE6CE; --vx-success-rgb:22,163,74;
  --vx-success-badge-bg:#E8F5EA; --vx-success-badge-text:#0B7A48;
  --vx-warning:#D97706; --vx-warning-dark:#B45309; --vx-warning-light:#F59E0B;
  --vx-warning-bg:#FFF6E6; --vx-warning-border:#F3DFB8;
  --vx-warning-rgb:217,119,6; --vx-warning-light-rgb:245,158,11;
  --vx-warning-dark-rgb:180,83,9;
  --vx-error:#DC2626; --vx-error-dark:#B42318; --vx-error-deeper:#B91C1C;
  --vx-error-bg:#FDECEC; --vx-error-border:#F6D9D9; --vx-error-rgb:220,38,38;
  --vx-error-badge:#DC2626;
  --vx-info:#0284C7; --vx-info-dark:#185FA5; --vx-info-bg:#E6F1FB;
  --vx-info-border:#CDE1F4; --vx-info-rgb:2,132,199;
  --vx-purple:#6D3FC0; --vx-purple-light:#7C4FE0; --vx-purple-bg:#F0EAFB;
  --vx-purple-border:rgba(109,63,192,.25); --vx-purple-rgb:109,63,192;
  --vx-neutral-text:#4B5563; --vx-neutral-bg:#EEF1F5;
  --vx-help:#0FA5A5; --vx-help-dark:#0B8A8A; --vx-help-bg:#E6F7F6; --vx-help-border:#BFE9E6;
  --vx-orange:#EA580C; --vx-orange-bg:#FEF0E6;

  /* —— 质量维度（实色底标签 / 图例） —— */
  --vx-dim-completeness-text:#0B7A7A; --vx-dim-completeness-bg:#E8F7F6;
  --vx-dim-accuracy-text:#0B8A8A;     --vx-dim-accuracy-bg:#E4F5F4;
  --vx-dim-validity-text:#0B7A48;     --vx-dim-validity-bg:#E7F7ED;
  --vx-dim-timeliness-text:#B45309;   --vx-dim-timeliness-bg:#FFF6E6;
  --vx-dim-uniqueness-text:#6D3FC0;   --vx-dim-uniqueness-bg:#F0EAFB;
  --vx-dim-consistency-text:#4B5563;  --vx-dim-consistency-bg:#EEF1F5;

  /* —— 质量等级 A→E —— */
  --vx-grade-a-text:#0B7A48; --vx-grade-a-bg:#E7F7ED; --vx-grade-a-border:#BFE6CE;
  --vx-grade-b-text:#0B8A8A; --vx-grade-b-bg:#E6F7F6; --vx-grade-b-border:#BFE9E6;
  --vx-grade-c-text:#B45309; --vx-grade-c-bg:#FFF6E6; --vx-grade-c-border:#F3DFB8;
  --vx-grade-d-text:#C2410C; --vx-grade-d-bg:#FEF0E6; --vx-grade-d-border:#F5D2B8;
  --vx-grade-e-text:#DC2626; --vx-grade-e-bg:#FDECEC; --vx-grade-e-border:#F6D9D9;

  /* —— 状态胶囊（半透明底） —— */
  --vx-status-ok-bg:rgba(22,163,74,.12);      --vx-status-confirm-bg:rgba(15,165,165,.10);
  --vx-status-check-bg:rgba(217,119,6,.12);   --vx-status-bad-bg:rgba(220,38,38,.12);
  --vx-status-gray-bg:#F3F4F6;                --vx-status-info-bg:rgba(2,132,199,.12);

  /* —— 按钮状态 —— */
  --vx-btn-secondary-hover:#23B7B4; --vx-btn-secondary-active:#0B8A8A;
  --vx-btn-outline-text:#0FA5A5; --vx-btn-link-hover:#0B8A8A;
  --vx-btn-danger-hover:#B42318; --vx-btn-danger-active:#B91C1C;
  --vx-btn-prompt:#D97706; --vx-btn-prompt-active:#B45309;
  --vx-btn-disabled-text:#C6CBD4; --vx-btn-disabled-bg:#FAFBFC; --vx-btn-disabled-border:#E6ECF3;

  /* —— 阴影与焦点 —— */
  --vx-focus-ring:0 0 0 2px var(--vx-primary-halo);
  --vx-shadow-card:0 1px 2px rgba(16,24,40,.03),0 3px 10px rgba(16,24,40,.03);
  --vx-shadow-primary:0 2px 8px rgba(15,165,165,.22);
  --vx-shadow-modal:0 12px 32px -8px rgba(16,24,40,.14),0 24px 64px -12px rgba(16,24,40,.24);
  --vx-shadow-drawer:-24px 0 56px rgba(16,24,40,.16);
  --vx-shadow-1:0 1px 3px rgba(0,0,0,.10);
  --vx-shadow-2:0 4px 8px -2px rgba(0,0,0,.12);
  --vx-shadow-tertiary:0 1px 2px rgba(0,0,0,.05);
  --vx-shadow-sender:0 2px 20px rgba(39,76,102,.05);
  --vx-shadow-bubble:0 1px 2px rgba(0,0,0,.03),0 1px 6px -1px rgba(0,0,0,.02),0 2px 4px rgba(0,0,0,.02);
  --vx-shadow-float:0 8px 24px rgba(18,38,63,.12);

  /* —— 字体 / 尺寸 / 间距 —— */
  --vx-font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif,"Apple Color Emoji","Segoe UI Emoji";
  --vx-font-family-number:"D-DIN","HarmonyOS Sans",Inter,"Helvetica Neue",Arial,sans-serif;
  --vx-font-size-xs:12px; --vx-font-size-sm:12px; --vx-font-size-md:14px;
  --vx-font-size-lg:16px; --vx-font-size-xl:20px; --vx-font-size-h1:24px;
  --vx-line-height:1.57; --vx-line-height-caption:20px;
  --vx-font-weight-regular:400; --vx-font-weight-medium:500; --vx-font-weight-bold:600;
  --vx-control-height-sm:24px; --vx-control-height:32px; --vx-control-height-lg:40px;
  --vx-radius-xs:2px; --vx-radius-sm:4px; --vx-radius-md:6px; --vx-radius-lg:8px;
  --vx-radius-xl:12px; --vx-radius-pill:100px; --vx-radius-sender:20px;
  --vx-space-1:4px; --vx-space-2:8px; --vx-space-3:12px; --vx-space-4:16px;
  --vx-space-5:20px; --vx-space-6:24px; --vx-space-7:28px; --vx-space-8:32px;
  --vx-space-xxs:4px; --vx-space-xs:8px; --vx-space-sm:12px;
  --vx-space-md:16px; --vx-space-lg:20px; --vx-space-xl:24px; --vx-space-xxl:32px;

  /* ============================================================
     原型变量别名（原 demo 里所有 var(--xxx) 统一指向 vx token）
     ============================================================ */
  --primary:var(--vx-primary); --primary-hover:var(--vx-primary-hover);
  --primary-active:var(--vx-primary-active); --primary-dark:var(--vx-primary-active);
  --primary-soft:var(--vx-primary-soft); --primary-line:var(--vx-primary-line);
  --green:var(--vx-success); --green-deep:var(--vx-success-dark);
  --amber:var(--vx-warning); --amber-deep:var(--vx-warning-dark);
  --red:var(--vx-error); --red-deep:var(--vx-error-deeper);
  --info:var(--vx-info);
  --ink:var(--vx-text-primary); --ink-1:var(--vx-text-primary);
  --ink-2:var(--vx-text-secondary); --ink-3:var(--vx-text-caption); --ink-4:var(--vx-text-faint);
  --line:var(--vx-line-3); --line-2:var(--vx-line-1);
  --bg:var(--vx-bg-layout); --bg-2:var(--vx-fill-1); --card:var(--vx-bg-base);
  --radius:var(--vx-radius-xl); --radius-ctl:var(--vx-radius-lg); --radius-sm:var(--vx-radius-md);
  --shadow-modal:var(--vx-shadow-modal);
  --mono:var(--vx-font-family-number); --font-sans:var(--vx-font-family);
  --fs-h1:20px; --fs-card:14px; --fs-body:14px; --fs-th:14px; --fs-td:14px;
  --fs-sub:12px; --fs-min:12px;
}
"""

TOKEN_HEX = {}
for _m in re.finditer(r'--(vx-[A-Za-z0-9_-]+)\s*:\s*#([0-9A-Fa-f]{3,8})', TOKENS):
    TOKEN_HEX['--'+_m.group(1)] = '#'+_m.group(2).upper()

# ---------------------------------------------------------------------------
# C. 通用替换（跳 SVG 表现属性 / url(data 段 / 工单编号）
# ---------------------------------------------------------------------------
HEX_RE = re.compile(r"(?<!&)#((?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3}))(?![0-9A-Za-z_-]|,[0-9])")
PROP_RE = re.compile(r"([a-zA-Z-]+)\s*:\s*$")
SVG_ATTR_RE = re.compile(r"(?:fill|stroke|stop-color|flood-color|lighting-color)\s*=\s*[\"']$")
URL_OPEN_RE = re.compile(r"url\s*\([^)]*$")


def norm(hx: str) -> str:
    hx = hx.lstrip("#").upper()
    if len(hx) == 8:
        hx = hx[:6]
    if len(hx) == 3:
        hx = "".join(c * 2 for c in hx)
    return "#" + hx


def choose(hx: str, before: str) -> str:
    key = norm(hx)
    # 白色：按属性语境区分
    if key == "#FFFFFF":
        prop = PROP_RE.search(before[-40:])
        name = prop.group(1).lower() if prop else ""
        if "background" in name:
            return "var(--vx-bg-base)"
        return "var(--vx-text-inverse)"
    return "var(%s)" % C[key] if key in C else None


def repl_hex(m: re.Match, seg: str) -> str:
    start = m.start()
    before = seg[max(0, start - 40):start]
    if URL_OPEN_RE.search(seg[max(0, start - 120):start]):
        return m.group(0)
    key = norm("#" + m.group(1))
    if SVG_ATTR_RE.search(before):
        # SVG 表现属性（fill=/stroke=…）不认 var()，改用解析后的实际色值
        if key == "#FFFFFF":
            return "#FFFFFF"
        token = C.get(key)
        literal = TOKEN_HEX.get(token) if token else None
        return literal or m.group(0)
    token = choose("#" + m.group(1), before)
    return token if token else m.group(0)


def replace_hex(seg: str) -> str:
    return HEX_RE.sub(lambda m: repl_hex(m, seg), seg)


RGBA_RE = re.compile(
    r"rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([0-9.]+)\s*)?\)"
)


def replace_rgba(seg: str) -> str:
    def repl(m):
        r, g, b = int(m.group(1)), int(m.group(2)), int(m.group(3))
        a = m.group(4)
        tok = RGB.get((r, g, b))
        if not tok:
            return m.group(0)
        if a is None:
            return "rgb(var(%s))" % tok
        return "rgba(var(%s),%s)" % (tok, a)
    return RGBA_RE.sub(repl, seg)


def process(seg: str) -> str:
    return replace_rgba(replace_hex(seg))


# ---- C1: <style> 块 ----
style_blocks = []
for sm in re.finditer(r"<style\b", text):
    body_start = text.find(">", sm.end()) + 1
    end = text.find("</style>", body_start)
    if end < 0:
        continue
    style_blocks.append((body_start, end))

out, cursor = [], 0
for a, b in style_blocks:
    out.append(text[cursor:a])
    out.append(process(text[a:b]))
    cursor = b
out.append(text[cursor:])
text = "".join(out)

# ---- C2: <script> 块（JS 模板串 / 内联样式字符串） ----
script_blocks = []
for sm in re.finditer(r"<script\b", text):
    body_start = text.find(">", sm.end()) + 1
    end = text.find("</script>", body_start)
    if end < 0:
        continue
    if "src=" in text[sm.start():sm.end()]:
        continue
    script_blocks.append((body_start, end))

out, cursor = [], 0
for a, b in script_blocks:
    out.append(text[cursor:a])
    out.append(process(text[a:b]))
    cursor = b
out.append(text[cursor:])
text = "".join(out)

# ---- C3: 静态 HTML 里的 style="..." 内联样式 ----
INLINE_STYLE_RE = re.compile(r'(style\s*=\s*")([^"]*)(")')


def fix_inline(m):
    return m.group(1) + process(m.group(2)) + m.group(3)


text = INLINE_STYLE_RE.sub(fix_inline, text)
# 单引号形式
INLINE_STYLE_SQ = re.compile(r"(style\s*=\s*')([^']*)(')")


def fix_inline_sq(m):
    return m.group(1) + process(m.group(2)) + m.group(3)


text = INLINE_STYLE_SQ.sub(fix_inline_sq, text)

# ---- C4: 静态标记里的 SVG 表现属性（fill= / stroke= …，只能写实际色值） ----
SVG_VAL_RE = re.compile(
    r'(fill|stroke|stop-color|flood-color|lighting-color)\s*=\s*["\']#([0-9a-fA-F]{3,8})["\']'
)


def fix_svg_attr(m):
    key = norm("#" + m.group(2))
    if key == "#FFFFFF":
        return m.group(0)
    token = C.get(key)
    literal = TOKEN_HEX.get(token) if token else None
    if not literal:
        return m.group(0)
    return '%s="%s"' % (m.group(1), literal)


text = SVG_VAL_RE.sub(fix_svg_attr, text)

# ---------------------------------------------------------------------------
# E. 字号 / 字重规范化（对齐 design.md §2.2 / §2.3）
#    · 字号档位只有 12 / 14 / 16 / 18 / 20 / 24 —— 正文与标题同为 14px（标题靠 600 字重分层），
#      辅助恒 12px，**不保留 13px 档**；10px 及以下只留给「固定小方框内的单字形」
#      （箭头/勾/×/ℹ 等图标，放大即溢出，白名单见 GLYPH_SEL）
#    · 字重仅 400/500/600；700/800/bold → 600
#    · var(--fs-*) 全部展开为字面值（原型后置 :root 会把 --fs-td 覆盖成 10.5px）
#    · 规则内 px 行高 < 1.3×字号 时上抬，避免字号变大后被裁切
# ---------------------------------------------------------------------------
SIZE_MAP = {
    "8": "12", "9": "12", "9.5": "12", "10": "12", "10.5": "12", "10.6": "12",
    "10.8": "12", "11": "12", "11.5": "12", "12.5": "14", "13": "14", "13.5": "14",
    "14.5": "16", "15": "16", "15.5": "16", "17": "16",
    "19": "20", "21": "20", "22": "24", "23": "24",
    "26": "24", "27": "24", "30": "24", "32": "24", "34": "24",
}
# 固定小方框内的单字形（箭头/勾/叉/ⓘ 等）：保持 ≤10px，放大必溢出
GLYPH_SEL = re.compile(
    r"info-ic|ob-tbox|ob-tp-clear|ob-ptab \.x|st-mh-i"
    r"|rr-ov \.rq-info|rl-tip|rl-finfo|rl-ok|ck-ic|gg-task-i \.ck"
    r"|dg2-rng|dg2-icon|dg2-info \.ic|dg2-warn \.ic|s109-i|s104-g \.arw"
)
FS_VAR = {
    "--fs-h1": "20", "--fs-card": "14", "--fs-body": "14", "--fs-th": "12",
    "--fs-td": "14", "--fs-sub": "12", "--fs-min": "12",
    "--vx-font-size-xs": "12", "--vx-font-size-sm": "12", "--vx-font-size-md": "14",
    "--vx-font-size-lg": "16", "--vx-font-size-xl": "20", "--vx-font-size-h1": "24",
}
NUM = r"([0-9]+(?:\.[0-9]+)?)"
FS_RE = re.compile(r"(font-size\s*:\s*)" + NUM + r"px(\s*!important)?")
FS_VAR_RE = re.compile(r"(font-size\s*:\s*)var\((\s*--[A-Za-z0-9_-]+\s*)\)(\s*!important)?")
FW_RE = re.compile(r"(font-weight\s*:\s*)(bold|700|800)(\s*!important)?")
RULE_PX_LH_RE = re.compile(r"(line-height\s*:\s*)([0-9]+)px")


def calc_in_size(m: re.Match) -> str:
    if "calc(" in m.string[max(0, m.start() - 12): m.start()]:
        return m.group(0)  # 不碰 calc(…px ± Npx) 里的 px
    raw = m.group(2)
    sel = m.string[max(0, m.string.rfind("}", 0, m.start()) + 1): m.string.rfind("{", 0, m.start())]
    if raw in ("8", "9", "9.5", "10", "10.5") and GLYPH_SEL.search(sel):
        return m.group(0)
    return m.group(1) + SIZE_MAP.get(raw, raw) + "px" + (m.group(3) or "")


def calc_in_var(m: re.Match) -> str:
    name = m.group(2).strip()
    val = FS_VAR.get(name)
    if not val:
        return m.group(0)
    return m.group(1) + val + "px" + (m.group(3) or "")


def remap_weight(m: re.Match) -> str:
    return m.group(1) + "600" + (m.group(3) or "")


# 浏览器默认 <b>/<strong> = 700，补一条 600 兜底（原型大量 <b> 无显式字重）
BS_RULE = "b,strong{font-weight:600;}\n"


def font_pass(seg: str) -> str:
    return FW_RE.sub(remap_weight, FS_VAR_RE.sub(calc_in_var, FS_RE.sub(calc_in_size, seg)))


def fix_px_lh(seg: str) -> str:
    """单条规则内：px 行高若 < 1.3×字号，上抬到 1.4×字号（向下取整到 2px）。"""
    size_m = re.search(r"font-size\s*:\s*([0-9]+)(?:\.[0-9]+)?px", seg)
    if not size_m:
        return seg
    fs = int(size_m.group(1))

    def repl(m):
        lh = int(m.group(2))
        if lh < fs * 1.3:
            return m.group(1) + "%dpx" % ((int(fs * 1.4) // 2) * 2)
        return m.group(0)

    out, last = [], 0
    size_span = None
    for sm in re.finditer(r"\{([^{}]*)\}", seg):
        body = sm.group(1)
        ms = re.search(r"font-size\s*:\s*([0-9]+)(?:\.[0-9]+)?px", body)
        if not ms:
            continue
        fsv = int(ms.group(1))
        new_body = RULE_PX_LH_RE.sub(
            lambda m: (m.group(1) + "%dpx" % ((int(fsv * 1.4) // 2) * 2))
            if int(m.group(2)) < fsv * 1.3 else m.group(0),
            body,
        )
        out.append(seg[last:sm.start(1)])
        out.append(new_body)
        last = sm.end(1)
    out.append(seg[last:])
    return "".join(out)


# ---- E1: <style> 块：字号/字重重映射 + 行高补偿 ----
style_blocks = []
for sm in re.finditer(r"<style\b", text):
    body_start = text.find(">", sm.end()) + 1
    end = text.find("</style>", body_start)
    if end < 0:
        continue
    style_blocks.append((body_start, end))

out, cursor = [], 0
for a, b in style_blocks:
    out.append(text[cursor:a])
    out.append(fix_px_lh(font_pass(text[a:b])))
    cursor = b
out.append(text[cursor:])
text = "".join(out)

# ---- E0: <b>/<strong> 默认 700 → 600（追加到首个样式块末尾） ----
if BS_RULE not in text:
    first_end = text.find("</style>")
    if first_end >= 0:
        text = text[:first_end] + BS_RULE + text[first_end:]

# ---- E2: <script> 块里的模板串内联 font-size / font-weight ----
script_blocks = []
for sm in re.finditer(r"<script\b", text):
    body_start = text.find(">", sm.end()) + 1
    end = text.find("</script>", body_start)
    if end < 0:
        continue
    if "src=" in text[sm.start():sm.end()]:
        continue
    script_blocks.append((body_start, end))

out, cursor = [], 0
for a, b in script_blocks:
    out.append(text[cursor:a])
    out.append(font_pass(text[a:b]))
    cursor = b
out.append(text[cursor:])
text = "".join(out)

# ---- E3: 静态 HTML 的 style="..." 内联样式（不含花括号，直接按声明重映射） ----
INLINE_STYLE_RE = re.compile(r'(style\s*=\s*")([^"]*)(")')
text = INLINE_STYLE_RE.sub(lambda m: m.group(1) + font_pass(m.group(2)) + m.group(3), text)
INLINE_STYLE_SQ = re.compile(r"(style\s*=\s*')([^']*)(')")
text = INLINE_STYLE_SQ.sub(lambda m: m.group(1) + font_pass(m.group(2)) + m.group(3), text)

# ---- E4: 原型后置 :root 的 --fs-* 定义同步为新档位（兜底，避免残留 10.5px 生效） ----
text = re.sub(
    r"--fs-(h1|card|body|th|td|sub|min)\s*:\s*[0-9.]+px",
    lambda m: "--fs-%s:%spx" % (m.group(1), FS_VAR["--fs-" + m.group(1)]),
    text,
)

# ---------------------------------------------------------------------------
# F. 表格字号 + 列表/卡片间距（对齐 design.md §2.2 / §3.4 / §3.5）
# ---------------------------------------------------------------------------

# F1. 表格内文字统一 14px：th / td 同为 14px，表头靠 600 字重区分；定宽小方框内的图标字形除外
TABLE_FS_CSS = """
/* ===== F · 表格字号（design.md §2.2：th 与 td 同为 14px，表头 600） ===== */
.page table td,.page table td *{font-size:14px!important;}
.page table th,.page table th *{font-size:14px!important;font-weight:600!important;}
.page table .info-ic,.page table .ob-tbox,.page table .ob-tp-clear,
.page table .rl-tip,.page table .rl-finfo,.page table .rl-ok,
.page table .ck-ic,.page table .dg2-rng,.page table .dg2-icon,
.page table .s109-i,.page table .s104-g .arw,
.page table th .st-mh-i{font-size:9px!important;}
.page table .s104-g .arw,.page table.dg2-tbl .dg2-icon,.page table .dg2-rng{font-size:10px!important;}
.page table .stt,.page table .tag-s,.page table .dimtag,.page table .lv-mini{line-height:18px!important;}
"""

# F0. 全量 13px → 14px 托底：任何「正文/标题/列表主行」的 13px 一律升到 14px；
#     辅助语义（副行 .sub/.t2/时间戳/胶囊/小标签/图标字形）的 12px 保持不动。
AUX_KEEP_CSS = """
/* ===== F0 · 辅助档保底 12px（正文已全量 14px，这里只钉住辅助语义不被误升） ===== */
.sub,.t2,.wb-urg-s,.wb-work-s,.wb-kpi-l,.wb-kpi-s,.wb-time,.wb-sub,.card-h .sub,
.card h3 .h3-sub,.tag-s,.dimtag,.lv-mini,.pchip,.option,.caret,.pg,.sarrow,.fd-sort,
.sortable,.stt,.alert-val,.dt-en,.path,.meta,.hint,.label,.faint,.kv,.s104-sec,.s104-g span,
.tb-ic,.tb-user,.badge-n,.crumb .faint,.f-lab,.lb,.fg,.fl,.desc,.tcd,.small{font-size:12px;}
#page-home .wb-urg-t,#page-home .wb-work-t,.topbar .crumb,.f-lab{font-size:14px;}
"""

# F0b. 标题档：卡片/区块/弹窗标题统一 14px + 600（与正文同字号，靠字重分层）
TITLE_FS_CSS = """
/* ===== F0b · 标题档（design.md §2.2：标题与正文同为 14px，字重 600） ===== */
.card h3,.card-h .ttl,.wb-sec-hd b,.svc-sec-h,.dg2-sec-t,.ob-hero h3,.tpl-head h3,
.mcp-hd h3,.modal-h,.dgd-hd .t,.ci-hd .t,.cfg-hd .t,.rl-topbar .rt-l b,
#page-templates .s109-h h3,.gg-card h3,.i2-empty h4,.ob-guide h4{font-size:14px!important;font-weight:600!important;}
"""

# F2. 我执行的工作 · 工单列表：卡片内区块不再抹掉卡片上内边距
text = text.replace(
    ".wb-work,.wb-focs{padding:0 16px 12px;}",
    ".wb-work,.wb-focs{padding:16px 0 12px;}",
)
text = text.replace(
    ".wb-work-tabs{display:flex;gap:6px;margin:10px 0 2px;}",
    ".wb-work-tabs{display:flex;gap:8px;margin:8px 0 0;}",
)
text = text.replace(
    ".wb-work-i{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line-2);}",
    ".wb-work-i{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--line-2);}",
)
text = text.replace(
    ".wb-work-s{font-size:12px;color:var(--ink-4);margin-top:3px;}",
    ".wb-work-s{font-size:12px;color:var(--ink-4);margin-top:4px;}",
)

# F3. 告警列表：行高均匀、行内 padding 8px、主辅文字间距 4px；取消纵向拉伸填充
text = text.replace(
    ".alert-row{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line-2);font-size:12px;}",
    ".alert-row{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid var(--line-2);font-size:14px;}",
)
text = text.replace(
    "#page-alerts .content > div:nth-child(2) > div:first-child .alert-row{flex:1;align-items:center;min-height:0;}",
    "#page-alerts .content > div:nth-child(2) > div:first-child .alert-row{flex:0 0 auto;align-items:center;min-height:0;}",
)
text = text.replace(
    ".alert-main .t2{font-size:12px;color:var(--ink-4);margin-top:2px;",
    ".alert-main .t2{font-size:12px;color:var(--ink-4);margin-top:4px;",
)

# 告警页右栏卡片：取消纵向均分（子项间距统一 8px，不随卡片高度被拉开）
text = text.replace(
    "#page-alerts .content > div:nth-child(2) > div:last-child{justify-content:space-between;}",
    "#page-alerts .content > div:nth-child(2) > div:last-child{justify-content:flex-start;}",
)

# 其余带行线的列表行：上下 padding 统一 12px（禁 9/10/11px）
text = text.replace(
    ".gap-item{display:flex;align-items:flex-start;gap:10px;padding:11px 0;border-bottom:1px solid var(--line-2);}",
    ".gap-item{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--line-2);}",
)
text = text.replace(
    ".cfg-row{display:flex;align-items:flex-start;gap:14px;padding:10px 0;border-bottom:1px solid var(--line-2);}",
    ".cfg-row{display:flex;align-items:flex-start;gap:12px;padding:12px 0;border-bottom:1px solid var(--line-2);}",
)
text = text.replace(".st-modal .st-rrow{padding:11px 0;}", ".st-modal .st-rrow{padding:12px 0;}")
text = text.replace(".wb-urg-i{display:flex;align-items:center;gap:12px;padding:11px 0;",
                    ".wb-urg-i{display:flex;align-items:center;gap:12px;padding:12px 0;")

# F4. 卡片标题 ↔ 内容体 12px；我的待办子项间距统一 8px、内边距 12px
text = text.replace(
    ".card h3{font-size:14px;font-weight:600;color:var(--ink);margin-bottom:10px;",
    ".card h3{font-size:14px;font-weight:600;color:var(--ink);margin-bottom:12px;",
)
text = text.replace(
    "padding-bottom:11px;border-bottom:1px solid var(--line-2);margin-bottom:4px;",
    "padding-bottom:12px;border-bottom:1px solid var(--line-2);margin-bottom:12px;",
)
text = text.replace("padding:10px 12px;margin-bottom:9px;", "padding:12px;margin-bottom:8px;")
text = text.replace("padding:10px 12px;margin-bottom:12px;", "padding:12px;margin-bottom:8px;")

# 表格字号覆盖块追加到最后一个样式块末尾（JS 渲染的表格同样生效）
if TABLE_FS_CSS.strip() not in text:
    last_style_end = text.rfind("</style>")
    if last_style_end >= 0:
        text = text[:last_style_end] + TABLE_FS_CSS + text[last_style_end:]

# F0 / F0b 覆盖块：标题档（14px@600）与辅助保底（12px），AI 对话 bubble-header 补齐 14px
if TITLE_FS_CSS.strip() not in text:
    last_style_end = text.rfind("</style>")
    if last_style_end >= 0:
        text = text[:last_style_end] + TITLE_FS_CSS + AUX_KEEP_CSS + text[last_style_end:]

# ---------------------------------------------------------------------------
# D. 注入 token 层（放在首个 <style> 开头；此时所有替换已完成，token 本身不再被改）
# ---------------------------------------------------------------------------


idx = text.find("<style>")
assert idx >= 0, "首个 <style> 未找到"
text = text[:idx + len("<style>")] + "\n" + TOKENS + text[idx + len("<style>"):]

DST.write_text(text, encoding="utf-8")
print(f"written: {DST}")
print(f"size: {DST.stat().st_size:,} bytes")
