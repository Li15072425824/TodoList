
/* ============================================================
   v33 · 步骤2 主从联动（后加载覆盖层）
   左 1/4 表维度目录树（数据取自 v6.1 rules.js 的 rlData/rlKeys）
   右 3/4 保留 v6.1 行内编辑 / SQL 规则表，点表即切换
   ============================================================ */
(function () {
  function el(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var KEYS = [], CUR = '', ROOT = true, GRP = {}, SUB = {};
  function data() { return (typeof window.rlData === 'function') ? window.rlData() : {}; }
  function meta(k) {
    return (typeof OBRULE_META !== 'undefined' && OBRULE_META[k]) || { cn: k, schema: 'ods_plm', fld: [] };
  }
  function cn(k) { return meta(k).cn || k; }
  function full(k) { return 's3voyah.' + (meta(k).schema || 'ods_plm') + '.' + k; }
  function counts() {
    var d = data(), t = 0, f = 0;
    KEYS.forEach(function (k) {
      t += ((d[k] || {}).t || []).length;
      f += ((d[k] || {}).f || []).length;
    });
    return { t: t, f: f };
  }

  function tree() {
    var box = el('dgRuleNav');
    if (!box) return;
    var d = data(), c = counts();
    var h = '<div class="dg-rnav-hd"><span class="sq"></span><b>表维度规则</b><span class="dg-rnav-sub">按表查看 / 配置</span></div>';
    h += '<div class="dg-rnav-scroll">';
    h += '<div class="dg-node root" onclick="dgToggleRoot()"><span class="caret">' + (ROOT ? '−' : '＋')
      + '</span><span class="ic">▤</span><span class="nm">数据中台 Trino 生产库</span><span class="ct">' + KEYS.length + ' 表</span></div>';
    if (ROOT) {
      var g = meta(KEYS[0] || '').schema || 'ods_plm';
      var gname = 's3voyah.' + g;
      var gopen = GRP[g] !== false;
      h += '<div class="dg-node grp" onclick="dgToggleGrp(\'' + g + '\')"><span class="caret">' + (gopen ? '−' : '＋')
        + '</span><span class="ic">▸</span><span class="nm">' + esc(gname) + '</span><span class="ct">(' + KEYS.length + ')</span></div>';
      if (gopen) {
        KEYS.forEach(function (k) {
          var on = (k === CUR), op = (SUB[k] === undefined) ? on : SUB[k];
          var tk = ((d[k] || {}).t || []).length, fk = ((d[k] || {}).f || []).length;
          h += '<div class="dg-leaf' + (on ? ' on' : '') + '" onclick="dgRulePick(\'' + k + '\')">'
            + '<span class="dg-leaf-nm">' + esc(cn(k)) + '</span>'
            + '<span class="dg-leaf-en">' + esc(full(k)) + '</span>'
            + '<span class="dg-leaf-ct">' + (tk + fk) + '</span></div>';
          if (op) {
            var ts = (d[k] || {}).t || [];
            h += '<div class="dg-sub">';
            if (!ts.length) h += '<div class="dg-sub-empty">暂无表维度规则</div>';
            ts.forEach(function (r) {
              h += '<div class="dg-subrow"><i></i><span>' + esc(r.name || '规则') + '</span></div>';
            });
            h += '</div>';
          }
        });
      }
    }
    h += '</div><div class="dg-rnav-ft"><span>表维度 <b>' + c.t + '</b> 条</span><span>字段维度 <b>' + c.f + '</b> 条</span></div>';
    box.innerHTML = h;
  }

  /* 右栏标题对齐第30次定稿：「中文名 · 表/字段维度规则」 */
  function title() {
    var box = el('obRuleTree');
    if (!box) return;
    var tb = box.querySelector('.rl-meta .tb');
    if (!tb || !CUR) return;
    var tab = (typeof window.rlCurTab === 'function') ? window.rlCurTab() : 't';
    tb.textContent = cn(CUR) + ' · ' + (tab === 'f' ? '字段维度规则' : '表维度规则');
  }

  function init() {
    KEYS = (typeof window.rlKeys === 'function') ? window.rlKeys() : [];
    if (!KEYS.length && typeof OBRULE_KEYS !== 'undefined') KEYS = OBRULE_KEYS.slice();
    CUR = KEYS[0] || '';

    /* 切表：保留 v6.1 的 rlPick，额外同步左树高亮与右栏标题 */
    var _pick = window.rlPick;
    window.rlPick = function (k) {
      if (_pick) _pick(k);
      if (KEYS.indexOf(k) >= 0) CUR = k;
      tree(); title();
    };
    /* Tab 切换：同步标题 */
    var _tab = window.rlTab;
    window.rlTab = function (node, key) { if (_tab) _tab(node, key); title(); };
    /* obAutoGen 完成时：v6.1 渲染右栏 + 我们渲染左树 */
    var _tree = window.obRuleTree;
    window.obRuleTree = function () { if (_tree) _tree(); tree(); title(); };
    /* 外部点表入口 */
    window.obRulePick = function (k) { window.dgRulePick(k); };

    window.dgRulePick = function (k) {
      if (KEYS.indexOf(k) < 0) return;
      CUR = k; SUB[k] = true;
      var sel = el('rlTblSel'); if (sel) sel.value = k;
      window.rlPick(k);
    };
    window.dgToggleRoot = function () { ROOT = !ROOT; tree(); };
    window.dgToggleGrp = function (g) { GRP[g] = GRP[g] === false; tree(); };

    tree(); title();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 10); });
  } else {
    setTimeout(init, 10);
  }
})();

/* v33j · 标题栏说明 ⓘ 悬浮查看原文 */
(function(){
  function esc(t){return String(t||'').replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c];});}
  function show(txt,node){
    var t=document.getElementById('dgHintTip');
    if(!t){t=document.createElement('div');t.id='dgHintTip';t.className='rl-ftip dg-tip';document.body.appendChild(t);}
    var rows=String(txt).split(/[\n\r]+/).map(function(x){return x.trim();}).filter(Boolean);
    var multi=rows.length>1;
    t.innerHTML=rows.map(function(x){
      return '<div class="dg-tip-row">'+(multi&&!/^[·•]/.test(x)?'· ':'')+esc(x)+'</div>';
    }).join('');
    t.style.display='block';
    var r=node.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
    var l=r.right+8; if(l+w>window.innerWidth-12) l=Math.max(12,r.left-w-8);
    var y=r.bottom+6; if(y+h>window.innerHeight-12) y=Math.max(12,r.top-h-6);
    t.style.left=l+'px'; t.style.top=y+'px';
  }
  function hide(){var t=document.getElementById('dgHintTip');if(t)t.style.display='none';}
  document.addEventListener('mouseover',function(e){
    var n=e.target; if(!n||!n.closest)return;
    var h=n.closest('.ob-sec-h .hint,.rq-info');
    if(h){var txt=(h.getAttribute('data-tip')||h.textContent||'').trim(); if(txt)show(txt,h);}
  });
  document.addEventListener('mouseout',function(e){
    var n=e.target; if(n&&n.closest&&n.closest('.ob-sec-h .hint,.rq-info'))hide();
  });
  window.dgHintHide=hide;
})();

/* v33o · 质量报告：A–E 等级 / 表维度 / 字段维度明细 */
(function(){
  var DC={'完整性':'#0FA5A5','唯一性':'#7A6BE8','准确性':'#2E9B8F','一致性':'#6C8AE4','有效性':'#E8912D','及时性':'#B07A2A'};
  var FLD={
    'ods_plm_work_order':{cn:'生产工单',fields:34,rules:6,pass:5,rows:[
      {cn:'联系人手机号',en:'contact_phone',rule:'手机号格式与脱敏校验',dim:'有效性',lv:'弱',st:'bad',bad:'1.2 万条'},
      {cn:'工单号',en:'work_order_id',rule:'主键唯一性校验',dim:'唯一性',lv:'强',st:'ok',bad:'0'},
      {cn:'计划数量',en:'plan_qty',rule:'数值区间校验',dim:'准确性',lv:'弱',st:'ok',bad:'0'},
      {cn:'创建时间',en:'create_time',rule:'时间戳非空校验',dim:'完整性',lv:'弱',st:'ok',bad:'0'},
      {cn:'产线编码',en:'line_code',rule:'编码一致性校验',dim:'一致性',lv:'弱',st:'ok',bad:'0'},
      {cn:'更新时间',en:'update_time',rule:'更新时效 SLA',dim:'及时性',lv:'弱',st:'ok',bad:'0'}
    ]},
    'ods_plm_bom_snapshot':{cn:'BOM 快照',fields:28,rules:5,pass:4,rows:[
      {cn:'快照时间',en:'snapshot_time',rule:'更新时延不超 SLA',dim:'及时性',lv:'弱',st:'bad',bad:'延迟 5.4 小时'},
      {cn:'BOM 行号',en:'bom_line_id',rule:'主键唯一性校验',dim:'唯一性',lv:'强',st:'ok',bad:'0'},
      {cn:'物料编码',en:'material_code',rule:'编码格式校验',dim:'准确性',lv:'弱',st:'ok',bad:'0'},
      {cn:'用量',en:'usage_qty',rule:'非负数值校验',dim:'有效性',lv:'弱',st:'ok',bad:'0'},
      {cn:'备注',en:'remark',rule:'备注完整率校验',dim:'完整性',lv:'弱',st:'ok',bad:'0'}
    ]},
    'ods_plm_route':{cn:'工艺路线',fields:24,rules:3,pass:3,rows:[
      {cn:'路线编码',en:'route_code',rule:'主键唯一性校验',dim:'唯一性',lv:'强',st:'ok',bad:'0'},
      {cn:'工序序号',en:'step_no',rule:'序号连续性校验',dim:'一致性',lv:'弱',st:'ok',bad:'0'},
      {cn:'工序名称',en:'step_name',rule:'非空校验',dim:'完整性',lv:'弱',st:'ok',bad:'0'}
    ]}
  };
  var BAD={
    'contact_phone':{cols:['工单号','contact_phone','命中原因'],rows:[
      ['WO-20261110-0012','13800138000','手机号明文存储，未脱敏'],
      ['WO-20261110-0035','13912345678','手机号明文存储，未脱敏'],
      ['WO-20261110-0088','13700137000','区号缺失，格式不合法'],
      ['WO-20261110-0104','13611112222','手机号明文存储，未脱敏']
    ]},
    'snapshot_time':{cols:['快照批次','snapshot_time','延迟时长'],rows:[
      ['V20261110.03','2026-11-10 02:12','+5.4 h'],
      ['V20261110.02','2026-11-09 02:31','+5.7 h'],
      ['V20261110.01','2026-11-08 02:24','+5.2 h']
    ]}
  };
  var PG={},PGS=3;
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function gradeOf(rate){
    if(rate>=90)return{g:'A',t:'优秀'};
    if(rate>=80)return{g:'B',t:'良好'};
    if(rate>=70)return{g:'C',t:'合格'};
    if(rate>=60)return{g:'D',t:'待整改'};
    return{g:'E',t:'不合格'};
  }
  window.rrGradeOf=gradeOf;
  function fallback(en,cn){
    return {cn:cn||en,fields:20,rules:3,pass:2,rows:[
      {cn:'业务主键',en:'biz_id',rule:'主键唯一性校验',dim:'唯一性',lv:'强',st:'ok',bad:'0'},
      {cn:'业务名称',en:'biz_name',rule:'非空校验',dim:'完整性',lv:'弱',st:'ok',bad:'0'},
      {cn:'更新时间',en:'update_time',rule:'更新时效 SLA',dim:'及时性',lv:'弱',st:'bad',bad:'延迟 4.1 小时',key:'generic_bad'}
    ]};
  }
  function xBody(key){
    var b=BAD[key]||{cols:['主键','字段值','命中原因'],rows:[
      ['RK-20261110-0021','—','更新时延超出 SLA 阈值'],
      ['RK-20261110-0033','—','更新时延超出 SLA 阈值']
    ]};
    var np=Math.ceil(b.rows.length/PGS)||1,cur=Math.min(PG[key]||0,np-1);PG[key]=cur;
    var h=DGTable.head({"mode":"struct","attrs":[],"seams":{"pre":"","mid1":"","mid2":"<thead><tr>"}})+b.cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>';
    b.rows.slice(cur*PGS,(cur+1)*PGS).forEach(function(r){
      h+='<tr>'+r.map(function(v,i){return '<td'+(i===0?' style="font-family:var(--mono)"':'')+(i===r.length-1?' class="rd-iss"':'')+'>'+esc(v)+'</td>';}).join('')+'</tr>';
    });
    h+='</tbody></table>';
    if(np>1){
      h+='<div class="dw-pg">'
        +'<span class="pgb'+(cur===0?' dis':'')+'" onclick="rrPage(\''+key+'\',-1)">‹</span>'
        +'<span class="pgt">'+(cur+1)+' / '+np+'</span>'
        +'<span class="pgb'+(cur===np-1?' dis':'')+'" onclick="rrPage(\''+key+'\',1)">›</span></div>';
    }else{
      h+='<div class="dw-pg"><span class="pgb dis">‹</span><span class="pgt">1 / 1</span><span class="pgb dis">›</span></div>';
    }
    return h;
  }
  window.rrPage=function(key,d){
    var b=BAD[key]||{rows:[1,2]},np=Math.ceil(b.rows.length/PGS)||1;
    PG[key]=Math.max(0,Math.min(np-1,(PG[key]||0)+d));
    var btns=document.querySelectorAll('#rrBody .dw-xbtn');
    for(var i=0;i<btns.length;i++){
      var bx=btns[i].nextElementSibling;
      if(bx&&bx.getAttribute('data-k')===key)bx.innerHTML=xBody(key);
    }
  };
  window.rrX=function(btn,key){
    var bx=btn.nextElementSibling,open=bx.classList.toggle('show');
    btn.querySelector('.ar').textContent=open?'▴':'▾';
    if(open&&!bx.innerHTML)bx.innerHTML=xBody(key);
  };
  window.rrOpenDetail=function(en,cn){
    var d=FLD[en]||fallback(en,cn);
    var h=document.getElementById('rrHead'),b=document.getElementById('rrBody'),m=document.getElementById('rrMask');
    if(!h||!b||!m)return;
    Object.keys(PG).forEach(function(k){delete PG[k];});
    h.innerHTML='<b>'+esc(d.cn)+' · 字段维度明细</b><span class="en">'+esc(en)+'</span>'
      +'<span class="link dw-x" onclick="rrCloseDetail()">✕</span>';
    var bad=d.rules-d.pass;
    var html='<div class="rr-dsum"><span>字段总数<b>'+d.fields+'</b></span><span>规则数<b>'+d.rules+'</b></span>'
      +'<span>通过<b>'+d.pass+'</b></span><span>未通过<b>'+bad+'</b></span>'
      +'<span>通过率<b>'+(d.rules?Math.round(d.pass/d.rules*1000)/10:0)+'%</b></span></div>';
    d.rows.forEach(function(r,i){
      var isBad=r.st==='bad',key=r.key||r.en;
      html+='<div class="rr-fcard'+(isBad?' bad':'')+'">'
        +'<div class="rr-fh"><span class="nm">'+esc(r.cn)+'</span><span class="en">'+esc(r.en)+'</span>'
        +'<span class="dimtag" data-d="'+esc(r.dim)+'">'+esc(r.dim)+'</span>'
        +'<span class="lv '+(r.lv==='强'?'lv-s':'lv-w')+'">'+esc(r.lv)+'</span>'
        +'<span class="rl">'+esc(r.rule)+'</span>'
        +'<span class="st '+(isBad?'bad':'ok')+'">'+(isBad?'异常 '+esc(r.bad):'通过')+'</span></div>';
      if(isBad){
        html+='<button class="dw-xbtn" onclick="rrX(this,\''+key+'\')"><span>查看异常明细 · '+esc(r.cn)+'</span><span class="ar">▾</span></button>'
          +'<div class="dw-xbody" data-k="'+key+'"></div>';
      }
      html+='</div>';
    });
    html+='<div class="rr-fnote">仅展示命中规则的字段；异常明细为抽样数据，分页查看。</div>';
    b.innerHTML=html;
    m.classList.add('show');
    window.dgHintHide&&window.dgHintHide();
  };
  window.rrCloseDetail=function(){var m=document.getElementById('rrMask');if(m)m.classList.remove('show');};
  /* 体检档案报告抽屉共用：概览 + 表维度（与一键体检试跑同一口径） */
  function chipHTML(list){
    if(!list||!list.length)return '<span class="rr-zero">0</span>';
    return list.map(function(x){return '<span class="rr-chip d-'+esc(x.dim)+'">'+esc(x.dim)+' '+x.n+'</span>';}).join(' ');
  }
  window.rrOverview=function(c){
    var G=gradeOf(c.rate),tp='A：规则通过率 ≥ 90%&#10;B：80% ~ 90%&#10;C：70% ~ 80%&#10;D：60% ~ 70%&#10;E：低于 60%，判定不合格';
    var bars=(c.dims||[]).map(function(d){return '<div class="rr-bar"><div class="lb"><span>'+esc(d.n)+'</span><b>'+d.v+'</b></div><div class="tr"><i style="width:'+d.v+'%"></i></div></div>';}).join('');
    var fl=(c.fails||[]),tot=fl.reduce(function(a,x){return a+x.n;},0)||1;
    var fb=fl.map(function(x){return '<i style="width:'+(x.n/tot*100)+'%;background:'+(DC[x.dim]||'#8A9499')+'"></i>';}).join('');
    var lg=fl.map(function(x){return '<span><i style="background:'+(DC[x.dim]||'#8A9499')+'"></i>'+esc(x.dim)+' '+x.n+' 条 · '+Math.round(x.n/tot*100)+'%</span>';}).join('');
    if(!fl.length){fb='<i style="width:100%;background:#C9E9DF"></i>';lg='<span><i style="background:#C9E9DF"></i>全部规则通过 · 0 条未通过</span>';}
    return '<div class="card rr-ov" style="margin-bottom:12px;">'
      +'<div class="rr-ov-hd"><div class="rr-gbadge g-'+G.g+'">'
      +'<div class="rr-gb-l">整体质量等级</div><div class="rr-gb-v">'+G.g+'</div>'
      +'<div class="rr-gb-t">'+G.t+' · 规则通过率 '+c.rate.toFixed(1)+'%<span class="rq-info rr-i" data-tip="'+tp+'">i</span></div></div>'
      +'<div class="rr-kpis">'
      +'<div class="rr-kpi"><span>体检表数</span><b>'+c.tables+'</b><i>张</i></div>'
      +'<div class="rr-kpi"><span>规则总数</span><b>'+c.rules+'</b><i>条</i></div>'
      +'<div class="rr-kpi"><span>规则通过率</span><b>'+c.rate.toFixed(1)+'</b><i>%</i></div>'
      +'<div class="rr-kpi"><span>字段总数</span><b>'+c.fields+'</b><i>个</i></div>'
      +'</div></div>'
      +'<div class="rr-ov-b"><div class="rr-failblk"><div class="rr-sub">未通过规则分类占比 <em>共 '+(c.rules-c.pass)+' 条</em></div>'
      +'<div class="rr-fbar">'+fb+'</div><div class="rr-flg">'+lg+'</div></div>'
      +'<div class="rr-dimblk"><div class="rr-sub">六性得分 <em>满分 100</em></div><div class="rr-bars">'+bars+'</div></div></div></div>';
  };
  window.rrTables=function(c){
    var rows=(c.rows||[]).map(function(r){
      return '<tr><td><b class="rr-cn">'+esc(r.cn)+'</b></td>'
        +'<td><span class="rr-en" title="'+esc(r.en)+'">'+esc(r.en)+'</span></td>'
        +'<td><b class="rr-num">'+r.pass+'</b></td><td class="rr-num2">'+r.rules+'</td>'
        +'<td><b class="rr-rate'+(r.rate<70?' low':'')+'">'+r.rate.toFixed(1)+'%</b></td>'
        +'<td>'+chipHTML(r.fails)+'</td>'
        +'<td><span class="link" onclick="rrOpenDetail(\''+esc(r.en)+'\',\''+esc(r.cn)+'\')">查看明细 →</span></td></tr>';
    }).join('');
    return '<div class="rr-sec-t">表维度明细<span>未通过规则按六性维度分类统计；点击「查看明细」下钻到字段维度规则与异常样本</span></div>'
      +'<div class="tbl-wrap" style="border:1px solid var(--line);border-radius:10px;overflow:hidden;">'
      +DGTable.head({"mode":"struct","attrs":[["class","tbl rr-tb2"],["style","table-layout:fixed;"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"colRaw":"<colgroup><col style=\"width:13.6%\"><col style=\"width:23.4%\"><col style=\"width:9.7%\"><col style=\"width:8.8%\"><col style=\"width:10.7%\"><col style=\"width:19.5%\"><col style=\"width:14.3%\"></colgroup>","theadRaw":"<thead><tr><th>表名（中文）</th><th>英文名</th><th>规则通过数</th><th>规则数</th><th>规则通过率</th><th>未通过规则分类个数</th><th>查看明细</th></tr></thead>"})+rows+'</tbody></table></div>';
  };
})();
/* v33p · 字段明细：六性数据 / 排序 / 规则抽屉 */
(function(){
  var DIMS=['准确性','完整性','一致性','及时性','唯一性','有效性'];
  /* 字段 -> 维度 -> [通过数, 规则总数]；未列出的维度表示该字段无此维度规则 */
  var DATA={
    'vehicle_model_code':{'完整性':[2,3],'唯一性':[1,1],'有效性':[1,2],'一致性':[1,1]},
    'vehicle_model_name':{'完整性':[1,2],'准确性':[1,1],'有效性':[1,1]},
    'brand_code':{'有效性':[1,3],'完整性':[1,1],'一致性':[1,1]},
    'platform_code':{'有效性':[1,2],'完整性':[1,1],'一致性':[1,1]},
    'power_type':{'有效性':[1,2],'准确性':[1,1]},
    'vehicle_price':{'准确性':[4,5],'完整性':[1,1],'有效性':[1,1]},
    'legacy_erp_code':{'完整性':[0,2]},
    'ext_attr_json':{'完整性':[1,2],'有效性':[1,1]},
    'update_time':{'及时性':[1,2],'完整性':[1,1]}
  };
  var TPL={
    '准确性':['数值区间校验','格式正则校验','精度小数位校验','业务口径比对','跨源数值比对'],
    '完整性':['字段非空校验','空值率阈值校验','必填字段覆盖率','主键补全校验','分区完整性校验'],
    '一致性':['跨表编码一致性','字典映射一致性','主外键参照一致性','历史快照比对','单位口径一致性'],
    '及时性':['更新时延 SLA','分区及时产出','调度完成时效','数据新鲜度校验','增量延迟监控'],
    '唯一性':['主键唯一性校验','重复值检测','组合键去重校验','业务编号唯一','跨分区重复校验'],
    '有效性':['枚举值域校验','值域范围校验','正则格式校验','逻辑有效性校验','状态码合法性校验']
  };
  var TH={
    '准确性':'数值区间 [0, 500000]','完整性':'空值率 ≤ 0.5%','一致性':'跨表一致率 = 100%',
    '及时性':'延迟 ≤ 24 h','唯一性':'重复行数 = 0','有效性':'域外行数 = 0'
  };
  var WHY={
    '准确性':'数值超出业务合理区间','完整性':'字段为空 / 缺失','一致性':'与主数据字典不一致',
    '及时性':'分区产出超过 SLA','唯一性':'主键重复','有效性':'值不在标准枚举域内'
  };
  var SMP={
    '准确性':'980000','完整性':'(null)','一致性':'UNKNOWN','及时性':'2026-10-19 06:30',
    '唯一性':'VM-000128','有效性':'OTHER'
  };
  var PGS=3,PG={},FDS={k:'rate',dir:1};
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function sum(f){
    var p=0,t=0,d=DATA[f]||{};
    DIMS.forEach(function(k){if(d[k]){p+=d[k][0];t+=d[k][1];}});
    return {p:p,t:t,bad:t-p,rate:t?Math.round(p/t*1000)/10:0};
  }
  function lv(p,t){
    var b=t-p;if(!b)return 'ok';
    var r=b/t*100;
    if(r<=20)return 'y';
    if(r<=50)return 'o';
    return 'r';
  }
  function sumHTML(s){
    return '<b class="gd-rate'+(s.rate<70?' low':'')+'">'+s.rate.toFixed(1)+'%</b>';
  }
  /* v59 · 巡检版本切换：基准快照按批次确定性偏移，复用 fdInit 重绘 */
  var DG_VER_BASE = null;
  var DG_VERS = [
    {n:'当前版本', d:'2026-11-10 14:30', rate:91.4, grade:'A', tbad:2, fbad:4, cut:0},
    {n:'上一版本', d:'2026-11-03 14:30', rate:84.3, grade:'B', tbad:3, fbad:6, cut:1},
    {n:'更早版本', d:'2026-10-27 14:30', rate:76.1, grade:'C', tbad:5, fbad:8, cut:2}
  ];
  window.dgVerSwitch = function (i) {
    var V = DG_VERS[i] || DG_VERS[0];
    if (!DG_VER_BASE) {
      DG_VER_BASE = {};
      Object.keys(DATA).forEach(function (f) {
        DG_VER_BASE[f] = {};
        Object.keys(DATA[f]).forEach(function (d) { DG_VER_BASE[f][d] = DATA[f][d].slice(); });
      });
    }
    var cut = V.cut, nd = {};
    Object.keys(DG_VER_BASE).forEach(function (f) {
      if (f === '__all__') return;
      nd[f] = {};
      Object.keys(DG_VER_BASE[f]).forEach(function (d) {
        var v = DG_VER_BASE[f][d], t = v[1], p = v[0];
        if (cut && t > 1) {
          var dec = Math.min(cut, t - 1);
          p = Math.max(0, p - dec);
        }
        nd[f][d] = [p, t];
      });
    });
    DATA = nd;
    if (typeof fdInit === "function") fdInit();
    /* KPI：按 label 文本定位 b，基本 DOM 操作，兼容内联块/拆分两版 */
    var page = document.getElementById("page-detail");
    if (page) {
      var labs = page.querySelectorAll("#fdKpiRow label"), kv = {
        "规则通过率": V.rate + "%", "表级异常": V.tbad, "字段级异常": V.fbad
      };
      labs.forEach(function (l) {
        var c = l.cloneNode(true), ic = c.querySelector ? c.querySelector(".info-ic") : null;
        if (ic && ic.parentNode) ic.parentNode.removeChild(ic);
        var key = (c.textContent || "").replace(/\s/g, "");
        var b = l.nextElementSibling;
        if (b && b.tagName === "B" && kv[key] != null) b.textContent = kv[key];
      });
    }
    if (typeof paintGrade === "function") paintGrade(V.grade);
    var gt = document.getElementById('dgGradeTxt'); if (gt) gt.textContent = V.grade;
    var kt = document.querySelector('#fdKpiRow .kpi-time');
    if (kt) { var ts = kt.querySelector('span'); if (ts) ts.textContent = V.d; }
    var vs = document.getElementById('dgVerSel'); if (vs) vs.value = String(i);
  };
  /* v37x · 全表汇总行：把全部监控字段的六性通过数/总数按维度聚合 */
  function buildAll(){
    var a={};
    DIMS.forEach(function(k){a[k]=[0,0];});
    Object.keys(DATA).forEach(function(f){
      if(f==='__all__')return;
      var d=DATA[f]||{};
      DIMS.forEach(function(k){ if(d[k]){a[k][0]+=d[k][0];a[k][1]+=d[k][1];} });
    });
    DATA['__all__']=a;
    return a;
  }
  function allRowHtml(){
    return '<tr class="fd-allrow"><td>'
      +'<div class="sub" style="font-size:11px;color:var(--ink);font-weight:700;margin-top:0;">表级检测</div><div class=\"en\" style=\"color:var(--ink-3);\">六性汇总</div></td>'
      +'<td class="fd-c" data-k="rate"><span class="faint">—</span></td>'
      +'<td class="fd-c" data-k="pass"><span class="faint">—</span></td>'
      +'<td class="fd-c" data-k="tot"><span class="faint">—</span></td>'
      +'<td><span class="faint">—</span></td>'
      +DIMS.map(function(k){return '<td class="fd-c"><span class="fd-num" data-f="__all__" data-d="'+k+'" onclick="fdOpen(this)"></span></td>';}).join('')
      +'</tr>';
  }
  /* ---- 初始化：填充 8 个新增列 + 写入排序用的 data-* ---- */
  function fdInit(){
    var tb=document.getElementById('fdTbody');if(!tb)return;
    buildAll();
    Array.prototype.slice.call(tb.querySelectorAll('tr')).forEach(function(tr){
      var first=tr.querySelector('.fd-num');if(!first)return;
      var isAll=tr.className.indexOf('fd-allrow')>=0;
      var f=first.getAttribute('data-f'),d=DATA[f]||{},s=sum(f);
      tr.setAttribute('data-bad',s.bad);
      tr.setAttribute('data-rate',s.rate);
      tr.setAttribute('data-pass',s.p);
      tr.setAttribute('data-tot',s.t);
      var cells=tr.querySelectorAll('td.fd-c');
      if(cells[0]&&!isAll)cells[0].innerHTML=sumHTML(s);
      if(cells[1]&&!isAll)cells[1].innerHTML='<span class="fd-pt">'+s.p+'</span>';
      if(cells[2]&&!isAll)cells[2].innerHTML='<span class="fd-pt">'+s.t+'</span>';
      Array.prototype.slice.call(tr.querySelectorAll('.fd-num')).forEach(function(el){
        var dim=el.getAttribute('data-d'),v=d[dim];
        if(!v){el.className='fd-none';el.textContent='—';el.removeAttribute('onclick');return;}
        var L=lv(v[0],v[1]),b=v[1]-v[0];
        el.className='fd-num '+L;
        el.setAttribute('data-lv',L);
        el.innerHTML=v[0]+'/'+v[1]+(b?'<i class="fd-dot"></i>':'');
        el.setAttribute('title',(f==='__all__'?'全表 · ':'')+dim+'：通过 '+v[0]+' / 共 '+v[1]+' 条'
          +(b?' · 未通过 '+b+' 条（'+Math.round(b/v[1]*100)+'%）':' · 全部通过')+'，点击查看规则');
      });
      var ptc=tr.cells[4]; if(ptc&&!isAll){ptc.classList.add('pt-cell');ptc.onclick=function(){ptOpen(tr);};}
    });
    fdSort('rate',1);
  }
  /* ---- v37 · 明细页 = 体检报告明细页 ----
     体检记录（记录维度 / 表维度）点「查看报告」不再弹抽屉，直接进本页：
     报告上下文（体检时间 / 申请人 / 体检表数 / 本表质量等级 / 分表 Tab）
     + 六性字段明细（点击六性 → 规则明细抽屉）+ 顶部筛选（关键词 / 维度 / 状态） */
  var DG_RPT = null, DG_CRUMB0 = null;

  function gradeStr(rate) {
    var r = +rate || 0;
    return r >= 90 ? 'A' : r >= 80 ? 'B' : r >= 70 ? 'C' : r >= 60 ? 'D' : 'E';
  }
  /* v37f · 报告视图面包屑：体检记录 › 表维度（单表）/ 记录维度（多表）› 表名 */
  function setCrumb(isRpt, p) {
    var cr = document.querySelector('#page-detail .crumb');
    if (!cr) return;
    if (!DG_CRUMB0) DG_CRUMB0 = cr.innerHTML;
    if (isRpt) {
      var sep = ' <span style="color:var(--ink-4);">/</span> ';
      var multi = !!(DG_RPT && DG_RPT.tables && DG_RPT.tables.length > 1);
      var dimName = (DG_RPT && DG_RPT.dim === 'rec') || multi ? '记录维度' : '表维度';
      cr.innerHTML = '<span class="link" onclick="showPage(\'checkup\')" title="返回体检记录">体检记录</span>' + sep
        + '<span style="color:var(--ink-2);">' + dimName + '</span>' + sep
        + '<b>' + esc(p.cn || p.en || '') + '</b>'
        + (p.cn && p.en ? '<span style="font-family:var(--mono);font-size:11.5px;color:var(--ink-4);font-weight:400;margin-left:-3px;">（' + esc(p.en) + '）</span>' : '');
    } else {
      cr.innerHTML = DG_CRUMB0;
      var b = cr.querySelector('b');
      if (b) b.textContent = p.cn || p.en || '';
      var enSpan = cr.querySelector('.crumb-en-dyn');
      if (!enSpan && b) {
        enSpan = document.createElement('span');
        enSpan.className = 'crumb-en-dyn';
        enSpan.style.cssText='font-family:var(--mono);font-size:11.5px;color:var(--ink-4);font-weight:400;margin-left:-3px;';
        b.parentNode.insertBefore(enSpan, b.nextSibling);
      }
      if (enSpan) enSpan.textContent = (p.cn && p.en) ? '（'+p.en+'）' : '';
    }
  }

  function paintRpt() {
    var box = document.getElementById('dgRptTabs');
    if (!box) return;
    var R = DG_RPT;
    if (!R || !R.tables || R.tables.length < 2) { box.style.display = 'none'; box.innerHTML = ''; return; }
    var i = R.cur || 0;
    box.innerHTML = '<div class="dg-rp-tabs" style="margin:0 0 10px;">'
      + R.tables.map(function (t, k) {
          var gg = t.grade || gradeStr(t.rate);
          return '<div class="dg-rt' + (k === i ? ' on' : '') + '" onclick="dgRptTab(' + k + ')">'
            + esc(t.cn) + '<span class="g g' + gg + '">' + gg + '</span></div>';
        }).join('')
      + '</div>';
    box.style.display = '';
  }

  /* v36 · 从体检报告跳转到明细页：按目标表重建字段明细表（六性 / 通过率 / 排序 / 抽屉口径不变） */
  function ptOf35(d) {
    var M = {
      '完整性': ['空值', 'miss'], '唯一性': ['重复', 'risk'], '一致性': ['编码不一致', 'empty'],
      '及时性': ['更新延迟', 'risk'], '有效性': ['枚举越界', 'empty'], '准确性': ['数值越界', 'empty']
    };
    var hit = null;
    DIMS.forEach(function (k) { var v = d[k]; if (!hit && v && v[1] > v[0]) hit = k; });
    return hit ? { t: M[hit][0], c: M[hit][1] } : null;
  }
  /* v37k · 报告视图（体检记录 › 记录维度 / 表维度）顶部指标卡：只展示表级 4 项 */
  var KPI_DEF = '';
  function kpiEnsure() {
    if (KPI_DEF) return;
    var r = document.getElementById('fdKpiRow');
    if (r && r.innerHTML.indexOf('总表个数') < 0) KPI_DEF = r.innerHTML;
  }
  function kpiCard(label, val, color) {
    return '<div style="flex:1 1 120px;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--card);">'
      + '<label style="display:block;font-size:10.5px;color:var(--ink-4);margin-bottom:2px;">' + label + '</label>'
      + '<b style="font-size:15px;color:' + (color || 'var(--ink)') + ';font-weight:700;">' + val + '</b></div>';
  }
  /* v37q · 明细页首个指标卡：质量等级（口径同报告页 rp-gd：A~E） */
  function paintGrade(g) {
    var b = document.getElementById('dgGradeTxt');
    if (!b) return;
    b.textContent = g;
    b.style.color = g === 'A' ? '#149E62' : (g === 'B' ? 'var(--primary)'
      : (g === 'C' ? '#D97706' : (g === 'D' ? '#EA580C' : '#D93F3F')));
  }
  window.dgPaintGrade = paintGrade;
  function paintRepKpi() {
    var r = document.getElementById('fdKpiRow');
    if (!r) return;
    var ts = (DG_RPT && DG_RPT.tables) || [], badT = 0, pass = 0, rules = 0;
    ts.forEach(function (t) {
      var isBad = t.st ? (t.st !== '已通过') : ((+t.tBad || 0) > 0 || (+t.fBad || 0) > 0);
      if (isBad) badT++;
      pass += (t.pass != null) ? (+t.pass || 0) : Math.round((+t.rules || 0) * (+t.rate || 0) / 100);
      rules += (+t.rules || 0);
    });
    var rate = rules ? Math.round(pass / rules * 1000) / 10 : 0;
    if (!(DG_RPT && DG_RPT.dim === 'rec')) {
      /* v37m · 表维度（单表）报告：只保留 规则通过率 / 表级异常 / 字段级异常 */
      var t0 = ts[0] || {};
      r.innerHTML = kpiCard('规则通过率', ((t0.rate != null) ? t0.rate : rate) + '%')
        + kpiCard('表级异常', t0.tBad || 0)
        + kpiCard('字段级异常', t0.fBad || 0);
      return;
    }
    r.innerHTML = kpiCard('总表个数', ts.length)
      + kpiCard('异常表数', badT, badT > 0 ? '#D93F3F' : 'var(--ink)')
      + kpiCard('规则通过率', rate + '%')
      + kpiCard('总规则数', rules);
  }

  function renderFields(p) {
    var tb = document.getElementById('fdTbody');
    var map = {}, html = '', bad = 0, passTot = 0, ruleTot = 0;
    (p.fields || []).forEach(function (f) {
      var d = f.dims || {};
      map[f.en] = {};
      DIMS.forEach(function (k) { if (d[k]) map[f.en][k] = [d[k][0], d[k][1]]; });
      var pt = ptOf35(d);
      if (pt) bad++;
      passTot += (+f.pass || 0); ruleTot += (+f.rules || 0);
      html += '<tr><td><div class="sub" style="font-size:11px;color:var(--ink);font-weight:600;margin-top:0;">' + esc(f.cn) + '</div><div class="en">' + esc(f.en) + '</div></td>'
        + '<td class="fd-c" data-k="rate"></td><td class="fd-c" data-k="pass"></td><td class="fd-c" data-k="tot"></td>'
        + DIMS.map(function (k) {
            return '<td class="fd-c"><span class="fd-num" data-f="' + esc(f.en) + '" data-d="' + k + '" onclick="fdOpen(this)"></span></td>';
          }).join('')
        + '</tr>';
    });
    DATA = map;
    if (tb) tb.innerHTML = allRowHtml() + html;
    var n = (p.fields || []).length;
    kpiEnsure();
    /* v37n · 此处只画周期性巡检口径的 5 卡；体检报告已迁至 #page-ckrpt */
    var kr = document.getElementById('fdKpiRow');
    if (kr && KPI_DEF) kr.innerHTML = KPI_DEF;
    var kp = {};
    document.querySelectorAll('#page-detail label').forEach(function (l) {
      var b = l.nextElementSibling;
      if (!b || b.tagName !== 'B') return;
      var c = l.cloneNode(true), ic = c.querySelector ? c.querySelector('.info-ic') : null;
      if (ic && ic.parentNode) ic.parentNode.removeChild(ic);
      kp[(c.textContent || '').replace(/\s/g, '')] = b;
    });
    var rate0 = ruleTot ? Math.round(passTot / ruleTot * 1000) / 10 : 0;
    if (kp['规则通过率']) kp['规则通过率'].textContent = rate0 + '%';
    paintGrade(gradeStr(rate0));   /* v37q · 质量等级 = 规则通过率归档（v37x · gradeOf 在另一闭包内，改用本闭包 gradeStr） */
    if (kp['表级异常']) kp['表级异常'].textContent = (p.tBad || 0);
    if (kp['字段级异常']) kp['字段级异常'].textContent = (p.fBad || 0);
    var mfd = document.getElementById('dgMonFld'); if (mfd) mfd.textContent = n;   /* v37x · 仅规则命中字段 */
    var qi = document.getElementById('allSearch'); if (qi) qi.value = '';
    var df = document.getElementById('dgDimF'); if (df) df.value = '';
    var tf = document.getElementById('fdTotF'); if (tf) tf.textContent = n;
    var cf = document.getElementById('aCntF'); if (cf) cf.textContent = n;
    var wf = document.getElementById('fdShowF'); if (wf) wf.textContent = n;
    fdInit();
  }
  /* 顶部筛选：关键词 / 六性维度（该维度有未通过规则）。v37x 去掉「全部字段 / 仅异常字段」 */
  window.dgFdFilter = function () {
    var tb = document.getElementById('fdTbody'); if (!tb) return;
    var qi = document.getElementById('allSearch');
    var q = String((qi && qi.value) || '').trim().toLowerCase();
    var de = document.getElementById('dgDimF');
    var dim = de ? de.value : '';
    var rows = Array.prototype.slice.call(tb.querySelectorAll('tr')), n = 0;
    rows.forEach(function (tr) {
      if (tr.className.indexOf('fd-allrow') >= 0) { tr.style.display = ''; return; }
      var c = tr.querySelector('.fd-num'), f = c ? c.getAttribute('data-f') : '';
      var d = DATA[f] || {};
      var ok = (!q || tr.textContent.toLowerCase().indexOf(q) >= 0)
        && (!dim || !!(d[dim] && d[dim][1] > d[dim][0]));
      tr.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    var c1 = document.getElementById('aCntF'); if (c1) c1.textContent = n;
    var c2 = document.getElementById('fdShowF'); if (c2) c2.textContent = n;
    var c3 = document.getElementById('fdTotF'); if (c3) c3.textContent = Math.max(0, rows.length - 1);
  };

  /* 表质量档案 › 表行 → 明细页（无报告上下文） */
  window.dgOpenDetail = function (p) {
    if (!p) return;
    DG_RPT = null;
    paintRpt();
    setCrumb(false, p);
    renderFields(p);
    if (typeof showPage === 'function') showPage('detail');
    window.scrollTo(0, 0);
  };
  /* 体检记录 › 记录维度 / 表维度 › 查看报告 → 明细页（承载原抽屉内容） */
  /* v37n · 体检报告改由体检记录模块承载（#page-ckrpt）。
     质量档案明细页只服务周期性巡检，不再接收任何体检快照数据。 */
  window.dgOpenRpt = function (rep) {
    if (!rep || !rep.tables || !rep.tables.length) return;
    if (typeof window.ckOpenReport === 'function') window.ckOpenReport(rep);
  };
  window.dgRptTab = function (i) {
    if (!DG_RPT || !DG_RPT.tables[i]) return;
    DG_RPT.cur = i;
    var p = DG_RPT.tables[i];
    paintRpt(); setCrumb(true, p); renderFields(p);
    window.scrollTo(0, 0);
  };

  /* ---- 表头排序 ---- */
  function keyOf(tr,k){
    if(k==='bad')return +tr.getAttribute('data-bad')||0;
    if(k==='rate')return +tr.getAttribute('data-rate')||0;
    if(k==='pass')return +tr.getAttribute('data-pass')||0;
    if(k==='tot')return +tr.getAttribute('data-tot')||0;
    if(k==='name'){var e=tr.querySelector('.en');return e?e.textContent.trim().toLowerCase():'';}
    if(k.indexOf('dim:')===0){
      var dim=k.slice(4),n=tr.querySelector('.fd-num,[data-d]'),d=n?(DATA[n.getAttribute('data-f')]||{}):{};
      var v=d[dim];return v?(v[1]-v[0]):-1;
    }
    var idx={};
    if(idx!=null&&tr.cells[idx])return tr.cells[idx].textContent.trim();
    return tr.textContent.trim();
  }
  function fdSort(k,dir){
    var tb=document.getElementById('fdTbody');if(!tb)return;
    FDS.k=k;FDS.dir=dir;
    var arr=Array.prototype.slice.call(tb.querySelectorAll('tr')).filter(function(tr){
      return tr.className.indexOf('fd-allrow')<0;
    });
    arr.sort(function(a,b){
      var ka=keyOf(a,k),kb=keyOf(b,k),c=(ka<kb?-1:ka>kb?1:0)*dir;
      return c||((+b.getAttribute('data-bad')||0)-(+a.getAttribute('data-bad')||0));
    });
    arr.forEach(function(tr){tb.appendChild(tr);});
    var all=tb.querySelector('tr.fd-allrow'); if(all) tb.insertBefore(all,tb.firstChild);
    document.querySelectorAll('#fdTbl th.fd-sort').forEach(function(th){
      th.classList.remove('act');
      var sa=th.querySelector('.sarrow');if(sa)sa.textContent='↕';
    });
    var act=document.querySelector('#fdTbl th.fd-sort[data-k="'+k+'"]');
    if(act){act.classList.add('act');var sa2=act.querySelector('.sarrow');if(sa2)sa2.textContent=dir===1?'↑':'↓';}
  }
  document.querySelectorAll('#fdTbl th.fd-sort').forEach(function(th){
    th.onclick=function(){
      var k=th.getAttribute('data-k');
      var d=(FDS.k===k)?-FDS.dir:(['name','ptype'].indexOf(k)>=0?1:-1);
      fdSort(k,d);
    };
  });
  /* ---- 抽屉：该字段该维度下的规则清单 ---- */
  function fdRules(f,dim,p,t){
    var bad=t-p,arr=[],tpl=TPL[dim]||['自定义规则'];
    for(var i=0;i<t;i++){
      var isBad=i<bad;
      arr.push({n:tpl[i%tpl.length],st:isBad?'bad':'ok',lv:i===0?'强':'弱',
        th:TH[dim]||'按配置阈值',cur:isBad?('命中 '+((i+1)*128)+' 行'):'0 行（达标）',
        time:'2026-11-10 02:'+('0'+((i*7)%60)).slice(-2)+':44',key:f+'::'+dim+'::'+i});
    }
    arr.sort(function(a,b){return (a.st==='bad'?0:1)-(b.st==='bad'?0:1);});
    return arr;
  }
  function badRows(key){
    var ps=key.split('::'),f=ps[0],dim=ps[1],i=+ps[2]||0;
    return {cols:['主键',f==='__all__'?'全表':f,'命中原因'],rows:[
      ['VM-20261022-'+(1000+i*10+1),SMP[dim]||'—',WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+2),SMP[dim]||'—',WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+3),SMP[dim]||'—',WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+4),SMP[dim]||'—',WHY[dim]||'规则校验未通过']
    ]};
  }
  function xBody(key){
    var b=badRows(key),np=Math.ceil(b.rows.length/PGS)||1,cur=Math.min(PG[key]||0,np-1);PG[key]=cur;
    var h=DGTable.head({"mode":"struct","attrs":[],"seams":{"pre":"","mid1":"","mid2":"<thead><tr>"}})+b.cols.map(function(c){return '<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>';
    b.rows.slice(cur*PGS,(cur+1)*PGS).forEach(function(r){
      h+='<tr>'+r.map(function(v){return '<td>'+esc(v)+'</td>';}).join('')+'</tr>';
    });
    h+='</tbody></table><div class="dw-pg">'
      +'<span class="pgb'+(cur===0?' dis':'')+'" onclick="fdPage(\''+key+'\',-1)">‹</span>'
      +'<span class="pgt">'+(cur+1)+' / '+np+'</span>'
      +'<span class="pgb'+(cur===np-1?' dis':'')+'" onclick="fdPage(\''+key+'\',1)">›</span></div>';
    return h;
  }
  window.fdPage=function(key,d){
    var b=badRows(key),np=Math.ceil(b.rows.length/PGS)||1;
    PG[key]=Math.max(0,Math.min(np-1,(PG[key]||0)+d));
    document.querySelectorAll('#fdBody .fd-xbody').forEach(function(bx){
      if(bx.getAttribute('data-k')===key)bx.innerHTML=xBody(key);
    });
  };
  window.fdX=function(btn,key){
    var bx=btn.nextElementSibling,open=bx.classList.toggle('show');
    btn.querySelector('.ar').textContent=open?'▴':'▾';
    if(open&&!bx.innerHTML)bx.innerHTML=xBody(key);
  };
  window.fdClose=function(){var m=document.getElementById('fdMask');if(m)m.classList.remove('show');};
  /* v37e · 规则明细抽屉渲染体（按维度）：明细页六性胶囊 / 一键体检试跑报告六性胶囊共用 */
  function fdRender(tcn,fzh,fen,dim,p,t,ten){
    p=+p||0;t=+t||0;
    var bad=t-p,L=lv(p,t),pct=t?Math.round(bad/t*100):0;
    var h=document.getElementById('fdHead'),b=document.getElementById('fdBody'),m=document.getElementById('fdMask');
    if(!h||!b||!m)return;
    PG={};
    h.innerHTML='<b>'+esc((tcn?tcn+(ten&&ten!=='__all__'?('（'+ten+'）'):'')+' · ':'')+fzh+(fen&&fen!=='__all__'&&fen!==ten?('（'+fen+'）'):'')+' · 规则明细')+'</b>'
      +'<span style="font-size:10px;color:var(--ink-4);font-weight:400;white-space:nowrap;">检测数据范围 近30天</span>'
      +'<span class="link dw-x" onclick="fdClose()">✕</span>';
    var Ltxt={ok:'全部通过',y:'黄色 · ≤20%',o:'橙色 · 20–50%',r:'红色 · >50%'}[L];
    var html='<div class="fd-dsum"><span>规则总数<b>'+t+'</b></span><span>通过<b>'+p+'</b></span>'
      +'<span>未通过<b class="'+(bad?'bad':'')+'">'+bad+'</b></span>'
      +'<span>未通过占比<b class="'+(bad?'bad':'')+'">'+pct+'%</b></span>'
      +'<span>分档<b class="lv-'+L+'">'+Ltxt+'</b></span></div>'
      +'<div class="fd-sec-h"><b>'+esc(dim)+'</b><span class="c">'+t+' 条</span>'
      +(bad?'<span class="d">未通过 '+bad+'</span>':'<span class="d ok">全部通过</span>')+'</div>';
    fdRules(fen,dim,p,t).forEach(function(r){
      html+='<div class="fd-rc'+(r.st==='bad'?' bad':'')+'">'
        +'<div class="fd-rh"><span class="fd-st '+r.st+'">'+(r.st==='bad'?'不通过':'通过')+'</span>'
        +'<b>'+esc(r.n)+'</b><span class="lv '+(r.lv==='强'?'lv-s':'lv-w')+'">'+esc(r.lv)+'</span></div>'
        +'<div class="fd-rm"><span>阈值：'+esc(r.th)+'</span><span>当前：'+esc(r.cur)+'</span>'
        +'<span>最近执行：'+esc(r.time)+'</span></div>';
      if(r.st==='bad'){
        html+='<button class="dw-xbtn fd-xbtn" onclick="fdX(this,\''+r.key+'\')">'
          +'<span>查看不通过明细行</span><span class="ar">▾</span></button>'
          +'<div class="dw-xbody fd-xbody" data-k="'+r.key+'"></div>';
      }
      html+='</div>';
    });
    html+='<div class="rr-fnote">未通过规则已排在最前；明细行为抽样数据，可分页查看。</div>';
    b.innerHTML=html;b.scrollTop=0;m.classList.add('show');
    window.dgHintHide&&window.dgHintHide();
  }
  /* 显式数据入口：其它页面（一键体检试跑报告）复用同一套抽屉内容 */
  window.fdOpenCtx=function(o){
    if(!o)return;
    fdRender(o.tcn,o.fzh||o.fen,o.fen,o.dim,o.p,o.t,o.ten);
  };
  window.fdOpen=function(el){
    if(el.className.indexOf('fd-none')>=0)return;
    var f=el.getAttribute('data-f'),dim=el.getAttribute('data-d'),v=(DATA[f]||{})[dim];
    if(!v)return;
    var tr=el.closest('tr'),zh=tr&&tr.querySelector('.sub')?tr.querySelector('.sub').textContent.trim():f;
    var tcn='',ten='';
    if(DG_RPT&&DG_RPT.tables&&DG_RPT.tables[DG_RPT.cur]){tcn=DG_RPT.tables[DG_RPT.cur].cn;ten=DG_RPT.tables[DG_RPT.cur].en||'';}
    if(!tcn){var cb=document.querySelector('#page-detail .crumb b');if(cb)tcn=cb.textContent.trim();}
    if(!ten){var ce=document.querySelector('#page-detail .crumb-en-dyn');if(ce)ten=ce.textContent.replace(/[（）()]/g,'').trim();}
    fdRender(tcn,zh,f,dim,v[0],v[1],ten);
  };
  window.ptOpen=function(tr){
    if(!tr)return;
    var el=tr.querySelector('.fd-num'); if(!el)return;
    var f=el.getAttribute('data-f'), d=DATA[f]||{}, zh=(tr.querySelector('.sub')||tr.querySelector('.en')||{}).textContent||f;
    var h=document.getElementById('fdHead'),b=document.getElementById('fdBody'),m=document.getElementById('fdMask');
    if(!h||!b||!m)return;
    PG={};
    var tt=0,tp=0;
    ['准确性','完整性','一致性','及时性','唯一性','有效性'].forEach(function(dim){
      var v=d[dim]; if(!v)return; tt+=v[1]; tp+=v[0];
    });
    var bad=tt-tp, pct=tt?Math.round(bad/tt*100):0, L=lv(tp,tt);
    var Ltxt={ok:'全部通过',y:'黄色 · ≤20%',o:'橙色 · 20–50%',r:'红色 · >50%'}[L];
    h.innerHTML='<b>'+esc(zh)+' · 问题类型</b><span class="en">'+esc(f)+'</span>'
      +'<span class="link dw-x" onclick="fdClose()">✕</span>';
    var html='<div class="fd-dsum"><span>规则总数<b>'+tt+'</b></span><span>通过<b>'+tp+'</b></span>'
      +'<span>未通过<b class="bad">'+bad+'</b></span><span>未通过占比<b>'+pct+'%</b></span>'
      +'<span>分档<b class="lv-'+L+'">'+Ltxt+'</b></span></div>';
    var any=false;
    ['准确性','完整性','一致性','及时性','唯一性','有效性'].forEach(function(dim){
      var v=d[dim]; if(!v)return; var bb=v[1]-v[0]; if(!bb)return; any=true;
      html+='<div class="fd-sec-h"><b>'+dim+'</b><span class="d">未通过 '+bb+'</span></div>';
      fdRules(f,dim,v[0],v[1]).forEach(function(r){
        if(r.st!=='bad')return;
        html+='<div class="fd-rc bad"><div class="fd-rh"><span class="fd-st bad">未通过</span>'
          +'<b>'+esc(r.n)+'</b><span class="lv '+(r.lv==='强'?'lv-s':'lv-w')+'">'+esc(r.lv)+'</span></div>'
          +'<div class="fd-rm"><span>阈值：'+esc(r.th)+'</span><span>当前：'+esc(r.cur)+'</span>'
          +'<span>最近执行：'+esc(r.time)+'</span></div>'
          +'<button class="dw-xbtn fd-xbtn" onclick="fdX(this,\''+r.key+'\')"><span>查看不通过明细行</span><span class="ar">▾</span></button>'
          +'<div class="dw-xbody fd-xbody" data-k="'+r.key+'"></div></div>';
      });
    });
    html+='<div class="rr-fnote">未通过规则已排在最前；明细行为抽样数据，可分页查看。</div>';
    b.innerHTML=(any?html:'<div class="rr-fnote">该字段当前无异常规则</div>');
    b.scrollTop=0;m.classList.add('show');window.dgHintHide&&window.dgHintHide();
  };

  /* ---- 列表页（表级）：默认异常最多在前 ---- */
  function fdListInit(){
    var tb=document.querySelector('#page-list tbody');if(!tb)return;
    var arr=Array.prototype.slice.call(tb.querySelectorAll('tr'));
    arr.forEach(function(tr){
      var c=tr.cells;
      var pass=c[8]?parseFloat(c[8].textContent.trim())||0:0;
      var tot=c[9]?parseFloat(c[9].textContent.trim())||0:0;
      tr.setAttribute('data-bad',tot-pass);
    });
    arr.sort(function(a,b){return (+b.getAttribute('data-bad')||0)-(+a.getAttribute('data-bad')||0);});
    arr.forEach(function(tr){tb.appendChild(tr);});
  }
  window.fdSort=fdSort;
  window.fdListInit=fdListInit;
  function winRangeInit(){
    var tb=document.querySelector('#page-list .table-card .tbl tbody'); if(!tb)return;
    var ths=document.querySelectorAll('#page-list .table-card .tbl thead th');
    var wIdx=-1,uIdx=-1;
    Array.prototype.slice.call(ths).forEach(function(th,k){
      var t=th.textContent.replace(/\s/g,'');
      if(t.indexOf('检测数据范围')===0)wIdx=k;
      if(t.indexOf('最近巡检')===0)uIdx=k;
    });
    if(wIdx<0)wIdx=5; if(uIdx<0)uIdx=4;
    Array.prototype.slice.call(tb.querySelectorAll('tr.row')).forEach(function(tr){
      var up=tr.cells[uIdx], wc=tr.cells[wIdx]; if(!up||!wc)return;
      var m=up.textContent.match(/(\d{4})-(\d{2})-(\d{2})/); if(!m)return;
      var days=+wc.getAttribute('data-days');
      if(!days){var dm=wc.textContent.replace(/\s/g,'').match(/近(\d+)天/);days=dm?+dm[1]:30;}
      if(!days)days=30;
      var end=new Date(+m[1],+m[2]-1,+m[3]);
      var start=new Date(end); start.setDate(start.getDate()-(days-1));
      var fmt=function(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);};
      var rng=fmt(start)+' ~ '+fmt(end);
      wc.innerHTML='<span class="win-range">'+rng+'</span>';
      wc.setAttribute('title','检测数据范围：'+rng+'（近 '+days+' 天）');
      return;
    });
  }

  fdInit();
  fdListInit();
  winRangeInit();
})();

/* v33q · 表级规则抽屉：通过数 / 规则总数下钻 */
(function(){
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var DIMS=['准确性','完整性','一致性','及时性','唯一性','有效性'];
  var TPL={
    '准确性':['数值区间校验','格式正则校验','跨源数值比对'],
    '完整性':['字段非空校验','空值率阈值校验','主键补全校验'],
    '一致性':['跨表编码一致性','字典映射一致性','主外键参照一致性'],
    '及时性':['更新时延 SLA','分区及时产出','数据新鲜度校验'],
    '唯一性':['主键唯一性校验','重复值检测','组合键去重校验'],
    '有效性':['枚举值域校验','值域范围校验','状态码合法性校验']
  };
  var TH={'准确性':'数值区间 [0, 500000]','完整性':'空值率 ≤ 0.5%','一致性':'跨表一致率 = 100%',
    '及时性':'延迟 ≤ 24 h','唯一性':'重复行数 = 0','有效性':'域外行数 = 0'};
  var WHY={'准确性':'数值超出业务合理区间','完整性':'字段为空 / 缺失','一致性':'与主数据字典不一致',
    '及时性':'分区产出超过 SLA','唯一性':'主键重复','有效性':'值不在标准枚举域内'};
  var PGS=3,PG={},CUR=null;
  function grade(r){if(r>=90)return'A';if(r>=80)return'B';if(r>=70)return'C';if(r>=60)return'D';return'E';}
  function mkRules(p,t,en){
    var bad=t-p,arr=[];
    for(var i=0;i<t;i++){
      var isBad=i<bad,dim=DIMS[i%6],pool=TPL[dim]||['自定义规则'];
      arr.push({n:pool[Math.floor(i/6)%pool.length],dim:dim,st:isBad?'bad':'ok',
        lv:i%2?'弱':'强',th:TH[dim]||'按配置阈值',
        cur:isBad?('命中 '+((i+1)*96)+' 行'):'0 行（达标）',
        time:'10-22 06:00',key:en+'::'+i});
    }
    arr.sort(function(a,b){return (a.st==='bad'?0:1)-(b.st==='bad'?0:1);});
    return arr;
  }
  function badRows(key){
    var ps=key.split('::'),f=ps[0],i=+ps[1]||0,dim=DIMS[i%6];
    return {cols:['行号',f+' 值','问题说明'],rows:[
      ['VM-20261022-'+(1000+i*10+1),(i%2?'NULL':'VM2025-00x77'),WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+2),'UNKNOWN',WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+3),'(空)',WHY[dim]||'规则校验未通过'],
      ['VM-20261022-'+(1000+i*10+4),'OUT-OF-RANGE',WHY[dim]||'规则校验未通过']
    ]};
  }
  function xBody(key){
    var b=badRows(key),np=Math.ceil(b.rows.length/PGS)||1,cur=Math.min(PG[key]||0,np-1);PG[key]=cur;
    var h=DGTable.head({"mode":"struct","attrs":[],"seams":{"pre":"","mid1":"","mid2":"<thead><tr>"}})+b.cols.map(function(c){return'<th>'+esc(c)+'</th>';}).join('')+'</tr></thead><tbody>';
    b.rows.slice(cur*PGS,(cur+1)*PGS).forEach(function(r){
      h+='<tr>'+r.map(function(v){return'<td>'+esc(v)+'</td>';}).join('')+'</tr>';
    });
    h+='</tbody></table><div class="dw-pg">'
      +'<span class="pgb'+(cur===0?' dis':'')+'" onclick="qlPage(\''+key+'\',-1)">‹</span>'
      +'<span class="pgt">'+(cur+1)+' / '+np+'</span>'
      +'<span class="pgb'+(cur===np-1?' dis':'')+'" onclick="qlPage(\''+key+'\',1)">›</span></div>';
    return h;
  }
  window.qlPage=function(key,d){
    var np=Math.ceil(badRows(key).rows.length/PGS)||1;
    PG[key]=Math.max(0,Math.min(np-1,(PG[key]||0)+d));
    document.querySelectorAll('#qlBody .ql-xbody').forEach(function(bx){
      if(bx.getAttribute('data-k')===key)bx.innerHTML=xBody(key);
    });
  };
  window.qlX=function(btn,key){
    var bx=btn.nextElementSibling,open=bx.classList.toggle('show');
    btn.querySelector('.ar').textContent=open?'▴':'▾';
    if(open&&!bx.innerHTML)bx.innerHTML=xBody(key);
  };
  function cards(m){
    var list=CUR.rules.filter(function(r){return m==='all'||(m==='pass'?r.st==='ok':r.st==='bad');});
    if(!list.length)return '<div class="ql-empty">'+(m==='bad'?'该表全部规则通过 · 0 条未通过':'暂无规则')+'</div>';
    return list.map(function(r){
      var h='<div class="fd-rc'+(r.st==='bad'?' bad':'')+'">'
        +'<div class="fd-rh"><span class="fd-st '+r.st+'">'+(r.st==='bad'?'未通过':'通过')+'</span>'
        +'<b>'+esc(r.n)+'</b><span class="lv '+(r.lv==='强'?'lv-s':'lv-w')+'">'+esc(r.dim)+'</span></div>'
        +'<div class="fd-rm"><span>阈值：'+esc(r.th)+'</span><span>当前：'+esc(r.cur)+'</span>'
        +'<span>最近执行：'+esc(r.time)+'</span></div>';
      if(r.st==='bad'){
        h+='<button class="dw-xbtn ql-xbtn" onclick="qlX(this,\''+r.key+'\')">'
          +'<span>查看不通过明细行</span><span class="ar">▾</span></button>'
          +'<div class="dw-xbody ql-xbody" data-k="'+r.key+'"></div>';
      }
      return h+'</div>';
    }).join('');
  }
  function render(){
    var h=document.getElementById('qlHead'),b=document.getElementById('qlBody');
    if(!h||!b||!CUR)return;
    h.innerHTML='<b>'+esc(CUR.zh)+' · 规则清单</b><span class="en">'+esc(CUR.en)+'</span>'
      +'<span class="link dw-x" onclick="qlClose()">✕</span>';
    var tabs=[['all','全部 '+CUR.t],['pass','通过 '+CUR.p],['bad','未通过 '+(CUR.t-CUR.p)]];
    var html='<div class="fd-dsum"><span>规则总数<b>'+CUR.t+'</b></span><span>通过<b>'+CUR.p+'</b></span>'
      +'<span>未通过<b class="bad">'+(CUR.t-CUR.p)+'</b></span><span>规则通过率<b>'+CUR.rate.toFixed(1)+'%</b></span>'
      +'<span>质量等级<b>'+CUR.g+'</b></span></div>'
      +'<div class="ql-tabs">'+tabs.map(function(x){
        return'<span class="ql-tab'+(CUR.mode===x[0]?' on':'')+'" onclick="qlTab(\''+x[0]+'\')">'+x[1]+'</span>';
      }).join('')+'</div>'
      +'<div class="ql-list">'+cards(CUR.mode)+'</div>'
      +'<div class="rr-fnote">未通过规则已排在最前；明细行为抽样数据，可分页查看。</div>';
    b.innerHTML=html;b.scrollTop=0;
  }
  window.qlTab=function(m){if(!CUR)return;CUR.mode=m;PG={};render();};
  window.qlClose=function(){var m=document.getElementById('qlMask');if(m)m.classList.remove('show');};
  window.qlOpen=function(e,el,mode){
    if(e&&e.stopPropagation)e.stopPropagation();
    var tr=el.closest('tr');if(!tr)return;
    var zh=tr.querySelector('.sub')?tr.querySelector('.sub').textContent.trim():'—',
        en=tr.querySelector('.en')?tr.querySelector('.en').textContent.trim():'—';
    var p=+el.getAttribute('data-p')||0,t=+el.getAttribute('data-t')||0;
    var rate=t?Math.round(p/t*1000)/10:0;
    CUR={zh:zh,en:en,p:p,t:t,rate:rate,g:grade(rate),mode:mode||'all',rules:mkRules(p,t,en)};
    PG={};render();
    var m=document.getElementById('qlMask');if(m)m.classList.add('show');
    if(window.dgHintHide)window.dgHintHide();
  };
})();

/* ============================================================
   v41 · 通用表头排序 + 列筛选（体检记录 › 表维度 / 需求记录 等列表复用）
   ============================================================ */
(function () {
  function tableOf(node) { var n = node; while (n && n.tagName !== 'TABLE') n = n.parentNode; return n; }
  function colIndex(th) {
    var tbl = tableOf(th);
    if (!tbl || !tbl.tHead || !tbl.tHead.rows[0]) return -1;
    return Array.prototype.indexOf.call(tbl.tHead.rows[0].cells, th);
  }
  function cellText(tr, idx) {
    var c = tr.cells[idx];
    if (!c) return '';
    return (c.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function isEmptyRow(r) { return !!(r.id && /Empty$/.test(r.id)); }
  /* —— 排序：同 data-no 的行整组移动，避免分组错乱 —— */
  window.dgSortCol = function (th) {
    var tbl = tableOf(th), tb = tbl && tbl.tBodies && tbl.tBodies[0];
    if (!tb) return;
    var idx = colIndex(th); if (idx < 0) return;
    var st = tbl._dgSort || { col: -1, dir: 1 };
    var dir = (st.col === idx) ? -st.dir : 1;
    tbl._dgSort = { col: idx, dir: dir };
    var all = Array.prototype.slice.call(tb.rows);
    var empties = all.filter(isEmptyRow);
    var data = all.filter(function (r) { return empties.indexOf(r) < 0; });
    var groups = [], map = {};
    data.forEach(function (r) {
      var k = r.getAttribute('data-no');
      if (k && map[k]) { map[k].push(r); return; }
      var g = [r]; groups.push(g); if (k) map[k] = g;
    });
    groups.sort(function (a, b) {
      var x = cellText(a[0], idx), y = cellText(b[0], idx);
      var nx = parseFloat(x.replace(/[^0-9.\-]/g, '')), ny = parseFloat(y.replace(/[^0-9.\-]/g, ''));
      if (!isNaN(nx) && !isNaN(ny) && /\d/.test(x) && /\d/.test(y)) return (nx - ny) * dir;
      return x.localeCompare(y, 'zh-Hans-CN') * dir;
    });
    groups.forEach(function (g) { g.forEach(function (r) { tb.appendChild(r); }); });
    empties.forEach(function (r) { tb.appendChild(r); });
    Array.prototype.forEach.call(tbl.tHead.rows[0].cells, function (c, i) {
      var arrow = c.querySelector('.th-arrow'); if (!arrow) return;
      arrow.textContent = (i === idx) ? (dir === 1 ? '\u2191' : '\u2193') : '\u2195';
      c.classList.toggle('th-sorted', i === idx);
    });
    if (window.rcRegroup) window.rcRegroup();
  };
  /* —— 列筛选：下拉勾选该列取值 —— */
  window.dgFilterCol = function (node) {
    var th = node.parentNode;
    while (th && th.tagName !== 'TH') th = th.parentNode;
    if (!th) return;
    var tbl = tableOf(th), tb = tbl && tbl.tBodies && tbl.tBodies[0];
    if (!tb) return;
    var idx = colIndex(th); if (idx < 0) return;
    var old = document.getElementById('dgFilterMenu'); if (old) old.remove();
    var vals = [];
    Array.prototype.slice.call(tb.rows).forEach(function (r) {
      if (isEmptyRow(r)) return;
      var v = cellText(r, idx);
      if (v && vals.indexOf(v) < 0) vals.push(v);
    });
    vals.sort();
    var m = document.createElement('div');
    m.id = 'dgFilterMenu'; m.className = 'dg-fmenu';
    var html = '<div class="dg-fm-h"><span>筛选：' + (th.getAttribute('data-ft') || th.textContent.trim()) + '</span>'
      + '<span class="dg-fm-a"><a onclick="dgFilterAll(1)">全选</a><a onclick="dgFilterAll(0)">清空</a></span></div>'
      + '<div class="dg-fm-b">';
    vals.forEach(function (v) {
      html += '<label class="dg-fm-i"><input type="checkbox" data-v="' + v.replace(/"/g, '&quot;') + '" checked>'
        + '<span>' + v + '</span></label>';
    });
    html += '</div><div class="dg-fm-f"><button class="btn-ghost" onclick="dgFilterClose()">取消</button>'
      + '<button class="btn-query" onclick="dgFilterApply()">确定</button></div>';
    m.innerHTML = html;
    document.body.appendChild(m);
    var r = th.getBoundingClientRect();
    m.style.top = (r.bottom + window.scrollY + 4) + 'px';
    m.style.left = Math.max(8, Math.min(r.left + window.scrollX, window.innerWidth - 224)) + 'px';
    m._dgTable = tbl; m._dgCol = idx;
  };
  window.dgFilterAll = function (on) {
    var m = document.getElementById('dgFilterMenu'); if (!m) return;
    Array.prototype.forEach.call(m.querySelectorAll('input[type=checkbox]'), function (c) { c.checked = !!on; });
  };
  window.dgFilterApply = function () {
    var m = document.getElementById('dgFilterMenu'); if (!m) return;
    var set = {};
    Array.prototype.forEach.call(m.querySelectorAll('input[type=checkbox]'), function (c) {
      if (c.checked) set[c.getAttribute('data-v')] = 1;
    });
    m._dgTable._dgFilter = { col: m._dgCol, set: set };
    window.dgFilterClose();
    var tb = m._dgTable.tBodies[0], id = tb ? tb.id : '';
    if (id === 'ckAccRows' && typeof window.ckAccFilter === 'function') window.ckAccFilter();
    else if (id === 'ckTblDimRows' && typeof window.cktFilter === 'function') window.cktFilter();
    else window.dgFilterRun(m._dgTable);
  };
  window.dgFilterClose = function () { var m = document.getElementById('dgFilterMenu'); if (m) m.remove(); };
  window.dgFilterRun = function (tbl) {
    var f = tbl && tbl._dgFilter; if (!f) return;
    var tb = tbl.tBodies && tbl.tBodies[0]; if (!tb) return;
    Array.prototype.slice.call(tb.rows).forEach(function (r) {
      if (isEmptyRow(r)) return;
      var v = cellText(r, f.col);
      if (!f.set[v]) { r.style.display = 'none'; r.setAttribute('data-dgf', '0'); }
      else if (r.getAttribute('data-dgf') === '0') { r.removeAttribute('data-dgf'); }
    });
  };
  document.addEventListener('click', function (e) {
    var m = document.getElementById('dgFilterMenu');
    if (!m) return;
    var t = e.target;
    if (m.contains(t)) return;
    if (t && t.classList && t.classList.contains('th-filter')) return;
    window.dgFilterClose();
  });
})();
/* ===== v68 · 全系统截断内容悬浮浮窗 ===== */
(function () {
  if (window.__dgTip) return;
  window.__dgTip = true;
  var tip = document.createElement('div');
  tip.className = 'dg-tip';
  document.body.appendChild(tip);
  function pick(t) {
    var n = t;
    while (n && n !== document.body) {
      if (n.nodeType === 1) {
        if (n.classList && n.classList.contains('dg-tip')) return null;
        var tag = n.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'OPTION') return null;
        if (n.hasAttribute && n.hasAttribute('data-tipfull')) return n;
        if (tag === 'TD' || tag === 'TH') return n;
      }
      n = n.parentNode;
    }
    return null;
  }
  function show(e) {
    var el = pick(e.target);
    if (!el) { tip.style.display = 'none'; return; }
    var txt = (el.getAttribute('data-tipfull') || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!txt) { tip.style.display = 'none'; return; }
    var cut = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
    if (!cut && !el.hasAttribute('data-tipfull')) { tip.style.display = 'none'; return; }
    tip.textContent = txt;
    tip.style.display = 'block';
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 10);
    var y = Math.min(e.clientY + 16, window.innerHeight - tip.offsetHeight - 10);
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  document.addEventListener('mouseover', show, true);
  document.addEventListener('mouseout', function () { tip.style.display = 'none'; }, true);
  document.addEventListener('scroll', function () { tip.style.display = 'none'; }, true);
})();
