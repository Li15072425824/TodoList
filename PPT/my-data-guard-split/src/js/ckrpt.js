/* ============================================================
   v37n · 体检报告明细页（质量体检 › 体检记录 › 查看报告）
   ------------------------------------------------------------
   边界：体检是"一次性快照"，报告只在体检记录模块内呈现，
   不再写入质量档案明细页（#page-detail）的 DATA / 表格 / KPI。
   六性彩色数字点击 → 复用全局规则明细抽屉（#fdMask / fdOpenCtx）。
   ============================================================ */
(function () {
  var DIMS = ['准确性', '完整性', '一致性', '及时性', '唯一性', '有效性'];
  var PTM = {
    '完整性': ['空值', 'miss'], '唯一性': ['重复', 'risk'], '一致性': ['编码不一致', 'empty'],
    '及时性': ['更新延迟', 'risk'], '有效性': ['枚举越界', 'empty'], '准确性': ['数值越界', 'empty']
  };
  var RPT = null, DATA = {}, SORT = { k: 'rate', dir: 1 };

  function el(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function lv(p, t) {
    var b = t - p;
    if (!b) return 'ok';
    var r = b / t * 100;
    return r <= 20 ? 'y' : (r <= 50 ? 'o' : 'r');
  }
  function sumOf(f) {
    var p = 0, t = 0, d = DATA[f.en] || {};
    DIMS.forEach(function (k) { if (d[k]) { p += d[k][0]; t += d[k][1]; } });
    return { p: p, t: t, bad: t - p, rate: t ? Math.round(p / t * 1000) / 10 : 0 };
  }
  function dimRate(f, k) {
    var v = (DATA[f.en] || {})[k];
    return (v && v[1]) ? v[0] / v[1] : -1;
  }
  function ptOf(f) {
    var d = DATA[f.en] || {}, hit = null;
    DIMS.forEach(function (k) { var v = d[k]; if (!hit && v && v[1] > v[0]) hit = k; });
    return hit ? { t: PTM[hit][0], c: PTM[hit][1] } : null;
  }
  function gradeOf(rate) {
    if (typeof window.rrGradeOf === 'function') return window.rrGradeOf(rate);
    return rate >= 90 ? 'A' : rate >= 80 ? 'B' : rate >= 70 ? 'C' : rate >= 60 ? 'D' : 'E';
  }
  function kpiCard(label, val, color, sub) {
    return '<div style="position:relative;flex:1 1 120px;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--card);">'
      + '<label style="display:block;font-size:10.5px;color:var(--ink-4);margin-bottom:2px;">' + label + '</label>'
      + '<b style="font-size:15px;color:' + (color || 'var(--ink)') + ';font-weight:700;">' + val + '</b>'
      + (sub ? '<div style="margin-top:3px;font-size:9px;line-height:1.25;color:var(--ink-4);white-space:nowrap;">' + sub + '</div>' : '')
      + '</div>';
  }
  /* v37q · 指标卡内等级胶囊（复用 rp-gd 色阶） */
  function gradeChip(g) {
    return '<span class="gd-chip g-' + g + '" style="height:23px;min-width:23px;padding:0 8px;font-size:13px;">' + g + '</span>';
  }
  function curTbl() { return (RPT && RPT.tables && RPT.tables[RPT.cur]) || null; }

  /* ---------------- 面包屑 ---------------- */
  function paintCrumb(p) {
    var b = el('ckCrumb'); if (b) b.textContent = p.cn || p.en || '—';
    var en = el('ckCrumbEn');
    if (en) en.textContent = (p.cn && p.en) ? '（' + p.en + '）' : '';
    var dm = el('ckCrumbDim');
    if (dm) dm.textContent = (RPT && RPT.dim === 'rec') ? '记录维度' : '表维度';
  }

  /* ---------------- 指标卡 ---------------- */
  function kpiHtml(rep, noSub) {
    var ts = rep.tables || [], bad = 0, pass = 0, rules = 0;
    ts.forEach(function (t) {
      var isBad = t.st ? (t.st !== '已通过') : ((+t.tBad || 0) > 0 || (+t.fBad || 0) > 0);
      if (isBad) bad++;
      pass += (+t.pass || 0);
      rules += (+t.rules || 0);
    });
    var rate = rules ? Math.round(pass / rules * 1000) / 10 : 0;
    var sub = noSub ? '' : ('报告产出时间 <span style="font-family:var(--mono);">' + esc(rep.time || '—') + '</span>');
    var sub2 = noSub ? '' : (sub + '<br>检测数据范围 <span style="font-family:var(--mono);">近30天</span>');
    if (rep.dim !== 'rec') {
      var t0 = ts[0] || {};
      return kpiCard('质量等级', gradeChip(t0.grade || gradeOf((t0.rate != null) ? t0.rate : rate)), '', sub2)
        + kpiCard('规则通过率', ((t0.rate != null) ? t0.rate : rate) + '%')
        + kpiCard('表级异常', t0.tBad || 0)
        + kpiCard('字段级异常', t0.fBad || 0);
    }
    return kpiCard('总表个数', ts.length, '', sub)
      + kpiCard('异常表数', bad, bad > 0 ? '#D93F3F' : 'var(--ink)')
      + kpiCard('规则通过率', rate + '%')
      + kpiCard('总规则数', rules);
  }
  function paintKpi() {
    var box = el('ckKpiRow'); if (!box || !RPT) return;
    var _rs=(RPT.tables||[]).filter(function(t){return typeof t.rate==='number';});
    var _avg=_rs.length?Math.round(_rs.reduce(function(a,t){return a+t.rate;},0)/_rs.length):0;
    box.innerHTML = kpiHtml(RPT)+((typeof window.dgGateHtml==='function')?window.dgGateHtml(_avg, window.OBENV):'');
  }

  /* ---------------- 分表 Tab ---------------- */
  function paintTabs() {
    var box = el('ckRptTabs'); if (!box) return;
    if (!RPT || (RPT.tables || []).length < 2) { box.style.display = 'none'; box.innerHTML = ''; return; }
    box.innerHTML = '<div class="dg-rp-tabs" style="margin:0 0 10px;">'
      + RPT.tables.map(function (t, k) {
          var g = t.grade || gradeOf(t.rate);
          return '<div class="dg-rt' + (k === RPT.cur ? ' on' : '') + '" onclick="ckRptTab(' + k + ')">'
            + esc(t.cn) + (t.en ? '<span class="rt-en">' + esc(t.en) + '</span>' : '') + '<span class="gd-chip g-' + g + '">' + g + '</span></div>';
        }).join('')
      + '</div>';
    box.style.display = '';
  }

  /* ---------------- 字段表 ---------------- */
  function th(k, label, tip) {
    var act = SORT.k === k;
    return '<th class="fd-sort' + (act ? ' act' : '') + '" data-k="' + k + '"'
      + (tip ? ' title="' + tip + '"' : '') + ' onclick="ckSort(\'' + k + '\')">' + label
      + '<span class="sarrow">' + (act ? (SORT.dir === 1 ? '↑' : '↓') : '↕') + '</span></th>';
  }

  function fieldsHtml(p, ro) {
    var list = (p.fields || []).slice();
    if (SORT.k === 'name') {
      list.sort(function (a, b) {
        return String(a.cn || '').localeCompare(String(b.cn || ''), 'zh') * SORT.dir;
      });
    } else if (SORT.k === 'tot') {
      list.sort(function (a, b) { return (sumOf(a).t - sumOf(b).t) * SORT.dir; });
    } else if (SORT.k === 'rate' || SORT.k === 'pass') {
      list.sort(function (a, b) { return (sumOf(a).rate - sumOf(b).rate) * SORT.dir; });
    } else if (SORT.k.indexOf('dim:') === 0) {
      var dk = SORT.k.slice(4);
      list.sort(function (a, b) { return (dimRate(a, dk) - dimRate(b, dk)) * SORT.dir; });
    }

    /* v44 · 汇总行（全表）+ 空值率 + 中文名/字段名合并为一列 */
    var agg = { p: 0, t: 0, dims: {}, nul: 0, nult: 0 };
    list.forEach(function (f) {
      var s = sumOf(f); agg.p += s.p; agg.t += s.t;
      DIMS.forEach(function (k) {
        var v = (DATA[f.en] || {})[k];
        if (v && v[1]) { agg.dims[k] = agg.dims[k] || [0, 0]; agg.dims[k][0] += v[0]; agg.dims[k][1] += v[1]; }
      });
      var iv = (DATA[f.en] || {})['完整性'];
      if (iv && iv[1]) { agg.nult += iv[1]; agg.nul += (iv[1] - iv[0]); }
    });
    var aggRate = agg.t ? (agg.p / agg.t * 100) : 0;
    var allRow = '<tr class="fd-allrow">'
      + '<td><div class="sub" style="font-size:11px;color:var(--primary-active);font-weight:700;margin-top:0;">表级检测</div>'
      + '<div class="en" style="font-family:var(--mono);font-size:10px;color:var(--ink-3);">六性汇总</div></td>'
      + '<td class="fd-c"><b class="fd-null' + (agg.nult && (agg.nul / agg.nult * 100) >= 10 ? ' low' : '') + '">'
      + (agg.nult ? (agg.nul / agg.nult * 100).toFixed(1) : '0.0') + '%</b></td>'
      + '<td class="fd-c"><b class="gd-rate' + (aggRate < 70 ? ' low' : '') + '">' + aggRate.toFixed(1) + '%</b></td>'
      + '<td class="fd-c"><span class="fd-pt">' + agg.p + '</span></td><td class="fd-c"><span class="fd-pt">' + agg.t + '</span></td>'
      + DIMS.map(function (k) {
          var v = agg.dims[k];
          if (!v || !v[1]) return '<td class="fd-c"><span class="fd-none">—</span></td>';
          var b = v[1] - v[0];
          return '<td class="fd-c"><span class="fd-num ' + lv(v[0], v[1]) + '" data-f="__all__" data-d="' + k + '"'
            + ' data-p="' + v[0] + '" data-t="' + v[1] + '"'
            + ' title="' + esc(k + '：通过 ' + v[0] + ' / 共 ' + v[1] + ' 条') + '"'
            + (ro ? ' style="cursor:default;"' : ' onclick="ckFdOpen(this)"')
            + '>' + v[0] + '/' + v[1] + (b ? '<i class="fd-dot"></i>' : '') + '</span></td>';
        }).join('')
      + '</tr>';
    return allRow + list.map(function (f) {
      var s = sumOf(f);
      var iv = (DATA[f.en] || {})['完整性'];
      var nul = (iv && iv[1]) ? ((iv[1] - iv[0]) / iv[1] * 100) : null;
      return '<tr>'
        + '<td><div class="sub" style="font-size:11px;color:var(--ink);font-weight:600;margin-top:0;">' + esc(f.cn) + '</div>'
        + '<div class="en" style="font-family:var(--mono);font-size:10px;color:var(--ink-3);">' + esc(f.en) + '</div></td>'
        + '<td class="fd-c"><b class="fd-null' + (nul != null && nul >= 10 ? ' low' : '') + '">'
        + (nul != null ? nul.toFixed(1) + '%' : '—') + '</b></td>'
        + '<td class="fd-c"><b class="gd-rate' + (s.rate < 70 ? ' low' : '') + '">' + s.rate.toFixed(1) + '%</b></td>'
        + '<td class="fd-c"><span class="fd-pt">' + s.p + '</span></td><td class="fd-c"><span class="fd-pt">' + s.t + '</span></td>'
        + DIMS.map(function (k) {
            var v = (DATA[f.en] || {})[k];
            if (!v) return '<td class="fd-c"><span class="fd-none">—</span></td>';
            var L = lv(v[0], v[1]), b = v[1] - v[0];
            return '<td class="fd-c"><span class="fd-num ' + L + '" data-f="' + esc(f.en) + '" data-d="' + k + '"'
              + ' title="' + k + '：通过 ' + v[0] + ' / 共 ' + v[1] + ' 条'
              + (b ? ' · 未通过 ' + b + ' 条，点击查看规则' : ' · 全部通过') + '"'
              + (ro ? ' style="cursor:default;"' : ' onclick="ckFdOpen(this)"') + '>' + v[0] + '/' + v[1] + (b ? '<i class="fd-dot"></i>' : '') + '</span></td>';
          }).join('')
        + '</tr>';
    }).join('');
  }
  function renderFields(p) {
    var tb = el('ckTbody'); if (!tb) return;
    DATA = {};
    (p.fields || []).forEach(function (f) { DATA[f.en] = f.dims || {}; });
    tb.innerHTML = fieldsHtml(p, false);
    filter();
  }

  /* ---------------- 筛选 ---------------- */
  function filter() {
    var tb = el('ckTbody'); if (!tb) return;
    var qs = el('ckSearch'), dm = el('ckDimF');
    var q = ((qs && qs.value) || '').trim().toLowerCase();
    var dim = (dm && dm.value) || '';
    var rows = Array.prototype.slice.call(tb.querySelectorAll('tr')), show = 0;
    rows.forEach(function (tr) {
      var zh = tr.querySelector('.sub'), en = tr.querySelector('.en');
      var txt = ((zh ? zh.textContent : '') + ' ' + (en ? en.textContent : '')).toLowerCase();
      var num = tr.querySelector('.fd-num');
      var f = num ? num.getAttribute('data-f') : '';
      var d = DATA[f] || {}, hasBad = false;
      DIMS.forEach(function (k) { if (d[k] && d[k][1] > d[k][0]) hasBad = true; });
      var dimOk = dim ? !!(d[dim] && d[dim][1] > d[dim][0]) : true;
      var ok = (!q || txt.indexOf(q) >= 0) && dimOk;
      tr.style.display = ok ? '' : 'none';
      if (ok) show++;
    });
    var a = el('ckTotF'); if (a) a.textContent = rows.length;
    var c = el('ckShowF'); if (c) c.textContent = show;
  }

  /* ---------------- v37r · 规则查看（体检记录 › 表维度 · 只读） ---------------- */
  var RKV = null;
  var RK_CFG = {
    'ods_plm_work_order': { ddl: 'ods_plm_work_order.sql', prd: '生产工单需求说明_v2.3.docx', tf: 'update_time', mode: '抽样', rows: '2 万' },
    'ods_plm_bom_snapshot': { ddl: 'ods_plm_bom_snapshot.sql', prd: 'BOM 快照需求说明_v1.4.docx', tf: 'dt', mode: '抽样', rows: '2 万' },
    'ods_plm_route': { ddl: 'ods_plm_route.sql', prd: '工艺路线需求说明_v1.2.docx', tf: 'update_time', mode: '全量', rows: '—' },
    'ods_qms_defect_record': { ddl: 'ods_qms_defect_record.sql', prd: '质检缺陷记录需求说明_v2.0.docx', tf: 'create_time', mode: '抽样', rows: '3 万' },
    'ods_mes_equipment': { ddl: 'ods_mes_equipment.sql', prd: '设备台账需求说明_v1.1.docx', tf: 'update_time', mode: '全量', rows: '—' },
    'dim_plm_vehicle_model': { ddl: 'dim_plm_vehicle_model.sql', prd: '车型主数据编码规范_Q-VOYAH 012-2025.pdf', tf: 'update_time', mode: '全量', rows: '—' }
  };
  function rkCfgOf(en) {
    return RK_CFG[en] || { ddl: en + '.sql', prd: '—', tf: 'update_time', mode: '抽样', rows: '2 万' };
  }
  function rkCfgHtml(en, cn) {
    var c = rkCfgOf(en);
    return '<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl rk-cfg-tbl"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":"<tbody><tr><td><div style=\"font-size:11.5px;font-weight:600;color:var(--ink);\">"},"colRaw":"<colgroup><col style=\"width:20%\"><col style=\"width:24%\"><col style=\"width:22%\"><col style=\"width:12%\"><col style=\"width:11%\"><col style=\"width:11%\"></colgroup>","theadRaw":"<thead><tr><th>表名</th><th>DDL</th><th>需求文档</th><th>时间字段</th><th>体检方式</th><th>数据量</th></tr></thead>"}) + esc(cn) + '</div>'
      + '<div style="font-family:var(--mono);font-size:10px;color:var(--ink-4);">' + esc(en) + '</div></td>'
      + '<td><span class="rk-file" title="' + esc(c.ddl) + '">' + esc(c.ddl) + '</span></td>'
      + '<td><span class="rk-file" title="' + esc(c.prd) + '">' + esc(c.prd) + '</span></td>'
      + '<td class="mono-cell">' + esc(c.tf) + '</td>'
      + '<td>' + esc(c.mode) + '</td>'
      + '<td class="mono-cell">' + esc(c.rows) + '</td>'
      + '</tr></tbody></table></div>';
  }
  /* v37u · 规则清单：与一键体检第 2 步「配置规则」同一份数据、同一列序（只读） */
  var RK_TPL = {
    '完整性': { tpl: '字段非空校验', thr: '空值率 ≤ 1%', range: '全量数据' },
    '唯一性': { tpl: '主键唯一性校验', thr: '重复计数 = 0', range: '全量数据' },
    '准确性': { tpl: '数值区间校验', thr: '= 0 违规', range: '全量数据' },
    '一致性': { tpl: '跨表编码一致性', thr: '= 0 违规', range: '全量数据' },
    '有效性': { tpl: '枚举值域校验', thr: '= 0 违规', range: '全量数据' },
    '及时性': { tpl: '更新时延 SLA', thr: '更新时延 ≤ 4 小时', range: '增量当日' }
  };
  var RK_FB = {
    'ods_qms_defect_record': [['defect_id', '缺陷单号', '唯一性'], ['vin', '车架号', '完整性'], ['defect_type', '缺陷类型', '有效性'], ['inspect_time', '检验时间', '及时性']],
    'ods_mes_equipment': [['equipment_id', '设备编号', '唯一性'], ['equipment_name', '设备名称', '完整性'], ['run_status', '运行状态', '有效性'], ['update_time', '更新时间', '及时性']],
    'dim_plm_vehicle_model': [['vehicle_model_code', '车型编码', '唯一性'], ['brand_code', '品牌代码', '一致性'], ['power_type', '动力类型', '有效性']]
  };
  function rkSynth(en, cn) {
    var rows = [
      { lvl: 't', name: '表数据更新及时性校验', dim: '及时性', strong: false, tpl: '更新时延 SLA', thr: '更新时延 ≤ 4 小时', range: '增量当日' },
      { lvl: 't', name: '分区当日产出校验', dim: '完整性', strong: true, tpl: '分区完整性校验', thr: '当日分区行数 > 0', range: '全量数据' },
      { lvl: 't', name: '行数环比波动校验', dim: '准确性', strong: false, tpl: '数值区间校验', thr: '日波动 ≤ ±20%', range: '近 7 天分区' }
    ];
    (RK_FB[en] || []).forEach(function (f) {
      var m = RK_TPL[f[2]] || RK_TPL['完整性'];
      rows.push({ lvl: 'f', name: f[1] + ' · ' + f[2] + '校验', dim: f[2], strong: f[2] === '唯一性',
        tpl: m.tpl, thr: m.thr, range: m.range });
    });
    return { cn: cn || en, rows: rows, nt: 3, nf: rows.length - 3 };
  }
  function rkRows(en, cn) {
    if (typeof window.rkRuleRows === 'function') {
      var r = window.rkRuleRows(en, cn);
      if (r && (r.rows || []).length) return r;
    }
    var v = (typeof window.rlViewRows === 'function') ? window.rlViewRows(en) : null;
    if (v && (v.rows || []).length) return v;
    return rkSynth(en, cn);
  }
  function rkSecH(title, meta, cls) {
    return '<div class="rk-sec-h' + (cls ? ' ' + cls : '') + '"><b>' + esc(title) + '</b>'
      + (meta ? '<span class="m">' + meta + '</span>' : '') + '</div>';
  }
  function rkRuleBody(v, en) {
    var rows = v.rows || [];
    var h = '<div class="tbl-wrap rk-rule-wrap">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl rk-rule-tbl"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"colRaw":"<colgroup><col style=\"width:25%\"><col style=\"width:8%\"><col style=\"width:9%\"><col style=\"width:13%\"><col style=\"width:12%\"><col style=\"width:16%\"><col style=\"width:12%\"><col style=\"width:5%\"></colgroup>","theadRaw":"<thead><tr><th>ID / 规则名称</th><th>规则层级</th><th>重要程度</th><th>表名</th><th>关联范围</th><th>规则模板</th><th>监控阈值</th><th>维度</th></tr></thead>"});
    if (!rows.length) {
      h += '<tr><td colspan="8" style="text-align:center;color:var(--ink-4);padding:24px 10px;font-size:11.5px;">该表暂无规则</td></tr>';
    }
    rows.forEach(function (r, i) {
      var rid = 'R-' + ('0' + (i + 1)).slice(-2);
      h += '<tr>'
        + '<td><div class="rk-nmrow"><span class="rk-idc">' + rid + '</span>'
        + '<span class="rk-nm" title="' + esc(r.name) + '">' + esc(r.name) + '</span></div></td>'
        + '<td><span class="rl-lvl ' + (r.lvl === 't' ? 't' : 'f') + '">' + (r.lvl === 't' ? '表级' : '字段级') + '</span></td>'
        + '<td><span class="rk-imp' + (r.strong ? ' rk-imp-s' : '') + '">' + (r.strong ? '强规则' : '弱规则') + '</span></td>'
        + '<td><span class="rk-tb rk-tb-link" title="' + esc(en) + '" onclick="rkGoTbl()">' + esc(v.cn) + '</span></td>'
        + '<td><span class="rk-tpl" title="' + esc(r.range || '') + '">' + esc(r.fieldCn || r.range || '—') + '</span></td>'
        + '<td><span class="rk-tpl" title="' + esc(r.tpl || '') + '">' + esc(r.tpl || '—') + '</span></td>'
        + '<td><span class="rk-thr" title="' + esc(r.thr || '') + '">' + esc(r.thr || '—') + '</span></td>'
        + '<td>' + esc(r.dim || '—') + '</td>'
        + '</tr>';
    });
    return h + '</tbody></table></div>';
  }
  function paintRk() {
    if (!RKV) return;
    var h = el('rkHead'), b = el('rkBody');
    if (!h || !b) return;
    h.innerHTML = '<b><span class="rk-hlink" title="点击查看该表的体检报告" onclick="rkGoTbl()">' + esc(RKV.cn) + '</span> · 规则查看</b><span class="en">' + esc(RKV.en) + '</span>'
      + '<span class="link dw-x" onclick="rkClose()">✕</span>';
    var v = rkRows(RKV.en, RKV.cn);
    b.innerHTML = rkSecH('配置维度', '对应一键体检第 1 步 · 只读')
      + rkCfgHtml(RKV.en, RKV.cn)
      + rkSecH('规则', '共 ' + v.rows.length + ' 条'
        + (v.nt ? ' · 表级 ' + v.nt + ' / 字段级 ' + v.nf : ' · 字段级'), 'mt')
      + rkRuleBody(v, RKV.en);
    b.scrollTop = 0;
  }
  window.rkClose = function () { var m = el('rkMask'); if (m) m.classList.remove('show'); };
  /* v72 · 弹窗内表名可点击 -> 该表体检报告 */
  window.rkGoTbl = function () {
    var v = RKV; if (!v) return;
    window.rkClose();
    if (typeof window.ckOpenTblRpt !== 'function') return;
    var rid = v.rid || '';
    if (!rid) {
      var tr = document.querySelector('#ckTblDimRows tr[data-tbl^="' + v.en + '"]');
      if (tr) rid = tr.getAttribute('data-rid') || '';
    }
    if (rid) window.ckOpenTblRpt(rid, v.en);
    else if (typeof toast === 'function') toast('该表暂无体检报告');
  };
  window.ckRuleView = function (en, cn, st, rid) {
    if (!en) return;
    RKV = { en: en, cn: cn || en, st: st || '已体检', rid: rid || '' };
    paintRk();
    var m = el('rkMask'); if (m) m.classList.add('show');
  };

  /* ---------------- 对外接口 ---------------- */
  window.ckFdFilter = filter;

  window.ckFdOpen = function (node) {
    if (!node || String(node.className).indexOf('fd-none') >= 0) return;
    var f = node.getAttribute('data-f'), dim = node.getAttribute('data-d');
    var v = (DATA[f] || {})[dim];
    if (!v && f === '__all__') {
      var dp = node.getAttribute('data-p'), dt = node.getAttribute('data-t');
      if (dp != null && dt != null) v = [+dp, +dt];
    }
    if (!v) return;
    var tr = node.closest('tr');
    var zh = (tr && tr.querySelector('.sub')) ? tr.querySelector('.sub').textContent.trim() : f;
    var p = curTbl();
    if (typeof window.fdOpenCtx === 'function') {
      window.fdOpenCtx({ tcn: p ? p.cn : '', fzh: zh, fen: f, dim: dim, p: v[0], t: v[1] });
    }
  };

  window.ckSort = function (k) {
    if (SORT.k === k) SORT.dir = -SORT.dir; else { SORT.k = k; SORT.dir = 1; }
    if (RPT && RPT.tables[RPT.cur]) renderFields(RPT.tables[RPT.cur]);
  };

  window.ckRptTab = function (i) {
    if (!RPT || !RPT.tables || !RPT.tables[i]) return;
    RPT.cur = i;
    paintCrumb(RPT.tables[i]);
    paintKpi();
    paintTabs();
    renderFields(RPT.tables[i]);
  };

  window.ckRptBack = function (dim) {
    var key = dim || ((RPT && RPT.dim === 'rec') ? 'rec' : 'acc');
    if (typeof showPage === 'function') showPage('checkup');
    if (typeof window.ckEnter === 'function') window.ckEnter(key);
  };
  /* v41 · 面包屑逐级跳转：模块 → 体检记录 → 维度 → 当前表 */
  window.ckRptGoMod = function () {
    if (typeof showPage === 'function') showPage('checkup');
    if (typeof window.ckEnter === 'function') window.ckEnter('rec');
  };
  window.ckRptBackDim = function () { window.ckRptBack(); };
  window.ckRptToTbl = function () {
    var t = (RPT && RPT.tables && RPT.tables[RPT.cur]) || null;
    var en = t ? t.en : '';
    if (typeof showPage === 'function') showPage('checkup');
    if (typeof window.ckEnter === 'function') window.ckEnter('acc');
    if (!en) return;
    setTimeout(function () {
      var rows = document.querySelectorAll('#ckTblDimRows tr[data-tbl]');
      for (var i = 0; i < rows.length; i++) {
        var t2 = rows[i].getAttribute('data-tbl') || '';
        if (t2.split(' ')[0] === en) {
          rows[i].style.background = '#F3FBFB';
          rows[i].scrollIntoView({ block: 'center' });
          break;
        }
      }
    }, 260);
  };

  /* rep = { dim:'rec'|'tbl', id, time, user, tables:[{cn,en,rate,rules,pass,st,grade,tBad,fBad,fields[]}] } */
  window.ckOpenReport = function (rep) {
    if (!rep || !rep.tables || !rep.tables.length) return;
    RPT = rep;
    RPT.cur = rep.cur || 0;
    RPT.dim = (rep.dim === 'rec') ? 'rec' : 'tbl';
    SORT = { k: 'rate', dir: 1 };
    ['ckSearch', 'ckDimF'].forEach(function (id) { var e = el(id); if (e) e.value = ''; });
    paintCrumb(RPT.tables[RPT.cur]);
    paintKpi();
    paintTabs();
    renderFields(RPT.tables[RPT.cur]);
    if (typeof showPage === 'function') showPage('ckrpt');
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  };

  /* ---------------- v39 · 一键查看报告：只读预览（同本页内容，数值不可下钻） ---------------- */
  var PREV = null;
  function prevTableHtml(p) {
    if (!p) return '';
    var bakSort = SORT, bakData = DATA;
    SORT = { k: 'rate', dir: 1 };
    DATA = {};
    (p.fields || []).forEach(function (f) { DATA[f.en] = f.dims || {}; });
    var rows = fieldsHtml(p, true);
    SORT = bakSort; DATA = bakData;
    return '<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;margin-top:12px;">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl ftbl"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":"<thead><tr><th>字段名</th><th>空值率</th><th>规则通过率</th><th>规则通过数</th><th>规则总数</th><th>问题类型</th>"},"colRaw":"<colgroup><col style=\"width:24%\"><col style=\"width:9%\"><col style=\"width:9%\"><col style=\"width:7%\"><col style=\"width:7%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:8%\"></colgroup>"})
      + DIMS.map(function (d) { return '<th>' + d + '</th>'; }).join('')
      + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  window.obRptPreview = function (rep) {
    if (!rep || !rep.tables || !rep.tables.length) return;
    PREV = rep;
    rep.cur = 0;
    var t0 = rep.tables[0] || {};
    var tt = el('obRptTitle');
    if (tt) tt.innerHTML = esc(t0.cn || t0.en || '—') + '质量报告' + (t0.en ? '<span style="font-family:var(--mono);font-size:11px;color:var(--ink-3);font-weight:normal;">（' + esc(t0.en) + '）</span>' : '') + ' - <span style="font-family:var(--mono);font-weight:normal;">' + esc(rep.time || '—') + '</span>';
    var body = el('obRptBody');
    if (body) body.innerHTML = '<div class="ob-rpt-kpi">' + kpiHtml(rep, true) + '</div>' + prevTableHtml(rep.tables[0]);
    var m = el('obRptMask'); if (m) m.classList.add('show');
  };
  window.obRptClose = function () { var m = el('obRptMask'); if (m) m.classList.remove('show'); };
  window.obRptDetail = function () {
    var rep = PREV;
    window.obRptClose();
    if (!rep || typeof window.ckOpenReport !== 'function') return;
    rep.dim = 'tbl'; /* 明确落到「体检记录 › 表维度 › 该表」 */
    window.ckOpenReport(rep);
  };

  /* v40 · 体检记录 › 表维度：质量等级 / 规则通过率 / 表级·字段级异常 动态填充（与报告同源） */
  window.ckDimStats = function () {
    var tb = document.getElementById('ckTblDimRows'); if (!tb) return;
    [].slice.call(tb.querySelectorAll('tr')).forEach(function (tr) {
      var rid = tr.getAttribute('data-rid');
      var en = (tr.getAttribute('data-tbl') || '').split(' ')[0];
      var p = (rid && en && typeof window.ckTblRptPayload === 'function') ? window.ckTblRptPayload(rid, en) : null;
      var d = p && p.tables ? p.tables[0] : null; if (!d) return;
      var set = function (cls, html) { var td = tr.querySelector('td.' + cls); if (td) td.innerHTML = html; };
      set('ck-dim-grade', '<span class="gd-chip g-' + d.grade + '">' + d.grade + '</span>');
      set('ck-dim-rate', '<span class="gd-rate' + (d.rate < 70 ? ' low' : '') + '">' + d.rate + '%</span>');
      set('ck-dim-tbad', d.tBad ? '<span class="dim-bad">' + d.tBad + '</span>' : '<span class="dim-ok">0</span>');
      set('ck-dim-fbad', d.fBad ? '<span class="dim-bad">' + d.fBad + '</span>' : '<span class="dim-ok">0</span>');
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.ckDimStats);
  else window.ckDimStats();

  window.ckRptCurrent = function () { return RPT; };
})();
