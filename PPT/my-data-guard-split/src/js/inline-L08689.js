
  /* ---------- 页面切换 ---------- */
  /* v33g · 目录分组展开/收起 + 整栏收起：全局状态，跨 16 页 aside 同步 */
  var NAVGRP_OFF={}, NAV_MINI=false;
  function navGrpKey(h){return (h.textContent||'').replace(/[\s▾▸]/g,'').trim();}
  function navSync(){
    document.querySelectorAll('aside.sidebar').forEach(function(a){a.classList.toggle('mini',NAV_MINI);});
    document.querySelectorAll('aside.sidebar .nav-group').forEach(function(g){
      var lb=g.querySelector('.nav-grp-lb'); if(!lb)return;
      g.classList.toggle('collapsed',!!NAVGRP_OFF[navGrpKey(lb)]);
    });
  }
  function toggleNavGroup(h){
    var k=navGrpKey(h);
    NAVGRP_OFF[k]=!NAVGRP_OFF[k];
    navSync();
  }
  function navToggle(){
    NAV_MINI=!NAV_MINI;
    navSync();
    document.querySelectorAll('aside.sidebar .logo-area .collapse').forEach(function(c){c.title=NAV_MINI?'展开导航':'收起导航';});
  }
  /* ---------- 通用规则配置 ---------- */
  var DIMC={'完整性':'#0B7A7A','有效性':'#0B7A48','及时性':'#B45309','唯一性':'#6D3FC0','准确性':'#0B8A8A','一致性':'#4B5563'};
  function cfgDim(btn,k){
    document.querySelectorAll('#page-tablecfg .cchip').forEach(function(c){
      c.classList.remove('on');c.style.background='';c.style.color='';c.style.borderColor='';
    });
    btn.classList.add('on');
    btn.style.background='var(--primary)';btn.style.color='#fff';btn.style.borderColor='var(--primary)';
    document.querySelectorAll('#page-tablecfg .cfg-tbl tbody tr').forEach(function(tr){
      var d=tr.getAttribute('data-dim')||tr.getAttribute('data-dims')||'';
      tr.style.display=(k==='全部'||d.indexOf(k)>=0)?'':'none';
    });
  }
  var TPLLIB=[
    ['非空校验','完整性','空值率 ≤ 0.5%'],
    ['枚举值域校验','有效性','按标准字典'],
    ['格式 - 正则校验','有效性','正则'],
    ['字段唯一值比率','唯一性','≥ 95%'],
    ['主键唯一性','唯一性','= 0 重复'],
    ['跨表值比对','准确性','不一致率 ≤ 0.5%']
  ];
  function pickTpl(key,cn,ev){
    ev.stopPropagation();
    var body=document.getElementById('tplPickBody');
    body.innerHTML='';
    TPLLIB.forEach(function(t){
      var d=document.createElement('div');
      d.className='pi';
      d.innerHTML='<b>'+t[0]+'</b><span>'+t[1]+' · '+t[2]+'</span>';
      d.onclick=function(){
        var line=document.getElementById('rules-'+key);
        var miss=line.querySelector('.rc.miss');if(miss)miss.remove();
        var sp=document.createElement('span');
        sp.className='rc';
        sp.innerHTML='<i style="background:'+DIMC[t[1]]+';"></i>'+t[0].replace('校验','')+' <b>'+t[2]+'</b>';
        line.appendChild(sp);
        var tr=line.closest('tr');
        var dims=(tr.getAttribute('data-dims')||'').split(' ').filter(Boolean);
        if(dims.indexOf(t[1])<0)dims.push(t[1]);
        tr.setAttribute('data-dims',dims.join(' '));
        var dots=tr.querySelectorAll('.cover-dots i');
        var order=['完整性','有效性','及时性','唯一性','准确性','一致性'];
        dots.forEach(function(dt,i){if(dims.indexOf(order[i])>=0)dt.classList.add('on');});
        document.getElementById('tplPick').classList.remove('show');
        toast('已添加规则「'+t[0]+'」到 '+key+'（示例）');
      };
      body.appendChild(d);
    });
    var p=document.getElementById('tplPick');
    p.classList.add('show');
    var r=ev.currentTarget.getBoundingClientRect();
    p.style.left=Math.min(r.left-200,window.innerWidth-336)+'px';
    p.style.top=(r.bottom+6)+'px';
  }
  function fixGap(btn,key,name,dim,th){
    var line=document.getElementById('rules-'+key);
    var miss=line.querySelector('.rc.miss');if(miss)miss.remove();
    var sp=document.createElement('span');
    sp.className='rc';
    sp.innerHTML='<i style="background:'+DIMC[dim]+';"></i>'+name+' <b>'+th+'</b>';
    line.appendChild(sp);
    var tr=line.closest('tr');
    var dims=(tr.getAttribute('data-dims')||'').split(' ').filter(Boolean);
    if(dims.indexOf(dim)<0)dims.push(dim);
    tr.setAttribute('data-dims',dims.join(' '));
    var order=['完整性','有效性','及时性','唯一性','准确性','一致性'];
    tr.querySelectorAll('.cover-dots i').forEach(function(dt,i){if(dims.indexOf(order[i])>=0)dt.classList.add('on');});
    var item=btn.closest('.gap-item');
    item.style.transition='opacity .2s';item.style.opacity='0';
    setTimeout(function(){item.remove();},180);
    var cnt=document.getElementById('gapCnt');
    var n=Math.max(0,parseInt(cnt.textContent,10)-1);
    cnt.textContent=n;
    document.getElementById('gapNow').textContent='缺 '+n+' 项'+(n===1?'（含 1 项需人工决策）':'');
    toast('已按基线补齐 '+key+' 的「'+name+'」校验（示例）');
  }
  document.addEventListener('click',function(e){
    var p=document.getElementById('tplPick');
    if(p&&!e.target.closest('#tplPick')&&!e.target.closest('.add-rule'))p.classList.remove('show');
  });
  /* ---------- 通用规则配置（DataWorks 形态） ---------- */
  /* ---------- 业务规则配置（向导） ---------- */
  var WZ=1;
  var WZLB=['选择模板','指定范围','参数与告警','确认生成'];
  var TPLDATA=[
    ['字段非空校验','空值率 ≤ 0.5%'],
    ['字段备注覆盖率','覆盖率 ≥ 95%'],
    ['枚举值域校验','按标准字典'],
    ['格式 - 正则校验','正则表达式'],
    ['主键唯一性','= 0 重复'],
    ['表行数 - 大于 0','> 0 行'],
    ['更新及时性 - SLA','≤ 26h'],
    ['数值范围校验','业务区间']
  ];
  function pickTmpl(el){
    document.querySelectorAll('#page-templatecfg .tc').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
    var i=+el.getAttribute('data-i');
    document.getElementById('selTpl').textContent=TPLDATA[i][0];
    document.getElementById('selTh').textContent=TPLDATA[i][1];
  }
  function wzGo(d){
    var n=WZ+d;
    if(n<1)return;
    if(n>4){return submitBatch();}
    WZ=n;
    for(var i=1;i<=4;i++){
      document.getElementById('wp'+i).classList.toggle('on',i===WZ);
      var st=document.getElementById('ws'+i);
      st.classList.toggle('on',i===WZ);
      st.classList.toggle('done',i<WZ);
    }
    document.getElementById('wzHint').textContent='步骤 '+WZ+' / 4 · '+WZLB[WZ-1];
    document.getElementById('wzPrev').style.visibility=WZ===1?'hidden':'visible';
    document.getElementById('wzNext').textContent=WZ===4?'提交并生成规则':'下一步';
    window.scrollTo(0,0);
  }
  function matchTab(el,kind){
    el.parentNode.querySelectorAll('.m').forEach(function(m){m.classList.remove('on');});
    el.classList.add('on');
    var body=document.getElementById('mBody');
    var rows;
    if(kind==='field'){
      rows=[['dwd_plm_vehicle_model','车型主数据',3,0],['dwd_plm_vehicle_sku','车型 SKU',2,0],['dim_plm_platform','平台主数据',2,1],['dim_plm_brand','品牌主数据',1,0],['dwd_plm_bom_detail','BOM 明细',2,0]];
      document.getElementById('critVal').value='*_code';
      document.getElementById('critHint').textContent='共命中 5 张表 · 10 个候选字段';
      setMatch(5,10,9,1);
    }else if(kind==='tag'){
      rows=[['dwd_plm_vehicle_model','车型主数据',4,0],['dim_plm_platform','平台主数据',3,0],['dim_plm_brand','品牌主数据',2,1],['dwd_plm_config','配置项',2,0]];
      document.getElementById('critVal').value='核心 & PLM';
      document.getElementById('critHint').textContent='共命中 4 张表 · 11 个候选字段';
      setMatch(4,11,10,1);
    }else{
      rows=[['dwd_plm_vehicle_model','车型主数据',7,0],['dwd_plm_vehicle_sku','车型 SKU',6,1],['dwd_plm_bom_detail','BOM 明细',4,0],['dim_plm_platform','平台主数据',3,0],['dim_plm_brand','品牌主数据',2,1],['dwd_plm_config','配置项',2,0],['dwd_plm_price','价格变更',4,1]];
      document.getElementById('critVal').value='dwd_plm_';
      document.getElementById('critHint').textContent='共命中 7 张表 · 28 个候选字段';
      setMatch(7,28,25,3);
    }
    body.innerHTML=rows.map(function(r){
      var sk=r[3]?'<span class="skip">已存在，将跳过</span>':'';
      return '<tr><td><div class="fname"><b>'+r[0]+'</b><span>'+r[1]+sk+'</span></div></td>'
        +'<td><span class="num" style="font-size:12px;">'+r[2]+'</span></td>'
        +'<td><span style="font-size:11px;color:var(--ink-3);">近 30 天</span></td>'
        +'<td><span class="stt ok">可生成</span></td></tr>';
    }).join('');
  }
  function setMatch(t,f,rules,skip){
    document.getElementById('mTables').textContent=t;
    document.getElementById('mFields').textContent=f;
    document.getElementById('mRules').textContent=rules;
    document.getElementById('mSkip').textContent=skip;
  }
  function submitBatch(){
    toast('已提交：将生成 25 条规则（示例，实际以预览为准）');
    setTimeout(function(){showPage('tablecfg');},900);
  }
    /* ---------- 接入体检：连通性 / 上传 / 运行态 ---------- */
  function obPick(stId){
    var st=document.getElementById(stId);
    st.textContent='已加载 · 演示文件（示例）';st.style.color='var(--primary)';
    toast('文件已加载（演示）');
  }
  /* 表信息页签：按选中表切换查看结构 */
  var OBINFO={
    'ods_plm_work_order':{cn:'生产工单',fields:[
      ['work_order_no','VARCHAR(32)','工单编号（疑似业务主键）'],
      ['contact_phone','VARCHAR(20)','联系人手机号（<span style="color:#B42318;">疑似 PII</span>）'],
      ['work_order_status','VARCHAR(8)','工单状态（8 类枚举）'],
      ['vehicle_model','VARCHAR(32)','车型编码'],
      ['created_at','DATETIME','创建时间'],
      ['updated_at','DATETIME','更新时间'],
      ['dt','VARCHAR(10)','分区日期']]},
    'ods_plm_bom_snapshot':{cn:'BOM 快照',fields:[
      ['bom_id','VARCHAR(32)','BOM 单号（业务主键）'],
      ['parent_part_no','VARCHAR(32)','母件零件号'],
      ['child_part_no','VARCHAR(32)','子件零件号'],
      ['qty','NUMERIC(10,2)','单车用量'],
      ['version','VARCHAR(16)','BOM 版本号'],
      ['valid_from','DATETIME','生效日期'],
      ['updated_at','DATETIME','更新时间'],
      ['dt','VARCHAR(10)','分区日期']]},
    'ods_plm_route':{cn:'工艺路线',fields:[
      ['route_id','VARCHAR(32)','路线编号（业务主键）'],
      ['vehicle_model','VARCHAR(32)','车型编码'],
      ['process_seq','NUMERIC(6)','工序顺序号'],
      ['process_name','VARCHAR(64)','工序名称'],
      ['std_hours','NUMERIC(8,2)','标准工时（小时）'],
      ['updated_at','DATETIME','更新时间'],
      ['dt','VARCHAR(10)','分区日期']]}
  };
  var OBTBL=[
    {schema:'ods_plm',en:'ods_plm_work_order',cn:'生产工单',acc:1},
    {schema:'ods_plm',en:'ods_plm_bom_snapshot',cn:'BOM 快照',acc:1},
    {schema:'ods_plm',en:'ods_plm_route',cn:'工艺路线',acc:1},
    {schema:'ods_qms',en:'ods_qms_defect_record',cn:'质检缺陷记录',acc:1},
    {schema:'ods_mes',en:'ods_mes_equipment',cn:'设备台账',acc:1},
    {schema:'dim_plm',en:'dim_plm_vehicle_model',cn:'车型主数据',acc:1},
    {schema:'ods_wms',en:'ods_wms_inbound_order',cn:'WMS 入库单',acc:1},
    {schema:'ods_srm',en:'ods_srm_supplier',cn:'供应商主数据'},
    {schema:'dim_mdm',en:'dim_mdm_store',cn:'门店主数据'}
  ];
  var OBSel={};
  var OBFav={},OBFavOnly=false;
  function obSelTables(){
    var out=[];
    OBTBL.forEach(function(t){if(OBSel[t.en])out.push(t.en);});
    return out;
  }
  function obRenderInfo(){
    var chips=document.getElementById('obInfoChips'),body=document.getElementById('obInfoBody'),hint=document.getElementById('obInfoHint');
    if(!chips||!body) return;
    var sels=obSelTables();
    if(!sels.length){
      hint.textContent='左侧暂无勾选的待接入表';
      chips.innerHTML='';
      body.innerHTML='<tr><td colspan="3" style="color:var(--ink-4);font-size:11px;padding:14px 4px;">请先在左侧勾选待接入表</td></tr>';
      return;
    }
    if(sels.indexOf(obCurTbl)<0) obCurTbl=sels[0];
    hint.textContent=sels.length>1?('已选 '+sels.length+' 张表，点击表名切换查看结构（当前：'+obCurTbl+'）'):('当前：'+obCurTbl);
    chips.innerHTML=sels.map(function(t){
      return '<span class="ob-itchip'+(t===obCurTbl?' on':'')+'" onclick="obPickTbl(\''+t+'\')">'+t+'</span>';
    }).join('');
    var inf=OBINFO[obCurTbl]||{fields:[]};
    body.innerHTML=inf.fields.map(function(f){
      return '<tr><td style="font-family:var(--mono);font-size:10.5px;">'+f[0]+'</td><td style="font-family:var(--mono);font-size:10.5px;">'+f[1]+'</td><td>'+f[2]+'</td></tr>';
    }).join('');
  }
  function obPickTbl(t){ obCurTbl=t; obRenderInfo(); }
  function obVolMode(){
    var w=document.getElementById('obSampleWrap');
    if(w) w.style.display=document.getElementById('obVolSel').value==='随机抽样'?'inline-flex':'none';
  }
  function obSelCnt(){
    var n=0;OBTBL.forEach(function(t){if(OBSel[t.en])n++;});
    var el=document.getElementById('obSelCnt');if(el)el.textContent='已选 '+n+' 张';
    var hint=document.getElementById('obCfgHint');
    if(hint&&OBCFGMODE!=='one')hint.textContent='当前：批量模式 · 配置将统一应用到全部已选 '+n+' 张表';
  }
  function obChk(en,cb){OBSel[en]=cb.checked;obSelCnt();}
  function obFav(en){OBFav[en]=!OBFav[en];obRenderList();}
  function obFavToggle(el){OBFavOnly=!OBFavOnly;el.classList.toggle('on');obRenderList();}
  var OBTREE_OPEN={};
  function obRenderList(){
    var q=(document.getElementById('obSearch').value||'').trim().toLowerCase();
    var sc=document.getElementById('obSchemaSel');var scv=sc?sc.value:'全部 Schema';var acEl=document.getElementById('obAccSel');var acv=acEl?acEl.value:'全部表';
    var wrap=document.getElementById('obListWrap');
    var list=OBTBL.filter(function(t){
      if(OBFavOnly&&!OBFav[t.en])return false;
      if(scv!=='全部 Schema'&&t.schema!==scv)return false;
      if(q&&t.en.toLowerCase().indexOf(q)<0&&t.cn.toLowerCase().indexOf(q)<0)return false;
      if(acv==='存量表（已接入）'&&!t.acc)return false;
      if(acv==='新表（未接入）'&&t.acc)return false;
      return true;
    });
    if(!list.length){
      wrap.innerHTML='<div class="dw-empty" style="padding:36px 12px;">'
        +'<div style="font-size:12.5px;font-weight:700;color:var(--ink);">暂未接入数据中台</div>'
        +'<div style="font-size:11px;color:var(--ink-3);margin:6px auto 12px;max-width:440px;line-height:1.7;">未找到与「'+(q||'关键词')+'」匹配的表。若该表尚未接入数据中台，可提交提数接入需求，由开发老师接入后回到此处继续体检。</div>'
        +'<button class="btn-query" style="height:30px;padding:0 18px;" onclick="obReqOpen()">提数据表接入需求</button></div>';
      return;
    }
    var groups={};list.forEach(function(t){(groups[t.schema]=groups[t.schema]||[]).push(t);});
    var h='';
    // 根节点：数据中台 Trino 生产库
    h+='<div class="ob-root"><span class="ob-r-ic">▤</span><span class="ob-r-n">数据中台 Trino 生产库</span><span class="ob-r-c">'+list.length+' 张表</span></div>';
    Object.keys(groups).forEach(function(g){
      var open=OBTREE_OPEN[g]!==false;
      h+='<div class="ob-group">'
        +'<div class="ob-ghead" onclick="obToggle(\''+g+'\')">'
        +'<span class="ob-caret'+(open?' open':'')+'">'+(open?'▾':'▸')+'</span>'
        +'<span class="ob-gic">◇</span><span class="ob-gname">'+g+'</span>'
        +'<span class="ob-gcnt">'+groups[g].length+'</span>'
        +'</div>'
        +'<div class="ob-gbody"'+(open?'':' style="display:none;"')+'>';
      groups[g].forEach(function(t){
        var sel=!!OBSel[t.en];
        h+='<div class="ob-trow'+(t.done?' done':'')+(sel?' sel':'')+'" onclick="obRowToggle(\''+t.en+'\',event)">'
          +'<input type="checkbox"'+(sel?' checked':'')+(t.done?' disabled':'')+' onclick="event.stopPropagation();" onchange="obChk(\''+t.en+'\',this)">'
          +'<span class="ob-tic">▤</span>'
          +'<div class="ob-tmeta"><span class="ob-tcn">'+t.cn+'</span><span class="ob-ten">soyvh_srm.'+t.en+'</span></div>'
          +(t.done?'<span class="tcn3">已体检</span>':'')
          +'</div>';
      });
      h+='</div></div>';
    });
    wrap.innerHTML=h;
  }
  function obToggle(g){
    OBTREE_OPEN[g]=OBTREE_OPEN[g]===false;
    obRenderList();
  }
  function obRowToggle(en,ev){
    if(ev&&ev.target.tagName==='INPUT')return;
    if(!OBSel[en]&&!OBTBL.find(function(t){return t.en===en;}).done){OBSel[en]=1;obSelCnt();}
    obRenderList();
  }
  var OBCFGMODE='all';
  function obCfgMode(el,mode){
    el.parentNode.querySelectorAll('.ob-tf').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
    OBCFGMODE=mode;
    var chips=document.getElementById('obCfgChips'),hint=document.getElementById('obCfgHint');
    if(mode==='one'){
      var sels=obSelTables();
      if(chips){chips.style.display=sels.length?'inline-flex':'none';chips.innerHTML=sels.map(function(t,i){return '<span class="ob-itchip'+(i===0?' on':'')+'" onclick="obCfgPick(this,\''+t+'\')">'+t+'</span>';}).join('');}
      if(hint)hint.textContent='当前：单表配置 · 以下设置仅对选中表生效';
    }else{
      if(chips)chips.style.display='none';
      if(hint)hint.textContent='当前：批量模式 · 配置将统一应用到全部已选 '+obSelTables().length+' 张表';
    }
  }
  function obCfgPick(el,t){
    el.parentNode.querySelectorAll('.ob-itchip').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
    toast('已切换到 '+t+'（演示：单表配置独立生效）');
  }
  function obUpTab(el,key){
    document.querySelectorAll('#page-onboard .ob-right .tab').forEach(function(t){t.classList.remove('on');});
    el.classList.add('on');
    var c=document.getElementById('obPane-cfg'),f=document.getElementById('obPane-info');
    if(c)c.style.display=key==='cfg'?'':'none';
    if(f)f.style.display=key==='info'?'':'none';
    if(key==='info') obRenderInfo();
  }
  function obStart(){
    if(!obSelTables().length){toast('请先选择至少一张表');return;}
    obGo(1);
  }
  var obTimer=null;
  function obRun(barId,txtId,steps,done){
    var bar=document.getElementById(barId),txt=document.getElementById(txtId),i=0;
    if(obTimer)clearInterval(obTimer);
    bar.style.width='4%';txt.textContent=steps[0];
    obTimer=setInterval(function(){
      i++;
      if(i>=steps.length){clearInterval(obTimer);obTimer=null;bar.style.width='100%';txt.textContent=steps[steps.length-1];setTimeout(done,350);return;}
      bar.style.width=Math.round(4+96*i/steps.length)+'%';txt.textContent=steps[i];
    },430);
  }
  function obCheckRun(){
    var ready=document.getElementById('op2ready'),run=document.getElementById('op2run'),done=document.getElementById('op2done');
    if(!run||!done)return;
    if(ready)ready.style.display='none';
    run.style.display='';done.style.display='none';
    obRun('obProgBar','obProgTxt',['正在 AI 生成表维度规则…','元数据与分区扫描（只读）…','结合 DDL / 需求文档：LLM 推荐表级规则…','按资产等级生成表级规则包…','表级规则包生成完成'],function(){
      run.style.display='none';done.style.display='';
      obPkgFilter('t');
      toast('表维度规则生成完成：10 条表级规则');
    });
  }
  function obFldRun(){
    var ready=document.getElementById('op2fready'),run=document.getElementById('op2frun'),done=document.getElementById('op2fdone');
    if(!run||!done)return;
    if(ready)ready.style.display='none';
    run.style.display='';done.style.display='none';
    obRun('obFldBar','obFldTxt',['正在 AI 生成字段维度规则…','结合 DDL / 需求文档：逐字段推荐规则…','标注疑似 PII 与枚举字典…','生成字段级规则包…','字段级规则包生成完成'],function(){
      run.style.display='none';done.style.display='';
      obRenderFld();
      toast('字段维度规则生成完成：4 条字段级规则');
    });
  }
  function obPkgFilter(lvl){
    OBPHT=lvl;
    var keys=['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'];
    keys.forEach(function(k){
      var card=document.getElementById('pkg-'+k);
      if(!card)return;
      var n=0;
      card.querySelectorAll('tbody tr').forEach(function(tr){
        var b=tr.querySelector('.ob-fsbadge');
        var show=!!b&&b.classList.contains(lvl);
        tr.style.display=show?'':'none';
        if(show)n++;
      });
      card.querySelectorAll('span b').forEach(function(bb){
        if(bb.parentNode.textContent.indexOf('已启用')===0)
          bb.parentNode.innerHTML='已启用 <b>'+n+'</b> / '+n+' 条 · 可编辑阈值与失败处理';
      });
    });
    var chips=document.querySelectorAll('#page-onboard .rp b');
    keys.forEach(function(k,i){
      var n=document.querySelectorAll('#pkg-'+k+' tbody tr .ob-fsbadge.'+lvl).length;
      if(chips[i])chips[i].textContent=n;
    });
  }
  function obRenderFld(){
    var keys=['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'];
    var h='';
    keys.forEach(function(k){
      var tb=document.querySelector('#pkg-'+k+' tbody');
      if(!tb)return;
      var rows=Array.prototype.filter.call(tb.querySelectorAll('tr'),function(tr){
        var b=tr.querySelector('.ob-fsbadge');return !!b&&b.classList.contains('f');
      });
      if(!rows.length)return;
      h+='<div style="font-size:12px;font-weight:700;color:var(--ink);margin:10px 0 6px;">'+k
        +'<span class="faint" style="font-weight:400;font-size:11px;margin-left:8px;">字段级 '+rows.length+' 条</span></div>'
        +'<div class="tbl-wrap"><table class="tbl cfg-tbl" style="min-width:900px;table-layout:fixed;">'
        +'<colgroup><col style="width:38.8%"><col style="width:12.7%"><col style="width:11.2%"><col style="width:26.4%"><col style="width:10.9%"></colgroup>'
        +'<thead><tr><th>规则名称（自动生成）</th><th>维度</th><th>失败处理</th><th>阈值</th><th>状态</th></tr></thead><tbody>';
      rows.forEach(function(tr){
        var name=tr.querySelector('.fname b').textContent;
        var dim=tr.querySelector('.dimtag');
        var dimT=dim?dim.textContent:'—';
        var lv=tr.querySelector('.lv');
        var thr=tr.querySelector('td:nth-child(4)').textContent.trim();
        var lvCls=lv&&lv.className.indexOf('lv-s')>=0?'lv-s':'lv-w';
        h+='<tr><td><div class="fname"><b>'+name+'</b><span>自动生成 · 来自模板</span><span class="ob-fsbadge f">字段级</span></div></td>'
          +'<td><span class="dimtag" data-d="'+dimT+'">'+dimT+'</span></td>'
          +'<td><span class="lv '+lvCls+'">'+(lv?lv.textContent:'弱')+'</span></td>'
          +'<td><span style="font-family:var(--mono);font-size:10.5px;">'+thr+'</span></td>'
          +'<td><span class="stt ok">新增</span></td></tr>';
      });
      h+='</tbody></table></div>';
    });
    document.getElementById('obFldPkg').innerHTML=h;
    var total=document.querySelectorAll('#obFldPkg .ob-fsbadge.f').length;
    document.getElementById('obFldCnt').textContent='已启用 '+total+' 条字段级规则 · 可编辑阈值与失败处理';
  }
    function obTrialRun(){
    /* v42 · 上一步时不再重跑试跑 */
    if(window.OB_SKIPRUN)return;
    var run=document.getElementById('op4run'),done=document.getElementById('op4done');
    if(!run||!done)return;
    run.style.display='';done.style.display='none';
    obRun('obTrialBar','obTrialTxt',['对抽样分区执行全部已启用规则（只读）…','执行强规则 2 条…','执行弱规则 4 条…','汇总试跑结果…','试跑完成'],function(){
      run.style.display='none';done.style.display='';
      if(window.rrTrialReport)window.rrTrialReport('op4rpt',[
        {cn:'生产工单',en:'ods_plm_work_order',cls:'bad'},
        {cn:'BOM 快照',en:'ods_plm_bom_snapshot',cls:'bad'},
        {cn:'工艺路线',en:'ods_plm_route',cls:'ok'}
      ],'TR-20261116-01');
      toast('试跑完成，试跑结果与体检报告已在下方展示');
    });
  }
  function obNewBatch(){
    OBPHT='t';
    for(var i=1;i<=OBPN.length;i++){
      var st=document.getElementById('os'+i);
      if(st)st.classList.remove('on','done');
      var _p=document.getElementById(OBPN[i-1]);
      if(_p)_p.classList.remove('on');
    }
    OB=1;
    var _lay=document.getElementById('obRuleLayout');if(_lay)_lay.style.display='none';
    var _r=document.getElementById('op2ready');if(_r)_r.style.display='';
    var _r2=document.getElementById('op2run');if(_r2)_r2.style.display='none';
    var _r3=document.getElementById('op2done');if(_r3)_r3.style.display='none';
    var _t=document.getElementById('op4run');if(_t)_t.style.display='none';
    var _t2=document.getElementById('op4done');if(_t2)_t2.style.display='none';
    var _s=document.getElementById('obSettleMain');if(_s)_s.style.display='';
    var _s2=document.getElementById('obSettleDone');if(_s2)_s2.style.display='none';
    var _f=document.getElementById('op2fready');if(_f)_f.style.display='';
    var _f2=document.getElementById('op2frun');if(_f2)_f2.style.display='none';
    var _f3=document.getElementById('op2fdone');if(_f3)_f3.style.display='none';
    obTo(1);
  }
/* ---------- 一键体检 · 步骤1分支：提表接入需求 ---------- */
function obDdlMode(el,mode){
  el.parentNode.querySelectorAll('.ob-tf').forEach(function(c){c.classList.remove('on');});
  el.classList.add('on');
  var h=document.getElementById('obDdlHint');
  if(h)h.textContent=mode==='batch'?'一次上传汇总建表语句，覆盖全部所选表':'按所选表逐个上传建表语句（含字段 / 类型 / 注释）';
}
function obReqToggle(){
  var b=document.getElementById('obBranch');
  if(!b)return;
  var show=b.style.display==='none';
  b.style.display=show?'':'none';
  var btn=document.getElementById('obReqBtn');
  if(btn)btn.textContent=show?'收起':'提表接入需求';
}
var OB_S2={urg:'普通',pri:'中',seq:1019001,lastTbl:''};
function obChip(el,g,v){
  document.querySelectorAll('[data-obg="'+g+'"]').forEach(function(c){c.classList.remove('on','hot','mid');});
  el.classList.add('on');
  if(v==='紧急'||v==='特急')el.classList.add('hot');
  if(v==='高')el.classList.add('mid');
  OB_S2[g]=v;
}
function obTf(el){
  document.querySelectorAll('#obTfWrap .ob-tf').forEach(function(c){c.classList.remove('on');});
  el.classList.add('on');
}
function obS2Submit(){
  var sys=document.getElementById('obSys').value,t=document.getElementById('obTname').value.trim();
  if(!t){toast('请填写数据表名');return;}
  var no='TB-'+(OB_S2.seq++);
  var hot=(OB_S2.urg==='紧急'||OB_S2.urg==='特急'||OB_S2.pri==='高');
  OB_S2.lastTbl=t;
  document.getElementById('obS2No').textContent=no;
  document.getElementById('obS2Tbl').textContent=t;
  document.getElementById('obS2Meta').textContent=sys+' · 紧急程度 '+OB_S2.urg+' · 优先级 '+OB_S2.pri+' · 申请人 马海容 · 2026-11-10';
  var _fsw=document.getElementById('obS2FsWrap');if(_fsw)_fsw.style.display=hot?'':'none';
  document.getElementById('obS2FsMsg').textContent='@张伟 【'+OB_S2.urg+'】新数据表接入申请 '+no+'：'+t+'（'+sys+' · 优先级 '+OB_S2.pri+'），请尽快排期接入';
  var tb=document.getElementById('obS2Rows');
  var tr=document.createElement('tr');
  tr.innerHTML='<td>'+no+'</td><td>'+sys+'</td><td class="mono-cell">'+t+'</td><td>'+OB_S2.urg+'</td><td>'+OB_S2.pri+'</td><td><span class="stt wait" id="obSt-'+no+'">接入中</span></td><td><span class="link" id="obSim-'+no+'" onclick="obS2Sim(\''+no+'\')">模拟接入完成</span> <span class="link" style="margin-left:8px;" onclick="toast(\'查看申请单详情（示例）\')">详情</span></td>';
  tb.insertBefore(tr,tb.firstChild);
  document.getElementById('obS2Form').style.display='none';
  document.getElementById('obS2Done').style.display='';
  toast('接入申请已提交'+(hot?'，飞书群提醒已发送':''));
  window.scrollTo(0,0);
}
function obS2Sim(no){
  var st=document.getElementById('obSt-'+no);
  st.className='stt ok';st.textContent='已接入';
  document.getElementById('obSim-'+no).style.display='none';
  document.getElementById('obS2ReadyTbl').textContent=OB_S2.lastTbl;
  document.getElementById('obS2Ready').style.display='';
  toast('开发老师已完成数据表接入');
  window.scrollTo(0,0);
}
function obReqOpen(){document.getElementById('obReqMask').style.display='';document.getElementById('obReqPop').style.display='';}
function obReqClose(){document.getElementById('obReqMask').style.display='none';document.getElementById('obReqPop').style.display='none';}
function obS2Enter(){
  var t=OB_S2.lastTbl||'mes_work_order';
  OBTBL.unshift({schema:'ods_new',en:t,cn:'新接入表'});
  OBSel[t]=1;
  var _si=document.getElementById('obSearch');if(_si)_si.value='';
  obRenderList();
  obSelCnt();
  obReqClose();
  obTo(2);
  toast('已接入并预选表 '+t+'，请继续完成体检基础信息，再进入「配置规则」');
}
/* ---------- 新增规则弹窗 · 同步通用规则配置 ---------- */
var CFG_NEW={tbl:1,fld:1};
function obRuleOpen(){document.getElementById('obRuleMask').style.display='';document.getElementById('obRulePop').style.display='';}
function obRuleClose(){document.getElementById('obRuleMask').style.display='none';document.getElementById('obRulePop').style.display='none';}
function obRuleSave(){
  var name=document.getElementById('obRName').value.trim();
  if(!name){toast('请填写规则名称');return;}
  var lvl=document.getElementById('obRLvl').value;
  var fld=document.getElementById('obRFld').value.trim();
  if(lvl==='字段级'&&!fld){toast('字段级规则请填写目标字段');return;}
  var dim=document.getElementById('obRDim').value;
  var stg=document.getElementById('obRStr').value.indexOf('强')===0;
  var thr=document.getElementById('obRThr').value.trim()||'—';
  var keys=['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'];
  var onChip=document.querySelector('#page-onboard .rp.on');
  var idx=keys.indexOf(onChip?onChip.textContent.replace(/\d+$/,'').trim():keys[0]);
  var key=keys[idx>=0?idx:0];
  var tb=document.querySelector('#pkg-'+key+' tbody');
  if(tb){
    var tr=document.createElement('tr');
    var c=DIMC[dim]||'#4B5563';
    tr.innerHTML='<td><div class="fname"><b>'+name+'</b><span>来源：一键体检 · 手工新增</span><span class="ob-fsbadge '+(lvl==='表级'?'t':'f')+'">'+lvl+'</span></div></td>'
      +'<td><span class="dimtag" data-d="'+dim+'" style="background:'+c+'1a;color:'+c+';">'+dim+'</span></td>'
      +'<td><span class="lv '+(stg?'lv-s':'lv-w')+'">'+(stg?'强':'弱')+'</span></td>'
      +'<td><span style="font-family:var(--mono);font-size:10.5px;">'+thr+'</span></td>'
      +'<td><span class="stt ok">新增</span></td>'
      +'<td><span class="link" onclick="toast(\'编辑规则（示例）\')">编辑</span> <span class="link" style="margin-left:8px;color:var(--ink-4);" onclick="toast(\'已移除（示例）\')">移除</span></td>';
    tb.insertBefore(tr,tb.firstChild);
    var cnt=onChip.querySelector('b');if(cnt)cnt.textContent=parseInt(cnt.textContent,10)+1;
  }
  obPkgFilter(OBPHT);
  var fd=document.getElementById('op2fdone');
  if(fd&&fd.style.display!=='none')obRenderFld();
  var bid=lvl==='表级'?'cfgNewT':'cfgNewF';
  CFG_NEW[lvl==='表级'?'tbl':'fld']++;
  var badge=document.getElementById(bid);
  if(badge)badge.textContent='体检新增 '+CFG_NEW[lvl==='表级'?'tbl':'fld'];
  obRuleClose();
  if(typeof obRuleTree==='function'){obRuleTree();obRuleDetail();}
  toast('规则「'+name+'」已保存，并同步到「通用规则配置」'+(lvl==='表级'?'表级规则':'字段级规则')+'页签');
  document.getElementById('obRName').value='';document.getElementById('obRFld').value='';document.getElementById('obRThr').value='';
}
/* ---------- 体检档案 ---------- */
var CKRPT={
  'YJTJ20261110143025':{time:'2026-11-10 14:30',user:'马海容',n:3,score:'62 · C',prob:27,hi:4,pass:'12/14',gov:48,tables:[
    {cn:'生产工单',en:'ods_plm_work_order',st:'异常',cls:'risk',sum:'主键冲突：工单号重复 1,204 行 · PII 风险：联系人手机号未脱敏'},
    {cn:'BOM 快照',en:'ods_plm_bom_snapshot',st:'异常',cls:'empty',sum:'备注覆盖仅 41%（核心缺 6）· 全空字段 3 个'},
    {cn:'工艺路线',en:'ods_plm_route',st:'已通过',cls:'ok',sum:'枚举越界 17 行（弱规则告警，不阻断）'}]},
  'YJTJ20261109101533':{time:'2026-11-09 10:15',user:'王倩',n:1,score:'71 · C',prob:9,hi:1,pass:'9/11',gov:55,tables:[
    {cn:'质检缺陷记录',en:'ods_qms_defect_record',st:'异常',cls:'empty',sum:'缺陷描述缺失 312 行 · 判定枚举越界 9 种（历史遗留编码）'}]},
  'YJTJ20261107112308':{time:'2026-11-07 11:23',user:'马海容',n:5,score:'58 · D',prob:31,hi:5,pass:'10/14',gov:44,tables:[
    {cn:'生产工单',en:'ods_plm_work_order',st:'异常',cls:'risk',sum:'主键冲突 1,204 行 · PII 风险 1 个'},
    {cn:'工艺路线',en:'ods_plm_route',st:'异常',cls:'empty',sum:'枚举越界 17 种'},
    {cn:'质检缺陷记录',en:'ods_qms_defect_record',st:'异常',cls:'empty',sum:'缺陷描述缺失 312 行'},
    {cn:'设备台账',en:'ods_mes_equipment',st:'已通过',cls:'ok',sum:'全表规则通过'},
    {cn:'BOM 快照',en:'ods_plm_bom_snapshot',st:'异常',cls:'empty',sum:'备注覆盖仅 41% · 全空字段 3 个'}]},
  'YJTJ20261105174902':{time:'2026-11-05 17:49',user:'王倩',n:1,score:'88 · B',prob:0,hi:0,pass:'14/14',gov:82,tables:[
    {cn:'车型主数据',en:'dim_plm_vehicle_model',st:'已通过',cls:'ok',sum:'全表规则通过 · 主键唯一 · 枚举无越界'}]}
};
function ckTab(el,key){
  var _tb=document.querySelector('#page-checkup .tabbar');
  var _cr=document.querySelector('#page-checkup .crumb b');
  if(_tb)_tb.style.display='';
  if(_cr)_cr.textContent='体检记录';
  document.querySelectorAll('#page-checkup .tabbar .tab').forEach(function(t){t.classList.remove('on');});
  el.classList.add('on');
  document.getElementById('ck-rec').style.display=key==='rec'?'':'none';
  document.getElementById('ck-acc').style.display=key==='acc'?'':'none';
  var rq=document.getElementById('ck-req');if(rq)rq.style.display='none';
}
/* v36 · 进入体检记录页：恢复 记录维度 / 表维度 两个 Tab 与对应列表 */
window.ckEnter=function(key){
  var tb=document.querySelector('#page-checkup .tabbar');
  var cr=document.querySelector('#page-checkup .crumb b');
  var rq=document.getElementById('ck-req');
  if(tb)tb.style.display='';
  if(cr)cr.textContent='体检记录';
  if(typeof navSetReq==='function')navSetReq(false);
  if(rq)rq.style.display='none';
  var k=key==='acc'?'acc':'rec';
  var t=document.getElementById(k==='acc'?'ckTabAcc':'ckTabRec');
  if(t&&typeof ckTab==='function'){ckTab(t,k);return;}
  var rec=document.getElementById('ck-rec'),acc=document.getElementById('ck-acc');
  if(rec)rec.style.display=k==='acc'?'none':'';
  if(acc)acc.style.display=k==='acc'?'':'none';
};
window.ckGoReq=function(){
  showPage('checkup');
  var rec=document.getElementById('ck-rec'),acc=document.getElementById('ck-acc'),rq=document.getElementById('ck-req');
  var tb=document.querySelector('#page-checkup .tabbar');
  var cr=document.querySelector('#page-checkup .crumb b');
  if(tb)tb.style.display='none';
  if(cr)cr.textContent='需求记录';
  document.querySelectorAll('#page-checkup .tabbar .tab').forEach(function(t){t.classList.remove('on');});
  if(rec)rec.style.display='none';if(acc)acc.style.display='none';if(rq)rq.style.display='block';
  if(typeof navSetReq==='function')navSetReq(true);
  if(typeof ckAccFilter==='function')ckAccFilter();
};

/* v85 · 草稿体检：恢复中断步骤并跳一键体检（skipRun=true 不重跑 AI/试跑） */
function ckEditDraft(id){
  var tr=null,rows=document.querySelectorAll('#ckRecRows tr');
  for(var i=0;i<rows.length;i++){if(rows[i].textContent.indexOf(id)>=0){tr=rows[i];break;}}
  var step=tr?parseInt(tr.getAttribute('data-step')||'2',10):2;
  if(!(step>=1&&step<=4))step=2;
  showPage('onboard');
  if(typeof window.obTo==='function')window.obTo(step,true);
  toast('已恢复草稿 '+id+' · 步骤 '+step+'（继续中断的体检）');
}

function ckRecFilter(){
  var q=(document.getElementById('ckQ').value||'').trim().toLowerCase();
  var u=document.getElementById('ckU').value;
  var d1=document.getElementById('ckD1').value,d2=document.getElementById('ckD2').value;
  var vis=0;
  document.querySelectorAll('#ckRecRows tr').forEach(function(tr){
    var ok=true;
    if(q&&(tr.getAttribute('data-tbl')||'').toLowerCase().indexOf(q)<0)ok=false;
    if(u&&u!=='全部'&&tr.getAttribute('data-u')!==u)ok=false;
    var d=tr.getAttribute('data-d')||'';
    if(d1&&d<d1)ok=false;
    if(d2&&d>d2)ok=false;
    if(tr.id==='ckRecEmpty')return;
    tr.style.display=ok?'':'none';
    if(ok)vis++;
  });
  var em=document.getElementById('ckRecEmpty');
  if(em)em.style.display=vis?'none':'';
  if(window.ckPagerSync)window.ckPagerSync('rec');
}
function ckRecClear(){
  document.getElementById('ckQ').value='';
  document.getElementById('ckU').value='全部';
  document.getElementById('ckD1').value='';
  document.getElementById('ckD2').value='';
  ckRecFilter();
}
function ckAccFilter(){
  var q=(document.getElementById('ckAQ').value||'').trim().toLowerCase();
  var a=document.getElementById('ckAA').value;
  var d1=document.getElementById('ckAD1').value,d2=document.getElementById('ckAD2').value;
  var u=document.getElementById('ckAU').value,p=document.getElementById('ckAP').value;
  var stv=document.getElementById('ckAS').value;
  if(stv==='接入完成')stv='已接入';
  var vis=0;
  document.querySelectorAll('#ckAccRows tr').forEach(function(tr){
    if(tr.id==='ckAccEmpty')return;
    var ok=true;
    if(q&&(tr.getAttribute('data-tbl')||'').toLowerCase().indexOf(q)<0)ok=false;
    if(a&&a!=='全部'&&tr.getAttribute('data-a')!==a)ok=false;
    var d=tr.getAttribute('data-d')||'';
    if(d1&&d<d1)ok=false;
    if(d2&&d>d2)ok=false;
    if(u&&u!=='全部'&&tr.getAttribute('data-urg')!==u)ok=false;
    if(p&&p!=='全部'&&tr.getAttribute('data-pri')!==p)ok=false;
    if(stv&&stv!=='全部'&&tr.getAttribute('data-st')!==stv)ok=false;
    tr.style.display=ok?'':'none';
    if(ok)vis++;
  });
  var em=document.getElementById('ckAccEmpty');
  if(em)em.style.display=vis?'none':'';
  /* v41 · 叠加表头列筛选（dgFilterRun） */
  if(window.dgFilterRun){var tb2=document.getElementById('ckAccRows');if(tb2)window.dgFilterRun(tb2.closest('table'));}
  if(window.rcRegroup)window.rcRegroup();
}
function ckAccClear(){
  ['ckAQ','ckAD1','ckAD2'].forEach(function(id){document.getElementById(id).value='';});
  ['ckAA','ckAU','ckAP','ckAS'].forEach(function(id){document.getElementById(id).value='全部';});
  ckAccFilter();
}
function cktFilter(){
  var q=(document.getElementById('ckTQ').value||'').trim().toLowerCase();
  var u=document.getElementById('ckTU').value;
  var s=document.getElementById('ckTS').value;
  var vis=0;
  document.querySelectorAll('#ckTblDimRows tr').forEach(function(tr){
    if(tr.id==='cktEmpty')return;
    var ok=true;
    if(q&&(tr.getAttribute('data-tbl')||'').toLowerCase().indexOf(q)<0)ok=false;
    if(u&&u!=='全部'&&tr.getAttribute('data-u')!==u)ok=false;
    if(s&&s!=='全部'&&tr.getAttribute('data-st')!==s)ok=false;
    tr.style.display=ok?'':'none';
    if(ok)vis++;
  });
  var em=document.getElementById('cktEmpty');
  if(em)em.style.display=vis?'none':'';
  /* v41 · 叠加表头列筛选（dgFilterRun） */
  if(window.dgFilterRun){var tb=document.getElementById('ckTblDimRows');if(tb)window.dgFilterRun(tb.closest('table'));}
  if(window.ckPagerSync)window.ckPagerSync('acc');
}
function cktClear(){
  document.getElementById('ckTQ').value='';
  ['ckTU','ckTS'].forEach(function(id){document.getElementById(id).value='全部';});
  cktFilter();
}
function ckOpenRpt(id){
  var r=CKRPT[id];
  if(!r)return;
  document.getElementById('ckDrawerHead').innerHTML='<b>体检报告</b><span class="en">'+id+'</span><span class="stt ok" style="margin-left:6px;">已完成</span>'
    +'<span class="link" style="margin-left:auto;font-size:16px;color:var(--ink-4);cursor:pointer;" onclick="ckDrawerClose()">✕</span>';
  var b='<div class="rmod-sum" style="margin-bottom:10px;"><span>体检时间 '+r.time+'</span><span>申请人 '+r.user+'</span><span>体检表数 '+r.n+'</span></div>'
    +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px;">'
    +'<div class="ob-metric"><b>'+r.score+'</b><span>质量分 / 等级</span></div>'
    +'<div class="ob-metric"><b style="color:#B42318;">'+r.prob+'</b><span>问题数（高危 '+r.hi+'）</span></div>'
    +'<div class="ob-metric"><b>'+r.pass+'</b><span>规则通过</span></div>'
    +'<div class="ob-metric"><b>'+r.gov+'</b><span>治理分</span></div></div>'
    +'<div style="font-size:12px;font-weight:700;color:var(--ink);margin-bottom:8px;">体检表明细</div>';
  r.tables.forEach(function(t){
    b+='<div class="rmod-card"><div class="rc-h"><span class="rc-n">'+t.cn+'</span><span style="font-family:var(--mono);font-size:10px;color:var(--ink-4);">'+t.en+'</span><span class="stt '+t.cls+'" style="margin-left:auto;">'+t.st+'</span></div>'
      +'<div style="font-size:11px;color:var(--ink-3);margin-top:6px;">'+t.sum+'</div></div>';
  });
  b+='<div style="font-size:10.5px;color:var(--ink-4);margin-top:10px;">完整异常明细请前往「表质量档案」对应表详情查看（示例）</div>';
  document.getElementById('ckDrawerBody').innerHTML=b;
  document.getElementById('ckMask').classList.add('show');
}
function ckDrawerClose(){document.getElementById('ckMask').classList.remove('show');}
/* v35e · 明细页「配置规则」：跳转规则配置页并按表定位当前表 */
function goTblCfg(){
  showPage('tablecfg');
  if(typeof rlPick==='function')rlPick('dwd_plm_vehicle_model');
  toast('已进入按表配置 · 车型主数据（dwd_plm_vehicle_model）');
}

/* v76 · 质量档案「查看规则」→ 按表配置并筛选该表规则 */
function ckGoRules(en,cn){
  if(typeof window.i2OpenTableQ==='function'){window.i2OpenTableQ(en);}
  else{showPage('tablecfg');}
  toast('已进入按表配置 · '+cn+'（'+en+'）');
}
/* v38 · 暂停 / 重启按「单号 + 表」逐表生效 */
function ckPause(no,tb){
  if(window.rcSetSt)window.rcSetSt(no,tb,'已暂停');
  toast('「'+tb+'」已暂停，可随时重启流程');
}
function ckResume(no,tb){
  if(window.rcSetSt)window.rcSetSt(no,tb,'接入中');
  toast('「'+tb+'」已重启，继续接入流程');
}
function ckJumpRec(tbl){
  document.getElementById('ckTabRec').click();
  document.getElementById('ckQ').value=tbl;
  ckRecFilter();
  toast('已按表名「'+tbl+'」筛选体检记录');
}
/* ---------- 一键体检（四步向导） ---------- */
  var OB=1;
  var OBPN=['op1','op2','op3','opSettle'];
  var OBLB=['选择表 · 基础信息','规则配置','体检试跑 · 查看结果','规则沉淀 & 任务配置'];
  var OBNEXT=['下一步：规则配置','下一步：体检试跑','下一步：规则沉淀 & 任务配置','完成并启动定时任务'];
  var OBPHT='t';
  /* ---- v30 · 步骤2 主从（左表维度目录树 / 右字段级） ---- */
  var OBRULE_KEYS=['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'];
  var OBRULE_META={
    'ods_plm_work_order':{cn:'生产工单',fld:['work_order_id','contact_phone','order_status']},
    'ods_plm_bom_snapshot':{cn:'BOM 快照',fld:['bom_id','material_code','qty']},
    'ods_plm_route':{cn:'工艺路线',fld:['route_id','process_type']},
    'dwd_plm_vehicle_model':{cn:'车型主数据',schema:'dwd_plm',fld:['vehicle_model_code','vehicle_model_name','brand_code','platform_code','power_type','vehicle_price','legacy_erp_code','ext_attr_json','update_time']},
    'ads_eam_device_status':{cn:'设备状态明细',schema:'ads_eam',fld:['device_code','device_name','status','workshop','collect_time']},
    'dim_mdm_supplier':{cn:'供应商主数据',schema:'dim_mdm',fld:['supplier_code','supplier_name','contact_phone','legal_person','address']},
    'dwm_mdm_store':{cn:'门店主数据',schema:'dwm_mdm',fld:['store_code','store_name','region','open_date','manager']},
    'dwd_wms_inventory':{cn:'库存快照',schema:'dwd_wms',fld:['sku_code','warehouse_code','stock_qty','batch_no','update_time']},
    'dws_qms_inspection':{cn:'质检维度表',schema:'dws_qms',fld:['inspection_id','material_code','defect_type','inspector','inspect_date']},
    'dim_mdm_customer':{cn:'客户主数据',schema:'dim_mdm',fld:['customer_code','customer_name','contact_phone','region','credit_level']},
    'ods_mes_product_trace':{cn:'MES加工追溯',schema:'ods_mes',fld:['trace_id','work_order_no','material_code','process_step','operator']}
  };
  var OBCUR='ods_plm_work_order';
  var OBGROUP_OPEN=true;
  var OBSUB_OPEN={};
  function obRuleRows(key,lvl){
    var tb=document.querySelector('#pkg-'+key+' tbody');
    if(!tb)return [];
    return Array.prototype.filter.call(tb.querySelectorAll('tr'),function(tr){
      var b=tr.querySelector('.ob-fsbadge');return !!b&&b.classList.contains(lvl);
    }).map(function(tr){
      var nm=tr.querySelector('.fname b'),dm=tr.querySelector('.dimtag'),lv=tr.querySelector('.lv'),td=tr.querySelectorAll('td');
      return {name:nm?nm.textContent.trim():'',dim:dm?dm.textContent.trim():'',
        lv:lv?lv.textContent.trim():'弱',strong:!!(lv&&lv.className.indexOf('lv-s')>=0),
        thr:td[3]?td[3].textContent.trim():''};
    });
  }
  function obRuleTree(){
    var box=document.getElementById('obRuleTree');if(!box)return;
    var h='<div class="ob-tnode root"><span class="ob-tbox">▤</span><span>数据中台 Trino 生产库</span><span class="ob-tcnt">3</span></div>';
    h+='<div class="ob-tnode" style="padding-left:26px;" onclick="OBGROUP_OPEN=!OBGROUP_OPEN;obRuleTree();"><span class="ob-tbox">'+(OBGROUP_OPEN?'−':'＋')+'</span><span>s3voyah.ods_plm</span><span class="ob-tcnt">(3)</span></div>';
    if(OBGROUP_OPEN){
      OBRULE_KEYS.forEach(function(k){
        var t=obRuleRows(k,'t'),m=OBRULE_META[k];
        var on=(k===OBCUR),op=(OBSUB_OPEN[k]===undefined)?on:OBSUB_OPEN[k];
        h+='<div class="ob-tleaf'+(on?' on':'')+'" onclick="obRulePick(\''+k+'\')">'
          +'<span class="ob-tbox" onclick="event.stopPropagation();OBSUB_OPEN[\''+k+'\']=!op;obRuleTree();">'+(op?'−':'＋')+'</span>'
          +'<div class="ob-tinfo"><div class="ob-tcn">'+m.cn+'</div><div class="ob-ten">'+k+'</div></div>'
          +'<span class="ob-tcnt">'+t.length+'</span></div>';
        if(op){
          h+='<div class="ob-tsub">';
          t.forEach(function(r){h+='<div class="ob-tsubrow"><i class="'+(r.strong?'s':'')+'"></i>'+r.name+'</div>';});
          h+='</div>';
        }
      });
    }
    box.innerHTML=h;
    var tN=0,fN=0;
    OBRULE_KEYS.forEach(function(k){tN+=obRuleRows(k,'t').length;fN+=obRuleRows(k,'f').length;});
    var ft=document.getElementById('obRuleTreeFt');
    if(ft)ft.innerHTML='共 <b>'+tN+'</b> 条表级规则 · <b>'+fN+'</b> 条字段级规则<br>点击表查看右侧字段级规则';
  }
  function obRulePick(k){
    OBCUR=k;OBSUB_OPEN[k]=true;
    obRuleTree();obRuleDetail();
  }
  function obRuleDetail(){
    var box=document.getElementById('obRuleDetail');if(!box)return;
    var m=OBRULE_META[OBCUR]||{cn:OBCUR,fld:[]};
    var t=obRuleRows(OBCUR,'t'),f=obRuleRows(OBCUR,'f');
    var h='<div class="ob-detail-hd"><div><div class="ob-dcn">'+m.cn+' · 字段维度规则</div>'
      +'<div class="ob-den">s3voyah.ods_plm.'+OBCUR+'</div></div>'
      +'<div class="ob-dstat"><span class="pill">表维度 '+t.length+' 条</span><span class="pill">字段维度 '+f.length+' 条</span>'
      +'<span class="pill" style="background:#E8F7F6;color:var(--primary);">AI 已生成</span></div></div>';
    h+='<div class="ob-dsec"><div class="ob-dsec-t">字段维度规则 <small>非空 / 唯一性 / 枚举 / 格式 / PII 等 · 由 AI 结合 DDL 与需求文档生成</small></div>';
    if(!f.length){
      h+='<div class="ob-empty">AI 结合该表 DDL 与需求文档判断：无需额外字段级规则<br><span style="color:var(--ink-4);">该表的 '+t.length+' 条表维度规则已在左侧目录树展示，可通过「＋ 新增规则」补充字段级规则</span></div>';
    }else{
      h+='<div class="tbl-wrap"><table class="tbl cfg-tbl"><colgroup><col style="width:26%"><col style="width:17%"><col style="width:12%"><col style="width:9%"><col style="width:19%"><col style="width:9%"><col style="width:8%"></colgroup>'
        +'<thead><tr><th>规则名称（AI 生成）</th><th>关联字段</th><th>维度</th><th>失败处理</th><th>阈值</th><th>状态</th><th>操作</th></tr></thead><tbody>';
      f.forEach(function(r,i){
        h+='<tr><td><div class="fname"><b>'+r.name+'</b><span>自动生成 · 来自模板</span></div></td>'
          +'<td style="font-family:var(--mono);font-size:10.5px;color:var(--ink-2);">'+(m.fld[i]||'—')+'</td>'
          +'<td><span class="dimtag">'+r.dim+'</span></td>'
          +'<td><span class="lv '+(r.strong?'lv-s':'lv-w')+'">'+r.lv+'</span></td>'
          +'<td><span style="font-family:var(--mono);font-size:10.5px;">'+r.thr+'</span></td>'
          +'<td><span class="stt ok">已启用</span></td>'
          +'<td><span class="link" onclick="toast(\'编辑规则阈值（示例）\')">编辑</span></td></tr>';
      });
      h+='</tbody></table></div>';
    }
    h+='</div>';
    h+='<div class="ob-dfoot"><span>已启用 <b>'+f.length+'</b> 条字段级规则 · 可编辑阈值与失败处理</span>'
      +'<span style="margin-left:auto;display:flex;gap:12px;"><span class="link" onclick="obRuleOpen()">＋ 新增规则（模板 / 原生 SQL）</span>'
      +'<span class="link" onclick="obAutoGenAsk()">↻ 重新生成规则</span></span></div>';
    box.innerHTML=h;
  }
  function obAutoGen(){
    /* v42 · 上一步时不再重新生成规则（直接展示上一步结果） */
    if(window.OB_SKIPRUN)return;
    var load=document.getElementById('obAutoLoad'),done=document.getElementById('obAutoDone'),lay=document.getElementById('obRuleLayout');
    if(!load||!lay)return;
    load.style.display='';done.style.display='none';lay.style.display='none';
    var _ac0=document.getElementById('obAutoCard');if(_ac0)_ac0.classList.remove('done');
    var sk=document.getElementById('obSkeleton');if(sk)sk.style.display='none';
    var _op2=document.getElementById('op2');if(_op2)_op2.classList.add('loadmode');
    OBCUR=OBRULE_KEYS[0];OBSUB_OPEN={};OBGROUP_OPEN=true;
    obRun('obAutoBar','obAutoTxt',[
      '正在 AI 生成表维度与字段维度规则…',
      '元数据与分区扫描（只读）…',
      '结合 DDL / 需求文档：LLM 推荐表级与字段级规则…',
      '按资产等级生成规则包（强规则阻断 / 弱规则告警）…',
      '规则生成完成：表级 10 条 · 字段级 4 条'],function(){
      load.style.display='none';done.style.display='flex';lay.style.display='flex';
      var _ac=document.getElementById('obAutoCard');if(_ac)_ac.classList.add('done');
      var sk2=document.getElementById('obSkeleton');if(sk2)sk2.style.display='none';
      var _op2b=document.getElementById('op2');if(_op2b)_op2b.classList.remove('loadmode');
      obPkgFilter('t');
      obRuleTree();obRuleDetail();
      toast('AI 已生成 14 条规则（表级 10 · 字段级 4）');
    });
  }
  function obTo(n,skipRun){
    OB=n;
    for(var i=1;i<=OBPN.length;i++){
      var _p=document.getElementById(OBPN[i-1]);
      if(_p){_p.classList.toggle('on',i===OB);_p.style.display='';}
      var st=document.getElementById('os'+i);
      if(st){st.classList.toggle('on',i===OB);st.classList.toggle('done',i<OB);}
    }
    document.getElementById('obHint').textContent='步骤 '+OB+' / '+OBPN.length+' · '+OBLB[OB-1];
    document.getElementById('obPrev').style.visibility=OB===1?'hidden':'visible';
    document.getElementById('obNext').textContent=OBNEXT[OB-1];
    document.getElementById('obNext').disabled=false;
    document.getElementById('obNext').style.opacity='';
    window.OB_SKIPRUN=!!skipRun;
    if(!skipRun){
      if(OB===2)obAutoGen();
      if(OB===3)obTrialRun();
    }
    /* v42 · 上一步直接展示上一步的结果：清掉 loading 骨架与 AI 生成态 */
    if(skipRun||OB!==2&&OB!==3){
      var _sk=document.getElementById('obSkeleton');if(_sk)_sk.style.display='none';
      var _ld=document.getElementById('obAutoLoad');if(_ld)_ld.style.display='none';
      var _dn=document.getElementById('obAutoDone');if(_dn)_dn.style.display='';
      var _p2=document.getElementById('op2');if(_p2)_p2.classList.remove('loadmode');
      var _ly=document.getElementById('obRuleLayout');if(_ly&&OB===2)_ly.style.display='flex';
      var _oc=document.getElementById('obAutoCard');if(_oc)_oc.classList.add('done');
    }
    window.scrollTo(0,0);
  }
  function obGo(d){
    var n=OB+d;
    if(n<1)return;
    /* 步骤 1 → 2：先校验表清单里每张表的 DDL（必填）是否齐全 */
    if(OB===1&&d===1&&typeof pkGuardDdl==='function'&&!pkGuardDdl())return;
    if(OB===OBPN.length&&d===1){
      if(typeof stSettle==='function')stSettle();
      document.getElementById('obHint').textContent='步骤 '+OB+' / '+OBPN.length+' · 规则沉淀与任务配置已提交';
      var _b=document.getElementById('obNext');
      if(_b){_b.textContent='已完成';_b.disabled=true;_b.style.opacity='.6';}
      window.scrollTo(0,0);
      return;
    }
    if(n>OBPN.length)return;
    /* v39 · 上一步直接回到页面：不重跑 AI 生成 / 试跑，不再出现 loading 骨架 */
    obTo(n,d<0);
  }
  function obSettleRun(){
    /* P0-4 真正沉淀到规则列表数据源（10 表级 + 4 字段级），幂等防重复 */
    var added=0;
    if(typeof window.rlAddRule==='function'&&typeof window.rlData==='function'){
      var T=(typeof window.rlKeys==='function')?window.rlKeys().slice(0,10):['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route','dwd_plm_vehicle_model','dwd_plm_vehicle_model','ads_eam_device_status','dim_mdm_supplier','dwm_mdm_store','dwd_wms_inventory','dws_qms_inspection'];
      var exist=window.rlData();
      var hasSed=false;
      Object.keys(exist).forEach(function(k){
        ['t','f'].forEach(function(l){exist[k][l].forEach(function(r){if((r.name||'').indexOf('体检生成 ·')>=0)hasSed=true;});});
      });
      if(hasSed){added=14;}
      else{
        T.forEach(function(k,i){
          if(typeof window.rlAddRule==='function')window.rlAddRule(k,'t',{name:'体检生成 · 表行数监控 #'+(i+1),desc:'一键体检按资产等级生成 · 表级',dim:'完整性',thr:'表行数 > 0',src:'规则模板',strong:true});
        });
        var fk='dim_mdm_supplier';
        for(var j=0;j<4;j++)window.rlAddRule(fk,'f',{name:'体检生成 · 字段校验 #'+(j+1),desc:'一键体检生成 · 字段级',dim:'有效性',thr:'异常行数 = 0',src:'规则模板',strong:false});
        added=14;
      }
    }
    var main=document.getElementById('obSettleMain'),done=document.getElementById('obSettleDone');
    if(!main||!done)return;
    main.style.display='none';done.style.display='';
    CFG_NEW.tbl+=10;CFG_NEW.fld+=4;
    var bt=document.getElementById('cfgNewT');if(bt)bt.textContent='体检新增 '+CFG_NEW.tbl;
    var bf=document.getElementById('cfgNewF');if(bf)bf.textContent='体检新增 '+CFG_NEW.fld;
    document.getElementById('obHint').textContent='步骤 4 / 4 · 已完成沉淀';
    document.getElementById('obNext').textContent='已完成';
    toast('已沉淀 '+added+' 条规则到「规则列表」（表级 +10 · 字段级 +4）');
    window.scrollTo(0,0);
  }
  function pkgTab(el,key){
    document.querySelectorAll('#page-onboard .rp').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
    ['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'].forEach(function(k){
      var pk=document.getElementById('pkg-'+k);
      if(pk)pk.style.display=(k===key)?'':'none';
    });
  }
  function cfgTab(tab,key){
    document.querySelectorAll('#page-tablecfg .tabbar .tab').forEach(function(t){t.classList.remove('on');});
    tab.classList.add('on');
    ['tbl','fld','alert','gap'].forEach(function(k){
      var p=document.getElementById('pane-'+k);
      if(p)p.style.display=(k===key)?'':'none';
    });
  }
  function pickTree(el){
    document.querySelectorAll('#page-tablecfg .tree-it').forEach(function(t){t.classList.remove('on');});
    el.classList.add('on');
    var en=el.querySelector('.ten').textContent.trim();
    toast('已切换到表 '+en+'（示例数据不变）');
  }
  function cfgMode(el,which){
    document.querySelectorAll('#cfgModeBar .ob-tf').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
    var t=document.getElementById('cfgTableWrap'), v=document.getElementById('cfgTplView');
    var tree=document.querySelector('#page-tablecfg .tbl-tree');
    if(which==='table'){
      t.style.display='flex'; v.style.display='none'; tree.style.display='';
      document.getElementById('cfgModeHint').textContent='当前：按表配置 · 在左侧选择数据表后配置其表级 / 字段级规则';
    }else{
      t.style.display='none'; v.style.display='block'; tree.style.display='none';
      document.getElementById('cfgModeHint').textContent='当前：按模板配置 · 选择规则模板并批量套用到多张表';
    }
  }
  function cfgPickTpl(el){
    el.classList.toggle('on');
  }
  function cfgTplFilter(q){
    q=(q||'').toLowerCase();
    document.querySelectorAll('#cfgTplList .tplrow').forEach(function(r){
      var t=(r.textContent||'').toLowerCase();
      r.style.display=(t.indexOf(q)>=0)?'':'none';
    });
  }
  function cfgTplCnt(){
    var n=document.querySelectorAll('#cfgTplTbls input:checked').length;
    var b=document.getElementById('cfgTplCntN'); if(b)b.textContent=n;
  }
  function cfgTplApply(){
    var t=document.querySelectorAll('#cfgTplList .tplrow.on').length;
    var n=document.querySelectorAll('#cfgTplTbls input:checked').length;
    if(!t){toast('请先选择至少一个规则模板');return;}
    if(!n){toast('请先勾选至少一张目标表');return;}
    toast('已套用 '+t+' 个模板到 '+n+' 张表，并生成 '+n+' 个监控任务（示例）');
  }
  var CTX={kind:'table',key:'',cn:''};
  var MTPL=[
    ['非空校验','完整性','空值率 ≤ 0.5%'],
    ['枚举值域校验','有效性','按标准字典'],
    ['格式 - 正则校验','有效性','正则'],
    ['数值范围校验','有效性','区间'],
    ['主键唯一性','唯一性','= 0 重复'],
    ['表行数 - 大于 0','完整性','> 0 行'],
    ['更新及时性 - SLA','及时性','≤ 26h'],
    ['跨表值比对','准确性','不一致率 ≤ 0.5%']
  ];
  var MTMPL_SEL=0, MLV='强';
  function openRule(kind,key,cn,ev){
    if(ev)ev.stopPropagation();
    CTX={kind:kind,key:key,cn:cn};
    MTMPL_SEL=0;MLV='强';
    var sel=document.getElementById('rTable');
    if(sel){
      sel.innerHTML='';
      document.querySelectorAll('#page-tablecfg .tree-it').forEach(function(it){
        var en=it.querySelector('.ten').textContent.trim();
        var cnEl=it.querySelector('.tcn');
        var o=document.createElement('option');
        o.value=en;
        o.textContent=en+(cnEl?' · '+cnEl.textContent.trim():'');
        sel.appendChild(o);
      });
      sel.value='dwd_plm_vehicle_model';
    }
    var box=document.getElementById('mplist');
    box.innerHTML='';
    MTPL.forEach(function(t,i){
      var d=document.createElement('div');
      d.className='mpi'+(i===0?' on':'');
      d.innerHTML='<i style="background:'+DIMC[t[1]]+';"></i>'+t[0]+'<span>'+t[1]+'</span>';
      d.onclick=function(){
        MTMPL_SEL=i;
        box.querySelectorAll('.mpi').forEach(function(x){x.classList.remove('on');});
        d.classList.add('on');
        document.getElementById('rName').value=t[0];
        document.getElementById('rThreshold').value=t[2];
      };
      box.appendChild(d);
    });
    document.getElementById('rName').value=MTPL[0][0];
    document.getElementById('rThreshold').value=MTPL[0][2];
    document.getElementById('rWindow').value=kind==='table'?'当日分区':'最近 1 天';
    document.querySelectorAll('#ruleModal .pchip').forEach(function(c,i){c.classList.toggle('on',i===0);});
    var tblSel=document.getElementById('rTable');
    document.getElementById('mHint').textContent=kind==='table'
      ?('将添加到「'+(tblSel?tblSel.value:'当前表')+'」的表级规则')
      :('将添加到「'+(tblSel?tblSel.value:'当前表')+'」字段「'+cn+'」的规则列表');
    document.getElementById('ruleModal').classList.add('show');
  }
  function closeRule(){document.getElementById('ruleModal').classList.remove('show');}
  function onRuleTblChange(){
    var sel=document.getElementById('rTable');
    if(!CTX||CTX.kind!=='table')return;
    document.getElementById('mHint').textContent='将添加到「'+sel.value+'」的表级规则';
  }
  function pickLv(el,lv){
    MLV=lv;
    el.parentNode.querySelectorAll('.pchip').forEach(function(c){c.classList.remove('on');});
    el.classList.add('on');
  }
  function submitRule(){
    var name=document.getElementById('rName').value.trim()||'未命名规则';
    var th=document.getElementById('rThreshold').value.trim();
    var t=MTPL[MTMPL_SEL];
    var tblSel=document.getElementById('rTable');
    var tblName=tblSel?tblSel.value:'dwd_plm_vehicle_model';
    if(CTX.kind==='table'){
      var tb=document.querySelector('#pane-tbl tbody');
      var tr=document.createElement('tr');
      tr.innerHTML='<td><div class="fname"><b>'+name+'</b><span>custom_rule</span></div></td>'
        +'<td><span class="dimtag" data-d="'+t[1]+'">'+t[1]+'</span></td>'
        +'<td><span class="lv lv-'+(MLV==='强'?'s':'w')+'">'+MLV+'</span></td>'
        +'<td><span style="font-family:var(--mono);font-size:11px;">'+th+'</span></td>'
        +'<td><span style="font-size:11px;color:var(--ink-3);">当日分区</span></td>'
        +'<td><span style="font-size:11px;color:var(--ink-3);">每日 06:10</span></td>'
        +'<td><span class="toggle" onclick="this.classList.toggle(\'off\')"></span></td>'
        +'<td><span class="link" onclick="toast(\'编辑规则（示例）\')">编辑</span></td>';
      tb.appendChild(tr);
      toast('已为表 '+tblName+' 新建表级规则「'+name+'」（示例）');
    }else{
      var line=document.getElementById('rules-'+CTX.key);
      if(line){
        var miss=line.querySelector('.rc.miss');if(miss)miss.remove();
        var sp=document.createElement('span');
        sp.className='rc';
        sp.innerHTML='<i style="background:'+DIMC[t[1]]+';"></i>'+name.replace('校验','')+' <b>'+th+'</b><em class="lv-mini">'+MLV+'</em>';
        line.appendChild(sp);
        var row=line.closest('tr');
        var dims=(row.getAttribute('data-dims')||'').split(' ').filter(Boolean);
        if(dims.indexOf(t[1])<0)dims.push(t[1]);
        row.setAttribute('data-dims',dims.join(' '));
        var order=['完整性','有效性','及时性','唯一性','准确性','一致性'];
        row.querySelectorAll('.cover-dots i').forEach(function(dt,i){if(dims.indexOf(order[i])>=0)dt.classList.add('on');});
      }
      toast('已为表 '+tblName+' 的字段 '+CTX.key+' 新建规则「'+name+'」（示例）');
    }
    closeRule();
  }
  function pickDim(el){
    document.querySelectorAll('#page-templates .tpl-side .dim-it').forEach(function(d){d.classList.remove('on');});
    el.classList.add('on');
    var d=el.getAttribute('data-dim');
    document.getElementById('dimNow').textContent='当前维度：'+d;
    var n=0;
    document.querySelectorAll('#page-templates .tpl-tbl tbody tr').forEach(function(tr){
      var ok=(d==='全部'||tr.getAttribute('data-dim')===d);
      tr.style.display=ok?'':'none';
      if(ok)n++;
    });
  }
  function tplTab(tab,which){
    document.querySelectorAll('#page-templates .tabbar .tab').forEach(function(t){t.classList.remove('on');});
    tab.classList.add('on');
    document.getElementById('paneSys').style.display=which==='sys'?'':'none';
    document.getElementById('paneCus').style.display=which==='cus'?'':'none';
  }
    /* ---------- 标准库：页签与分类 ---------- */
  function stdTab(th,key){
    document.querySelectorAll('#page-standards .tabbar .tab').forEach(function(t){t.classList.remove('on');});
    th.classList.add('on');
    document.getElementById('paneStdDE').style.display=key==='de'?'':'none';
    document.getElementById('paneStdCS').style.display=key==='cs'?'':'none';
    document.getElementById('paneStdReg').style.display=key==='reg'?'':'none';
    document.getElementById('paneStdApi').style.display=key==='api'?'':'none';
    var cn=document.getElementById('stdCatNow'); if(cn) cn.style.display=key==='de'?'':'none';
  }
  function pickStdCat(el){
    document.querySelectorAll('#page-standards .tpl-side .dim-it[data-scat]').forEach(function(d){d.classList.remove('on');});
    el.classList.add('on');
    var cat=el.getAttribute('data-scat');
    document.getElementById('stdCatNow').textContent='当前分类：'+cat;
    document.querySelectorAll('#stdDEBody tr').forEach(function(tr){
      tr.style.display=(cat==='全部'||tr.getAttribute('data-cat')===cat)?'':'none';
    });
  }
(function(){
    /* v8.0 目录：二级项 → 原型页面。未展开项按其版本与功能编号给出说明 */
    var map={'一键体检':'onboard','体检档案':'checkup','通用规则配置':'tablecfg','业务规则配置':'templatecfg','规则模板与分组':'templates','标准定义':'standards','标准服务':'stdsvc2','告警列表':'alerts','监控任务管理':'monitor','工单列表':'ticket','表质量档案':'list'};
    var meta={'质量总览':'V3 · A32','我的待办':'V3 · A33','快捷入口':'V3 · A34','体检历史':'V1 · A08-A09','监控任务管理':'V2 · A22-A23','监控执行记录':'V2 · A24','告警任务配置':'V2 · A25','飞书巡检订阅':'V2 · A29-A30','规则试跑':'V2 · A20','引用关系与变更历史':'V2 · A21/A31','标准清单':'V3.5 · A41','标准服务':'V3.5 · A42','告警统计':'V2 · A27','通知与接收人配置':'V2 · A28','工单列表 / 我的工单':'V3 · A35-A36','工单看板':'V3 · A37','复验记录':'V3 · A38','档案趋势与对比':'V1 · A13-A14','问题记录':'V1 · A15-A16'};
    document.querySelectorAll('.nav-sub .nav-item, .nav-foot .nav-item').forEach(function(it){
      var t=it.textContent.replace(/[0-9]+$/,'').replace(/V[\d.]+$/,'').trim();
      it.style.cursor='pointer';
      it.onclick=function(){
        var pg=map[t];
        if(pg&&document.getElementById('page-'+pg)){showPage(pg);}
        else{toast('「'+t+'」'+(meta[t]||'待建设')+' · 原型本次未展开');}
      };
    });
    /* 左上角 logo 回到工作台 */
    document.querySelectorAll('.logo-area').forEach(function(l){
      l.style.cursor='pointer';
      l.onclick=function(){showPage('list');};
    });
  })();
  function showPage(id){
    document.querySelectorAll('.page').forEach(function(p){p.classList.remove('active');});
    var el=document.getElementById('page-'+id);
    if(el) el.classList.add('active');
    if(id==='checkup'&&typeof window.ckEnter==='function') window.ckEnter();
    if(id==='detail'&&typeof window.dgEnterDetail==='function') window.dgEnterDetail();
    window.scrollTo(0,0);
    try{history.replaceState(null,'','#'+id);}catch(e){}
  }
  function fitStage(){
    var st=document.getElementById('loginStage');
    if(!st) return;
    var s=Math.min(1,(window.innerWidth-48)/980,(window.innerHeight-48)/540);
    st.style.transform='scale('+s+')';
  }
  window.addEventListener('resize',fitStage); fitStage();

  /* ---------- Toast ---------- */
  var toastT=null;
  function toast(msg){
    var t=document.getElementById('toast');
    if(!t){t=document.createElement('div');t.id='toast';document.body.appendChild(t);}
    /* P1 假交互收敛：演示/示例类提示统一加醒目前缀，避免与真实操作混淆 */
    var s=String(msg);
    if(/示例|演示|未接入|原型未展开|待建设|暂不展开|模拟/.test(s))s='［演示］'+s;
    t.textContent=s;t.classList.add('show');
    clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show');},2200);
  }

  /* ===== v95 · 标准化弹窗组件 API（图1规范） ===== */
  function dgConfirm(o){
    o=o||{};
    var mask=document.getElementById('dgdMask');
    if(!mask){
      mask=document.createElement('div'); mask.id='dgdMask'; mask.className='dgd-mask';
      mask.innerHTML='<div class="dgd">'
        +'<div class="dgd-hd"><span class="t" id="dgdTitle"></span><span class="x" id="dgdX" title="\u5173\u95ed">\u00d7</span></div>'
        +'<div class="dgd-bd" id="dgdBody"></div>'
        +'<div class="dgd-ft"><button class="dgd-btn ok" id="dgdOk"></button><button class="dgd-btn cancel" id="dgdCancel"></button></div>'
        +'</div>';
      document.body.appendChild(mask);
      mask.addEventListener('click',function(e){ if(e.target===mask) dgConfirmClose(); });
      document.getElementById('dgdX').onclick=function(){ dgConfirmClose(); };
    }
    var tone=o.tone||'warn';
    document.getElementById('dgdTitle').textContent=o.title||'\u63d0\u793a';
    var body=document.getElementById('dgdBody');
    if(o.html){ body.innerHTML=o.html; }
    else{
      var icoMap={warn:'!',danger:'!',info:'i',success:'\u2713'};
      body.innerHTML='<div class="dgd-msg"><span class="dgd-ico '+tone+'">'+(icoMap[tone]||'!')+'</span><span class="dgd-desc" id="dgdDesc"></span></div>';
      document.getElementById('dgdDesc').textContent=o.desc||'';
    }
    var cb=document.getElementById('dgdCancel'), ok=document.getElementById('dgdOk');
    var hasCancel=o.cancelText!==null&&o.cancelText!=='';
    cb.style.display=hasCancel?'':'none'; cb.textContent=o.cancelText||'\u53d6\u6d88';
    ok.textContent=o.okText||'\u786e\u5b9a';
    ok.className='dgd-btn ok'+(tone==='danger'?' danger':'');
    cb.onclick=function(){ dgConfirmClose(); if(o.onCancel)o.onCancel(); };
    ok.onclick=function(){ dgConfirmClose(); if(o.onOk)o.onOk(); };
    mask.classList.add('on');
  }
  function dgConfirmClose(){ var m=document.getElementById('dgdMask'); if(m)m.classList.remove('on'); }
  /* v95 通用内容弹窗：中间可放表单/操作区，结构与 dgConfirm 一致 */
  function dgModal(o){
    o=o||{};
    dgConfirm({title:o.title||'\u63d0\u793a',html:o.body||'',tone:o.tone||'info',
      okText:o.okText||'\u786e\u5b9a',cancelText:o.cancelText===undefined?'\u53d6\u6d88':o.cancelText,
      onOk:o.onOk,onCancel:o.onCancel});
  }
  var dgtT=null;
  var DGT_META={
    info:{label:'提醒',icon:'i'},
    success:{label:'成功',icon:'✓'},
    warn:{label:'警示',icon:'!'},
    error:{label:'阻止',icon:'×'}
  };
  function dgToast(msg,o){
    o=o||{};
    var type=o.type||'info';
    var meta=DGT_META[type]||DGT_META.info;
    var t=document.getElementById('dgtStd');
    if(!t){ t=document.createElement('div'); t.id='dgtStd'; t.className='dgt';
      t.innerHTML='<span class="dg-ic"></span><span class="dg-bd"><b class="dg-lb"></b><span class="txt"></span></span><span class="dg-cl" title="关闭">×</span>';
      t.querySelector('.dg-cl').onclick=function(){ t.classList.remove('on'); };
      document.body.appendChild(t); }
    t.className='dgt '+type;
    t.querySelector('.dg-ic').textContent=meta.icon;
    t.querySelector('.dg-lb').textContent=o.label||meta.label;
    t.querySelector('.txt').textContent=msg||'';
    t.classList.add('on');
    clearTimeout(dgtT); dgtT=setTimeout(function(){ t.classList.remove('on'); }, o.duration||3200);
  }

  /* ===== v97 · 对外服务接口（原型）：Tab 切换 / AppKey / 在线调试 ===== */
  function rlApiTab(th,key){
    document.querySelectorAll('#page-rulelist .svc-tabbar .tab').forEach(function(t){t.classList.remove('on');});
    th.classList.add('on');
    document.getElementById('paneRuleList').style.display=key==='list'?'':'none';
    document.getElementById('paneRuleApi').style.display=key==='api'?'':'none';
  }
  function svcCopyKey(id){
    var el=document.getElementById(id); if(!el) return;
    try{ navigator.clipboard.writeText(el.textContent.replace(/•/g,'')); }catch(e){}
    dgToast('AppKey 已复制',{type:'success'});
  }
  function svcRotate(id){
    dgConfirm({tone:'warn',title:'轮换 AppKey',desc:'轮换后旧 Key 立即失效，请确认调用方已更新。是否继续？',okText:'确认轮换',cancelText:'取消',onOk:function(){
      var el=document.getElementById(id); if(el) el.textContent='dg_live_'+Math.random().toString(16).slice(2,10)+'••••'+Math.random().toString(16).slice(2,6);
      dgToast('AppKey 已轮换',{type:'success'});
    }});
  }
  var SVC_APIS={
    std_de:{m:'GET',path:'/data-elements',qs:'code=de_gender_code',body:'{"code":"de_gender_code"}',
      p:[['code','query','是','数据元编码，如 de_gender_code']]},
    std_cs:{m:'GET',path:'/code-sets/cs_gb22611/items',qs:'',body:'{"code":"cs_gb22611"}',
      p:[['{code}','path','是','代码集编码，如 cs_gb22611'],['page','query','否','分页页码，默认 1']]},
    std_field:{m:'GET',path:'/fields/gender_code/standard',qs:'',body:'{"field":"gender_code"}',
      p:[['{field}','path','是','字段英文名，如 gender_code']]},
    std_reg:{m:'GET',path:'/registries',qs:'type=GB',body:'{"type":"GB"}',
      p:[['type','query','否','标准类型过滤：GB / GA / Q，留空为全部']]}
  };
  /* ===== v124 · 质量服务：接口清单（卡片式）+ 新增/编辑/删除，localStorage 持久化 ===== */
  var SVC_API_KEY='dg_svc_api_v124';
  var SVC_API_DEFAULT=[
    {id:'std_de',m:'GET',path:'/data-elements',desc:'数据元查询：按编码 / 分类 / 名称检索，返回类型、值域、约束与来源标准。',meta:'数据 86 条',on:true,builtin:true},
    {id:'std_cs',m:'GET',path:'/code-sets/{code}/items',desc:'代码集值域：返回代码值 → 代码名称映射，供业务系统做枚举翻译。',meta:'代码集 31 个',on:true,builtin:true},
    {id:'std_field',m:'GET',path:'/fields/{field}/standard',desc:'字段反查挂接标准：返回字段对应的数据元与引用稽核通过率。',meta:'已挂接字段 1,024',on:true,builtin:true},
    {id:'std_reg',m:'GET',path:'/registries',desc:'标准登记清单：返回 GB / GA / Q 标准的编号、类型与实施日期。',meta:'标准 7 条 · 已发布 6',on:true,builtin:true}
  ];
  function svcApiList(){
    try{
      var raw=localStorage.getItem(SVC_API_KEY);
      if(raw){var a=JSON.parse(raw);if(Array.isArray(a)&&a.length)return a;}
    }catch(e){}
    return SVC_API_DEFAULT.map(function(x){return Object.assign({},x);});
  }
  function svcApiSave(list){try{localStorage.setItem(SVC_API_KEY,JSON.stringify(list));}catch(e){} }
  function escS(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function svcRegDbg(api){
    if(!SVC_APIS[api.id]) SVC_APIS[api.id]={m:api.m,path:api.path,qs:'',body:'{}',p:[['—','—','—','新增接口，返回为原型模拟数据']]};
    var sel=document.getElementById('stdTestApi');
    if(sel){
      var opt=sel.querySelector('option[value="'+api.id+'"]');
      if(!opt){opt=document.createElement('option');opt.value=api.id;sel.appendChild(opt);}
      opt.textContent=api.m+' '+api.path+'　'+api.desc.slice(0,14);
    }
  }
  function svcRenderApiCards(){
    var grid=document.getElementById('svcApiGrid');if(!grid)return;
    var list=svcApiList();
    grid.innerHTML=list.map(function(a,i){
      return '<div class="svc-card">'
        +'<div class="top"><span class="m '+a.m.toLowerCase()+'">'+escS(a.m)+'</span><span class="path">'+escS(a.path)+'</span>'
        +'<span class="badge '+(a.on?'on':'off')+'">'+(a.on?'已启用':'已停用')+'</span></div>'
        +'<div class="desc">'+escS(a.desc)+'</div>'
        +'<div class="meta">'+escS(a.meta||'—')+'</div>'
        +'<div class="foot"><button class="svc-mini solid" onclick="svcTry(\''+escS(a.id)+'\')">调试</button>'
        +'<button class="svc-mini" onclick="svcSvcSample(\''+i+'\')">返回示例</button>'
        +'<span class="ops"><span class="link" onclick="svcAddApi('+i+')">编辑</span>'
        +'<span class="link" onclick="svcDelApi('+i+')">删除</span></span></div></div>';
    }).join('');
    var cnt=document.getElementById('svcApiCnt');
    if(cnt)cnt.textContent='共 '+list.length+' 个 · AppKey 鉴权 · 点击卡片下方可调试';
    list.forEach(svcRegDbg);
  }
  function svcSvcSample(i){
    var a=svcApiList()[i];if(!a)return;
    var key=document.getElementById('stdAppKey');
    var k=key?key.textContent.trim():'dg_live_••••';
    var sample='curl -X '+a.m+' "https://api.dataguard.local/v1/standards'+a.path+'"'+String.fromCharCode(92)+'n  -H "X-AppKey: '+k+'"';
    dgModal({title:'返回示例 · '+a.path,body:'<div class="svc-form-tip" style="margin:0 0 10px;">接入样例（AppKey 走 Header 鉴权，复制即可接入）</div><pre style="background:#F7F9FB;border:1px solid var(--line);border-radius:8px;padding:12px;font-size:11px;white-space:pre-wrap;word-break:break-all;">'+escS(sample)+'</pre>',okText:'知道了',cancelText:null});
  }
  function svcAddApi(i){
    var list=svcApiList(),edit=(i!==undefined&&i!==null&&list[i])?list[i]:null;
    var body=''
      +'<div class="svc-form-row"><label>接口名称</label><input id="svcFName" placeholder="如：标准版本查询" value="'+escS(edit?(edit.name||''):'')+'"></div>'
      +'<div class="svc-form-row"><label>请求方法</label><select id="svcFMethod"><option '+(edit&&edit.m==='GET'?'selected':'')+'>GET</option><option '+(edit&&edit.m==='POST'?'selected':'')+'>POST</option><option '+(edit&&edit.m==='PUT'?'selected':'')+'>PUT</option><option '+(edit&&edit.m==='DELETE'?'selected':'')+'>DELETE</option></select></div>'
      +'<div class="svc-form-row"><label>接口路径</label><input id="svcFPath" placeholder="/versions/{code}" value="'+escS(edit?edit.path:'')+'"></div>'
      +'<div class="svc-form-row"><label>接口说明</label><textarea id="svcFDesc" placeholder="简要描述接口用途与返回内容">'+escS(edit?edit.desc:'')+'</textarea></div>'
      +'<div class="svc-form-row"><label>数据规模</label><input id="svcFMeta" placeholder="如：标准 12 条" value="'+escS(edit?(edit.meta||''):'')+'"></div>'
      +'<div class="svc-form-row"><label>鉴权方式</label><select id="svcFAuth"><option>AppKey</option><option>OAuth2</option><option>无鉴权</option></select></div>'
      +'<div class="svc-form-row"><label>状态</label><select id="svcFOn"><option value="1" '+(edit&&!edit.on?'':'selected')+'>已启用</option><option value="0" '+(edit&&!edit.on?'selected':'')+'>已停用</option></select></div>'
      +'<div class="svc-form-tip">新增接口为原型演示，提交后进入接口清单并持久化到本机；调试返回为模拟数据。</div>';
    dgModal({title:edit?'编辑接口':'新增接口',body:body,okText:edit?'保存修改':'确认新增',cancelText:'取消',onOk:function(){
      var path=document.getElementById('svcFPath').value.trim();
      var name=document.getElementById('svcFName').value.trim();
      if(!path||path.charAt(0)!=='/'){dgToast('接口路径需以 / 开头',{type:'error'});return;}
      var m=document.getElementById('svcFMethod').value;
      var desc=document.getElementById('svcFDesc').value.trim()||name||'（暂无说明）';
      var meta=document.getElementById('svcFMeta').value.trim()||'自定义接口';
      var on=document.getElementById('svcFOn').value==='1';
      var item={id:edit?edit.id:('custom_'+Date.now()),name:name,m:m,path:path,desc:desc,meta:meta,on:on,builtin:false};
      if(edit){list[i]=item;}else{list.push(item);}
      svcApiSave(list);svcRenderApiCards();
      dgToast(edit?'接口已更新':'接口已新增（演示）',{type:'success'});
    }});
  }
  function svcDelApi(i){
    var list=svcApiList(),a=list[i];if(!a)return;
    dgConfirm({tone:'danger',title:'删除接口',desc:'确认删除「'+a.path+'」？删除后将从接口清单移除。',okText:'确认删除',cancelText:'取消',onOk:function(){
      list.splice(i,1);svcApiSave(list);svcRenderApiCards();dgToast('接口已删除',{type:'success'});
    }});
  }
  /* ===== 质量服务V2 · 接口服务（左目录/右卡片）+ 接口详情（四Tab） ===== */
  var S2_CATS=[
    {id:'all',name:'全部接口',ico:'▦'},
    {id:'de',name:'数据元服务',ico:'◈',match:['/data-elements']},
    {id:'cs',name:'代码集服务',ico:'◫',match:['/code-sets']},
    {id:'field',name:'字段标准服务',ico:'◇',match:['/fields']},
    {id:'reg',name:'标准登记服务',ico:'▤',match:['/registries']},
    {id:'other',name:'其它接口',ico:'◦'}
  ];
  var S2_CAT='all', S2_CUR=null, S2_Q='';
  function s2CatOf(a){
    var p=a.path||'';
    for(var i=1;i<S2_CATS.length-1;i++){var c=S2_CATS[i];if(c.match&&c.match.some(function(m){return p.indexOf(m)===0;}))return c.id;}
    return 'other';
  }
  function svc2Tab(th,key){
    document.querySelectorAll('#page-stdsvc2 #svc2List .tabbar .tab').forEach(function(t){t.classList.remove('on');});
    th.classList.add('on');
    document.getElementById('paneS2Api').style.display=key==='api'?'':'none';
    document.getElementById('paneS2Mcp').style.display=key==='mcp'?'':'none';
    document.getElementById('svc2CatNow').style.display=key==='api'?'':'none';
    var se=document.querySelector('#svc2List .tabbar .svc2-search');if(se)se.style.display=key==='api'?'':'none';
  }
  function svc2RenderCats(){
    var box=document.getElementById('svc2Cats');if(!box)return;
    var list=svcApiList();
    box.innerHTML=S2_CATS.map(function(c){
      var n=c.id==='all'?list.length:list.filter(function(a){return s2CatOf(a)===c.id;}).length;
      return '<div class="svc2-cat'+(S2_CAT===c.id?' on':'')+'" onclick="svc2PickCat(\''+c.id+'\')"><span class="ico">'+c.ico+'</span><span>'+c.name+'</span><b>'+n+'</b></div>';
    }).join('');
  }
  function svc2PickCat(id){S2_CAT=id;svc2RenderCats();svc2RenderCards();
    var c=S2_CATS.filter(function(x){return x.id===id;})[0];
    var el=document.getElementById('svc2CatNow');if(el&&c)el.textContent='当前分类：'+c.name;
  }
  function svc2RenderCards(){
    var grid=document.getElementById('svc2ApiGrid');if(!grid)return;
    var list=svcApiList().filter(function(a){return S2_CAT==='all'||s2CatOf(a)===S2_CAT;});
    if(S2_Q){var q=S2_Q.toLowerCase();list=list.filter(function(a){return [a.m,a.path,a.desc,a.meta].join(' ').toLowerCase().indexOf(q)>=0;});}
    grid.innerHTML=list.length?list.map(function(a){
      var idx=svcApiList().indexOf(a);
      return '<div class="svc-card" style="cursor:pointer;" onclick="svc2OpenDetail(\''+escS(a.id)+'\')">'
        +'<div class="top"><span class="m '+a.m.toLowerCase()+'">'+escS(a.m)+'</span><span class="path">'+escS(a.path)+'</span>'
        +'<span class="badge '+(a.on?'on':'off')+'">'+(a.on?'已启用':'已停用')+'</span></div>'
        +'<div class="desc">'+escS(a.desc)+'</div>'
        +'<div class="meta">'+escS(a.meta||'—')+'</div>'
        +'<div class="foot"><button class="svc-mini solid" onclick="event.stopPropagation();svc2OpenDetail(\''+escS(a.id)+'\',\'try\')">调试</button>'
        +'<button class="svc-mini" onclick="event.stopPropagation();svc2OpenDetail(\''+escS(a.id)+'\',\'call\')">一键调用</button>'
        +'<span class="ops"><span class="link" onclick="event.stopPropagation();svc2OpenDetail(\''+escS(a.id)+'\')">详情</span></span></div></div>';
    }).join(''):'<div style="grid-column:1/-1;color:var(--ink-4);font-size:12px;padding:24px;text-align:center;background:#fff;border:1px dashed var(--line);border-radius:8px;">'+(S2_Q?'未找到匹配「'+escS(S2_Q)+'」的接口':'该分类下暂无接口')+'</div>';
    var cnt=document.getElementById('svc2ApiCnt');if(cnt)cnt.textContent=(S2_Q?'命中 '+list.length+' 个 · 搜索「'+S2_Q+'」':'共 '+list.length+' 个 · AppKey 鉴权 · 点击接口查看详情');
  }
  function svc2OnSearch(v){
    S2_Q=String(v||'').trim();
    var x=document.getElementById('svc2SearchX');if(x)x.style.display=S2_Q?'':'none';
    svc2RenderCards();
  }
  function svc2ClearSearch(){
    S2_Q='';
    var inp=document.getElementById('svc2Search');if(inp)inp.value='';
    var x=document.getElementById('svc2SearchX');if(x)x.style.display='none';
    svc2RenderCards();
  }
  function svc2Init(){svc2RenderCats();svc2RenderCards();}
  function svc2Enter(){svc2RenderCats();svc2RenderCards();}
  function svc2OpenDetail(id,tab){
    var a=svcApiList().filter(function(x){return x.id===id;})[0];if(!a)return;
    S2_CUR=a;
    svcRegDbg(a);
    document.getElementById('svc2List').style.display='none';
    document.getElementById('svc2Detail').style.display='';
    document.getElementById('svc2DetailCrumb').textContent=a.path;
    var m=document.getElementById('svc2dM');m.textContent=a.m;m.className='m';
    document.getElementById('svc2dPath').textContent=a.path;
    var bd=document.getElementById('svc2dBadge');bd.textContent=a.on?'已启用':'已停用';bd.className='badge '+(a.on?'on':'off');
    document.getElementById('svc2dDesc').textContent=a.desc||'—';
    var d=(SVC_APIS[a.id]||{}), ps=(d.p||[['—','—','—','新增接口，返回为原型模拟数据']]);
    document.getElementById('svc2ParamCnt').textContent='共 '+ps.length+' 个参数 · '+a.m+' '+a.path;
    document.getElementById('svc2ParamBody').innerHTML=ps.map(function(r){return '<tr><td class="k">'+escS(r[0])+'</td><td>'+escS(r[1])+'</td><td>'+escS(r[2])+'</td><td>'+escS(r[3])+'</td></tr>';}).join('');
    document.getElementById('svc2dStats').innerHTML=
      '<div class="svc2-stat"><div class="l">请求方法</div><div class="v">'+escS(a.m)+'</div></div>'
      +'<div class="svc2-stat"><div class="l">数据规模</div><div class="v">'+escS(a.meta||'—')+'</div></div>'
      +'<div class="svc2-stat"><div class="l">鉴权方式</div><div class="v">AppKey</div></div>'
      +'<div class="svc2-stat"><div class="l">接口状态</div><div class="v">'+(a.on?'已启用':'已停用')+'</div></div>';
    var doc=document.getElementById('svc2Doc');
    doc.innerHTML='<h4>接口概述</h4><p>'+escS(a.desc||'—')+'</p>'
      +'<h4 style="margin-top:14px;">基本信息</h4><ul><li>请求方式：<code>'+escS(a.m)+'</code></li><li>接口路径：<code>'+escS(a.path)+'</code></li><li>鉴权方式：<code>AppKey（Header）</code></li><li>数据规模：<code>'+escS(a.meta||'—')+'</code></li></ul>'
      +'<h4 style="margin-top:14px;">返回结构</h4><p>统一返回 <code>code</code>、<code>msg</code>、<code>data</code> 三个字段；<code>code=0</code> 表示成功。</p>';
    document.getElementById('svc2TryM').textContent=a.m;
    document.getElementById('svc2TryPath').textContent=a.path;
    document.getElementById('svc2TryIn').value=(d&&d.body)||'{}';
    document.getElementById('svc2TryOut').textContent='// 点击「发送请求」查看模拟响应';
    document.getElementById('svc2CallM').textContent=a.m;
    document.getElementById('svc2CallM').className='m '+a.m.toLowerCase();
    document.getElementById('svc2CallPath').textContent=a.path;
    var cr=document.getElementById('svc2CallResult');if(cr)cr.textContent='// 点击「发起调用」查看模拟返回结果';
    var st=document.getElementById('svc2CallStatus');if(st)st.textContent='尚未调用';
    var tm=document.getElementById('svc2TryMeta');if(tm)tm.textContent='等待发送请求';
    var cb=document.getElementById('svc2CallBody');if(cb)cb.textContent=(d&&d.body)||'{}';
    var m2=document.getElementById('svc2CallMeta2');if(m2){m2.style.display='none';m2.innerHTML='';}
    var sc=document.getElementById('svc2CallScene');if(sc)sc.value='success';
    S2_CALLLOG=[];
    var lg=document.getElementById('svc2CallLog');if(lg)lg.innerHTML='<tr><td colspan="4" style="text-align:center;color:var(--ink-4);">暂无调用记录，点击「发起调用」试试</td></tr>';
    document.getElementById('svc2TryOut').textContent='// 点击「发送请求」查看模拟响应';
    S2_LANG='curl';
    var langs=document.querySelectorAll('#dpaneTry .svc2-langs span');
    for(var li=0;li<langs.length;li++)langs[li].classList.toggle('on',langs[li].getAttribute('data-lang')==='curl');
    svc2BuildSample();
    svc2DTab(document.getElementById(tab==='try'?'dtabTry':tab==='call'?'dtabCall':'dtabP'),tab==='try'?'try':tab==='call'?'call':'p');
  }
  function svc2Back(){
    document.getElementById('svc2Detail').style.display='none';
    document.getElementById('svc2List').style.display='';
    S2_CUR=null;
  }
  function svc2DTab(th,key){
    document.querySelectorAll('#page-stdsvc2 .svc2-detail-tabs .tab').forEach(function(t){t.classList.remove('on');});
    th.classList.add('on');
    var PM={p:'dpaneP',doc:'dpaneDoc',try:'dpaneTry',call:'dpaneCall',calldata:'dpaneCallData'};Object.keys(PM).forEach(function(k){var el=document.getElementById(PM[k]);if(el)el.style.display=k===key?'':'none';});
  }
  var S2_CALLLOG=[];
  function svc2Rid(){
    var s='ABCDEFGHJKLMNPQRSTUVWXYZ123456789',r='';
    for(var i=0;i<10;i++)r+=s.charAt(Math.floor(Math.random()*s.length));
    return 'req_'+r;
  }
  function svc2TrySend(){
    if(!S2_CUR)return;
    var out=document.getElementById('svc2TryOut');
    var scene=S2_CUR.id;
    var sel=document.getElementById('svc2CallScene'), mode=sel?sel.value:'success';
    var http=200, ok=true, resp;
    if(mode==='401'){http=401;ok=false;resp={code:401,msg:'AppKey 鉴权失败：无效或已过期的 Key',requestId:svc2Rid()};}
    else if(mode==='429'){http=429;ok=false;resp={code:429,msg:'请求过于频繁，请稍后重试（限流 100 次/分钟）',requestId:svc2Rid(),retryAfter:30};}
    else if(mode==='400'){http=400;ok=false;resp={code:400,msg:'参数错误：缺少必填字段 code',requestId:svc2Rid(),field:'code'};}
    else if(scene==='std_de') resp={code:0,msg:'ok',total:1,data:[{code:'de_gender_code',name:'性别代码',category:'人员类',type:'字符 C(1) · 代码集',domain:'0 未知 / 1 男 / 2 女 / 9 未说明',constraint:'强制',source:'GB/T 2261.1',linkedFields:27}]};
    else if(scene==='std_cs') resp={code:0,msg:'ok',codeSet:'cs_gender',items:[{value:'0',name:'未知'},{value:'1',name:'男'},{value:'2',name:'女'},{value:'9',name:'未说明'}]};
    else if(scene==='std_field') resp={code:0,msg:'ok',field:'gender_code',standard:{code:'de_gender_code',name:'性别代码',source:'GB/T 2261.1'},checkPass:'100.0%'};
    else if(scene==='std_reg') resp={code:0,msg:'ok',total:7,data:[{no:'GB/T 2261.1-2003',name:'人的性别代码',type:'国家标准',status:'已发布'}]};
    else resp={code:0,msg:'ok（模拟响应）',path:S2_CUR.path,data:[{code:'demo_001',name:'示例记录',status:'normal'}]};
    if(ok&&!resp.requestId)resp.requestId=svc2Rid();
    var txt=JSON.stringify(resp,null,2);
    out.textContent=txt;
    var pd=document.getElementById('svc2RespDoc');if(pd)pd.textContent=txt;
    var cr=document.getElementById('svc2CallResult');if(cr)cr.textContent=txt;
    var ms=18+Math.floor(Math.random()*19);
    var tm=document.getElementById('svc2TryMeta');if(tm)tm.textContent=http+' · '+ms+' ms · 模拟返回';
    var st=document.getElementById('svc2CallStatus');if(st)st.textContent=(ok?'成功':'失败')+' · '+http+' · '+ms+' ms';
    var m2=document.getElementById('svc2CallMeta2');
    if(m2){m2.style.display='';m2.innerHTML='<span>状态码 <b class="'+(ok?'ok':'err')+'">'+http+'</b></span><span>耗时 <b>'+ms+' ms</b></span><span>RequestId <code>'+escS(resp.requestId||'-')+'</code></span>';}
    var now=new Date(),pad=function(n){return n<10?'0'+n:''+n;};
    var ts=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate())+' '+pad(now.getHours())+':'+pad(now.getMinutes());
    var entry={ts:ts,m:S2_CUR.m,path:S2_CUR.path,http:http,ok:ok,ms:ms,body:(document.getElementById('svc2CallBody')||{}).textContent||'{}',txt:txt,meta:m2?m2.innerHTML:''};
    S2_CALLLOG.push(entry);
    var idx=S2_CALLLOG.length-1;
    var lg=document.getElementById('svc2CallLog');
    if(lg){
      var row='<tr class="svc2-logrow" onclick="svc2ReplayLog('+idx+')" title="点击回填本次调用"><td class="k">'+ts+'</td><td>'+escS(entry.m)+' '+escS(entry.path)+'</td><td><span class="badge '+(ok?'on':'off')+'">'+(ok?'成功':'失败 '+http)+'</span></td><td class="k">'+ms+' ms</td></tr>';
      lg.innerHTML=lg.innerHTML.indexOf('暂无调用记录')>=0?row:row+lg.innerHTML;
    }
    dgToast(ok?'模拟调用成功':'模拟调用返回 '+http,{type:ok?'success':'warn'});
  }
  function svc2ReplayLog(i){
    var g=S2_CALLLOG[i];if(!g)return;
    var cb=document.getElementById('svc2CallBody');if(cb)cb.textContent=g.body;
    var cr=document.getElementById('svc2CallResult');if(cr)cr.textContent=g.txt;
    var st=document.getElementById('svc2CallStatus');if(st)st.textContent='已回填 · '+g.ts+' · '+(g.ok?'成功':'失败 '+g.http);
    var m2=document.getElementById('svc2CallMeta2');if(m2){m2.style.display='';m2.innerHTML=g.meta;}
    var sel=document.getElementById('svc2CallScene');if(sel)sel.value=g.ok?'success':String(g.http);
    document.querySelectorAll('#svc2CallLog .svc2-logrow').forEach(function(r){r.classList.remove('on');});
    var rows=document.querySelectorAll('#svc2CallLog .svc2-logrow');if(rows[i])rows[i].classList.add('on');
    dgToast('已回填该次调用',{type:'success'});
  }
  function svc2ClearCallLog(){
    S2_CALLLOG=[];
    var lg=document.getElementById('svc2CallLog');if(lg)lg.innerHTML='<tr><td colspan="4" style="text-align:center;color:var(--ink-4);">暂无调用记录，点击「发起调用」试试</td></tr>';
    var st=document.getElementById('svc2CallStatus');if(st)st.textContent='尚未调用';
    var m2=document.getElementById('svc2CallMeta2');if(m2){m2.style.display='none';m2.innerHTML='';}
    var cr=document.getElementById('svc2CallResult');if(cr)cr.textContent='// 点击「发起调用」查看模拟返回结果';
    dgToast('调用记录已清空',{type:'success'});
  }
  var S2_LANG='curl';
  function svc2Lang(th,lang){
    S2_LANG=lang;
    var ls=document.querySelectorAll('#dpaneTry .svc2-langs span');
    for(var i=0;i<ls.length;i++)ls[i].classList.toggle('on',ls[i]===th);
    svc2BuildSample();
  }
  function svc2BuildSample(){
    if(!S2_CUR)return;
    var a=S2_CUR, key=document.getElementById('stdAppKey'), k=key?key.textContent.trim():'dg_live_••••';
    var url='https://api.dataguard.local/v1/standards'+a.path;
    var body=(SVC_APIS[a.id]||{}).body||'{}';
    var code;
    if(S2_LANG==='js'){
      code='const res = await fetch(\''+url+'\', {\n  method: \''+a.m+'\',\n  headers: { \'X-AppKey\': \''+k+'\', \'Content-Type\': \'application/json\' }'+(a.m==='GET'?'':',\n  body: JSON.stringify('+body+')')+'\n});\nconst data = await res.json();\nconsole.log(data);';
    }else if(S2_LANG==='py'){
      code='import requests\n\nresp = requests.'+a.m.toLowerCase()+'(\n    \''+url+'\',\n    headers={\'X-AppKey\': \''+k+'\'}'+(a.m==='GET'?'':',\n    json='+body)+'\n)\nprint(resp.json())';
    }else{
      code='curl -X '+a.m+' "'+url+'" \\\n  -H "X-AppKey: '+k+'" \\\n  -H "Content-Type: application/json"';
    }
    var el=document.getElementById('svc2CallCode');if(el)el.textContent=code;
  }
  function svc2CopyText(id,label){
    var el=document.getElementById(id);if(!el)return;
    try{navigator.clipboard.writeText(el.textContent.trim());dgToast((label||'内容')+'已复制',{type:'success'});}
    catch(e){dgToast('复制失败，请手动选择',{type:'warn'});}
  }
  function svc2CopyCall(){
    var code=document.getElementById('svc2CallCode').textContent;
    try{navigator.clipboard.writeText(code);dgToast('调用样例已复制',{type:'success'});}
    catch(e){dgToast('复制失败，请手动选择',{type:'warn'});}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',svc2Init);
  else setTimeout(svc2Init,0);

  function svcInitApiCards(){ svcRenderApiCards(); }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',svcInitApiCards);
  else setTimeout(svcInitApiCards,0);
  function svcDbgPick(scene,resetBody){
    var a=SVC_APIS[scene]||SVC_APIS.std_de, sel=document.getElementById('stdTestApi');
    if(sel&&sel.value!==scene) sel.value=scene;
    var m=document.getElementById('stdSampleM'), p=document.getElementById('stdSamplePath');
    if(m) m.textContent=a.m;
    if(p) p.textContent=a.path;
    var c=document.getElementById('stdSampleCurl');
    if(c){
      var key=document.getElementById('stdAppKey');
      var u='https://api.dataguard.local/v1/standards'+a.path+(a.qs?('?'+a.qs):'');
      c.textContent='curl -X '+a.m+' "'+u+'" \\\n  -H "X-AppKey: '+(key?key.textContent.trim():'dg_live_••••')+'"';
    }
    var tb=document.getElementById('stdSampleParams');
    if(tb) tb.innerHTML=a.p.map(function(r){return '<tr><td class="k">'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td><td>'+r[3]+'</td></tr>';}).join('');
    if(resetBody){var t=document.getElementById('stdTestIn'); if(t) t.value=a.body;}
  }
  function svcDbgSend(){
    var sel=document.getElementById('stdTestApi');
    svcTry(sel?sel.value:'std_de');
  }
  function svcTry(scene){
    if(scene.indexOf('std')===0) svcDbgPick(scene,0);
    var isVal=scene.indexOf('val')===0;
    var out=document.getElementById(isVal?'valTestOut':'stdTestOut'); if(!out) return;
    var resp;
    if(scene==='std_de') resp={code:0,msg:'ok',total:1,data:[{code:'de_gender_code',name:'性别代码',category:'人员类',type:'字符 C(1) · 代码集',domain:'0 未知 / 1 男 / 2 女 / 9 未说明',constraint:'强制',source:'GB/T 2261.1',linkedFields:27}]};
    else if(scene==='std_cs') resp={code:0,msg:'ok',codeSet:'cs_gender',items:[{value:'0',name:'未知'},{value:'1',name:'男'},{value:'2',name:'女'},{value:'9',name:'未说明'}]};
    else if(scene==='std_field') resp={code:0,msg:'ok',field:'gender_code',standard:{code:'de_gender_code',name:'性别代码',source:'GB/T 2261.1'},checkPass:'100.0%'};
    else if(scene==='std_reg') resp={code:0,msg:'ok',total:7,data:[{no:'GB/T 2261.1-2003',name:'人的性别代码',type:'国家标准',status:'已发布'},{no:'GB 32100-2015',name:'统一社会信用代码',type:'国家标准',status:'已发布'}]};
    else if(scene==='val_single') resp={code:0,msg:'校验完成（只告警，不拦截）',passed:false,blocked:false,warnings:[{rule:'标准库编码比对',dimension:'一致性',field:'vehicle_model_code',value:'VM-X0099',message:'未命中标准代码集 cs_vehicle_model',level:'warn'},{rule:'手机号格式校验',dimension:'有效性',field:'mobile',value:'1380009',message:'手机号格式不符合规范',level:'warn'}]};
    else if(scene==='val_batch') resp={code:0,msg:'批量校验完成（只告警，不拦截）',total:2,passed:1,warned:1,blocked:0,details:[{row:1,result:'pass'},{row:2,result:'warn',rules:['统一社会信用代码校验']}]};
    else if(scene.indexOf('custom_')===0) resp={code:0,msg:'ok（新增接口模拟响应）',path:(SVC_APIS[scene]||{}).path||'',data:[{code:'demo_001',name:'示例记录',status:'normal'}]};
    else resp={code:0,msg:'ok',table:'dwd_plm_vehicle_model',ruleset:[{rule:'标准库编码比对',dimension:'一致性',level:'warn'},{rule:'车辆号牌格式',dimension:'有效性',level:'warn'}]};
    out.textContent=JSON.stringify(resp,null,2);
    dgToast('请求已返回（模拟数据）',{type:'success'});
  }
  function obAutoGenAsk(){
    dgConfirm({tone:'danger',title:'\u91cd\u65b0\u751f\u6210\u89c4\u5219',
      desc:'\u91cd\u65b0\u751f\u6210\u4f1a\u8986\u76d6\u5f53\u524d\u6240\u9009\u8868\u7684\u89c4\u5219\uff08\u542b\u624b\u5de5\u4fee\u6539\uff09\uff0c\u662f\u5426\u7ee7\u7eed\uff1f',
      okText:'\u7ee7\u7eed\u751f\u6210',cancelText:'\u53d6\u6d88',onOk:function(){ obAutoGen(); }});
  }

  /* ---------- 列表数据提取（v39 · 列序按表头解析，增删列不再错位） ---------- */

  /* v88 · 表质量档案列表演示数据：生成 126 条，供真实分页 */
  (function(){
    var CN=['设备状态明细','供应商主数据','门店主数据','库存快照','质检维度表','客户主数据','车型主数据','MES加工追溯','生产工单','BOM快照','工艺路线','质检缺陷记录','设备台账','平台主数据','品牌主数据','物料主数据','销售订单','采购订单'];
    var SC=['ads_eam','dim_mdm','dwm_mdm','dwd_wms','dws_qms','dim_mdm','dwd_plm','ods_mes','ods_plm','ods_plm','ods_plm','ods_qms','ods_mes','dim_plm','dim_plm','dim_mdm','dwd_erp','dwd_erp'];
    var EN=['device_status','supplier','store','inventory','inspection','customer','vehicle_model','product_trace','work_order','bom_snapshot','route','defect_record','equipment','platform','brand','material','sales_order','purchase_order'];
    var LY=['ads','dim','dwm','dwd','dws','dim','dwd','ods','ods','ods','ods','ods','ods','dim','dim','dim','dwd','dwd'];
    var FQ=['日度','月度','日度','日度','周度','日度','日度','日度','日度','周度','周度','日度','日度','月度','月度','日度','日度','日度'];
    var OW=['吴桐','周予安','孙立群','郑浩然','何静','王思远','张启明','赵敏书','陈晓东','李慕白'];
    var PD=['高原','王一诺','宋雨薇'];
    var DV=['陈晨','刘志强','马海容'];
    var TM=['2026-10-22 07:05','2026-10-20 22:10','2026-10-21 03:00','2026-10-22 08:12','2026-10-20 23:40','2026-10-22 05:40','2026-10-21 03:00','2026-10-22 09:00'];
    var html='';
    for(var i=0;i<126;i++){
      var b=i%18, seq=Math.floor(i/18);
      var cn=CN[b]+(seq?(' '+(seq+1)):'');
      var en=SC[b]+'_'+EN[b]+(seq?('_'+(seq+1)):'');
      var tot=4+(i%9), pass=Math.max(1,tot-(i%5));
      var rate=(pass/tot*100).toFixed(1);
      var g=rate>=90?'A':rate>=80?'B':rate>=70?'C':rate>=60?'D':'E';
      var days=(FQ[b]==='月度'?30:(i%3===0?30:7));
      html+='<tr class="row" onclick="showPage(\'detail\')">'
        +'<td class="col-cfg"></td>'
        +'<td><div class="sub">'+cn+'</div><div class="en" title="'+en+'">'+en+'</div></td>'
        +'<td><span class="layer lv-'+LY[b]+'">'+LY[b]+'</span></td>'
        +'<td><span style="font-size:11.5px;">'+FQ[b]+'</span></td>'
        +'<td style="white-space:nowrap;"><span class="num" style="font-size:11px;">'+TM[i%8]+'</span></td>'
        +'<td class="win-cell" data-days="'+days+'"><span style="font-size:11px;color:var(--ink-2);">近'+days+'天</span></td>'
        +'<td class="ql-c"><span class="ql-g g-'+g+'" data-g="'+g+'">'+g+'</span></td>'
        +'<td class="ql-c"><span class="ql-rate'+(+rate<70?' low':'')+'">'+rate+'%</span></td>'
        +'<td class="ql-c"><span class="ql-num" data-p="'+pass+'" data-t="'+tot+'" onclick="qlOpen(event,this,\'pass\')" title="点击查看通过的规则">'+pass+'</span></td>'
        +'<td class="ql-c"><span class="ql-num" data-p="'+pass+'" data-t="'+tot+'" onclick="qlOpen(event,this,\'all\')" title="点击查看全部规则">'+tot+'</span></td>'
        +'<td><span style="font-size:11.5px;">'+OW[i%OW.length]+'</span></td>'
        +'<td><span style="font-size:11.5px;">'+PD[i%PD.length]+'</span></td>'
        +'<td><span style="font-size:11.5px;">'+DV[i%DV.length]+'</span></td>'
        +'<td class="op-cell"><span class="link" onclick="event.stopPropagation();showPage(\'detail\')">查看报告</span><span class="link" onclick="event.stopPropagation();ckGoRules(\''+en+'\',\''+cn+'\')">查看规则</span></td>'
        +'</tr>';
    }
    document.querySelector('#page-list tbody').innerHTML=html;
  })();
  var rows=[].slice.call(document.querySelectorAll('#page-list tbody tr.row'));
  var HD=[].map.call(document.querySelectorAll('#page-list thead th'),function(n){return n.textContent.trim();});
  /* v44 · 表名合并为一列后按标题（去排序箭头）定位 */
  function CI(k){return HD.findIndex(function(h){return h.replace(/[\u2195\u2191\u2193]/g,'').trim()===k;});}
  var C_ZH=CI('表名'),C_LV=CI('数仓层级'),C_DT=CI('最近巡检时间'),
      C_OW=CI('数据 Owner'),C_DEV=CI('数据开发');
  rows.forEach(function(tr,i){
    var t=tr.children;
    var zhCell=C_ZH>=0?t[C_ZH]:null;
    var zhEl=zhCell?zhCell.querySelector('.sub'):null;
    var zh=(zhEl||{textContent:''}).textContent.trim();
    zh=zh.replace(/\s*(dwd|dim|ods|dwm|dws|ads)\s*$/,'').trim();
    tr._oi=i;
    tr._d={
      en:(C_ZH>=0&&zhCell?(zhCell.querySelector('.en')||{textContent:''}).textContent:'').trim().toLowerCase(),
      zh:zh,
      layer:(C_LV>=0&&t[C_LV]?(t[C_LV].querySelector('.layer')||t[C_LV]):{textContent:''}).textContent.trim(),
      dt:(C_DT>=0&&t[C_DT]?t[C_DT]:{textContent:''}).textContent.trim(),
      owner:(C_OW>=0&&t[C_OW]?t[C_OW]:{textContent:''}).textContent.trim(),
      dev:(C_DEV>=0&&t[C_DEV]?t[C_DEV]:{textContent:''}).textContent.trim()
    };
  });
  var F={q:'',layer:'全部',owner:'全部',dev:'全部',mine:false};
  var KEYNAMES={layer:'表层级',owner:'数据 Owner',dev:'数据开发'};

  /* ---------- 筛选 ---------- */
  function applyFilters(){
    rows.forEach(function(tr){
      var d=tr._d,q=F.q;
      tr._vis=(q===''||d.en.indexOf(q)>=0||d.zh.indexOf(q)>=0)
        &&(F.layer==='全部'||d.layer===F.layer)
        &&(F.owner==='全部'||d.owner===F.owner)
        &&(F.dev==='全部'||d.dev===F.dev)
        &&(!F.mine||d.owner==='马海容');
    });
    PG.cur=1;
    renderPaging();
  }

  /* v88 · 真实分页状态与渲染 */
  var PG={size:10,cur:1,total:0,pages:1};
  function renderPaging(){
    var vis=rows.filter(function(tr){return tr._vis!==false;});
    PG.total=vis.length;
    PG.pages=Math.max(1,Math.ceil(PG.total/PG.size));
    PG.cur=Math.max(1,Math.min(PG.cur,PG.pages));
    var st=(PG.cur-1)*PG.size,en=st+PG.size;
    rows.forEach(function(tr){tr.style.display='none';});
    vis.slice(st,en).forEach(function(tr){tr.style.display='';});
    var t=document.getElementById('pgTotal');if(t)t.textContent=PG.total;
    var c=document.getElementById('pgCnt');if(c)c.textContent=PG.total;
    renderNav();
  }
  function renderNav(){
    var nav=document.getElementById('pgNav');if(!nav)return;
    var ps=PG.pages,cu=PG.cur,list=[];
    if(ps<=7){for(var i=1;i<=ps;i++)list.push(i);}
    else if(cu<=5){for(var i=1;i<=7;i++)list.push(i);list.push('…');list.push(ps);}
    else if(cu>=ps-4){list.push(1);list.push('…');for(var i=ps-6;i<=ps;i++)list.push(i);}
    else{list.push(1);list.push('…');for(var i=cu-1;i<=cu+1;i++)list.push(i);list.push('…');list.push(ps);}
    var h='<span class="pg'+(cu<=1?' dis':'')+'" onclick="pgGo('+(cu-1)+')">‹</span>';
    list.forEach(function(p){
      h+=(p==='…')?'<span class="pg dots">…</span>'
         :'<span class="pg'+(p===cu?' cur':'')+'" onclick="pgGo('+p+')">'+p+'</span>';
    });
    h+='<span class="pg'+(cu>=ps?' dis':'')+'" onclick="pgGo('+(cu+1)+')">›</span>';
    nav.innerHTML=h;
    var pp=document.getElementById('pgPages');if(pp)pp.textContent=cu+' / '+ps+' 页';
  }
  window.pgSetSize=function(n){PG.size=+n;PG.cur=1;renderPaging();};
  window.pgGo=function(n){PG.cur=Math.max(1,Math.min(PG.pages,+n));renderPaging();};
  window.pgJumpGo=function(){var v=+document.getElementById('pgJump').value;if(v>=1&&v<=PG.pages){PG.cur=v;renderPaging();}else{toast('页码超出范围（1–'+PG.pages+'）');}};
  renderPaging();
  /* ===== v89 · 体检记录两Tab真实分页引擎（记录维度 rec / 表维度 acc） ===== */
  (function(){
    function pad(n){return n<10?'0'+n:''+n;}
    function dstr(base, minus){
      var p=base.split('-'), d=new Date(+p[0],+p[1]-1,+p[2]);
      d.setDate(d.getDate()-minus);
      return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate());
    }
    /* --- 补演示数据：复用真实报告ID/en，保证「查看」可打开 --- */
    var REC=[
      ['YJTJ20261110143025',3,'生产工单、BOM 快照、工艺路线','马海容','2026-11-10 14:30','2026-11-10','ok','已完成'],
      ['YJTJ20261109101533',1,'质检缺陷记录','王倩','2026-11-09 10:15','2026-11-09','ok','已完成'],
      ['YJTJ20261108164210',2,'设备台账、车型主数据','陈晓东','2026-11-08 16:42','2026-11-08','miss','进行中'],
      ['YJTJ20261107112308',5,'生产工单、工艺路线、BOM 快照、质检缺陷记录、设备台账','马海容','2026-11-07 11:23','2026-11-07','ok','已完成'],
      ['YJTJ20261105174902',1,'车型主数据','王倩','2026-11-05 17:49','2026-11-05','ok','已完成'],
      ['YJTJ20261104093015',4,'BOM 快照、质检缺陷记录、工艺路线、设备台账','马海容','2026-11-04 09:30','2026-11-04','wait','草稿']
    ];
    var ACC=[
      ['ods_plm_work_order','生产工单','马海容','已体检','YJTJ20261110143025','2026-11-10 14:30','2026-11-10',21,'ok'],
      ['ods_plm_bom_snapshot','BOM 快照','马海容','已体检','YJTJ20261110143025','2026-11-10 14:30','2026-11-10',18,'ok'],
      ['ods_plm_route','工艺路线','马海容','已体检','YJTJ20261110143025','2026-11-10 14:30','2026-11-10',15,'ok'],
      ['ods_qms_defect_record','质检缺陷记录','王倩','已体检','YJTJ20261109101533','2026-11-09 10:15','2026-11-09',20,'ok'],
      ['ods_mes_equipment','设备台账','陈晓东','进行中','YJTJ20261108164210','2026-11-08 16:42','2026-11-08',16,'miss'],
      ['dim_plm_vehicle_model','车型主数据','王倩','已体检','YJTJ20261105174902','2026-11-05 17:49','2026-11-05',38,'ok']
    ];
    var tbRec=document.getElementById('ckRecRows'), emRec=document.getElementById('ckRecEmpty');
    if(tbRec){
      var fr=document.createDocumentFragment();
      for(var i=6;i<126;i++){
        var r=REC[i%6], back=Math.floor(i/6), day=dstr(r[5],back), tm=r[4].split(' ')[1];
        var isWait=r[6]==='wait', isMiss=r[6]==='miss';
        var click=isWait?("ckEditDraft('"+r[0]+"')"):(isMiss?"toast('该体检进行中，报告生成后可查看')":("ckOpenRpt('"+r[0]+"')"));
        var report=isWait?('<span class="link" onclick="event.stopPropagation();ckEditDraft(\''+r[0]+'\')">编辑</span>')
                  :(isMiss?'<span style="color:var(--ink-4);">—</span>'
                  :('<span class="link" onclick="event.stopPropagation();ckOpenRpt(\''+r[0]+'\')">查看</span>'));
        var tr=document.createElement('tr');
        tr.setAttribute('data-tbl',r[2]+' '+r[0]);
        tr.setAttribute('data-u',r[3]);
        tr.setAttribute('data-d',day.replace(/\./g,'-'));
        tr.setAttribute('onclick',click);
        tr.innerHTML='<td class="mono-cell">'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td>'
          +'<td class="mono-cell">'+day+' '+tm+'</td><td>'+r[3]+'</td>'
          +'<td><span class="stt '+r[6]+'">'+r[7]+'</span></td><td>'+report+'</td>';
        fr.appendChild(tr);
      }
      tbRec.insertBefore(fr, emRec);
    }
    var tbAcc=document.getElementById('ckTblDimRows'), emAcc=document.getElementById('cktEmpty');
    if(tbAcc){
      var fa=document.createDocumentFragment();
      for(var j=6;j<126;j++){
        var a=ACC[j%6], back2=Math.floor(j/6), day2=dstr(a[6],back2), tm2=a[5].split(' ')[1];
        var miss2=a[8]==='miss';
        var click2=miss2?"toast('该体检进行中，报告生成后可查看')":("ckOpenTblRpt('"+a[4]+"','"+a[0]+"')");
        var report2=miss2?'<td style="color:var(--ink-4);">—</td>'
          :('<td><span class="link" onclick="event.stopPropagation();ckOpenTblRpt(\''+a[4]+'\',\''+a[0]+'\')">查看</span></td>');
        var tr2=document.createElement('tr');
        tr2.setAttribute('data-tbl',a[0]+' '+a[1]);
        tr2.setAttribute('data-lv',a[0].split('_')[0]);
        tr2.setAttribute('data-u',a[2]);
        tr2.setAttribute('data-st',a[3]);
        tr2.setAttribute('data-rid',a[4]);
        tr2.setAttribute('onclick',click2);
        tr2.innerHTML='<td><div class="sub" style="font-size:11.5px;color:var(--ink);font-weight:600;">'+a[1]+'</div>'
          +'<div class="en" style="font-family:var(--mono);font-size:10px;color:var(--ink-3);">'+a[0]+'</div></td>'
          +'<td class="ck-dim-grade">—</td><td class="ck-dim-rate">—</td>'
          +'<td><span style="font-size:11.5px;color:var(--ink-3);" title="点击查看该表的体检规则清单"><span class="rk-num" onclick="event.stopPropagation();ckRuleView(\''+a[0]+'\',\''+a[1]+'\',\''+a[3]+'\')">'+a[7]+'</span> 条</span></td>'
          +'<td class="ck-dim-tbad">—</td><td class="ck-dim-fbad">—</td>'
          +'<td class="mono-cell">'+day2+' '+tm2+'</td><td>'+a[2]+'</td>'
          +'<td><span class="stt '+(miss2?'miss':'ok')+'">'+a[3]+'</span></td>'
          +'<td class="mono-cell">'+a[4]+'</td>'+report2;
        fa.appendChild(tr2);
      }
      tbAcc.insertBefore(fa, emAcc);
    }
    /* --- 分页状态与渲染 --- */
    var PS={rec:{size:10,cur:1,rows:[],vis:[],pages:1,total:0,tb:tbRec,em:emRec,pfx:'ckRec'},
            acc:{size:10,cur:1,rows:[],vis:[],pages:1,total:0,tb:tbAcc,em:emAcc,pfx:'ckAcc'}};
    function init(key){
      var S=PS[key];
      if(!S.tb)return;
      S.rows=[].slice.call(S.tb.querySelectorAll('tr')).filter(function(tr){return tr!==S.em && !tr.id;});
    }
    function apply(key){
      var S=PS[key]; if(!S.tb)return;
      S.total=S.vis.length;
      S.pages=Math.max(1,Math.ceil(S.total/S.size));
      S.cur=Math.max(1,Math.min(S.cur,S.pages));
      S.rows.forEach(function(tr){tr.style.display='none';});
      var st=(S.cur-1)*S.size;
      S.vis.slice(st,st+S.size).forEach(function(tr){tr.style.display='';});
      if(S.em)S.em.style.display=S.total?'none':'';
      var all=S.rows.length;
      var t=document.getElementById(S.pfx+'PTotal'); if(t)t.textContent=all;
      var c=document.getElementById(S.pfx+'PCnt'); if(c)c.textContent=S.total;
      nav(key);
    }
    function nav(key){
      var S=PS[key], box=document.getElementById(S.pfx+'PNav'); if(!box)return;
      var ps=S.pages,cu=S.cur,list=[];
      if(ps<=7){for(var i=1;i<=ps;i++)list.push(i);}
      else if(cu<=5){for(var i=1;i<=7;i++)list.push(i);list.push('…');list.push(ps);}
      else if(cu>=ps-4){list.push(1);list.push('…');for(var i=ps-6;i<=ps;i++)list.push(i);}
      else{list.push(1);list.push('…');for(var i=cu-1;i<=cu+1;i++)list.push(i);list.push('…');list.push(ps);}
      var h='<span class="pg'+(cu<=1?' dis':'')+'" onclick="'+S.pfx+'PgGo('+(cu-1)+')">‹</span>';
      list.forEach(function(p){
        h+=(p==='…')?'<span class="pg dots">…</span>'
           :'<span class="pg'+(p===cu?' cur':'')+'" onclick="'+S.pfx+'PgGo('+p+')">'+p+'</span>';
      });
      h+='<span class="pg'+(cu>=ps?' dis':'')+'" onclick="'+S.pfx+'PgGo('+(cu+1)+')">›</span>';
      box.innerHTML=h;
      var pp=document.getElementById(S.pfx+'PPages');if(pp)pp.textContent=cu+' / '+ps+' 页';
    }
    window.ckPagerSync=function(key){
      var S=PS[key]; if(!S.tb)return;
      /* 从筛选函数刚写入的 display 读回可见行；data-dgf=0 为列筛选排除 */
      S.vis=S.rows.filter(function(tr){return tr.style.display!=='none' && tr.getAttribute('data-dgf')!=='0';});
      S.cur=1;
      apply(key);
    };
    window.ckRecPgSize=function(n){PS.rec.size=+n;PS.rec.cur=1;apply('rec');};
    window.ckRecPgGo=function(n){var S=PS.rec;S.cur=Math.max(1,Math.min(S.pages,+n));apply('rec');};
    window.ckRecPgJump=function(){var v=+document.getElementById('ckRecPJump').value;var S=PS.rec;if(v>=1&&v<=S.pages){S.cur=v;apply('rec');}else{toast('页码超出范围（1–'+S.pages+'）');}};
    window.ckAccPgSize=function(n){PS.acc.size=+n;PS.acc.cur=1;apply('acc');};
    window.ckAccPgGo=function(n){var S=PS.acc;S.cur=Math.max(1,Math.min(S.pages,+n));apply('acc');};
    window.ckAccPgJump=function(){var v=+document.getElementById('ckAccPJump').value;var S=PS.acc;if(v>=1&&v<=S.pages){S.cur=v;apply('acc');}else{toast('页码超出范围（1–'+S.pages+'）');}};
    /* --- 初始化：全量可见 --- */
    init('rec'); init('acc');
    PS.rec.vis=PS.rec.rows.slice(); PS.acc.vis=PS.acc.rows.slice();
    apply('rec'); apply('acc');
    /* --- 表维度质量等级等动态填充需在补充行插入后重跑 --- */
    if(typeof window.ckDimStats==='function')window.ckDimStats();
  })();
  function setF(k,v){
    F[k]=v;
    var box=document.querySelector('.filter-select[data-key="'+k+'"]');
    if(box){
      box.querySelector('.fl').textContent=v;
      box.classList.toggle('on',v!=='全部');
    }
    applyFilters();
  }
  function clearF(k){setF(k,'全部');}
  function onSearch(v){F.q=v.trim().toLowerCase();applyFilters();}
  function doQuery(){applyFilters();toast('已查询');}
  function resetFilters(){
    F={q:'',layer:'全部',owner:'全部',dev:'全部',mine:false};
    document.getElementById('searchInput').value='';
    ['layer','owner','dev'].forEach(function(k){setF(k,'全部');});
    toast('已重置全部筛选');
  }


  /* ---------- 筛选下拉 ---------- */
  var OPTS={
    layer:['全部','dwd','dim','ods','dwm','dws','ads'],
    owner:['全部'].concat(Array.from(new Set(rows.map(function(tr){return tr._d.owner;})))),
    dev:['全部'].concat(Array.from(new Set(rows.map(function(tr){return tr._d.dev;}))))
  };
  var dd=document.createElement('div');dd.className='dd-menu';document.body.appendChild(dd);
  function openDD(key,anchor){
    dd.innerHTML='';
    OPTS[key].forEach(function(op){
      var it=document.createElement('div');
      it.className='dd-it'+(op===F[key]?' cur':'');
      it.textContent=op;
      it.onclick=function(e){e.stopPropagation();setF(key,op);dd.classList.remove('show');};
      dd.appendChild(it);
    });
    var r=anchor.getBoundingClientRect();
    dd.style.left=r.left+'px';dd.style.top=(r.bottom+4)+'px';
    dd.classList.add('show');
  }
  document.querySelectorAll('.filter-select[data-key]').forEach(function(el){
    el.onclick=function(e){e.stopPropagation();openDD(el.getAttribute('data-key'),el);};
  });

  /* ---------- 排序 ---------- */
  function sortKey(tr,idx){
    var t=tr.children[idx],txt=t.textContent.trim();
    if(idx===6||idx===7)return parseFloat((tr.cells[7]||{textContent:'0'}).textContent)||0;
    if(idx===1)return t.querySelector('.en').textContent.trim().toLowerCase();
    if(idx===2)return txt.toLowerCase();
    if(idx===4){var m2=txt.match(/(\d+)-(\d+)-(\d+)\s+(\d+):(\d+)/);return m2?(+m2[1])*535680+(+m2[2])*44640+(+m2[3])*1440+(+m2[4])*60+(+m2[5]):0;}
    var m4=txt.replace(/,/g,'').match(/[\d.]+/);
    var v=m4?parseFloat(m4[0]):0;
    if(txt.indexOf('万')>=0)v*=10000;
    return v;
  }
    var sortState={idx:8,dir:1};
  document.querySelectorAll('#page-list thead th.sortable').forEach(function(th){
    th.style.cursor='pointer';
    th.onclick=function(){
      var idx=th.cellIndex;
      if(sortState.idx===idx){sortState.dir=-sortState.dir;}
      else{sortState={idx:idx,dir:-1};}
      var arr=rows.slice().sort(function(a,b){
        var ka=sortKey(a,idx),kb=sortKey(b,idx);
        return (ka<kb?-1:ka>kb?1:0)*sortState.dir||(a._oi-b._oi);
      });
      var tb=document.querySelector('#page-list tbody');
      arr.forEach(function(tr){tb.appendChild(tr);});
      rows=arr; renderPaging();
      document.querySelectorAll('#page-list thead .sarrow').forEach(function(sa){sa.textContent='↕';});
      th.querySelector('.sarrow').textContent=sortState.dir===1?'↑':'↓';
    };
  });

  /* ---------- 列显隐（列配置 / 显示参考分） ---------- */
  function setCol(n,show){
    var t=document.querySelector('#page-list .tbl');
    [].slice.call(t.rows).forEach(function(r){if(r.cells[n])r.cells[n].style.display=show?'':'none';});
  }
  document.querySelectorAll('#fieldPop input[data-col]').forEach(function(cb){
    cb.onchange=function(){setCol(+cb.getAttribute('data-col'),cb.checked);};
  });

  /* ---------- 浮层定位（fixed 定位，免容器裁剪） ---------- */
  function placePop(pop,anchor,width){
    pop.classList.add('show');
    var r=anchor.getBoundingClientRect();
    pop.style.position='fixed';
    var left=Math.min(r.left,window.innerWidth-(width||300)-16);
    pop.style.left=Math.max(12,left)+'px';
    pop.style.top=(r.bottom+8)+'px';
  }
  function closePops(){
    document.getElementById('fieldPop').classList.remove('show');
    document.getElementById('anomPop').classList.remove('show');
    var ep=document.getElementById('editPop');if(ep)ep.classList.remove('show');
    dd.classList.remove('show');
  }
  document.addEventListener('click',closePops);
  ['fieldPop','anomPop'].forEach(function(id){
    var el=document.getElementById(id);
    if(el)el.addEventListener('click',function(e){e.stopPropagation();});
  });

  /* 字段配置入口 */
  var cfgBtn=document.querySelector('#page-list .cfg-btn');
  if(cfgBtn)cfgBtn.onclick=function(e){
    e.stopPropagation();
    var p=document.getElementById('fieldPop');
    var was=p.classList.contains('show');
    closePops();
    if(!was)placePop(p,cfgBtn,262);
  };

  /* ---------- 客观异常项下钻 ---------- */
  function numOf(el){var m=el.textContent.match(/(\d+)\s*$/);return m?+m[1]:0;}
  function coreOf(tr){
    var m=tr.children[4].textContent.match(/核心缺(\d+)/);
    return m?m[1]:'0';
  }
  document.querySelectorAll('#page-list .objchips .oc').forEach(function(chip){
    if(chip.classList.contains('zero'))return;
    chip.style.cursor='pointer';
    chip.onclick=function(e){
      e.stopPropagation();
      var tr=chip.closest('tr'),d=tr._d;
      var html='<h4>客观异常项 · 下钻</h4><div class="tt">'+d.en+'</div>';
      [].slice.call(chip.parentNode.querySelectorAll('.oc')).forEach(function(c){
        if(c.classList.contains('zero'))return;
        var pair;
        if(c.classList.contains('delay'))pair=['更新延迟','最近更新超过 SLA（26h）· 建议：检查上游调度依赖与 SLA 配置'];
        else if(c.classList.contains('empty'))pair=['字段全空','全空字段 '+numOf(c)+' 个（核心 '+coreOf(tr)+' 个相关）· 建议：确认补数或标记废弃'];
        else if(c.classList.contains('note'))pair=['字段备注缺失','缺失 '+numOf(c)+' 个（核心缺 '+coreOf(tr)+' 个）· 建议：优先补齐核心字段备注'];
        else pair=['数据量波动','环比超出 ±20% 阈值 · 建议：核对采集链路与分区完整性'];
        html+='<div class="anom-item"><b>'+pair[0]+'（'+numOf(c)+'）</b><span>'+pair[1]+'</span></div>';
      });
      html+='<div class="fcp-foot">检测 2026-10-22 09:00 · <span class="link" onclick="showPage(\'alerts\')">查看相关告警 →</span></div>';
      var pop=document.getElementById('anomPop');
      pop.innerHTML=html;closePops();placePop(pop,chip,300);
    };
  });

  /* ---------- 字段级清单：类型筛选 + 下钻 ---------- */
  /* ---------- 02 全量字段明细：搜索 / 筛选 / 问题标签跳转 / 行下钻 ---------- */
  var arows=[].slice.call(document.querySelectorAll('#fieldAll tbody tr'));
  arows.forEach(function(tr){
    var t=tr.children;
    tr._a={
      txt:(t[0].querySelector('.en').textContent.trim()+' '+t[0].querySelector('.sub').textContent.trim()).toLowerCase(),
      note:(function(c){var p=c.querySelector('.ptag');return !(p&&(p.getAttribute('data-pt')||'').indexOf('备注缺失')>=0);})(t[3]),
      pk:false,
      empty:t[1].textContent.indexOf('100.00%')>=0,
      ptype:(t[3].textContent.trim()==='—'?'':t[3].textContent.trim())
    };
  });
  var AF={q:'',k:'all',pt:''};
  var AKEYN={all:'全部',prob:'异常字段',note:'字段无备注',empty:'字段全空'};
  function applyA(){
    var n=0;
    arows.forEach(function(tr){
      var a=tr._a;
      var ok=(AF.q===''||a.txt.indexOf(AF.q)>=0)
        &&(AF.k==='all'
          ||(AF.k==='note'&&!a.note)
          ||(AF.k==='empty'&&a.empty)
          ||(AF.k==='prob'&&a.ptype))
        &&(AF.pt===''||a.ptype.indexOf(AF.pt)>=0);
      tr.style.display=ok?'':'none';
      if(ok)n++;
    });
    var c1=document.getElementById('aCnt'),c2=document.getElementById('aCntF'),c3=document.getElementById('aPtF');
    if(c1)c1.textContent=n;if(c2)c2.textContent=n;
    if(c3)c3.innerHTML=AF.pt?' · 问题类型「'+AF.pt+'」<span class="link" onclick="clearPt()" style="margin-left:4px;">清除 ×</span>':'';
  }
  function clearPt(){AF.pt='';applyA();}
  function onAllSearch(v){AF.q=v.trim().toLowerCase();applyA();}
  function achip(btn,k){
    document.querySelectorAll('#fieldAll .achip').forEach(function(c){
      c.classList.remove('on');c.style.background='';c.style.color='';c.style.borderColor='';
    });
    btn.classList.add('on');
    btn.style.background='var(--primary)';btn.style.color='#fff';btn.style.borderColor='var(--primary)';
    AF.k=k;if(k!=='prob')AF.pt='';
    applyA();
  }
  document.querySelectorAll('#fieldAll td .link').forEach(function(lk){
    lk.style.cursor='pointer';
    lk.onclick=function(e){
      e.stopPropagation();
      var txt=lk.textContent.trim();
      toast(txt+'：操作已记录（示例）');return;
    };
  });

  /* ---------- 字段级业务规则弹窗（页面居中模态 · 含版本回溯） ---------- */
  var FRULES={
    vehicle_model_code:[
      {n:'主键唯一性',dim:'唯一性',bn:'异常 0 条',lv:'强',st:'ok',expr:"count(*) - count(distinct vehicle_model_code) = 0",th:'重复行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.1','现行','马海容','2026-08-14','纳入主数据建模基线，升级为强规则'],['V1.0','已废弃','马海容','2026-05-11','初始版本：主键重复行数校验']]},
      {n:'字段非空校验',dim:'完整性',bn:'异常 0 条',lv:'强',st:'ok',expr:"sum(case when vehicle_model_code is null or trim(vehicle_model_code)='' then 1 else 0 end) = 0",th:'空值率 ≤ 0%',cur:'0 行',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本']]},
      {n:'编码格式校验',dim:'有效性',bn:'异常 12 条',lv:'弱',st:'bad',expr:"vehicle_model_code regexp '^[A-Z0-9-]{6,32}$' 不满足行数 ≤ 0",th:'格式异常行数 = 0',cur:'12 行',t:'10-21 06:00',owner:'张启明',mt:'2026-09-18',ver:[['V2.0','现行','张启明','2026-09-18','对齐 Q/VOYAH 012-2025 编码规范，调整正则'],['V1.0','已废弃','张启明','2026-06-20','初始版本：仅校验长度 6~32']]},
      {n:'标准库编码比对',dim:'一致性',bn:'异常 6 条',lv:'弱',st:'bad',expr:"left join std_code_set on code=vehicle_model_code，未命中标准编码行数 = 0",th:'未落标行数 = 0',cur:'6 行未落标',t:'10-22 06:00',owner:'王一诺',mt:'2026-10-09',ver:[['V1.0','现行','王一诺','2026-10-09','挂接标准库数据元 VOY-DM-012（车型编码）']]}
    ],
    vehicle_model_name:[
      {n:'字段非空校验',dim:'完整性',bn:'异常 0 条',lv:'弱',st:'ok',expr:"空值行数 / 总行数 ≤ 0.5%",th:'空值率 ≤ 0.5%',cur:'344 行（0.10% · 达标）',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本']]},
      {n:'字段长度校验',dim:'有效性',bn:'异常 0 条',lv:'弱',st:'ok',expr:"length(vehicle_model_name) ≤ 128",th:'超长行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'王一诺',mt:'2026-07-30',ver:[['V1.1','现行','王一诺','2026-07-30','上限由 64 调整为 128，对齐 PLM 字段定义'],['V1.0','已废弃','马海容','2026-05-11','初始版本']]},
      {n:'乱码与特殊字符检测',dim:'准确性',bn:'异常 2 条',lv:'弱',st:'bad',expr:"vehicle_model_name 含不可见字符 / 乱码字符行数 = 0",th:'异常字符行数 = 0',cur:'2 行',t:'10-21 06:00',owner:'张启明',mt:'2026-09-25',ver:[['V1.0','现行','张启明','2026-09-25','初始版本：覆盖不可见字符与全半角混用']]}
    ],
    brand_code:[
      {n:'枚举值域校验',dim:'有效性',bn:'异常 96 条',lv:'强',st:'bad',expr:"brand_code in ('岚图','比亚迪','特斯拉','大众','其他')",th:'域外行数 = 0',cur:'96 行越界',t:'10-22 06:00',owner:'张启明',mt:'2026-09-18',ver:[['V2.1','现行','张启明','2026-09-18','纳入「大众」，与主数据平台品牌枚举对齐'],['V2.0','已废弃','张启明','2026-07-02','新增「其他」兜底枚举'],['V1.0','已废弃','马海容','2026-05-11','初始版本：仅岚图 / 比亚迪 / 特斯拉']]},
      {n:'品牌主数据比对',dim:'一致性',bn:'异常 4 条',lv:'弱',st:'bad',expr:"brand_code ↔ mdm_brand.brand_code 逐行比对，不一致行数 = 0",th:'不一致行数 = 0',cur:'4 行不一致',t:'10-22 06:00',owner:'王一诺',mt:'2026-08-27',ver:[['V1.0','现行','王一诺','2026-08-27','初始版本：与主数据平台品牌实体比对']]},
      {n:'字段非空校验',dim:'完整性',bn:'异常 0 条',lv:'弱',st:'off',expr:"空值率 ≤ 0.5%",th:'空值率 ≤ 0.5%',cur:'连续 30 天达标',t:'10-01 06:00',owner:'马海容',mt:'2026-06-15',ver:[['V1.0','现行','马海容','2026-06-15','初始版本（2026-10-01 起停用，与表级空值规则合并）']]}
    ],
    platform_code:[
      {n:'枚举值域校验',dim:'有效性',bn:'异常 0 条',lv:'强',st:'ok',expr:"platform_code in ('EPA','EPH','ESSA','SOA')",th:'域外行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'张启明',mt:'2026-09-18',ver:[['V1.1','现行','张启明','2026-09-18','新增 SOA 平台枚举值'],['V1.0','已废弃','张启明','2026-06-20','初始版本']]},
      {n:'字段备注校验',dim:'完整性',bn:'异常 1 条',lv:'弱',st:'bad',expr:"column comment on platform_code 非空",th:'备注为空即告警',cur:'字段自身无备注',t:'10-22 06:00',owner:'王一诺',mt:'2026-10-09',ver:[['V1.0','现行','王一诺','2026-10-09','一键体检生成的默认规则包']]}
    ],
    power_type:[
      {n:'枚举值域校验',dim:'有效性',bn:'异常 0 条',lv:'强',st:'ok',expr:"power_type in ('BEV','PHEV','EREV')",th:'域外行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本']]},
      {n:'动力段一致性校验',dim:'一致性',bn:'异常 3 条',lv:'弱',st:'bad',expr:"substr(vehicle_model_code,9,3) ↔ power_type 映射关系一致",th:'不一致行数 = 0',cur:'3 行',t:'10-21 06:00',owner:'张启明',mt:'2026-09-25',ver:[['V1.0','现行','张启明','2026-09-25','初始版本：编码动力段与动力类型映射']]}
    ],
    vehicle_price:[
      {n:'非负校验',dim:'有效性',bn:'异常 0 条',lv:'强',st:'ok',expr:"vehicle_price ≥ 0",th:'负值行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本']]},
      {n:'价格区间校验',dim:'准确性',bn:'异常 41 条',lv:'弱',st:'bad',expr:"vehicle_price between 59800 and 468000（按在售车型动态计算）",th:'越界行数 = 0',cur:'41 行越界',t:'10-22 06:00',owner:'张启明',mt:'2026-10-09',ver:[['V1.1','现行','张启明','2026-10-09','区间改为按在售车型指导价动态计算'],['V1.0','已废弃','张启明','2026-07-30','初始版本：固定区间']]},
      {n:'价格更新时效',dim:'及时性',bn:'异常 0 条',lv:'弱',st:'off',expr:"价格源表更新周期 ≤ 30 天",th:'更新周期 ≤ 30 天',cur:'未配置检测数据范围',t:'09-30 06:00',owner:'王一诺',mt:'2026-08-27',ver:[['V1.0','现行','王一诺','2026-08-27','初始版本（待配置检测数据范围后启用）']]}
    ],
    legacy_erp_code:[
      {n:'字段非空校验',dim:'完整性',bn:'异常 341,838 条',lv:'强',st:'cut',expr:"空值率 ≤ 0%",th:'空值率 ≤ 0%',cur:'341,838 行（100%）',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本（连续 7 天 100% 空值触发熔断，已阻断下游调度）']]},
      {n:'停用字段监控',dim:'及时性',bn:'异常 341,838 条',lv:'弱',st:'bad',expr:"连续 30 天非空行数 = 0 → 生成废弃确认任务",th:'连续全空 ≤ 30 天',cur:'已连续 118 天',t:'10-22 06:00',owner:'张启明',mt:'2026-09-25',ver:[['V1.0','现行','张启明','2026-09-25','初始版本']]}
    ],
    ext_attr_json:[
      {n:'JSON 结构校验',dim:'有效性',bn:'异常 0 条',lv:'弱',st:'ok',expr:"json_valid(ext_attr_json) = true 行占比 = 100%",th:'解析失败行数 = 0',cur:'无数据行可校验',t:'10-22 06:00',owner:'马海容',mt:'2026-06-15',ver:[['V1.0','现行','马海容','2026-06-15','初始版本']]},
      {n:'停用字段监控',dim:'及时性',bn:'异常 341,838 条',lv:'弱',st:'bad',expr:"连续 30 天非空行数 = 0 → 生成废弃确认任务",th:'连续全空 ≤ 30 天',cur:'已连续 8 天',t:'10-22 06:00',owner:'张启明',mt:'2026-09-25',ver:[['V1.0','现行','张启明','2026-09-25','初始版本']]}
    ],
    update_time:[
      {n:'更新延迟 SLA',dim:'及时性',bn:'异常 1 个分区',lv:'强',st:'bad',expr:"current_timestamp - max(update_time) ≤ 24h",th:'延迟 ≤ SLA 24h',cur:'延迟约 31h',t:'10-22 09:00',owner:'马海容',mt:'2026-07-30',ver:[['V1.1','现行','马海容','2026-07-30','SLA 由 26h 收紧为 24h'],['V1.0','已废弃','马海容','2026-05-11','初始版本']]},
      {n:'字段非空校验',dim:'完整性',bn:'异常 0 条',lv:'强',st:'ok',expr:"空值率 ≤ 0%",th:'空值率 ≤ 0%',cur:'0 行',t:'10-22 06:00',owner:'马海容',mt:'2026-05-11',ver:[['V1.0','现行','马海容','2026-05-11','初始版本']]},
      {n:'时间格式校验',dim:'有效性',bn:'异常 0 条',lv:'弱',st:'ok',expr:"update_time regexp '^\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2}:\\d{2}$'",th:'格式异常行数 = 0',cur:'0 行',t:'10-22 06:00',owner:'张启明',mt:'2026-06-20',ver:[['V1.0','现行','张启明','2026-06-20','初始版本']]}
    ]
  };
  var RST={ok:['通过','ok'],bad:['未通过','bad'],off:['未启动','off'],cut:['已熔断','cut']};
  /* ---------- 异常说明 · 右侧滑出抽屉（规则异常 + 异常明细） ---------- */
  var ISS_CUR=null;var ISS_PG={};var ISS_PGPS=3;
  var BADROWS={
    'vehicle_model_code::2':{cols:['行号','vehicle_model_code 值','问题说明'],rows:[
      ['#082,115','vm2025-00x77','含小写字母 · 违反 Q/VOYAH 012-2025 编码规范'],
      ['#095,301','VM2024-1234__','尾部连续下划线'],
      ['#118,762','VM-2025-0918','分隔符不合规（连字符）'],
      ['#043,517','VM2023-045x11','含小写字母 · 违反编码规范'],
      ['#051,290','vm2024-008834','整串小写 · 违反编码规范'],
      ['#066,048','VM2025-77#12','含特殊字符 #'],
      ['#081,233','VM2026-000x','长度不足 6 位'],
      ['#102,556','VM2024-9987Xx','尾部含小写字母'],
      ['#121,470','VM2023-1200--','尾部连续连字符'],
      ['#135,208','VM2025-00x18','含小写字母 x'],
      ['#148,332','VM2024-055O0X','字母 O 与数字 0 混用 · 疑似录入错误'],
      ['#152,091','vm-2026-0001','分隔符与大小写双重不合规']]},
    'vehicle_model_code::3':{cols:['行号','vehicle_model_code 值','问题说明'],rows:[
      ['#044,208','VM9000-0001','未命中标准数据元 VOY-DM-012'],
      ['#097,774','VMX-8888','未命中标准编码 · 待登记'],
      ['#052,113','VM8000-1234','未命中标准数据元 VOY-DM-012'],
      ['#078,402','VMX-0000','未命中标准编码 · 待登记'],
      ['#103,556','VM7000-5678','未命中标准数据元 VOY-DM-012'],
      ['#126,884','VM6000-9999','未命中标准编码 · 待登记']]},
    'vehicle_model_name::2':{cols:['行号','vehicle_model_code（主键）','vehicle_model_name 值','问题说明'],rows:[
      ['#063,118','VM2023-099042','岚图FREE?\u200b','乱码 · 含不可见字符 U+200B'],
      ['#139,872','VM2025-003918','特斯拉MODEL Y','乱码 · 全半角混用']]},
    'brand_code::0':{cols:['行号','vehicle_model_code（主键）','brand_code 值','问题说明'],rows:[
      ['#012,447','VM2024-006210','东风','域外值 · 未纳入枚举'],
      ['#038,915','VM2023-088154','Lantu','大小写不合规'],
      ['#110,208','VM2025-004417','比亚迪-腾势','域外值 · 待评估']]},
    'brand_code::1':{cols:['行号','vehicle_model_code','brand_code','主数据 brand_code','问题说明'],rows:[
      ['#021,330','VM2024-010998','腾势','DENZA','与主数据平台品牌实体不一致']]},
    'platform_code::1':{cols:['对象','位置','问题说明'],rows:[
      ['dwd_plm_vehicle_model','platform_code 字段备注','comment 为空 · 一键体检默认规则检出']]},
    'power_type::1':{cols:['行号','vehicle_model_code','power_type','问题说明'],rows:[
      ['#019,882','VM2024-002201','BEV','编码动力段 PHEV · 与值不一致'],
      ['#076,530','VM2025-007745','EREV','编码动力段 BEV · 与值不一致'],
      ['#133,091','VM2023-090012','PHEV','编码动力段 EREV · 与值不一致']]},
    'vehicle_price::1':{cols:['行号','vehicle_model_code','vehicle_price','问题说明'],rows:[
      ['#028,117','VM2025-001102','48,900','低于在售区间下限 59,800'],
      ['#092,664','VM2024-018873','512,000','高于在售区间上限 468,000']]},
    'legacy_erp_code::0':{cols:['行号','legacy_erp_code 值','问题说明'],rows:[
      ['#001,002','（空）','全表 341,838 行均为空 · 规则已熔断'],
      ['#001,003','（空）','抽样展示']]},
    'legacy_erp_code::1':{cols:['检查项','当前状态','问题说明'],rows:[
      ['连续非空行数','已连续 118 天全空','超过 30 天阈值 · 已生成废弃确认任务']]},
    'ext_attr_json::1':{cols:['检查项','当前状态','问题说明'],rows:[
      ['连续非空行数','已连续 8 天全空','接近 30 天阈值 · 持续监控']]},
    'update_time::0':{cols:['分区','max(update_time)','距今延迟','问题说明'],rows:[
      ['20261019','2026-10-19 06:30','31.2h','超过 SLA 24h · 当日分区未产出'],
      ['20261018','2026-10-18 06:12','55.3h','10-20 14:40 已补产'],
      ['20261017','2026-10-17 06:05','79.4h','10-19 13:28 已补产'],
      ['20261016','2026-10-16 06:18','103.2h','历史正常 · 仅参考']]}
  };
  function openIss(e,el){
    e.stopPropagation();
    var src=(el.getAttribute&&el.getAttribute('data-f'))?el:el.closest('td').querySelector('.rlk');
    var tr=src.closest('tr'),en=src.getAttribute('data-f');
    var zh=tr.querySelector('.sub').textContent.trim().replace(/\s*(核心|非核心).*$/,'');
    ISS_CUR={en:en,zh:zh};ISS_PG={};
    renderIss();
    document.getElementById('issMask').classList.add('show');
    document.getElementById('issBody').scrollTop=0;
  }
  function closeIss(){document.getElementById('issMask').classList.remove('show');}
  function goAllRules(e){if(e)e.stopPropagation();closeIss();showPage('tablecfg');}
  function genTicket(altId,attr,tbl,title){
    var t=null;
    if(typeof window.tkAddTicket==='function'){
      t=window.tkAddTicket({alt:altId,attr:attr,tbl:tbl,title:title,
        pri:(attr==='源头系统'?'P0':'P1'),owner:(attr==='数据中台'?'马海容':'刘志强')});
    }
    if(t&&t._dup)toast('告警 '+altId+' 已有工单 '+t.id+'，已为你定位');
    else toast('已根据告警 '+altId+' 生成工单 '+((t&&t.id)||'')+'（归因：'+attr+' · '+tbl+'）');
    setTimeout(function(){showPage('ticket');},700);
  }
  (function(){
    var m=document.getElementById('issMask');
    if(m)m.addEventListener('click',function(e){if(e.target===m)closeIss();});
  })();
  function issX(btn,key){
    var bx=btn.nextElementSibling;
    var open=bx.classList.toggle('show');
    btn.classList.toggle('open',open);
    btn.querySelector('.ar').textContent=open?'▴':'▾';
    if(open&&!bx.innerHTML)bx.innerHTML=issXBody(key);
  }
  function issXBody(key){
    var b=BADROWS[key];
    var np=Math.ceil(b.rows.length/ISS_PGPS)||1;
    var cur=Math.min(ISS_PG[key]||0,np-1);ISS_PG[key]=cur;
    var h=DGTable.head({"mode":"struct","attrs":[["class","rd-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<thead><tr>"}})+b.cols.map(function(c){return '<th>'+c+'</th>';}).join('')+'</tr></thead><tbody>';
    b.rows.slice(cur*ISS_PGPS,(cur+1)*ISS_PGPS).forEach(function(r){
      h+='<tr>';
      r.forEach(function(v,i){
        var cls=i===0?' class="mono-cell2"':(i===r.length-1?' class="rd-iss"':'');
        h+='<td'+cls+'>'+v+'</td>';
      });
      h+='</tr>';
    });
    h+='</tbody></table>';
    if(np>1){
      h+='<div class="dw-pg">'
        +'<span class="pgb'+(cur===0?' dis':'')+'" onclick="issPage(\''+key+'\',-1)">‹</span>'
        +'<span class="pgt">'+(cur+1)+' / '+np+'</span>'
        +'<span class="pgb'+(cur===np-1?' dis':'')+'" onclick="issPage(\''+key+'\',1)">›</span>'
        +'</div>';
    }
    return h;
  }
  function issPage(key,d){
    var b=BADROWS[key];
    var np=Math.ceil(b.rows.length/ISS_PGPS)||1;
    var cur=Math.max(0,Math.min(np-1,(ISS_PG[key]||0)+d));
    ISS_PG[key]=cur;
    var bx=document.querySelector('.dw-xbody[data-k="'+key+'"]');
    if(bx)bx.innerHTML=issXBody(key);
  }
  function issRulesHtml(en,list){
    var badN=0,offN=0;
    list.forEach(function(r){
      if(r.st==='bad'||r.st==='cut')badN++;
      if(r.st==='off')offN++;
    });
    var html='<div class="rmod-sum"><span>该字段共 '+list.length+' 条规则</span><span class="warn">异常 '+badN+' 条</span>'+(offN?'<span>未启动 '+offN+' 条</span>':'')+'</div>';
    var arr=list.filter(function(r){return r.st!=='ok';}).map(function(r){return {r:r,i:list.indexOf(r)};});
    arr.sort(function(a,b){
      var w=function(s){return (s==='bad'||s==='cut')?0:1;};
      return w(a.r.st)-w(b.r.st);
    });
    if(!arr.length){
      return html+'<div class="dw-empty">该字段暂无异常规则<br><span style="font-size:11px;">点击右上角「查看全部规则」可查看全部规则明细</span></div>'
        +'<div class="iss-foot"><span class="link" style="font-size:11.5px;" onclick="toast(\'跳转「通用规则配置 · 字段级规则」（示例）\')">去「通用规则配置」管理该字段规则 →</span>'
        +'<span style="margin-left:auto;font-size:11px;color:var(--ink-4);">最近检测 2026-10-22 09:00 · 检测数据范围近 30 天</span></div>';
    }
    arr.forEach(function(p){
      var r=p.r,i=p.i;
      var st=RST[r.st];
      var isBad=(r.st==='bad'||r.st==='cut');
      html+='<div class="rmod-card">'
        +'<div class="rc-h"><span class="rc-n">'+r.n+'</span>'
        +'<span class="rc-lv '+(r.lv==='强'?'s':'w')+'">'+r.lv+'</span>'
        +(isBad?'<span class="dw-bn bad">'+r.bn+'</span>':'')
        +(r.st==='ok'?'':'<span class="rc-st '+st[1]+'">'+st[0]+'</span>')+'</div>'
        +'<div class="rc-expr"><i>规则内容</i><code>'+r.expr+'</code></div>';
      var key=en+'::'+i,b=BADROWS[key];
      if(isBad&&b){
        var mbn=(r.bn||'').match(/[\d,]+/);
        var bnN=mbn?parseInt(mbn[0].replace(/,/g,''),10):0;
        var lbl=(bnN>b.rows.length)?('抽样 '+b.rows.length+' 条'):('共 '+b.rows.length+' 条');
        html+='<button class="dw-xbtn" onclick="issX(this,\''+key+'\')"><span>展开异常明细 · '+lbl+'</span><span class="ar">▾</span></button>'
          +'<div class="dw-xbody" data-k="'+key+'"></div>';
      }
      html+='</div>';
    });
    html+='<div class="iss-foot"><span class="link" style="font-size:11.5px;" onclick="toast(\'跳转「通用规则配置 · 字段级规则」（示例）\')">去「通用规则配置」管理该字段规则 →</span>'
      +'<span style="margin-left:auto;font-size:11px;color:var(--ink-4);">最近检测 2026-10-22 09:00 · 检测数据范围近 30 天</span></div>';
    return html;
  }
  function renderIss(){
    var cur=ISS_CUR;
    var list=FRULES[cur.en]||[];
    document.getElementById('issHead').innerHTML='<b>车型主数据 · '+cur.zh+'</b><span class="en">'+cur.en+'</span><span class="dw-all" onclick="goAllRules(event)">查看全部规则 ›</span><span class="dw-x" onclick="closeIss()">✕</span>';
    document.getElementById('issBody').innerHTML=issRulesHtml(cur.en,list);
    document.getElementById('issBody').scrollTop=0;
  }

/* ---------- 表级质量报告（规范版 · 内容随表动态生成） ---------- */
  var RPT_DIMS=[['完整性','#0B7A7A'],['有效性','#0B7A48'],['及时性','#B45309'],['唯一性','#6D3FC0'],['准确性','#0B8A8A'],['一致性','#4B5563']];
  var RPT_META={
    'ads_eam_device_status':{domain:'设备域',src:'EAM 设备管理系统',dqi:82,delta:2,dims:[88,76,71,93,84,80],fuse:0,
      issues:[
        ['collect_time','采集时间','及时性','最新分区延迟 2.4h · 超 SLA','8,940','跟进中'],
        ['device_status_code','设备状态码','有效性','枚举域外值 12 行','12','跟进中'],
        ['workshop_code','车间编码','一致性','与 MES 主数据不一致','27','跟进中'],
        ['device_id','设备编号','唯一性','重复主键 3 组','3','已解决']],
      verdict:'表整体可用，异常集中在采集时效与状态枚举；本周期行数环比 -4%，需确认小时批采集任务是否存在丢批。',
      actions:[['P1','核对 10-31 起小时批采集任务，恢复行数水位','高原 · 设备域','11-08'],
               ['P1','补齐状态码字典并升级枚举校验规则','王一诺 · 数据开发','11-10'],
               ['P2','复检 device_id 唯一性规则 V1.2','陈晨 · 质量治理','11-13']]},
    'dim_mdm_supplier':{domain:'采购域',src:'SRM 供应商管理',dqi:61,delta:-5,dims:[52,58,66,71,63,60],fuse:1,
      issues:[
        ['supplier_name','供应商名称','完整性','空值 1,204 行','1,204','跟进中'],
        ['tax_no','统一社会信用代码','有效性','格式异常 386 行','386','跟进中'],
        ['supplier_code','供应商编码','唯一性','重复主键 42 组','42','已熔断'],
        ['update_time','更新时间','及时性','超 SLA 46h','全表','跟进中']],
      verdict:'46/142 字段异常、4/7 规则未通过、行数环比 -18%，判定高危。建议先冻结下游授信相关口径，再启动源端补录。',
      actions:[['P0','冻结下游供应商主数据增量入仓并通告消费方','周予安 · 采购域','11-06'],
               ['P0','SRM 端补录税号与名称，7 天内完成回填','刘志强 · 业务负责人','11-13'],
               ['P1','重复主键唯一性规则升级为强规则并纳入熔断','王一诺 · 数据开发','11-10']]},
    'dwm_mdm_store':{domain:'渠道域',src:'MDM 主数据中心',dqi:94,delta:1,dims:[98,95,96,99,93,90],fuse:0,
      issues:[
        ['region_code','区域编码','一致性','与行政区划映射差异 2 行','2','跟进中'],
        ['open_date','开业日期','有效性','格式统一性待补标准','0','确认无问题'],
        ['store_code','门店编码','完整性','字段备注缺失','—','已解决']],
      verdict:'本周期 0 异常字段、5/5 规则通过，质量稳定无风险；剩余均为元数据维护项，不影响下游消费。',
      actions:[['P2','补齐 3 个字段的业务备注与数据标准','孙立群 · 渠道域','11-20'],
               ['P2','复核 region_code 映射差异 2 行','高原 · 数据开发','11-14']]},
    'dwd_wms_inventory':{domain:'仓储域',src:'WMS 仓储系统',dqi:73,delta:3,dims:[70,74,68,88,77,72],fuse:0,
      issues:[
        ['lot_no','批次号','完整性','空值 1,102 行','1,102','跟进中'],
        ['qty','库存数量','准确性','负库存 218 行（口径待确认）','218','跟进中'],
        ['warehouse_code','仓库编码','有效性','枚举域外值 96 行','96','跟进中'],
        ['snapshot_time','快照时间','及时性','分区延迟 3.1h','全表','跟进中']],
      verdict:'54/210 异常字段，行数环比 -9%，主要来自小时批快照完整性。负库存需先确认是否为业务允许的冲销记录。',
      actions:[['P0','确认负库存口径，配置白名单或写入拦截','郑浩然 · 仓储域','11-07'],
               ['P1','补齐批次号写入链路并回溯近 7 天分区','王一诺 · 数据开发','11-12'],
               ['P1','快照任务延迟告警接入运维平台','刘志强 · 业务负责人','11-11']]},
    'dws_qms_inspection':{domain:'质量域',src:'QMS 质检系统',dqi:79,delta:-2,dims:[78,72,68,90,81,83],fuse:0,
      issues:[
        ['defect_code','缺陷代码','完整性','空值 208 行','208','跟进中'],
        ['inspection_result','检验结果','有效性','枚举不一致 41 行','41','跟进中'],
        ['batch_no','批次号','一致性','与 MES 批次映射差异 33 行','33','跟进中'],
        ['sample_time','采样时间','及时性','周更批次延迟 12h','全表','已解决']],
      verdict:'22/96 异常字段、5/8 规则通过；周更任务在 10-30 批次出现延迟，口径一致性是当前主要风险。',
      actions:[['P1','统一检验结果枚举字典并发布 v1.1','何静 · 质量域','11-11'],
               ['P1','缺陷码源端补录，覆盖近 30 天分区','宋雨薇 · 数据开发','11-13'],
               ['P2','复核 MES 批次映射规则','刘志强 · 业务负责人','11-18']]},
    'dim_mdm_customer':{domain:'营销域',src:'CRM 客户管理',dqi:96,delta:2,dims:[99,97,96,100,94,92],fuse:0,
      issues:[
        ['phone_md5','手机号摘要','有效性','历史格式脏数据 3 行','3','确认无问题'],
        ['city_code','城市编码','一致性','与标准映射差异 1 行','1','已解决'],
        ['channel_code','渠道编码','完整性','字段备注缺失','—','确认无问题']],
      verdict:'本周期 0 异常字段、6/6 规则通过、行数环比 +3%，无质量风险；仅剩元数据与历史脏数据归档项。',
      actions:[['P2','补充 city_code 业务备注与口径说明','王思远 · 营销域','11-20'],
               ['P2','归档 3 行历史脏数据说明','马海容 · 质量治理','11-14']]},
    'dwd_plm_vehicle_model':{domain:'研发域',src:'PLM 产品生命周期',dqi:68,delta:-6,dims:[55,66,62,91,70,74],fuse:1,
      issues:[
        ['legacy_erp_code','旧 ERP 编码','完整性','全表 100% 空值 · 已持续 118 天','341,838','已熔断'],
        ['vehicle_model_name','车型名称','完整性','空值 344 行 · 乱码 2 行','346','跟进中'],
        ['vehicle_price','车型指导价','有效性','价格越界 41 行','41','跟进中'],
        ['brand_code','品牌代码','有效性','枚举域外值 12 行','12','跟进中'],
        ['update_time','更新时间','及时性','延迟约 31h · 超 SLA','全表','跟进中']],
      verdict:'98/126 异常字段、行数环比 -42%，强规则 legacy_erp_code 非空校验熔断未解除。需先决策字段废弃或恢复补数，再排查 PLM 同步链路丢批。',
      actions:[['P0','决策 legacy_erp_code 废弃或补数，解除下游熔断','张启明 · 研发域','11-07'],
               ['P0','排查 PLM 同步链路丢批（-42%）并回溯分区','王一诺 · 数据开发','11-08'],
               ['P1','车型名称空值源端补录，复检动态区间规则 V1.1','马海容 · 质量治理','11-13']]},
    'ods_mes_product_trace':{domain:'制造域',src:'MES 制造执行',dqi:87,delta:1,dims:[92,88,90,84,86,82],fuse:0,
      issues:[
        ['equip_id','设备编号','一致性','与设备主数据差异 18 行','18','跟进中'],
        ['ts','时间戳','及时性','时区不一致 9 行','9','跟进中'],
        ['trace_id','追溯单号','唯一性','重复主键 6 组','6','已解决'],
        ['process_code','工序编码','完整性','字段备注缺失','—','确认无问题']],
      verdict:'16/318 异常字段、9/9 规则通过，整体稳定；接入层时间戳时区与设备编码映射需统一，避免下游汇总口径偏差。',
      actions:[['P1','统一时间戳时区为 UTC+8 并回溯历史分区','赵敏书 · 制造域','11-11'],
               ['P2','补齐设备编码与主数据映射','宋雨薇 · 数据开发','11-17'],
               ['P2','复核 trace_id 重复 6 组并归档结论','陈晨 · 质量治理','11-14']]}
  };
  function _rptEsc(v){return String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  function _rptPill(t){
    var c = t==='已解决'?'g':t==='跟进中'?'a':t==='已熔断'?'r':'n';
    return '<span class="rpt-pill '+c+'">'+_rptEsc(t)+'</span>';
  }
  function downloadTblRpt(){
    try{
      var body=document.getElementById('tblRptBody');
      var sub=body.querySelector('.rpt-sub')?body.querySelector('.rpt-sub').textContent:'质量报告';
      var en=(sub.split(' · ')[0]||'table').trim();
      var clone=body.cloneNode(true),q1=clone.querySelector('.rpt-x'),q2=clone.querySelector('.rpt-head .btn-query'),q3=clone.querySelector('.rpt-foot .btn-ghost');
      if(q1)q1.remove();if(q2)q2.remove();if(q3)q3.remove();
      var css='',sh=document.styleSheets,k,j;
      for(k=0;k<sh.length;k++){
        try{var rs=sh[k].cssRules;for(j=0;j<rs.length;j++){css+=rs[j].cssText+'\n';}}catch(e){}
      }
      css+='body{background:#fff;padding:24px;}.rpt-body{overflow:visible !important;}.rpt-head,.rpt-meta,.rpt-body,.rpt-foot{max-width:880px;margin-left:auto;margin-right:auto;}.rpt-foot{margin-bottom:16px;}';
      var doc='<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><title>DataGuard 质量报告 · '+en+'</title><style>'+css+'<'+'/style></head><body>'+clone.innerHTML+'<'+'/body></html>';
      var blob=new Blob([doc],{type:'text/html;charset=utf-8'});
      var a=document.createElement('a');
      a.href=URL.createObjectURL(blob);
      a.download='DataGuard-质量报告-'+en+'-20261106.html';
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      setTimeout(function(){URL.revokeObjectURL(a.href);},3000);
      toast('报告已导出 · 可用浏览器打开并打印为 PDF');
    }catch(e){toast('报告导出失败，请使用浏览器打印（示例环境）');}
  }
  function openTblReport(ev, el){
    if(ev)ev.stopPropagation();
    var tr=(el&&el.closest)?el.closest('tr'):null, td=tr?tr.querySelectorAll('td'):[];
    var nm=tr&&tr.querySelector('.sub')?tr.querySelector('.sub').textContent.trim():'车型主数据';
    var en=tr&&tr.querySelector('.en')?tr.querySelector('.en').textContent.trim():'dwd_plm_vehicle_model';
    var m=RPT_META[en]||RPT_META['dwd_plm_vehicle_model'];
    var g=function(k,d){return td.length>k?td[k].textContent.replace(/\s+/g,' ').trim():d;};
    var layer=g(3,'dwd'), freq=g(4,'日更'), win=g(6,'近30天'), owner=g(11,'张启明'), dev=g(13,'王一诺');
    var fpair=g(7,'98/126').split('/'), rpair=g(9,'7/8').split('/'), vpair=g(8,'12.3万/-42%').split('/');
    var badF=parseInt(fpair[0],10)||0, allF=parseInt(fpair[1],10)||1;
    var passR=parseInt(rpair[0],10)||0, allR=parseInt(rpair[1],10)||1, failR=allR-passR;
    var vol=vpair[0]||'—', chg=vpair[1]||'—';
    var rate=(Math.round(passR/allR*1000)/10).toFixed(1);
    var strongT=Math.max(1,Math.round(allR*0.4)), weakT=Math.max(1,allR-strongT);
    var strongF=Math.min(failR,strongT), weakF=Math.max(0,failR-strongF);
    var strongP=strongT-strongF, weakP=weakT-weakF;
    var band=m.dqi>=90?['优','g']:m.dqi>=80?['良','t']:m.dqi>=70?['需关注','a']:['高危','r'];
    var dcls=m.delta>=0?'up':'down', dtxt=(m.delta>=0?'+':'')+m.delta;
    var no=tr?String(tr.rowIndex).padStart(2,'0'):'07';
    var chgCls=(chg.indexOf('-')>=0)?'down':'up';
    var H=[];

    /* Header */
    H.push('<div class="rpt-head"><div><div class="rpt-t">质量报告 <em>· 表维度</em></div>'
      +'<div class="rpt-sub"><span class="mono">'+_rptEsc(en)+'</span> · '+_rptEsc(nm)+' · 报告编号 DG-TR-20261106-'+no+'</div></div>'
      +'<div class="rpt-act"><button class="btn-query" onclick="downloadTblRpt()">⤓ 下载报告</button>'
      +'<span class="rpt-x" onclick="closeTblRpt()">✕</span></div></div>');

    /* Meta strip */
    H.push('<div class="rpt-meta">'
      +'<div class="mi"><label>报告周期</label><b>2026-10-30 ~ 11-05</b></div>'
      +'<div class="mi"><label>生成时间</label><b>2026-11-06 08:30</b></div>'
      +'<div class="mi"><label>检测数据范围</label><b>'+_rptEsc(win)+'</b></div>'
      +'<div class="mi"><label>数据 Owner</label><b>'+_rptEsc(owner)+'</b></div>'
      +'<div class="mi"><label>业务域 / 源系统</label><b>'+_rptEsc(m.domain)+' / '+_rptEsc(m.src)+'</b></div>'
      +'<div class="mi"><label>更新频率 / 分层</label><b>'+_rptEsc(freq)+' / '+_rptEsc(layer.toUpperCase())+'</b></div>'
      +'</div>');

    H.push('<div class="rpt-body">');

    /* 01 概览 */
    H.push('<div class="rpt-sec"><i>01</i>质量概览 <small>本周期核心指标</small></div>'
      +'<div class="rpt-kpis">'
      +'<div class="rpt-kpi"><div class="lb">DQI 综合评分</div><div class="vl">'+m.dqi+'<small> / 100</small></div>'
        +'<div class="ft"><span class="rpt-pill '+band[1]+'">'+band[0]+'</span><span class="'+dcls+'">环比 '+dtxt+'</span></div></div>'
      +'<div class="rpt-kpi"><div class="lb">规则通过率</div><div class="vl">'+rate+'<small>%</small></div>'
        +'<div class="ft">'+passR+' / '+allR+' 条通过 · 未通过 '+failR+'</div></div>'
      +'<div class="rpt-kpi"><div class="lb">异常字段</div><div class="vl">'+badF+'<small> / '+allF+'</small></div>'
        +'<div class="ft">占比 '+(badF/allF*100).toFixed(1)+'% · '+(badF===0?'本周期无异常':'已纳入治理闭环')+'</div></div>'
      +'<div class="rpt-kpi"><div class="lb">表行数（本周期）</div><div class="vl" style="font-size:20px;">'+_rptEsc(vol)+'</div>'
        +'<div class="ft"><span class="'+chgCls+'">环比 '+_rptEsc(chg)+'</span> · '+_rptEsc(freq)+'</div></div>'
      +'</div>'
      +'<div class="rpt-note">DQI 档位：≥90 优 / 80~89 良 / 70~79 需关注 / &lt;70 高危；评分按六维加权，环比对比上一自然周。</div>');

    /* 02 六维度 */
    var minI=0, dhtml='';
    for(var d=0;d<6;d++){
      if(m.dims[d]<m.dims[minI])minI=d;
      var v=m.dims[d], bc=v<70?'risk':v<80?'low':'';
      dhtml+='<div class="rpt-dim"><span class="dn"><i style="background:'+RPT_DIMS[d][1]+'"></i>'+RPT_DIMS[d][0]+'</span>'
        +'<span class="dv">'+v+'</span><div class="bar"><span class="'+bc+'" style="width:'+v+'%"></span></div></div>';
    }
    H.push('<div class="rpt-sec"><i>02</i>六维度评分 <small>单维满分 100</small></div>'
      +'<div class="rpt-dims">'+dhtml+'</div>'
      +'<div class="rpt-note">最短板：'+RPT_DIMS[minI][0]+' '+m.dims[minI]+' 分；维度口径与「质量档案 · 字段明细」一致，低于 80 分的维度已列入整改建议。</div>');

    /* 03 规则执行 */
    H.push('<div class="rpt-sec"><i>03</i>规则执行汇总 <small>按规则强度分层统计</small></div>'
      +DGTable.head({"mode":"struct","attrs":[["class","rpt-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody><tr><td>强规则（阻断）</td><td class=\"num\">"},"colRaw":"<colgroup><col style=\"width:17%\"><col style=\"width:8%\"><col style=\"width:8%\"><col style=\"width:9%\"><col style=\"width:10%\"><col style=\"width:48%\"></colgroup>","theadRaw":"<thead><tr><th>规则强度</th><th>总数</th><th>通过</th><th>未通过</th><th>通过率</th><th>执行说明</th></tr></thead>"})+strongT+'</td><td class="num">'+strongP+'</td><td class="num '+(strongF?'neg':'')+'">'+strongF+'</td><td class="num">'+(strongP/strongT*100).toFixed(0)+'%</td>'
        +'<td>主键唯一 / 非空等阻断类校验'+(m.fuse?' · <span style="color:var(--red-deep);font-weight:600;">已有 1 条规则触发熔断，下游调度被阻断</span>':' · 本周期无熔断')+'</td></tr>'
      +'<tr><td>弱规则（告警）</td><td class="num">'+weakT+'</td><td class="num">'+weakP+'</td><td class="num '+(weakF?'neg':'')+'">'+weakF+'</td><td class="num">'+(weakP/weakT*100).toFixed(0)+'%</td>'
        +'<td>枚举 / 区间 / 格式 / 时效等告警类校验 · 异常进入「告警与任务」闭环</td></tr>'
      +'</tbody><tfoot><tr><td>合计</td><td class="num">'+allR+'</td><td class="num">'+passR+'</td><td class="num '+(failR?'neg':'')+'">'+failR+'</td><td class="num">'+rate+'%</td>'
        +'<td>检测数据范围 '+_rptEsc(win)+' · 每日 06:10 调度 · 配置人 '+_rptEsc(dev)+'</td></tr></tfoot></table>');

    /* 04 问题字段 TOP */
    var ih='';
    for(var k=0;k<m.issues.length;k++){
      var it=m.issues[k];
      ih+='<tr><td><span class="mono">'+_rptEsc(it[0])+'</span><br><span style="color:var(--ink-3);">'+_rptEsc(it[1])+'</span></td>'
        +'<td>'+_rptEsc(it[2])+'</td><td>'+_rptEsc(it[3])+'</td><td class="num">'+_rptEsc(it[4])+'</td><td>'+_rptPill(it[5])+'</td></tr>';
    }
    H.push('<div class="rpt-sec"><i>04</i>问题字段 TOP'+m.issues.length+' <small>按影响行数与业务优先级排序</small></div>'
      +DGTable.head({"mode":"struct","attrs":[["class","rpt-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"colRaw":"<colgroup><col style=\"width:29%\"><col style=\"width:11%\"><col style=\"width:32%\"><col style=\"width:12%\"><col style=\"width:16%\"></colgroup>","theadRaw":"<thead><tr><th>字段</th><th>质量维度</th><th>客观检测值</th><th>影响行数</th><th>处理状态</th></tr></thead>"})+ih+'</tbody></table>'
      +'<div class="rpt-note">全表异常字段 '+badF+' 个；状态口径：跟进中 / 已解决 / 确认无问题 / 已熔断。完整字段清单可在「质量档案 · 字段明细」查看并下钻异常行。</div>');

    /* 05 结论与整改 */
    var ah='';
    for(var a=0;a<m.actions.length;a++){
      var ac=m.actions[a];
      ah+='<div class="rpt-act"><span class="prio p'+ac[0].slice(1)+'">'+ac[0]+'</span>'
        +'<div class="ax">'+_rptEsc(ac[1])+'<span>责任方 '+_rptEsc(ac[2])+' · 完成时限 2026-'+_rptEsc(ac[3])+'</span></div></div>';
    }
    H.push('<div class="rpt-sec"><i>05</i>结论与整改建议 <small>按 P0 / P1 / P2 分级跟进</small></div>'
      +'<div class="rpt-verdict"><b style="color:var(--ink);">结论：</b>'+_rptEsc(m.verdict)+'</div>'
      +'<div class="rpt-acts">'+ah+'</div>');

    H.push('</div>');
    H.push('<div class="rpt-foot"><span>统计口径：DQI = 完整性 25% + 有效性 20% + 及时性 15% + 唯一性 15% + 准确性 15% + 一致性 10% · 数据来源 DataGuard 检测引擎 v2.3 · 仅供内部质量治理使用</span>'
      +'<button class="btn-ghost" onclick="closeTblRpt()">关闭</button></div>');

    document.getElementById('tblRptBody').innerHTML=H.join('');
    document.getElementById('tblRptModal').classList.add('show');
  }
  function closeTblRpt(){document.getElementById('tblRptModal').classList.remove('show');}
  (function(){
    var m=document.getElementById('tblRptModal');
    if(m)m.addEventListener('click',function(e){if(e.target===m)closeTblRpt();});
  })();

  /* ---------- 登录页 ---------- */
  var EYE_ON = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M1.3 8S3.6 3.6 8 3.6 14.7 8 14.7 8 12.4 12.4 8 12.4 1.3 8 1.3 8Z" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/></svg>';
  var EYE_OFF = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M1.3 8S3.6 3.6 8 3.6 14.7 8 14.7 8 12.4 12.4 8 12.4 1.3 8 1.3 8Z" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/><path d="M2.4 2.4l11.2 11.2" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  function loginTab(k){
    var tabs=document.querySelectorAll('.login-tab');
    if(tabs.length<2) return;
    tabs[0].classList.toggle('on', k==='acc');
    tabs[1].classList.toggle('on', k==='qr');
    document.getElementById('pane-acc').classList.toggle('on', k==='acc');
    document.getElementById('pane-qr').classList.toggle('on', k==='qr');
  }
  function togglePwd(el){
    var i=document.getElementById('liPwd');
    var show = i.type==='password';
    i.type = show ? 'text' : 'password';
    el.innerHTML = show ? EYE_OFF : EYE_ON;
  }
  function clearErr(){
    var e=document.getElementById('liErr');
    if(e) e.classList.remove('on');
    var u=document.getElementById('liUser'), p=document.getElementById('liPwd');
    if(u) u.classList.remove('bad');
    if(p) p.classList.remove('bad');
  }
  function doLogin(){
    var u=document.getElementById('liUser'), p=document.getElementById('liPwd');
    var e=document.getElementById('liErr'), b=document.getElementById('btnLogin');
    if(!u||!p||!b) return;
    var bad = !u.value.trim() ? u : (!p.value.trim() ? p : null);
    if(bad){ e.classList.add('on'); bad.classList.add('bad'); bad.focus(); return; }
    clearErr();
    b.disabled=true; b.textContent='登录中…';
    setTimeout(function(){
      b.disabled=false; b.textContent='登 录';
      showPage('list');
      toast('已登录：'+u.value.trim()+' · 数据质量组');
    },540);
  }
  /* ---------- 初始 ---------- */
  applyFilters();
  applyA();
  obRenderList();
  (function(){
    var h=location.hash.replace('#','');
    if(h&&document.getElementById('page-'+h)) showPage(h);
  })();
