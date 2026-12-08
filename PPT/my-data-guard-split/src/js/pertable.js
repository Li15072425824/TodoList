/* ============================================================
   DataGuard v5 · 步骤 1 输入物上传 + 表清单
   - 两种方式二选一：批量上传多个表的 DDL / 需求文档，或按表在清单里单独上传
   - 文件名含表英文名或中文名即自动匹配；.sql 会解析 CREATE TABLE 与时间字段
   - 表清单列：表名 / DDL（必传）/ 需求文档（可选）/ 时间字段 / 体检方式 / 数据量 / 操作
   ============================================================ */
(function () {
  var STATE = {};        // en -> { ddl:[name], prd:[name], tf, tfs:[], mode, rows }
  var ROW_OPTS = ['1K', '5K', '1W', '2W'];
  var ROW_LB = { '1K': '1000', '5K': '5000', '1W': '1万', '2W': '2万' };
  var PRESET = {
    'ods_plm_work_order': { ddl: ['ods_plm_work_order.sql'], prd: ['生产工单需求说明_v2.3.docx'] }
  };

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tblMeta(en) {
    for (var i = 0; i < OBTBL.length; i++) if (OBTBL[i].en === en) return OBTBL[i];
    return { en: en, cn: en, schema: '' };
  }
  function infoFields(en) {
    return (typeof OBINFO !== 'undefined' && OBINFO[en] && OBINFO[en].fields) ? OBINFO[en].fields : [];
  }
  function timeFields(en) {
    if (STATE[en] && STATE[en].tfs && STATE[en].tfs.length) return STATE[en].tfs;
    var out = [];
    infoFields(en).forEach(function (f) {
      var nm = f[0], ty = String(f[1] || '').toUpperCase();
      if (/DATE|TIME/.test(ty) || /^(dt|pt|ds)$/.test(nm)) out.push(nm);
    });
    return out.length ? out : ['updated_at', 'created_at', 'dt'];
  }
  function st(en) {
    if (!STATE[en]) {
      var p = PRESET[en] || {};
      var tfs = timeFields(en);
      STATE[en] = {
        ddl: (p.ddl || []).slice(),
        prd: (p.prd || []).slice(),
        tf: tfs[0],
        tfs: tfs,
        mode: '随机抽样',
        rows: '2W'
      };
    }
    return STATE[en];
  }
  function selectedList() {
    var out = [];
    OBTBL.forEach(function (t) { if (OBSel[t.en]) out.push(t.en); });
    return out;
  }
  function target() {
    var act = (typeof window.obActive === 'function') ? window.obActive() : null;
    if (act && OBSel[act]) return act;
    var out = null;
    OBTBL.forEach(function (t) { if (OBSel[t.en] && !out) out = t.en; });
    return out;
  }

  /* ---------------- 表清单渲染 ---------------- */
  function fileCell(c, kind, en) {
    var files = kind === 'ddl' ? c.ddl : c.prd;
    var h = '<div class="pk-files">';
    files.forEach(function (f, i) {
      h += '<span class="pk-fch on" title="' + esc(f) + '">'
        + esc(f.length > 20 ? f.slice(0, 17) + '…' : f)
        + '<i onclick="event.stopPropagation();pkDelFile(\'' + en + '\',\'' + kind + '\',' + i + ')">✕</i></span>';
    });
    if (!files.length) {
      var miss = kind === 'ddl';
      h += '<span class="pk-fadd"' + (miss ? ' style="color:#B45309;"' : '') + ' onclick="event.stopPropagation();pkUpload(\'' + kind + '\',\'' + en + '\')">'
        + '＋ ' + (kind === 'ddl' ? 'DDL' : '需求文档') + '</span>';
    }
    h += '</div>';
    return h;
  }

  function renderRows() {
    var tb = el('pkRows');
    if (!tb) return;
    var list = selectedList();
    var tgt = target();

    if (!list.length) {
      tb.innerHTML = '<tr><td colspan="8" style="padding:36px 10px;text-align:center;color:var(--ink-4);font-size:11.5px;line-height:1.9;">尚未选择表<br>在左侧勾选数据表，或直接批量上传 DDL / 需求文档自动匹配</td></tr>';
    } else {
      tb.innerHTML = list.map(function (en) {
        var t = tblMeta(en), c = st(en), fs = timeFields(en), isT = en === tgt;
        var quantity = c.mode === '随机抽样'
          ? '<select class="pk-sel" onchange="pkSetRows(\'' + en + '\',this.value)" title="随机抽样的数据量上限">'
            + ROW_OPTS.map(function (v) {
              return '<option value="' + v + '"' + (c.rows === v ? ' selected' : '') + '>' + ROW_LB[v] + '</option>';
            }).join('') + '</select>'
          : '<span class="pk-dash" title="仅「随机抽样」需要配置抽样数据量">—</span>';
        var ddlOk = c.ddl.length > 0;
        return '<tr class="pk-row' + (isT ? ' target' : '') + '">'
          + '<td class="pk-tname"><div class="cn">' + esc(t.cn)
          + (ddlOk ? '' : '<span class="pick" style="color:#B45309;background:#FDF3E4;">待补 DDL</span>')
          + '</div><div class="en">' + esc(t.en) + '</div></td>'
          + '<td>' + fileCell(c, 'ddl', en) + '</td>'
          + '<td>' + fileCell(c, 'prd', en) + '</td>'
          + '<td><select class="pk-sel" onchange="pkSetMode(\'' + en + '\',this.value)">'
          + '<option' + (c.mode === '按时间范围' ? ' selected' : '') + '>按时间范围</option>'
          + '<option' + (c.mode === '全量' ? ' selected' : '') + '>全量</option>'
          + '<option' + (c.mode === '随机抽样' ? ' selected' : '') + '>随机抽样</option>'
          + '</select></td>'
          + '<td>' + quantity + '</td>'
          + (c.mode === '按时间范围'
            ? '<td><select class="pk-sel" onchange="pkSetTf(\'' + en + '\',this.value)">'
              + fs.map(function (f) { return '<option' + (c.tf === f ? ' selected' : '') + '>' + esc(f) + '</option>'; }).join('')
              + '</select></td>'
            : '<td><span class="pk-dash" title="仅「按时间范围」体检方式需要填写">—</span></td>')
          + '<td>' + (c.mode === '按时间范围'
            ? '<span class="pk-range-btn" onclick="pkOpenRange(event,this,\'' + en + '\')" title="' + esc((c.rng1||'2026-11-01') + ' ~ ' + (c.rng2||'2026-11-30')) + '">' + esc((c.rng1||'2026-11-01') + ' ~ ' + (c.rng2||'2026-11-30'))


            : '<span class="pk-dash" title="仅「按时间范围」体检方式需要填写">—</span>') + '</td>'
          + '<td><span class="pk-x" onclick="event.stopPropagation();pkRemoveRow(\'' + en + '\')" title="从清单移除">移除</span></td>'
          + '</tr>';
      }).join('');
    }

    Array.prototype.forEach.call(tb.querySelectorAll('tr.pk-row'), function (tr, i) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('select') || e.target.closest('.pk-fch') || e.target.closest('.pk-fadd') || e.target.closest('.pk-x')) return;
        window.pkPickTarget(list[i]);
      });
    });

    if (el('pkCnt')) el('pkCnt').textContent = list.length;
    var okDdl = list.filter(function (en) { return st(en).ddl.length; }).length;
    var okPrd = list.filter(function (en) { return st(en).prd.length; }).length;
    if (el('pkProg')) el('pkProg').innerHTML = 'DDL <b>' + okDdl + '</b>/' + list.length + ' · 需求文档 <b>' + okPrd + '</b>/' + list.length;
    renderTarget();
  }

  function renderTarget() {
    var en = target();
    var t = en ? tblMeta(en) : null;
    if (el('pkUpTarget')) el('pkUpTarget').textContent = t ? ('当前表：' + t.cn + ' · ' + t.en) : '当前表：—';
  }

  window.pkRender = renderRows;

  /* ---------------- 交互 ---------------- */
  window.pkPickTarget = function (en) {
    if (typeof window.obSetActive === 'function') window.obSetActive(en);
    renderRows();
  };
  window.pkSetTf = function (en, v) { st(en).tf = v; renderRows(); };
  /* v44 · 时间范围：仅「按时间范围」体检方式需要填写 */
  /* v86 · 时间范围：点击弹日期区间浮层（挂 body 避免被 .content 裁剪） */
  window.pkOpenRange = function (ev, btn, en) {
    ev.stopPropagation();
    var c = st(en), pop = document.getElementById('pkRangePop');
    if (!pop) {
      pop = document.createElement('div'); pop.id = 'pkRangePop'; pop.className = 'pk-range-pop';
      pop.innerHTML = '<div class="pk-rp-hd">选择时间范围</div>'
        + '<div class="pk-rp-row"><span>开始</span><input type="date" id="pkRp1"></div>'
        + '<div class="pk-rp-row"><span>结束</span><input type="date" id="pkRp2"></div>'
        + '<div class="pk-rp-ft"><button class="pk-rp-cancel">取消</button><button class="pk-rp-ok">确定</button></div>';
      document.body.appendChild(pop);
      pop.querySelector('.pk-rp-cancel').onclick = function () { pop.style.display = 'none'; };
      pop.querySelector('.pk-rp-ok').onclick = function () {
        var a = pop.querySelector('#pkRp1').value, b = pop.querySelector('#pkRp2').value;
        if (a && b && a > b) { toast('开始日期不能晚于结束日期'); return; }
        pkSetRange(pop._en, 0, a); pkSetRange(pop._en, 1, b);
        pop.style.display = 'none'; renderRows(); toast('时间范围已更新');
      };
      document.addEventListener('mousedown', function (e) {
        if (pop.style.display === 'block' && !pop.contains(e.target) && !(e.target.closest && e.target.closest('.pk-range-btn'))) pop.style.display = 'none';
      });
    }
    var r = btn.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 262)) + 'px';
    pop.style.top = (r.bottom + 6 + 160 > window.innerHeight ? Math.max(8, r.top - 166) : r.bottom + 6) + 'px';
    pop.querySelector('#pkRp1').value = c.rng1 || '2026-11-01';
    pop.querySelector('#pkRp2').value = c.rng2 || '2026-11-30';
    pop._en = en; pop.style.display = 'block';
  };

  window.pkSetRange = function (en, i, v) {
    var c = st(en); if (!c.rng) c.rng = {};
    if (v) v = v.replace(/\./g, '-');
    if (i === 0) c.rng1 = v; else c.rng2 = v;
  };
  window.pkSetMode = function (en, v) {
    st(en).mode = v;
    if (v === '全量') toast('「' + tblMeta(en).cn + '」改为全量体检：数据量固定为 —');
    if (v === '随机抽样') toast('「' + tblMeta(en).cn + '」改为随机抽样：请在「数据量」列配置抽样规模');
    renderRows();
  };
  window.pkSetRows = function (en, v) { st(en).rows = v; renderRows(); };
  window.pkRemoveRow = function (en) {
    delete OBSel[en];
    if (typeof window.obSetActive === 'function') window.obSetActive(null);
    window.obRenderList();
    toast('已从表清单移除：' + tblMeta(en).en);
  };
  window.pkDelFile = function (en, kind, i) {
    var c = st(en);
    var files = kind === 'ddl' ? c.ddl : c.prd;
    var nm = files[i];
    files.splice(i, 1);
    renderRows();
    toast('已移除文件：' + nm);
  };

  /* ---------------- 单个文件选择器 ---------------- */
  function picker(kind, en, cb) {
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.multiple = true;
    inp.style.display = 'none';
    inp.accept = kind === 'ddl' ? '.sql,.txt' : '.doc,.docx,.pdf,.xls,.xlsx,.md,.txt';
    inp.addEventListener('change', function () {
      var files = Array.prototype.slice.call(inp.files);
      if (files.length) cb(files, kind, en);
      document.body.removeChild(inp);
    });
    document.body.appendChild(inp);
    inp.click();
  }

  window.pkUpload = function (kind, en) {
    var t = en || target();
    if (!t) { toast('请先在左侧选择要体检的数据表'); return; }
    if (typeof window.obSetActive === 'function') window.obSetActive(t);
    picker(kind, t, function (files, k, tb) {
      applyFiles(files, tb, k).then(function (n) {
        toast((k === 'ddl' ? 'DDL 已上传 ' : '需求文档已上传 ') + n + ' 个文件');
      });
    });
  };

  /* ---------------- 批量上传 ---------------- */
  window.pkBatchPick = function () {
    picker('batch', null, function (files) { applyBatch(files); });
  };

  function extOf(name) { var m = /\.([^.]+)$/.exec(name); return m ? m[1].toLowerCase() : ''; }
  function kindOf(name) {
    var e = extOf(name);
    return (e === 'sql') ? 'ddl' : 'prd';
  }
  function matchTable(name) {
    var base = name.replace(/\.[^.]+$/, '');
    var low = base.toLowerCase();
    var i, t;
    for (i = 0; i < OBTBL.length; i++) { t = OBTBL[i]; if (low.indexOf(String(t.en).toLowerCase()) >= 0) return t; }
    for (i = 0; i < OBTBL.length; i++) { t = OBTBL[i]; if (t.cn && base.indexOf(t.cn) >= 0) return t; }
    return null;
  }
  function parseDdl(text) {
    var out = { table: '', timeFields: [] };
    var m = /create\s+table\s+(?:if\s+not\s+exists\s+)?([\w.`"]+)/i.exec(text);
    if (m) out.table = m[1].replace(/[`"]/g, '').split('.').pop();
    var re = /(?:^|[\s,(])([a-z_][\w]*)\s+(date|datetime|timestamp|time)\b/gi, r;
    while ((r = re.exec(text))) {
      if (out.timeFields.indexOf(r[1]) < 0) out.timeFields.push(r[1]);
    }
    return out;
  }
  function readText(file) {
    return new Promise(function (res) {
      if (!/\.(sql|txt|md)$/i.test(file.name)) { res(''); return; }
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result || '')); };
      fr.onerror = function () { res(''); };
      fr.readAsText(file.slice(0, 200000));
    });
  }
  function ensureTable(en, cn, schema) {
    var t = null;
    for (var i = 0; i < OBTBL.length; i++) if (OBTBL[i].en === en) t = OBTBL[i];
    if (!t) {
      t = { en: en, cn: cn || en, schema: schema || (en.split('_')[0] || 'ods') };
      OBTBL.push(t);
    }
    OBSel[en] = 1;
    return t;
  }

  function applyFiles(files, en, kind) {
    var c = st(en);
    var bucket = kind === 'ddl' ? c.ddl : c.prd;
    var jobs = files.map(function (f) {
      var k = kind || kindOf(f.name);
      var b = k === 'ddl' ? c.ddl : c.prd;
      if (b.indexOf(f.name) < 0) b.push(f.name);
      if (k === 'ddl') {
        return readText(f).then(function (txt) {
          if (!txt) return;
          var p = parseDdl(txt);
          if (p.timeFields.length) {
            c.tfs = p.timeFields;
            if (p.timeFields.indexOf(c.tf) < 0) c.tf = p.timeFields[0];
          }
        });
      }
      return Promise.resolve();
    });
    return Promise.all(jobs).then(function () {
      renderRows();
      return files.length;
    });
  }

  function applyBatch(files) {
    var results = [];
    var jobs = files.map(function (f) {
      var kind = kindOf(f.name);
      var hit = matchTable(f.name);
      return readText(f).then(function (txt) {
        var parsed = (kind === 'ddl' && txt) ? parseDdl(txt) : { table: '', timeFields: [] };
        var en = hit ? hit.en : '';
        if (!en && parsed.table) {
          for (var i = 0; i < OBTBL.length; i++) {
            if (OBTBL[i].en === parsed.table) { en = OBTBL[i].en; break; }
          }
        }
        var t = en ? tblMeta(en) : null;
        /* 只回填左侧已勾选的表；未勾选 / 未匹配的文件一律跳过，不新增接入表记录 */
        if (!en || !OBSel[en]) {
          results.push({ file: f.name, cn: t ? t.cn : f.name, kind: kind, ok: false });
          return;
        }
        var c = st(en);
        var bucket = kind === 'ddl' ? c.ddl : c.prd;
        if (bucket.indexOf(f.name) < 0) bucket.push(f.name);
        if (kind === 'ddl' && parsed.timeFields.length) {
          c.tfs = parsed.timeFields;
          c.tf = parsed.timeFields[0];
        }
        results.push({ file: f.name, cn: t.cn, en: en, kind: kind, ok: true });
      });
    });
    return Promise.all(jobs).then(function () {
      var okN = results.filter(function (r) { return r.ok; }).length;
      var skipN = results.length - okN;
      renderBatchRes(results);
      window.obRenderList();
      renderRows();
      if (typeof window.obSetActive === 'function' && results.length) {
        var firstOk = results.filter(function (r) { return r.ok; })[0];
        if (firstOk) window.obSetActive(firstOk.en);
      }
      var ddlOk=results.filter(function(r){return r.ok&&r.kind==='ddl';});
      var prdOk=results.filter(function(r){return r.ok&&r.kind==='prd';});
      var dgt=function(m,tp){ if(typeof dgToast==='function') dgToast(m,{type:tp}); else toast(m); };
      if(ddlOk.length){ var df=ddlOk.length===1?ddlOk[0].file:(ddlOk.length+'个文件'); dgt('DDL ['+df+'] 已匹配 '+ddlOk.length+' 张表','success'); }
      else if(prdOk.length){ var pf=prdOk.length===1?prdOk[0].file:(prdOk.length+'个文件'); dgt('需求文档 ['+pf+'] 已匹配 '+prdOk.length+' 张表','success'); }
      else { dgt('未匹配到左侧已选表，请先勾选表，或让文件名包含表英文名 / 中文名','warn'); }
      if (skipN) console.log('[DataGuard] 未匹配到已选表，已跳过：', results.filter(function (r) { return !r.ok; }).map(function (r) { return r.file; }));
    });
  }

  function renderBatchRes(results) {
    var box = el('pkBatchRes');
    if (!box) return;
    if (!results.length) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    box.innerHTML = results.map(function (r) {
      return '<span class="pk-res ' + (r.ok ? 'ok' : 'warn') + '">'
        + '<b style="font-weight:600;">' + esc(r.cn) + '</b> · ' + (r.kind === 'ddl' ? 'DDL' : '需求文档')
        + (r.ok ? ' · 已回填左侧已选表' : ' · 未匹配左侧已选表，已跳过') + '</span>';
    }).join('')
      + '<span class="pk-res" style="cursor:pointer;background:#fff;" onclick="pkBatchClearRes()">清空提示</span>';
  }
  window.pkBatchAdd = applyBatch;
  /* 进入下一步前校验：每张待体检表都必须有 DDL（必填项） */
  window.pkMissingDdl = function () {
    return selectedList().filter(function (en) { return !st(en).ddl.length; });
  };
  window.pkGuardDdl = function () {
    var list = selectedList();
    if (!list.length) {
      toast('请先在左侧勾选需要体检的表');
      return false;
    }
    var miss = window.pkMissingDdl();
    /* 先清掉上一次的高亮 */
    Array.prototype.forEach.call(document.querySelectorAll('#pkRows tr.pk-miss'), function (tr) {
      tr.classList.remove('pk-miss');
    });
    if (!miss.length) return true;
    var rows = document.querySelectorAll('#pkRows tr.pk-row');
    Array.prototype.forEach.call(rows, function (tr) {
      var nameEl = tr.querySelector('.pk-tname .en');
      if (nameEl && miss.indexOf(nameEl.textContent.trim()) >= 0) tr.classList.add('pk-miss');
    });
    var names = miss.map(function (en) { return tblMeta(en).cn; });
    var head = names.slice(0, 3).join('、') + (names.length > 3 ? ' 等 ' + names.length + ' 张表' : '');
    toast('「' + head + '」还未上传 DDL（必填），补齐后可进入下一步');
    var first = document.querySelector('#pkRows tr.pk-miss');
    var wrap = document.querySelector('.pk-table');
    if (first && wrap) wrap.scrollTop = Math.max(0, first.offsetTop - wrap.offsetTop - 60);
    var hint = document.getElementById('pkProg');
    if (hint) hint.classList.add('warn');
    return false;
  };

  window.pkBatchClearRes = function () {
    var box = el('pkBatchRes');
    if (box) { box.innerHTML = ''; box.style.display = 'none'; }
  };

  /* ---------------- 拖拽 ---------------- */
  function bindDrop() {
    var dz = el('pkBatchDrop');
    if (!dz || dz.dataset.bound) return;
    dz.dataset.bound = '1';
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); });
    });
    dz.addEventListener('drop', function (e) {
      var files = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
      if (files.length) applyBatch(files);
    });
  }

  /* ---------------- 样例下载 ---------------- */
  var SAMPLES = {
    ddl: {
      name: 'ddl-sample.sql', type: 'text/plain;charset=utf-8',
      body: [
        '-- DataGuard 体检样例 DDL（示例）',
        'CREATE TABLE s3voyah.ods_plm.ods_plm_work_order (',
        '  work_order_no   VARCHAR(64)  COMMENT \'工单编号\',',
        '  contact_phone   VARCHAR(32)  COMMENT \'联系人手机号\',',
        '  work_order_status VARCHAR(16) COMMENT \'工单状态\',',
        '  created_at      TIMESTAMP    COMMENT \'创建时间\',',
        '  updated_at      TIMESTAMP    COMMENT \'更新时间\',',
        '  dt              DATE         COMMENT \'分区日期\'',
        ') COMMENT \'生产工单表\' PARTITIONED BY (dt);'
      ].join('\n')
    },
    prd: {
      name: 'prd-sample.txt', type: 'text/plain;charset=utf-8',
      body: [
        'DataGuard 体检样例需求文档（示例）',
        '1. 业务背景：生产工单需纳入数据质量体检，覆盖完整性、唯一性、及时性。',
        '2. 核心字段：work_order_no（唯一）、work_order_status（枚举 8 类）、contact_phone（PII）。',
        '3. 时间口径：以 updated_at 为准，T+1 每日 07:00 前完成同步，SLA 4 小时。',
        '4. 数据量：日均增量约 2 万行，抽样体检上限 1 万行。'
      ].join('\n')
    }
  };
  window.pkSample = function (kind) {
    var s = SAMPLES[kind];
    var blob = new Blob([s.body], { type: s.type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = s.name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1200);
    toast('已开始下载样例：' + s.name);
  };

  /* ---------------- 与左侧选择联动 ---------------- */
  ['obAdd', 'obRowToggle', 'obRemove', 'obClearSel', 'obFocusTbl'].forEach(function (fn) {
    var orig = window[fn];
    if (typeof orig !== 'function') return;
    window[fn] = function () {
      var r = orig.apply(this, arguments);
      renderRows();
      return r;
    };
  });
  var _render = window.obRenderList;
  window.obRenderList = function () {
    var r = _render ? _render.apply(this, arguments) : null;
    renderRows();
    return r;
  };
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#obListWrap .dt-row, #obListWrap .dt-shead, .pk-fadd')) {
      setTimeout(renderRows, 60);
    }
  }, true);

  function boot() {
    if (!el('pkRows')) return;
    bindDrop();
    renderRows();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
})();
