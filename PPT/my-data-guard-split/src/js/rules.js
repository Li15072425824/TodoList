/* ============================================================
   DataGuard v5 · 步骤 2 配置规则（双 Tab · 全字段行内编辑）
   表维度 / 字段维度 两个清单，所有字段直接在行内编辑，无弹窗
   字段：规则描述、质量维度（六性）、强度、校验 SQL、阈值、状态
         字段维度额外含：字段中文名、字段英文名
   ============================================================ */
(function () {
  var KEYS = (typeof OBRULE_KEYS !== 'undefined' && OBRULE_KEYS.length)
    ? OBRULE_KEYS.slice().concat(['dwd_plm_vehicle_model','ads_eam_device_status','dim_mdm_supplier','dwm_mdm_store','dwd_wms_inventory','dws_qms_inspection','dim_mdm_customer','ods_mes_product_trace'])   /* v76 · 质量档案 8 表全部支持按表配置 */
    : ['ods_plm_work_order', 'ods_plm_bom_snapshot', 'ods_plm_route', 'dwd_plm_vehicle_model'];

  var DATA = {};
  var CUR = KEYS[0];
  var TAB = 't';
  var ALLMODE = true;   /* v35a · 默认展示全部表 */
  var SEQ = 0;

  var DIMS = ['完整性', '唯一性', '准确性', '一致性', '有效性', '及时性'];
  /* 失败处理：用白话说明「做什么处理 + 会造成什么影响」，不用表达式 */
  var FAILS = [
    { v: 'alert', t: '仅告警', d: '不阻断下游，只发告警通知，下游数据表照常产出' },
    { v: 'block', t: '阻断下游', d: '下游业务表全部停止更新，请慎重选择' },
    { v: 'retry', t: '失败重试', d: '任务失败后自动重试，重试仍失败再告警' }
  ];
  window.DG_FAILS = FAILS;
  function failOf(r) { return r.fail || (r.strong ? 'block' : 'alert'); }
  /* v55 · 规则来源统一两值：规则模板 / 自定义；仅自定义规则可持有 SQL */
  function srcOf(r) {
    if (!r) return '规则模板';
    if (r.custom === true) return '自定义';
    var s = String(r.src || '');
    if (s === '自定义' || s === '自定义规则' || s === 'sql' || s === 'custom') return '自定义';
    if (r.sql && !r.sqlAuto && String(r.sql).trim()) return '自定义';
    return '规则模板';
  }
  function failText(r) {
    var v = failOf(r), o = FAILS[0];
    for (var i = 0; i < FAILS.length; i++) if (FAILS[i].v === v) o = FAILS[i];
    return o;
  }

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function meta(k) { return (typeof OBRULE_META !== 'undefined' && OBRULE_META[k]) || { cn: k, fld: [] }; }
  function arr(k, lvl) { return (DATA[k] || { t: [], f: [] })[lvl] || []; }
  function full(k) { return 's3voyah.' + (meta(k).schema || 'ods_plm') + '.' + k; }
  function byId(k, lvl, id) {
    var list = arr(k, lvl);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function totals() {
    var t = 0, f = 0;
    KEYS.forEach(function (k) { t += arr(k, 't').length; f += arr(k, 'f').length; });
    return { t: t, f: f };
  }
  function infoFields(k) {
    return (typeof OBINFO !== 'undefined' && OBINFO[k] && OBINFO[k].fields) ? OBINFO[k].fields : [];
  }
  var CN_DICT = {
    work_order_id: '工单 ID', work_order_no: '工单编号', order_status: '工单状态',
    work_order_status: '工单状态', contact_phone: '联系人手机号', vehicle_model: '车型编码',
    vehicle_model_code: '车型编码', vehicle_model_name: '车型名称', brand_code: '品牌代码',
    platform_code: '平台代码', power_type: '动力类型', vehicle_price: '车型指导价',
    legacy_erp_code: '旧 ERP 编码', ext_attr_json: '扩展属性', update_time: '更新时间',
    bom_id: 'BOM 单号', material_code: '物料编码', parent_part_no: '母件零件号',
    child_part_no: '子件零件号', qty: '用量', route_id: '工艺路线 ID', process_type: '工艺类型',
    created_at: '创建时间', updated_at: '更新时间', dt: '分区日期', valid_from: '生效日期'
  };
  function cleanCn(t) {
    return String(t || '').replace(/<[^>]+>/g, '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
  }
  /* 字段中文名：DDL 注释 → 名称字典 → 原字段名 */
  function fieldCn(k, field) {
    if (!field) return '';
    var fs = infoFields(k), i;
    for (i = 0; i < fs.length; i++) {
      if (fs[i][0] === field) { var c = cleanCn(fs[i][2]); if (c) return c; }
    }
    for (i = 0; i < fs.length; i++) {
      var nm = String(fs[i][0] || '');
      if (nm && (field.indexOf(nm) >= 0 || nm.indexOf(field) >= 0)) {
        var c2 = cleanCn(fs[i][2]); if (c2) return c2;
      }
    }
    if (CN_DICT[field]) return CN_DICT[field];
    if (/phone/i.test(field)) return '手机号';
    if (/status/i.test(field)) return '状态';
    if (/time|_at$|^dt$|date/i.test(field)) return '时间';
    if (/_id$|^id$/i.test(field)) return '标识 ID';
    if (/amount|amt/i.test(field)) return '金额';
    if (/qty|count|num/i.test(field)) return '数量';
    if (/code/i.test(field)) return '编码';
    if (/name/i.test(field)) return '名称';
    return field;
  }
  function fieldEnList(k) {
    var out = (meta(k).fld || []).slice();
    infoFields(k).forEach(function (f) { if (out.indexOf(f[0]) < 0) out.push(f[0]); });
    return out;
  }

  /* 依据维度 / 字段生成一条合理的校验 SQL */
  function genSql(k, lvl, r, field) {
    var tb = full(k);
    var f = field || 'updated_at';
    if (lvl === 't') {
      if (r.dim === '及时性') return "SELECT COUNT(1) AS stale_rows\nFROM " + tb + "\nWHERE updated_at < now() - interval '4' hour;";
      if (r.dim === '完整性') return "SELECT COUNT(1) AS row_cnt\nFROM " + tb + "\nWHERE dt = current_date - interval '1' day;";
      if (r.dim === '一致性') return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE dt = current_date - interval '1' day\n  AND dt <> to_char(updated_at,'yyyy-mm-dd');";
      return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE dt = current_date - interval '1' day;";
    }
    if (r.dim === '唯一性') return "SELECT " + f + ", COUNT(1) AS dup_cnt\nFROM " + tb + "\nGROUP BY " + f + "\nHAVING COUNT(1) > 1;";
    if (r.dim === '有效性') return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE " + f + " NOT IN (/* 字典值 */);";
    if (r.dim === '准确性') return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE " + f + " < 0 OR " + f + " > 999999;";
    if (r.dim === '一致性') return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE " + f + " IS NOT NULL AND trim(" + f + ") = '';";
    if (r.dim === '及时性') return "SELECT COUNT(1) AS stale_rows\nFROM " + tb + "\nWHERE updated_at < now() - interval '1' day;";
    return "SELECT COUNT(1) AS bad_cnt\nFROM " + tb + "\nWHERE " + f + " IS NULL;";
  }

  /* ---------------- 初始化 ---------------- */
  /* v35e · 无静态规则包的表（如车型主数据）按字段模板生成演示规则 */
  var DEMO_DIM = {
    vehicle_model_code: '唯一性', vehicle_model_name: '完整性', brand_code: '一致性',
    platform_code: '完整性', power_type: '有效性', vehicle_price: '准确性',
    legacy_erp_code: '有效性', ext_attr_json: '完整性', update_time: '及时性'
  };
  function demoRows35e(k, lvl) {
    var out = [];
    if (lvl === 't') {
      out.push({ name: '表数据更新及时性校验', dim: '及时性', strong: false, thr: '更新时延 ≤ 4 小时' });
      out.push({ name: '分区当日产出校验', dim: '完整性', strong: true, thr: '当日分区行数 > 0' });
      out.push({ name: '行数环比波动校验', dim: '准确性', strong: false, thr: '日波动 ≤ ±20%' });
      return out;
    }
    fieldEnList(k).forEach(function (f) {
      var dim = DEMO_DIM[f] || '完整性';
      out.push({
        name: fieldCn(k, f) + ' · ' + dim + '校验',
        dim: dim,
        strong: dim === '唯一性',
        thr: dim === '唯一性' ? '重复计数 = 0' : (dim === '及时性' ? '更新时延 ≤ 4 小时' : '空值率 ≤ 1%')
      });
    });
    return out;
  }
  function build() {
    DATA = {};
    KEYS.forEach(function (k) {
      DATA[k] = { t: [], f: [] };
      ['t', 'f'].forEach(function (lvl) {
        var rows = (typeof obRuleRows === 'function') ? obRuleRows(k, lvl) : [];
        if (!rows.length) rows = demoRows35e(k, lvl);
        rows.forEach(function (r, i) {
          var field = lvl === 'f' ? (fieldEnList(k)[i] || '') : '';
          DATA[k][lvl].push({
            id: k + '-' + lvl + '-' + (++SEQ),
            name: r.name,
            dim: DIMS.indexOf(r.dim) >= 0 ? r.dim : '完整性',
            strong: !!r.strong,
            thr: r.thr,
            field: field,
            fieldCn: field ? fieldCn(k, field) : '',
            sql: genSql(k, lvl, r, field),
            sqlAuto: true, src: '规则模板',
            on: true
          });
        });
      });
    });
  }

  /* ---------------- 顶部 ---------------- */
  function renderTop() {
    var sel = el('rlTblSel');
    if (sel) {
      var allN = 0;
      KEYS.forEach(function (k) { allN += arr(k, 't').length + arr(k, 'f').length; });
      sel.innerHTML = '<option value="*"' + (ALLMODE ? ' selected' : '') + '>全部表 · ' + KEYS.length + ' 张（共 ' + allN + ' 条）</option>'
        + KEYS.map(function (k) {
          var n = arr(k, 't').length + arr(k, 'f').length;
          return '<option value="' + esc(k) + '"' + (!ALLMODE && k === CUR ? ' selected' : '') + '>'
            + esc(meta(k).cn) + ' · ' + esc(k) + '（' + n + ' 条）</option>';
        }).join('');
    }
    /* v35f · 已取消表维度/字段维度 Tab，规则全部汇总到同一列表 */
  }

  function dimSel(k, lvl, r) {
    return '<select class="rl-in" onchange="rlSet(\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\',\'dim\',this.value)">'
      + DIMS.map(function (d) { return '<option' + (d === r.dim ? ' selected' : '') + '>' + d + '</option>'; }).join('')
      + '</select>';
  }
  function strongSel(k, lvl, r) {
    var cur = failOf(r);
    return '<div class="rl-fail">'
      + '<select class="rl-in" onchange="rlSet(\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\',\'fail\',this.value)">'
      + FAILS.map(function (o) { return '<option value="' + o.v + '"' + (cur === o.v ? ' selected' : '') + '>' + o.t + '</option>'; }).join('')
      + '</select>'
      + '</div>';
  }

  /* v33i · 失败处理枚举说明：表头 icon 悬浮浮层（挂 body，避开表格 overflow 裁切） */
  function rlFailTip(ev, node) {
    var cur = node.getAttribute('data-cur') || '';
    var tip = document.getElementById('rlFailTip');
    if (!tip) {
      tip = document.createElement('div');
      tip.id = 'rlFailTip';
      tip.className = 'rl-ftip';
      document.body.appendChild(tip);
    }
    tip.innerHTML = FAILS.map(function (o) {
      return '<div class="rl-ftip-row' + (o.v === cur ? ' on' : '') + '"><b>· ' + esc(o.t) + '：</b>' + esc(o.d) + '</div>';
    }).join('');
    tip.style.display = 'block';
    var r = node.getBoundingClientRect();
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = r.right + 8;
    if (left + w > window.innerWidth - 12) left = Math.max(12, r.left - w - 8);
    var top = r.top - 6;
    if (top + h > window.innerHeight - 12) top = Math.max(12, window.innerHeight - h - 12);
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function rlFailHide() {
    var tip = document.getElementById('rlFailTip');
    if (tip) tip.style.display = 'none';
  }
  window.rlFailTip = rlFailTip;
  window.rlFailHide = rlFailHide;
  function onSel(k, lvl, r) {
    return '<select class="rl-in" onchange="rlSet(\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\',\'on\',this.value)">'
      + '<option value="1"' + (r.on ? ' selected' : '') + '>已启用</option>'
      + '<option value="0"' + (!r.on ? ' selected' : '') + '>已停用</option></select>';
  }

  /* ---------------- 字段选择器（当前表全部字段 · 中英双向联动） ---------------- */
  function fieldCell(k, lvl, r, which) {
    var en = r.field || '';
    var cn = r.fieldCn || (en ? fieldCn(k, en) : '');
    var main = which === 'cn' ? (cn || '选择字段') : (en || '选择字段');
    var tip = en ? ('中文字段名：' + (cn || '—') + ' · 英文字段名：' + en) : '从当前表全部字段中选择';
    return '<div class="rl-fld' + (en ? '' : ' empty') + (which === 'en' ? ' mono' : '') + '"'
      + ' onclick="rlFieldPick(event,\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\',\'' + which + '\')"'
      + ' title="' + esc(tip) + '">'
      + '<span class="tx"><span class="v">' + esc(main) + '</span>'
      + '</span>'
      + '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
      + '</div>';
  }

  var FPICK = null, FPOP = null, FPOP_OPEN = false;

  function ensurePop() {
    if (FPOP && document.body.contains(FPOP)) return FPOP;
    FPOP = document.createElement('div');
    FPOP.className = 'rl-fpop';
    FPOP.id = 'rlFPop';
    FPOP.innerHTML = '<div class="hd">'
      + '<input id="rlFPopQ" type="text" placeholder="搜索中文字段名 / 英文字段名" oninput="rlFieldFilter(this.value)" onkeydown="rlFieldKey(event)">'
      + '<span class="x" onclick="rlFieldClose()" title="关闭">×</span>'
      + '</div><div class="list" id="rlFPopList"></div>'
      + '<div class="ft" id="rlFPopFt"></div>';
    document.body.appendChild(FPOP);
    document.addEventListener('mousedown', function (e) {
      if (!FPOP_OPEN) return;
      if (FPOP.contains(e.target)) return;
      if (e.target.closest && e.target.closest('.rl-fld')) return;
      window.rlFieldClose();
    });
    document.addEventListener('keydown', function (e) {
      if (FPOP_OPEN && e.key === 'Escape') window.rlFieldClose();
    });
    return FPOP;
  }

  function popFields() {
    var k = FPICK ? FPICK.k : CUR;
    var list = fieldEnList(k).filter(Boolean);
    var r = FPICK ? byId(FPICK.k, FPICK.lvl, FPICK.id) : null;
    if (r && r.field && list.indexOf(r.field) < 0) list.unshift(r.field);
    return list;
  }

  function renderPopList(q) {
    var box = el('rlFPopList');
    if (!box || !FPICK) return;
    q = String(q || '').trim().toLowerCase();
    var r = byId(FPICK.k, FPICK.lvl, FPICK.id);
    var cur = r ? r.field : '';
    var all = popFields();
    var hits = all.filter(function (f) {
      if (!q) return true;
      return (f + ' ' + fieldCn(FPICK.k, f)).toLowerCase().indexOf(q) >= 0;
    });
    if (!hits.length) {
      box.innerHTML = '<div class="empty">没有匹配的字段<span>当前表共 ' + all.length + ' 个字段，换个关键词试试</span></div>';
    } else {
      box.innerHTML = hits.map(function (f) {
        var cn = fieldCn(FPICK.k, f);
        return '<div class="it' + (f === cur ? ' on' : '') + '" data-en="' + esc(f) + '" onclick="rlFieldChoose(this.getAttribute(&quot;data-en&quot;))">'
          + '<span class="cn">' + esc(cn) + '</span>'
          + '<span class="en">' + esc(f) + '</span>'
          + '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
          + '</div>';
      }).join('');
    }
    var ft = el('rlFPopFt');
    if (ft) ft.innerHTML = '当前表 <b>' + esc(meta(FPICK.k).cn) + '</b> 共 ' + all.length + ' 个字段 · 选中后中/英文字段名同步更新';
  }

  window.rlFieldPick = function (ev, k, lvl, id, which) {
    if (ev && ev.stopPropagation) ev.stopPropagation();
    ensurePop();
    FPICK = { k: k, lvl: lvl, id: id, which: which };
    var q = el('rlFPopQ');
    if (q) q.value = '';
    renderPopList('');
    FPOP.style.display = 'block';
    FPOP.style.visibility = 'hidden';
    var cell = (ev && ev.currentTarget) ? ev.currentTarget : null;
    var rect = cell ? cell.getBoundingClientRect() : { left: 80, top: 120, width: 200, bottom: 140 };
    var w = Math.max(300, Math.min(360, window.innerWidth - 24));
    var h = FPOP.offsetHeight || 320;
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - w - 8));
    var top = rect.bottom + 4;
    if (top + h > window.innerHeight - 8) top = Math.max(8, rect.top - h - 4);
    FPOP.style.width = w + 'px';
    FPOP.style.left = left + 'px';
    FPOP.style.top = top + 'px';
    FPOP.style.visibility = 'visible';
    FPOP_OPEN = true;
    if (q) q.focus();
  };

  window.rlFieldFilter = function (v) { renderPopList(v); };

  window.rlFieldKey = function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      var first = FPOP && FPOP.querySelector('#rlFPopList .it');
      if (first) window.rlFieldChoose(first.getAttribute('data-en'));
    }
  };

  window.rlFieldChoose = function (en) {
    if (!FPICK) return;
    var r = byId(FPICK.k, FPICK.lvl, FPICK.id);
    if (!r) { window.rlFieldClose(); return; }
    var k = FPICK.k, lvl = FPICK.lvl;
    r.field = en;
    r.fieldCn = fieldCn(k, en);
    if (r.sqlAuto) r.sql = genSql(k, lvl, r, en);
    window.rlFieldClose();
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
    toast('已选择字段：' + r.fieldCn + '（' + en + '）');
  };

  window.rlFieldClose = function () {
    if (FPOP) FPOP.style.display = 'none';
    FPOP_OPEN = false;
  };

  /* ---------------- 规则清单（只读 + 弹窗编辑） ---------------- */
  /* ============ v37z · 单入口「新增规则」+ 行尾「编辑」弹窗 ============
     列：ID·规则名称 / 规则层级 / 重要程度 / 表名 / 关联范围 / 规则模板 / 监控阈值 / 维度 / 操作 */
  var TPL_BY_DIM = {
    '完整性': ['字段非空校验', '空值率阈值校验', '必填字段覆盖率', '分区完整性校验'],
    '唯一性': ['主键唯一性校验', '重复值检测', '组合键去重校验', '业务编号唯一'],
    '准确性': ['数值区间校验', '格式正则校验', '精度小数位校验', '业务口径比对'],
    '一致性': ['跨表编码一致性', '字典映射一致性', '主外键参照一致性', '单位口径一致性'],
    '有效性': ['枚举值域校验', '值域范围校验', '正则格式校验', '状态码合法性校验'],
    '及时性': ['更新时延 SLA', '分区及时产出', '调度完成时效', '数据新鲜度校验']
  };
  var RANGES = ['全量数据', '增量当日', '近 7 天分区', '近 30 天分区'];
  function curKeys() { return ALLMODE ? KEYS : [CUR]; }
  function tplOf(r) {
    if (r.custom) return '自定义规则';
    if (r.tpl) return r.tpl;
    var a = TPL_BY_DIM[r.dim] || TPL_BY_DIM['完整性'];
    return a[0];
  }
  function rangeOf(r) { return r.scope || (r.dim === '及时性' ? '增量当日' : '全量数据'); }
  function defThr(dim) {
    if (dim === '完整性') return '空值率 ≤ 1%';
    if (dim === '唯一性') return '重复 = 0';
    if (dim === '及时性') return '时延 ≤ 4 小时';
    return '= 0 违规';
  }
  /* 维度：选模板 / 写 SQL 后自动生成，不手工选 */
  function dimOfTpl(tpl) {
    for (var d in TPL_BY_DIM) if (TPL_BY_DIM[d].indexOf(tpl) >= 0) return d;
    return '完整性';
  }
  function dimOfSql(sql, desc) {
    var s = String(sql || '') + ' ' + String(desc || '');
    if (/group\s+by|having|distinct|重复|唯一/i.test(s)) return '唯一性';
    if (/interval|now\(\)|updated_at|时延|延迟|及时/i.test(s)) return '及时性';
    if (/is\s+null|非空|空值/i.test(s)) return '完整性';
    if (/not\s+in|\bin\s*\(|枚举|值域|状态码/i.test(s)) return '有效性';
    if (/join|参照|映射|编码不一致|一致/i.test(s)) return '一致性';
    if (/[<>]|between|区间|金额|数值/i.test(s)) return '准确性';
    return '完整性';
  }
  window.rlDimOfTpl = dimOfTpl;
  window.rlDimOfSql = dimOfSql;

  function scopeCellHtml(k, r, isT) {
    if (isT) return '<span class="rl-scope">全表</span>';
    var fs = (r.fields && r.fields.length) ? r.fields : (r.field ? [r.field] : []);
    if (!fs.length) return '<span class="rl-scope faint">—</span>';
    var tip = fs.map(function (f) { return fieldCn(k, f) + '（' + f + '）'; }).join('、');
    return '<span class="rl-scope" title="' + esc(tip) + '">'
      + esc(fieldCn(k, fs[0])) + (fs.length > 1 ? '<b class="rl-more">+' + (fs.length - 1) + '</b>' : '')
      + '<em>' + esc(fs[0]) + (fs.length > 1 ? ' 等 ' + fs.length + ' 个字段' : '') + '</em></span>';
  }

  function renderList() {
    if (window.rlFailHide) rlFailHide();
    renderTop();
    var box = el('obRuleTree');
    if (!box) return;

    var cols = '<colgroup><col style="width:12%"><col style="width:10%"><col style="width:7%"><col style="width:12%"><col style="width:12%"><col style="width:8%"><col style="width:10%"><col style="width:7%"><col style="width:12%"><col style="width:10%"></colgroup>';
    var head = '<tr><th>规则描述</th><th>规则来源</th><th>规则层级</th>'
      + '<th>表名</th><th>关联范围</th>'
      + '<th>重要程度<span class="st-mh-i rq-info" data-tip="重要程度（规则命中阈值时执行）&#10;· 强规则：阻断下游任务，下游业务表停止更新&#10;· 弱规则：仅告警，不阻断下游任务，下游数据表照常产出" title="查看重要程度说明">i</span></th>'
      + '<th>监控阈值</th><th>维度</th><th>SQL</th><th>操作</th></tr>';

    /* 表维度 + 字段维度合并为一个列表（同表内表级在前、字段级在后） */
    var rows = [], nt = 0, nf = 0;
    curKeys().forEach(function (k) {
      ['t', 'f'].forEach(function (lvl) {
        arr(k, lvl).forEach(function (r) {
          rows.push({ k: k, lvl: lvl, r: r });
          if (lvl === 't') nt++; else nf++;
        });
      });
    });

    var h = '<div class="rl-alltip">'
      + '<span class="tb">' + (ALLMODE
        ? '全部表 · ' + KEYS.length + ' 张' : esc(meta(CUR).cn)) + ' · 共 ' + rows.length + ' 条规则'
      + '<span style="font-weight:400;color:var(--ink-4);">（表级 ' + nt + ' · 字段级 ' + nf + '）</span></span>'
      + '<span class="fp">' + (ALLMODE ? '默认展示全部数据表规则，右上角可切换为单表查看' : full(CUR)) + '</span>'
      + '</div>';

    h += '<div class="rl-table-wrap" style="border:none;border-radius:0;">'
      + DGTable.head({"mode":"struct","attrs":[["class","tbl rl-tbl3"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":""}}) + cols + '<thead>' + head + '</thead><tbody>';

    if (!rows.length) {
      h += '<tr><td colspan="10" style="padding:28px 10px;text-align:center;color:var(--ink-4);font-size:11.5px;">'
        + '暂无规则，点击下方「＋ 新增规则」添加</td></tr>';
    }

    rows.forEach(function (it, idx) {
      var k = it.k, lvl = it.lvl, r = it.r, on = r.on !== false, isT = lvl === 't';
      var rid = 'R-' + ('0' + (idx + 1)).slice(-2);
      var tg = tplOf(r), rg = rangeOf(r);
      var thr = r.thr || defThr(r.dim);
      var rdesc = (r.desc && r.desc.trim()) ? r.desc : (tg || r.name);
      h += '<tr class="' + (on ? '' : 'off') + '">'
        + '<td><div class="rl-nmrow">'
        + '<span class="rl-nm-t" title="' + esc(rdesc) + '">' + esc(rdesc) + '</span>'
        + (on ? '' : '<span class="rl-off">已停用</span>')
        + '</div></td>'
        + '<td><span class="rl-src-t">' + esc(srcOf(r)) + '</span></td>'
        + '<td><span class="rl-lvl ' + lvl + '">' + (isT ? '表级' : '字段级') + '</span></td>'
        + '<td><span class="rl-tb" title="' + esc(meta(k).cn + '（' + k + '）') + '">' + esc(meta(k).cn)
        + '<em>' + esc(k) + '</em></span></td>'
        + '<td>' + scopeCellHtml(k, r, isT) + '</td>'
        + '<td><span class="rk-imp' + (r.strong ? ' rk-imp-s' : '') + '">' + (r.strong ? '强规则' : '弱规则') + '</span></td>'
        + '<td><span class="rl-thr-t" title="' + esc(thr + ' · 检测数据范围：' + rg) + '">' + esc(thr) + '</span></td>'
        + '<td><span class="rl-dim-t">' + esc(r.dim) + '</span></td>'
        + '<td><span class="rl-sql-t" title="' + esc(srcOf(r) === '自定义' ? (r.sql || '') : '') + '">' + esc((srcOf(r) === '自定义' && r.sql) ? (String(r.sql).slice(0, 26) + (String(r.sql).length > 26 ? '…' : '')) : '—') + '</span></td>'
        + '<td class="rl-opcell"><span class="link rl-edit" onclick="rlEditOpen(\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\')">编辑</span>'
        + '<span class="link rl-del" onclick="rlDel(\'' + k + '\',\'' + lvl + '\',\'' + r.id + '\')">删除</span></td>'
        + '</tr>';
    });

    h += '</tbody><tfoot><tr><td colspan="10">'
      + '<div class="rl-addrow2">'
      + '<button type="button" class="rl-addbtn" onclick="rlNew()">＋ 新增规则</button>'
      + '<span class="addtip">表级 = 整表校验；字段级在「关联范围」可多选字段；维度随规则模板 / SQL 自动生成</span>'
      + '</div>'
      + '</td></tr></tfoot></table></div>';

    box.innerHTML = h;
    var sub = el('rlLeftSub');
    if (sub) sub.textContent = (ALLMODE ? '全部表' : '当前表 ' + meta(CUR).cn) + ' · ' + rows.length + ' 条规则';
  }

  window.rlDel = function (k, lvl, id) {
    var list = arr(k, lvl);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { list.splice(i, 1); break; }
    }
    renderList();
    syncStep2Count();
    if (typeof toast === 'function') toast('规则已删除');
  };

  /* ---------------- Tab / 切表 ---------------- */
  /* v35f · Tab 已取消，保留入口兼容外部调用 */
  window.rlTab = function () { renderList(); };
  window.rlCurTab = function () { return TAB; };
  window.rlPick = function (k) {
    if (k === '*') { ALLMODE = true; renderList(); return; }
    if (!KEYS.length || KEYS.indexOf(k) < 0) return;
    ALLMODE = false;
    CUR = k;
    renderList();
  };

  /* ---------------- 行内编辑 ---------------- */
  window.rlSet = function (k, lvl, id, field, val) {
    var r = byId(k, lvl, id);
    if (!r) return;
    if (field === 'strong') r.strong = val === '1';
    else if (field === 'fail') { r.fail = val; r.strong = (val === 'block'); }
    else if (field === 'on') r.on = val === '1';
    else if (field === 'dim') {
      r.dim = val;
      if (r.sqlAuto) r.sql = genSql(k, lvl, r, r.field);
    } else if (field === 'field') {
      r.field = String(val || '').trim();
      r.fieldCn = fieldCn(k, r.field);
      if (r.sqlAuto) r.sql = genSql(k, lvl, r, r.field);
    } else if (field === 'sql') {
      r.sql = val;
      r.sqlAuto = false;
    } else if (field === 'fieldCn') {
      r.fieldCn = String(val || '').trim();
    } else if (field === 'name') {
      r.name = String(val || '').trim() || r.name;
    } else if (field === 'thr') {
      r.thr = String(val || '').trim();
    } else if (field === 'tpl') {
      r.tpl = String(val || '').trim();
    } else if (field === 'range') {
      r.range = String(val || '').trim();
    }
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
  };

  /* ---------------- 新增 / 编辑 / 删除（统一走弹窗） ---------------- */
  var MCTX = { k: '', lvl: 't', id: '', fields: [], mode: 'tpl', dim: '完整性' };

  function mEl(id) { return document.getElementById(id); }
  function setSeg(id, v) {
    var box = mEl(id); if (!box) return;
    Array.prototype.forEach.call(box.children, function (c) {
      c.classList.toggle('on', c.getAttribute('data-k') === v);
    });
  }
  function tplOptions(cur) {
    var out = '';
    for (var d in TPL_BY_DIM) {
      out += '<optgroup label="' + d + '">' + TPL_BY_DIM[d].map(function (t) {
        return '<option value="' + esc(t) + '"' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('') + '</optgroup>';
    }
    return out;
  }
  function tblOptions(cur) {
    return '<option value="*">全部表（' + KEYS.length + ' 张 · 批量新增）</option>'
      + KEYS.map(function (k) {
        return '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>'
          + esc(meta(k).cn) + '（' + esc(k) + '）</option>';
      }).join('');
  }
  function mFieldsRender(q) {
    var list = mEl('rlMFList'); if (!list) return;
    var tk = (mEl('rlMTbl') || {}).value || '';
    var cnt = mEl('rlMFCnt');
    if (MCTX.lvl === 't') {
      list.innerHTML = '<div class="fb-emp">表级规则作用于整表，无需选择字段</div>';
      if (cnt) cnt.textContent = '全表';
      return;
    }
    if (tk === '*' || !tk) {
      list.innerHTML = '<div class="fb-emp">字段级规则需先在上方「表名」选择具体数据表</div>';
      if (cnt) cnt.textContent = '已选 0';
      return;
    }
    var all = fieldEnList(tk).filter(Boolean);
    var kw = String(q || '').trim().toLowerCase();
    var hits = all.filter(function (f) {
      if (!kw) return true;
      return (f + ' ' + fieldCn(tk, f)).toLowerCase().indexOf(kw) >= 0;
    });
    if (!hits.length) {
      list.innerHTML = '<div class="fb-emp">没有匹配的字段<span>该表共 ' + all.length + ' 个字段</span></div>';
    } else {
      list.innerHTML = hits.map(function (f) {
        var on = MCTX.fields.indexOf(f) >= 0;
        return '<div class="fb-it' + (on ? ' on' : '') + '" data-en="' + esc(f) + '"'
          + ' onclick="rlMToggleField(this.getAttribute(&quot;data-en&quot;))">'
          + '<svg class="ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>'
          + '<span class="cn">' + esc(fieldCn(tk, f)) + '</span><span class="en">' + esc(f) + '</span></div>';
      }).join('');
    }
    if (cnt) cnt.textContent = '已选 ' + MCTX.fields.length;
  }
  function mDimSync() {
    var t = mEl('rlMDimTxt'); if (!t) return;
    var d = (MCTX.mode === 'tpl')
      ? dimOfTpl((mEl('rlMTpl') || {}).value || '')
      : dimOfSql((mEl('rlMSql') || {}).value || '', (mEl('rlMDesc') || {}).value || '');
    MCTX.dim = d;
    t.textContent = d;
    t.className = 'rl-lvl ' + (/及时性|有效性/.test(d) ? 'f' : 't');
  }
  function mSync() {
    setSeg('rlMLvl', MCTX.lvl);
    setSeg('rlMMode', MCTX.mode);
    setSeg('rlMStrong', MCTX.strong ? '1' : '0');
    var sc = mEl('rlMScope'); if (sc) sc.style.display = MCTX.lvl === 't' ? 'none' : '';
    var tw = mEl('rlMTplWrap'); if (tw) tw.style.display = MCTX.mode === 'tpl' ? '' : 'none';
    var sw = mEl('rlMSqlWrap'); if (sw) sw.style.display = MCTX.mode === 'sql' ? '' : 'none';
    mFieldsRender((mEl('rlMFQ') || {}).value || '');
    mDimSync();
  }
  window.rlMPickLvl = function (v) { MCTX.lvl = v; mSync(); };
  window.rlMPickMode = function (v) { MCTX.mode = v; mSync(); };
  window.rlMPickStrong = function (v) { MCTX.strong = (v === '1'); mSync(); };
  window.rlMTblChange = function (v) { MCTX.fields = []; mFieldsRender(''); mDimSync(); };
  window.rlMTplChange = function () { mDimSync(); };
  window.rlMFilter = function (q) { mFieldsRender(q); };
  window.rlMToggleField = function (en) {
    var i = MCTX.fields.indexOf(en);
    if (i >= 0) MCTX.fields.splice(i, 1); else MCTX.fields.push(en);
    mSync();
  };
  window.rlNew = function () { mFill(null); };
  window.rlEditOpen = function (k, lvl, id) { mFill({ k: k, lvl: lvl, id: id }); };

  function mFill(ctx) {
    var r = ctx ? byId(ctx.k, ctx.lvl, ctx.id) : null;
    var k = ctx ? ctx.k : (ALLMODE ? KEYS[0] : CUR);
    MCTX = {
      k: k,
      lvl: ctx ? ctx.lvl : 't',
      id: ctx ? ctx.id : '',
      fields: r ? ((r.fields && r.fields.length) ? r.fields.slice() : (r.field ? [r.field] : [])) : [],
      mode: r ? (r.custom ? 'sql' : 'tpl') : 'tpl',
      strong: r ? !!r.strong : false,
      dim: r ? r.dim : '完整性'
    };
    var ttl = mEl('rlModalTitle'); if (ttl) ttl.textContent = r ? '编辑规则' : '新增规则';
    if (mEl('rlMName')) mEl('rlMName').value = r ? r.name : '';
    if (mEl('rlMTbl')) mEl('rlMTbl').innerHTML = tblOptions(k);
    if (mEl('rlMTpl')) mEl('rlMTpl').innerHTML = tplOptions(r ? tplOf(r) : '字段非空校验');
    if (mEl('rlMThr')) mEl('rlMThr').value = r ? (r.thr || defThr(r.dim)) : '空值率 ≤ 1%';
    if (mEl('rlMDesc')) mEl('rlMDesc').value = r ? (r.desc || '') : '';
    if (mEl('rlMSql')) mEl('rlMSql').value = r ? (r.sql || '') : '';
    if (mEl('rlMFQ')) mEl('rlMFQ').value = '';
    var del = mEl('rlMDel'); if (del) del.style.display = r ? '' : 'none';
    var ft = mEl('rlMFoot');
    if (ft) ft.textContent = r ? ('规则 ' + r.id + ' · 保存后立即生效') : '编辑、删除请在列表右侧「操作」列操作';
    mSync();
    var m = mEl('rlMask'), d = mEl('rlModal');
    if (m) m.classList.add('on');
    if (d) d.classList.add('on');
    setTimeout(function () { if (mEl('rlMName')) mEl('rlMName').focus(); }, 30);
  }

  /* v42 · 新建规则入口（规则配置 › 新建规则弹窗） */
  window.rlAddRule = function (k, lvl, o) {
    if (!k || !DATA[k]) return false;
    var list = arr(k, lvl);
    var id = k + '-' + lvl + '-' + (++SEQ);
    list.push({
      id: id, name: o.name || '未命名规则', desc: o.desc || o.name || '',
      dim: o.dim || '准确性', strong: !!o.strong, thr: o.thr || '',
      field: o.field || '', fieldCn: o.fieldCn || '',
      sql: o.sql || '', sqlAuto: false, tpl: o.tpl || '', src: srcOf({ custom: o.custom, sql: o.sql }),
      on: true
    });
    renderList();
    renderTop();
    return true;
  };
  window.rlSaveRule = function () {
    var name = ((mEl('rlMName') || {}).value || '').trim();
    if (!name) { toast('请填写规则名称'); if (mEl('rlMName')) mEl('rlMName').focus(); return; }
    var all = (mEl('rlMTbl') || {}).value === '*';
    if (MCTX.lvl === 'f' && all) { toast('字段级规则请先在「表名」选择具体数据表'); return; }
    var fields = MCTX.lvl === 'f' ? MCTX.fields.slice() : [];
    if (MCTX.lvl === 'f' && !fields.length) { toast('请在「关联范围」选择字段（支持多选）'); return; }
    var custom = MCTX.mode === 'sql';
    var tpl = custom ? '' : ((mEl('rlMTpl') || {}).value || '');
    var desc = ((mEl('rlMDesc') || {}).value || '').trim();
    var sql = (mEl('rlMSql') || {}).value || '';
    if (custom && !desc && !sql.trim()) { toast('自定义规则请填写规则描述或 SQL'); return; }
    var dim = custom ? dimOfSql(sql, desc) : dimOfTpl(tpl);
    var thr = ((mEl('rlMThr') || {}).value || '').trim() || defThr(dim);
    var scope = '全量数据';   /* v39 · 弹窗不再配置检测数据范围 */
    var strong = !!MCTX.strong;
    var lvl = MCTX.lvl;

    function makeRec(kk) {
      var f0 = fields[0] || '';
      return {
        id: kk + '-' + lvl + '-' + (++SEQ),
        name: name, dim: dim, strong: strong, fail: strong ? 'block' : 'alert',
        thr: thr, scope: scope,
        fields: fields.slice(), field: f0, fieldCn: f0 ? fieldCn(kk, f0) : '',
        tpl: tpl, custom: custom, desc: desc, src: custom ? '自定义' : '规则模板',
        sql: (custom ? sql : ''),
        sqlAuto: false, on: true
      };
    }

    if (MCTX.id) {
      var src = byId(MCTX.k, MCTX.lvl, MCTX.id);
      if (!src) { window.rlClose(); return; }
      var tk = all ? MCTX.k : ((mEl('rlMTbl') || {}).value || MCTX.k);
      var rec = makeRec(tk);
      rec.id = src.id;
      if (tk !== MCTX.k) {
        var oldArr = arr(MCTX.k, MCTX.lvl);
        oldArr.splice(oldArr.indexOf(src), 1);
        arr(tk, MCTX.lvl).push(rec);
      } else {
        for (var p in rec) src[p] = rec[p];
      }
      toast('规则已保存：' + name);
    } else {
      var keys2 = all ? KEYS.slice() : [(mEl('rlMTbl') || {}).value || CUR];
      var n0 = 0;
      keys2.forEach(function (kk) { arr(kk, lvl).push(makeRec(kk)); n0++; });
      toast(all ? ('已新增 ' + n0 + ' 条规则 · 覆盖 ' + keys2.length + ' 张表') : ('已新增规则：' + name));
    }
    window.rlClose();
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
  };

  window.rlMDelRule = function () {
    if (!MCTX.id) return;
    var list = arr(MCTX.k, MCTX.lvl), rec = byId(MCTX.k, MCTX.lvl, MCTX.id);
    if (!rec) { window.rlClose(); return; }
    var nm = rec.name;
    list.splice(list.indexOf(rec), 1);
    window.rlClose();
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
    toast('已删除规则：' + nm);
  };

  /* 兼容旧入口 */
  window.rlDel = function (k, lvl, id) {
    var list = arr(k, lvl), rec = byId(k, lvl, id);
    if (!rec) return;
    var nm = rec.name;
    list.splice(list.indexOf(rec), 1);
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
    toast('已删除规则：' + nm);
  };
  window.rlEdit = function (k, lvl, id) { window.rlEditOpen(k, lvl, id); };

  window.rlClose = function () {
    var m = el('rlMask'), d = el('rlModal');
    if (m) m.classList.remove('on');
    if (d) d.classList.remove('on');
  };

  function syncStep2Count() {
    var t = totals();
    var done = el('obAutoDone');
    if (done) {
      var nodes = done.querySelectorAll('span');
      for (var i = 0; i < nodes.length; i++) {
        if (/共\s*\d+\s*条/.test(nodes[i].textContent)) {
          nodes[i].textContent = '共 ' + (t.t + t.f) + ' 条';
          break;
        }
      }
    }
  }

  window.rlRegen = function () {
    build();
    renderList();
    syncStep2Count();
    if (typeof stSyncFromRules === 'function') stSyncFromRules();
    toast('已按 DDL 与需求文档重新生成规则（示例）');
  };

  /* 覆盖内联旧渲染（obTo(2) → obAutoGen → obRuleTree） */
  window.obRuleTree = function () { renderList(); };
  window.obRuleDetail = function () {};
  window.obRulePick = function (k) { if (k) window.rlPick(k); };

  /* v37u · 只读导出：体检记录 › 表维度「规则查看」按步骤 2 同一份规则清单渲染 */
  window.rlViewRows = function (k) {
    var d = DATA[k];
    if (!d) return null;
    var out = [], nt = 0, nf = 0;
    ['t', 'f'].forEach(function (lvl) {
      arr(k, lvl).forEach(function (r) {
        out.push({
          lvl: lvl, name: r.name, strong: !!r.strong, dim: r.dim,
          thr: r.thr || defThr(r.dim), tpl: tplOf(r), range: rangeOf(r),
          field: r.field || '', fieldCn: r.fieldCn || '', on: r.on !== false
        });
        if (lvl === 't') nt++; else nf++;
      });
    });
    return { k: k, cn: meta(k).cn, rows: out, nt: nt, nf: nf };
  };

  /* 供步骤 4 读取 */
  window.rlData = function () { return DATA; };
  window.rlKeys = function () { return KEYS.slice(); };
  window.rlDimList = DIMS;

  function boot() {
    if (!el('obRuleTree')) return;
    build();
    renderList();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  } else {
    setTimeout(boot, 0);
  }
})();
