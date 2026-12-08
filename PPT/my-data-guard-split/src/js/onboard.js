/* ============================================================
   DataGuard · 一键体检 · 步骤 1
   左 1：资源目录树（搜索 / 筛选 / 收藏 / 勾选添加）
   右 3：体检配置 ｜ 搜索无结果时内嵌提数接入需求 ｜ 未选表引导
   ============================================================ */
(function () {
  var REQ_MANUAL = false;   // 手动打开需求提交
  var REQ_AUTO = false;     // 搜索无结果自动展示
  var ASKING = false;       // 正在询问是否一键提单
  var ACTIVE = null;        // 右侧当前展示的表
  var OPEN = {};            // Schema 展开状态

  var META = {
    'ods_plm_work_order': { pk: 1, timeF: 2, vol: '1.24', unit: '亿行', sync: '2026-11-10 06:00', owner: '李强' },
    'ods_plm_bom_snapshot': { pk: 1, timeF: 2, vol: '3,860', unit: '万行', sync: '2026-11-10 05:40', owner: '王倩' },
    'ods_plm_route': { pk: 1, timeF: 1, vol: '486', unit: '万行', sync: '2026-11-10 06:10', owner: '陈磊' },
    'ods_qms_defect_record': { pk: 1, timeF: 2, vol: '920', unit: '万行', sync: '2026-11-09 23:50', owner: '赵敏' },
    'ods_mes_equipment': { pk: 1, timeF: 1, vol: '2.4', unit: '万行', sync: '2026-11-10 07:00', owner: '周航' },
    'dim_plm_vehicle_model': { pk: 1, timeF: 1, vol: '1,860', unit: '行', sync: '2026-11-08 18:20', owner: '马海容' },
    'ods_wms_inbound_order': { pk: 1, timeF: 2, vol: '2,140', unit: '万行', sync: '2026-11-12 07:20', owner: '赵敏' },
    'ods_srm_supplier': { pk: 1, timeF: 1, vol: '18.6', unit: '万行', sync: '2026-11-12 05:10', owner: '李强' },
    'dim_mdm_store': { pk: 1, timeF: 1, vol: '3,420', unit: '行', sync: '2026-11-11 22:40', owner: '马海容' }
  };

  function el(id) { return document.getElementById(id); }
  function q(id) { var e = el(id); return e ? (e.value || '') : ''; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function tblMeta(en) {
    for (var i = 0; i < OBTBL.length; i++) { if (OBTBL[i].en === en) return OBTBL[i]; }
    return null;
  }
  function selList() {
    var out = [];
    OBTBL.forEach(function (t) { if (OBSel[t.en]) out.push(t.en); });
    return out;
  }
  function filtered() {
    var raw = q('obSearch').trim().toLowerCase();
    var sc = q('obSchemaSel') || '全部 Schema';
    var acEl = el('obAccSel'); var acv = acEl ? acEl.value : '全部表';
    return OBTBL.filter(function (t) {
      if (sc !== '全部 Schema' && t.schema !== sc) return false;
      if (acv === '存量表（已接入）' && !t.acc) return false;
      if (acv === '新表（未接入）' && t.acc) return false;
      if (raw && t.en.toLowerCase().indexOf(raw) < 0 && (t.cn || '').toLowerCase().indexOf(raw) < 0) return false;
      return true;
    });
  }

  var IC = {
    db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.6" rx="7.4" ry="2.7"></ellipse><path d="M4.6 5.6v12.8c0 1.5 3.3 2.7 7.4 2.7s7.4-1.2 7.4-2.7V5.6"></path><path d="M4.6 12c0 1.5 3.3 2.7 7.4 2.7s7.4-1.2 7.4-2.7"></path></svg>',
    schema: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.2 20.2 8 12 12.8 3.8 8 12 3.2Z"></path><path d="M3.8 12.4 12 17.2l8.2-4.8"></path><path d="M3.8 16.4 12 21.2l8.2-4.8"></path></svg>',
    table: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2.2"></rect><path d="M3.6 9.4h16.8M9.4 9.4v10"></path></svg>',
    caret: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 2.5 8 6l-3.5 3.5"></path></svg>',
    check: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.2 6.3 4.8 8.9 9.8 3.4"></path></svg>'
  };

  /* ---------------- 左侧目录树 ---------------- */
  function renderTree(list) {
    var wrap = el('obListWrap');
    if (!wrap) return;
    var keyword = q('obSearch').trim();

    if (!list.length) {
      wrap.innerHTML =
        '<div class="dt-empty">'
        + '<div class="ttl">数据中台暂无此表</div>'
        + '<div class="sub">' + (keyword ? '数据中台暂无与 <span class="kw">' + esc(keyword) + '</span> 匹配的数据表' : '数据中台暂无匹配的数据表')
        + '。</div>'
        + '</div>';
      return;
    }

    var groups = {}, order = [];
    list.forEach(function (t) {
      if (!groups[t.schema]) { groups[t.schema] = []; order.push(t.schema); }
      groups[t.schema].push(t);
    });

    var h = '<div class="dt-root"><span class="ic">' + IC.db + '</span><span>数据中台 Trino 生产库</span><span class="cnt">' + list.length + ' 张表</span></div>';

    order.forEach(function (g) {
      var open = OPEN[g] !== false;
      h += '<div class="dt-schema' + (open ? ' open' : '') + '">'
        + '<div class="dt-shead" onclick="obToggle(\'' + esc(g) + '\')">'
        + '<span class="dt-caret">' + IC.caret + '</span>'
        + '<span class="dt-sname">' + esc(g) + '</span>'
        + '<span class="dt-scnt">' + groups[g].length + '</span>'
        + '</div><div class="dt-sbody">';

      groups[g].forEach(function (t) {
        var on = !!OBSel[t.en];
        h += '<div class="dt-row' + (on ? ' on' : '') + '" onclick="obRowToggle(\'' + t.en + '\')" title="' + esc(t.cn) + ' · ' + esc(t.en) + '">'
          + '<span class="dt-chk">' + IC.check + '</span>'
          + '<span class="dt-meta"><span class="dt-cn">' + esc(t.cn) + '</span><span class="dt-en">' + esc(t.en) + '</span></span>'
          + (t.done ? '<span class="dt-flag">已体检</span>' : '')
          + '</div>';
      });
      h += '</div></div>';
    });

    wrap.innerHTML = h;
  }

  /* ---------------- 右侧三个视图 ---------------- */
  function show(view) {
    ['obCfgView', 'obReqView', 'obEmptyView'].forEach(function (id) {
      var e = el(id); if (e) e.classList.toggle('on', id === view);
    });
  }

  function renderHero() {
    var t = tblMeta(ACTIVE) || {};
    var info = OBINFO[ACTIVE] || { fields: [] };
    var m = META[ACTIVE] || { pk: 1, timeF: 1, vol: '—', unit: '', sync: '—', owner: '—' };
    if (el('obHeroCn')) el('obHeroCn').textContent = t.cn || '—';
    if (el('obHeroSchema')) el('obHeroSchema').textContent = t.schema || '—';
    if (el('obHeroEn')) el('obHeroEn').textContent = (t.schema ? t.schema + '.' : '') + (t.en || '—');
    if (el('obHeroDesc')) el('obHeroDesc').textContent = '数据中台 Trino 生产库 · 最近同步 ' + m.sync + ' · 负责人 ' + m.owner;

    var kpis = [
      { v: info.fields ? info.fields.length : 0, k: '字段总数' },
      { v: m.pk, k: '疑似主键' },
      { v: m.timeF, k: '时间字段' },
      { v: (m.sync || '').slice(11) || '—', k: '最近同步' }
    ];
    if (el('obHeroKpis')) {
      el('obHeroKpis').innerHTML = kpis.map(function (x) {
        return '<div class="ob-kpi"><div class="v">' + esc(x.v) + (x.u ? '<small>' + esc(x.u) + '</small>' : '') + '</div><div class="k">' + x.k + '</div></div>';
      }).join('');
    }
  }

  function renderChips() {
    var wrap = el('obSelChips');
    if (!wrap) return;
    var sels = selList();
    wrap.innerHTML = sels.map(function (en) {
      var t = tblMeta(en) || {};
      return '<span class="ob-ptab' + (en === ACTIVE ? ' on' : '') + '" onclick="obPickTbl2(\'' + en + '\')">'
        + esc(t.cn || en) + '<span class="x" onclick="event.stopPropagation();obRemove(\'' + en + '\')" title="移除">✕</span></span>';
    }).join('');
  }

  function renderQuick() {
    var wrap = el('obQuickTabs');
    if (!wrap) return;
    var rest = OBTBL.filter(function (t) { return !OBSel[t.en]; }).slice(0, 4);
    if (!rest.length) { wrap.innerHTML = '<span style="font-size:11px;color:var(--ink-4);">全部表已加入本次体检</span>'; return; }
    wrap.innerHTML = rest.map(function (t) {
      return '<button class="btn-ghost" style="height:30px;font-size:11.5px;" onclick="obAdd(\'' + t.en + '\')">＋ ' + esc(t.cn) + '</button>';
    }).join('');
  }

  /* 从工作台通知跳转：定位到指定表 */
  window.obFocusTbl = function (en) {
    if (!en) return;
    if (!tblMeta(en)) {
      OBTBL.unshift({ schema: 'ods_new', en: en, cn: '新接入表' });
    }
    OBSel[en] = 1;
    ACTIVE = en;
    REQ_MANUAL = false;
    ASKING = false;
    var i = el('obSearch');
    if (i) i.value = '';
    window.obRenderList();
    toast('已定位到数据表 ' + en + '，可继续配置体检基础信息');
  };

  function renderReq() {
    if (typeof window.reqOpen === 'function') window.reqOpen();
  }

  function renderRight() {
    var list = filtered();
    var sels = selList();

    if (REQ_MANUAL) { renderReq(); return; }
    if (!sels.length) { renderQuick(); show('obEmptyView'); return; }

    if (!ACTIVE || sels.indexOf(ACTIVE) < 0) ACTIVE = sels[sels.length - 1];
    show('obCfgView');
  }

  /* ---------------- 对外接口（覆盖原实现） ---------------- */
  window.obRenderList = function () {
    var list = filtered();
    var box = el('obSearchBox');
    if (box) box.classList.toggle('has-q', !!q('obSearch').trim());
    if (el('obTpCnt')) el('obTpCnt').textContent = list.length + ' 张表';
    if (el('obTblCnt')) el('obTblCnt').textContent = OBTBL.length;
    renderTree(list);
    window.obSelCnt();
    renderRight();
  };

  window.obSelCnt = function () {
    var n = selList().length;
    if (el('obSelCnt')) el('obSelCnt').textContent = '已选 ' + n + ' 张';
    if (el('obSelCnt2')) el('obSelCnt2').textContent = n;
    var hint = el('obCfgHint');
    if (hint && OBCFGMODE !== 'one') hint.textContent = '当前：批量模式 · 配置将统一应用到全部已选 ' + n + ' 张表';
    return n;
  };

  window.obRowToggle = function (en) {
    if (OBSel[en]) {
      delete OBSel[en];
      if (ACTIVE === en) ACTIVE = null;
    } else {
      OBSel[en] = 1;
      ACTIVE = en;
    }
    REQ_MANUAL = false;
    window.obRenderList();
  };

  window.obAdd = function (en) {
    OBSel[en] = 1;
    ACTIVE = en;
    REQ_MANUAL = false;
    window.obRenderList();
  };

  window.obRemove = function (en) {
    delete OBSel[en];
    if (ACTIVE === en) ACTIVE = null;
    window.obRenderList();
  };

  window.obPickTbl2 = function (en) { ACTIVE = en; renderHero(); renderChips(); };

  /* 供步骤 1 表清单 / 上传使用 */
  window.obActive = function () { return ACTIVE; };
  window.obSetActive = function (en) { ACTIVE = en || null; };

  window.obClearSel = function () {
    Object.keys(OBSel).forEach(function (k) { delete OBSel[k]; });
    ACTIVE = null;
    window.obRenderList();
  };

  window.obClearSearch = function () {
    var i = el('obSearch');
    if (i) i.value = '';
    REQ_MANUAL = false;
    ASKING = false;
    window.obRenderList();
  };

  window.obToggle = function (g) {
    OPEN[g] = (OPEN[g] === false);
    window.obRenderList();
  };

  window.obReqOpen = function () {
    REQ_MANUAL = false;
    var kw = q('obSearch').trim();
    if (typeof window.reqOpen === 'function') window.reqOpen(kw && kw.indexOf(' ') < 0 ? kw : null);
  };

  window.obReqClose = function () {
    REQ_MANUAL = false;
    if (typeof window.reqClose === 'function') window.reqClose();
    window.obRenderList();
  };

  window.obBackToCfg = function () {
    REQ_MANUAL = false;
    if (typeof window.reqClose === 'function') window.reqClose();
    window.obRenderList();
  };

  /* 让原有的“收藏 / 文件选择 / 单表配置”与新结构保持一致 */
  var _pick = window.obPick;
  window.obPick = function (stId) {
    var st = el(stId);
    if (st) { st.textContent = '已加载 · 演示文件'; st.classList.add('done'); }
    toast('文件已加载（演示）');
  };

  /* ---------------- 初始化 ---------------- */
  function boot() {
    if (!el('obListWrap')) return;
    ACTIVE = selList()[0] || null;
    window.obRenderList();
  }

  /* 深链：index.html#onboard 直接进入指定页（演示预览用） */
  function deepLink() {
    var h = (location.hash || '').replace('#', '');
    if (h && document.getElementById('page-' + h) && typeof showPage === 'function') {
      /* v37n · 体检报告页依赖运行时体检快照，直接深链进来没有数据 → 回体检记录 */
      if (h === 'ckrpt' && typeof window.ckRptCurrent === 'function' && !window.ckRptCurrent()) {
        showPage('checkup'); return;
      }
      showPage(h);
    }
  }
  deepLink();
  window.addEventListener('hashchange', deepLink);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
/* v33t · 一键体检三场景：历史记录派生 / 历史卡 / 一键查看 */
(function(){
  var ACK = {};                 // 已确认「重新体检」/ 收起的表，不再重复提示
  function el(id){return document.getElementById(id);}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function grade(rate){
    if(typeof window.rrGradeOf==='function')return window.rrGradeOf(rate);
    if(rate>=90)return{g:'A',t:'优秀'};if(rate>=80)return{g:'B',t:'良好'};
    if(rate>=70)return{g:'C',t:'合格'};if(rate>=60)return{g:'D',t:'待整改'};
    return{g:'E',t:'不合格'};
  }
  /* 唯一数据源：体检档案 CKRPT。按英文表名反查，取时间最近的一条。 */
  function histMap(){
    var m={};
    if(typeof CKRPT==='undefined')return m;
    Object.keys(CKRPT).forEach(function(id){
      var r=CKRPT[id];
      (r.tables||[]).forEach(function(t){
        if(!t||!t.en)return;
        if(!m[t.en])m[t.en]={cnt:0,id:id,time:'',user:'',pass:0,tot:0,rate:0,g:'—',gt:''};
        var cur=m[t.en];cur.cnt++;
        if(cur.time&&cur.time>=r.time)return;
        var pp=String(r.pass||'0/0').split('/');
        var p=parseInt(pp[0],10)||0,tot=parseInt(pp[1],10)||0;
        var rate=tot?Math.round(p/tot*1000)/10:0,G=grade(rate);
        cur.id=id;cur.time=r.time||'';cur.user=r.user||'';
        cur.pass=p;cur.tot=tot;cur.rate=rate;cur.g=G.g;cur.gt=G.t;
      });
    });
    return m;
  }
  window.obHistMap=histMap;
  function selected(){
    if(typeof OBSel==='undefined')return [];
    return Object.keys(OBSel).filter(function(k){return !!OBSel[k];});
  }
  function metaOf(en){
    if(typeof OBTBL==='undefined')return null;
    for(var i=0;i<OBTBL.length;i++)if(OBTBL[i].en===en)return OBTBL[i];
    return null;
  }
  function active(){
    return (typeof window.obActive==='function')?window.obActive():null;
  }
  function sync(){
    var card=el('obHistCard');if(!card)return;
    var H=histMap(),sels=selected();
    var hit=sels.filter(function(en){return H[en]&&!ACK[en];});
    var pill=el('obHistPill');if(!hit.length){card.style.display='none';if(pill)pill.style.display='none';window.OBHIST_CUR=null;return;}
    var a=active(),cur=(hit.indexOf(a)>=0)?a:hit[0],h=H[cur];
    var t=metaOf(cur)||{cn:cur,en:cur};
    var fo=el('ohcFold');
    if(HIST_FOLD){
      card.style.display='';card.classList.add('is-fold');
      if(pill)pill.style.display='none';
      var ttl0=el('ohcTitle');
      if(ttl0)ttl0.textContent='已收起历史体检提示 · '+hit.length+' 张表有历史体检记录';
      if(fo){fo.textContent='展开 ▾';fo.setAttribute('onclick','obHistUnfold()');fo.setAttribute('title','展开历史体检提示（不会丢失）');}
      window.OBHIST_CUR=cur;
      return;
    }
    card.style.display='';card.classList.remove('is-fold');
    if(fo){fo.textContent='收起 ✕';fo.setAttribute('onclick','obHistFold()');fo.setAttribute('title','收起提示，可随时点「展开」恢复');}
    if(pill)pill.style.display='none';
    var ttl=el('ohcTitle');
    if(ttl)ttl.textContent=(hit.length>1
      ? '已选 '+sels.length+' 张表中 '+hit.length+' 张有历史体检记录，是否一键查看？'
      : '「'+t.cn+'」已有历史体检记录，是否一键查看？');
    var m=el('ohcMeta');
    if(m)m.innerHTML=
       '<span><span class="k">表</span>'+esc(t.cn)+' <span class="en">'+esc(t.en)+'</span></span>'
      +'<span><span class="k">最近体检</span>'+esc(h.time)+'</span>'
      +'<span><span class="k">申请人</span>'+esc(h.user)+'</span>'
      +'<span><span class="k">质量等级</span><b class="ql-g g-'+h.g+'">'+h.g+'</b>'+esc(h.gt)+'</span>'
      +'<span><span class="k">规则通过率</span><b>'+h.rate.toFixed(1)+'%</b>（'+h.pass+'/'+h.tot+'）</span>'
      +'<span><span class="k">历史</span>共 '+h.cnt+' 次</span>'
      +'<span class="en">'+esc(h.id)+'</span>';
    var more=el('ohcMore');
    if(more){
      var rest=hit.filter(function(en){return en!==cur;});
      more.innerHTML=rest.length
        ? '其它有记录：'+rest.map(function(en){
            var x=metaOf(en)||{cn:en};
            return '<span class="ohc-chip" onclick="obHistPick(\''+en+'\')">'+esc(x.cn)+' · '+H[en].g+'</span>';
          }).join('') : '';
    }
    window.OBHIST_CUR=cur;
  }
  window.obHistSync=sync;
  /* 一键查看：进「体检记录 › 表维度 › 该表」的明细页（只带这张表，不混入整份报告的其他表） */
  window.obHistView=function(en){
    var H=histMap(),k=en||window.OBHIST_CUR,h=k&&H[k];
    if(!h)return;
    /* v39 · 先弹只读预览（同体检记录 › 表维度报告），右上角「查看详情」再进报告页 */
    if(k&&typeof window.ckTblRptPayload==='function'&&typeof window.obRptPreview==='function'){
      var rep=window.ckTblRptPayload(h.id,k);
      if(rep){window.obRptPreview(rep);return;}
    }
    if(k&&typeof window.ckOpenTblRpt==='function'&&typeof CKRPT!=='undefined'&&CKRPT[h.id]){
      window.ckOpenTblRpt(h.id,k,1);return;
    }
    if(typeof window.ckOpenRpt==='function')window.ckOpenRpt(h.id);
  };
  /* 重新体检 / 收起：本批已选且有记录的表都标记为已确认，保留勾选继续场景二 */
  window.obHistAck=function(en){
    if(en){ACK[en]=1;}
    else{var H=histMap();selected().forEach(function(x){if(H[x])ACK[x]=1;});}
    sync();
  };
  var HIST_FOLD=false;
    window.obHistFold=function(){HIST_FOLD=true;sync();};
    window.obHistUnfold=function(){HIST_FOLD=false;sync();};
    window.obHistPick=function(en){
    if(typeof window.obSetActive==='function')window.obSetActive(en);
    if(typeof window.obPickTbl2==='function')window.obPickTbl2(en);
    sync();
  };
  window.obHistReset=function(en){
    if(en)delete ACK[en];else ACK={};
    sync();
  };
  /* 目录树标记改为派生：有历史显示「已体检 · X」，无历史不显示 */
  function paintFlags(){
    var H=histMap();
    Array.prototype.forEach.call(document.querySelectorAll('#obListWrap .dt-row'),function(row){
      var old=row.querySelector('.dt-flag');if(old)old.parentNode.removeChild(old);
      var enEl=row.querySelector('.dt-en');if(!enEl)return;
      var en=enEl.textContent.trim(),h=H[en];if(!h)return;
      var sp=document.createElement('span');
      sp.className='dt-flag hg-'+h.g;
      sp.innerHTML='<span class="fl">已体检 · </span><span class="fg">'+h.g+'</span>';
      sp.setAttribute('data-en',en);
      sp.setAttribute('data-grade',h.g);
      sp.title='最近体检 '+h.time+' · 质量等级 '+h.g+' · 规则通过率 '
        +h.rate.toFixed(1)+'%（'+h.pass+'/'+h.tot+'）· 共 '+h.cnt+' 次';
      row.appendChild(sp);
    });
  }
  window.obHistPaintFlags=paintFlags;
  /* 包装统一渲染入口（后续脚本还会再包一层，链式调用不冲突） */
  var _r=window.obRenderList;
  window.obRenderList=function(){
    var r=_r?_r.apply(this,arguments):null;
    paintFlags();sync();
    return r;
  };
  var _p=window.obPickTbl2;
  if(typeof _p==='function'){
    window.obPickTbl2=function(){var r=_p.apply(this,arguments);sync();return r;};
  }
  var _t=window.obRowToggle;
  if(typeof _t==='function'){
    window.obRowToggle=function(en){
      var was=(typeof OBSel!=='undefined')&&!!OBSel[en];
      var r=_t.apply(this,arguments);
      if(was&&typeof OBSel!=='undefined'&&!OBSel[en])delete ACK[en];
      return r;
    };
  }
  /* 首次同步：boot 可能已跑过，也可能在 DOMContentLoaded 之后 */
  function bootSync(){paintFlags();sync();}
  bootSync();
  document.addEventListener('DOMContentLoaded',function(){setTimeout(bootSync,0);});
  setTimeout(bootSync,0);
})();

/* ============================================================
   v42 · 规则配置 › 新建规则（表范围右侧 tab）
   ============================================================ */
(function () {
  var NR = { lvl: 't', imp: 0 };
  var TPL = {
    'AI 生成': [
      { n: '字段非空校验', d: '完整性', thr: '空值率 ≤ 1%' },
      { n: '主键唯一性校验', d: '唯一性', thr: '重复行数 = 0' },
      { n: '枚举值合法性校验', d: '有效性', thr: '越界行数 ≤ 0.1%' },
      { n: '时间字段及时性校验', d: '及时性', thr: '延迟 ≤ 15 分钟' }
    ],
    '手工新增': [{ n: '自定义规则', d: '准确性', thr: '' }],
    '规则库': [
      { n: '标准完整性规则', d: '完整性', thr: '空值率 ≤ 0.5%' },
      { n: '标准唯一性规则', d: '唯一性', thr: '重复行数 = 0' }
    ],
    '需求文档': [
      { n: '需求文档推导 · 非空约束', d: '完整性', thr: '必填字段非空' },
      { n: '需求文档推导 · 值域约束', d: '有效性', thr: '符合需求文档定义' }
    ]
  };
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  window.obNewRuleSrc = function () {
    var src = (el('obNrSrc') || {}).value || 'AI 生成';
    var list = TPL[src] || TPL['AI 生成'];
    var sel = el('obNrTpl');
    if (sel) {
      sel.innerHTML = list.map(function (t) { return '<option value="' + esc(t.n) + '">' + esc(t.n) + '</option>'; }).join('');
    }
    window.obNewRuleTpl();
  };
  window.obNewRuleTpl = function () {
    var src = (el('obNrSrc') || {}).value || 'AI 生成';
    var list = TPL[src] || TPL['AI 生成'];
    var name = (el('obNrTpl') || {}).value || (list[0] ? list[0].n : '');
    var hit = list.filter(function (t) { return t.n === name; })[0] || list[0];
    var thr = el('obNrThr'), dim = el('obNrDim');
    if (thr && hit && !thr.value) thr.value = hit.thr || '';
    if (dim && hit) dim.value = hit.d || '准确性';
  };
  window.obNrLvlPick = function (k) {
    NR.lvl = k;
    Array.prototype.forEach.call((el('obNrLvl') || {}).children || [], function (c) {
      c.classList.toggle('on', c.getAttribute('data-k') === k);
    });
  };
  window.obNrImpPick = function (v) {
    NR.imp = +v || 0;
    Array.prototype.forEach.call((el('obNrImp') || {}).children || [], function (c) {
      c.classList.toggle('on', (+c.getAttribute('data-k')) === NR.imp);
    });
  };
  window.obNewRuleOpen = function () {
    var src = el('rlTblSel'), dst = el('obNrTbl');
    if (src && dst) { dst.innerHTML = src.innerHTML; dst.value = src.value; }
    NR = { lvl: 't', imp: 0 };
    var s = el('obNrSrc'); if (s) s.value = 'AI 生成';
    var n = el('obNrName'); if (n) n.value = '';
    var t = el('obNrThr'); if (t) t.value = '';
    var d = el('obNrDim'); if (d) d.value = '';
    var q = el('obNrSql'); if (q) q.value = '';
    window.obNrLvlPick('t'); window.obNrImpPick(0);
    window.obNewRuleSrc();
    var m = el('obNewMask'), md = el('obNewModal');
    if (m) m.classList.add('on');
    if (md) md.classList.add('on');
    setTimeout(function () { if (el('obNrName')) el('obNrName').focus(); }, 30);
  };
  window.obNewRuleClose = function () {
    var m = el('obNewMask'), md = el('obNewModal');
    if (m) m.classList.remove('on');
    if (md) md.classList.remove('on');
  };
  window.obNewRuleSave = function () {
    var name = ((el('obNrName') || {}).value || '').trim();
    var tbl = (el('obNrTbl') || {}).value || '';
    var src = (el('obNrSrc') || {}).value || 'AI 生成';
    var thr = ((el('obNrThr') || {}).value || '').trim();
    var dim = ((el('obNrDim') || {}).value || '').trim() || '准确性';
    var sql = ((el('obNrSql') || {}).value || '').trim();
    var tpl = ((el('obNrTpl') || {}).value || '');
    if (!name) { if (typeof toast === 'function') toast('请填写规则名称'); return; }
    if (!tbl) { if (typeof toast === 'function') toast('请选择表名'); return; }
    if (src !== '手工新增' && !thr) { if (typeof toast === 'function') toast('请填写阈值配置'); return; }
    if (typeof window.rlAddRule === 'function') {
      window.rlAddRule(tbl, NR.lvl, {
        name: name, desc: name, src: src, tpl: tpl, thr: thr, dim: dim, sql: sql, strong: NR.imp === 1
      });
    }
    window.obNewRuleClose();
    if (typeof toast === 'function') toast('已新建规则：' + name + '（' + src + '）');
  };
})();
