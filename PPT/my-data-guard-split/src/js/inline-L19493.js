
/* ===== P0 · 工单处理闭环 + 治理成效回流 ===== */
(function(){
  var KEY='dg_ticket_v1';
  var SEED=[
    {id:'WO-101901',alt:'ALT-2102',attr:'数据中台',tbl:'dwd_plm_vehicle_model',title:'车型主数据环比跌幅 -42%，疑上游同步任务断流',pri:'P0',st:'待处理',owner:'马海容',ts:'10-22 09:05',before:82,after:null,hit:0,logs:[],res:'',note:''},
    {id:'WO-101902',alt:'ALT-2103',attr:'源头系统',tbl:'dim_mdm_supplier',title:'供应商主数据更新延迟 52h，源头 MES 接口积压',pri:'P0',st:'处理中',owner:'刘志强',ts:'10-22 09:06',before:76,after:null,hit:0,logs:[{t:'10-22 10:30',u:'刘志强',txt:'已联系 MES 团队排查接口积压',act:'接单处理'}],res:'',note:''},
    {id:'WO-101903',alt:'ALT-2104',attr:'源头系统',tbl:'dim_mdm_supplier',title:'核心字段备注缺失 8 个，源头业务未维护',pri:'P1',st:'待处理',owner:'张伟',ts:'10-22 09:07',before:79,after:null,hit:0,logs:[],res:'',note:''},
    {id:'WO-101904',alt:'ALT-2105',attr:'源头系统',tbl:'dim_mdm_supplier',title:'7 天窗口新增 3 个全空字段，源头补数或废弃',pri:'P1',st:'待处理',owner:'刘志强',ts:'10-22 09:08',before:81,after:null,hit:0,logs:[],res:'',note:''},
    {id:'WO-101905',alt:'ALT-2106',attr:'数据中台',tbl:'dws_qms_inspection',title:'质检结果更新延迟 36h，中台调度依赖未触发',pri:'P1',st:'处理中',owner:'刘志强',ts:'10-22 09:09',before:84,after:null,hit:0,logs:[{t:'10-22 11:05',u:'刘志强',txt:'调度依赖已定位，等待中台重跑',act:'接单处理'}],res:'',note:''},
    {id:'WO-101906',alt:'ALT-2107',attr:'数据中台',tbl:'dwd_wms_inventory',title:'库存快照更新延迟临界 1.2h，逼近 SLA',pri:'P2',st:'已复验',owner:'陈晨',ts:'10-22 09:10',before:88,after:99,hit:7.7,logs:[{t:'10-22 12:20',u:'陈晨',txt:'已调整调度周期至 30 分钟',act:'处理完成'},{t:'10-22 15:30',u:'系统',txt:'复验通过 · 质量分 88 → 99',act:'复验通过'}],res:'调度优化',note:'已调整中台调度依赖'},
    {id:'WO-101907',alt:'ALT-2101',attr:'源头系统',tbl:'ods_plm_work_order',title:'工单号主键重复 1,204 行，源头多系统重复推送',pri:'P0',st:'已复验',owner:'王一诺',ts:'10-21 14:20',before:65,after:81,hit:11.2,logs:[{t:'10-21 16:40',u:'王一诺',txt:'源头去重逻辑已上线',act:'处理完成'},{t:'10-22 09:00',u:'系统',txt:'复验通过 · 质量分 65 → 81',act:'复验通过'}],res:'源头去重',note:'PLM 推送增加幂等校验'},
    {id:'WO-101908',alt:'ALT-2099',attr:'源头系统',tbl:'ods_plm_route',title:'工艺类型枚举越界 17 种，源头历史遗留编码',pri:'P1',st:'待处理',owner:'王一诺',ts:'10-21 09:30',before:72,after:null,hit:0,logs:[],res:'',note:''}
  ];
  var D=SEED.map(function(x){return JSON.parse(JSON.stringify(x));});
  var CUR=null,FILT='all';
  try{var r=localStorage.getItem(KEY);if(r){var a=JSON.parse(r);if(Array.isArray(a)&&a.length===D.length)D=a;}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(D));}catch(e){}}
  function now(){var d=new Date();return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
  function stCls(s){return s==='待处理'?'miss':s==='处理中'?'check':'ok';}
  function stStyle(s){return s==='处理中'?' style="background:rgba(245,158,11,.12);color:#B45309;"':'';}
  function attrTag(a){return a==='数据中台'?'background:rgba(11,122,122,.1);color:#0B7A7A;':'background:rgba(180,83,9,.1);color:#B45309;';}
  function esc(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  function elStyle(s){return s?' style="'+s+'"':'';}

  /* 工单数据 → DgTable 行模型（Vue 路径） */
  function tkRows(list){
    return list.map(function(t){
      var acts=(t.st==='待处理'||t.st==='处理中')
        ? [{tag:'span',cls:'tk-act',text:'处理',onclick:'tkOpen(\''+t.id+'\')'},
           {tag:'span',cls:'tk-act',style:'margin-left:8px;',text:'详情',onclick:'tkDetail(\''+t.id+'\')'}]
        : (t.st==='已完成'
          ? [{tag:'span',cls:'tk-act',text:'复验',onclick:'tkVerify(\''+t.id+'\')'},
             {tag:'span',cls:'tk-act',style:'margin-left:8px;',text:'详情',onclick:'tkDetail(\''+t.id+'\')'}]
          : [{tag:'span',cls:'tk-act dim',text:'已闭环'},
             {tag:'span',cls:'tk-act',style:'margin-left:8px;',text:'详情',onclick:'tkDetail(\''+t.id+'\')'}]);
      return {cells:[
        {type:'text',  cls:'mono-cell', text:t.id},
        {type:'part',  tag:'span', cls:'link', text:t.alt+' ›', onclick:'showPage(\'alerts\')'},
        {type:'part',  tag:'span', cls:'tag-s', style:attrTag(t.attr), text:t.attr},
        {type:'part',  tag:'span', style:'font-family:var(--mono);font-size:11px;', text:t.tbl},
        {type:'text',  text:t.title},
        {type:'part',  tag:'span', cls:'alert-lv '+t.pri.toLowerCase(), style:'font-size:10px;padding:1px 6px;', text:t.pri},
        {type:'part',  tag:'span', cls:'stt '+stCls(t.st), style:stStyle(t.st)||null, text:t.st},
        {type:'text',  text:t.owner},
        {type:'part',  tag:'span', style:'font-size:11px;color:var(--ink-3);', text:t.ts},
        {type:'seq',   parts:acts}
      ]};
    });
  }
  /* 工单数据 → 原拼接 HTML（Vue 未启用时的回退路径，逐字保持旧输出） */
  function tkHtml(list){
    return list.length?list.map(function(t){
      var acts=(t.st==='待处理'||t.st==='处理中')
        ? '<span class="tk-act" onclick="tkOpen(\''+t.id+'\')">处理</span> <span class="tk-act" style="margin-left:8px;" onclick="tkDetail(\''+t.id+'\')">详情</span>'
        : (t.st==='已完成' ? '<span class="tk-act" onclick="tkVerify(\''+t.id+'\')">复验</span> <span class="tk-act" style="margin-left:8px;" onclick="tkDetail(\''+t.id+'\')">详情</span>'
        : '<span class="tk-act dim">已闭环</span> <span class="tk-act" style="margin-left:8px;" onclick="tkDetail(\''+t.id+'\')">详情</span>');
      return '<tr><td class="mono-cell">'+t.id+'</td>'
        +'<td><span class="link" onclick="showPage(\'alerts\')">'+t.alt+' ›</span></td>'
        +'<td><span class="tag-s" style="'+attrTag(t.attr)+'">'+t.attr+'</span></td>'
        +'<td><span style="font-family:var(--mono);font-size:11px;">'+t.tbl+'</span></td>'
        +'<td>'+esc(t.title)+'</td>'
        +'<td><span class="alert-lv '+t.pri.toLowerCase()+'" style="font-size:10px;padding:1px 6px;">'+t.pri+'</span></td>'
        +'<td><span class="stt '+stCls(t.st)+'"'+stStyle(t.st)+'>'+t.st+'</span></td>'
        +'<td>'+t.owner+'</td><td><span style="font-size:11px;color:var(--ink-3);">'+t.ts+'</span></td><td>'+acts+'</td></tr>';
    }).join(''):'<tr><td colspan="10" style="text-align:center;color:var(--ink-4);padding:24px;">该筛选下暂无工单</td></tr>';
  }
  window.tkRender=function(){
    var list=D.filter(function(t){return FILT==='all'||(FILT==='__mine'?t.owner==='马海容':(FILT==='数据中台'||FILT==='源头系统'?t.attr===FILT:t.st===FILT));});
    if(window.DG&&DG.has('page-ticket-00')){
      DG.setRows('page-ticket-00',tkRows(list));    /* Vue 渲染 */
    }else{
      var tb=document.getElementById('tkBody');if(!tb)return;
      tb.innerHTML=tkHtml(list);                    /* 回退：原拼接 */
    }
    var cs={'待处理':0,'处理中':0,'已完成':0,'已复验':0};D.forEach(function(t){cs[t.st]++;});
    var m={tkNall:D.length,tkNwait:cs['待处理'],tkNdoing:cs['处理中'],tkNdone:cs['已完成'],tkNver:cs['已复验']};
    Object.keys(m).forEach(function(k){var e=document.getElementById(k);if(e)e.textContent=m[k];});
  };
  window.tkFilter=function(el,f){FILT=f;document.querySelectorAll('#tkChips .tk-filt').forEach(function(x){x.classList.remove('on');});if(el)el.classList.add('on');tkRender();};

  function renderDrawer(readonly){
    var t=CUR;if(!t)return;
    var h='<div class="tk-dw-h"><span class="id">'+t.id+'</span>'
      +'<span class="stt '+stCls(t.st)+'"'+stStyle(t.st)+'>'+t.st+'</span>'
      +'<span class="tag-s" style="'+attrTag(t.attr)+'">'+t.attr+'</span>'
      +'<span class="x" onclick="tkClose()">×</span></div><div class="tk-bd">';
    h+='<div class="tk-sec"><h4>基本信息</h4><div class="tk-kv">'
      +'<div class="k">关联告警</div><div class="v">'+t.alt+'</div>'
      +'<div class="k">问题表</div><div class="v" style="font-family:var(--mono);">'+t.tbl+'</div>'
      +'<div class="k">问题标题</div><div class="v">'+esc(t.title)+'</div>'
      +'<div class="k">优先级 / 处理人</div><div class="v">'+t.pri+' · '+t.owner+'</div>'
      +'<div class="k">创建时间</div><div class="v">'+t.ts+'</div>'
      +'<div class="k">治理前质量分</div><div class="v"><b>'+t.before+'</b> 分</div>'
      +'</div></div>';
    h+='<div class="tk-sec"><h4>处理记录 · '+t.logs.length+' 条</h4>';
    h+=t.logs.length?'<div class="tk-tl">'+t.logs.map(function(l){return '<div class="it"><div class="txt"><b>'+l.act+'</b> · '+esc(l.txt)+'</div><div class="meta">'+l.t+' · '+l.u+'</div></div>';}).join('')+'</div>':'<div class="tk-empty">暂无处理记录</div>';
    h+='</div>';
    if(!readonly&&(t.st==='待处理'||t.st==='处理中')){
      h+='<div class="tk-sec"><h4>登记处理</h4><div class="tk-form">'
        +'<div class="row"><div><label>处理结果</label><select id="tkRes"><option value="">请选择</option><option value="源头补数">源头补数</option><option value="调度优化">调度优化</option><option value="规则调整">规则调整</option><option value="源头去重">源头去重</option><option value="误报关闭">误报关闭</option></select></div>'
        +'<div><label>处理人</label><input id="tkOwner" value="'+esc(t.owner)+'"></div></div>'
        +'<label>处理说明</label><textarea id="tkNote" placeholder="填写处理动作、根因与验证方式">'+esc(t.note)+'</textarea>'
        +'<div class="tk-btns"><button class="tk-btn" onclick="tkClose()">取消</button>'
        +'<button class="tk-btn" onclick="tkSaveLog()">保存记录</button>'
        +'<button class="tk-btn solid" onclick="tkFinish()">标记处理完成</button></div></div></div>';
    }
    if(!readonly&&t.st==='已完成'){
      h+='<div class="tk-sec"><h4>复验</h4><div class="tk-form">'
        +'<div style="font-size:11.5px;color:var(--ink-2);line-height:1.8;">处理结果：'+esc(t.res||'—')+'<br>处理说明：'+esc(t.note||'—')+'</div>'
        +'<div class="tk-btns"><button class="tk-btn" onclick="tkClose()">取消</button>'
        +'<button class="tk-btn solid" onclick="tkDoVerify(\''+t.id+'\')">触发复验并重跑规则</button></div></div></div>';
    }
    h+='</div>';
    document.getElementById('tkHead').innerHTML=h.split('</div><div class="tk-bd">')[0]+'</div>';
    document.getElementById('tkBody2').innerHTML=h.indexOf('</div><div class="tk-bd">')>=0?h.split('</div><div class="tk-bd">')[1]:'';
  }
  function openMask(){var m=document.getElementById('tkMask');if(m)m.classList.add('show');}
  window.tkOpen=function(id){CUR=D.filter(function(x){return x.id===id;})[0];if(!CUR)return;renderDrawer(false);openMask();};
  window.tkDetail=function(id){CUR=D.filter(function(x){return x.id===id;})[0];if(!CUR)return;renderDrawer(true);openMask();};
  window.tkClose=function(){var m=document.getElementById('tkMask');if(m)m.classList.remove('show');CUR=null;};
  window.tkSaveLog=function(){
    if(!CUR)return;var res=document.getElementById('tkRes'),note=document.getElementById('tkNote'),ow=document.getElementById('tkOwner');
    var r=res?res.value:'',n=note?note.value.trim():'';
    if(!r&&!n){if(window.toast)toast('请填写处理结果或说明');return;}
    if(ow)CUR.owner=ow.value.trim()||CUR.owner;
    if(r)CUR.res=r;if(n)CUR.note=n;
    CUR.logs.push({t:now(),u:CUR.owner,txt:n||r,act:'登记处理'});
    if(CUR.st==='待处理')CUR.st='处理中';
    save();tkRender();renderDrawer(false);if(window.toast)toast('处理记录已保存');
  };
  window.tkFinish=function(){
    if(!CUR)return;var res=document.getElementById('tkRes'),note=document.getElementById('tkNote'),ow=document.getElementById('tkOwner');
    var r=res?res.value:'',n=note?note.value.trim():'';
    if(!r){if(window.toast)toast('请选择处理结果');return;}
    if(ow)CUR.owner=ow.value.trim()||CUR.owner;
    CUR.res=r;if(n)CUR.note=n;
    CUR.logs.push({t:now(),u:CUR.owner,txt:n||r,act:'处理完成'});
    CUR.st='已完成';save();tkRender();renderDrawer(false);if(window.toast)toast('工单 '+CUR.id+' 已标记为处理完成 · 可触发复验');
  };
  window.tkDoVerify=function(id){
    var t=D.filter(function(x){return x.id===id;})[0];if(!t)return;
    var gain=t.res==='误报关闭'?0:(t.res==='源头去重'?16:11);
    t.after=Math.min(100,t.before+gain);t.hit=+(gain*0.7).toFixed(1);
    t.logs.push({t:now(),u:'系统',txt:'复验通过 · 质量分 '+t.before+' → '+t.after,act:'复验通过'});
    t.st='已复验';save();tkRender();renderDrawer(true);renderImpact();renderVerify();
    if(window.toast)toast('复验通过（模拟重跑）· 质量分提升 '+gain+' 分，已回填治理成效');
  };
  /* P0-1 跨模块写入：告警/反哺生成工单真正落库（同 alt 幂等） */
  window.tkAddTicket=function(o){
    if(!o||!o.alt)return null;
    var dup=D.filter(function(t){return t.alt===o.alt;})[0];
    if(dup){var d={};for(var k in dup)d[k]=dup[k];d._dup=true;return d;}
    var id='WO-'+(new Date().getTime().toString().slice(-6));
    var t={id:id,alt:o.alt,attr:o.attr||'数据中台',tbl:o.tbl||'',title:o.title||'由告警生成',
      pri:o.pri||'P1',st:'待处理',owner:o.owner||'马海容',ts:now(),
      before:o.before||80,after:null,hit:0,logs:[],res:'',note:''};
    D.unshift(t);save();tkRender();
    return t;
  };
  window.tkNew=function(){if(window.toast)toast('新建工单入口：可从告警列表「生成工单」自动创建');if(window.showPage)showPage('alerts');};
  window.tkMine=function(){
    var n=D.filter(function(t){return t.owner==='马海容'&&t.st!=='已复验';}).length;
    FILT='__mine';document.querySelectorAll('#tkChips .tk-filt').forEach(function(x){x.classList.remove('on');});
    tkRender();if(window.toast)toast('我的工单 · 处理人 马海容 · '+n+' 条');
  };

  function vfRows(list,stamp){
    return list.map(function(t){
      return {cells:[
        {type:'text', cls:'mono-cell', text:t.id},
        {type:'part', tag:'span', style:'font-family:var(--mono);font-size:11px;', text:t.tbl},
        {type:'text', text:t.attr},
        {type:'text', text:t.res||'—'},
        {type:'text', text:String(t.before)},
        {type:'part', tag:'b',    text:String(t.after), style:null},
        {type:'part', tag:'span', cls:'up', text:'+'+(t.after-t.before)},
        {type:'part', tag:'span', cls:'vf-stt pass', text:'通过'},
        {type:'text', text:'系统 · '+stamp}
      ]};
    });
  }
  function vfHtml(list,stamp){
    return list.length?list.map(function(t){
      return '<tr><td class="mono-cell">'+t.id+'</td><td><span style="font-family:var(--mono);font-size:11px;">'+t.tbl+'</span></td>'
        +'<td>'+t.attr+'</td><td>'+esc(t.res||'—')+'</td><td>'+t.before+'</td><td><b>'+t.after+'</b></td>'
        +'<td><span class="up">+'+(t.after-t.before)+'</span></td><td><span class="vf-stt pass">通过</span></td><td>系统 · '+stamp+'</td></tr>';
    }).join(''):'<tr><td colspan="9" style="text-align:center;color:var(--ink-4);padding:24px;">暂无复验记录 · 工单处理完成后在此触发复验</td></tr>';
  }
  function renderVerify(){
    var list=D.filter(function(t){return t.st==='已复验';});
    var n=document.getElementById('vfN');if(n)n.textContent=list.length;
    /* 原实现每次渲染调用 now()；保持一致：整批共用一个时间戳 */
    var stamp=now();
    if(window.DG&&DG.has('page-verify-00')){
      DG.setRows('page-verify-00',vfRows(list,stamp));   /* Vue 渲染 */
      return;
    }
    var b=document.getElementById('vfBody');if(!b)return;
    b.innerHTML=vfHtml(list,stamp);                     /* 回退：原拼接 */
  }
  function renderImpact(){
    var list=D.filter(function(t){return t.st==='已复验'&&t.after>t.before;});
    var gains=list.map(function(t){return t.after-t.before;});
    var avg=gains.length?(gains.reduce(function(a,b){return a+b;},0)/gains.length).toFixed(1):'0.0';
    var hit=list.length?(list.reduce(function(a,t){return a+t.hit;},0)/list.length).toFixed(1):'0.0';
    var m={imClosed:list.length,imGain:'+'+avg,imTables:list.length};
    Object.keys(m).forEach(function(k){var e=document.getElementById(k);if(e)e.textContent=m[k];});
    var he=document.getElementById('imHit');if(he)he.innerHTML='+'+hit+'<span style="font-size:13px;">%</span>';
    var b=document.getElementById('imBody');if(b)
      b.innerHTML=list.length?list.map(function(t){return '<tr><td><span style="font-family:var(--mono);font-size:11px;">'+t.tbl+'</span></td><td>'+t.id+'</td><td>'+t.before+'</td><td>'+t.after+'</td><td><span class="up">+'+(t.after-t.before)+'</span></td><td><span class="vf-stt pass">质量提升</span></td></tr>';}).join(''):'<tr><td colspan="6" style="text-align:center;color:var(--ink-4);padding:18px;">暂无复验通过记录 · 完成工单复验后自动回填</td></tr>';
  }
  window.dgImpactRefresh=function(){renderVerify();renderImpact();tkRender();};
  document.addEventListener('DOMContentLoaded',function(){renderVerify();renderImpact();tkRender();});
  setTimeout(function(){renderVerify();renderImpact();tkRender();},400);
})();
