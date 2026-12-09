/* DgTable —— 免构建全局版 Vue 表格组件（不依赖任何构建工具）
 *
 * 用法（页面里）:  在 .tbl-wrap 内写 DG-VUE 标记（见 build.py 文件头）
 * build.py 把它换成 一个 type=application/json 的 spec 脚本标签（id=dg-spec-xxx），
 * mount.js 把组件挂到该 script 的父元素（.tbl-wrap）上，
 * 保证 <table> 仍是 .tbl-wrap 的直接子元素（`.page .tbl-wrap > table.tbl` 选择器不失效）。
 *
 * 数据两部分：
 *   spec  —— 静态骨架：table/colgroup/head/tbody 的 class、style、列宽、data-page-node-id
 *   rows  —— 行数据：可由静态 spec 的 rows 提供，也可由老代码 window.dgTableRows(id, rows) 运行时灌入
 *
 * 单元格（cell）形态（缺省 type 视为 'text'）：
 *   {type:'text',   text}                                       纯文本
 *   {type:'fname',  main, sub}                                  <div class="fname"><b>..</b><span>..</span></div>
 *   {type:'badge',  elCls, text, elStyle}                        <span class="stt ok">..</span>
 *   {type:'styled', elCls, elStyle, text}                        <span style=..>..</span>
 *   {type:'part',   tag, cls, style, text, onclick, inner}       任意单元素（tag 默认 span）
 *   {type:'seq',    parts:[part, …]}                             同一 <td> 里并排多个元素
 *   {type:'html',   html}                                        兜底，原样 v-html（仅用于可信静态内容）
 * 任意 cell 可带 cls/style/nodeId 描述 <td> 自身。
 *
 * 设计约束：
 *   1. 所有 data-page-node-id 逐字保留（设计稿溯源锚点）
 *   2. 运行时数据只通过 props 传入，不用 innerHTML 拼接
 */

(function (global) {
  'use strict';

  var DgTable = {
    name: 'DgTable',
    props: {
      spec: { type: Object, required: true },
      rows: { type: Array, default: null }      // 运行时行数据；为空则用 spec.rows
    },
    computed: {
      tr: function () { return this.spec.table || {}; },
      cg: function () { return this.spec.colgroup || {}; },
      th: function () { return this.spec.head || {}; },
      tb: function () { return this.spec.tbody || {}; },
      dataRows: function () {
        if (this.rows !== null && this.rows !== undefined) { return this.rows; }
        return this.spec.rows || [];
      },
      columns: function () { return this.th.cells || []; },
      widths: function () { return this.cg.widths || []; }
    },
    methods: {
      /** part/seq 的 cls/style 属于内部元素，不能落在 td 上 */
      partish: function (cell) {
        return !!cell && (cell.type === 'part' || cell.type === 'seq');
      },
      /** 执行老的 onclick 字符串（如 "tkOpen('WO-101901')"），保持与原页面行为一致。
       *  new Function 的全局作用域即 window，故 cfgToggle/tkOpen 等全局函数可直接解析；
       *  this 绑定到被点元素，兼容 onclick="cfgToggle('ticket',0,this)" 这类写法。 */
      runOn: function (code, ev) {
        if (!code) { return; }
        try {
          var fn = new Function('event', code);
          fn.call(ev && ev.currentTarget, ev);
        } catch (e) {
          if (window.console) { console.warn('[DgTable] onclick 执行失败:', code, e); }
        }
      }
    },
    template: [
      '<table :class="tr.cls" :style="tr.style" :data-page-node-id="tr.nodeId">',
      // ---- colgroup ----
      '<colgroup v-if="widths.length" :data-page-node-id="cg.nodeId">',
      '<col v-for="(w, i) in widths" :key="i" :style="{ width: w }">',
      '</colgroup>',
      // ---- thead ----
      '<thead v-if="columns.length" :data-page-node-id="th.nodeId">',
      '<tr :data-page-node-id="th.rowNodeId">',
      '<th v-for="(c, i) in columns" :key="i"',
      ' :class="c.cls" :style="c.style" :data-page-node-id="c.nodeId">{{ c.title }}</th>',
      '</tr>',
      '</thead>',
      // ---- tbody ----
      '<tbody :id="tb.id || undefined" :data-page-node-id="tb.nodeId">',
      '<tr v-for="(row, ri) in dataRows" :key="ri" :class="row.cls" :data-page-node-id="row.nodeId">',
      '<td v-for="(cell, ci) in row.cells" :key="ci"',
      /* part / seq 单元格的 cls/style 属于内部元素（span 等），不能同时套到 td 上，
         否则 class 会被渲染两遍（如 .sw 计数翻倍）。 */
      ' :class="partish(cell) ? undefined : cell.cls" :style="partish(cell) ? undefined : cell.style"',
      ' :colspan="cell.colspan || undefined"',
      ' :data-page-node-id="cell.nodeId">',
      '<div v-if="cell.type === \'fname\'" class="fname" :data-page-node-id="cell.divNodeId">',
      '<b :data-page-node-id="cell.mainNodeId">{{ cell.main }}</b>',
      '<span :data-page-node-id="cell.subNodeId">{{ cell.sub }}</span>',
      '</div>',
      /* part / seq：老代码给的是 onclick="tkOpen(\'WO-…\')" 这样的**字符串**。
         动态组件上的 :onclick 会被 Vue 当作事件监听函数，不能直传；
         用 v-on="{click: fn}" 绑定一个按字符串解析的函数（见 methods.runOn）。 */
      '<component v-else-if="cell.type === \'part\'" :is="cell.tag || \'span\'"',
      ' :class="cell.cls" :style="cell.style"',
      ' v-on="{ click: cell.onclick ? ev => runOn(cell.onclick, ev) : null }"',
      ' :data-page-node-id="cell.nodeId">{{ cell.text }}</component>',
      '<template v-else-if="cell.type === \'seq\'">',
      '<component v-for="(p, pi) in cell.parts" :key="pi" :is="p.tag || \'span\'"',
      ' :class="p.cls" :style="p.style"',
      ' v-on="{ click: p.onclick ? ev => runOn(p.onclick, ev) : null }"',
      ' :data-page-node-id="p.nodeId">{{ p.text }}</component>',
      '</template>',
      '<template v-else-if="cell.type === \'html\'"><span v-html="cell.html"></span></template>',
      '<span v-else-if="cell.type === \'badge\' || cell.type === \'styled\'"',
      ' :class="cell.elCls" :style="cell.elStyle" :data-page-node-id="cell.elNodeId">{{ cell.text }}</span>',
      '<template v-else>{{ cell.text }}</template>',
      '</td>',
      '</tr>',
      // 无数据时的空态行
      '<tr v-if="!dataRows.length && spec.emptyRow" :data-page-node-id="spec.emptyRow.nodeId">',
      '<td :colspan="spec.emptyRow.colspan || columns.length" :style="spec.emptyRow.style">',
      '{{ spec.emptyRow.text }}</td>',
      '</tr>',
      '</tbody>',
      '</table>'
    ].join('')
  };

  global.DgTable = DgTable;
  return DgTable;
})(window);
