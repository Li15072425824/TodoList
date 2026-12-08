/* ============================================================
   DataGuard · 工作台消息通知
   - 数据表接入完成 → 写入工作台「消息通知」，可一键跳回体检
   ============================================================ */
(function () {
  var NOTICES = [];
  var SEQ = 0;

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var IC_DB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.6" rx="7.4" ry="2.7"></ellipse><path d="M4.6 5.6v12.8c0 1.5 3.3 2.7 7.4 2.7s7.4-1.2 7.4-2.7V5.6"></path><path d="M8.6 16.4l2 2 4-4.6"></path></svg>';

  function render() {
    var box = el('homeNotices');
    if (!box) return;
    if (!NOTICES.length) {
      box.innerHTML = '<div class="msg-empty">暂无新通知<br>提交数据表接入提单后，接入完成会在这里提醒你</div>';
      return;
    }
    box.innerHTML = NOTICES.map(function (n) {
      return '<div class="msg-item' + (n.read ? '' : ' unread') + '">'
        + '<span class="mi">' + IC_DB + '</span>'
        + '<div class="mb">'
        + '<div class="mt">数据表 <b style="font-family:var(--mono);font-size:11.5px;">' + esc(n.tbl) + '</b> 已接入数据中台'
        + (n.read ? '' : '<span class="tag dotn">新</span>') + '</div>'
        + '<div class="ms">接入单号 ' + esc(n.no) + ' · 数据开发 ' + esc(n.dev) + ' 已完成接入，可继续配置体检基础信息并生成规则。</div>'
        + '<div class="ma"><button class="btn-ghost" onclick="dgGo(\'' + esc(n.tbl) + '\')">去配置体检</button>'
        + '<span class="link" style="font-size:10.5px;" onclick="dgRead(' + n.id + ')">' + (n.read ? '已读' : '标为已读') + '</span>'
        + '<span class="mtime">' + esc(n.time) + '</span></div>'
        + '</div></div>';
    }).join('');
  }

  window.dgAddNotice = function (o) {
    NOTICES.unshift({
      id: ++SEQ,
      tbl: o.tbl,
      no: o.no || '—',
      dev: o.dev || '张伟',
      time: o.time || '刚刚',
      read: false
    });
    render();
    syncNavBadge();
    var n = el('homeTodoN');
    if (n) n.textContent = String(Number(n.textContent || 1) + 1);
  };

  window.dgRead = function (id) {
    NOTICES.forEach(function (n) { if (n.id === id) n.read = true; });
    render();
    syncNavBadge();
  };
  function syncNavBadge() {
    var unread = NOTICES.filter(function (n) { return !n.read; }).length;
    document.querySelectorAll('.nav-item[title="工作台"]').forEach(function (item) {
      var b = item.querySelector('.badge-n');
      if (!unread) { if (b) b.remove(); return; }
      if (!b) {
        b = document.createElement('span');
        b.className = 'badge-n';
        item.appendChild(b);
      }
      b.textContent = unread;
    });
  }

  window.dgMarkAllRead = function () {
    NOTICES.forEach(function (n) { n.read = true; });
    render();
    syncNavBadge();
    toast('已全部标为已读');
  };
  window.dgGo = function (tbl) {
    if (typeof showPage === 'function') showPage('onboard');
    if (typeof window.obFocusTbl === 'function') window.obFocusTbl(tbl);
    NOTICES.forEach(function (n) { if (n.tbl === tbl) n.read = true; });
    render();
  };

  /* ---------------- 与接入流程对接 ---------------- */
  var _sim = window.obS2Sim;
  window.obS2Sim = function (no) {
    if (_sim) _sim(no);
    var tbl = (typeof OB_S2 !== 'undefined' && OB_S2.lastTbl) || '';
    if (tbl) window.dgAddNotice({ tbl: tbl, no: no || '' });
    var mid = el('obS2TlMid'), end = el('obS2TlEnd');
    if (mid) { mid.className = 'st done'; mid.innerHTML = '<i></i>已接入 · 刚刚'; }
    if (end) { end.className = 'st cur'; end.innerHTML = '<i></i>已通知到工作台 › 消息通知'; }
  };

  window.obS2SimDemo = function () {
    var noEl = el('obS2No');
    var no = noEl ? noEl.textContent : '';
    window.obS2Sim(no);
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
})();
