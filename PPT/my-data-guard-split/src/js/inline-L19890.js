
/* ===== P1-3 · 调用反哺：高频违规 → 数据源整改工单 ===== */
(function(){
  var FEED_KEY='dg_fb_ticket_v1';
  var made={};try{made=JSON.parse(localStorage.getItem(FEED_KEY)||'{}');}catch(e){}
  function save(){try{localStorage.setItem(FEED_KEY,JSON.stringify(made));}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var VIOL=[
    {field:'gender_code',name:'性别代码',std:'GB/T 2261.1',tbl:'dim_mdm_supplier',cnt:184,type:'枚举越界',owner:'源头系统'},
    {field:'uscc',name:'统一社会信用代码',std:'GB 32100-2015',tbl:'dim_srm_supplier',cnt:126,type:'格式非法',owner:'源头系统'},
    {field:'mobile',name:'手机号码',std:'企业规范',tbl:'dwd_plm_employee',cnt:97,type:'格式错误',owner:'源头系统'},
    {field:'vehicle_color',name:'车辆颜色代码',std:'Q/VOYAH 012-2025',tbl:'dwd_plm_vehicle',cnt:63,type:'代码集越界',owner:'数据中台'},
    {field:'birth_date',name:'出生日期',std:'GB/T 7408',tbl:'dim_mdm_supplier',cnt:41,type:'日期非法',owner:'源头系统'}
  ];
  function panel(){
    var host=document.getElementById('paneS2Api');if(!host)return null;
    var p=document.getElementById('fbPanel');
    if(!p){
      p=document.createElement('div');p.id='fbPanel';p.className='fb-panel';
      host.appendChild(p);
    }
    return p;
  }
  function render(){
    var p=panel();if(!p)return;
    var total=VIOL.reduce(function(a,v){return a+v.cnt;},0);
    var done=VIOL.filter(function(v){return made[v.field];}).length;
    p.innerHTML='<div class="fb-hd"><h4>调用反哺 · 高频违规字段</h4>'
      +'<span class="sub">近 7 天业务系统调用回流 · 违规 TOP 排行驱动数据源质量提升</span>'
      +'<button class="tk-btn fb-btn" onclick="fbAllTicket()">批量生成整改工单</button></div>'
      +'<div class="fb-flow">标准调用 <b>→</b> 违规回流 <b>→</b> 高频字段排行 <b>→</b> 数据源整改工单 <b>→</b> 反哺提升数据源质量（已转 <b>'+done+'</b> / '+VIOL.length+' 项）</div>'
      +'<div class="fb-stats">'
      +'<div class="fb-stat"><div class="l">违规调用总数</div><div class="n bad">'+total.toLocaleString()+'</div></div>'
      +'<div class="fb-stat"><div class="l">高频违规字段</div><div class="n">'+VIOL.length+'</div></div>'
      +'<div class="fb-stat"><div class="l">涉及标准</div><div class="n">5</div></div>'
      +'<div class="fb-stat"><div class="l">已转整改工单</div><div class="n">'+done+'</div></div></div>'
      +DGTable.head({"mode":"struct","attrs":[["class","fb-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th style=\"width:5%;\">#</th><th>字段 / 数据元</th><th>引用标准</th><th>问题表</th><th>违规类型</th><th>归因方</th><th>调用违规数</th><th>操作</th></tr></thead>"})
      +VIOL.map(function(v,i){
        var barW=Math.round(v.cnt/VIOL[0].cnt*90);
        return '<tr><td class="rank">'+(i+1)+'</td>'
          +'<td><b>'+v.field+'</b><br><span style="font-size:10px;color:var(--ink-4);">'+v.name+'</span></td>'
          +'<td><span class="vd-cat">'+esc(v.std)+'</span></td>'
          +'<td><code style="font-size:10.5px;">'+v.tbl+'</code></td>'
          +'<td class="bad">'+v.type+'</td><td>'+v.owner+'</td>'
          +'<td><b>'+v.cnt+'</b> <span class="fb-bar" style="width:'+barW+'%"></span></td>'
          +'<td><span class="fb-ct'+(made[v.field]?' done':'')+'" onclick="fbTicket(\''+v.field+'\')">'+(made[v.field]?'已转工单 ✓':'生成整改工单')+'</span></td></tr>';
      }).join('')+'</tbody></table>'
      +'<div class="fb-note">反哺机制：业务系统调用校验接口时回流违规数据 → 聚合高频违规字段 → 一键生成数据源整改工单 → 源头修复后标准符合度提升。工单进入「工单管理」闭环处理。</div>';
  }
  window.fbTicket=function(field){
    var v=VIOL.filter(function(x){return x.field===field;})[0];if(!v)return;
    if(made[field]){if(window.toast)toast('整改工单已存在：'+field);return;}
    made[field]={t:new Date().toLocaleString('zh-CN')};save();render();
    var alt='FB-'+field.toUpperCase();
    var t=(typeof window.tkAddTicket==='function')?window.tkAddTicket({
      alt:alt,attr:v.owner,tbl:v.tbl,
      title:'调用反哺：'+v.name+'（'+v.field+'）'+v.type+' '+v.cnt+' 次',
      pri:'P2',owner:(v.owner==='数据中台'?'马海容':'刘志强')}):null;
    if(window.toast)toast('已生成数据源整改工单 '+((t&&t.id)||'')+'（归因：'+v.owner+' · '+v.tbl+'），可在「工单管理」查看');
  };
  window.fbAllTicket=function(){
    var n=0;
    VIOL.forEach(function(v){
      if(made[v.field])return;
      made[v.field]={t:new Date().toLocaleString('zh-CN')};n++;
      if(typeof window.tkAddTicket==='function')window.tkAddTicket({
        alt:'FB-'+v.field.toUpperCase(),attr:v.owner,tbl:v.tbl,
        title:'调用反哺：'+v.name+'（'+v.field+'）'+v.type+' '+v.cnt+' 次',
        pri:'P2',owner:(v.owner==='数据中台'?'马海容':'刘志强')});
    });
    save();render();
    if(window.toast)toast(n?'已批量生成 '+n+' 个数据源整改工单 · 进入工单管理闭环':'全部违规字段均已转整改工单');
  };
  setTimeout(render,550);
  // 切到标准库时确保渲染
  document.addEventListener('DOMContentLoaded',function(){setTimeout(render,600);});
})();
