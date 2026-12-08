/* ============================================================
   DataGuard v5 · 步骤 4 规则沉淀 & 任务配置
   列：表中文名 / 表英文名 / 表级规则数 / 字段级规则数 /
       同步规则库（开关）/ 定时任务（开关）/ 操作
   页头：一键同步规则库（跳转按表配置并筛选当前表）/ 一键开启定时监控
   ============================================================ */
(function () {
  var KEYS = (typeof OBRULE_KEYS !== 'undefined' && OBRULE_KEYS.length)
    ? OBRULE_KEYS.slice()
    : ['ods_plm_work_order', 'ods_plm_bom_snapshot', 'ods_plm_route'];

  var FALLBACK = {
    'ods_plm_work_order': '生产工单',
    'ods_plm_bom_snapshot': 'BOM 快照',
    'ods_plm_route': '工艺路线'
  };

  var TSTATE = {};      // en -> { sync, cron, freq, time, period, fail }
  var CURTBL = KEYS[0];
  var CRONTBL = null;
  var ALLMODE = 'same';

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cnOf(k) {
    if (typeof OBRULE_META !== 'undefined' && OBRULE_META[k] && OBRULE_META[k].cn) return OBRULE_META[k].cn;
    return FALLBACK[k] || k;
  }
  function schemaOf(k) {
    if (typeof OBRULE_META !== 'undefined' && OBRULE_META[k] && OBRULE_META[k].schema) return OBRULE_META[k].schema;
    return 'ods_plm';
  }
  function full(k) { return 's3voyah.' + schemaOf(k) + '.' + k; }
  function rowsOf(k, lvl) {
    var d = (typeof window.rlData === 'function') ? window.rlData() : null;
    return (d && d[k] && d[k][lvl]) ? d[k][lvl] : [];
  }
  function ts(k) {
    if (!TSTATE[k]) TSTATE[k] = { sync: true, cron: false, freq: 'day', time: '07:00', period: '周一', day: 1, fail: 'alert' };
    return TSTATE[k];
  }
  function cntSync(k) {
    if (!ts(k).sync) return 0;
    return rowsOf(k, 't').length + rowsOf(k, 'f').length;
  }

  /* ---------------- 第一层：表清单 ---------------- */
  function renderList() {
    var tb = el('stTree');
    if (!tb) return;
    tb.innerHTML = KEYS.map(function (k) {
      var t = ts(k), nt = rowsOf(k, 't').length, nf = rowsOf(k, 'f').length;
      return '<tr class="st-trow2">'
        + '<td><div class="st-tcn">' + esc(cnOf(k)) + '</div></td>'
        + '<td><span class="st-en">' + esc(full(k)) + '</span></td>'
        + '<td><span class="st-num">' + nt + '</span></td>'
        + '<td><span class="st-num">' + nf + '</span></td>'
        + '<td><span class="st-sw2' + (t.sync ? ' on' : '') + '" onclick="stToggleSyncTbl(\'' + k + '\')"></span>'
        + '<span class="st-swlb' + (t.sync ? ' on' : '') + '">' + (t.sync ? '已同步 ' + cntSync(k) + ' 条' : '未同步') + '</span></td>'
        + '<td><span class="st-sw2' + (t.cron ? ' on' : '') + '" onclick="stToggleCronTbl(\'' + k + '\')"></span>'
        + '<span class="st-swlb' + (t.cron ? ' on' : '') + '">' + (t.cron ? cronDesc(t) : '未开启') + '</span></td>'
        + '<td><span class="st-link" onclick="stOpenRules(\'' + k + '\')">查看规则明细 ›</span></td>'
        + '</tr>';
    }).join('');

    var total = 0, syncN = 0, cronN = 0;
    KEYS.forEach(function (k) {
      total += rowsOf(k, 't').length + rowsOf(k, 'f').length;
      if (ts(k).sync) syncN += rowsOf(k, 't').length + rowsOf(k, 'f').length;
      if (ts(k).cron) cronN++;
    });
    if (el('stSum')) el('stSum').innerHTML = KEYS.length + ' 张表 · <b>' + total + '</b> 条规则 · 已同步 ' + syncN + ' · 定时 ' + cronN + ' 张';
    if (el('stFootTxt')) {
      el('stFootTxt').innerHTML = '同步规则库：开启后该表全部规则写入「通用规则配置」；定时任务：开启后按调度周期自动体检。';
    }
  }

  function cronDesc(t) {
    if (!t || !t.cron) return '未开启';
    var time = t.time || '07:00';
    if (t.freq === 'hour') return '每小时 ' + String(time).split(':')[1] + ' 分';
    if (t.freq === 'week') return '每' + (t.period || '周一') + ' ' + time;
    if (t.freq === 'month') return '每月 ' + (t.day || 1) + ' 日 ' + time + (t.start ? ' · 自 ' + t.start + ' 起' : '');
    return '每日 ' + time;
  }
  function cronExpr(freq, time, period, day) {
    var p = String(time || '07:00').split(':');
    var hh = parseInt(p[0], 10) || 0, mm = parseInt(p[1], 10) || 0;
    var wmap = { '周一': 1, '周二': 2, '周三': 3, '周四': 4, '周五': 5, '周六': 6, '周日': 7 };
    if (freq === 'hour') return mm + ' 0 * * * ?';
    if (freq === 'week') return mm + ' ' + hh + ' ? * ' + (wmap[period] || 1);
    if (freq === 'month') return mm + ' ' + hh + ' ' + (parseInt(day, 10) || 1) + ' * ?';
    return mm + ' ' + hh + ' * * ?';
  }
  function freqLabel(freq, period, day) {
    return {
      hour: '每小时', day: '每日',
      week: '每' + (period || '周一'),
      month: '每月 ' + (day || 1) + ' 日'
    }[freq] || '每日';
  }
  /* v39 · 执行日随频率切换：每周→周几；每月→几号；每小时 / 每日→不展示 */
  function paintDaySel(freq, wId, mId) {
    var w = el(wId), m = el(mId);
    if (w) w.style.display = freq === 'week' ? '' : 'none';
    if (m) m.style.display = freq === 'month' ? '' : 'none';
  }

  /* ---------------- 第二层：规则明细弹窗（只读） ---------------- */
  function dimOf(sum) {
    if (/主键|重复|唯一/.test(sum)) return '唯一性';
    if (/PII|脱敏|枚举|越界|非法/.test(sum)) return '有效性';
    if (/备注|缺失|空值|全空/.test(sum)) return '完整性';
    if (/时延|延迟|SLA|超时/.test(sum)) return '及时性';
    return '准确性';
  }

  /* v36 · 重要程度：强 = 阻断下游任务，弱 = 仅告警 */
  function isStrong(r) { return !!(r && (r.strong || (r.fail && r.fail !== 'alert'))); }
  window.stOpenRules = function (k) {
    CURTBL = (KEYS.indexOf(k) >= 0) ? k : KEYS[0];
    if (el('stMc')) el('stMc').textContent = cnOf(CURTBL);
    if (el('stMe')) el('stMe').textContent = full(CURTBL);
    var rows = [];
    rowsOf(CURTBL, 't').forEach(function (r) { rows.push({ lvl: '表', r: r }); });
    rowsOf(CURTBL, 'f').forEach(function (r) { rows.push({ lvl: '字段', r: r }); });

    var body = el('stRuleBody');
    if (body) {
      body.innerHTML = rows.length ? rows.map(function (x) {
        var r = x.r;
        var isF = x.lvl === '字段';
        return '<tr>'
          + '<td class="rl-level"><span class="lv ' + (isF ? 'lv-w' : 'lv-s') + '">' + x.lvl + '</span></td>'
          + '<td class="st-cn" title="' + esc(isF ? (r.fieldCn || r.field || '—') : '—') + '">' + esc(isF ? (r.fieldCn || r.field || '—') : '—') + '</td>'
          + '<td class="st-en" title="' + esc(isF ? (r.field || '—') : '—') + '">' + esc(isF ? (r.field || '—') : '—') + '</td>'
          + '<td class="st-desc"><b style="font-weight:600;">' + esc(r.name) + '</b></td>'
          + '<td class="st-thr" title="' + esc(r.thr) + '">' + esc(r.thr) + '</td>'
          + '<td class="st-fail"><span class="lv ' + (isStrong(r) ? 'lv-s' : 'lv-w') + '">'
          + (isStrong(r) ? '强' : '弱') + '</span></td>'
          + '<td><span class="stt ' + (r.on ? 'ok' : 'miss') + '">' + (r.on ? '已启用' : '已停用') + '</span></td>'
          + '</tr>';
      }).join('') : '<tr><td colspan="7" style="padding:30px 10px;text-align:center;color:var(--ink-4);font-size:11.5px;">该表暂无规则</td></tr>';
    }
    if (el('stRuleFoot')) {
      el('stRuleFoot').innerHTML = '表级 ' + rowsOf(CURTBL, 't').length + ' 条 · 字段级 ' + rowsOf(CURTBL, 'f').length
        + ' 条 · 同步规则库' + (ts(CURTBL).sync ? '<b style="color:var(--primary-active);">已开启</b>' : '未开启');
    }
    el('stMask').classList.add('on');
  };
  window.stCloseRules = function () {
    var m = el('stMask');
    if (m) m.classList.remove('on');
    renderList();
  };

  /* ---------------- 开关 ---------------- */
  window.stToggleSyncTbl = function (k) {
    var t = ts(k);
    t.sync = !t.sync;
    renderList();
    toast((t.sync ? '已开启同步规则库：' : '已关闭同步规则库：') + cnOf(k)
      + (t.sync ? '（' + cntSync(k) + ' 条规则）' : ''));
  };

  window.stToggleCronTbl = function (k) {
    var t = ts(k);
    if (t.cron) {
      t.cron = false;
      renderList();
      toast('已关闭定时任务：' + cnOf(k));
      return;
    }
    CRONTBL = k;
    if (el('stCronRule')) el('stCronRule').textContent = cnOf(k) + ' · ' + full(k);
    if (el('stTime')) el('stTime').value = t.time || '07:00';
    if (el('stPeriod')) el('stPeriod').value = t.period || '周一';
    if (el('stDay')) el('stDay').value = t.start || ('2026-11-' + String(t.day || 8).padStart(2, '0'));
    paintDaySel(t.freq || 'day', 'stCronWeekWrap', 'stCronMonthWrap');
    paintSeg('stFreqSeg', t.freq || 'day');
    paintSeg('stFailSeg', t.fail || 'alert');
    el('stCronMask').classList.add('on');
    previewCron();
  };
  window.stCloseCron = function () {
    var m = el('stCronMask');
    if (m) m.classList.remove('on');
    CRONTBL = null;
  };

  function paintSeg(id, v) {
    var box = el(id);
    if (!box) return;
    Array.prototype.forEach.call(box.children, function (c) { c.classList.toggle('on', c.getAttribute('data-v') === v); });
  }
  function segVal(id) {
    var box = el(id);
    var on = box && box.querySelector('.on');
    return on ? on.getAttribute('data-v') : '';
  }
  window.stPickFreq = function (v) { paintSeg('stFreqSeg', v); paintDaySel(v, 'stCronWeekWrap', 'stCronMonthWrap'); previewCron(); };
  var FAIL_TXT = {
    alert: { t: '仅告警', d: '不阻断下游，只发送告警通知，下游数据表照常产出' },
    block: { t: '阻断下游', d: '下游业务表全部停止更新，请慎重选择' },
    retry: { t: '失败重试', d: '任务失败后自动重试，重试仍失败再告警' }
  };
  window.stPickFail = function (v) {
    paintSeg('stFailSeg', v);
    var h = el('stFailHint');
    if (h && FAIL_TXT[v]) h.textContent = FAIL_TXT[v].t + '：' + FAIL_TXT[v].d;
    previewCron();
  };
  window.dgFailText = function (r) {
    var v = r.fail || (r.strong ? 'block' : 'alert');
    return FAIL_TXT[v] || FAIL_TXT.alert;
  };
  window.stCronPreview = function () { previewCron(); };

  function previewCron() {
    if (!CRONTBL) return;
    var t = ts(CRONTBL);
    var freq = segVal('stFreqSeg') || t.freq;
    var time = (el('stTime') || {}).value || t.time;
    var period = (el('stPeriod') || {}).value || t.period;
    var dv = (el('stDay') || {}).value || '';
    var day = dv ? (parseInt(String(dv).split('-')[2], 10) || 1) : (parseInt(t.day, 10) || 1);
    var failTxt = (FAIL_TXT[segVal('stFailSeg') || t.fail] || FAIL_TXT.alert).t;
    if (el('stCronPreview')) {
      el('stCronPreview').innerHTML = 'cron 表达式 <b style="font-family:var(--mono);color:var(--ink-2);">' + cronExpr(freq, time, period, day) + '</b>'
        + ' · ' + freqLabel(freq, period, day) + ' ' + time + ' 执行<br>失败处理：' + failTxt + ' —— '
        + (FAIL_TXT[segVal('stFailSeg') || t.fail] || FAIL_TXT.alert).d + '。';
    }
  }

  window.stSaveCron = function () {
    if (!CRONTBL) return;
    var t = ts(CRONTBL);
    t.cron = true;
    t.freq = segVal('stFreqSeg') || 'day';
    t.time = (el('stTime') || {}).value || '07:00';
    t.period = (el('stPeriod') || {}).value || '周一';
    var dv = (el('stDay') || {}).value || '';
    t.start = dv;
    t.day = dv ? (parseInt(String(dv).split('-')[2], 10) || 1) : (parseInt(t.day, 10) || 1);
    t.fail = segVal('stFailSeg') || t.fail || 'alert';
    var nm = cnOf(CRONTBL), d = cronDesc(t);
    window.stCloseCron();
    renderList();
    toast('已开启定时任务：' + nm + ' · ' + d);
  };

  /* ---------------- 一键同步规则库 ---------------- */
  window.stSyncAllRules = function () {
    /* 一键同步规则库：先把下方所有表的同步开关置为开启，再跳转「按表配置」定位首表 */
    var total = 0;
    KEYS.forEach(function (k) {
      ts(k).sync = true;
      total += rowsOf(k, 't').length + rowsOf(k, 'f').length;
    });
    renderList();
    toast('已开启 ' + KEYS.length + ' 张表的同步规则库，共 ' + total + ' 条规则写入「通用规则配置」');
  };

  /* ---------------- 一键开启定时监控 ---------------- */
  window.stCronAllOpen = function () {
    ALLMODE = 'same';
    paintSeg('stAllMode', 'same');
    if (el('stAllSame')) el('stAllSame').style.display = '';
    if (el('stAllEach')) el('stAllEach').style.display = 'none';
    paintSeg('stAllFreq', 'day');
    if (el('stAllTime')) el('stAllTime').value = '07:00';
    paintDaySel('day', 'stAllWeekWrap', 'stAllMonthWrap');
    renderAllRows();
    allPreview();
    el('stCronAllMask').classList.add('on');
  };
  window.stCronAllClose = function () {
    var m = el('stCronAllMask');
    if (m) m.classList.remove('on');
  };
  window.stAllModePick = function (v) {
    ALLMODE = v;
    paintSeg('stAllMode', v);
    if (el('stAllSame')) el('stAllSame').style.display = v === 'same' ? '' : 'none';
    if (el('stAllEach')) el('stAllEach').style.display = v === 'each' ? '' : 'none';
    renderAllRows();
    allPreview();
  };
  window.stAllFreqPick = function (v) { paintSeg('stAllFreq', v); paintDaySel(v, 'stAllWeekWrap', 'stAllMonthWrap'); allPreview(); };

  function renderAllRows() {
    var box = el('stAllRows');
    if (!box) return;
    box.innerHTML = KEYS.map(function (k) {
      var t = ts(k);
      /* v39 · 第三列随频率变化：每周→周几；每月→几号；每小时 / 每日→不配置执行日 */
      var daySel = '';
      if (t.freq === 'week') {
        daySel = '<select data-k="' + k + '" data-f="period" onchange="stAllRowChange(this)">'
          + ['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(function (v) {
            return '<option' + (t.period === v ? ' selected' : '') + '>' + v + '</option>';
          }).join('') + '</select>';
      } else if (t.freq === 'month') {
        var dv0 = t.start || ('2026-11-' + String(+t.day || 8 < 10 ? '0' + (+t.day || 8) : (+t.day || 8)));
        daySel = '<input type="date" class="st-date" data-k="' + k + '" data-f="day" value="' + esc(dv0) + '" onchange="stAllRowChange(this)">';
      } else {
        daySel = '<span class="ck-na" title="每小时 / 每日 不需要配置执行日">—</span>';
      }
      return '<div class="ck-row">'
        + '<div class="nm"><b>' + esc(cnOf(k)) + '</b> · ' + (rowsOf(k, 't').length + rowsOf(k, 'f').length) + ' 条</div>'
        + '<select data-k="' + k + '" data-f="freq" onchange="stAllRowChange(this)">'
        + ['hour', 'day', 'week', 'month'].map(function (v) {
          return '<option value="' + v + '"' + (t.freq === v ? ' selected' : '') + '>' + freqLabel(v, t.period, t.day) + '</option>';
        }).join('') + '</select>'
        + daySel
        + '<input type="time" data-k="' + k + '" data-f="time" value="' + esc(t.time) + '" onchange="stAllRowChange(this)">'
        + '</div>';
    }).join('');
  }
  window.stAllRowChange = function (node) {
    var k = node.getAttribute('data-k'), f = node.getAttribute('data-f');
    if (f === 'day') {
      ts(k).start = node.value;
      ts(k).day = parseInt(String(node.value || '').split('-')[2], 10) || 1;
    } else ts(k)[f] = node.value;
    if (f === 'freq') renderAllRows();
    allPreview();
  };
  function allPreview() {
    var freq = segVal('stAllFreq') || 'day';
    var time = (el('stAllTime') || {}).value || '07:00';
    var period = (el('stAllPeriod') || {}).value || '周一';
    var dv = (el('stAllDay') || {}).value || '';
    var day = dv ? (parseInt(String(dv).split('-')[2], 10) || 1) : 1;
    if (el('stAllFoot')) el('stAllFoot').textContent = '将开启 ' + KEYS.length + ' 张表的定时监控';
    if (el('stAllPreview')) {
      el('stAllPreview').innerHTML = ALLMODE === 'same'
        ? '统一调度：' + freqLabel(freq, period, day) + ' ' + time + ' · cron <b style="font-family:var(--mono);color:var(--ink-2);">' + cronExpr(freq, time, period, day) + '</b>'
        : '按表调度：各表使用右侧配置的时间生效（' + KEYS.length + ' 张表）。';
    }
  }
  window.stAllPreview = allPreview;

  window.stCronAllApply = function () {
    if (ALLMODE === 'same') {
      var freq = segVal('stAllFreq') || 'day';
      var time = (el('stAllTime') || {}).value || '07:00';
      var period = (el('stAllPeriod') || {}).value || '周一';
      var dv = (el('stAllDay') || {}).value || '';
      var day = dv ? (parseInt(String(dv).split('-')[2], 10) || 1) : 1;
      KEYS.forEach(function (k) {
        var t = ts(k);
        t.cron = true; t.freq = freq; t.time = time; t.period = period; t.day = day;
      });
    } else {
      KEYS.forEach(function (k) { ts(k).cron = true; });
    }
    window.stCronAllClose();
    renderList();
    stPushTasks();
    toast('已开启 ' + KEYS.length + ' 张表的定时监控');
  };

  /* ---------------- 生成监控任务（同步到监控任务表） ---------------- */
  function stPushTasks() {
    var tb = el('stTaskRows');
    if (!tb) return;
    tb.innerHTML = '';
    KEYS.forEach(function (k) {
      var t = ts(k);
      if (!t.cron) return;
      var code = 'mon_onboard_' + k.replace(/^ods_|^dim_/g, '');
      tb.insertAdjacentHTML('beforeend', '<tr>'
        + '<td><div class="fname"><b>一键体检 · ' + esc(cnOf(k)) + '</b><span style="font-family:var(--mono);">' + esc(code) + '</span></div></td>'
        + '<td class="num">' + (rowsOf(k, 't').length + rowsOf(k, 'f').length) + '</td>'
        + '<td style="font-size:11px;color:var(--ink-3);">' + esc(cronDesc(t)) + '</td>'
        + '<td><span class="stt ok">运行中</span></td>'
        + '<td style="font-family:var(--mono);font-size:11px;color:var(--ink-3);">' + esc(cronExpr(t.freq, t.time, t.period, t.day)) + '</td>'
        + '<td><span class="link" onclick="toast(\'查看监控任务详情（示例）\')">详情</span></td>'
        + '</tr>');
    });
    if (el('stTaskEmpty')) el('stTaskEmpty').style.display = KEYS.some(function (k) { return ts(k).cron; }) ? 'none' : '';
  }

  /* ---------------- 外部接口 ---------------- */
  window.stSyncFromRules = function () { renderList(); };
  window.stSettle = function () { stSyncAllRules(); };

  /* 末步隐藏“下一步”按钮（按需求去掉底部完成并启动） */
  (function () {
    var _go = window.obGo;
    if (typeof _go === 'function') {
      window.obGo = function (d) {
        if (typeof OB !== 'undefined' && typeof OBPN !== 'undefined' && OB === OBPN.length && d === 1) return;
        return _go(d);
      };
    }
    var _to = window.obTo;
    if (typeof _to === 'function') {
      window.obTo = function (n, skipRun) {
        var r = _to(n, skipRun);
        var b = el('obNext');
        if (b) {
          var last = (typeof OBPN !== 'undefined' && n === OBPN.length);
          b.style.display = last ? 'none' : '';
        }
        if (typeof OBPN !== 'undefined' && n === OBPN.length) renderList();
        return r;
      };
    }
  })();

  function boot() {
    if (!el('stTree')) return;
    renderList();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
})();
