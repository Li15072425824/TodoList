/* ============================================================
   v120 · 接入治理（intake-gate）：接入体检报告 → 入湖准入判定 → 整改转问题单
   独立页 #page-intake，挂在「质量体检」组下（体检记录之后）
   ============================================================ */
(function(){
  if(window.__DG_INTAKE__) return;
  window.__DG_INTAKE__=true;
  function $(id){return document.getElementById(id);}
  function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  /* ---------- 演示数据 ---------- */
  var SCRM_TABS=['scrm_t_cf_moment','scrm_t_cf_moment_user','scrm_t_crm_customer_group_active_count','scrm_t_crm_customer_touchpoint','scrm_t_crm_lead'];
  var SCRM_SCHEMA='dwd_scrm_voyah';
  var DMS_TABS=['ods_dms_vehicle_order','ods_dms_vehicle_plan','ods_dms_part_stock','ods_dms_dealer_info','ods_dms_sales_trace','ods_dms_quality_feedback'];
  var REPORTS=[
    {id:'intake-20261109144953-9bf413',dom:'dms_ods',set:'dms_ods（6 张表）',grade:'B',score:82,tables:6,st:'completed',tabs:DMS_TABS,schema:''},
    {id:'20260914_141925_a27bbf66',dom:'s3voyah.scrm_dwd',set:'s3voyah.scrm_dwd（5 张表）',grade:'D',score:53,tables:5,st:'done',tabs:SCRM_TABS,schema:SCRM_SCHEMA},
    {id:'20260914_125104_96134357',dom:'s3voyah.scrm_dwd',set:'s3voyah.scrm_dwd（5 张表）',grade:'D',score:59,tables:5,st:'done',tabs:SCRM_TABS,schema:SCRM_SCHEMA},
    {id:'20260914_105705_eabb094b',dom:'s3voyah.scrm_dwd',set:'s3voyah.scrm_dwd（5 张表）',grade:'C',score:65,tables:5,st:'done',tabs:SCRM_TABS,schema:SCRM_SCHEMA},
    {id:'20260914_103441_a1202799',dom:'-',set:'-',grade:'-',score:'-',tables:5,st:'done',tabs:[],schema:''},
    {id:'20260914_102636_b4e2dc3c',dom:'s3voyah.scrm_dwd',set:'s3voyah.scrm_dwd（5 张表）',grade:'D',score:52,tables:5,st:'done',tabs:SCRM_TABS,schema:SCRM_SCHEMA},
    {id:'20260914_106436_b6185d1e',dom:'s3voyah.scrm_dwd',set:'s3voyah.scrm_dwd（5 张表）',grade:'D',score:50,tables:5,st:'done',tabs:SCRM_TABS,schema:SCRM_SCHEMA}
  ];
  var ITEMS=[
    {item:'必填率',th:'&gt;= 95.0000',sev:'warn',owner:'源端整改'},
    {item:'主键唯一性',th:'== 0.0000',sev:'block',owner:'源端整改'},
    {item:'枚举合法率',th:'&gt;= 98.0000',sev:'warn',owner:'源端整改'},
    {item:'时效性(分区新鲜度)',th:'fres 1.0000',sev:'warn',owner:'local'}
  ];
  var EVI='未指定校验字段（gate_field 缺失）';
  var batches=[
    {name:'ATT-2026-1030-01',report:'20260914_141925_a27bbf66',dom:'-',layer:'dwd',src:'-',tabs:SCRM_TABS,schema:SCRM_SCHEMA,state:'未判定',detail:null}
    ,{name:'ATT-2026-1125-02',report:'20260914_102636_b4e2dc3c',dom:'-',layer:'ods',src:'-',tabs:['ods_plm_work_order','ods_plm_bom_snapshot','ods_plm_route'],schema:'ods_plm_voyah',state:'未判定',detail:null,passMode:true}
  ];
  var V={cur:0,step:1,running:false,checked:{}};
  var TKSEQ=0;

  function rep0(){return batches[V.cur]||null;}
  function repById(id){for(var i=0;i<REPORTS.length;i++){if(REPORTS[i].id===id)return REPORTS[i];}return null;}

  /* ---------- 判定 ---------- */
  function judge(b){
    var rows=[];
    b.tabs.forEach(function(t){
      var full=(b.schema?b.schema+'.':'')+t;
      ITEMS.forEach(function(it){
        rows.push({tbl:full,item:it.item,metric:'-',th:it.th,sev:it.sev,res:(b.passMode?'通过':'不通过'),owner:it.owner,evi:(b.passMode?'实测满足阈值（演示）':EVI),tk:''});
      });
    });
    b.detail=rows;
    var blocked=0,cond=0,pass=0;
    b.tabs.forEach(function(t,i){
      var seg=rows.slice(i*ITEMS.length,(i+1)*ITEMS.length);
      var hasBlock=seg.some(function(r){return r.sev==='block'&&r.res==='不通过';});
      var hasWarn=seg.some(function(r){return r.sev==='warn'&&r.res==='不通过';});
      if(hasBlock)blocked++;else if(hasWarn)cond++;else pass++;
    });
    b.conc={pass:pass,cond:cond,blocked:blocked};
    b.state=blocked?'拦截':(cond?'有条件':'通过');
  }

  /* ---------- 渲染 ---------- */
  function gradeHtml(g,s){
    if(!g||g==='-')return '<span class="ig-g n">- -</span>';
    return '<span class="ig-g g'+g+'">'+g+'</span> <span class="ig-sc">'+s+'</span>';
  }
  function stepsHtml(){
    var names=['选报告建批次','运行准入判定','三态结论','整改转问题单'];
    var h='<div class="ig-steps">';
    names.forEach(function(n,i){
      var no=i+1;
      h+='<div class="ig-step'+(V.step===no?' on':'')+'" onclick="igStep('+no+')"><span class="n">'+no+'</span>'+n+'</div>';
    });
    return h+'</div>';
  }
  function statsHtml(b){
    var c=b&&b.conc?b.conc:null;
    var pass=c?c.pass:0, cond=c?c.cond:0, blk=c?c.blocked:0;
    var concTxt=c?(b.state):'未判定';
    var concCls=c&&b.state==='拦截'?' bad':'';
    return '<div class="ig-stats">'
      +'<div class="ig-stat"><div class="v">'+pass+'</div><div class="l">通过 pass</div></div>'
      +'<div class="ig-stat"><div class="v oc">'+cond+'</div><div class="l">有条件 conditional</div></div>'
      +'<div class="ig-stat'+(blk?' hit':'')+'"><div class="v bad">'+blk+'</div><div class="l">拦截 blocked</div></div>'
      +'<div class="ig-stat'+concCls+'"><div class="v'+(c&&b.state==='拦截'?' bad':(c?'':''))+'">'+concTxt+'</div><div class="l">批次结论</div></div>'
      +'</div>';
  }
  function detailHtml(b){
    if(!b||!b.detail){
      return '<div class="ig-det-hd">判定明细 · 0 项</div><div class="ig-none">无判定明细</div>';
    }
    var sel=0;for(var k in V.checked){if(V.checked[k])sel++;}
    var h='<div class="ig-det-hd">判定明细 · '+b.detail.length+' 项'
      +'<label class="ig-allchk"><input type="checkbox" id="igChkAll"'+(sel&&sel===b.detail.length?' checked':'')+' onchange="igChkAll(this.checked)"> 全选可转单项</label>'
      +(sel?'<button class="ig-mini solid" onclick="igTransfer()">转质检工单（'+sel+'）</button>':'')
      +'</div>';
    h+='<div class="ig-tblwrap"><table class="tbl ig-tbl"><colgroup><col style="width:30%"><col style="width:14%"><col style="width:7%"><col style="width:11%"><col style="width:8%"><col style="width:8%"><col style="width:9%"><col style="width:9%"><col style="width:4%"></colgroup>'
      +'<thead><tr><th style="padding-left:34px;">表</th><th>准入项</th><th>实测</th><th>阈值</th><th>严重度</th><th>结论</th><th>责任方</th><th>证据</th><th>转单</th></tr></thead><tbody>';
    b.detail.forEach(function(r,i){
      h+='<tr class="'+(r.res==='不通过'?'bad':'')+'">'
        +'<td style="padding-left:34px;"><input type="checkbox" class="ig-chk" data-i="'+i+'"'+(V.checked[i]?' checked':'')+' onchange="igChk('+i+',this.checked)"> <span class="mono">'+esc(r.tbl)+'</span></td>'
        +'<td>'+esc(r.item)+'</td><td class="mono">'+r.metric+'</td><td class="mono">'+r.th+'</td>'
        +'<td><span class="ig-sev '+r.sev+'">'+r.sev+'</span></td>'
        +'<td>'+(r.res==='通过'?'<span style="color:#16a34a;font-weight:600;">通过</span>':'<span class="ig-fail">'+r.res+'</span>')+'</td>'
        +'<td>'+esc(r.owner)+'</td><td class="ig-evi">'+esc(r.evi)+'</td>'
        +'<td>'+(r.tk?'<span class="ig-tk">'+esc(r.tk)+'</span>':'—')+'</td></tr>';
    });
    h+='</tbody></table></div>';
    return h;
  }
  function rightHtml(){
    var b=rep0();
    if(!b){
      return '<div class="ig-right"><div class="ig-empty"><svg width="34" height="34" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9.2" stroke="var(--ink-4)" stroke-width="1.4"></circle><path d="M8.4 12.3l2.5 2.5 4.9-5.2" stroke="var(--ink-4)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path></svg><p>从左侧选择批次，或新建一个接入批次并开始入湖准入判定。</p></div></div>';
    }
    var r=repById(b.report);
    var meta='报告 '+esc(b.report)+' · '+esc(b.dom)+' '+b.tabs.length+' 张表 · 来源 '+esc(b.src)+' 层 '+esc(b.layer)+(b.launched?' · <span style="color:#16a34a;font-weight:600;">已上线 · 纳入监控</span>':'');
    var h='<div class="ig-right"><div class="ig-rhd"><div><div class="ig-bname">'+esc(b.name)+'</div><div class="ig-bmeta">'+meta+'</div></div>'
      +'<div class="ig-rbtns"><button class="ig-btn solid" onclick="igRun()">'+(V.running?'判定中…':'运行准入判定')+'</button><button class="ig-btn ghost" onclick="igRerun()">复检</button>'+((b.detail&&(b.state==='通过'||b.state==='有条件'))?'<button class="ig-btn solid" style="margin-left:8px;" onclick="igLaunch()">'+(b.launched?'已上线 · 纳入监控':'上线 · 纳入监控')+'</button>':'')+'</div></div>'
      +statsHtml(b)
      +'<div class="ig-note" style="margin:-4px 0 8px;">达标门槛 · 综合得分 ≥90 达标（通过）· 80–89 有条件通过（整改后复检）· &lt;80 不达标（拦截接入）；「有条件」须整改并复检通过后方可上线。</div>'
      +detailHtml(b);
    /* 步骤 4：转单记录 */
    if(V.step===4){
      var tks=[];
      (b.detail||[]).forEach(function(x){if(x.tk)tks.push(x);});
      if(tks.length){
        h+='<div class="ig-card2"><div class="ig-sec2">转单记录 · '+tks.length+' 项 <span class="ig-note2">已同步质检工单 · 与质量工作台闭环打通</span></div><table class="tbl ig-tbl"><thead><tr><th>工单号</th><th>表</th><th>准入项</th><th>责任方</th><th>状态</th></tr></thead><tbody>';
        tks.forEach(function(x){h+='<tr><td class="mono ig-tk">'+esc(x.tk)+'</td><td class="mono">'+esc(x.tbl)+'</td><td>'+esc(x.item)+'</td><td>'+esc(x.owner)+'</td><td><span class="ig-st2">待整改</span></td></tr>';});
        h+='</tbody></table></div>';
      }else{
        h+='<div class="ig-card2"><div class="ig-none">暂无转单记录 · 在判定明细中勾选后「转质检工单」，将与质量工作台闭环打通</div></div>';
      }
    }
    h+='</div>';
    return h;
  }
  function listHtml(){
    var h='<div class="ig-list"><div class="ig-lhd">接入批次 <span class="cnt">'+batches.length+'</span></div>';
    batches.forEach(function(b,i){
      h+='<div class="ig-batch'+(V.cur===i?' on':'')+'" onclick="igPick('+i+')"><div class="nm">'+esc(b.name)+'</div><div class="mt">'+esc(b.dom)+' · '+b.tabs.length+' 张表</div><div class="mt">报告 <span class="mono">'+esc(b.report)+'</span></div><div class="stt">'+esc(b.state)+'</div></div>';
    });
    return h+'</div>';
  }
  function render(){
    var c=$('igContent'); if(!c) return;
    var h='<div class="ig-flow"><div><div class="ig-title">接入治理</div><div class="ig-sub">接入体检（出报告） → 入湖准入（基于报告判定） → 整改转问题单 · 与质量工作台闭环打通</div></div>'
      +'<button class="ig-btn ghost sm" onclick="igRefresh()">刷新</button></div>';
    h+='<div class="ig-stages"><div class="ig-stage on"><span class="no">1</span><div><div class="sn">阶段一 · 接入体检</div><div class="sd">出体检报告</div></div></div><span class="ig-arrow">→</span><div class="ig-stage"><span class="no">2</span><div><div class="sn">阶段二 · 入湖准入</div><div class="sd">基于报告判定</div></div></div></div>';
    /* 阶段一：体检报告 */
    h+='<div class="ig-card"><div class="ig-sec-h">体检报告 <span class="cnt">'+REPORTS.length+' 份</span><button class="ig-btn solid sm" style="margin-left:auto;" onclick="igGoOnboard()">去一键体检出报告</button></div>';
    h+='<div class="ig-tblwrap"><table class="tbl ig-tbl"><colgroup><col style="width:24%"><col style="width:15%"><col style="width:24%"><col style="width:8%"><col style="width:7%"><col style="width:10%"><col style="width:12%"></colgroup>'
      +'<thead><tr><th>报告ID</th><th>业务域</th><th>表集</th><th>评级</th><th>表数</th><th>状态</th><th>操作</th></tr></thead><tbody>';
    REPORTS.forEach(function(r){
      h+='<tr><td class="mono">'+esc(r.id)+'</td><td class="mono">'+esc(r.dom)+'</td><td class="mono">'+esc(r.set)+'</td>'
        +'<td>'+gradeHtml(r.grade,r.score)+'</td><td>'+(r.tables||'-')+'</td><td class="ig-stst">'+esc(r.st)+'</td>'
        +'<td><button class="ig-mini" onclick="igRowGate(\''+esc(r.id)+'\')">基于此批建门禁</button></td></tr>';
    });
    h+='</tbody></table></div><div class="ig-note">入湖准入须先有接入体检报告；新建门禁批次时须选择一份报告，表清单自动带出（report_id 串联）。</div></div>';
    /* 阶段二 */
    h+='<div class="ig-sec2"><span>阶段二 · 入湖准入（基于报告判定）</span><button class="ig-btn solid sm" onclick="igOpenModal()">新建接入批次</button></div>';
    h+=stepsHtml();
    h+='<div class="ig-body">'+listHtml()+rightHtml()+'</div>';
    c.innerHTML=h;
  }

  /* ---------- 交互 ---------- */
  window.igRefresh=function(){toast('已刷新 · 演示数据');};
  window.igGoOnboard=function(){showPage('onboard');};
  window.igPick=function(i){V.cur=i;V.step=1;V.checked={};render();};
  window.igStep=function(n){
    var b=rep0();
    if(n===4&&(!b||!b.detail)){toast('请先运行准入判定，产生三态结论后再转问题单');return;}
    if(n===3&&(!b||!b.detail)){toast('该批次尚未运行准入判定');return;}
    V.step=n;render();
  };
  window.igRun=function(){
    var b=rep0(); if(!b) return;
    if(V.running) return;
    V.running=true;V.step=2;V.checked={};render();
    setTimeout(function(){
      judge(b);V.running=false;V.step=3;render();
      toast('准入判定完成 · '+b.conc.blocked+' 张表拦截');
    },700);
  };
  window.igRerun=function(){
    var b=rep0(); if(!b) return;
    b.detail=null;b.conc=null;b.state='未判定';b.launched=false;V.step=1;V.checked={};render();
    toast('已复位 · 可重新运行准入判定');
  };
    window.igLaunch=function(){
    var b=rep0(); if(!b||!b.detail) return;
    if(b.launched){toast('该批次已上线 · 已纳入质量监控');return;}
    b.launched=true;
    var tb=document.getElementById('monTb');
    if(tb){
      var tr=document.createElement('tr');
      var t0=b.tabs[0]||'-';
      tr.innerHTML='<td><div class="fname"><b>'+esc(b.name)+'·上线监控</b><span>mon_'+t0.split('_').pop()+'</span></div></td>'
        +'<td><span style="font-family:var(--mono);font-size:11px;">'+esc(t0)+(b.tabs.length>1?' 等 '+b.tabs.length+' 张':'')+'</span></td>'
        +'<td class="num">'+(b.tabs.length*4)+'</td><td><span style="font-size:11px;color:var(--ink-3);">每日 06:10</span></td>'
        +'<td><span class="stt ok">运行中</span></td><td><span style="font-size:11px;color:var(--ink-3);">刚刚 · 正常</span></td>'
        +'<td><span style="font-size:11px;color:var(--ink-3);">明日 06:10</span></td>'
        +'<td><span class="link" onclick="toast(\'查看监控任务详情（示例）\')">详情</span></td>';
      tb.insertBefore(tr,tb.firstChild);
    }
    render();
    toast('已上线 · 表集已纳入质量监控（监控任务列表已同步）');
  };
  window.igChk=function(i,on){V.checked[i]=on;syncChkBar();};
  window.igChkAll=function(on){
    var b=rep0(); if(!b||!b.detail) return;
    b.detail.forEach(function(r,i){V.checked[i]=on;});
    var box=$('igContent');
    box.querySelectorAll('.ig-chk').forEach(function(c){c.checked=on;});
    syncChkBar();
  };
  function syncChkBar(){
    var b=rep0(); if(!b||!b.detail) return;
    var sel=0;for(var k in V.checked){if(V.checked[k])sel++;}
    var hd=(document.querySelector('#igContent .ig-det-hd'));
    if(!hd) return;
    var old=hd.querySelector('.ig-mini'); if(old) old.remove();
    if(sel){
      var btn=document.createElement('button');
      btn.className='ig-mini solid';btn.onclick=igTransfer;
      btn.textContent='转质检工单（'+sel+'）';
      hd.appendChild(btn);
    }
  }
  window.igTransfer=function(){
    var b=rep0(); if(!b||!b.detail) return;
    var n=0;
    b.detail.forEach(function(r,i){
      if(V.checked[i]&&!r.tk){TKSEQ++;r.tk='TKT-20261125-'+(TKSEQ<10?'0'+TKSEQ:TKSEQ);n++;}
    });
    V.checked={};
    if(n){V.step=4;render();toast('已转 '+n+' 项至质检工单 · 与质量工作台闭环打通');}
    else toast('请先勾选需要转单的判定项');
  };

  /* ---------- 新建接入批次弹窗 ---------- */
  window.igOpenModal=function(pre){
    var old=$('igMask'); if(old) old.remove();
    var opts='<option value="">— 请选择（必填） —</option>';
    REPORTS.forEach(function(r){opts+='<option value="'+esc(r.id)+'"'+(pre===r.id?' selected':'')+'>'+esc(r.id)+'</option>';});
    var m=document.createElement('div');
    m.id='igMask';m.className='ig-mask';
    m.innerHTML='<div class="ig-modal"><div class="ig-mhd"><b>新建接入批次（入湖准入）</b><button class="ig-mini" onclick="igCloseModal()">关闭</button></div>'
      +'<div class="ig-form">'
      +'<div class="fr"><label>关联体检报告 <i>*</i></label><div class="fw"><select id="igRep" onchange="igRepPick()">'+opts+'</select></div></div>'
      +'<div class="fr"><label>数据源 ds_id</label><div class="fw"><input id="igDs" placeholder="如 voyah"></div></div>'
      +'<div class="fr"><label>来源系统</label><div class="fw"><input id="igSrc" placeholder="如 DMS"></div></div>'
      +'<div class="fr"><label>层 layer</label><div class="fw"><select id="igLayer"><option>ods</option><option selected>dwd</option><option>dim</option><option>ads</option></select></div></div>'
      +'<div class="fr"><label>Schema</label><div class="fw"><input id="igSchema" placeholder="如 dq_ods"></div></div>'
      +'<div class="fr"><label>表清单</label><div class="fw"><textarea id="igTabs" rows="5" placeholder="选报告后自动带出，可改；每行一个表名"></textarea></div></div>'
      +'<div class="fr"><label>校验主字段</label><div class="fw"><input id="igGate" placeholder="适用全部表（可空）"></div></div>'
      +'<div class="fr"><label>报送人</label><div class="fw"><input id="igOwner" placeholder="如 张三"></div></div>'
      +'</div>'
      +'<div class="ig-mft"><button class="ig-btn solid" onclick="igCreate()">创建并进入</button><span class="ig-merr" id="igErr"></span></div>'
      +'<div class="ig-note" style="padding-top:8px;">须先选择一份接入体检报告（阶段一产出）才能建门禁批次。</div></div>';
    document.body.appendChild(m);
    m.addEventListener('click',function(e){if(e.target===m)igCloseModal();});
    if(pre){igRepPick();}
  };
  window.igCloseModal=function(){var m=$('igMask');if(m)m.remove();};
  window.igRepPick=function(){
    var r=repById($('igRep').value);
    $('igTabs').value=(r&&r.tabs.length)?r.tabs.join('\n'):'';
    if(r){if(!$('igDs').value)$('igDs').value=r.dom==='-'?'voyah':r.dom.split('.')[0]||r.dom;}
  };
  window.igRowGate=function(id){igOpenModal(id);};
  window.igCreate=function(){
    var rid=$('igRep').value;
    if(!rid){$('igErr').textContent='须先选择一份接入体检报告（阶段一产出）';return;}
    var tabs=$('igTabs').value.split('\n').map(function(s){return s.trim();}).filter(Boolean);
    if(!tabs.length){$('igErr').textContent='表清单为空：请选择报告自动带出，或手工填写表名';return;}
    var r=repById(rid);
    var n=batches.length+1;
    var name='ATT-2026-1125-'+(n<10?'0'+n:n);
    batches.unshift({name:name,report:rid,dom:$('igDs').value||'-',layer:$('igLayer').value,src:$('igSrc').value||'-',tabs:tabs,schema:$('igSchema').value||r.schema,state:'未判定',detail:null});
    igCloseModal();
    V.cur=0;V.step=1;V.checked={};render();
    toast('已创建接入批次 '+name+' · 可运行准入判定');
  };

  function boot(){render();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0);});else setTimeout(boot,0);
})();
