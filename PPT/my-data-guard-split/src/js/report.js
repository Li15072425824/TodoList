/* ============================================================
   DataGuard v5.1 · 体检记录 › 体检报告抽屉
   报告内容与「一键体检 · 试跑结果」保持同一口径：
   质量总分 + 六性得分条 · 表级汇总 · 问题清单
   ============================================================ */
(function () {
  var DIMS = ['完整性', '唯一性', '准确性', '一致性', '有效性', '及时性'];
  var OFF = [14, 9, 4, -3, -8, -13];

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(n) { return Math.max(35, Math.min(98, Math.round(n))); }

  function dimBars(score) {
    return DIMS.map(function (d, i) {
      var v = clamp(score + OFF[i]);
      return '<div class="rr-bar"><div class="lb"><span>' + d + '</span><b>' + v + '</b></div>'
        + '<div class="tr"><i style="width:' + v + '%"></i></div></div>';
    }).join('');
  }

  function dimOf(sum) {
    if (/主键|重复|唯一/.test(sum)) return '唯一性';
    if (/PII|脱敏|枚举|越界|非法/.test(sum)) return '有效性';
    if (/备注|缺失|空值|全空/.test(sum)) return '完整性';
    if (/时延|延迟|SLA|超时/.test(sum)) return '及时性';
    return '准确性';
  }
  var ADVICE = {
    '唯一性': '补充主键去重与来源排查，确认无多源重复推送',
    '有效性': '对照标准字典校验取值，PII 字段脱敏后入仓',
    '完整性': '补齐备注与空值字段，确认是否废弃',
    '及时性': '与上游确认调度时间，必要时前移同步窗口',
    '准确性': '核对口径与跨表一致性，补充勾稽校验规则'
  };

  /* ================= v35a · 报告重构 =================
     概览（体检数据表数 / 规则通过率 / 规则总数）
     + 一表一 Tab（放不下左右切换）
     + 每表质量情况（质量等级 / 规则通过率 / 规则总数 / 表级异常 / 字段级异常）
     + 字段级列表（首行为全表汇总）                                       */
  var DIM_ORDER = ['完整性', '唯一性', '准确性', '一致性', '有效性', '及时性'];
  var DIM_TPL = {
    '完整性': ['字段非空校验', '空值率阈值校验', '必填字段覆盖率'],
    '唯一性': ['主键唯一性校验', '重复值检测'],
    '准确性': ['数值区间校验', '精度小数位校验'],
    '一致性': ['跨表编码一致性', '字典映射一致性'],
    '有效性': ['枚举值域校验', '正则格式校验'],
    '及时性': ['更新时延 SLA', '分区及时产出']
  };
  /* 字段演示数据：中文名 / 英文名 / 类型 / 是否主键 / 空值率 / 通过规则数 / 规则总数 */
  var FD_DEMO = {
    'ods_plm_work_order': [
      ['工单编号', 'work_order_no', 'varchar(64)', 1, '0.0%', 5, 5],
      ['物料编码', 'material_code', 'varchar(64)', 0, '0.2%', 3, 4],
      ['工单数量', 'qty', 'decimal(18,2)', 0, '0.4%', 3, 3],
      ['工单状态', 'order_status', 'varchar(32)', 0, '1.8%', 2, 3],
      ['联系人手机号', 'contact_phone', 'varchar(32)', 0, '6.4%', 1, 3],
      ['创建时间', 'created_at', 'timestamp', 0, '0.0%', 3, 3]
    ],
    'ods_plm_bom_snapshot': [
      ['BOM 单号', 'bom_id', 'varchar(64)', 1, '0.0%', 4, 4],
      ['母件零件号', 'parent_part_no', 'varchar(64)', 0, '0.3%', 3, 3],
      ['子件零件号', 'child_part_no', 'varchar(64)', 0, '0.3%', 3, 3],
      ['用量', 'qty', 'decimal(18,4)', 0, '0.9%', 2, 3],
      ['备注', 'remark', 'varchar(255)', 0, '41.0%', 1, 3],
      ['分区日期', 'dt', 'varchar(10)', 0, '0.0%', 2, 2]
    ],
    'ods_plm_route': [
      ['工艺路线 ID', 'route_id', 'varchar(64)', 1, '0.0%', 4, 4],
      ['工序号', 'process_no', 'int', 0, '0.0%', 2, 2],
      ['工作中心', 'work_center', 'varchar(64)', 0, '0.7%', 2, 2],
      ['标准工时', 'std_hours', 'decimal(10,2)', 0, '1.1%', 2, 3],
      ['工艺类型', 'process_type', 'varchar(32)', 0, '2.4%', 1, 2],
      ['生效日期', 'valid_from', 'date', 0, '0.0%', 2, 2]
    ],
    'ods_qms_defect_record': [
      ['缺陷编号', 'defect_no', 'varchar(64)', 1, '0.0%', 5, 5],
      ['缺陷描述', 'defect_desc', 'varchar(255)', 0, '41.0%', 1, 3],
      ['缺陷等级', 'defect_level', 'varchar(16)', 0, '0.6%', 2, 3],
      ['关联工单', 'work_order_no', 'varchar(64)', 0, '1.2%', 3, 4],
      ['处理人', 'handler', 'varchar(32)', 0, '18.0%', 1, 3],
      ['检测时间', 'check_time', 'timestamp', 0, '0.0%', 2, 2]
    ],
    'ods_mes_equipment': [
      ['设备编码', 'equip_code', 'varchar(64)', 1, '0.0%', 4, 4],
      ['设备名称', 'equip_name', 'varchar(128)', 0, '0.2%', 3, 3],
      ['车间编码', 'workshop_code', 'varchar(32)', 0, '0.4%', 2, 2],
      ['设备状态', 'equip_status', 'varchar(16)', 0, '0.0%', 3, 3],
      ['投产日期', 'start_date', 'date', 0, '0.0%', 2, 2],
      ['更新时间', 'update_time', 'timestamp', 0, '0.1%', 2, 2]
    ],
    'dim_plm_vehicle_model': [
      ['车型编码', 'vehicle_model_code', 'varchar(64)', 1, '0.0%', 5, 7],
      ['车型名称', 'vehicle_model_name', 'varchar(128)', 0, '0.9%', 3, 4],
      ['品牌代码', 'brand_code', 'varchar(32)', 0, '8.0%', 3, 5],
      ['平台代码', 'platform_code', 'varchar(32)', 0, '6.7%', 3, 4],
      ['动力类型', 'power_type', 'varchar(16)', 0, '2.3%', 2, 3],
      ['车型指导价', 'vehicle_price', 'decimal(12,2)', 0, '0.2%', 6, 7],
      ['旧 ERP 编码', 'legacy_erp_code', 'varchar(64)', 0, '100.0%', 0, 2],
      ['扩展属性', 'ext_attr_json', 'text', 0, '44.0%', 2, 3],
      ['更新时间', 'update_time', 'timestamp', 0, '0.5%', 2, 3]
    ]
  };
    var FD_ALIAS = {
    'ads_eam_device_status': 'ods_mes_equipment',
    'dim_mdm_supplier': 'ods_srm_supplier',
    'dwm_mdm_store': 'dim_mdm_store',
    'dwd_wms_inventory': 'ods_wms_inbound_order',
    'dws_qms_inspection': 'ods_qms_defect_record',
    'dim_mdm_customer': 'dim_mdm_store',
    'dwd_plm_vehicle_model': 'dim_plm_vehicle_model',
    'ods_mes_product_trace': 'ods_plm_work_order'
  };
  function fdOf(en) {
    var rows = FD_DEMO[en] || FD_DEMO[FD_ALIAS[en] || ''] || FD_DEMO['ods_plm_work_order'];
    var out = [];
    rows.forEach(function (a, i) {
      out.push({ cn: a[0], en: a[1], tp: a[2], pk: !!a[3], nul: a[4], pass: a[5], rules: a[6], i: i });
    });
    return out;
  }
  function gradeOf(rate) {
    if (typeof window.rrGradeOf === 'function') { var o = window.rrGradeOf(rate); if (o && o.g) return o.g; }
    return rate >= 90 ? 'A' : rate >= 80 ? 'B' : rate >= 70 ? 'C' : rate >= 60 ? 'D' : 'E';
  }
  function r0(n) { return Math.round(n * 10) / 10; }
  var RPT = { tbls: [], cur: 0 };

  function rulesOf(t, f) {
    var out = [];
    for (var i = 0; i < f.rules; i++) {
      var dim = DIM_ORDER[(i + (f.i || 0)) % DIM_ORDER.length];
      var tpl = DIM_TPL[dim];
      out.push({
        dim: dim,
        name: tpl[i % tpl.length] + (i >= DIM_ORDER.length ? ' · 扩展' : ''),
        ok: i < f.pass,
        field: f.cn + '（' + f.en + '）',
        thr: dim === '完整性' ? '空值率 ≤ 1%' : '= 0 违规',
        cur: i < f.pass ? '0 违规' : ((i % 3) + 1) * 37 + ' 行',
        time: '2026-11-' + (10 - (i % 3)) + ' 02:' + (10 + i) + ':44'
      });
    }
    return out;
  }

  /* ---- v35o · 字段按规则通过率从低到高排列（无规则字段排最后） ---- */
  function lowFirst(fs) {
    return fs.slice().sort(function (a, b) {
      var ra = a.rules ? a.pass / a.rules : null;
      var rb = b.rules ? b.pass / b.rules : null;
      if (ra === null && rb === null) return (a.i || 0) - (b.i || 0);
      if (ra === null) return 1;
      if (rb === null) return -1;
      if (ra !== rb) return ra - rb;
      return (a.i || 0) - (b.i || 0);
    });
  }
  /* v39 · 字段级列表与「体检记录 › 表维度报告」(#page-ckrpt) 完全一致：
     中文名 / 字段名 / 规则通过率 / 规则通过数:规则总数 / 问题类型 / 六性×6
     不再输出表级指标条（原 rp-tinfo），也不做行展开 —— 与报告页保持同一套展示 */
  var PTM = {
    '完整性': ['空值', 'miss'], '唯一性': ['重复', 'risk'], '一致性': ['编码不一致', 'empty'],
    '及时性': ['更新延迟', 'risk'], '有效性': ['枚举越界', 'empty'], '准确性': ['数值越界', 'empty']
  };
  function lvChip(p, t) {
    var b = t - p;
    if (!b) return 'ok';
    var r = b / t * 100;
    return r <= 20 ? 'y' : (r <= 50 ? 'o' : 'r');
  }
  function ptOfDim(fdm) {
    for (var i = 0; i < RMX_DIMS.length; i++) {
      var v = fdm[RMX_DIMS[i]];
      if (v && v[1] > v[0]) return PTM[RMX_DIMS[i]] || null;
    }
    return null;
  }
  function panel(i, opt) {
    opt = opt || {};
    var t = (opt.tbls || RPT.tbls)[i];
    if (!t) return '';
    var ro = !!opt.ro;
    var OCF = opt.oc || 'rpFdOpen';
    var h = '<div class="rr-sec-t">字段级列表<span>按规则通过率由低到高排列'
      + (ro ? '' : '；点击六性胶囊下钻规则明细') + '</span></div>'
      + '<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl ftbl rp-ftbl"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":"<thead><tr><th>字段名</th><th>空值率</th><th>规则通过率</th><th>规则通过数</th><th>规则总数</th><th>问题类型</th>"},"colRaw":"<colgroup><col style=\"width:24%\"><col style=\"width:9%\"><col style=\"width:9%\"><col style=\"width:7%\"><col style=\"width:7%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"></colgroup>"})
      + RMX_DIMS.map(function (d) { return '<th>' + d + '</th>'; }).join('')
      + '</tr></thead><tbody>';

    /* v44 · 全表汇总行 + 空值率 + 中英文合并列 */
    var ag = { p: 0, t: 0, dims: {}, nul: 0, nult: 0 };
    lowFirst(t.fields).forEach(function (f) {
      var fdm = fdDims(f);
      ag.p += (f.pass || 0); ag.t += (f.rules || 0);
      RMX_DIMS.forEach(function (dim) {
        var v = fdm[dim];
        if (v && v[1]) { ag.dims[dim] = ag.dims[dim] || [0, 0]; ag.dims[dim][0] += v[0]; ag.dims[dim][1] += v[1]; }
      });
      var iv = fdm['完整性'];
      if (iv && iv[1]) { ag.nult += iv[1]; ag.nul += (iv[1] - iv[0]); }
    });
    var agRate = ag.t ? (ag.p / ag.t * 100) : 0;
    h += '<tr class="fd-allrow">'
      + '<td><div class="sub" style="font-size:11px;color:var(--primary-active);font-weight:700;margin-top:0;">表级检测</div>'
      + '<div class="en" style="font-family:var(--mono);font-size:10px;color:var(--ink-3);">六性汇总</div></td>'
      + '<td class="fd-c"><b class="fd-null' + (ag.nult && (ag.nul / ag.nult * 100) >= 10 ? ' low' : '') + '">'
      + (ag.nult ? (ag.nul / ag.nult * 100).toFixed(1) : '0.0') + '%</b></td>'
      + '<td class="fd-c"><b class="gd-rate' + (agRate < 70 ? ' low' : '') + '">' + agRate.toFixed(1) + '%</b></td>'
      + '<td class="fd-c"><span class="fd-pt">' + ag.p + '</span></td><td class="fd-c"><span class="fd-pt">' + ag.t + '</span></td>'
      + RMX_DIMS.map(function (dim) {
          var v = ag.dims[dim];
          if (!v || !v[1]) return '<td class="fd-c"><span class="fd-none">—</span></td>';
          var b = v[1] - v[0];
          return '<td class="fd-c"><span class="fd-num ' + lvChip(v[0], v[1]) + '" title="' + esc(dim + '：通过 ' + v[0] + ' / 共 ' + v[1] + ' 条'
            + (b ? ' · 未通过 ' + b + ' 条，点击查看规则' : ' · 全部通过')) + '"'
            + (ro ? ' style="cursor:default;"' : ' onclick="event.stopPropagation();' + OCF + '(' + i + ',\'*\',\'' + dim + '\')"')
            + '>' + v[0] + '/' + v[1] + (b ? '<i class="fd-dot"></i>' : '') + '</span></td>';
        }).join('')
      + '</tr>';
    lowFirst(t.fields).forEach(function (f) {
      var fr = f.rules ? r0(f.pass / f.rules * 100) : 0;
      var fdm = fdDims(f);
      var iv = fdm['完整性'];
      var nul = (iv && iv[1]) ? ((iv[1] - iv[0]) / iv[1] * 100) : null;
      h += '<tr>'
        + '<td><div class="sub" style="font-size:11px;color:var(--ink);font-weight:600;margin-top:0;">' + esc(f.cn) + '</div>'
        + '<div class="en" style="font-family:var(--mono);font-size:10px;color:var(--ink-3);">' + esc(f.en) + '</div></td>'
        + '<td class="fd-c"><b class="fd-null' + (nul != null && nul >= 10 ? ' low' : '') + '">'
        + (nul != null ? nul.toFixed(1) + '%' : '—') + '</b></td>'
        + '<td class="fd-c"><b class="gd-rate' + (fr < 70 ? ' low' : '') + '">' + fr.toFixed(1) + '%</b></td>'
        + '<td class="fd-c"><span class="fd-pt">' + f.pass + '</span></td><td class="fd-c"><span class="fd-pt">' + f.rules + '</span></td>'
        + RMX_DIMS.map(function (dim) {
            var v = fdm[dim];
            if (!v || !v[1]) return '<td class="fd-c"><span class="fd-none">—</span></td>';
            var L = lvChip(v[0], v[1]), b = v[1] - v[0];
            return '<td class="fd-c"><span class="fd-num ' + L + '"'
              + ' title="' + esc(dim + '：通过 ' + v[0] + ' / 共 ' + v[1] + ' 条'
                + (b ? ' · 未通过 ' + b + ' 条，点击查看规则' : ' · 全部通过')) + '"'
              + (ro ? ' style="cursor:default;"' : ' onclick="event.stopPropagation();' + OCF + '(' + i + ',' + f.i + ',\'' + dim + '\')"')
              + '>' + v[0] + '/' + v[1] + (b ? '<i class="fd-dot"></i>' : '') + '</span></td>';
          }).join('')
        + '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }

  /* ---- v35d · 行展开：异常明细行数据 + 展开开关 ---- */
  function sampleVal(f, k) {
    var en = String(f.en || '');
    if (/phone|mobile/.test(en)) return '139****' + (1200 + k * 37);
    if (/status/.test(en)) return 'X9';
    if (/qty|num|hours|amt/.test(en)) return '-' + (k + 1);
    if (/remark|desc/.test(en)) return '（空）';
    if (/dt|date|time/.test(en)) return '2026-11-10 00:00:00';
    return 'NULL';
  }
  /* v35p · 异常明细行：带主键 + 分页（每页 5 条）+ 收起 */
  var XB_PER = 5;
  function pkFieldOf(t) {
    var pk = null;
    t.fields.forEach(function (f) { if (f.pk && !pk) pk = f; });
    return pk;
  }
  function pkVal(f, k) {
    var en = String((f && f.en) || 'id');
    var n = 100235 + k * 7;
    return /code/.test(en) ? 'CD' + n : String(n);
  }
  function xBlock(t, fi) {
    var isAll = fi === '*';
    var fs = isAll ? t.fields : [t.fields[fi]];
    var list = [];
    fs.forEach(function (f) {
      rulesOf(t, f).forEach(function (x) { if (!x.ok) list.push({ f: f, x: x }); });
    });
    var who = isAll ? '表' : '字段';
    if (!list.length) return '<div class="rp-xb"><div class="rp-xe">该' + who + '全部规则通过，无异常明细行</div></div>';
    var pk = pkFieldOf(t);
    /* 每条未通过规则展开 3 条异常行样本（同规则命中多行），总数上限 60 行 */
    var hits = [];
    list.forEach(function (o) {
      for (var s = 0; s < 3 && hits.length < 60; s++) hits.push({ f: o.f, x: o.x, s: s });
    });
    var pages = Math.ceil(hits.length / XB_PER);
    var rows = hits.map(function (o, k) {
      var pg = Math.floor(k / XB_PER) + 1;
      return '<tr class="xb-r" data-pg="' + pg + '"' + (pg === 1 ? '' : ' style="display:none;"') + '>'
        + '<td class="mono pk">' + esc(pk ? pkVal(pk, k) : '—') + '</td>'
        + '<td class="mono">' + esc(sampleVal(o.f, k)) + '</td>'
        + '<td class="mono">' + esc(o.f.en) + '</td>'
        + '<td>' + esc(o.x.name) + '<span class="xb-f"> · ' + esc(o.x.dim) + '</span></td>'
        + '<td>' + esc(o.x.cur) + ' / ' + esc(o.x.thr) + '</td></tr>';
    }).join('');
    var pager = pages > 1
      ? '<span class="xb-pg">'
        + '<button class="xb-pb" onclick="rpXPg(this,-1)" disabled>‹</button>'
        + '<span class="xb-pg-n">1 / ' + pages + '</span>'
        + '<button class="xb-pb" onclick="rpXPg(this,1)">›</button>'
        + '</span>'
      : '';
    return '<div class="rp-xb" data-pg="1">'
      + '<div class="xb-h"><span>异常明细行数据 · 未通过规则 <b>' + list.length + '</b> 条'
      + ' · 异常行 <b>' + hits.length + '</b> 行' + (pk ? '　主键 ' + esc(pk.en) : '') + '</span>'
      + '<span class="xb-ops">' + pager + '<button class="xb-fold" onclick="rpXFold(this)">收起 ▴</button></span></div>'
      + DGTable.head({"mode":"struct","attrs":[],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"colRaw":"<colgroup><col style=\"width:13.5%\"><col style=\"width:17.7%\"><col style=\"width:18.7%\"><col style=\"width:30.1%\"><col style=\"width:20%\"></colgroup>","theadRaw":"<thead><tr><th>主键</th><th>字段值</th><th>字段</th><th>命中规则</th><th>当前值 / 阈值</th></tr></thead>"})
      + rows + '</tbody></table></div>';
  }
  window.rpXPg = function (btn, d) {
    var box = btn.closest('.rp-xb');
    if (!box) return;
    var rows = box.querySelectorAll('tbody tr.xb-r');
    if (!rows.length) return;
    var total = Math.max(1, Math.ceil(rows.length / XB_PER));
    var cur = Math.min(total, Math.max(1, (+box.getAttribute('data-pg') || 1) + d));
    box.setAttribute('data-pg', cur);
    Array.prototype.forEach.call(rows, function (tr) {
      tr.style.display = (+tr.getAttribute('data-pg') === cur) ? '' : 'none';
    });
    var lab = box.querySelector('.xb-pg-n');
    if (lab) lab.textContent = cur + ' / ' + total;
    var bs = box.querySelectorAll('.xb-pb');
    if (bs[0]) bs[0].disabled = cur <= 1;
    if (bs[1]) bs[1].disabled = cur >= total;
  };
  window.rpXFold = function (btn) {
    var tr = btn.closest('tr.rp-x');
    var row = tr ? tr.previousElementSibling : null;
    if (row && row.classList.contains('rp-r') && typeof window.rpRow === 'function') window.rpRow(row);
  };
  window.rpRow = function (tr) {
    var nx = tr.nextElementSibling;
    if (!nx || !nx.classList.contains('rp-x')) return;
    var open = nx.style.display !== 'none';
    nx.style.display = open ? 'none' : '';
    tr.classList.toggle('open', !open);
    var ar = tr.querySelector('.rp-ar');
    if (ar) ar.textContent = open ? '▸' : '▾';
  };

  /* ---- v35b · 六性维度矩阵 ---- */
  var RMX_DIMS = ['准确性', '完整性', '一致性', '及时性', '唯一性', '有效性'];
  function fdDims(f) {
    var m = {};
    rulesOf(null, f).forEach(function (x) {
      if (!m[x.dim]) m[x.dim] = [0, 0];
      m[x.dim][1]++;
      if (x.ok) m[x.dim][0]++;
    });
    return m;
  }
  function rmxChip(p, t, dim, oc) {
    var bad = t - p;
    var L = bad === 0 ? 'ok' : (bad / t > 0.5 ? 'r' : (bad / t > 0.2 ? 'o' : 'y'));
    return '<span class="rm-chip ' + L + '"' + (oc ? ' onclick="' + oc + '"' : '')
      + ' title="' + esc(dim + '：通过 ' + p + ' / 共 ' + t + ' 条' + (bad ? ' · 未通过 ' + bad + ' 条' : ' · 全部通过')) + '">'
      + p + '/' + t + (bad ? '<i class="rm-dot"></i>' : '') + '</span>';
  }
  window.rmxTable = function (rows) {
    var h = '<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl rm-tbl"],["style","table-layout:fixed;min-width:620px;"]],"seams":{"pre":"","mid1":"","mid2":"<thead><tr><th class=\"rm-l\">表名</th><th class=\"rm-l\">字段</th>"},"colRaw":"<colgroup><col style=\"width:11%\"><col style=\"width:21.2%\"><col style=\"width:11.3%\"><col style=\"width:11.3%\"><col style=\"width:11.3%\"><col style=\"width:11.3%\"><col style=\"width:11.3%\"><col style=\"width:11.3%\"></colgroup>"})
      + RMX_DIMS.map(function (d) { return '<th>' + d + '</th>'; }).join('')
      + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr><td class="rm-l"><span class="rm-en">' + esc(r.tk) + '</span></td>'
        + '<td class="rm-l"><span style="font-size:11px;font-weight:600;color:var(--ink);">' + esc(r.cn) + '</span>'
        + '<span class="rm-en">' + esc(r.en) + '</span></td>';
      RMX_DIMS.forEach(function (dim) {
        var v = r.dims[dim];
        h += '<td>' + (v && v[1] ? rmxChip(v[0], v[1], dim, r.oc) : '<span class="rm-none">—</span>') + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table></div>';
  };
  function mxRows(i, t) {
    var agg = {};
    RMX_DIMS.forEach(function (d) { agg[d] = [0, 0]; });
    var rows = t.fields.map(function (f) {
      var d = fdDims(f);
      RMX_DIMS.forEach(function (dim) { if (d[dim]) { agg[dim][0] += d[dim][0]; agg[dim][1] += d[dim][1]; } });
      return { tk: t.cn, cn: f.cn, en: f.en, dims: d, oc: 'rpFdOpen(' + i + ',' + f.i + ')' };
    });
    rows.unshift({ tk: t.cn, cn: '全表（' + t.fields.length + ' 个字段）', en: t.en, dims: agg, oc: 'rpFdOpen(' + i + ',\'*\')' });
    return rows;
  }

  function tabsHtml() {
    return '<div class="rp-tabs">'
      + '<button class="rp-nav" id="rpPrev" onclick="rpNav(-1)" title="向左查看更多表">‹</button>'
      + '<div class="rp-tabstrip" id="rpStrip">'
      + RPT.tbls.map(function (t, i) {
        return '<div class="rp-tab' + (i === RPT.cur ? ' on' : '') + '" data-i="' + i + '" onclick="rpTab(' + i + ')">'
          + esc(t.cn) + (t.en ? '<span class="rt-en">' + esc(t.en) + '</span>' : '') + '<span class="g rp-g-' + t.grade + '">' + t.grade + '</span></div>';
      }).join('')
      + '</div>'
      + '<button class="rp-nav" id="rpNext" onclick="rpNav(1)" title="向右查看更多表">›</button>'
      + '</div>';
  }

  function mkTbl(t) {
    var flds = fdOf(t.en);
    var p = 0, n = 0, fBad = 0;
    flds.forEach(function (f) { p += f.pass; n += f.rules; if (f.pass < f.rules) fBad++; });
    var o = {
      cn: t.cn, en: t.en, fields: flds,
      pass: p, rules: n, rate: n ? r0(p / n * 100) : 0,
      tBad: t.cls === 'ok' ? 0 : 1, fBad: fBad,
      st: t.st || (t.cls === 'ok' ? '已通过' : '异常')
    };
    o.grade = gradeOf(o.rate);
    return o;
  }
  function build(r, id) {
    var tbls = r.tables.map(mkTbl);
    RPT.tbls = tbls; RPT.cur = 0;

    var nT = tbls.length || 1;
    var pT = 0, rT = 0;
    tbls.forEach(function (t) { pT += t.pass; rT += t.rules; });
    var rate = rT ? r0(pT / rT * 100) : 0;

    var h = '<div class="rp-ov">'
      + '<div class="rp-kpi"><span>体检数据表数</span><b>' + nT + '<i>张</i></b></div>'
      + '<div class="rp-kpi"><span>规则通过率</span><b>' + rate + '<i>%</i></b></div>'
      + '<div class="rp-kpi"><span>规则总数</span><b>' + rT + '<i>条</i></b></div>'
      + '</div>'
      + tabsHtml()
      + '<div id="rpPanel">' + panel(0) + '</div>'
      + '<div style="font-size:10.5px;color:var(--ink-4);margin-top:12px;">体检报告 ID ' + id
      + ' · 概览与字段明细同源聚合；规则口径与「一键体检 · 试跑结果」一致。</div>';
    return h;
  }

  window.rpTab = function (i) {
    if (!RPT.tbls[i]) return;
    RPT.cur = i;
    var strip = el('rpStrip');
    if (strip) Array.prototype.forEach.call(strip.children, function (n) {
      n.classList.toggle('on', +n.getAttribute('data-i') === i);
    });
    var p = el('rpPanel');
    if (p) p.innerHTML = panel(i);
    var on = strip && strip.children[i];
    if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e2) {} }
    rpNavSync();
  };
  window.rpNav = function (d) {
    var strip = el('rpStrip'); if (!strip) return;
    strip.scrollLeft += d * 160;
    rpNavSync();
  };
  function rpNavSync() {
    var strip = el('rpStrip'), pv = el('rpPrev'), nx = el('rpNext');
    if (!strip) return;
    if (pv) pv.disabled = strip.scrollLeft <= 2;
    if (nx) nx.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }
  window.rpToggle = function (btn) {
    var bx = btn.nextElementSibling;
    if (!bx) return;
    var open = bx.style.display !== 'none';
    bx.style.display = open ? 'none' : 'block';
    var ar = btn.querySelector('.ar');
    if (ar) ar.textContent = open ? '▾' : '▴';
  };

  /* v36 · 字段抽屉内「不通过明细行」：主键 + 分页 + 收起（与报告内联明细同构） */
  var FD_XROWS = 6;
  function fdXBlock(t, x) {
    var pk = pkFieldOf(t);
    var en = (/（([^）]+)）/.exec(String(x.field || '')) || [])[1] || String(x.field || '');
    var n = FD_XROWS;
    var pages = Math.ceil(n / XB_PER);
    var rows = '';
    for (var k = 0; k < n; k++) {
      var pg = Math.floor(k / XB_PER) + 1;
      rows += '<tr class="xb-r" data-pg="' + pg + '"' + (pg === 1 ? '' : ' style="display:none;"') + '>'
        + '<td class="mono pk">' + esc(pk ? pkVal(pk, k) : '—') + '</td>'
        + '<td class="mono">' + esc(sampleVal({ en: en }, k)) + '</td>'
        + '<td class="mono">' + esc(en) + '</td>'
        + '<td>' + esc(x.name) + '<span class="xb-f"> · ' + esc(x.dim) + '</span></td>'
        + '<td>' + esc(x.cur) + ' / ' + esc(x.thr) + '</td></tr>';
    }
    var pager = pages > 1
      ? '<span class="xb-pg">'
        + '<button class="xb-pb" onclick="rpXPg(this,-1)" disabled>‹</button>'
        + '<span class="xb-pg-n">1 / ' + pages + '</span>'
        + '<button class="xb-pb" onclick="rpXPg(this,1)">›</button>'
        + '</span>'
      : '';
    return '<div class="rp-xb" data-pg="1"><div class="xb-h">'
      + '<span>未通过明细行 · 命中 <b>' + n + '</b> 行' + (pk ? '　主键 ' + esc(pk.en) : '') + '</span>'
      + '<span class="xb-ops">' + pager + '<button class="xb-fold" onclick="fdXFold(this)">收起 ▴</button></span></div>'
      + DGTable.head({"mode":"struct","attrs":[],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"colRaw":"<colgroup><col style=\"width:13.5%\"><col style=\"width:17.7%\"><col style=\"width:18.7%\"><col style=\"width:30.1%\"><col style=\"width:20%\"></colgroup>","theadRaw":"<thead><tr><th>主键</th><th>字段值</th><th>字段</th><th>命中规则</th><th>当前值 / 阈值</th></tr></thead>"}) + rows + '</tbody></table></div>';
  }
  window.fdXFold = function (btn) {
    var box = btn.closest ? btn.closest('.fd-xbody') : null;
    if (!box) return;
    box.style.display = 'none';
    var tb = box.previousElementSibling;
    if (tb && tb.classList.contains('fd-xbtn')) {
      var lb = tb.querySelector('span');
      if (lb) lb.textContent = '查看不通过明细行（' + FD_XROWS + ' 行）';
      var ar = tb.querySelector('.ar'); if (ar) ar.textContent = '▾';
    }
  };

  /* 查看明细：复用字段抽屉 #fdDrawer，展示该字段（或全表）的规则与抽样 */
  function fdOpenFor(t, fi) {
    var isAll = fi === '*';
    var f = isAll ? null : t.fields[fi];
    var rules = [];
    if (isAll) {
      t.fields.forEach(function (x) { rules = rules.concat(rulesOf(t, x)); });
    } else {
      rules = rulesOf(t, f);
    }
    var pass = 0;
    rules.forEach(function (x) { if (x.ok) pass++; });
    var bad = rules.length - pass;
    var pct = rules.length ? Math.round(bad / rules.length * 100) : 0;
    var lvTxt = pct === 0 ? '全部通过' : pct <= 20 ? '黄色 · ≤20%' : pct <= 50 ? '橙色 · 20–50%' : '红色 · >50%';

    var head = el('fdHead'), body = el('fdBody'), mask = el('fdMask');
    if (!head || !body || !mask) return;
    head.innerHTML = '<b>' + esc(t.cn + ' · ' + (isAll ? '全表' : f.cn) + '（' + (isAll ? t.en : f.en) + '） · 规则明细') + '</b>'
      + '<span class="link dw-x" onclick="fdClose()">✕</span>';

    var h = '<div class="fd-dsum">'
      + '<span>规则总数<b>' + rules.length + '</b></span>'
      + '<span>通过<b>' + pass + '</b></span>'
      + '<span>未通过<b class="bad">' + bad + '</b></span>'
      + '<span>未通过占比<b class="bad">' + pct + '%</b></span>'
      + '<span>分档<b>' + lvTxt + '</b></span></div>';

    DIM_ORDER.forEach(function (dim) {
      var grp = rules.filter(function (x) { return x.dim === dim; });
      if (!grp.length) return;
      var gb = 0;
      grp.forEach(function (x) { if (!x.ok) gb++; });
      h += '<div class="fd-sec-h"><b>' + dim + '</b><span class="c">' + grp.length + ' 条</span>'
        + (gb ? '<span class="d">未通过 ' + gb + '</span>' : '<span class="d ok">全部通过</span>') + '</div>';
      grp.forEach(function (x) {
        var key = x.name + x.field;
        var sample = 'WO-2026-' + (100 + (key.length * 7) % 800);
        h += '<div class="fd-rc' + (x.ok ? '' : ' bad') + '">'
          + '<div class="fd-rh"><span class="fd-st ' + (x.ok ? 'ok' : 'bad') + '">' + (x.ok ? '通过' : '命中') + '</span>'
          + '<b>' + esc(x.name) + '</b>'
          + '<span class="lv ' + (x.ok ? 'lv-w' : 'lv-s') + '">' + (x.ok ? '弱' : '强') + '</span></div>'
          + '<div class="fd-rm"><span>阈值：' + esc(x.thr) + '</span><span>当前：' + esc(x.cur) + '</span>'
          + '<span>最近执行：' + esc(x.time) + '</span></div>'
          + (x.ok ? '' :
            '<button class="dw-xbtn fd-xbtn" onclick="rpToggle(this)"><span>查看不通过明细行（' + FD_XROWS + ' 行）</span><span class="ar">▾</span></button>'
            + '<div class="fd-xbody" style="display:none;">' + fdXBlock(t, x) + '</div>')
          + '</div>';
      });
    });
    body.innerHTML = h;
    body.scrollTop = 0;
    mask.classList.add('show');
    if (window.dgHintHide) window.dgHintHide();
  }
  window.rpFdOpen = function (ti, fi) { var t = RPT.tbls[ti]; if (t) fdOpenFor(t, fi); };
  /* v37e · 试跑报告点六性胶囊：按维度打开与明细页完全一致的规则明细抽屉 */
  window.rrtFdOpen = function (ti, fi, dim) {
    var t = RPT_RR[ti]; if (!t) return;
    if (!dim || !window.fdOpenCtx) { fdOpenFor(t, fi); return; }
    var isAll = fi === '*';
    var p = 0, n = 0;
    if (isAll) {
      t.fields.forEach(function (x) { var d = fdDims(x)[dim]; if (d) { p += d[0]; n += d[1]; } });
    } else {
      var f = t.fields[fi]; if (!f) return;
      var d = fdDims(f)[dim]; if (!d) return;
      p = d[0]; n = d[1];
    }
    window.fdOpenCtx({
      tcn: t.cn,
      fzh: isAll ? ('全表（' + t.fields.length + ' 个字段）') : t.fields[fi].cn,
      fen: isAll ? t.en : t.fields[fi].en,
      dim: dim, p: p, t: n
    });
  };

  /* v35d · 表维度 · 单表质量报告（无体检表数指标 / 无分表 Tab / 首指标=表质量等级） */
  function buildSolo(t, id) {
    return '<div class="rp-ov k5">'
      + '<div class="rp-kpi"><span>表质量等级</span><b><span class="gd-chip g-' + t.grade + '">' + t.grade + '</span></b></div>'
      + '<div class="rp-kpi"><span>规则通过率</span><b class="' + (t.rate < 70 ? 'bad' : '') + '">' + t.rate + '<i>%</i></b></div>'
      + '<div class="rp-kpi"><span>规则总数</span><b>' + t.rules + '<i>条</i></b></div>'
      + '<div class="rp-kpi"><span>表级异常</span><b class="' + (t.tBad ? 'bad' : '') + '">' + t.tBad + '<i>个</i></b></div>'
      + '<div class="rp-kpi"><span>字段级异常</span><b class="' + (t.fBad ? 'bad' : '') + '">' + t.fBad + '<i>个</i></b></div>'
      + '</div>'
      + '<div id="rpPanel">' + panel(0, { solo: 1 }) + '</div>'
      + '<div style="font-size:10.5px;color:var(--ink-4);margin-top:12px;">体检表 ' + esc(t.cn) + ' · ' + esc(t.en)
      + ' · 所属体检报告 ' + id + ' · 字段明细与规则口径与「一键体检 · 试跑结果」一致。</div>';
  }
  /* v36 · 报告 → 明细页：把表数据转成明细页字段表结构并跳转 */
  function detailPayload(t) {
    return {
      cn: t.cn, en: t.en, rate: t.rate, rules: t.rules, pass: t.pass, st: t.st, grade: t.grade,
      tBad: t.tBad, fBad: t.fBad,
      fields: t.fields.map(function (f) {
        return {
          cn: f.cn, en: f.en, tp: f.tp, pk: !!f.pk, nul: f.nul,
          pass: f.pass, rules: f.rules, dims: fdDims(f)
        };
      })
    };
  }

  /* v37v · 规则查看（体检记录 › 表维度）：该表体检实际执行的规则清单
     条数与列表「共 N 条」= 报告规则总数同源（fdOf 字段 × 每字段规则数） */
  window.rkRuleRows = function (en, cn) {
    var rows = [];
    fdOf(en).forEach(function (f) {
      rulesOf(null, f).forEach(function (x) {
        rows.push({
          name: f.cn + ' · ' + x.name, lvl: 'f', dim: x.dim, ok: !!x.ok,
          strong: x.dim === '唯一性', tpl: x.name, thr: x.thr,
          field: f.en, fieldCn: f.cn, range: f.cn + '（' + f.en + '）'
        });
      });
    });
    return { cn: cn || en, rows: rows, nt: 0, nf: rows.length };
  };
  /* v39 · 单表报告 payload：一键体检 › 一键查看报告（先预览、再查看详情）共用 */
  window.ckTblRptPayload = function (id, en) {
    var r = (typeof CKRPT !== 'undefined' && CKRPT[id]) ? CKRPT[id] : null;
    if (!r) return null;
    var src = null;
    r.tables.forEach(function (x) { if (x.en === en) src = x; });
    if (!src) return null;
    var t = mkTbl(src);
    return { dim: 'tbl', id: id, time: r.time, user: r.user, tables: [detailPayload(t)] };
  };
  window.ckOpenTblRpt = function (id, en) {
    var r = (typeof CKRPT !== 'undefined' && CKRPT[id]) ? CKRPT[id] : null;
    if (!r) return;
    var src = null;
    r.tables.forEach(function (x) { if (x.en === en) src = x; });
    if (!src) return;
    var t = mkTbl(src);
    /* v37n · 表维度（含一键体检 › 一键查看报告）› 查看报告 = 体检报告页，单表视图 */
    if (typeof window.ckOpenReport === 'function') {
      window.ckOpenReport({ dim: 'tbl', id: id, time: r.time, user: r.user, tables: [detailPayload(t)] });
      return;
    }
    RPT.tbls = [t]; RPT.cur = 0;
    var head = el('ckDrawerHead');
    if (head) {
      head.innerHTML = '<b>数据质量体检报告</b><span class="en">' + esc(t.cn) + ' · ' + esc(t.en) + '</span>'
        + '<span class="stt ok" style="margin-left:6px;">已完成</span>'
        + '<span class="link" style="margin-left:auto;font-size:16px;color:var(--ink-4);cursor:pointer;" onclick="ckDrawerClose()">✕</span>';
    }
    var body = el('ckDrawerBody');
    if (body) body.innerHTML = buildSolo(t, id);
    var mask = el('ckMask');
    if (mask) mask.classList.add('show');
  };
  window.ckOpenRpt = function (id) {
    var r = (typeof CKRPT !== 'undefined' && CKRPT[id]) ? CKRPT[id] : null;
    if (!r) return;
    /* v37n · 记录维度 › 查看报告 = 体检报告页（#page-ckrpt，归属体检记录模块） */
    if (typeof window.ckOpenReport === 'function') {
      window.ckOpenReport({
        dim: 'rec', id: id, time: r.time, user: r.user,
        tables: r.tables.map(function (x) { return detailPayload(mkTbl(x)); })
      });
      return;
    }
    var head = el('ckDrawerHead');
    if (head) {
      head.innerHTML = '<b>数据质量体检报告</b><span class="en">' + id + '</span>'
        + '<span class="stt ok" style="margin-left:6px;">已完成</span>'
        + '<span class="link" style="margin-left:auto;font-size:16px;color:var(--ink-4);cursor:pointer;" onclick="ckDrawerClose()">✕</span>';
    }
    var body = el('ckDrawerBody');
    if (body) body.innerHTML = build(r, id);
    setTimeout(function () { if (typeof rpNavSync === 'function') rpNavSync(); }, 30);
    var mask = el('ckMask');
    if (mask) mask.classList.add('show');
  };
  window.ckDrawerClose = function () {
    var m = el('ckMask');
    if (m) m.classList.remove('show');
  };

  /* v35m · 一键体检试跑报告：与「体检记录 › 质量报告」同一套结构
     概览 3 指标 + 一表一 Tab + 每表质量情况 + 字段级列表（六性胶囊 + 行展开） */
  var RPT_RR = [];
  window.rrTrialReport = function (hostId, tables, id) {
    var host = el(hostId);
    if (!host) return;
    RPT_RR = (tables || []).map(mkTbl);
    var nT = RPT_RR.length || 1, pT = 0, rT = 0;
    RPT_RR.forEach(function (t) { pT += t.pass; rT += t.rules; });
    var rate = rT ? r0(pT / rT * 100) : 0;
    host.innerHTML = '<div class="rp-ov">'
      + '<div class="rp-kpi"><span>体检数据表数</span><b>' + nT + '<i>张</i></b></div>'
      + '<div class="rp-kpi"><span>规则通过率</span><b>' + rate + '<i>%</i></b></div>'
      + '<div class="rp-kpi"><span>规则总数</span><b>' + rT + '<i>条</i></b></div>'
      + '</div>'
      + (typeof window.dgGateHtml==='function'?window.dgGateHtml(rate, window.OBENV):'')
      + '<div class="rp-tabs">'
      + '<button class="rp-nav" id="rrtPrev" onclick="rrtNav(-1)" title="向左查看更多表">‹</button>'
      + '<div class="rp-tabstrip" id="rrtStrip">'
      + RPT_RR.map(function (t, i) {
        return '<div class="rp-tab' + (i === 0 ? ' on' : '') + '" data-i="' + i + '" onclick="rrtTab(' + i + ')">'
          + esc(t.cn) + (t.en ? '<span class="rt-en">' + esc(t.en) + '</span>' : '') + '<span class="g rp-g-' + t.grade + '">' + t.grade + '</span></div>';
      }).join('')
      + '</div>'
      + '<button class="rp-nav" id="rrtNext" onclick="rrtNav(1)" title="向右查看更多表">›</button>'
      + '</div>'
      + RPT_RR.map(function (t, i) {
        return '<div class="rrt-panel" data-i="' + i + '"' + (i ? ' style="display:none;"' : '') + '>'
          + panel(i, { tbls: RPT_RR, oc: 'rrtFdOpen' }) + '</div>';
      }).join('')
      + '<div style="font-size:10.5px;color:var(--ink-4);margin-top:12px;">试跑报告 ' + esc(id || 'TR-TRIAL')
      + ' · 字段口径与「体检记录 › 表维度报告」完全一致；概览与字段明细同源聚合。</div>';
    rrtNavSync();
  };
  window.rrtTab = function (i) {
    var strip = el('rrtStrip');
    if (!strip || !strip.children[i]) return;
    Array.prototype.forEach.call(strip.children, function (n) {
      n.classList.toggle('on', +n.getAttribute('data-i') === i);
    });
    var host = el('op4rpt');
    if (host) Array.prototype.forEach.call(host.querySelectorAll('.rrt-panel'), function (p) {
      p.style.display = (+p.getAttribute('data-i') === i) ? '' : 'none';
    });
    rrtNavSync();
  };
  window.rrtNav = function (d) {
    var strip = el('rrtStrip');
    if (!strip) return;
    strip.scrollLeft += d * 160;
    rrtNavSync();
  };
  function rrtNavSync() {
    var strip = el('rrtStrip'), pv = el('rrtPrev'), nx = el('rrtNext');
    if (!strip) return;
    if (pv) pv.disabled = strip.scrollLeft <= 2;
    if (nx) nx.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  }
})();
