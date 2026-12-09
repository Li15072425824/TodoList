/* ============================================================
   DGTable · 表格公共组件（运行时）
   —— dg_table.py 的 JS 孪生实现：同一份 spec，两边输出必须一致
   —— 静态表在构建期由 build.py 展开；运行时动态表用本组件拼装

   用法:
     DGTable.html(spec)               → 返回 <table> markup 字符串
     DGTable.render(el, spec)         → 写入 el（id 或 DOM），返回 table 节点
     DGTable.paint(el, spec, list, fn)→ 渲染骨架 + 用 rows() 生成的行
     DGTable.rows(list, mapFn)        → 由单元格数组生成 <tr> 串
     DGTable.pager({total,size,page,onGo}) → 分页条

   spec 见 dg_table.py 文件头（mode/attrs/seams/cols|colRaw/head|theadRaw/body/empty）
   ============================================================ */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---- 开标签：attrs 优先（保原属性顺序），否则 cls/id/style ---- */
  function openTag(spec) {
    if (spec.attrs) {
      var pairs = spec.attrs.map(function (a) { return [a[0], a[1]]; });
      if (spec.layout === 'fixed') {
        var hasTL = pairs.some(function (p) {
          return p[0] === 'style' && /table-layout/.test(p[1] || '');
        });
        if (!hasTL) {
          var hit = false;
          pairs.forEach(function (p) {
            if (p[0] === 'style') {
              p[1] = (p[1] && !/;$/g.test(p[1]) ? p[1] + ';' : p[1]) + 'table-layout:fixed;';
              hit = true;
            }
          });
          if (!hit) pairs.push(['style', 'table-layout:fixed;']);
        }
      }
      var body = pairs.map(function (p) {
        return ' ' + p[0] + '="' + p[1] + '"';
      }).join('');
      return '<table' + (body ? ' ' + body.replace(/^\s+/, '') : '') + '>';
    }
    var attrs = [];
    if (spec.cls) attrs.push('class="' + spec.cls + '"');
    if (spec.id) attrs.push('id="' + spec.id + '"');
    var style = spec.style || '';
    if (spec.layout === 'fixed' && style.indexOf('table-layout') < 0) {
      style = (style && !/;$/g.test(style) ? style + ';' : style) + 'table-layout:fixed;';
    }
    if (style) attrs.push('style="' + style + '"');
    return '<table' + (attrs.length ? ' ' + attrs.join(' ') : '') + '>';
  }

  /* ---- colgroup ---- */
  function colgroup(spec) {
    if (spec.colRaw) return spec.colRaw;
    var cols = spec.cols;
    if (!cols || !cols.length) return '';
    return '<colgroup>' + cols.map(function (w) {
      return '<col style="width:' + (typeof w === 'object' ? w.w : w) + '">';
    }).join('') + '</colgroup>';
  }

  /* ---- thead ---- */
  function thead(spec) {
    if (spec.theadRaw) return spec.theadRaw;
    if (spec.headRaw) return '<thead><tr>' + spec.headRaw.trim() + '</tr></thead>';
    if (!spec.head || !spec.head.length) return '';
    return '<thead><tr>' + spec.head.map(function (h) {
      return '<th>' + esc(h) + '</th>';
    }).join('') + '</tr></thead>';
  }

  function ncols(spec) {
    if (spec.cols && spec.cols.length) return spec.cols.length;
    if (spec.head && spec.head.length) return spec.head.length;
    if (spec.headRaw) return (spec.headRaw.split('<th').length - 1);
    var m = /colspan="(\d+)"/.exec(spec.body || '');
    return m ? parseInt(m[1], 10) : 1;
  }

  /* ---- 空状态行 ---- */
  function emptyRow(spec) {
    var e = spec.empty;
    if (!e) return '';
    if (typeof e === 'string') return e;
    var extra = e.cls ? ' class="' + e.cls + '"' : '';
    var pad = e.pad || '18px';
    var h = '<tr' + extra + '><td colspan="' + (e.colspan || ncols(spec)) +
      '" style="text-align:center;color:var(--ink-4);padding:' + pad + ';font-size:11.5px;">' +
      esc(e.text || '');
    if (e.action) {
      h += ' <span class="link" onclick="' + e.action.onclick + '">' +
        esc(e.action.label || '查看') + '</span>';
    }
    return h + '</td></tr>';
  }

  /* ---- tbody：empty 行插在 tbody 起始标签之后 ---- */
  function bodyOf(spec, rowsHtml) {
    var b = spec.body || '<tbody></tbody>';
    if (rowsHtml != null) b = b.replace(/(<tbody[^>]*>)([\s\S]*)<\/tbody>/,
      function (_, o, inner) { return o + rowsHtml + '</tbody>'; });
    if (!spec.empty) return b;
    var m = /(<tbody[^>]*>)([\s\S]*)/.exec(b);
    if (m) return m[1] + emptyRow(spec) + m[2];
    return '<tbody>' + emptyRow(spec) + '</tbody>';
  }

  /* ---- 到 <tbody> 之前的骨架：表头静态 + 行动态拼接时用 ---- */
  function head(spec) {
    var s = spec.seams || {};
    return openTag(spec) + (s.pre || '')
      + colgroup(spec) + (s.mid1 || '')
      + thead(spec) + (s.mid2 || '');
  }

  /* ---- 整张表 ---- */
  function html(spec) {
    if (spec.mode === 'raw' && spec.open != null) {
      return '<table' + spec.open + '>' + (spec.inner || '') + '</table>';
    }
    return head(spec) + bodyOf(spec) + ((spec.seams || {}).post || '') + '</table>';
  }

  function htmlWrapped(spec) {
    var cls = spec.wrap === false ? null : (spec.wrap || 'tbl-wrap');
    var t = html(spec);
    return cls ? '<div class="' + cls + '">' + t + '</div>' : t;
  }

  function render(el, spec) {
    var node = typeof el === 'string' ? document.getElementById(el) : el;
    if (!node) { console.warn('DGTable.render: 节点不存在', el); return null; }
    node.innerHTML = html(spec);
    return node.querySelector('table');
  }

  /* ---- 骨架 + 动态行：替换 tbody 内容（保留 id / data 属性 / empty 行）---- */
  function paint(el, spec, list, mapFn) {
    var node = typeof el === 'string' ? document.getElementById(el) : el;
    if (!node) { console.warn('DGTable.paint: 节点不存在', el); return null; }
    var markup = html(Object.assign({}, spec, { empty: null }));
    node.innerHTML = markup;
    var tb = node.querySelector('tbody');
    if (tb) {
      tb.innerHTML = (list && list.length)
        ? rows(list, mapFn)
        : (spec.empty ? emptyRow(spec) : '');
    }
    return node.querySelector('table');
  }

  /* ---- 行生成器：业务只写单元格，骨架由组件负责 ----
     mapFn 返回数组时，元素可为:
       null / 字符串            → <td>转义文本</td>
       {text|html, cls}         → <td class=cls>内容</td>
       "<td …>…</td>"           → 原样使用（需要 colspan/rowspan 时） */
  function rows(list, mapFn) {
    return list.map(function (item, i) {
      var cells = mapFn(item, i);
      if (Array.isArray(cells)) {
        return '<tr>' + cells.map(function (c) {
          if (c == null) return '<td></td>';
          if (typeof c === 'string' && /^<td[\s>]/.test(c)) return c;
          if (typeof c === 'string') return '<td>' + esc(c) + '</td>';
          return '<td' + (c.cls ? ' class="' + c.cls + '"' : '') + '>' +
            (c.html != null ? c.html : esc(c.text)) + '</td>';
        }).join('') + '</tr>';
      }
      return cells;
    }).join('');
  }

  /* ---- 分页器 ---- */
  function pager(opts) {
    var total = opts.total, size = opts.size, page = opts.page;
    var go = opts.onGo || 'false';
    var pages = Math.max(1, Math.ceil(total / size));
    if (page > pages) page = pages;
    var nav = '<span class="pg" onclick="' + go + '(' + Math.max(1, page - 1) + ')">‹</span>';
    for (var i = 1; i <= pages; i++) {
      if (pages > 7 && i > 2 && i < pages && Math.abs(i - page) > 1) {
        if (i === 3) nav += '<span style="padding:0 2px;color:var(--ink-4);">…</span>';
        continue;
      }
      nav += '<span class="pg' + (i === page ? ' on' : '') + '" onclick="' +
        go + '(' + i + ')">' + i + '</span>';
    }
    nav += '<span class="pg" onclick="' + go + '(' + Math.min(pages, page + 1) + ')">›</span>';
    return nav;
  }

  global.DGTable = {
    head: head, html: html, htmlWrapped: htmlWrapped, render: render, paint: paint,
    rows: rows, emptyRow: emptyRow, pager: pager, esc: esc,
    _openTag: openTag, _colgroup: colgroup, _thead: thead,
    _body: bodyOf, _ncols: ncols
  };
})(window);
