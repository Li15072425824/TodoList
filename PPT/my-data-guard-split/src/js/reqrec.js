
/* ============================================================
   DataGuard · 提数据表接入需求（弹窗）+ 体检记录 › 接表需求记录
   v33n · 一次提交多表 · 跨多个业务库
   - 每行 = 一个业务库 + 该库下若干数据表；跨库点「＋ 添加业务库」新增行
   - 提交后按业务库去重汇总，需求记录表首列展示库数量与折叠表名
   ============================================================ */
(function () {
  var LIBS = [
    { k: 'ods_plm', n: 'PLM 生产库', p: 'plm_' },
    { k: 'ods_mes', n: 'MES 生产库', p: 'mes_' },
    { k: 'ods_qms', n: 'QMS 质量库', p: 'qms_' },
    { k: 'ods_srm', n: 'SRM 采购库', p: 'srm_' },
    { k: 'ods_wms', n: 'WMS 库存库', p: 'wms_' },
    { k: 'dim_plm', n: '维表库', p: 'dim_' }
  ];
  var LIBN = {};
  LIBS.forEach(function (o) { LIBN[o.k] = o.n; });

  /* v41 · 数据表中文名（与报告/档案口径一致，用于「数据表中文名」列） */
  var TBL_CN = {
    qms_defect_record: '质检缺陷记录', qms_defect_type_dict: '质检缺陷类型字典',
    wms_stock_snapshot: '库存快照表', wms_spare_stock: '备件库存表',
    mes_equipment_status: '设备状态表', mes_equipment_ledger: '设备台账表',
    mes_downtime_log: '停机日志表', plm_eco_record: '工程变更记录',
    dim_plm_vehicle_model: '车型主数据'
  };
  function cnOfTbl(t) { return TBL_CN[t] || '—'; }
  var TBLNOS = 101873;
  var DATA = [
    { no: 'TB-101873', desc: '质检缺陷明细需接入，用于缺陷闭环体检', eta: '2026-11-08', pri: '中', urg: '普通', owner: '王倩', date: '2026-11-08',
      items: [
        { lib: 'ods_qms', t: 'qms_defect_record', st: '已接入', fg: '李明岚' },
        { lib: 'ods_qms', t: 'qms_defect_type_dict', st: '接入中', fg: '李明岚' }
      ] },
    { no: 'TB-101866', desc: '库存快照按日快照表接入，核对库存一致性', eta: '2026-11-20', pri: '低', urg: '普通', owner: '马海容', date: '2026-11-08',
      items: [
        { lib: 'ods_wms', t: 'wms_stock_snapshot', st: '接入中', fg: '刘志强' }
      ] },
    { no: 'TB-101852', desc: '设备状态实时表接入，支撑设备稼动率体检', eta: '2026-11-18', pri: '高', urg: '紧急', owner: '陈晓东', date: '2026-11-09',
      items: [
        { lib: 'ods_mes', t: 'mes_equipment_status', st: '需求提出', fg: '张伟' },
        { lib: 'ods_mes', t: 'mes_equipment_ledger', st: '接入中', fg: '张伟' }
      ] },
    { no: 'TB-101847', desc: '工程变更单（ECO）记录接入，做变更链路一致性校验', eta: '2026-11-30', pri: '中', urg: '普通', owner: '王倩', date: '2026-11-06',
      items: [
        { lib: 'ods_plm', t: 'plm_eco_record', st: '已暂停', fg: '李明岚' }
      ] },
    { no: 'TB-101839', desc: '车型主数据维表接入，作为全链路口径基准', eta: '2026-11-03', pri: '低', urg: '普通', owner: '马海容', date: '2026-11-03',
      items: [
        { lib: 'dim_plm', t: 'dim_plm_vehicle_model', st: '已体检', fg: '刘志强' }
      ] },
    { no: 'TB-101825', desc: '停机日志表接入，用于产能损失归因体检', eta: '2026-11-15', pri: '高', urg: '特急', owner: '陈晓东', date: '2026-11-05',
      items: [
        { lib: 'ods_mes', t: 'mes_downtime_log', st: '已接入', fg: '张伟' },
        { lib: 'ods_wms', t: 'wms_spare_stock', st: '接入中', fg: '赵磊' }
      ] }
  ];

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stCls(st) { return (/已接入|已体检/.test(st)) ? 'ok' : 'wait'; }
  function seg(id) {
    var box = el(id), on = box && box.querySelector('.on');
    return on ? on.getAttribute('data-v') : '';
  }

  /* ---------------- 弹窗内「业务库 + 数据表」行 ---------------- */
  function libOpts() {
    return '<option value="">选择业务库</option>' + LIBS.map(function (o) {
      return '<option value="' + o.k + '">' + o.k + '（' + o.n + '）</option>';
    }).join('');
  }
  var FIRST_ROW =
    '<div class="rq-row">'
    + '<select id="reqLib" class="rq-lib" onchange="reqLibFilter(this)">' + libOpts() + '</select>'
    + '<input id="reqTbl" class="rq-tbl" placeholder="例如：mes_work_order_process，多个用逗号分隔">'
    + '<button type="button" class="rq-del" title="删除这一行" onclick="reqRmRow(this)">✕</button>'
    + '</div>';
  function addRowHtml() {
    return '<div class="rq-row">'
      + '<select class="rq-lib" onchange="reqLibFilter(this)">' + libOpts() + '</select>'
      + '<input class="rq-tbl" placeholder="例如：plm_eco_record，多个用逗号分隔">'
      + '<button type="button" class="rq-del" title="删除这一行" onclick="reqRmRow(this)">✕</button>'
      + '</div>';
  }

  /* 收集全部行：库去重、表按「库.表」去重 */
  function collect() {
    var box = el('reqRows');
    if (!box) return { rows: [], libs: [], items: [] };
    var rows = Array.prototype.map.call(box.querySelectorAll('.rq-row'), function (node) {
      var lib = (node.querySelector('.rq-lib') || {}).value || '';
      var raw = (node.querySelector('.rq-tbl') || {}).value || '';
      var ts = raw.replace(/[，,;；\s]+/g, ',').split(',').filter(Boolean);
      return { lib: lib, tables: ts, node: node };
    });
    var libs = [], items = [];
    rows.forEach(function (r) {
      if (r.lib && libs.indexOf(r.lib) < 0) libs.push(r.lib);
      r.tables.forEach(function (t) {
        var dup = items.some(function (x) { return x.lib === r.lib && x.t === t; });
        if (!dup) items.push({ lib: r.lib, t: t });
      });
    });
    return { rows: rows, libs: libs, items: items };
  }

  function reqSync() {
    var c = collect(), sum = el('reqSum');
    if (sum) sum.textContent = c.libs.length + ' 个业务库 · ' + c.items.length + ' 张表';
  }

  window.reqAddRow = function () {
    var box = el('reqRows');
    if (!box) return;
    box.insertAdjacentHTML('beforeend', addRowHtml());
    var sels = box.querySelectorAll('.rq-row');
    var last = sels[sels.length - 1];
    if (last && last.querySelector('.rq-lib')) last.querySelector('.rq-lib').focus();
    reqSync();
  };
  window.reqRmRow = function (btn) {
    var row = btn && btn.closest ? btn.closest('.rq-row') : null;
    var box = el('reqRows');
    if (!row || !box) return;
    if (box.querySelectorAll('.rq-row').length <= 1) {
      var sel = row.querySelector('.rq-lib'), inp = row.querySelector('.rq-tbl');
      if (sel) sel.value = '';
      if (inp) { inp.value = ''; inp.placeholder = '例如：mes_work_order_process，多个用逗号分隔'; }
    } else {
      row.parentNode.removeChild(row);
    }
    reqSync();
  };
  window.reqLibFilter = function (sel) {
    if (sel && sel.options && sel.selectedIndex >= 0) {
      sel.title = sel.options[sel.selectedIndex].text;
    }
    var row = sel && sel.closest ? sel.closest('.rq-row') : null;
    if (!row) return;
    var inp = row.querySelector('.rq-tbl');
    if (!inp) return;
    var lib = (sel && sel.value) || '', hit = null;
    LIBS.forEach(function (o) { if (o.k === lib) hit = o; });
    inp.placeholder = hit
      ? ('例如：' + hit.p + 'work_order_process，多个用逗号分隔')
      : '例如：mes_work_order_process，多个用逗号分隔';
  };

  var STS = ['需求提出', '接入中', '已接入', '已暂停', '已体检'];
  var FG = { '王倩': '李明岚', '马海容': '刘志强', '陈晓东': '张伟' };
  var FOLLOWERS = ['李明岚', '刘志强', '张伟', '赵磊', '王倩', '马海容', '陈晓东'];

  /* ---------------- 需求记录表（单号 → 多业务库 · 多表，一表一行） ---------------- */
  /* 组内合并列：单号 / 需求描述 / 期望实现时间 / 优先级 / 紧急程度 / 申请人
     不合并：业务库 / 数据表名称 / 状态 / 跟进 —— 逐表独立控制 */
  var MERGE_COLS = [0, 1, 5, 6, 7, 9];

  function itemsOf(r) {
    if (r.items && r.items.length) return r.items;
    return [{ lib: r.lib, t: (r.tables || [])[0] || '—', st: r.st, fg: r.fg || FG[r.owner] || '—' }];
  }
  function findItem(no, tb) {
    var r = DATA.filter(function (x) { return x.no === no; })[0];
    if (!r) return null;
    var its = itemsOf(r);
    for (var i = 0; i < its.length; i++) if (its[i].t === tb) return its[i];
    return its[0];
  }
  function stCell(r, it) {
    return '<span class="stt st-ed ' + stCls(it.st) + '" data-no="' + esc(r.no) + '" data-t="' + esc(it.t) + '"'
      + ' onclick="stEdit(event,this)" title="点击编辑该表状态">' + esc(it.st) + '</span>';
  }
  /* v41 · 状态列承载「暂停 / 重启流程」操作，跟进列只展示跟进人 */
  function stAct(r, it) {
    var act = '';
    if (it.st === '已暂停') act = '<span class="link" onclick="ckResume(\'' + esc(r.no) + '\',\'' + esc(it.t) + '\')">重启流程</span>';
    else if (it.st === '需求提出' || it.st === '接入中') act = '<span class="link" onclick="ckPause(\'' + esc(r.no) + '\',\'' + esc(it.t) + '\')">暂停</span>';
    return act ? '<span class="rq-act">' + act + '</span>' : '';
  }
  function fgCell(r, it) {
    return '<span class="rq-per" data-no="' + esc(r.no) + '" data-t="' + esc(it.t) + '" onclick="fgEdit(event,this)"'
      + ' title="点击调整该表的跟进人">' + esc(it.fg || '—') + '</span>';
  }

  function render() {
    var tb = el('ckAccRows');
    if (!tb) return;
    var html = '';
    DATA.forEach(function (r) {
      var its = itemsOf(r);
      its.forEach(function (it, i) {
        html += '<tr class="' + (i === 0 ? 'rq-lead' : 'rq-cont') + '"'
          + ' data-no="' + esc(r.no) + '" data-tbl="' + esc(it.t + ' ' + it.lib + ' ' + (LIBN[it.lib] || '')) + '"'
          + ' data-a="' + esc(r.owner) + '" data-d="' + esc(r.date) + '"'
          + ' data-urg="' + esc(r.urg) + '" data-pri="' + esc(r.pri) + '" data-st="' + esc(it.st) + '">'
          + '<td class="mono-cell rq-no">' + esc(r.no) + '</td>'
          + '<td><div class="req-desc" title="' + esc(r.desc) + '">' + esc(r.desc) + '</div></td>'
          + '<td class="rq-libc"><span class="req-lib" title="' + esc(LIBN[it.lib] || it.lib) + ' · ' + esc(it.lib) + '">'
          + esc(LIBN[it.lib] || it.lib) + '<i>·</i>' + esc(it.lib) + '</span></td>'
          + '<td class="rq-cn" title="' + esc(cnOfTbl(it.t)) + '">' + esc(cnOfTbl(it.t)) + '</td>'
          + '<td class="mono-cell"><span class="req-one" title="' + esc(it.lib + '.' + it.t) + '">' + esc(it.t) + '</span></td>'
          + '<td class="mono-cell" style="font-family:var(--mono);font-size:11px;">' + esc(r.eta) + '</td>'
          + '<td>' + esc(r.pri) + '</td>'
          + '<td>' + esc(r.urg) + '</td>'
          + '<td class="rq-st">' + stCell(r, it) + stAct(r, it) + '</td>'
          + '<td>' + esc(r.owner) + '</td>'
          + '<td class="rq-fg">' + fgCell(r, it) + '</td>'
          + '</tr>';
      });
    });
    tb.innerHTML = html
      + '<tr id="ckAccEmpty" style="display:none;"><td colspan="10" style="text-align:center;color:var(--ink-4);padding:18px;font-size:11.5px;">未找到匹配的需求记录</td></tr>';
    window.rcRegroup();
  }

  /* 组内合并：只对「当前可见」的行重算 rowSpan，筛选后不会错位 */
  window.rcRegroup = function () {
    var tb = el('ckAccRows');
    if (!tb) return;
    var rows = Array.prototype.slice.call(tb.querySelectorAll('tr[data-no]'));
    rows.forEach(function (tr) {
      MERGE_COLS.forEach(function (i) {
        var c = tr.cells[i];
        if (!c) return;
        c.rowSpan = 1;
        c.style.display = '';
        c.classList.remove('rq-mg');
      });
    });
    var groups = {}, order = [];
    rows.forEach(function (tr) {
      if (tr.style.display === 'none') return;
      var no = tr.getAttribute('data-no');
      if (!groups[no]) { groups[no] = []; order.push(no); }
      groups[no].push(tr);
    });
    order.forEach(function (no) {
      var g = groups[no];
      if (g.length < 2) return;
      MERGE_COLS.forEach(function (ci) {
        var first = g[0].cells[ci];
        if (!first) return;
        first.rowSpan = g.length;
        first.classList.add('rq-mg');
        for (var i = 1; i < g.length; i++) {
          var c = g[i].cells[ci];
          if (c) c.style.display = 'none';
        }
      });
    });
  };

  /* ---------------- 状态 / 跟进人：逐表可编辑 ---------------- */
  function clearMenus() {
    document.querySelectorAll('.st-menu').forEach(function (m) { m.remove(); });
    document.querySelectorAll('.stt.st-open,.rq-per.st-open').forEach(function (n) { n.classList.remove('st-open'); });
  }
  function openMenu(node, list, cur, onPick) {
    var m = document.createElement('div'); m.className = 'st-menu';
    list.forEach(function (s) {
      m.innerHTML += '<div class="st-it' + (s === cur ? ' on' : '') + '" data-s="' + esc(s) + '">' + esc(s) + '</div>';
    });
    var rc = node.getBoundingClientRect();
    m.style.position = 'fixed';
    m.style.left = Math.round(rc.left) + 'px';
    m.style.top = Math.round(rc.bottom + 3) + 'px';
    m.style.minWidth = Math.max(104, Math.round(rc.width) + 10) + 'px';
    m.style.zIndex = '3000';
    document.body.appendChild(m);
    node.classList.add('st-open');
    m.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t.classList.contains('st-it')) return;
      ev.stopPropagation();
      m.remove(); node.classList.remove('st-open');
      onPick(t.getAttribute('data-s'));
    });
  }

  /* v34a · 状态可编辑（按「单号 + 表」定位，逐表独立） */
  window.stEdit = function (e, node) {
    e.stopPropagation();
    var wasOpen = node.classList.contains('st-open');
    clearMenus();
    if (wasOpen) return;
    var it = findItem(node.getAttribute('data-no'), node.getAttribute('data-t'));
    if (!it) return;
    openMenu(node, STS, it.st, function (v) {
      it.st = v;
      render();
      if (typeof ckAccFilter === 'function') ckAccFilter();
      toast('「' + node.getAttribute('data-t') + '」状态已更新为 ' + v);
    });
  };

  /* v38 · 跟进人可编辑（逐表独立） */
  window.fgEdit = function (e, node) {
    e.stopPropagation();
    var wasOpen = node.classList.contains('st-open');
    clearMenus();
    if (wasOpen) return;
    var no = node.getAttribute('data-no'), tb = node.getAttribute('data-t');
    var it = findItem(no, tb);
    if (!it) return;
    openMenu(node, FOLLOWERS, it.fg, function (v) {
      it.fg = v;
      render();
      if (typeof ckAccFilter === 'function') ckAccFilter();
      toast('「' + tb + '」跟进人已调整为 ' + v);
    });
  };

  /* 暂停 / 重启：按表 */
  window.rcSetSt = function (no, tb, st) {
    var it = findItem(no, tb);
    if (!it) return false;
    it.st = st;
    render();
    if (typeof ckAccFilter === 'function') ckAccFilter();
    return true;
  };

  document.addEventListener('click', clearMenus);
  window.addEventListener('resize', clearMenus);
  window.addEventListener('scroll', clearMenus, true);


  /* ---------------- 弹窗开关 & 提交 ---------------- */
  window.reqOpen = function (prefill) {
    var box = el('reqRows');
    if (box) box.innerHTML = FIRST_ROW;
    if (el('reqDesc')) el('reqDesc').value = '';
    if (el('reqEta')) el('reqEta').value = '2026-11-25';
    if (prefill && el('reqTbl')) el('reqTbl').value = prefill;
    reqPick('reqPri', '中');
    reqPick('reqUrg', '普通');
    if (el('reqLib')) reqLibFilter(el('reqLib'));
    reqSync();
    el('reqMask').classList.add('on');
    if (el('reqDesc')) el('reqDesc').focus();
  };
  window.reqClose = function () { el('reqMask').classList.remove('on'); };
  window.reqPick = function (id, v) {
    var box = el(id);
    if (!box) return;
    Array.prototype.forEach.call(box.children, function (c) {
      c.classList.toggle('on', c.getAttribute('data-v') === v);
    });
  };

  window.reqSubmit = function () {
    var desc = ((el('reqDesc') || {}).value || '').trim();
    if (!desc) { toast('请填写需求描述'); el('reqDesc').focus(); return; }
    var c = collect();
    for (var i = 0; i < c.rows.length; i++) {
      var r = c.rows[i];
      if (!r.lib) {
        toast('第 ' + (i + 1) + ' 行请选择业务库');
        r.node.querySelector('.rq-lib').focus(); return;
      }
      if (!r.tables.length) {
        toast('第 ' + (i + 1) + ' 行请填写数据表名称');
        r.node.querySelector('.rq-tbl').focus(); return;
      }
    }
    if (!c.items.length) { toast('请至少填写一张数据表'); return; }

    var no = 'TB-' + (++TBLNOS);
    DATA.unshift({
      no: no, desc: desc,
      eta: (el('reqEta') || {}).value || '2026-11-25',
      pri: seg('reqPri') || '中', urg: seg('reqUrg') || '普通',
      owner: '马海容', date: '2026-11-12',
      items: c.items.map(function (x) {
        return { lib: x.lib, t: x.t, st: '需求提出', fg: FG['马海容'] };
      })
    });
    render();
    window.reqClose();
    toast(no + ' 已提交 · ' + c.libs.length + ' 个业务库 / ' + c.items.length + ' 张表，可在接表需求记录跟踪');
    if (typeof showPage === 'function') showPage('checkup');
    var tab = el('ckTabAcc');
    if (tab && typeof ckTab === 'function') ckTab(tab, 'acc');
    render();
    if (typeof ckAccFilter === 'function') ckAccFilter();
  };

  /* ---------------- 入口 & 初始化 ---------------- */
  window.obReqOpen = function () {
    var kw = ((el('obSearch') || {}).value || '').trim();
    window.reqOpen(kw && kw.indexOf(' ') < 0 ? kw : null);
  };
  window.obReqClose = function () { window.reqClose(); };
  window.obBackToCfg = function () { window.reqClose(); };

  function boot() {
    render();
    reqSync();
    var box = el('reqRows');
    if (box) {
      box.addEventListener('input', reqSync);
      box.addEventListener('change', reqSync);
    }
    if (typeof ckAccFilter === 'function') ckAccFilter();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else { setTimeout(boot, 0); }
})();
