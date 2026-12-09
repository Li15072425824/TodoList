/* ============================================================
   迭代2 · 规则配置（按表 / 按模板）、表质量详情、规则列表、规则模板库
   —— 依赖 scripts/it2.data.js 中的 window.I2
   ============================================================ */
(function () {
  var I2 = window.I2 || { DIMS: [], T31: [], T90: [], TABLES: [], RULES: [] };
  var S = {
    tplQ: '', tplScope: '', tplDim: '', tplPage: 1, tplSize: 999,
    cfgSrc: '全部', ruleSrc: '全部',
    libDim: '全部', libTab: 'sys', libQ: '', libPage: 1, libSize: 20,
    libCat: '全部', cusCats: [], cusTpls: [],
    rlQ: '', rlImp: '', rlScope: '', rlLink: '', rlSel: {}, rlPage: 1, rlSize: 999,
    tqTbl: 'dwd_mes_work_order', tqTab: 'rules', tqLink: 'all', tqSel: {}
  };
  var MONITORS = [
    { id: 'QM-0007', name: '生产工单日更质量监控', tbl: 'dwd_mes_work_order', freq: '每日 07:00', rules: 3, st: '运行中', last: '2026-11-11 07:12' },
    { id: 'QM-0008', name: '物料主数据日更质量监控', tbl: 'dwd_erp_material', freq: '每日 06:30', rules: 2, st: '运行中', last: '2026-11-11 06:41' },
    { id: 'QM-0009', name: '供应商主数据质量监控', tbl: 'dwd_erp_supplier', freq: '每日 06:30', rules: 1, st: '已暂停', last: '2026-11-09 06:38' },
    { id: 'QM-0010', name: 'BOM 明细完整性监控', tbl: 'dwd_plm_bom_detail', freq: '每日 08:00', rules: 1, st: '运行中', last: '2026-11-11 08:05' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }
  function dimTag(d) {
    var c = (I2.DIM_COLOR || {})[d];
    if (!c) return '<span class="i2-dim" style="background:#F2F4F8;color:#8A9499;">' + esc(d) + '</span>';
    return '<span class="i2-dim" style="background:' + c + '14;color:' + c + ';">' + esc(d) + '</span>';
  }
  /* v44 · 重要程度枚举统一为「强规则 / 弱规则」（历史三档归一） */
  function impNorm(v) { return v === '高' ? '强规则' : '弱规则'; }
  function impTag(v) {
    var g = impNorm(v);
    return '<span class="i2-lv ' + (g === '强规则' ? 'h' : 'l') + '">' + g + '</span>';
  }
  function libPager(total, size, page) {
    var pages = Math.max(1, Math.ceil(total / size));
    if (page > pages) page = pages;
    var nav = '<span class="pg" onclick="i2LibPage(' + Math.max(1, page - 1) + ')">‹</span>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && i > 2 && i < pages && Math.abs(i - page) > 1) {
        if (i === 3) nav += '<span style="padding:0 2px;color:var(--ink-4);">…</span>';
        continue;
      }
      nav += '<span class="pg' + (i === page ? ' on' : '') + '" onclick="i2LibPage(' + i + ')">' + i + '</span>';
    }
    nav += '<span class="pg" onclick="i2LibPage(' + Math.min(pages, page + 1) + ')">›</span>';
    var opt = [10, 20, 50, 100].map(function (n) {
      return '<option value="' + n + '"' + (n === size ? ' selected' : '') + '>' + n + '</option>';
    }).join('');
    return '<div class="pagination">'
      + '<span style="margin-right:auto;">共 <b>' + total + '</b> 条</span>'
      + '<span style="display:inline-flex;align-items:center;gap:5px;">每页显示 <select onchange="i2LibSizePS(+this.value)" style="height:26px;border:1px solid var(--line);border-radius:5px;padding:0 4px;font-size:12px;color:var(--ink);background:#fff;cursor:pointer;">' + opt + '</select> 条</span>'
      + '<span style="display:inline-flex;gap:4px;align-items:center;">' + nav + '</span>'
      + '<span class="pg-pages">' + page + ' / ' + pages + ' 页</span>'
      + '<span class="pg-jump">到第 <input id="i2LibJump" type="text" onkeydown="if(event.key===\'Enter\')i2LibJump()"> 页<button class="pg-ok" onclick="i2LibJump()">确定</button></span>'
      + '</div>';
  }
  function pager(total, size, page, cb) {
    var pages = Math.max(1, Math.ceil(total / size));
    if (pages <= 1) return '<div class="i2-pager"><span>共 <b>' + total + '</b> 条</span></div>';
    var h = '<div class="i2-pager"><span>共 <b>' + total + '</b> 条 · 每页 ' + size + ' 条</span><div class="grow">';
    h += '<span class="pg" onclick="' + cb + '(' + Math.max(1, page - 1) + ')">‹</span>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && i > 3 && i < pages - 1 && Math.abs(i - page) > 1) {
        if (i === 4) h += '<span class="pg" style="border:none;cursor:default;">…</span>';
        continue;
      }
      h += '<span class="pg' + (i === page ? ' on' : '') + '" onclick="' + cb + '(' + i + ')">' + i + '</span>';
    }
    h += '<span class="pg" onclick="' + cb + '(' + Math.min(pages, page + 1) + ')">›</span></div></div>';
    return h;
  }
  function setCrumb(pageId, html) {
    var pg = document.getElementById('page-' + pageId);
    if (!pg) return;
    var c = pg.querySelector('.topbar .crumb');
    if (c) c.innerHTML = html;
  }
  function slice(list, size, page) {
    var s = (page - 1) * size;
    return list.slice(s, s + size);
  }

  /* ============================================================
     ① 规则配置 · 按模板配置
     ============================================================ */
  function tplFiltered() {
    var q = S.tplQ.trim().toLowerCase();
    return I2.T31.filter(function (r) {
      if (S.tplScope && r[2] !== S.tplScope) return false;
      if (S.tplDim && r[1] !== S.tplDim) return false;
      if (q && (r[0] + r[4]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function renderTplCfg() {
    var box = $('cfgTplListView');
    if (!box) return;
    var list = tplFiltered();
    var rows = slice(list, S.tplSize, S.tplPage);
    var h = '';
    h += '<div class="i2-bar">'
      + '<div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input id="tplQ" placeholder="搜索模板名称 / 描述" value="' + esc(S.tplQ) + '" oninput="i2TplQ(this.value)"></div>'
      + '<span class="f-lab">关联范围</span><select onchange="i2TplScope(this.value)">'
      + ['全部', '表级', '字段级'].map(function (v) {
        return '<option' + ((S.tplScope || '全部') === v ? ' selected' : '') + '>' + v + '</option>';
      }).join('') + '</select>'
      + '<span class="f-lab">质量维度</span><select onchange="i2TplDim(this.value)">'
      + ['全部'].concat(I2.DIMS).map(function (v) {
        return '<option' + ((S.tplDim || '全部') === v ? ' selected' : '') + '>' + v + '</option>';
      }).join('') + '</select>'
      + '<div class="grow"><button class="btn-ghost" onclick="i2TplReset()">重置</button></div></div>';

    h += '<div class="i2-card"><div class="i2-card-h"><b>规则模板清单</b>'
      + '<span class="sub">共 ' + list.length + ' 个模板 · 选择模板后可为多张表配置监控规则</span>'
      + '<div class="grow"><span class="sub">按模板套用，统一质量基线</span></div></div>'
      + '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
      + '<colgroup><col style="width:26.4%"><col style="width:10.6%"><col style="width:10.6%"><col style="width:18.5%"><col style="width:16.7%"><col style="width:17.2%"></colgroup>'
      + '<thead><tr><th>模板名称</th><th>维度</th><th>关联范围</th><th>适用的数据范围</th><th>模板描述</th><th>操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td colspan="6"><div class="i2-empty"><h4>没有匹配的规则模板</h4><p>调整关联范围或质量维度筛选后再试</p><button class="btn-ghost" onclick="i2TplReset()">重置筛选</button></div></td></tr>';
    } else {
      rows.forEach(function (r, i) {
        var idx = (S.tplPage - 1) * S.tplSize + i;
        h += '<tr>'
          + '<td class="nm" title="' + esc(r[0]) + '">' + esc(r[0]) + '</td>'
          + '<td>' + dimTag(r[1]) + '</td>'
          + '<td><span class="i2-scope">' + r[2] + '</span></td>'
          + '<td title="' + esc(r[3]) + '">' + esc(r[3]) + '</td>'
          + '<td class="desc" title="' + esc(r[4]) + '"><span class="dl">' + esc(r[4]) + '</span></td>'
          + '<td><span class="i2-link" onclick="i2TplApply(' + idx + ')">配置监控规则</span></td>'
          + '</tr>';
      });
    }
    h += '</tbody></table></div>' + pager(list.length, S.tplSize, S.tplPage, 'i2TplPage') + '</div>';
    box.innerHTML = h;
  }
  window.i2TplQ = function (v) { S.tplQ = v; S.tplPage = 1; renderTplCfg(); var el = $('tplQ'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  window.i2TplScope = function (v) { S.tplScope = v === '全部' ? '' : v; S.tplPage = 1; renderTplCfg(); };
  window.i2TplDim = function (v) { S.tplDim = v === '全部' ? '' : v; S.tplPage = 1; renderTplCfg(); };
  window.i2TplReset = function () { S.tplQ = ''; S.tplScope = ''; S.tplDim = ''; S.tplPage = 1; renderTplCfg(); };
  window.i2TplPage = function (p) { S.tplPage = p; renderTplCfg(); };
  window.i2TplApply = function (i) {
    var r = I2.T31[i];
    NM.tplName = r[0];
    if (typeof toast === 'function') toast('已带入模板「' + r[0] + '」，确认监控对象后即可保存');
    i2NewMonitor('dwd_mes_work_order');
  };

  /* ============================================================
     ② 规则配置 · 按表配置（左树 + 表清单）
     ============================================================ */
  function srcOf(tbl) {
    var m = /^(?:prod_)?([a-z]+)\./.exec(tbl) || /^dwd_([a-z]+)_/.exec(tbl);
    return m ? m[1].toUpperCase() : 'OTHER';
  }
  function renderTblCfg() {
    var box = $('cfgTblListView');
    if (!box) return;
    var srcs = {};
    I2.TABLES.forEach(function (t) {
      var s = srcOf(t[2]);
      (srcs[s] = srcs[s] || []).push(t);
    });
    var srcKeys = Object.keys(srcs);
    var list = S.cfgSrc === '全部' ? I2.TABLES : (srcs[S.cfgSrc] || []);
    var h = '<div class="i2-wrap"><aside class="i2-side"><h5>数据源<span class="link" onclick="toast(\'数据源管理（示例）\')">管理</span></h5>';
    h += '<div class="i2-it' + (S.cfgSrc === '全部' ? ' on' : '') + '" onclick="i2CfgSrc(\'全部\')">全部数据源<b>' + I2.TABLES.length + '</b></div>';
    srcKeys.forEach(function (k) {
      h += '<div class="i2-it' + (S.cfgSrc === k ? ' on' : '') + '" onclick="i2CfgSrc(\'' + k + '\')"><span class="en">' + k + ' 库</span><b>' + srcs[k].length + '</b></div>';
    });
    h += '<div class="i2-div"></div><div class="i2-it" style="color:var(--ink-4);" onclick="toast(\'显示全部已接入表（示例）\')">全部已接入表<b>128</b></div></aside>';

    h += '<div class="i2-main"><div class="i2-bar">'
      + '<div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input placeholder="搜索表名 / 中文名 / 路径"></div>'
      + '<span class="f-lab">规则覆盖</span><select><option>全部</option><option>已配置规则</option><option>未配置规则</option></select>'
      + '<div class="grow"><button class="btn-query">查询</button><button class="btn-ghost">重置</button></div></div>';

    h += '<div class="i2-card"><div class="i2-card-h"><b>表清单</b><span class="sub">' + list.length + ' 张表 · 点击「规则管理」进入表质量详情</span></div>'
      + '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
      + '<colgroup><col style="width:18%"><col style="width:10%"><col style="width:19%"><col style="width:8%"><col style="width:7%"><col style="width:8%"><col style="width:7%"><col style="width:9%"><col style="width:14%"></colgroup>'
      + '<thead><tr><th>表名</th><th>描述</th><th>路径</th><th>启用规则数</th><th>总规则数</th><th>表责任人</th><th>存储量</th><th>表创建时间</th><th>操作</th></tr></thead><tbody>';
    list.forEach(function (t) {
      h += '<tr>'
        + '<td class="mono" title="' + esc(t[0]) + '">' + esc(t[0]) + '</td>'
        + '<td title="' + esc(t[1]) + '">' + esc(t[1]) + '</td>'
        + '<td class="mono" title="' + esc(t[2]) + '">' + esc(t[2]) + '</td>'
        + '<td><b style="color:var(--primary-active);font-family:var(--mono);">' + t[3] + '</b></td>'
        + '<td class="mono">' + t[4] + '</td>'
        + '<td>' + t[5] + '</td>'
        + '<td>' + t[6] + '</td>'
        + '<td class="mono">' + t[7] + '</td>'
        + '<td><div class="acts"><span class="i2-link" onclick="i2NewMonitor(\'' + t[0] + '\')">新建监控</span>'
        + '<span class="i2-link" onclick="i2OpenTableQ(\'' + t[0] + '\',\'rules\')">规则管理</span></div></td>'
        + '</tr>';
    });
    h += '</tbody></table></div>' + pager(list.length, 999, 1, 'i2Noop') + '</div></div></div>';
    box.innerHTML = h;
  }
  window.i2Noop = function () { };
  window.i2CfgSrc = function (k) { S.cfgSrc = k; renderTblCfg(); };

  /* ============================================================
     ③ 规则列表
     ============================================================ */
  function ruleFiltered() {
    var q = S.rlQ.trim().toLowerCase();
    return I2.RULES.filter(function (r) {
      if (S.ruleSrc !== '全部' && r[3].indexOf(S.ruleSrc.toLowerCase()) < 0) {
        var t = I2.TABLES.filter(function (x) { return x[0] === r[3]; })[0];
        if (!t || srcOf(t[2]) !== S.ruleSrc) return false;
      }
      if (S.rlImp && r[2] !== S.rlImp) return false;
      if (S.rlScope && r[4] !== S.rlScope) return false;
      if (S.rlLink && r[7] !== S.rlLink) return false;
      if (q && (r[0] + r[1] + r[3] + r[5]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function renderRuleList() {
    var box = $('ruleListView');
    if (!box) return;
    var list = ruleFiltered();
    var rows = slice(list, S.rlSize, S.rlPage);
    var selN = Object.keys(S.rlSel).filter(function (k) { return S.rlSel[k]; }).length;

    var h = '<div class="i2-wrap"><aside class="i2-side"><h5>数据源</h5>';
    h += '<div class="i2-it' + (S.ruleSrc === '全部' ? ' on' : '') + '" onclick="i2RuleSrc(\'全部\')">全部<b>' + I2.RULES.length + '</b></div>';
    var srcs = {};
    I2.RULES.forEach(function (r) {
      var t = I2.TABLES.filter(function (x) { return x[0] === r[3]; })[0];
      var s = t ? srcOf(t[2]) : 'OTHER';
      srcs[s] = (srcs[s] || 0) + 1;
    });
    Object.keys(srcs).forEach(function (k) {
      h += '<div class="i2-it' + (S.ruleSrc === k ? ' on' : '') + '" onclick="i2RuleSrc(\'' + k + '\')"><span class="en">' + k + '</span><b>' + srcs[k] + '</b></div>';
    });
    h += '</aside><div class="i2-main">';

    h += '<div class="i2-bar">'
      + '<div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input id="rlQ" placeholder="搜索规则名称 / ID / 表名" value="' + esc(S.rlQ) + '" oninput="i2RuleQ(this.value)"></div>'
      + '<span class="f-lab">重要程度</span><select onchange="i2RuleImp(this.value)">' + ['全部', '强规则', '弱规则'].map(function (v) { return '<option' + ((S.rlImp || '全部') === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>'
      + '<span class="f-lab">关联范围</span><select onchange="i2RuleScope(this.value)">' + ['全部', '表级', '字段级'].map(function (v) { return '<option' + ((S.rlScope || '全部') === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>'
      + '<span class="f-lab">监控关联</span><select onchange="i2RuleLink(this.value)">' + ['全部', '已关联', '未关联'].map(function (v) { return '<option' + ((S.rlLink || '全部') === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>'
      + '<div class="grow"><button class="btn-ghost" onclick="i2RuleReset()">重置</button></div></div>';

    h += '<div class="i2-card"><div class="i2-card-h"><b>规则清单</b><span class="sub">共 ' + list.length + ' 条规则</span>'
      + '<div class="grow"><button class="btn-ghost" onclick="i2Batch(\'link\')">关联质量监控</button><button class="btn-ghost" onclick="i2Batch(\'unlink\')">取消关联</button><button class="btn-query" onclick="i2Batch(\'del\')">批量删除</button></div></div>';
    if (selN) {
      h += '<div class="i2-batch"><span>已选 <b>' + selN + '</b> 条规则</span><span class="acts"><span class="i2-link" onclick="i2Batch(\'link\')">关联质量监控</span><span class="i2-link" onclick="i2Batch(\'unlink\')">取消关联</span><span class="i2-link" style="color:#B42318;" onclick="i2Batch(\'del\')">删除</span><span class="i2-link" onclick="i2ClearSel()">清空选择</span></span></div>';
    }
    h += '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
      + '<colgroup><col style="width:38px"><col style="width:9%"><col style="width:16%"><col style="width:14%"><col style="width:8%"><col style="width:12%"><col style="width:12%"><col style="width:15%"><col style="width:6%"></colgroup>'
      + '<thead><tr><th class="ck"><input type="checkbox" onclick="i2SelAll(this.checked)"></th><th>ID</th><th>规则名称</th><th>表名</th><th>重要程度</th><th>关联范围</th><th>规则模板</th><th>监控阈值</th><th>操作</th></tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td colspan="9"><div class="i2-empty"><h4>没有匹配的规则</h4><p>调整筛选条件或切换左侧数据源查看</p><button class="btn-ghost" onclick="i2RuleReset()">重置筛选</button></div></td></tr>';
    } else {
      rows.forEach(function (r) {
        h += '<tr>'
          + '<td class="ck"><input type="checkbox"' + (S.rlSel[r[0]] ? ' checked' : '') + ' onclick="i2SelOne(\'' + r[0] + '\',this.checked)"></td>'
          + '<td class="mono">' + r[0] + '</td>'
          + '<td class="nm" title="' + esc(r[1]) + '">' + esc(r[1]) + '</td>'
          + '<td class="mono" title="' + esc(r[3]) + '">' + esc(r[3]) + '</td>'
          + '<td>' + impTag(r[2]) + '</td>'
          + '<td><span class="i2-scope">' + r[4] + '</span></td>'
          + '<td title="' + esc(r[5]) + '">' + esc(r[5]) + '</td>'
          + '<td class="mono" title="' + esc(r[6]) + '">' + esc(r[6]) + '</td>'
          + '<td><div class="acts"><span class="i2-link" onclick="i2OpenTableQ(\'' + r[3] + '\',\'rules\')">查看</span>'
          + '<span class="i2-link" onclick="toast(\'编辑规则（示例）\')">编辑</span></div></td>'
          + '</tr>';
      });
    }
    h += '</tbody></table></div>' + pager(list.length, S.rlSize, S.rlPage, 'i2RulePage') + '</div></div></div>';
    box.innerHTML = h;
  }
  window.i2RuleSrc = function (k) { S.ruleSrc = k; S.rlPage = 1; renderRuleList(); };
  window.i2RuleQ = function (v) { S.rlQ = v; S.rlPage = 1; renderRuleList(); var el = $('rlQ'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  window.i2RuleImp = function (v) {
    S.rlImp = v === '全部' ? '' : v;
    S.rlImpFilter = v === '全部' ? '' : (v === '强规则' ? 'h' : 'l');
    S.rlPage = 1; renderRuleList();
  };
  window.i2RuleScope = function (v) { S.rlScope = v === '全部' ? '' : v; S.rlPage = 1; renderRuleList(); };
  window.i2RuleLink = function (v) { S.rlLink = v === '全部' ? '' : v; S.rlPage = 1; renderRuleList(); };
  window.i2RuleReset = function () { S.rlQ = ''; S.rlImp = ''; S.rlScope = ''; S.rlLink = ''; S.ruleSrc = '全部'; S.rlPage = 1; renderRuleList(); };
  window.i2RulePage = function (p) { S.rlPage = p; renderRuleList(); };
  window.i2SelOne = function (id, v) { S.rlSel[id] = v; renderRuleList(); };
  window.i2SelAll = function (v) { slice(ruleFiltered(), S.rlSize, S.rlPage).forEach(function (r) { S.rlSel[r[0]] = v; }); renderRuleList(); };
  window.i2ClearSel = function () { S.rlSel = {}; renderRuleList(); };
  window.i2Batch = function (act) {
    var n = Object.keys(S.rlSel).filter(function (k) { return S.rlSel[k]; }).length;
    if (!n) { toast('请先勾选规则'); return; }
    var txt = { link: '关联质量监控', unlink: '取消关联', del: '删除' }[act];
    toast('已对 ' + n + ' 条规则执行「' + txt + '」（示例）');
    if (act !== 'link') { S.rlSel = {}; renderRuleList(); }
  };

  /* ============================================================
     ④ 规则模板库（系统级模板 / 自定义模板）
     ============================================================ */
  function libFiltered() {
    var q = S.libQ.trim().toLowerCase();
    if (S.libTab === 'cus') {
      return S.cusTpls.filter(function (t) {
        if (S.libCat !== '全部' && t.cat !== S.libCat) return false;
        if (S.libDim !== '全部' && t.dim !== S.libDim) return false;
        if (q && (t.name + t.desc + t.scope).toLowerCase().indexOf(q) < 0) return false;
        return true;
      });
    }
    return I2.T90.filter(function (r) {
      if (S.libDim !== '全部' && r[1] !== S.libDim) return false;
      if (q && (r[0] + r[4]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  window.i2LibSrc = function (k) { S.libTab = (k === 'c' ? 'cus' : 'sys'); S.libPage = 1; renderTplLib(); };
  function libFolderIc() {
    return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none"><path d="M1.8 4.4c0-.8.6-1.4 1.4-1.4h2.6l1.3 1.6h5.1c.8 0 1.4.6 1.4 1.4v5.6c0 .8-.6 1.4-1.4 1.4H3.2c-.8 0-1.4-.6-1.4-1.4V4.4Z" fill="#F6D69B" stroke="#E2A445" stroke-width="1.1" stroke-linejoin="round"></path></svg>';
  }
  function renderTplLib() {
    var side = $('tplLibSide'), main = $('tplLibMain');
    if (!main) return;
    var counts = { '全部': I2.T90.length + S.cusTpls.length };
    I2.DIMS.forEach(function (d) { counts[d] = 0; });
    I2.T90.forEach(function (r) { counts[r[1]] = (counts[r[1]] || 0) + 1; });
    S.cusTpls.forEach(function (t) { counts[t.dim] = (counts[t.dim] || 0) + 1; });

    /* ---------- 左栏：质量维度 ---------- */
    var sh = '<h5>质量维度</h5>';
    ['全部'].concat(I2.DIMS).forEach(function (d) {
      sh += '<div class="i2-it' + (S.libDim === d ? ' on' : '') + '" onclick="i2LibDim(\'' + d + '\')">' + d
        + '<b>' + (counts[d] || 0) + '</b></div>';
    });

    /* ---------- 左栏：自定义模板类目 ---------- */
    sh += '<div class="s109-div"></div>'
      + '<div class="s109-cath"><span>自定义模板类目</span>'
      + '<i class="s109-i" title="自定义模板类目由业务老师维护，用于归集本域自建的规则模板">i</i>'
      + '<span class="s109-catx">'
      + '<span class="s109-x" title="新建文件夹 / 新建规则模板" onclick="i2CatMenu(event)">＋</span>'
      + '<span class="s109-x" title="刷新类目" onclick="i2CatRefresh()">↻</span>'
      + '</span></div>'
      + '<div class="s109-catq"><input id="libQ" placeholder="请输入规则名称" value="' + esc(S.libQ) + '" oninput="i2LibQ(this.value)"></div>'
      + '<div class="s109-tree' + (S.libTab === 'cus' && S.libCat === '全部' ? ' on' : '') + '" onclick="i2CatPick(\'全部\')" ondragover="i2TplDragOver(event)" ondragleave="i2TplDragLeave(event)" ondrop="i2TplDrop(event,\'全部\')">' + libFolderIc() + '<span>全部</span><b>' + S.cusTpls.length + '</b></div>';
    (function renderCatTree(pid, depth, seen) {
      S.cusCats.filter(function (c) { return (c.parent || '全部') === pid && seen.indexOf(c.id) < 0; }).forEach(function (c) {
        var n = S.cusTpls.filter(function (t) { return t.cat === c.id; }).length;
        sh += '<div class="s109-tree s109-tree-c' + (S.libTab === 'cus' && S.libCat === c.id ? ' on' : '') + '" style="padding-left:' + (24 + depth * 16) + 'px" onclick="i2CatPick(\'' + esc(c.id) + '\')" ondragover="i2TplDragOver(event)" ondragleave="i2TplDragLeave(event)" ondrop="i2TplDrop(event,\'' + esc(c.id) + '\')" title="' + esc(c.desc || c.name) + ' · 拖入可移动模板">' + libFolderIc() + '<span>' + esc(c.name) + '</span><b>' + n + '</b></div>';
        renderCatTree(c.id, depth + 1, seen.concat([c.id]));
      });
    })('全部', 0, []);
    side.innerHTML = sh;

    /* ---------- 右栏：标题 / 口径 / 系统模板表 ---------- */
    var list = libFiltered();
    var rows = slice(list, S.libSize, S.libPage);
    var head = S.libTab === 'cus' ? '自定义模板' : (S.libDim === '全部' ? '全部' : S.libDim);
    var h = '<div class="s109-h"><h3>' + esc(head) + '</h3>'
      + '<span class="s109-rf" title="刷新" onclick="renderTplLib()">↻</span></div>'
      + '<div class="s109-meta">'
      + '<span>维度类型：<b>' + (S.libTab === 'cus' ? '业务自定义' : '系统维度') + '</b></span>'
      + '<span>关联模板数：<b>' + (S.libTab === 'cus' ? S.cusTpls.length : I2.T90.length) + '</b></span>'
      + '<span>关联规则数：<b>' + (S.libTab === 'cus' ? S.cusTpls.reduce(function (n, t) { return n + t.rules.length; }, 0) : 26) + '</b></span>'
      + '</div>'
      + '<div class="i2-card s109-card">'
      + '<div class="s109-tabs">'
      + '<span class="s109-t' + (S.libTab === 'sys' ? ' on' : '') + '" onclick="i2LibTab(\'sys\')">系统模板<i>' + I2.T90.length + '</i></span>'
      + '<span class="s109-t' + (S.libTab === 'cus' ? ' on' : '') + '" onclick="i2LibTab(\'cus\')">自定义模板<i>' + S.cusTpls.length + '</i></span>'
      + '</div>';

    if (S.libTab === 'cus') {
      if (!list.length) {
        h += '<div class="i2-empty"><div class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 5.5h16M4 12h16M4 18.5h9"></path></svg></div>'
          + '<h4>暂无自定义模板</h4><p>' + (S.libCat !== '全部' ? '该类目下暂无模板，可新建规则模板归入此类目' : '自定义模板由业务老师按本域口径自建，可复制系统模板后调整阈值与 SQL') + '</p>'
          + '<button class="btn-query" onclick="i2CatNew(\'tpl\')">＋ 新建规则模板</button></div>';
      } else {
        h += '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
          + '<colgroup><col style="width:17%"><col style="width:8%"><col style="width:9%"><col style="width:14%"><col style="width:9%"><col style="width:9%"><col style="width:18%"><col style="width:16%"></colgroup>'
          + '<thead><tr><th>模板名称</th><th>维度</th><th>关联范围</th><th>模板描述</th><th>重要程度</th><th>阈值</th><th>SQL</th><th class="i2-opcol">操作</th></tr></thead><tbody>';
        rows.forEach(function (t) {
          var r0 = (t.rules && t.rules[0]) || {};
          h += '<tr draggable="true" title="拖动到左侧文件夹可移动" ondragstart="i2TplDrag(event,\'' + esc(t.id) + '\')"><td class="nm lk" title="点击查看模板详情" onclick="i2CusTplDetail(\'' + esc(t.id) + '\')">' + esc(t.name) + '</td>'
            + '<td>' + dimTag(t.dim) + '</td><td><span class="i2-scope">' + esc(t.scope) + '</span></td>'
            + '<td class="desc" title="' + esc(t.desc) + '"><span class="dl">' + esc(t.desc) + '</span></td>'
            + '<td>' + (r0.imp ? impTag(r0.imp) : '—') + '</td>'
            + '<td>' + esc(r0.thr || '—') + '</td>'
            + '<td class="desc" title="' + esc(r0.sql || '—') + '"><span class="dl">' + esc(r0.sql || '—') + '</span></td>'
            + '<td class="i2-opcol"><button class="dgd-btn cancel" style="height:24px;padding:0 8px;font-size:11px;white-space:nowrap;" onclick="i2TplOpenDlg(\'tpl\',\'' + esc(t.id) + '\')">编辑</button>'
            + '<button class="dgd-btn cancel" style="height:24px;padding:0 8px;font-size:11px;white-space:nowrap;margin-left:4px;" onclick="i2TplDel(\'' + esc(t.id) + '\')">删除</button></td></tr>';
        });
        h += '</tbody></table></div>' + libPager(list.length, S.libSize, S.libPage);
      }
    } else {
      h += '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
        + '<colgroup><col style="width:34%"><col style="width:11%"><col style="width:11%"><col style="width:8%"><col style="width:36%"></colgroup>'
        + '<thead><tr><th>模板名称</th><th>维度</th><th>关联范围</th><th>规则数</th><th>模板描述</th></tr></thead><tbody>';
      if (!rows.length) {
        h += '<tr><td colspan="5"><div class="i2-empty"><h4>没有匹配的模板</h4><p>试试更换质量维度或清空搜索关键词</p><button class="btn-ghost" onclick="i2LibReset()">重置</button></div></td></tr>';
      } else {
        rows.forEach(function (r) {
          h += '<tr><td class="nm lk" title="点击配置监控：' + esc(r[0]) + '" onclick="i2TplFromLib(\'' + esc(r[0]) + '\')">' + esc(r[0]) + '</td>'
            + '<td>' + dimTag(r[1]) + '</td>'
            + '<td><span class="i2-scope">' + r[2] + '</span></td>'
            + '<td class="mono">' + r[3] + '</td>'
            + '<td class="desc" title="' + esc(r[4]) + '"><span class="dl">' + esc(r[4]) + '</span></td></tr>';
        });
      }
      h += '</tbody></table></div>' + libPager(list.length, S.libSize, S.libPage);
    }
    h += '</div>';
    main.innerHTML = h;
  }
  window.i2LibDim = function (d) { S.libDim = d; S.libPage = 1; renderTplLib(); };
  window.i2LibTab = function (t) { S.libTab = t; S.libSrc = (t === 'cus' ? 'c' : 's'); S.libPage = 1; renderTplLib(); };
  window.i2LibQ = function (v) {
    S.libQ = v; S.libPage = 1; renderTplLib();
    var el = $('libQ');
    if (el) { try { el.focus(); el.setSelectionRange(v.length, v.length); } catch (e) {} }
  };
  window.i2LibPage = function (p) { S.libPage = p; renderTplLib(); };
  window.i2LibSizePS = function (n) { S.libSize = +n || 10; S.libPage = 1; renderTplLib(); };
  window.i2LibJump = function () {
    var el = document.getElementById('i2LibJump');
    var v = +((el && el.value) || 0);
    var pages = Math.max(1, Math.ceil(libFiltered().length / S.libSize));
    if (v >= 1 && v <= pages) { S.libPage = v; renderTplLib(); }
    else { toast('页码超出范围（1–' + pages + '）'); }
  };
  window.i2LibReset = function () { S.libQ = ''; S.libDim = '全部'; S.libTab = 'sys'; S.libPage = 1; renderTplLib(); };
  window.i2CatPick = function (id) {
    S.libCat = id || '全部'; S.libTab = 'cus'; S.libPage = 1; renderTplLib();
    var c = S.cusCats.filter(function (x) { return x.id === S.libCat; })[0];
    toast('当前类目：' + (c ? c.name : '全部'));
  };
  window.i2CatRefresh = function () {
    renderTplLib();
    toast('类目已刷新 · 共 ' + S.cusCats.length + ' 个自定义类目 / ' + S.cusTpls.length + ' 个规则模板');
  };
  window.i2TplDrag = function (e, id) { if (e.dataTransfer) { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; } };
  window.i2TplDragOver = function (e) { if (e.preventDefault) e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; e.currentTarget.classList.add('dragover'); };
  window.i2TplDragLeave = function (e) { e.currentTarget.classList.remove('dragover'); };
  window.i2TplDrop = function (e, cat) {
    if (e.preventDefault) e.preventDefault(); e.currentTarget.classList.remove('dragover');
    var id = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '';
    var t = S.cusTpls.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    t.cat = cat; S.libCat = cat; S.libTab = 'cus'; S.libPage = 1; renderTplLib();
    var cn = cat === '全部' ? '全部' : ((S.cusCats.filter(function (c) { return c.id === cat; })[0] || {}).name || cat);
    toast('已把「' + t.name + '」移动到「' + cn + '」');
  };
  var _catClosedAt = 0;
  window.s109CloseMenu = function () {
    var m = $('s109CatMenu');
    if (m) { m.parentNode.removeChild(m); _catClosedAt = Date.now(); }
  };
  window.i2CatMenu = function (ev) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    if (Date.now() - _catClosedAt < 260) return;
    if ($('s109CatMenu')) { window.s109CloseMenu(); return; }
    var t = ev ? (ev.currentTarget || ev.target) : null;
    if (!t || !t.getBoundingClientRect) return;
    var r = t.getBoundingClientRect();
    var m = document.createElement('div');
    m.id = 's109CatMenu'; m.className = 's109-menu';
    m.style.left = Math.round(r.left - 8) + 'px';
    m.style.top = Math.round(r.bottom + 6) + 'px';
    m.innerHTML = '<div onclick="i2CatNew(\'folder\')">' + libFolderIc() + '新建文件夹</div>'
      + '<div onclick="i2CatNew(\'tpl\')"><svg width="13" height="13" viewBox="0 0 16 16" fill="none"><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2" fill="#E8F1EE" stroke="#7FB8AC" stroke-width="1.1"></rect><path d="M8 5.6v4.8M5.6 8h4.8" stroke="#3E9A8C" stroke-width="1.2" stroke-linecap="round"></path></svg>新建规则模板</div>';
    document.body.appendChild(m);
    setTimeout(function () {
      document.addEventListener('click', function closeCatMenuOutside(e) {
        var mm = $('s109CatMenu');
        if (!mm) { document.removeEventListener('click', closeCatMenuOutside); return; }
        if (mm.contains(e.target)) return;
        mm.parentNode.removeChild(mm); _catClosedAt = Date.now();
        document.removeEventListener('click', closeCatMenuOutside);
      });
    }, 0);
  };
  window.i2CatNew = function (k) {
    window.s109CloseMenu();
    i2TplOpenDlg(k === 'tpl' ? 'tpl' : 'folder');
  };
  function i2TplCatOpts(sel) {
    var h = '<option value="全部"' + (sel === '全部' ? ' selected' : '') + '>全部（默认文件夹）</option>';
    S.cusCats.forEach(function (c) {
      h += '<option value="' + esc(c.id) + '"' + (sel === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    });
    return h;
  }
  function i2TplDimOpts(sel) {
    return ['全部'].concat(I2.DIMS).map(function (d) {
      return '<option' + (sel === d ? ' selected' : '') + '>' + esc(d) + '</option>';
    }).join('');
  }
  function i2TplRuleRow(r) {
    r = r || { name: '', field: '', thr: '', imp: '强规则', sql: '' };
    return '<div class="i2dlg-rule">'
      + '<input class="rn" id="i2RuleN" placeholder="规则名称" value="' + esc(r.name) + '">'
      + '<input class="rf" id="i2RuleF" placeholder="校验字段" value="' + esc(r.field) + '">'
      + '<input class="rt" id="i2RuleT" placeholder="阈值，如 ≥99%" value="' + esc(r.thr) + '">'
      + '<select class="ri" id="i2RuleI"><option' + (r.imp === '强规则' ? ' selected' : '') + '>强规则</option><option' + (r.imp === '弱规则' ? ' selected' : '') + '>弱规则</option></select>'
      + '<input class="rs" id="i2RuleS" placeholder="SQL 条件（可选）" value="' + esc(r.sql) + '">'
      + '</div>';
  }
  window.i2TplOpenDlg = function (kind, pre) {
    if (typeof pre === 'string') { pre = S.cusTpls.filter(function (x) { return x.id === pre; })[0]; }
    var old = $('i2TplMask'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'i2TplMask'; m.className = 'ig-mask';
    var h = '<div class="ig-modal" style="width:' + (kind === 'tpl' ? '720' : '520') + 'px"><div class="ig-mhd"><b>'
      + (kind === 'tpl' ? (pre ? '编辑规则模板' : '新建规则模板') : '新建文件夹') + '</b><span class="ig-x" title="关闭" onclick="i2TplClose()">×</span></div><div class="ig-form">';
    if (kind === 'folder') {
      h += '<div class="fr"><label>文件夹名称 <i>*</i></label><div class="fw"><input id="i2FolderName" placeholder="如 制造域-工单类"></div></div>'
        + '<div class="fr"><label>上级文件夹</label><div class="fw"><select id="i2FolderParent">' + i2TplCatOpts((pre && pre.parent) || '全部') + '</select></div></div>'
        + '<div class="fr"><label>说明</label><div class="fw"><textarea id="i2FolderDesc" rows="2" placeholder="该文件夹的用途说明（可选）"></textarea></div></div>';
    } else {
      var t = pre || {};
      h += '<div class="fr"><label>模板名称 <i>*</i></label><div class="fw"><input id="i2TplName" placeholder="如 工单必填完整性模板" value="' + esc(t.name || '') + '"></div></div>'
        + '<div class="fr"><label>所属文件夹</label><div class="fw"><select id="i2TplCat">' + i2TplCatOpts(t.cat || '全部') + '</select></div></div>'
        + '<div class="fr"><label>质量维度 <i>*</i></label><div class="fw"><select id="i2TplDim">' + i2TplDimOpts(t.dim || '完整性') + '</select></div></div>'
        + '<div class="fr"><label>关联范围 <i>*</i></label><div class="fw"><select id="i2TplScope">'
        + ['表级', '字段级'].map(function (_s) { return '<option' + (_s === (t.scope || '表级') ? ' selected' : '') + '>' + _s + '</option>'; }).join('')
        + '</select></div></div>'
        + '<div class="fr"><label>模板描述</label><div class="fw"><textarea id="i2TplDesc" rows="2" placeholder="说明该模板的适用场景">' + esc(t.desc || '') + '</textarea></div></div>'
        + '<div class="fr"><label>规则配置</label><div class="fw"><div class="i2dlg-rules" id="i2TplRules">'
        + i2TplRuleRow((t.rules && t.rules[0]) || null)
        + '</div></div>';
    }
    h += '</div><div class="ig-mft"><span class="ig-merr" id="i2TplErr" style="margin-right:auto;"></span><button class="dgd-btn cancel" onclick="i2TplClose()">取消</button><button class="dgd-btn ok" onclick="i2TplSave(\'' + kind + '\',' + (pre && pre.id ? '\'' + esc(pre.id) + '\'' : 'null') + ')">'
      + '确定</button></div>'
      + '<div class="ig-note" style="padding-top:8px;">'
      + (kind === 'tpl' ? '一个模板仅配置一条规则；关联范围与列表展示保持一致。' : '自定义类目由业务老师维护，用于归集本域自建的规则模板。')
      + '</div></div>';
    m.innerHTML = h; document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) i2TplClose(); });
  };
  window.i2TplClose = function () { var m = $('i2TplMask'); if (m) m.remove(); };
  window.i2TplSave = function (kind, editId) {
    var err = $('i2TplErr'); if (err) err.textContent = '';
    if (kind === 'folder') {
      var n = ($('i2FolderName').value || '').trim();
      if (!n) { err.textContent = '请填写文件夹名称'; return; }
      var id = 'cat-' + (S.cusCats.length + 1);
      S.cusCats.push({ id: id, name: n, parent: $('i2FolderParent').value, desc: ($('i2FolderDesc').value || '').trim() });
      S.libCat = id; S.libTab = 'cus'; S.libPage = 1; i2TplClose(); renderTplLib();
      toast('已新建文件夹：' + n); return;
    }
    var nm = ($('i2TplName').value || '').trim();
    if (!nm) { err.textContent = '请填写模板名称'; return; }
    var rule = { name: ($('i2RuleN').value || '').trim(), field: ($('i2RuleF').value || '').trim(),
      thr: ($('i2RuleT').value || '').trim(), imp: $('i2RuleI').value,
      sql: ($('i2RuleS').value || '').trim() };
    if (!rule.name) { err.textContent = '请填写规则名称'; return; }
    var oldT = editId ? S.cusTpls.filter(function (x) { return x.id === editId; })[0] : null;
    if (oldT) {
      oldT.name = nm; oldT.cat = $('i2TplCat').value; oldT.dim = $('i2TplDim').value;
      oldT.scope = $('i2TplScope') ? $('i2TplScope').value : '表级';
      oldT.desc = ($('i2TplDesc').value || '').trim(); oldT.rules = [rule];
      S.libCat = oldT.cat; S.libTab = 'cus'; S.libPage = 1; i2TplClose(); renderTplLib();
      toast('已编辑规则模板：' + nm); return;
    }
    var t = { id: 'ctpl-' + (S.cusTpls.length + 1), name: nm, cat: $('i2TplCat').value,
      dim: $('i2TplDim').value, scope: $('i2TplScope') ? $('i2TplScope').value : '表级',
      desc: ($('i2TplDesc').value || '').trim(), rules: [rule], created: '2026-11-25' };
    S.cusTpls.push(t); S.libCat = t.cat; S.libTab = 'cus'; S.libPage = 1; i2TplClose(); renderTplLib();
    toast('已新建规则模板：' + nm);
  };
  window.i2CusTplDetail = function (id) {
    var t = S.cusTpls.filter(function (x) { return x.id === id; })[0]; if (!t) return;
    var old = $('i2TplMask'); if (old) old.remove();
    var m = document.createElement('div'); m.id = 'i2TplMask'; m.className = 'ig-mask';
    var h = '<div class="ig-modal" style="width:760px"><div class="ig-mhd"><b>' + esc(t.name)
      + '</b><span class="ig-x" title="关闭" onclick="i2TplClose()">×</span></div>'
      + '<div class="ig-form" style="margin-top:10px;">'
      + '<div class="s109-meta" style="padding:0 0 8px;"><span>维度：<b>' + esc(t.dim) + '</b></span><span>关联范围：<b>' + esc(t.scope)
      + '</b></span><span>规则数：<b>1</b></span><span>创建日期：<b>' + esc(t.created || '—') + '</b></span></div>'
      + '<div style="font-size:11.5px;color:var(--ink-3);">' + esc(t.desc || '—') + '</div>'
      + '<div class="i2-tblwrap" style="margin-top:10px;"><table class="i2-tbl"><thead><tr><th>规则名称</th><th>校验字段</th><th>阈值</th><th>重要程度</th><th>SQL 条件</th></tr></thead><tbody>';
    t.rules.forEach(function (r) {
      h += '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.field || '—') + '</td><td>' + esc(r.thr || '—')
        + '</td><td>' + impTag(r.imp) + '</td><td class="desc" title="' + esc(r.sql || '—') + '"><span class="dl">' + (r.sql ? esc(r.sql) : '—') + '</span></td></tr>';
    });
    h += '</tbody></table></div></div>'
      + '<div class="ig-mft"><button class="dgd-btn ok" onclick="i2TplOpenDlg(\'tpl\',\'' + esc(t.id) + '\')">编辑模板</button>'
      + '<button class="dgd-btn cancel" onclick="i2TplDel(\'' + esc(t.id) + '\')">删除模板</button></div></div>';
    m.innerHTML = h; document.body.appendChild(m);
  };
  window.i2TplDel = function (id) {
    S.cusTpls = S.cusTpls.filter(function (x) { return x.id !== id; });
    i2TplClose(); renderTplLib(); toast('已删除规则模板');
  };
  window.i2TplFromLib = function (name) {
    showPage('tablecfg');
    var el = document.querySelector('#cfgModeBar .ob-tf:nth-child(2)');
    if (el && typeof window.cfgMode === 'function') window.cfgMode(el, 'tpl');
    toast('已跳转「按模板配置」，模板：' + name);
  };

  /* ============================================================
     ⑤ 表质量详情（规则管理 / 质量监控 / 质量报告）
     ============================================================ */
  function tblMetaOf(en) {
    return I2.TABLES.filter(function (t) { return t[0] === en; })[0] || [en, '—', '—', 0, 0, '—', '—', '—'];
  }
  function rulesOf(en) { return I2.RULES.filter(function (r) { return r[3] === en; }); }

  window.i2OpenTableQ = function (en, tab) {
    S.tqTbl = en; S.tqTab = tab || 'rules'; S.tqLink = 'all'; S.tqSel = {};
    if (typeof showPage === 'function') showPage('tableq');
    renderTableQ();
  };
  window.i2TqTab = function (t) { S.tqTab = t; renderTableQ(); };
  window.i2TqLink = function (v) { S.tqLink = v; S.tqSel = {}; renderTableQ(); };
  window.i2TqSel = function (id, v) { S.tqSel[id] = v; renderTableQ(); };
  window.i2TqSelAll = function (v) {
    rulesOf(S.tqTbl).forEach(function (r) { S.tqSel[r[0]] = v; });
    renderTableQ();
  };
  window.i2TqBatch = function (act) {
    var n = Object.keys(S.tqSel).filter(function (k) { return S.tqSel[k]; }).length;
    if (!n) { toast('请先勾选规则'); return; }
    toast('已对 ' + n + ' 条规则执行「' + ({ link: '关联质量监控', unlink: '取消关联', del: '删除' }[act]) + '」（示例）');
    S.tqSel = {}; renderTableQ();
  };

  function renderTableQ() {
    var box = $('tqView');
    if (!box) return;
    var t = tblMetaOf(S.tqTbl);
    var rs = rulesOf(S.tqTbl);
    var linked = rs.filter(function (r) { return r[7] === '已关联'; });
    var unlinked = rs.filter(function (r) { return r[7] !== '已关联'; });
    var shown = S.tqLink === 'linked' ? linked : S.tqLink === 'unlinked' ? unlinked : rs;
    var selN = Object.keys(S.tqSel).filter(function (k) { return S.tqSel[k]; }).length;
    var mon = MONITORS.filter(function (m) { return m.tbl === S.tqTbl; });

    setCrumb('tableq', '<a onclick="showPage(\'list\')">数据质量</a> <span style="color:var(--ink-4);">/</span> '
      + '<a onclick="showPage(\'tablecfg\');i2CfgSrc(\'全部\')">规则配置</a> <span style="color:var(--ink-4);">/</span> '
      + '<a onclick="showPage(\'tablecfg\')">按表配置</a> <span style="color:var(--ink-4);">/</span> <b>表质量详情</b>');
    var h = '<div class="i2-card" style="margin-bottom:12px;"><div class="i2-card-h" style="border-bottom:none;padding:14px;">'
      + '<div><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<b style="font-size:15.5px;">' + esc(t[0]) + '</b>'
      + '<span class="i2-scope">' + esc(t[1]) + '</span>'
      + '<span class="i2-scope">' + esc(t[7]) + ' 建表</span>'
      + '<span class="i2-scope">' + esc(t[6]) + '</span></div>'
      + '<div style="font-size:12px;color:var(--ink-4);margin-top:6px;">路径 ' + esc(t[2]) + ' · 表责任人 ' + t[5] + ' · 规则 ' + t[4] + ' 条（启用 ' + t[3] + '）</div></div>'
      + '<div class="grow"><button class="btn-ghost" onclick="i2TqTab(\'report\')">查看质量报告</button>'
      + '<button class="btn-query" onclick="i2NewMonitor(\'' + esc(t[0]) + '\')">＋ 新建质量监控</button></div></div></div>';

    h += '<div class="i2-tabs">'
      + '<div class="it' + (S.tqTab === 'rules' ? ' on' : '') + '" onclick="i2TqTab(\'rules\')">规则管理<span class="c">' + rs.length + '</span></div>'
      + '<div class="it' + (S.tqTab === 'monitor' ? ' on' : '') + '" onclick="i2TqTab(\'monitor\')">质量监控<span class="c">' + mon.length + '</span></div>'
      + '<div class="it' + (S.tqTab === 'report' ? ' on' : '') + '" onclick="i2TqTab(\'report\')">质量报告</div>'
      + '</div>';

    if (S.tqTab === 'rules') {
      h += '<div class="i2-wrap"><aside class="i2-side"><h5>规则范围</h5>'
        + '<div class="i2-it' + (S.tqLink === 'all' ? ' on' : '') + '" onclick="i2TqLink(\'all\')">全部规则<b>' + rs.length + '</b></div>'
        + '<div class="i2-it' + (S.tqLink === 'linked' ? ' on' : '') + '" onclick="i2TqLink(\'linked\')">已关联质量监控的规则<b>' + linked.length + '</b></div>'
        + '<div class="i2-it' + (S.tqLink === 'unlinked' ? ' on' : '') + '" onclick="i2TqLink(\'unlinked\')">未关联质量监控的规则<b>' + unlinked.length + '</b></div>'
        + '<div class="i2-div"></div><div class="i2-it" style="cursor:default;color:var(--ink-4);">规则模板引用<b>' + rs.length + '</b></div></aside>';

      h += '<div class="i2-main"><div class="i2-bar">'
        + '<div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg><input placeholder="搜索规则名称 / ID"></div>'
        + '<span class="f-lab">重要程度</span><select><option>全部</option><option>高</option><option>中</option><option>低</option></select>'
        + '<div class="grow"><button class="btn-ghost" onclick="i2TqBatch(\'link\')">关联质量监控</button>'
        + '<button class="btn-query" onclick="i2NewMonitor(\'' + esc(t[0]) + '\')">＋ 新建质量监控</button></div></div>';

      h += '<div class="i2-card"><div class="i2-card-h"><b>规则清单</b><span class="sub">' + shown.length + ' 条</span></div>';
      if (selN) {
        h += '<div class="i2-batch"><span>已选 <b>' + selN + '</b> 条</span><span class="acts">'
          + '<span class="i2-link" onclick="i2TqBatch(\'link\')">关联质量监控</span>'
          + '<span class="i2-link" onclick="i2TqBatch(\'unlink\')">取消关联</span>'
          + '<span class="i2-link" style="color:#B42318;" onclick="i2TqBatch(\'del\')">删除</span></span></div>';
      }
      if (!shown.length) {
        h += '<div class="i2-empty"><div class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="3.5" y="4.5" width="17" height="15.5" rx="2.5"></rect><path d="M3.5 9.5h17M8 14h8"></path></svg></div>'
          + '<h4>该表暂' + (S.tqLink === 'unlinked' ? '无未关联监控的规则' : '未配置规则') + '</h4>'
          + '<p>可从规则模板库引用模板快速生成规则，或手动新建业务规则；规则生成后可一键关联质量监控</p>'
          + '<div style="display:flex;gap:10px;justify-content:center;"><button class="btn-ghost" onclick="showPage(\'templates\')">从模板库引用</button>'
          + '<button class="btn-query" onclick="toast(\'新建业务规则（示例）\')">＋ 新建规则</button></div></div>';
      } else {
        h += '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
          + '<colgroup><col style="width:38px"><col style="width:12%"><col style="width:20%"><col style="width:8%"><col style="width:8%"><col style="width:16%"><col style="width:12%"><col style="width:9%"><col style="width:9%"></colgroup>'
          + '<thead><tr><th class="ck"><input type="checkbox" onclick="i2TqSelAll(this.checked)"></th><th>ID</th><th>规则名称</th><th>重要程度</th><th>关联范围</th><th>规则模板</th><th>监控阈值</th><th>质量监控</th><th>操作</th></tr></thead><tbody>';
        shown.forEach(function (r) {
          h += '<tr><td class="ck"><input type="checkbox"' + (S.tqSel[r[0]] ? ' checked' : '') + ' onclick="i2TqSel(\'' + r[0] + '\',' + 'this.checked)"></td>'
            + '<td class="mono">' + r[0] + '</td>'
            + '<td class="nm">' + esc(r[1]) + '</td>'
            + '<td>' + impTag(r[2]) + '</td>'
            + '<td><span class="i2-scope">' + r[4] + '</span></td>'
            + '<td title="' + esc(r[5]) + '">' + esc(r[5]) + '</td>'
            + '<td class="mono">' + esc(r[6]) + '</td>'
            + '<td>' + (r[7] === '已关联' ? '<span class="i2-ok">已关联</span>' : '<span style="color:var(--ink-4);">未关联</span>') + '</td>'
            + '<td><div class="acts"><span class="i2-link" onclick="toast(\'编辑规则（示例）\')">编辑</span>'
            + '<span class="i2-link" onclick="toast(\'规则 SQL 预览（示例）\')">SQL</span></div></td></tr>';
        });
        h += '</tbody></table></div>';
      }
      h += '</div></div></div>';
    } else if (S.tqTab === 'monitor') {
      h += '<div class="i2-card"><div class="i2-card-h"><b>质量监控</b><span class="sub">共 ' + mon.length + ' 个监控任务</span>'
        + '<div class="grow"><button class="btn-query" onclick="i2NewMonitor(\'' + esc(t[0]) + '\')">＋ 新建质量监控</button></div></div>';
      if (!mon.length) {
        h += '<div class="i2-empty"><div class="ic"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="8"></circle><path d="M12 7.5V12l3 2"></path></svg></div>'
          + '<h4>该表还没有质量监控</h4><p>把已配置的规则组合成监控任务，按调度周期自动执行，异常进入告警并生成工单</p>'
          + '<button class="btn-query" onclick="i2NewMonitor(\'' + esc(t[0]) + '\')">＋ 新建质量监控</button></div>';
      } else {
        h += '<div class="i2-tblwrap"><table class="i2-tbl" style="table-layout:fixed;">'
          + '<colgroup><col style="width:25.4%"><col style="width:13.6%"><col style="width:9.7%"><col style="width:9.7%"><col style="width:15.6%"><col style="width:11.7%"><col style="width:14.3%"></colgroup>'
          + '<thead><tr><th>监控名称</th><th>调度周期</th><th>关联规则</th><th>状态</th><th>最近执行</th><th>近 7 天通过率</th><th>操作</th></tr></thead><tbody>';
        mon.forEach(function (m) {
          h += '<tr><td class="nm">' + esc(m.name) + '</td><td>' + m.freq + '</td><td class="mono">' + m.rules + ' 条</td>'
            + '<td>' + (m.st === '运行中' ? '<span class="i2-ok">运行中</span>' : '<span style="color:var(--ink-4);">已暂停</span>') + '</td>'
            + '<td class="mono">' + m.last + '</td><td class="mono">96.4%</td>'
            + '<td><div class="acts"><span class="i2-link" onclick="toast(\'编辑质量监控（示例）\')">编辑</span>'
            + '<span class="i2-link" onclick="toast(\'立即执行（示例）\')">运行</span></div></td></tr>';
        });
        h += '</tbody></table></div>';
      }
      h += '</div>';
    } else {
      h += renderReport(t, rs);
    }
    box.innerHTML = h;
  }

  function renderReport(t, rs) {
    var dims = I2.DIMS;
    var pct = { '完整性': 97, '唯一性': 99, '有效性': 93, '准确性': 89, '一致性': 95, '及时性': 98 };
    var overall = 95.2;
    var legend = dims.map(function (d) {
      var c = (I2.DIM_COLOR || {})[d];
      return '<div class="lg"><span class="dot" style="background:' + c + '"></span>' + d
        + '<span class="pct">' + pct[d] + '%</span></div>';
    }).join('');
    var h = '<div class="i2-rep">';
    h += '<div class="i2-panel i2-donutbox"><div class="i2-donut" style="background:conic-gradient(#0FA5A5 0 ' + overall + '%, #EDF2FA ' + overall + '% 100%);border-radius:50%;">'
      + '<div style="position:absolute;inset:12px;background:#fff;border-radius:50%;"></div>'
      + '<div class="ct"><b>' + overall + '%</b><span>综合通过率</span></div></div>'
      + '<div><h4 style="margin-bottom:10px;">质量维度通过率</h4><div class="i2-legend">' + legend + '</div></div></div>';

    h += '<div class="i2-panel i2-focus"><h4>重点关注<span class="sub">近 7 天未通过的规则</span></h4>'
      + '<div class="fc"><span class="i2-lv h">高</span><div class="tx"><b>规则 R-2024-0128 · BOM 层级用量勾稽</b>'
      + '<p>最近一次执行偏差 1.8%（阈值 ≤ 0.5%），已连续 2 天未通过；下游 BOM 版本一致性受影响，建议先排查 PLM 变更单同步。</p></div></div>'
      + '<div class="fc"><span class="i2-lv m">中</span><div class="tx"><b>规则 R-2024-0121 · 工单行数波动</b>'
      + '<p>昨日行数环比 +34%（阈值 ±30%），属周末补数导致，可确认为正常波动后忽略。</p></div></div>'
      + '<div class="fc ok"><span class="i2-lv l">低</span><div class="tx"><b>规则 R-2024-0125 · 供应商账期合法</b>'
      + '<p>3 条账期超出 0-180 区间，已由业务确认修正，当前通过率 100%。</p></div></div></div>';

    var days = ['11-05', '11-06', '11-07', '11-08', '11-09', '11-10', '11-11'];
    var vals = [94.1, 95.4, 93.2, 96.8, 97.2, 95.9, 95.2];
    h += '<div class="i2-panel i2-trend"><h4>各维度趋势分析<span class="sub">近 7 天综合通过率</span></h4><div class="i2-bars">'
      + vals.map(function (v, i) {
        return '<div class="bar"><span class="pv">' + v + '%</span><i class="v' + (v < 95 ? ' dim' : '') + '" style="height:' + Math.round((v - 88) * 7) + 'px;"></i><em>' + days[i] + '</em></div>';
      }).join('') + '</div></div>';

    var fields = [['order_no', 100, 100, 99, 98, 100, 100], ['material_code', 100, 100, 97, 96, 99, 100],
      ['plan_qty', 99, 98, 95, 88, 97, 99], ['plan_start_time', 96, 99, 92, 93, 98, 94],
      ['work_center', 98, 97, 96, 91, 96, 98], ['status', 100, 100, 94, 97, 99, 100]];
    function heat(v) {
      if (v >= 99) return '#0FA5A5';
      if (v >= 96) return '#4DBCBC';
      if (v >= 92) return '#E0A94F';
      return '#D97757';
    }
    h += '<div class="i2-panel i2-heat"><h4>字段质量维度分析<span class="sub">字段 × 六性通过率</span></h4><div class="i2-heatg">'
      + '<div></div>' + dims.map(function (d) { return '<div class="hh">' + d.slice(0, 2) + '</div>'; }).join('');
    fields.forEach(function (f) {
      h += '<div class="hl" title="' + f[0] + '">' + f[0] + '</div>';
      for (var i = 1; i < f.length; i++) h += '<div class="hc" style="background:' + heat(f[i]) + '">' + f[i] + '</div>';
    });
    h += '</div><div class="i2-heatlg"><span>低</span>'
      + ['#D97757', '#E0A94F', '#4DBCBC', '#0FA5A5'].map(function (c) { return '<span class="sw" style="background:' + c + '"></span>'; }).join('')
      + '<span>高</span></div></div>';
    h += '</div>';
    return h;
  }

  /* ============================================================
     ⑥ 新建质量监控
     ============================================================ */
  var NM = { tbl: '', compare: '不比对', freq: '日', fail: 'alert', notify: ['飞书'], ticket: 'auto' };
  window.i2NewMonitor = function (en) {
    NM.tbl = en || S.tqTbl;
    if (typeof showPage === 'function') showPage('newmon');
    renderNewMon();
  };
  window.i2NmPick = function (k, v) { NM[k] = v; renderNewMon(); };
  window.i2NmToggle = function (v) {
    var i = NM.notify.indexOf(v);
    if (i >= 0) NM.notify.splice(i, 1); else NM.notify.push(v);
    renderNewMon();
  };
  window.i2NmSave = function () {
    toast('质量监控已保存，将于下个调度周期开始执行（示例）');
    S.tqTab = 'monitor';
    showPage('tableq'); renderTableQ();
  };
  function renderNewMon() {
    var box = $('nmView');
    if (!box) return;
    var t = tblMetaOf(NM.tbl);
    var rs = rulesOf(NM.tbl);
    if (!rs.length) rs = I2.RULES.slice(0, 4);
    setCrumb('newmon', '<a onclick="showPage(\'list\')">数据质量</a> <span style="color:var(--ink-4);">/</span> '
      + '<a onclick="showPage(\'tablecfg\')">规则配置</a> <span style="color:var(--ink-4);">/</span> '
      + '<a onclick="i2OpenTableQ(\'' + esc(NM.tbl) + '\',\'monitor\')">表质量详情</a> <span style="color:var(--ink-4);">/</span> <b>新建质量监控</b>');
    var h = '<div class="i2-formgrid">';
    h += '<div class="i2-sec"><h4><span class="sq"></span>基本信息</h4>'
      + '<div class="i2-fl"><label data-req>监控名称</label><div class="ctl"><input type="text" value="' + esc(t[1]) + '质量监控" style="min-width:320px;"></div></div>'
      + '<div class="i2-fl"><label data-req>监控对象</label><div class="ctl"><span class="i2-scope" style="height:28px;">' + esc(t[0]) + '</span><span class="hint">' + esc(t[1]) + ' · 责任人 ' + t[5] + '</span></div></div>'
      + '<div class="i2-fl"><label data-req>责任人</label><div class="ctl"><select><option>' + t[5] + '</option><option>马海容</option><option>王倩</option></select>'
      + '<span class="hint">默认取表责任人，可改派</span></div></div>'
      + '<div class="i2-fl"><label>监控描述</label><div class="ctl"><textarea placeholder="说明本次监控的范围与目的">每日对 ' + esc(t[1]) + ' 的完整性、唯一性与及时性做例行检查。</textarea></div></div></div>';

    h += '<div class="i2-sec"><h4><span class="sq"></span>对比数据集<span class="sub">选择是否与基准数据集比对</span></h4>'
      + '<div class="i2-fl"><label>比对方式</label><div class="ctl"><div class="i2-pick">'
      + ['不比对', '与基准表比对', '与上周期比对'].map(function (v) {
        return '<span class="' + (NM.compare === v ? 'on' : '') + '" onclick="i2NmPick(\'compare\',\'' + v + '\')">' + v + '</span>';
      }).join('') + '</div></div></div>'
      + '<div class="i2-fl"><label>基准数据集</label><div class="ctl"><select' + (NM.compare === '不比对' ? ' disabled' : '') + '><option>prod_plm.dwd.dwd_plm_vehicle_model</option><option>prod_erp.dwd.dwd_erp_material</option></select>'
      + '<span class="hint">' + (NM.compare === '不比对' ? '不比对时仅做规则自校验' : '按主键对齐后逐字段比对') + '</span></div></div></div>';

    h += '<div class="i2-sec"><h4><span class="sq"></span>选择质量规则<span class="sub">共 ' + rs.length + ' 条可选'
      + (NM.tplName ? ' · 来自模板「' + esc(NM.tplName) + '」' : '') + '</span></h4>'
      + '<div class="i2-rulepick"><div class="rh"><span>规则</span><span style="margin-left:auto;">重要程度 · 模板</span></div>';
    rs.forEach(function (r) {
      h += '<label class="rrow"><input type="checkbox" checked><span class="nm">' + esc(r[1]) + '</span>'
        + impTag(r[2]) + '<span style="color:var(--ink-4);font-size:12px;">' + esc(r[5]) + '</span></label>';
    });
    h += '</div></div>';

    h += '<div class="i2-sec"><h4><span class="sq"></span>运行设置</h4>'
      + '<div class="i2-fl"><label data-req>调度周期</label><div class="ctl"><div class="i2-pick">'
      + ['日', '周', '月'].map(function (v) { return '<span class="' + (NM.freq === v ? 'on' : '') + '" onclick="i2NmPick(\'freq\',\'' + v + '\')">每' + v + '</span>'; }).join('')
      + '</div><span class="hint">每日 07:00 执行（上游任务完成后）</span></div></div>'
      + '<div class="i2-fl"><label>失败处理</label><div class="ctl"><div class="i2-pick">'
      + [['alert', '仅告警'], ['block', '阻断下游'], ['retry', '失败重试']].map(function (v) {
        return '<span class="' + (NM.fail === v[0] ? 'on' : '') + '" onclick="i2NmPick(\'fail\',\'' + v[0] + '\')">' + v[1] + '</span>';
      }).join('') + '</div><span class="hint">' + ({
        alert: '不阻断下游，只发送告警通知，下游数据表照常产出',
        block: '下游业务表全部停止更新，请慎重选择',
        retry: '任务失败后自动重试，重试仍失败再告警'
      }[NM.fail]) + '</span></div></div></div>';

    h += '<div class="i2-sec"><h4><span class="sq"></span>质量问题处理策略</h4>'
      + '<div class="i2-fl"><label>告警通知</label><div class="ctl"><div class="i2-pick">'
      + ['飞书', '邮件', '企微'].map(function (v) {
        return '<span class="' + (NM.notify.indexOf(v) >= 0 ? 'on' : '') + '" onclick="i2NmToggle(\'' + v + '\')">' + v + '</span>';
      }).join('') + '</div><span class="hint">告警接收人：表责任人 + 数据治理组</span></div></div>'
      + '<div class="i2-fl"><label>工单生成</label><div class="ctl"><div class="i2-pick">'
      + [['auto', '高优问题自动建单'], ['manual', '仅告警不建单']].map(function (v) {
        return '<span class="' + (NM.ticket === v[0] ? 'on' : '') + '" onclick="i2NmPick(\'ticket\',\'' + v[0] + '\')">' + v[1] + '</span>';
      }).join('') + '</div></div></div>'
      + '<div class="i2-fl"><label>阻断条件</label><div class="ctl"><select><option>高优规则未通过即阻断</option><option>连续 2 次未通过才阻断</option><option>不阻断，仅告警</option></select></div></div></div>';

    h += '</div><div class="i2-formfoot"><span class="l">保存后按调度周期自动执行，可在「质量监控」中查看执行记录</span>'
      + '<button class="btn-ghost" onclick="i2OpenTableQ(\'' + esc(NM.tbl) + '\',\'monitor\')">取消</button>'
      + '<button class="btn-query" onclick="i2NmSave()">保存</button></div>';
    box.innerHTML = h;
  }

  /* ============================================================
     入口：各页面渲染挂载
     ============================================================ */
  window.i2RenderAll = function () {
    renderTblCfg();
    renderTplCfg();
    renderRuleList();
    renderTplLib();
    if ($('tqView')) renderTableQ();
    if ($('nmView')) renderNewMon();
  };
  window.i2TqTabRender = function () { renderTableQ(); };

  /* 配置模式切换：接管旧 cfgMode，让新视图跟随 mode 显隐 */
  function wrapCfgMode() {
    var orig = window.cfgMode;
    window.cfgMode = function (el, which) {
      if (typeof orig === 'function') orig(el, which);
      var a = $('cfgTblListView'), b = $('cfgTplListView');
      if (a) a.style.display = which === 'table' ? '' : 'none';
      if (b) b.style.display = which === 'tpl' ? '' : 'none';
      var hint = $('cfgModeHint');
      if (hint) hint.textContent = which === 'tpl'
        ? '当前：按模板配置 · 筛选模板后点击「配置监控规则」批量套用到目标表'
        : '当前：按表配置 · 左侧选数据源，在表清单点「规则管理」进入表质量详情';
      if (which === 'tpl') renderTplCfg(); else renderTblCfg();
    };
  }

  function boot() {
    wrapCfgMode();
    if (typeof window.renderSide === 'function') window.renderSide();
    renderTblCfg(); renderTplCfg(); renderRuleList(); renderTplLib();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
})();

/* ============================================================
   v101 · 按表配置 / 按模板配置：截图对齐（覆盖层，不触碰其它页面）
   ============================================================ */
(function () {
  if (window.__DG_CFG101__) return;
  window.__DG_CFG101__ = true;
  var I2 = window.I2 || { TABLES: [], T31: [] };
  var S = {
    q: '', chk: { uncfg: false, dis: false, mine: false }, page: 1, size: 20,
    tplQ: '', tplScope: '', tplDim: '', tplPage: 1, tplSize: 20,
    addQ: '', addPage: 1, addSize: 20, addSel: {}, addMode: 'table', addOpen: false,
    wiz: { open: false, step: 1, tpl: '', tables: [], sel: {}, rules: [] }
  };
  function $(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { if (typeof window.toast === 'function') window.toast(m); }
  function setCrumb(page, mid, last) {
    var c = document.querySelector('#page-' + page + ' .topbar .crumb');
    if (c) c.innerHTML = '规则管理 <span style="color:var(--ink-4);">/</span> ' + (mid ? '<span>' + mid + '</span> <span style="color:var(--ink-4);">/</span> ' : '') + '<b>' + last + '</b>';
  }
  function mkTables() {
    var base = (I2.TABLES || []).map(function (t, i) {
      return { name: t[0], cn: t[1], path: t[2], enabled: t[3], total: t[4], owner: t[5], storage: t[6], created: t[7], done: i % 3 !== 1 };
    });
    var more = [];
    for (var i = 0; i < 30; i++) {
      var b = base[i % base.length];
      var en = (i % 2 ? 'es_qaid_' : 'es_qaimport_') + 'e9424215_' + (100000 + i * 3719) + '_voyah';
      more.push({ name: en, cn: b.cn, path: 'prod_mc.dwd.lt_test_voyah_qa1.' + en, enabled: i % 4 === 0 ? 1 : 0, total: i % 4 === 0 ? 1 : 0, owner: 'aliyun-qa', storage: i % 3 === 0 ? (i + 12) + '.64 MB' : '-', created: '2026-11-' + String(1 + i % 24).padStart(2, '0'), done: i % 5 === 0 });
    }
    return more.concat(base);
  }
  var TABLES = mkTables();
  function srcOf(p) { var m = /prod_([a-z]+)/.exec(p || ''); return m ? m[1].toUpperCase() : 'MC'; }
  function pageHtml(total, size, page, cb, sizeCb) {
    var pages = Math.max(1, Math.ceil(total / size));
    var h = '<div class="dg2-foot"><span>共 <b>' + total + '</b> 条</span><span>每页显示 <select onchange="' + sizeCb + '(this.value)">'
      + [10, 20, 50, 100].map(function (v) { return '<option' + (v === size ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></span><div class="grow">';
    h += '<span class="pg" onclick="' + cb + '(' + Math.max(1, page - 1) + ')">‹</span>';
    var start = Math.max(1, Math.min(page - 2, pages - 4));
    var end = Math.min(pages, start + 4);
    for (var i = start; i <= end; i++) h += '<span class="pg' + (i === page ? ' on' : '') + '" onclick="' + cb + '(' + i + ')">' + i + '</span>';
    h += '<span class="pg" onclick="' + cb + '(' + Math.min(pages, page + 1) + ')">›</span>';
    h += '<span>到</span><input style="width:42px;height:25px;border:1px solid var(--line);border-radius:5px;font-size:11px;text-align:center;" value="' + page + '" id="dg2Jump"><span>页</span><button class="btn-ghost" style="height:25px;font-size:11px;padding:0 8px;" onclick="' + cb + '(parseInt(document.getElementById(\'dg2Jump\').value)||1)">确定</button></div></div>';
    return h;
  }
  function slice(a, size, page) { return a.slice((page - 1) * size, page * size); }
  function tableRows(list, withTpl) {
    return list.map(function (t) {
      return '<tr><td class="ck"><input type="checkbox" onchange="dg2AddToggle(\'' + esc(t.name) + '\',this.checked)"></td>'
        + '<td><span class="en"><i class="dg2-icon">' + (srcOf(t.path) === 'PLM' ? 'P' : 'E') + '</i>' + esc(t.name) + '</span>'
        + '<span class="cn"><i class="dg2-icon i2">▦</i>' + esc(t.cn) + '</span><span class="path">' + esc(t.path) + '</span></td>'
        + (withTpl ? '<td>' + (t.done ? '是' : '否') + '</td>' : '')
        + '<td class="num">' + t.enabled + '</td><td class="num">' + t.total + '</td><td>' + esc(t.owner) + '</td>'
        + (withTpl ? '<td>' + esc(t.storage) + '</td><td>' + esc(t.created) + '</td>' : '')
        + '<td><div class="acts"><span class="dg2-link" onclick="i2NewMonitor(\'' + esc(t.name) + '\')">新建监控</span>'
        + '<span class="dg2-link" onclick="i2OpenTableQ(\'' + esc(t.name) + '\',\'rules\')">规则管理</span></div></td></tr>';
    }).join('');
  }
  function tblHead(withTpl) {
    return '<thead><tr><th class="ck"><input type="checkbox" onchange="dg2AddAll(this.checked)"></th><th style="width:30%">表名/描述/路径</th>'
      + (withTpl ? '<th>模板已配置</th>' : '')
      + '<th>启用规则数<span class="sort">↕</span></th><th>总规则数<span class="sort">↕</span></th><th>表责任人</th>'
      + (withTpl ? '<th>存储量</th><th>表创建时间</th>' : '')
      + '<th style="width:13%">操作</th></tr></thead>';
  }
  function renderTableCfg() {
    setCrumb('tablecfg', '', '按表配置');
    var box = $('cfgTblListView');
    if (!box) return;
    var q = S.q.trim().toLowerCase();
    var list = TABLES.filter(function (t) {
      if (q && (t.name + t.cn + t.path).toLowerCase().indexOf(q) < 0) return false;
      if (S.chk.uncfg && t.enabled > 0) return false;
      if (S.chk.dis && t.enabled === 0) return false;
      if (S.chk.mine && t.owner !== '马海容') return false;
      return true;
    });
    var rows = slice(list, S.size, S.page);
    var h = '<div class="dg2-hd"><h1>按表配置</h1><span class="sub">从数据源选择数据表，配置表级 / 字段级质量规则</span></div>';
    h += '<div class="dg2-grid"><aside class="dg2-side"><h5>数据源<span class="link" onclick="toast(\'数据源管理（示例）\')">管理</span></h5>'
      + '<div class="dg2-src" onclick="toast(\'已选择 MaxCompute（示例）\')"><span>◈ MaxCompute</span><b>551</b></div>'
      + '<div class="dg2-node on" onclick="toast(\'已选择 lt_test_voyah_qa1（示例）\')"><span class="nm">▸ lt_test_voyah_qa1</span><b>551</b></div>'
      + '</aside><div class="dg2-main">';
    h += '<div class="dg2-bar"><div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input placeholder="请输入关键字搜索" value="' + esc(S.q) + '" oninput="dg2TblQ(this.value)"></div>'
      + '<label><input type="checkbox"' + (S.chk.uncfg ? ' checked' : '') + ' onchange="dg2TblChk(\'uncfg\',this.checked)">未配置规则</label>'
      + '<label><input type="checkbox"' + (S.chk.dis ? ' checked' : '') + ' onchange="dg2TblChk(\'dis\',this.checked)">未启用规则</label>'
      + '<label><input type="checkbox"' + (S.chk.mine ? ' checked' : '') + ' onchange="dg2TblChk(\'mine\',this.checked)">我负责的</label>'
      + '<span class="dg2-link" onclick="toast(\'更多筛选（示例）\')">更多 ⌄</span>'
      + '<div class="grow"><span class="dg2-link" onclick="dg2TblReset()">重置</span><button class="btn-query" onclick="dg2AddOpen(\'table\')">批量添加</button></div></div>';
    h += '<div class="dg2-sub">数据库类型：MaxCompute</div>';
    h += '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl">' + tblHead(false) + '<tbody>' + tableRows(rows, false) + '</tbody></table></div>'
      + pageHtml(list.length, S.size, S.page, 'dg2TblPage', 'dg2TblSize') + '</div></div></div>';
    box.innerHTML = h;
  }
  window.dg2TblQ = function (v) { S.q = v; S.page = 1; renderTableCfg(); var el = $('cfgTblListView').querySelector('input[placeholder="请输入关键字搜索"]'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  window.dg2TblChk = function (k, v) { S.chk[k] = v; S.page = 1; renderTableCfg(); };
  window.dg2TblReset = function () { S.q = ''; S.chk = { uncfg: false, dis: false, mine: false }; S.page = 1; renderTableCfg(); };
  window.dg2TblPage = function (p) { S.page = Math.max(1, Math.min(p, Math.ceil(TABLES.length / S.size))); renderTableCfg(); };
  window.dg2TblSize = function (v) { S.size = parseInt(v, 10); S.page = 1; renderTableCfg(); };

  function tplList() {
    var q = S.tplQ.trim().toLowerCase();
    return (I2.T31 || []).filter(function (r) {
      if (S.tplScope && r[2] !== S.tplScope) return false;
      if (S.tplDim && r[1] !== S.tplDim) return false;
      if (q && (r[0] + r[4]).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }
  function tplHtml(withTitle) {
    var list = tplList(), rows = slice(list, S.tplSize, S.tplPage);
    var h = withTitle ? '<div class="dg2-hd"><h1>按模板配置</h1><span class="sub">选择规则模板，批量为多张数据表配置监控规则</span></div>' : '';
    h += '<div class="dg2-bar"><div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input placeholder="请输入关键字搜索模板" value="' + esc(S.tplQ) + '" oninput="dg2TplQ(this.value)"></div>'
      + '<span class="f-lab">关联范围</span><select onchange="dg2TplScope(this.value)">' + ['全部', '表级', '字段级'].map(function (v) { return '<option' + ((S.tplScope || '全部') === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>'
      + '<span class="f-lab">质量维度</span><select onchange="dg2TplDim(this.value)">' + ['全部'].concat(I2.DIMS || []).map(function (v) { return '<option' + ((S.tplDim || '全部') === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select>'
      + '<div class="grow"><span class="dg2-link" onclick="dg2TplReset()">重置</span></div></div>';
    h += '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl"><colgroup><col style="width:22%"><col style="width:9%"><col style="width:10%"><col style="width:16%"><col style="width:33%"><col style="width:10%"></colgroup>'
      + '<thead><tr><th>模板名称</th><th>维度</th><th>关联范围</th><th>适用的数据范围</th><th>模板描述</th><th>操作</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="6" style="text-align:center;padding:40px;color:var(--ink-4);">没有匹配的规则模板</td></tr>';
    rows.forEach(function (r) {
      var idx = list.indexOf(r);
      var dm = (I2.DIM_COLOR || {})[r[1]] || '#0FA5A5';
      var rng = ['表级', '日分区', '全量', '增量', '最新', '抽样'].map(function (x, i) { return '<span class="dg2-rng c' + (i + 1) + '" title="' + x + '">' + x.charAt(0) + '</span>'; }).join('');
      h += '<tr><td class="en" style="font-weight:600;">' + esc(r[0]) + '</td>'
        + '<td><span class="i2-dim" style="background:' + dm + '14;color:' + dm + ';">' + esc(r[1]) + '</span></td>'
        + '<td><span class="i2-scope">' + esc(r[2]) + '</span></td><td title="表级 · 日分区 · 全量 · 增量 · 最新 · 抽样">' + rng + '</td>'
        + '<td title="' + esc(r[4]) + '"><span class="cn" style="white-space:normal;line-height:1.5;color:var(--ink-3);">' + esc(r[4]) + '</span></td>'
        + '<td><span class="dg2-link" onclick="dg2WizOpen(' + idx + ')">配置监控规则</span></td></tr>';
    });
    h += '</tbody></table></div>' + pageHtml(list.length, S.tplSize, S.tplPage, 'dg2TplPage', 'dg2TplSize') + '</div>';
    return h;
  }
  function renderTplCfg() { var box = $('cfgTplListView'); if (box) box.innerHTML = tplHtml(false); }
  window.dg2TplQ = function (v) { S.tplQ = v; S.tplPage = 1; renderTplPage(); renderTplCfg(); var el = document.querySelector('#cfgTplListView input[placeholder="请输入关键字搜索模板"],#tplPageView input[placeholder="请输入关键字搜索模板"]'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  window.dg2TplScope = function (v) { S.tplScope = v === '全部' ? '' : v; S.tplPage = 1; renderTplPage(); renderTplCfg(); };
  window.dg2TplDim = function (v) { S.tplDim = v === '全部' ? '' : v; S.tplPage = 1; renderTplPage(); renderTplCfg(); };
  window.dg2TplReset = function () { S.tplQ = ''; S.tplScope = ''; S.tplDim = ''; S.tplPage = 1; renderTplPage(); renderTplCfg(); };
  window.dg2TplPage = function (p) { S.tplPage = p; renderTplPage(); renderTplCfg(); };
  window.dg2TplSize = function (v) { S.tplSize = parseInt(v, 10); S.tplPage = 1; renderTplPage(); renderTplCfg(); };

  function renderTplPage() {
    setCrumb('templatecfg', S.wiz.open ? '批量新增监控规则' : '', '按模板配置');
    var content = document.querySelector('#page-templatecfg .content');
    if (!content) return;
    Array.prototype.forEach.call(content.querySelectorAll('.wz-steps,.wz-pane,.wz-foot'), function (e) { e.style.display = 'none'; });
    var view = $('tplPageView');
    if (!view) { view = document.createElement('div'); view.id = 'tplPageView'; content.appendChild(view); }
    view.innerHTML = S.wiz.open ? wizardHtml() : tplHtml(true);
  }
  function addHtml() {
    var q = S.addQ.trim().toLowerCase();
    var list = TABLES.filter(function (t) { return !q || (t.name + t.cn + t.path).toLowerCase().indexOf(q) >= 0; });
    var rows = slice(list, S.addSize, S.addPage);
    var n = Object.keys(S.addSel).filter(function (k) { return S.addSel[k]; }).length;
    var h = '<div class="dg2-bar"><div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      + '<input placeholder="请输入关键字搜索" value="' + esc(S.addQ) + '" oninput="dg2AddQ(this.value)"></div>'
      + '<label><input type="checkbox" onchange="toast(\'未配置规则筛选（示例）\')">未配置规则</label>'
      + '<label><input type="checkbox" onchange="toast(\'未启用规则筛选（示例）\')">未启用规则</label>'
      + '<label><input type="checkbox" onchange="toast(\'我负责的筛选（示例）\')">我负责的</label>'
      + '<div class="grow"><span class="dg2-link" onclick="toast(\'重置筛选（示例）\')">重置</span></div></div>';
    h += '<div class="dg2-sub">数据库类型：MaxCompute</div>';
    h += '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl">' + tblHead(true) + '<tbody>' + tableRows(rows, true) + '</tbody></table></div>'
      + '</div>';
    return { h: h, n: n, pg: pageHtml(list.length, S.addSize, S.addPage, 'dg2AddPage', 'dg2AddSize') };
  }
  function renderAdd() {
    var mask = $('dg2AddMask');
    if (!mask || !S.addOpen) return;
    var body = $('dg2AddBody'), foot = $('dg2AddFootInfo'), pg = $('dg2AddPager');
    var a = addHtml();
    if (body) body.innerHTML = a.h;
    if (pg) pg.innerHTML = a.pg;
    if (foot) foot.textContent = '已选 ' + a.n + ' 张表';
  }
  window.dg2AddOpen = function (mode) {
    S.addOpen = true; S.addMode = mode || 'table'; S.addSel = {}; S.addPage = 1; S.addQ = '';
    var mask = $('dg2AddMask');
    if (!mask) {
      mask = document.createElement('div'); mask.className = 'dg2-mask'; mask.id = 'dg2AddMask';
      document.body.appendChild(mask);
    }
    mask.innerHTML = '<div class="dg2-modal"><div class="dg2-mo-h">批量添加<span class="x" onclick="dg2AddClose()">✕</span></div>'
      + '<div class="dg2-mo-b" id="dg2AddBody"></div>'
      + '<div class="dg2-mo-pg" id="dg2AddPager"></div>'
      + '<div class="dg2-mo-f"><span id="dg2AddFootInfo">已选 0 张表</span><div class="grow"><button class="btn-ghost" onclick="dg2AddClose()">取消</button><button class="btn-query" onclick="dg2AddConfirm()">确定</button></div></div></div>';
    renderAdd();
  };
  window.dg2AddClose = function () { S.addOpen = false; var m = $('dg2AddMask'); if (m && m.parentNode) m.parentNode.removeChild(m); };
  window.dg2AddQ = function (v) { S.addQ = v; S.addPage = 1; renderAdd(); var el = $('dg2AddMask').querySelector('input[placeholder="请输入关键字搜索"]'); if (el) { el.focus(); el.setSelectionRange(v.length, v.length); } };
  window.dg2AddToggle = function (name, v) { S.addSel[name] = v; renderAdd(); };
  window.dg2AddAll = function (v) {
    var q = S.addQ.trim().toLowerCase();
    slice(TABLES.filter(function (t) { return !q || (t.name + t.cn + t.path).toLowerCase().indexOf(q) >= 0; }), S.addSize, S.addPage)
      .forEach(function (t) { S.addSel[t.name] = v; });
    renderAdd();
  };
  window.dg2AddPage = function (p) { S.addPage = p; renderAdd(); };
  window.dg2AddSize = function (v) { S.addSize = parseInt(v, 10); S.addPage = 1; renderAdd(); };
  window.dg2AddConfirm = function () {
    var names = Object.keys(S.addSel).filter(function (k) { return S.addSel[k]; });
    dg2AddClose();
    if (S.addMode === 'wizard') {
      var add = names.map(function (n) { return TABLES.filter(function (t) { return t.name === n; })[0]; }).filter(Boolean);
      add.forEach(function (t) { S.wiz.tables[t.name] = t; });
      S.wiz.sel = {}; S.wiz.rules = [];
      renderTplPage(); toast('已添加 ' + add.length + ' 张表到待配置列表');
    } else toast('已选择 ' + names.length + ' 张表，可继续配置规则（示例）');
  };

  function steps(w) {
    return '<div class="dg2-steps">'
      + [['1', '规则设定'], ['2', '生成规则'], ['3', '规则验证']].map(function (s, i) {
        return '<div class="st' + (w.step === i + 1 ? ' on' : '') + '" onclick="dg2WizStep(' + (i + 1) + ')"><span class="n">' + s[0] + '</span><span>' + s[1] + '</span></div>' + (i < 2 ? '<div class="ln"></div>' : '');
      }).join('') + '</div>';
  }
  function wizardRows() {
    var ts = Object.keys(S.wiz.tables).map(function (k) { return S.wiz.tables[k]; });
    return ts.map(function (t, i) {
      var on = S.wiz.sel[t.name];
      var m = '<select onchange="dg2WizMonitor(\'' + esc(t.name) + '\',this.value)"><option value="">不设置</option><option value="new"' + (on === 'new' ? ' selected' : '') + '>新建质量监控</option><option value="exist"' + (on === 'exist' ? ' selected' : '') + '>关联已有监控</option></select>';
      return '<tr><td class="ck"><input type="checkbox"' + (on ? ' checked' : '') + ' onchange="dg2WizToggle(\'' + esc(t.name) + '\',this.checked)"></td>'
        + '<td><span class="en">' + esc(t.name) + '</span><span class="cn">' + esc(t.cn) + '</span></td>'
        + '<td>MaxCompute</td><td>' + esc(t.owner) + '</td><td>' + (t.done ? '是' : '否') + '</td><td>' + m + '</td></tr>';
    }).join('');
  }
  function wizardHtml() {
    var w = S.wiz;
    var h = '<div class="dg2-crumb2">按模板配置 <span style="color:#C3CBCC;">/</span> <b>批量新增监控规则</b> · 模板：' + esc(w.tpl) + '</div>' + steps(w);
    var cnt = Object.keys(w.tables).length;
    var selN = Object.keys(w.sel).filter(function (k) { return w.sel[k]; }).length;
    if (w.step === 1) {
      h += '<div class="dg2-hd"><h2 class="dg2-sec-t">待配置规则表（' + cnt + ' 张）</h2></div>'
        + '<p class="dg2-sec-d">请添加需要配置监控规则的字段，添加后，建议配置其关联的质量监控，便于快速启动监控。</p>'
        + '<div class="dg2-acts"><button class="btn-query" onclick="dg2AddOpen(\'wizard\')">添加表</button><button class="btn-ghost" onclick="dg2WizRefresh()">刷新</button></div>'
        + '<div class="dg2-info"><span class="ic"></span><span>待选择表规则表 ' + cnt + ' 条。请注意，有 ' + (cnt - selN) + ' 条规则未设置关联的质量检测任务，系统将仅创建规则。如需启动质量检测，需后续手动创建或关联质量检测监控。</span></div>'
        + '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl"><thead><tr><th class="ck"><input type="checkbox" onchange="dg2WizAll(this.checked)"></th><th style="width:32%">表名</th><th>数据源类型</th><th>表责任人</th><th>此模板已配置</th><th>质量监控</th></tr></thead><tbody>'
        + (cnt ? wizardRows() : '<tr><td colspan="6" style="text-align:center;padding:54px;color:var(--ink-4);">没有数据</td></tr>')
        + '</tbody></table></div><div class="dg2-bbar"><span>已选择 ' + selN + ' 项</span><select onchange="dg2WizBatchMonitor(this.value)"><option>设置质量监控</option><option value="new">新建质量监控</option><option value="exist">关联已有监控</option></select>'
        + '<span class="dg2-link" style="margin-left:auto;" onclick="dg2WizRemove()">移除</span></div></div>';
    } else if (w.step === 2) {
      var ts = Object.keys(w.tables).map(function (k) { return w.tables[k]; });
      h += '<div class="dg2-hd"><h2 class="dg2-sec-t">生成规则</h2></div><p class="dg2-sec-d">已按模板「' + esc(w.tpl) + '」为所选表生成规则，可在此确认生成状态。</p>'
        + '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl"><thead><tr><th class="ck"><input type="checkbox"></th><th>规则名称</th><th>生成状态</th><th>表名</th><th>质量监控</th></tr></thead><tbody>'
        + (ts.length ? ts.map(function (t) { return '<tr><td class="ck"><input type="checkbox" checked></td><td class="en">' + esc(w.tpl + '_' + t.name) + '</td><td><span class="stt ok">成功</span></td><td class="cn" style="font-family:var(--mono);">' + esc(t.name) + '</td><td>' + (w.sel[t.name] ? '新建质量监控' : '-') + '</td></tr>'; }).join('')
          : '<tr><td colspan="5" style="text-align:center;padding:54px;color:var(--ink-4);">没有数据</td></tr>')
        + '</tbody></table></div></div>';
    } else {
      var ts3 = Object.keys(w.tables).map(function (k) { return w.tables[k]; });
      h += '<div class="dg2-hd"><h2 class="dg2-sec-t">规则验证</h2></div><p class="dg2-sec-d">建议通过手动试跑或运行校验规则配置的合理性。</p>'
        + '<div class="dg2-warn"><span class="ic"></span><span>请特别注意，所有规则必须关联相应的调度节点，才会被自动触发执行，当前' + ts3.length + '条规则，其中' + (ts3.length - selN) + '条还未关联调度节点，请检查配置。</span></div>'
        + '<div class="dg2-warn"><span class="ic"></span><span>建议通过手动试跑或运行校验规则配置的合理性。当前' + ts3.length + '条规则，其中' + ts3.length + '条还未测试运行或运行失败，请检查配置</span></div>'
        + '<div style="display:flex;justify-content:flex-end;margin:8px 0;"><button class="btn-ghost" onclick="toast(\'自定义列（示例）\')">自定义列</button></div>'
        + '<div class="dg2-card"><div class="dg2-tw"><table class="dg2-tbl"><colgroup><col style="width:38px"><col style="width:33%"><col style="width:10%"><col style="width:27%"><col style="width:22%"><col style="width:18%"></colgroup><thead><tr><th class="ck"><input type="checkbox"></th><th>规则名称</th><th>生成状态</th><th>表名</th><th>质量监控</th><th>操作</th></tr></thead><tbody>'
        + (ts3.length ? ts3.map(function (t, i) { return '<tr><td class="ck"><input type="checkbox"></td><td class="en">' + esc(w.tpl + '_' + t.name + '_' + t.created) + '</td><td><span class="stt ok">成功</span></td><td class="cn" style="font-family:var(--mono);">' + esc(t.name) + '</td><td>' + (w.sel[t.name] ? '新建质量监控（' + t.created + ' 19:06:40）' : '-') + '</td><td><div class="acts"><span class="dg2-link" onclick="toast(\'测试运行（示例）\')">测试运行</span><span class="dg2-link" onclick="toast(\'规则详情（示例）\')">规则详情</span><span class="dg2-link" onclick="toast(\'订阅管理（示例）\')">订阅管理</span><span class="dg2-link" onclick="toast(\'删除（示例）\')">删除</span></div></td></tr>'; }).join('')
          : '<tr><td colspan="6" style="text-align:center;padding:54px;color:var(--ink-4);">没有数据</td></tr>')
        + '</tbody></table></div></div>';
    }
    h += '<div class="dg2-wfoot"><span>' + (w.step === 3 ? '发起调度任务后，请点击「完成验证」进行保存生效，并开始配置' : '步骤 ' + w.step + ' / 3 · ' + ['规则设定', '生成规则', '规则验证'][w.step - 1]) + '</span><div class="grow">'
      + (w.step > 1 ? '<button class="btn-ghost" onclick="dg2WizStep(' + (w.step - 1) + ')">上一步</button>' : '')
      + (w.step < 3 ? '<button class="btn-query" onclick="dg2WizNext()">下一步</button>' : '<button class="btn-query" onclick="dg2WizDone()">完成验证</button>')
      + '</div></div>';
    return h;
  }
  window.dg2WizOpen = function (i) {
    var r = (tplList()[i]) || (I2.T31 || [])[i] || ['规则模板'];
    S.wiz = { open: true, step: 1, tpl: r[0], tables: {}, sel: {}, rules: [] };
    if (typeof window.showPage === 'function') window.showPage('templatecfg');
    renderTplPage();
    toast('已带入模板「' + r[0] + '」，请添加需要配置的表');
  };
  window.dg2WizStep = function (n) { S.wiz.step = Math.max(1, Math.min(3, n)); renderTplPage(); };
  window.dg2WizNext = function () {
    if (S.wiz.step === 1 && !Object.keys(S.wiz.tables).length) { toast('请先添加需要配置的表'); return; }
    S.wiz.step = Math.min(3, S.wiz.step + 1); renderTplPage();
  };
  window.dg2WizRefresh = function () { S.wiz.tables = {}; S.wiz.sel = {}; renderTplPage(); toast('已刷新待配置规则表'); };
  window.dg2WizToggle = function (n, v) { S.wiz.sel[n] = v ? 'exist' : ''; renderTplPage(); };
  window.dg2WizAll = function (v) { var s = S.wiz; Object.keys(s.tables).forEach(function (k) { s.sel[k] = v ? 'exist' : ''; }); renderTplPage(); };
  window.dg2WizMonitor = function (n, v) { S.wiz.sel[n] = v; renderTplPage(); };
  window.dg2WizBatchMonitor = function (v) { if (!v) return; var s = S.wiz; Object.keys(s.tables).forEach(function (k) { s.sel[k] = v; }); renderTplPage(); toast('已设置质量监控'); };
  window.dg2WizRemove = function () {
    var s = S.wiz;
    Object.keys(s.sel).forEach(function (k) { if (s.sel[k]) delete s.tables[k]; });
    s.sel = {}; renderTplPage(); toast('已移除所选表');
  };
  window.dg2WizDone = function () {
    var n = Object.keys(S.wiz.tables).length;
    S.wiz = { open: false, step: 1, tpl: '', tables: {}, sel: {}, rules: [] };
    renderTplPage(); toast('共选择了 ' + n + ' 张表进行配置，其中 ' + n + ' 张配置成功，0 张配置失败');
  };

  function refresh() { renderTableCfg(); renderTplCfg(); renderTplPage(); }
  var oldAll = window.i2RenderAll;
  window.i2RenderAll = function () { if (typeof oldAll === 'function') oldAll(); refresh(); };
  var oldMode = window.cfgMode;
  window.cfgMode = function (el, which) {
    if (typeof oldMode === 'function') oldMode(el, which);
    refresh();
  };
  var oldShow = window.showPage;
  window.showPage = function (id) {
    var r = typeof oldShow === 'function' ? oldShow.apply(this, arguments) : undefined;
    if (id === 'tablecfg') setTimeout(function () { renderTableCfg(); renderTplCfg(); }, 0);
    if (id === 'templatecfg') setTimeout(renderTplPage, 0);
    return r;
  };
  setTimeout(refresh, 180);
})();

/* ============================================================
   v102 · 质量标准：标准名称搜索 + 标准分类 / 标准来源视角双 Tab
   ============================================================ */
(function(){
  if(window.__DG_STD102__) return;
  window.__DG_STD102__=true;
  var S={view:'cat',cat:'全部',src:'',q:''};
  function $(id){return document.getElementById(id);}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function sideHtml(){
    var cats=[['全部',86],['人员类',43],['组织机构类',22],['车辆类',11],['财务类',10]];
    var srcs=[['国家标准 GB/T',4],['行业标准 GA',1],['企业标准 Q/',2]];
    var h='<div class="std-search"><div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      +'<input id="stdQ" placeholder="搜索标准名称 / 编号" value="'+esc(S.q)+'" oninput="stdQ(this.value)"></div></div>';
    h+='<div class="std-vtabs"><div class="std-vt'+(S.view==='cat'?' on':'')+'" onclick="stdView(\'cat\')">标准分类</div><div class="std-vt'+(S.view==='src'?' on':'')+'" onclick="stdView(\'src\')">标准来源视角</div></div>';
    h+='<div class="std-vlist" id="stdListCat" style="'+(S.view==='cat'?'':'display:none;')+'">'
      +cats.map(function(c){return '<div class="dim-it'+(S.view==='cat'&&S.cat===c[0]?' on':'')+'" data-scat="'+esc(c[0])+'" onclick="stdCat(this)">'+esc(c[0])+'<b>'+c[1]+'</b></div>';}).join('')+'</div>';
    h+='<div class="std-vlist" id="stdListSrc" style="'+(S.view==='src'?'':'display:none;')+'">'
      +srcs.map(function(c){return '<div class="dim-it'+(S.view==='src'&&S.src===c[0]?' on':'')+'" data-ssrc="'+esc(c[0])+'" onclick="stdSrc(this)">'+esc(c[0])+'<b>'+c[1]+'</b></div>';}).join('')+'</div>';
    return h;
  }
  function renderSide(){
    var side=document.querySelector('#page-standards .tpl-side');
    if(!side) return;
    side.innerHTML=sideHtml();
  }
  function srcOf(t){
    t=String(t||'');
    if(/企业标准|Q\//.test(t)) return '企业标准 Q/';
    if(/GA\s?\d|行业标准/.test(t)) return '行业标准 GA';
    if(/GB\/T|GB\s?\d|国家标准/.test(t)) return '国家标准 GB/T';
    return '';
  }
  function filterPane(sel,colSrc){
    var tb=document.querySelector(sel);
    if(!tb) return 0;
    Array.prototype.forEach.call(tb.querySelectorAll('tr.std-empty'),function(e){e.parentNode.removeChild(e);});
    var rows=Array.prototype.filter.call(tb.querySelectorAll('tr'),function(tr){return !tr.classList.contains('std-empty');});
    var q=S.q.trim().toLowerCase(),n=0;
    rows.forEach(function(tr){
      var ok=true;
      if(sel.indexOf('stdDE')>=0&&S.cat!=='全部'&&tr.getAttribute('data-cat')!==S.cat) ok=false;
      if(S.src&&(!tr.cells[colSrc]||srcOf(tr.cells[colSrc].textContent)!==S.src)) ok=false;
      if(q&&tr.textContent.toLowerCase().indexOf(q)<0) ok=false;
      tr.style.display=ok?'':'none';
      if(ok)n++;
    });
    if(!n){
      var tr=document.createElement('tr'); tr.className='std-empty';
      var td=document.createElement('td'); td.colSpan=rows.length?rows[0].cells.length:8;
      td.textContent='没有匹配的标准，试试其它名称或切换分类 / 来源'; tr.appendChild(td); tb.appendChild(tr);
    }
    return n;
  }
  function applyStd(){
    var de=filterPane('#stdDEBody',5),cs=filterPane('#paneStdCS tbody',1),reg=filterPane('#paneStdReg tbody',1);
    var cn=$('stdCatNow');
    if(cn){
      var p=[];
      if(S.cat!=='全部') p.push('分类：'+S.cat);
      if(S.src) p.push('来源：'+S.src);
      if(S.q.trim()) p.push('名称：'+S.q.trim());
      var tab=(document.querySelector('#page-standards .tabbar .tab.on')||{}).id||'';
      var hit=tab==='tabStdCS'?cs:tab==='tabStdReg'?reg:de;
      cn.textContent=p.length?p.join(' · ')+' · 命中 '+hit+' 条':'当前分类：全部 · 命中 '+hit+' 条';
    }
  }
  var oldTab=window.stdTab;
  window.stdTab=function(th,key){
    if(typeof oldTab==='function') oldTab(th,key);
    var cn=$('stdCatNow'); if(cn) cn.style.display=key==='api'?'none':'';
    applyStd();
  };
  window.stdView=function(v){
    S.view=v;
    if(v==='cat') S.src=''; else S.cat='全部';
    renderSide();
    var tab=$(v==='cat'?'tabStdDE':'tabStdReg');
    if(tab) window.stdTab(tab,v==='cat'?'de':'reg'); else applyStd();
  };
  window.stdCat=function(el){
    S.cat=el.getAttribute('data-scat'); S.src=''; S.view='cat';
    renderSide();
    var tab=$('tabStdDE'); if(tab) window.stdTab(tab,'de'); else applyStd();
  };
  window.stdSrc=function(el){
    S.src=el.getAttribute('data-ssrc'); S.cat='全部'; S.view='src';
    renderSide();
    var tab=$('tabStdReg'); if(tab) window.stdTab(tab,'reg'); else applyStd();
  };
  window.stdJump=function(key){
    var tab=$(key==='cs'?'tabStdCS':key==='reg'?'tabStdReg':'tabStdDE');
    if(tab) window.stdTab(tab,key); else applyStd();
  };
  window.stdQ=function(v){
    S.q=v||'';
    applyStd();
    var inp=$('stdQ');
    if(inp&&document.activeElement!==inp){try{inp.focus();inp.setSelectionRange(S.q.length,S.q.length);}catch(e){}}
  };
  function init(){renderSide();applyStd();}
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else setTimeout(init,0);
})();

/* ============================================================
   v103 · 质量标准：第一层标准 / 内容区双 Tab / 代码集抽屉
   ============================================================ */
(function(){
  if(window.__DG_STD103__) return;
  window.__DG_STD103__=true;
  var CS=[
    {code:'cs_gb22611',name:'性别代码',std:'GB/T 2261.1-2003',cnt:4,ref:3,status:'已发布',items:[['0','未知','—'],['1','男','—'],['2','女','—'],['9','未说明','不便透露性别']]},
    {code:'cs_gb12406',name:'币种代码',std:'GB/T 12406-2022',cnt:178,ref:2,status:'已发布',items:[['CNY','人民币','中国法定货币'],['USD','美元','—'],['EUR','欧元','—'],['JPY','日元','—'],['GBP','英镑','—']]},
    {code:'cs_region_code',name:'行政区划代码',std:'GB/T 2260-2007',cnt:3360,ref:4,status:'已发布',items:[['110000','北京市','—'],['320200','无锡市','—'],['310000','上海市','—']]},
    {code:'cs_vehicle_color',name:'车辆颜色代码',std:'Q/VOYAH 012-2025',cnt:12,ref:1,status:'已发布',items:[['WH','白','—'],['BK','黑','—'],['RD','红','—'],['SV','银','—']]},
    {code:'cs_inspect_result',name:'质检结论代码',std:'Q/VOYAH 018-2025',cnt:5,ref:1,status:'待审核',items:[['A','优','—'],['B','良','—'],['C','合格','—'],['D','不合格','触发复检'],['E','待复检','—']]},
    {code:'cs_nace_industry',name:'国民经济行业分类',std:'GB/T 4754',cnt:20,ref:1,status:'已发布',items:[['A','农林牧渔','—'],['C','制造业','—'],['F','批发零售','—']]},
    {code:'cs_uscc',name:'统一社会信用代码',std:'GB 32100-2015',cnt:4,ref:1,status:'已发布',items:[['1','机构编制','编办登记'],['5','民政','社会组织登记'],['9','工商','市场监管登记'],['Y','其他','其他登记部门']]},
    {code:'cs_ga36',name:'号牌种类代码',std:'GA 36-2018',cnt:12,ref:1,status:'已发布',items:[['01','大型汽车','黄牌'],['02','小型汽车','蓝牌'],['13','新能源汽车','绿牌'],['52','摩托车','黄牌']]},
    {code:'cs_vin_struct',name:'车辆识别代号构成',std:'GB 16735-2019',cnt:6,ref:1,status:'已发布',items:[['1-3','WMI','世界制造厂识别代号'],['4-8','VDS','车辆说明部分'],['9','校验位','0-9 或 X'],['10','年份代码','车型年份'],['11','装配厂代码','—'],['12-17','生产顺序号','—']]},
    {code:'cs_gb7408',name:'日期时间格式代码',std:'GB/T 7408-2005',cnt:8,ref:3,status:'已发布',items:[['YYYY-MM-DD','日期','默认格式'],['YYYY-MM-DD hh:mm','日期时间','质量档案口径'],['YYYY-MM-DD hh:mm:ss','日期时间（秒）','巡检时间'],['YYYYMMDD','紧凑日期','接口传输']]},
    {code:'cs_gb36073',name:'数据管理能力域代码',std:'GB/T 36073-2018',cnt:8,ref:1,status:'已发布',items:[['01','数据战略','—'],['02','数据治理','—'],['03','数据架构','—'],['04','数据应用','—'],['05','数据安全','—'],['06','数据质量','—'],['07','数据标准','—'],['08','数据生存周期','—']]},
    {code:'cs_gb18391',name:'元数据注册要素代码',std:'GB/T 18391.1-2009',cnt:6,ref:1,status:'已发布',items:[['01','名称','—'],['02','定义','—'],['03','表示','—'],['04','值域','—'],['05','计量单位','—'],['06','管理状态','—']]},
    {code:'cs_gb40685',name:'数据资产管理活动代码',std:'GB/T 40685-2021',cnt:6,ref:1,status:'已发布',items:[['01','资产识别','—'],['02','资产目录','—'],['03','质量运营','—'],['04','资产估值','—'],['05','资产处置','—'],['06','资产审计','—']]},
    {code:'cs_gb36344',name:'数据质量维度代码',std:'GB/T 36344-2018',cnt:6,ref:7,status:'已发布',items:[['01','完整性','记录与属性无缺失'],['02','唯一性','同一实体仅一条记录'],['03','有效性','符合值域与格式约束'],['04','准确性','与真实业务事实一致'],['05','一致性','关联数据间无矛盾'],['06','及时性','在规定时限内可用']]},
    {code:'cs_gb3304',name:'民族名称代码',std:'GB/T 3304-1991',cnt:56,ref:3,status:'已发布',items:[['01','汉族','—'],['02','蒙古族','—'],['05','藏族','—'],['08','壮族','—'],['11','满族','—']]},
    {code:'cs_gb4658',name:'学历代码',std:'GB/T 4658-2006',cnt:12,ref:2,status:'已发布',items:[['11','博士','研究生'],['21','硕士','研究生'],['31','本科','—'],['41','专科','—'],['61','高中','—']]},
    {code:'cs_gb6565',name:'职业分类与代码',std:'GB/T 6565-2015',cnt:1939,ref:4,status:'已发布',items:[['10000','党的机关负责人','—'],['20000','国家机关负责人','—'],['60000','生产制造人员','—'],['70000','运输设备操作人员','—']]},
    {code:'cs_gb4762',name:'政治面貌代码',std:'GB/T 4762-1988',cnt:13,ref:2,status:'已发布',items:[['01','中共党员','—'],['02','中共预备党员','—'],['03','共青团员','—'],['13','群众','—']]},
    {code:'cs_gb12402',name:'经济类型分类与代码',std:'GB/T 12402-2000',cnt:20,ref:2,status:'已发布',items:[['100','内资企业','—'],['200','港澳台投资企业','—'],['300','外商投资企业','—']]},
    {code:'cs_gb2659',name:'国家和地区名称代码',std:'GB/T 2659.1-2022',cnt:249,ref:3,status:'已发布',items:[['CHN','中国','—'],['USA','美国','—'],['DEU','德国','—'],['JPN','日本','—']]},
    {code:'cs_gb43697',name:'数据分级代码',std:'GB/T 43697-2024',cnt:3,ref:8,status:'已发布',items:[['C','核心数据','—'],['I','重要数据','—'],['G','一般数据','—']]}
  ];
  var DECS={de_gender_code:'cs_gb22611',de_currency_code:'cs_gb12406'};
  function $(id){return document.getElementById(id);}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function mask(){
    var m=$('stdCsMask');
    if(!m){
      m=document.createElement('div'); m.className='dw-mask'; m.id='stdCsMask';
      m.setAttribute('onclick','if(event.target===this)stdCsClose()');
      m.innerHTML='<aside class="dw" id="stdCsDrawer"><div class="dw-h" id="stdCsHead"></div><div class="dw-b" id="stdCsBody"></div></aside>';
      document.body.appendChild(m);
    }
    return m;
  }
  function csById(code){for(var i=0;i<CS.length;i++) if(CS[i].code===code) return CS[i]; return null;}
  window.__dgCsById=csById;
  function itemTable(cs){
    var h=DGTable.head({"mode":"struct","attrs":[["class","csd-items"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th style=\"width:22%\">代码值</th><th style=\"width:34%\">代码名称</th><th>说明</th></tr></thead>"});
    cs.items.forEach(function(it){h+='<tr><td class="cv">'+esc(it[0])+'</td><td>'+esc(it[1])+'</td><td>'+esc(it[2]||'—')+'</td></tr>';});
    h+='</tbody></table>';
    if(cs.cnt>cs.items.length) h+='<div style="font-size:10.5px;color:var(--ink-4);margin-top:7px;">抽样展示 '+cs.items.length+' 项 · 全量 '+cs.cnt+' 项</div>';
    return h;
  }
  function csCard(cs){
    return '<div class="csd-card"><div class="hd"><b>'+esc(cs.name)+'</b><span class="en">'+esc(cs.code)+'</span><span class="st ok">'+esc(cs.status)+'</span></div>'
      +'<div class="csd-kv"><span>来源标准 <em>'+esc(cs.std)+'</em></span><span>代码项 <em>'+cs.cnt+'</em></span><span>引用数据元 <em>'+cs.ref+'</em></span></div>'
      +itemTable(cs)+'</div>';
  }
  function tagRows(){
    Array.prototype.forEach.call(document.querySelectorAll('#stdDEBody tr'),function(tr){
      if(tr.classList.contains('std-empty')) return;
      var sp=tr.cells[0]&&tr.cells[0].querySelector('.tname span');
      if(sp) tr.setAttribute('data-de',sp.textContent.trim());
    });
  }
  function deByCode(code){
    var trs=document.querySelectorAll('#stdDEBody tr[data-de]');
    for(var i=0;i<trs.length;i++) if(trs[i].getAttribute('data-de')===code) return trs[i];
    return null;
  }
  function deInfo(tr){
    var c=tr.cells;
    function tx(i){return c[i]?c[i].textContent.trim():'';}
    var b=c[0]&&c[0].querySelector('b'), sp=c[0]&&c[0].querySelector('.tname span');
    return {name:b?b.textContent.trim():'',code:sp?sp.textContent.trim():'',cat:tx(1),type:tx(2),domain:tx(3),constraint:tx(4),std:tx(5),linked:tx(6),pass:tx(7)};
  }
  function show(title,en,html){
    var m=mask();
    $('stdCsHead').innerHTML='<b>'+esc(title)+'</b><span class="en">'+esc(en)+'</span><span class="dw-x" onclick="stdCsClose()">✕</span>';
    $('stdCsBody').innerHTML=html; $('stdCsBody').scrollTop=0;
    m.classList.add('show');
  }
  window.stdCsClose=function(){var m=$('stdCsMask');if(m)m.classList.remove('show');};
  window.stdCsOpenDe=function(code){
    var tr=deByCode(code); if(!tr) return;
    var d=deInfo(tr), cs=csById(DECS[code]||'');
    var h='<div class="csd-hint">点开数据元的标准定义与关联代码集 · <b>'+esc(d.name)+'</b></div>';
    h+='<div class="csd-sec"><span>数据元定义</span><span class="line"></span></div>';
    h+='<div class="csd-card"><div class="hd"><b>'+esc(d.name)+'</b><span class="en">'+esc(d.code)+'</span></div><div class="csd-kv">'
      +'<span>分类 <em>'+esc(d.cat)+'</em></span><span>数据类型 <em>'+esc(d.type)+'</em></span><span>约束 <em>'+esc(d.constraint)+'</em></span>'
      +'<span>来源标准 <em>'+esc(d.std)+'</em></span><span>挂接字段 <em>'+esc(d.linked)+'</em></span><span>稽核通过率 <em>'+esc(d.pass)+'</em></span></div>'
      +'<div style="font-size:11px;color:var(--ink-3);">值域：'+esc(d.domain)+'</div></div>';
    h+='<div class="csd-sec"><span>关联代码集</span><span class="line"></span></div>';
    if(cs) h+=csCard(cs);
    else h+='<div class="csd-none"><b>该数据元未关联独立代码集</b><br>按值域 / 格式规则校验：'+esc(d.domain)+'</div>';
    show(d.name,d.code,h);
  };
  window.stdCsOpenCs=function(code){
    var cs=csById(code); if(!cs) return;
    show(cs.name,cs.code,'<div class="csd-hint">代码集明细 · 由标准解构，供数据元与引用完整性规则共用</div>'+csCard(cs));
  };
  window.stdCsOpenList=function(){
    var h='<div class="csd-hint">标准下的代码集清单 · 点「查看代码项」看明细（全量 39 个，抽样展示 21 个）</div>';
    CS.forEach(function(cs){
      h+='<div class="csd-card"><div class="hd"><b>'+esc(cs.name)+'</b><span class="en">'+esc(cs.code)+'</span><span class="st ok">'+esc(cs.status)+'</span></div>'
        +'<div class="csd-kv"><span>来源标准 <em>'+esc(cs.std)+'</em></span><span>代码项 <em>'+cs.cnt+'</em></span><span>引用数据元 <em>'+cs.ref+'</em></span></div>'
        +'<div style="font-size:11px;color:var(--ink-3);">'+esc(cs.items.map(function(it){return it[0]+' '+it[1];}).join(' · '))+'</div>'
        +'<div style="margin-top:9px;"><span class="stdcs-link" onclick="stdCsOpenCs(\''+cs.code+'\')">查看代码项 ›</span></div></div>';
    });
    show('代码集清单','24 个',h);
  };
  var prevTab=window.stdTab;
  window.stdTab=function(th,key){
    if(key==='cs'||key==='reg'){key='de'; th=document.getElementById('tabStdDE')||th;}
    if(typeof prevTab==='function') prevTab(th,key);
    tagRows();
  };
  var prevJump=window.stdJump;
  window.stdJump=function(key){
    if(key==='cs'){ window.stdCsOpenList(); return; }
    if(typeof prevJump==='function') prevJump(key);
  };
  document.addEventListener('click',function(e){
    var t=e.target, tr=null;
    while(t&&t!==document){ if(t.tagName==='TR'){tr=t;break;} t=t.parentNode; }
    if(tr&&tr.getAttribute&&tr.getAttribute('data-de')&&tr.closest&&tr.closest('#stdDEBody')) window.stdCsOpenDe(tr.getAttribute('data-de'));
  });
  function init(){
    var cs=$('tabStdCS'), reg=$('tabStdReg');
    if(cs) cs.style.display='none';
    if(reg) reg.style.display='none';
    var de=$('tabStdDE'); if(de) de.innerHTML='数据元 + 代码集<b>87</b>';
    var api=$('tabStdApi'); if(api) api.innerHTML='接口';
    tagRows(); mask();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else setTimeout(init,0);
})();

/* ============================================================
   v104 · 质量标准：标准分类/来源可展开标准子节点 + 标准列表 → 详情(数据元+代码集/接口)
   ============================================================ */
(function(){
  if(window.__DG_STD104__) return;
  window.__DG_STD104__=true;
  var STDS=[
    {no:'GB/T 2261.1-2003',name:'个人基本信息分类与代码 · 人的性别代码',type:'国家标准',src:'国家标准 GB/T',cat:'人员类',impl:'2003-01 实施',cs:1,reg:'2025-06-12',st:'已发布',des:['de_gender_code'],css:['cs_gb22611']},
    {no:'GB 32100-2015',name:'法人和其他组织统一社会信用代码',type:'国家标准',src:'国家标准 GB（强制）',cat:'组织机构类',impl:'2015-10 实施',cs:1,reg:'2025-06-12',st:'已发布',des:['de_uscc'],css:['cs_uscc']},
    {no:'GB/T 2260-2007',name:'中华人民共和国行政区划代码',type:'国家标准',src:'国家标准 GB/T',cat:'组织机构类',impl:'2007-04 实施',cs:1,reg:'2025-07-03',st:'已发布',des:['de_region_code'],css:['cs_region_code']},
    {no:'GA 36-2018',name:'中华人民共和国机动车号牌',type:'行业标准',src:'行业标准 GA',cat:'车辆类',impl:'2018-01 实施',cs:1,reg:'2025-07-03',st:'已发布',des:['de_plate_no'],css:['cs_ga36']},
    {no:'GB/T 12406-2022',name:'表示货币和资金的代码',type:'国家标准',src:'国家标准 GB/T',cat:'财务类',impl:'2022-11 实施',cs:1,reg:'2025-08-20',st:'已发布',des:['de_currency_code'],css:['cs_gb12406']},
    {no:'Q/VOYAH 012-2025',name:'车型主数据编码规范',type:'企业标准',src:'企业标准 Q/',cat:'车辆类',impl:'2025-03 发布',cs:1,reg:'2025-09-15',st:'已发布',des:['de_vehicle_model_code'],css:['cs_vehicle_color']},
    {no:'Q/VOYAH 018-2025',name:'客户主数据管理规范',type:'企业标准',src:'企业标准 Q/',cat:'人员类',impl:'2025-10 发布',cs:1,reg:'2026-10-28',st:'草稿',des:['de_customer_code'],css:['cs_inspect_result']},
    {no:'GB/T 36344-2018',name:'信息技术 数据质量评价指标',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2019-01 实施',cs:1,reg:'2025-11-05',st:'已发布',des:['de_dq_score'],css:['cs_gb36344']},
    {no:'GB/T 25000.24-2017',name:'系统与软件质量 第24部分：数据质量测量',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2017-12 实施',cs:1,reg:'2025-11-05',st:'已发布',des:['de_dq_measure'],css:['cs_gb36344']},
    {no:'GB/T 36073-2018',name:'数据管理能力成熟度评估模型（DCMM）',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2018-11 实施',cs:1,reg:'2025-11-18',st:'已发布',des:['de_dcmm_level'],css:['cs_gb36073']},
    {no:'GB/T 18391.1-2009',name:'信息技术 元数据注册系统（MDR）第1部分：框架',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2009-12 实施',cs:1,reg:'2025-11-18',st:'已发布',des:['de_meta_name'],css:['cs_gb18391']},
    {no:'GB/T 40685-2021',name:'信息技术服务 数据资产管理要求',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2022-05 实施',cs:1,reg:'2025-12-02',st:'已发布',des:['de_asset_code'],css:['cs_gb40685']},
    {no:'GB/T 43697-2024',name:'数据安全技术 数据分类分级规则',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2024-10 实施',cs:1,reg:'2025-12-16',st:'已发布',des:['de_data_level'],css:['cs_gb43697']},
    {no:'GB/T 3304-1991',name:'中国各民族名称的罗马字母拼写法和代码',type:'国家标准',src:'国家标准 GB/T',cat:'人员类',impl:'1992-10 实施',cs:1,reg:'2026-01-08',st:'已发布',des:['de_ethnic_code'],css:['cs_gb3304']},
    {no:'GB/T 4658-2006',name:'学历代码',type:'国家标准',src:'国家标准 GB/T',cat:'人员类',impl:'2007-03 实施',cs:1,reg:'2026-01-08',st:'已发布',des:['de_education_code'],css:['cs_gb4658']},
    {no:'GB/T 6565-2015',name:'职业分类与代码',type:'国家标准',src:'国家标准 GB/T',cat:'人员类',impl:'2015-11 实施',cs:1,reg:'2026-01-21',st:'已发布',des:['de_occupation_code'],css:['cs_gb6565']},
    {no:'GB/T 4762-1984',name:'政治面貌代码',type:'国家标准',src:'国家标准 GB/T',cat:'人员类',impl:'1985-06 实施',cs:1,reg:'2026-01-21',st:'已发布',des:['de_political_code'],css:['cs_gb4762']},
    {no:'GB/T 4754-2017',name:'国民经济行业分类',type:'国家标准',src:'国家标准 GB/T',cat:'组织机构类',impl:'2017-10 实施',cs:1,reg:'2026-02-04',st:'已发布',des:['de_industry_code'],css:['cs_nace_industry']},
    {no:'GB/T 12402-2000',name:'经济类型分类与代码',type:'国家标准',src:'国家标准 GB/T',cat:'组织机构类',impl:'2001-03 实施',cs:1,reg:'2026-02-04',st:'已发布',des:['de_econ_type_code'],css:['cs_gb12402']},
    {no:'GB/T 2659-2000',name:'世界各国和地区名称代码',type:'国家标准',src:'国家标准 GB/T',cat:'组织机构类',impl:'2000-07 实施',cs:1,reg:'2026-02-18',st:'已发布',des:['de_country_code'],css:['cs_gb2659']},
    {no:'GB 16735-2019',name:'道路车辆 车辆识别代号（VIN）',type:'国家标准',src:'国家标准 GB（强制）',cat:'车辆类',impl:'2020-01 实施',cs:1,reg:'2026-03-03',st:'已发布',des:['de_vin'],css:['cs_vin_struct']},
    {no:'GB/T 7408-2005',name:'数据元和交换格式 日期和时间表示法',type:'国家标准',src:'国家标准 GB/T',cat:'数据治理类',impl:'2005-10 实施',cs:1,reg:'2026-03-03',st:'已发布',des:['de_birth_date'],css:['cs_gb7408']}
  ];
  /* v110：分类 / 来源计数由 STDS 实算，后续增补标准不再手写数字 */
  var CAT_LABELS=['人员类','组织机构类','车辆类','财务类','数据治理类'];
  var SRC_LABELS=['国家标准 GB/T','国家标准 GB（强制）','行业标准 GA','企业标准 Q/'];
  function cntBy(k,v){var n=0;for(var i=0;i<STDS.length;i++){if(STDS[i][k]===v) n++;}return n;}
  var CATS=[['全部',STDS.length]];
  CAT_LABELS.forEach(function(c){var n=cntBy('cat',c); if(n) CATS.push([c,n]);});
  var SRCS=[['全部',STDS.length]];
  SRC_LABELS.forEach(function(c){var n=cntBy('src',c); if(n) SRCS.push([c,n]);});
  var V={view:'cat',group:'全部',q:'',cur:null,dtab:'de',spot:null,csf:null};
  function $(id){return document.getElementById(id);}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function tx(el){return el?String(el.textContent||'').trim():'';}
  function sideEl(){return document.querySelector('#page-standards .tpl-side');}
  function mainEl(){return document.querySelector('#page-standards .tpl-main');}
  function byNo(no){for(var i=0;i<STDS.length;i++) if(STDS[i].no===no) return STDS[i]; return null;}
  function inGroup(s){return V.view==='cat'?(V.group==='全部'||s.cat===V.group):(V.group==='全部'||s.src===V.group);}
  function matchQ(s){var q=V.q.trim().toLowerCase(); if(!q) return true; return (s.name+' '+s.no+' '+s.type+' '+s.cat+' '+s.src).toLowerCase().indexOf(q)>=0;}
  function side(){
    var el=sideEl(); if(!el) return;
    var h='<div class="std-search"><div class="filter-input"><svg width="12" height="12" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.6" stroke="rgba(0,0,0,0.25)" stroke-width="1.5"></circle><path d="M9.6 9.6 13 13" stroke="rgba(0,0,0,0.25)" stroke-width="1.5" stroke-linecap="round"></path></svg>'
      +'<input id="stdQ" placeholder="搜索标准名称 / 编号" value="'+esc(V.q)+'" oninput="std104Q(this.value)"></div></div>';
    h+='<div class="std-vtabs"><div class="std-vt'+(V.view==='cat'?' on':'')+'" onclick="std104View(\'cat\')">标准分类</div><div class="std-vt'+(V.view==='src'?' on':'')+'" onclick="std104View(\'src\')">标准来源</div></div>';
    var groups=V.view==='cat'?CATS:SRCS;
    groups.forEach(function(g){
      var open=(V.group===g[0]);
      h+='<div class="s104-g'+(open?' on':'')+'" onclick="std104Group(\''+esc(g[0])+'\')"><span class="arw">'+(open?'▾':'▸')+'</span>'+esc(g[0])+'<b>'+g[1]+'</b></div>';
      if(open&&g[0]!=='全部'){
        var kids=STDS.filter(function(s){return V.view==='cat'?s.cat===g[0]:s.src===g[0];});
        if(kids.length){
          h+='<div class="s104-kids">'+kids.map(function(s){return '<div class="s104-kid'+(V.spot===s.no?' spot':'')+'" title="'+esc(s.name)+'" onclick="std104Std(\''+esc(s.no)+'\')"><i class="'+(s.st==='草稿'?'draft':'')+'"></i><span>'+esc(s.name)+'</span></div>';}).join('')+'</div>';
        }
      }
    });
    el.innerHTML=h;
  }
  function listHtml(){
    var rows=STDS.filter(function(s){return inGroup(s)&&matchQ(s);});
    var fb=[];
    if(V.group!=='全部') fb.push(V.view==='cat'?'分类：'+V.group:'来源：'+V.group);
    if(V.q.trim()) fb.push('名称：'+V.q.trim());
    if(V.spot){var ss=byNo(V.spot); if(ss) fb.push('已定位：'+ss.name);}
    var fbTxt=fb.length?fb.join(' · '):'全部标准';
    var h='<div class="tpl-head"><div><h3>标准定义</h3><div class="d">统一沉淀数据元与代码集，字段挂接后进入引用完整性稽核；点标准查看其数据元、代码集与对外接口</div></div>'
      +'<div style="margin-left:auto;display:flex;gap:8px;flex-shrink:0;"><button class="btn-ghost" onclick="toast(\'标准登记导入（示例）\')">↑ 导入标准</button><button class="btn-query" onclick="toast(\'新建数据元（示例）\')">＋ 新建数据元</button></div></div>'
      +'<div class="tpl-chips"><span class="tpl-chip">标准 <b>7</b></span><span class="tpl-chip">数据元 <b>86</b></span><span class="tpl-chip">代码集 <b>31</b></span><span class="tpl-chip">已挂接字段 <b>1,024</b></span><span class="tpl-chip">落标率 <b>78.4%</b></span><span class="tpl-chip">标准定义最近同步 <b>2026-10-22 06:00</b></span></div>'
      +'<div class="s104-fb">'+esc(fbTxt)+' · 命中 <b>'+rows.length+'</b> 条 · 点标准进入详情</div>'
      +'<div class="card" style="padding:0 14px 4px;"><div class="tbl-wrap"><table class="tbl tpl-tbl" style="min-width:1050px;table-layout:fixed;">'
      +'<colgroup><col style="width:29%"><col style="width:10%"><col style="width:9%"><col style="width:13%"><col style="width:9%"><col style="width:12%"><col style="width:10%"><col style="width:8%"></colgroup>'
      +'<thead><tr><th>标准名称 / 标准编号</th><th>标准分类</th><th>标准类型</th><th>发布 / 实施</th><th>解构代码集</th><th>登记时间</th><th>状态</th><th style="width:78px;">操作</th></tr></thead><tbody>';
    if(!rows.length){
      h+='<tr><td colspan="8" style="text-align:center;padding:30px;color:var(--ink-4);">没有匹配的标准，试试其它名称或切换分类 / 来源</td></tr>';
    } else {
      rows.forEach(function(s){
        h+='<tr class="s104-row'+(V.spot===s.no?' spot':'')+'" onclick="std104Std(\''+esc(s.no)+'\')">'
          +'<td class="tname"><b>'+esc(s.name)+'</b><span>'+esc(s.no)+'</span></td>'
          +'<td><span style="font-size:11px;color:var(--ink-2);">'+esc(s.cat)+'</span></td>'
          +'<td><span style="font-size:11px;font-weight:600;color:var(--primary);">'+esc(s.type)+'</span></td>'
          +'<td><span style="font-size:11.5px;color:var(--ink-2);">'+esc(s.impl)+'</span></td>'
          +'<td class="num">'+s.cs+'</td><td><span style="font-size:11.5px;color:var(--ink-3);">'+esc(s.reg)+'</span></td>'
          +'<td><span class="st '+(s.st==='已发布'?'ok':'check')+'">'+esc(s.st)+'</span></td>'
          +'<td><span class="s104-go">查看详情 ›</span></td></tr>';
      });
    }
    h+='</tbody></table></div><div style="font-size:10.5px;color:var(--ink-4);padding:7px 2px 9px;">全量 7 条 · 点标准查看详情 · 点左侧分类 / 来源展开标准清单</div></div>';
    return h;
  }
  function deRow(code){
    var tr=document.querySelector('#stdDEBody tr[data-de="'+code+'"]');
    if(!tr) return '';
    var c=tr.cells;
    return '<tr>'
      +'<td class="tname"><span class="s104-de-jump" title="查看其引用的代码集" onclick="std104DeGo(\''+esc(code)+'\')">'+(c[0]?c[0].innerHTML:'')+'</span></td>'
      +'<td>'+(c[1]?c[1].innerHTML:'')+'</td>'
      +'<td>'+(c[2]?c[2].innerHTML:'')+'</td>'
      +'<td class="num">'+esc(tx(c[6]))+'</td>'
      +'<td>'+(c[7]?c[7].innerHTML:'')+'</td></tr>';
  }
  function csCard(code){
    var trs=document.querySelectorAll('#paneStdCS tbody tr');
    for(var i=0;i<trs.length;i++){
      var sp=trs[i].cells[0]&&trs[i].cells[0].querySelector('.tname span');
      if(sp&&tx(sp)===code){
        var c=trs[i].cells;
        var nm=c[0].querySelector('b')?tx(c[0].querySelector('b')):code;
        return '<div class="s104-cs" onclick="stdCsOpenCs(\''+code+'\')"><div class="hd"><b>'+esc(nm)+'</b><span class="en">'+esc(code)+'</span><span class="st '+(tx(c[6])==='已发布'?'ok':'check')+'">'+esc(tx(c[6]))+'</span></div>'
          +'<div class="kv">来源标准 '+esc(tx(c[1]))+' · 代码项 '+esc(tx(c[2]))+' · 引用数据元 '+esc(tx(c[4]))+' · '+esc(tx(c[3]))+'</div></div>';
      }
    }
    return '';
  }
  /* v112b：解构代码集按抽屉卡片直出（标题 + 来源标准/代码项/引用数据元 + 取值列表），不再有摘要表头 */
  function csItemTable(cs){
    var items=cs.items||[];
    var h=DGTable.head({"mode":"struct","attrs":[["class","csd-items"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th style=\"width:14%\">代码值</th><th style=\"width:24%\">代码名称</th><th>说明</th></tr></thead>"});
    items.forEach(function(it){
      h+='<tr><td class="cv">'+esc(it[0])+'</td><td>'+esc(it[1])+'</td><td>'+esc(it[2]||'—')+'</td></tr>';
    });
    h+='</tbody></table>';
    var all=Number(cs.cnt)||items.length;
    if(items.length<all){
      h+='<div style="font-size:10.5px;color:var(--ink-4);margin-top:6px;">抽样展示 '+items.length+' 项 · 全量 '
        +String(all).replace(/\B(?=(\d{3})+(?!\d))/g,',')+' 项 · 完整取值由标准接口按需拉取</div>';
    }
    return h;
  }
  function csTable(codes,demap){
    var byId=window.__dgCsById||function(){return null;};
    var trs=document.querySelectorAll('#paneStdCS tbody tr'), map={};
    for(var i=0;i<trs.length;i++){
      var sp=trs[i].cells[0]&&trs[i].cells[0].querySelector('.tname span');
      if(sp) map[tx(sp)]=trs[i];
    }
    var h='';
    codes.forEach(function(code){
      var cs=byId(code), tr=map[code];
      if(!cs&&!tr) return;
      var nm,std,cnt,st,ref;
      if(cs){ nm=cs.name; std=cs.std; cnt=cs.cnt; st=cs.status; ref=cs.ref; }
      else{
        var c=tr.cells;
        nm=c[0].querySelector('b')?tx(c[0].querySelector('b')):code;
        std=tx(c[1]); cnt=tx(c[2]); ref=tx(c[4]); st=tx(c[6]);
      }
      h+='<div class="csd-card'+(demap&&V.csf&&demap[V.csf]===code?' cs-spot':'')+'" data-cs="'+esc(code)+'" style="margin-bottom:10px;">'
        +'<div class="hd"><b>'+esc(nm)+'</b><span class="csi-cnt">代码项 <b>'+esc(cnt)+'</b></span></div>'
        +(cs&&cs.items&&cs.items.length?csItemTable(cs):'<div class="csd-none">取值列表待同步<br>该代码集尚未解构代码项</div>')
        +'</div>';
    });
    return h;
  }
  function detailHtml(s){
    var h='<div class="s104-crumb"><span>标准定义</span><span>/</span><span>标准详情</span></div>'
      +'<div class="s104-dhead"><div class="r1"><h3>'+esc(s.name)+'</h3><span class="no">'+esc(s.no)+'</span><span class="st '+(s.st==='已发布'?'ok':'check')+'">'+esc(s.st)+'</span></div>'
      +'<div class="kv"><span>标准分类 <em>'+esc(s.cat)+'</em></span><span>标准类型 <em>'+esc(s.type)+'</em></span><span>来源 <em>'+esc(stdShort(s.no))+'</em></span><span>发布 / 实施 <em>'+esc(s.impl)+'</em></span><span>解构代码集 <em>'+s.cs+'</em></span><span>登记时间 <em>'+esc(s.reg)+'</em></span></div></div>'
      +'<div id="s104PaneDe">';
    if(!s.des.length&&!s.css.length){
      h+='<div class="s104-empty"><b>该标准暂未解构数据元与代码集</b><br>来源文档已登记，待完成标准解构后即可在数据元 / 代码集中引用</div>';
    } else {
      if(s.des.length){
        h+='<div class="s104-sec"><span>关联数据元</span><span class="line"></span></div>'
          +'<div class="card" style="padding:0 14px 4px;"><div class="tbl-wrap"><table class="tbl tpl-tbl" style="table-layout:fixed;">'
          +'<colgroup><col style="width:24%"><col style="width:13%"><col style="width:22%"><col style="width:14%"><col style="width:27%"></colgroup>'
          +'<thead><tr><th>数据元名称 / 编码</th><th>分类</th><th>数据类型</th><th>挂接字段</th><th>引用稽核通过率</th></tr></thead><tbody>';
        s.des.forEach(function(code){h+=deRow(code);});
        h+='</tbody></table></div></div>';
      }
      if(s.css.length){
        var demap={};
        s.des.forEach(function(d,i){demap[d]=s.css[i]||s.css[s.css.length-1]||'';});
        window.__s104Demap=demap;
        h+='<div class="s104-sec" id="s104CssSec"><span>解构代码集</span><span class="line"></span>'
          +'<span class="s104-csfwrap">按数据元筛选 <select id="s104CsFilter" onchange="std104CsFilter(this.value)">'
          +'<option value="__all__"'+(V.csf?'':' selected')+'>全部</option>';
        s.des.forEach(function(d){
          var tr=document.querySelector('#stdDEBody tr[data-de="'+d+'"]');
          var dnm=tr&&tr.querySelector('b')?tx(tr.querySelector('b')):d;
          h+='<option value="'+esc(d)+'"'+(V.csf===d?' selected':'')+'>'+esc(dnm)+'</option>';
        });
        h+='</select></span></div><div id="s104CssCards">';
        h+=csTable(s.css,demap);
        h+='<div class="s104-empty" id="s104CsFilterNone" style="display:none;">该数据元未关联独立代码集</div></div>';
      }
    }
    h+='</div>';
    return h;
  }
  function render(){
    var main=mainEl(); if(!main) return;
    if(V.cur){
      var s=byNo(V.cur); if(!s){V.cur=null;}
    }
    if(V.cur){
      main.innerHTML=detailHtml(byNo(V.cur));
      var host=$('s104ApiHost'), api=window.__stdApiNode;
      if(host&&api){api.style.display='';host.appendChild(api);}
    } else {
      V.cur=STDS[0].no; main.innerHTML=detailHtml(byNo(V.cur));
    }
    var _cs=byNo(V.cur), _ce=$('stdCrumbStd');
    if(_ce){_ce.textContent=_cs?_cs.name:'';_ce.title=_cs?(_cs.no+' '+_cs.name):'';}
    if(V.csf) applyCsFilter();
  }
  function boot(){
    var vault=$('stdApiVault');
    if(!vault){vault=document.createElement('div');vault.id='stdApiVault';vault.style.display='none';document.body.appendChild(vault);}
    /* 把三个原始 pane 移入隐藏 vault 保留 DOM：详情数据元表/代码集卡与抽屉仍需读取它们 */
    /* v119 · paneStdApi 已静态落位「质量服务」页，不再托管进 vault */
    ['paneStdDE','paneStdCS'].forEach(function(id){
      var el=$(id); if(!el) return;
      if(el.parentNode!==vault) vault.appendChild(el);
      el.style.display='';
    });
    side(); render();
  }
  window.std104View=function(v){V.view=v;V.group='全部';V.cur=null;V.spot=null;V.csf=null;side();render();};
  window.std104Group=function(g){V.group=(V.group===g?'全部':g);V.cur=null;V.spot=null;V.csf=null;side();render();};
  window.std104Std=function(no){V.cur=no;V.dtab='de';V.csf=null;side();render();};
  /* v105：左侧点标准 → 右侧停在列表并高亮定位，进详情仍由列表行触发 */
  window.std104Locate=function(no){ window.std104Std(no); };
  window.std104Back=function(){V.cur=null;V.dtab='de';V.csf=null;render();};
  window.std104DTab=function(t){V.dtab=t;var a=$('s104TabDe'),b=$('s104TabApi'),p=$('s104PaneDe'),q=$('s104PaneApi');if(a)a.className='tab'+(t==='de'?' on':'');if(b)b.className='tab'+(t==='api'?' on':'');if(p)p.style.display=t==='de'?'':'none';if(q)q.style.display=t==='api'?'':'none';};
  window.std104Q=function(v){
    V.q=v||'';V.spot=null;
    var q=v.trim().toLowerCase(), hit=null;
    if(q){for(var i=0;i<STDS.length;i++){var s=STDS[i];if((s.name+' '+s.no+' '+s.type+' '+s.cat+' '+s.src).toLowerCase().indexOf(q)>=0){hit=s;break;}}}
    V.cur=hit?hit.no:(STDS[0]?STDS[0].no:null);
    V.csf=null;
    render();
  };
  function applyCsFilter(){
    var wrap=$('s104CssCards'); if(!wrap) return;
    var demap=window.__s104Demap||{};
    var target=V.csf?(demap[V.csf]||''):'';
    var shown=0;
    Array.prototype.forEach.call(wrap.querySelectorAll('.csd-card'),function(card){
      var ok=!V.csf||(!!target&&card.getAttribute('data-cs')===target);
      card.style.display=ok?'':'none';
      if(ok)shown++;
      card.classList[(!!V.csf&&ok)?'add':'remove']('cs-spot');
    });
    var none=$('s104CsFilterNone'); if(none) none.style.display=(!V.csf||shown)?'none':'';
  }
  window.std104CsFilter=function(v){
    V.csf=(v==='__all__'||!v)?null:v;
    var sel=$('s104CsFilter'); if(sel&&sel.value!==(V.csf||'__all__')) sel.value=V.csf||'__all__';
    applyCsFilter();
  };
  window.std104DeGo=function(code){
    var s=V.cur?byNo(V.cur):null; if(!s) return;
    V.csf=code;
    var sel=$('s104CsFilter'); if(sel) sel.value=code;
    applyCsFilter();
    var sec=$('s104CssSec');
    if(sec&&sec.scrollIntoView) sec.scrollIntoView({behavior:'smooth',block:'start'});
  };
  function stdShort(no){return String(no||'').replace(/\s*-\s*\d{4}\s*$/,'');}
  /* 将旧入口全部重定向到 v104，避免 v102/v103 覆盖层抢渲染 */
  window.stdView=window.std104View;
  window.stdCat=function(el){var g=el&&el.getAttribute?el.getAttribute('data-scat'):'全部';window.std104Group(g||'全部');};
  window.stdSrc=function(el){var g=el&&el.getAttribute?el.getAttribute('data-ssrc'):'全部';window.std104Group(g||'全部');};
  window.stdQ=window.std104Q;
  window.stdTab=function(){render();};
  window.stdJump=function(key){if(key==='cs'){window.stdCsOpenList();return;} window.std104Group('全部');};
  window.pickStdCat=window.stdCat;
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else setTimeout(boot,0);
})();

/* ============================================================
   v106 · 质量标准：顶层双 Tab（标准库 / 接口）
   ============================================================ */
(function(){
  if(window.__DG_STD106__) return;
  window.__DG_STD106__=true;
  /* v119 · 接口视图整体迁出为「质量服务」独立页（#page-stdsvc）；标准库页不再有顶层双 Tab */
  function boot(){
    var bar=document.getElementById('s106TopTabs'); if(bar&&bar.parentNode) bar.parentNode.removeChild(bar);
    var av=document.getElementById('s106ApiView'); if(av&&av.parentNode) av.parentNode.removeChild(av);
    var c=document.querySelector('#page-standards .content');
    if(c){var w=c.querySelector('.tpl-wrap'); if(w) w.style.display='';}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0);}); else setTimeout(boot,0);
})();
