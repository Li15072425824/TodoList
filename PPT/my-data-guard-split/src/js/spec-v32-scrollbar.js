/* ============================================================
   v3.2 · 全局悬浮滑块（FloatingScrollbar · 静态 HTML 版）
   依据：《岚图数字化 UI 标准化规范 v3.2》2.3
   覆盖：.content 内容区、.dw 抽屉 body、.modal / *-mask 等浮窗、
         卡片内列表、表格 .tbl-wrap 内部滚动区；文档级整体滚动
         （登录页 / 按需滚动页）同样接管。
   行为：隐藏原生条；6px 全圆角无轨道浮层；滚动 / 方向键出现，
         静止 1s 淡出，hover 保持；可拖拽（上下 8px 呼吸位，
         最小高 40px）；拖动同步 scrollTop；absolute 不占布局宽；
         贴边：内容区 / 抽屉 2px，卡片 / 浮窗 4px；
         z-index 走 var(--z-dropdown)，随容器层叠上下文，不抢全局层。
   兼容：position:static 容器临时 relative（销毁还原）；
         祖先 transform/filter 改变 fixed 包含块时自动降级 absolute；
         ResizeObserver + scroll(passive/capture) + MutationObserver
         覆盖动态内容；页面隐藏（display:none）实例休眠，恢复即重建。
   暴露：window.DGScrollbar = { refresh() }
   ============================================================ */
(function () {
  'use strict';

  if (window.__dgScrollbarInit) return;
  window.__dgScrollbarInit = true;

  var STYLE_ID = 'dg-scrollbar-style';
  var B_RE = /\bdg-scrollbar(-thumb)?\b/;
  var KEY_RE = /^Arrow|^Page(Up|Down)$|^Home$|^End$|^Space$/;

  /* 档位 → 贴边（2.3：内容区 / 抽屉 2px，卡片 / 浮窗 4px） */
  var GAP = { main: 2, drawer: 2, popup: 4, card: 4 };
  /* 档位 → 颜色 token（2.3：内容区 / 抽屉 #DEDEDE hover #C1C1C1；
     卡片 / 浮窗 #EDEDED hover #DEDEDE；只允许 token，不硬编码 hex） */
  var CLS = { main: 'dg-scrollbar-main', drawer: 'dg-scrollbar-drawer',
              popup: 'dg-scrollbar-popup', card: 'dg-scrollbar-card' };
  /* 档位判定按类名子串：*mask 蒙层 / 浮窗 → popup；.modal 弹窗 → card；
     .dw 抽屉 → drawer；.content 内容区 → main；就近祖先优先 */
  var RULES = [
    { t: 'popup',  sub: 'mask' },
    { t: 'popup',  sub: 'pop' },
    { t: 'card',   sub: 'modal' },
    { t: 'drawer', sub: 'dw' },
    { t: 'main',   sub: 'content' }
  ];

  function byClass(el) {
    var s = ' ' + (el.className || '') + ' ';
    var i;
    for (i = 0; i < RULES.length; i++) {
      if (s.indexOf(' ' + RULES[i].sub) > -1) return RULES[i].t;
    }
    return null;
  }

  /* 档位就近判定；.content 是页面主框架，仅在它自身可滚时算 main，
     其内部嵌套的卡片/表格滚动区仍按 card（跳过 content 帧） */
  function tierOf(el) {
    var t = byClass(el);
    if (t) return t;
    var n = el.parentNode, depth = 0;
    while (n && n.nodeType === 1 && n !== document.body && depth < 24) {
      var a = byClass(n);
      if (a && a !== 'main') return a;
      n = n.parentNode;
      n = n && n.nodeType === 1 ? n : null;
      depth++;
    }
    return 'card';
  }

  function isDocScrollable() {
    var de = document.documentElement;
    return de.scrollHeight > de.clientHeight + 1;
  }

  function isVerticalScroller(el) {
    if (!el || el.nodeType !== 1) return false;
    var tag = el.tagName;
    if (tag === 'HTML' || tag === 'HEAD' || tag === 'SCRIPT' || tag === 'STYLE' ||
        tag === 'TEXTAREA' || tag === 'SELECT') return false;
    if (el.classList && el.classList.contains('dg-scrollbar')) return false;
    if (B_RE.test(el.className || '')) return false;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var oy = cs.overflowY;
    if (oy !== 'auto' && oy !== 'scroll') return false;
    if (el.clientWidth < 12 || el.clientHeight < 12) return false;
    return el.scrollHeight > el.clientHeight + 1;
  }

  function isVisible(el) {
    if (!el.isConnected) return false;
    while (el && el !== document.documentElement) {
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      el = el.parentNode;
      el = el && el.nodeType === 1 ? el : null;
    }
    return true;
  }

  /* 祖先 transform / filter / perspective 等会改变 fixed 的包含块；
     命中则滑块降级 absolute（相对容器滚动，视觉等效） */
  function fixedSafe(el) {
    var n = el ? el.parentNode : null, depth = 0;
    while (n && n.nodeType === 1 && depth < 60) {
      var cs = getComputedStyle(n);
      if (cs.transform !== 'none' || cs.filter !== 'none' ||
          cs.willChange.indexOf('transform') > -1 ||
          cs.perspective !== 'none' ||
          cs.contain.indexOf('paint') > -1 || cs.contain === 'strict') {
        return false;
      }
      n = n.parentNode;
      depth++;
    }
    return true;
  }

  /* ---------- 样式注入（只加滑块自身 + 全局隐藏原生条） ---------- */
  var CSS = [
    '*,*::before,*::after{scrollbar-width:none;}',
    '*::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important;}',
    '.dg-scrollbar{position:absolute;z-index:calc(var(--z-dropdown,1000) + 10);width:6px;',
    '  right:var(--dg-sb-gap,4px);top:0;bottom:0;padding:8px 0;box-sizing:border-box;',
    '  border-radius:var(--vx-radius-pill,9999px);pointer-events:none;}',
    '.dg-scrollbar.is-fixed{position:fixed;}',
    '.dg-scrollbar-thumb{position:absolute;left:0;width:6px;top:0;height:40px;',
    '  border-radius:var(--vx-radius-pill,9999px);background:var(--vx-gray-150);',
    '  opacity:0;transition:opacity .3s ease,background-color .15s ease;pointer-events:auto;}',
    '.dg-scrollbar-main .dg-scrollbar-thumb,.dg-scrollbar-drawer .dg-scrollbar-thumb{background:var(--vx-line-2);}',
    '.dg-scrollbar-popup .dg-scrollbar-thumb,.dg-scrollbar-card .dg-scrollbar-thumb{background:var(--vx-gray-150);}',
    '.dg-scrollbar:hover .dg-scrollbar-thumb,.dg-scrollbar.is-visible .dg-scrollbar-thumb{opacity:1;}',
    '.dg-scrollbar-main:hover .dg-scrollbar-thumb,.dg-scrollbar-drawer:hover .dg-scrollbar-thumb{background:var(--vx-gray-400);}',
    '.dg-scrollbar-popup:hover .dg-scrollbar-thumb,.dg-scrollbar-card:hover .dg-scrollbar-thumb{background:var(--vx-line-2);}',
    '.dg-scrollbar.is-drag,.dg-scrollbar.is-drag .dg-scrollbar-thumb{cursor:grabbing;}'
  ].join('\n');

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- 实例 ---------- */
  function Inst(el, tier, fixedMode) {
    this.el = el;
    this.tier = tier;
    this.fixed = !!fixedMode;
    this.visible = false;
    this.hover = false;
    this.dragging = false;
    this.hidden = false;   /* 页面隐藏 / 弹窗关闭等不可见态 */
    this.wasRelative = false;
    this.ro = null;
    this.mo = null;
    this.hideT = 0;
    this.raf = 0;
    this.needUpdate = false;
    this.h = 40;
    this.minH = 40;
    this.maxH = 0;

    var wrap = document.createElement('div');
    wrap.className = 'dg-scrollbar ' + CLS[tier];
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.setProperty('--dg-sb-gap', GAP[tier] + 'px');
    var thumb = document.createElement('div');
    thumb.className = 'dg-scrollbar-thumb';
    wrap.appendChild(thumb);

    this.wrap = wrap;
    this.thumb = thumb;

    /* 文档级实例的 bar 挂 body，无需改 html 定位 */
    if (el !== document.documentElement && !el.style.position) {
      el.style.position = 'relative';
      this.wasRelative = true;
    }
  }

  var live = {};          /* key → Inst */
  var order = [];         /* Inst[] 创建序 */
  var docInst = null;     /* 文档级（html/body）滚动实例 */

  function keyOf(el) {
    if (el.id) return el.id;
    return '__i' + (el._dgKey = (el._dgKey || 0) + 1);
  }

  function destroy(inst) {
    var el = inst.el;
    try {
      if (inst.ro) inst.ro.disconnect();
      if (inst.mo) inst.mo.disconnect();
    } catch (e) { /* ignore */ }
    inst.scrollTarget.removeEventListener('scroll', inst._onScroll, true);
    inst.thumb.removeEventListener('pointerdown', inst._onDown);
    if (inst._onOver) {
      document.removeEventListener('mouseover', inst._onOver);
      document.removeEventListener('mouseout', inst._onOut);
    } else {
      inst.hoverTarget.removeEventListener('pointerenter', inst._onEnter);
      inst.hoverTarget.removeEventListener('pointerleave', inst._onLeave);
    }
    clearTimeout(inst.hideT);
    if (inst.raf && window.cancelAnimationFrame) window.cancelAnimationFrame(inst.raf);
    if (inst.wasRelative) el.style.position = '';
    if (inst.wrap.parentNode) inst.wrap.parentNode.removeChild(inst.wrap);
    var k = keyOf(el);
    if (live[k] === inst) delete live[k];
    var ix = order.indexOf(inst);
    if (ix > -1) order.splice(ix, 1);
  }

  /* ---------- 几何 ---------- */
  function layout(inst) {
    if (!isVisible(inst.el)) { hideInst(inst); return; }
    var el = inst.el;
    var top, bottom, right, viewH;
    if (inst.fixed) {
      var r = el.getBoundingClientRect();
      top = r.top;
      bottom = window.innerHeight - r.bottom;
      right = window.innerWidth - r.right;
      viewH = window.innerHeight;
      inst.wrap.classList.add('is-fixed');
    } else {
      top = 0;
      bottom = el.clientHeight;
      right = 0;
      viewH = el.clientHeight;
      inst.wrap.classList.remove('is-fixed');
    }
    var ws = inst.wrap.style;
    ws.top = top + 'px';
    ws.bottom = bottom + 'px';
    ws.right = right + 'px';

    var maxH = viewH - 16;                    /* 上下 8px 呼吸位 */
    var minH = Math.min(40, maxH);            /* 最小高 40px */
    if (maxH <= 0) { hideInst(inst); return; }
    var sh = el.scrollHeight, ch = el.clientHeight || viewH;
    var h = sh > ch ? Math.max(minH, maxH * ch / sh) : maxH;
    var y = sh > ch ? (el.scrollTop / (sh - ch)) * (maxH - h) : 0;
    inst.minH = minH;
    inst.maxH = maxH;
    inst.h = h;
    inst.y = y;
    var ts = inst.thumb.style;
    ts.height = h + 'px';
    ts.top = y + 'px';
  }

  /* ---------- 显隐 ---------- */
  function setVisible(inst, v) {
    if (inst.visible === v) return;
    inst.visible = v;
    inst.wrap.classList.toggle('is-visible', v);
  }

  function scheduleHide(inst) {
    clearTimeout(inst.hideT);
    if (inst.hover || inst.dragging) return;
    inst.hideT = setTimeout(function () { setVisible(inst, false); }, 1000);
  }

  function showNow(inst) {
    clearTimeout(inst.hideT);
    setVisible(inst, true);
  }

  function hideInst(inst) {
    setVisible(inst, false);
    inst.hidden = true;
  }

  /* ---------- 滚动同步（rAF 节流） ---------- */
  function requestUpdate(inst) {
    if (inst.hidden) return;
    inst.needUpdate = true;
    if (inst.raf) return;
    inst.raf = (window.requestAnimationFrame || function (f) {
      return setTimeout(f, 16);
    })(function () {
      inst.raf = 0;
      if (inst.needUpdate && !inst.hidden) {
        inst.needUpdate = false;
        layout(inst);
      }
    });
  }

  /* ---------- 拖拽 ---------- */
  function setDrag(inst) {
    inst.wrap.classList.add('is-drag');
    document.body.style.userSelect = 'none';
  }
  function clearDrag(inst) {
    inst.wrap.classList.remove('is-drag');
    document.body.style.userSelect = '';
  }

  /* ---------- 创建 / 移除 ---------- */
  /* scrollTarget：scroll 事件源（容器 / window）
     hoverTarget：显隐 hover 源（普通容器 = 容器自身，文档 = 视口代理 wrap）
     拖拽永远只绑在 6px thumb 上，不拦截容器内任何点击 */
  function bindCommon(inst, scrollTarget, scrollRange, doScroll) {
    var onScroll = function () {
      if (inst.hidden) return;
      requestUpdate(inst);
      showNow(inst);
      scheduleHide(inst);
    };
    var onEnter = function () {
      if (inst.hidden) return;
      inst.hover = true;
      clearTimeout(inst.hideT);
      setVisible(inst, true);
    };
    var onLeave = function () {
      inst.hover = false;
      scheduleHide(inst);
    };
    var onDown = function (ev) {
      if (ev.button !== 0 && ev.button !== 1) return;
      ev.preventDefault();
      ev.stopPropagation();
      inst.dragging = true;
      setDrag(inst);
      var startY = ev.clientY, startST = scrollRange().st;
      var track = inst.maxH - (inst.h || 40);
      var onMove = function (e2) {
        var range = scrollRange().range;
        var t = track > 1 ? (startST + (e2.clientY - startY) * range / track) / range : 0.5;
        doScroll(Math.max(0, Math.min(range, t * range)));
        requestUpdate(inst);
      };
      var onUp = function () {
        document.removeEventListener('pointermove', onMove, true);
        document.removeEventListener('pointerup', onUp, true);
        document.removeEventListener('pointercancel', onUp, true);
        inst.dragging = false;
        clearDrag(inst);
        scheduleHide(inst);
      };
      document.addEventListener('pointermove', onMove, true);
      document.addEventListener('pointerup', onUp, true);
      document.addEventListener('pointercancel', onUp, true);
    };
    inst._onScroll = onScroll;
    inst._onEnter = onEnter;
    inst._onLeave = onLeave;
    inst._onDown = onDown;
    inst.scrollTarget = scrollTarget;
    scrollTarget.addEventListener('scroll', onScroll, true);
    inst.thumb.addEventListener('pointerdown', onDown);
    if (inst.hoverTarget === document) {
      /* pointerenter/leave 不可靠地落在 document 上，改用 over/out */
      var onOver = function () { onEnter(); };
      var onOut = function (e) { if (!e.relatedTarget) onLeave(); };
      inst._onOver = onOver;
      inst._onOut = onOut;
      document.addEventListener('mouseover', onOver);
      document.addEventListener('mouseout', onOut);
    } else {
      inst.hoverTarget.addEventListener('pointerenter', onEnter);
      inst.hoverTarget.addEventListener('pointerleave', onLeave);
    }
  }

  function createInst(el, tier, fixedMode) {
    var k = keyOf(el);
    var old = live[k];
    if (old) destroy(old);

    var inst = new Inst(el, tier, fixedMode);
    inst.hoverTarget = el;
    bindCommon(inst, el,
      function () {
        return { st: el.scrollTop, range: Math.max(1, el.scrollHeight - el.clientHeight) };
      },
      function (v) { el.scrollTop = v; });

    if (window.ResizeObserver) {
      inst.ro = new ResizeObserver(function () { requestUpdate(inst); });
      inst.ro.observe(el);
    }
    if (window.MutationObserver) {
      inst.mo = new MutationObserver(function () {
        if (inst.wrap.parentNode !== el) return;   /* 自身 position 回写跳过 */
        if (!el.isConnected) return;
        requestUpdate(inst);
      });
      inst.mo.observe(el, { childList: true, subtree: true,
                            attributes: true, attributeFilter: ['style'] });
    }

    el.appendChild(inst.wrap);
    live[k] = inst;
    order.push(inst);
    layout(inst);
    return inst;
  }

  /* 文档级实例：bar 挂 body（static，视口即包含块），滚动走 window，
     hover 走 document 的 pointerenter/leave（视口进出） */
  function createDocInst() {
    var d = new Inst(document.documentElement, 'main', false);
    document.body.appendChild(d.wrap);
    d.hoverTarget = document;
    bindCommon(d, window,
      function () {
        var de = document.documentElement;
        return { st: de.scrollTop || document.body.scrollTop,
                 range: Math.max(1, de.scrollHeight - de.clientHeight) };
      },
      function (v) {
        document.documentElement.scrollTop = v;
        window.scrollTo(0, v);
      });
    if (window.ResizeObserver) {
      d.ro = new ResizeObserver(function () { requestUpdate(d); });
      d.ro.observe(document.documentElement);
    }
    layout(d);
    return d;
  }

  /* ---------- 全量扫描 ---------- */
  function refresh() {
    ensureStyle();
    var all = document.body ? document.body.querySelectorAll('*') : [];
    var i, el, k;
    for (i = 0; i < all.length; i++) {
      el = all[i];
      k = keyOf(el);
      if (live[k]) continue;
      if (!isVerticalScroller(el)) continue;
      /* 仅当祖先滚动区与之“同一区域”（宽度几乎相等，如 overflow-x 包装层）
         时才抑制，避免重叠双滑块；页面内嵌套表格（更窄）照常创建 */
      var n = el.parentNode, suppressed = false;
      while (n && n.nodeType === 1 && n !== document.body) {
        var nk = keyOf(n);
        if ((live[nk] || isVerticalScroller(n)) &&
            Math.abs(n.clientWidth - el.clientWidth) <= 4) { suppressed = true; break; }
        n = n.parentNode;
      }
      if (suppressed) continue;
      createInst(el, tierOf(el), !fixedSafe(el));
    }
    /* 不可滚 / 被隐藏的实例清理 */
    for (i = order.length - 1; i >= 0; i--) {
      var ins = order[i];
      if (!isVisible(ins.el)) { destroy(ins); continue; }
      if (!isVerticalScroller(ins.el)) { destroy(ins); continue; }
      if (ins.hidden) { ins.hidden = false; layout(ins); }
    }
    /* 文档级整体滚动（登录页 / 按需滚动页） */
    if (isDocScrollable()) {
      if (!docInst) docInst = createDocInst();
      else { docInst.hidden = false; layout(docInst); }
    } else if (docInst) {
      var d2 = docInst;
      docInst = null;
      destroy(d2);
    }
    window.__dgSbCount = order.length + (docInst ? 1 : 0);
    return window.__dgSbCount;
  }

  /* ---------- 方向键 / 翻页键：聚焦可滚元素时出现对应滑块 ---------- */
  function onKeydown(ev) {
    if (!KEY_RE.test(ev.key)) return;
    var el = ev.target;
    while (el && el !== document) {
      var k = keyOf(el);
      if (live[k]) { showNow(live[k]); scheduleHide(live[k]); return; }
      el = el.parentNode;
      el = el && el.nodeType === 1 ? el : null;
    }
    if (docInst) { showNow(docInst); scheduleHide(docInst); }
  }

  /* ---------- 启动 ---------- */
  function boot() {
    ensureStyle();
    refresh();
    window.addEventListener('keydown', onKeydown, true);
    window.addEventListener('resize', function () {
      var i;
      for (i = 0; i < order.length; i++) requestUpdate(order[i]);
      if (docInst) requestUpdate(docInst);
    }, true);
    /* 轮询兜底：新表格 / 新弹窗 / 页面切换自动接管（600ms，rAF 节拍） */
    var last = 0;
    function poll(ts) {
      if (ts - last > 600) {
        last = ts;
        try { refresh(); } catch (e) { /* ignore */ }
      }
      if (window.requestAnimationFrame) window.requestAnimationFrame(poll);
      else setTimeout(function () { poll(Date.now()); }, 600);
    }
    poll(Date.now());
  }

  window.DGScrollbar = {
    refresh: function () { return refresh(); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
