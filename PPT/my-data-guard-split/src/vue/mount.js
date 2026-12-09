/* Vue 挂载引导（免构建）
 *
 * 约定：页面里 DG-VUE 标记（见 build.py 文件头）由 build.py 替换成
 *   一个 type=application/json 的 spec 脚本标签（id=dg-spec-{id}）
 *
 * 这里找到每个 dg-spec-*，**挂到它的父元素上**（即原来的 .tbl-wrap），
 * 这样 <table> 仍是 .dg-table-host 的直接子元素，
 * `.page .tbl-wrap > table.tbl` 这类直接子代选择器不会失效。
 *
 * 对外 API（给老代码灌行数据，保持 tkRender 等函数名与行为不变）：
 *   DG.setRows(id, rows)    用新行数据重渲染（rows 结构见 DgTable.js 注释）
 *   DG.has(id)              该表是否已切到 Vue
 * 找不到 Vue 时安静退出，未切换的表格仍由 dg_table.py 静态渲染。
 */
(function (global) {
  'use strict';

  var APPS = {};

  function boot() {
    var V = global.Vue;
    if (!V || !global.DgTable) { return; }

    var specs = document.querySelectorAll('script[type="application/json"][id^="dg-spec-"]');
    for (var i = 0; i < specs.length; i++) {
      var node = specs[i];
      var parent = node.parentElement;
      if (!parent) { continue; }

      var spec;
      try { spec = JSON.parse(node.textContent); } catch (e) {
        if (global.console) { console.warn('[DgTable] spec 解析失败', node.id, e); }
        continue;
      }

      var id = node.id.replace(/^dg-spec-/, '');

      /* 挂到游离 fragment，再把产物原位换回 spec 脚本节点。
         **不往 .tbl-wrap 里再套一层容器** —— 样式表大量使用
         `.tbl-wrap > table.tbl` 直接子代选择器（行高/列宽/mono 字体），
         多一层就会全部失效。mount 到 fragment 也不会清除父容器的其它子节点
         （老代码如 it2.js 的 renderTplPage 可能在同一个容器里追加别的 DOM）。 */
      var frag = parent.ownerDocument.createDocumentFragment();

      /* 用响应式 state 驱动（不依赖 app 内部实例）：
         老代码 DG.setRows(id, rows) 改 state.rows → Vue 自动重渲染。
         注意：每张表的 spec/state 必须由 IIFE 独立捕获，
         否则 var 会共享同一变量，所有表都会渲染最后一张的 spec。 */
      var app = (function (spec, frag) {
        var state = V.reactive({ rows: spec.rows || [] });
        var Root = {
          render: function () {
            var h = V.h;
            return h(global.DgTable, { spec: spec, rows: state.rows });
          }
        };
        var a = V.createApp(Root);
        a.mount(frag);
        return { app: a, state: state, spec: spec };
      })(spec, frag);
      APPS[id] = app;
      parent.replaceChild(frag, node);
    }
  }

  var DG = {
    has: function (id) { return Object.prototype.hasOwnProperty.call(APPS, id); },
    /** 灌入行数据并重渲染；table 未切换到 Vue 时返回 false，调用方自行回退 */
    setRows: function (id, rows) {
      var rec = APPS[id];
      if (!rec) { return false; }
      rec.state.rows = rows || [];
      return true;
    }
  };
  global.DG = DG;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})(window);
