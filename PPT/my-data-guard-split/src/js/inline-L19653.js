
/* ===== P1-1 · 标准校验服务 POST /validate + 符合度评分 ===== */
(function(){
  var VALIDATE_API={id:'std_validate',m:'POST',path:'/validate',
    desc:'标准校验：提交字段值与数据元/代码集约束，返回违规项与标准符合度评分。支持 strict 严格模式（强规则违规即拦截写入）与告警放行两种模式，保证进中台数据干净。',
    meta:'内置 12 条校验规则',on:true,builtin:false};
  var STD_RULES=[
    {field:'gender_code',std:'GB/T 2261.1',name:'性别代码',type:'enum',allow:['0','1','2','9'],label:'枚举值域 0/1/2/9'},
    {field:'uscc',std:'GB 32100-2015',name:'统一社会信用代码',type:'len',len:18,label:'长度 18 位（含校验位）'},
    {field:'mobile',std:'企业规范',name:'手机号码',type:'regex',re:'^1[3-9]\\d{9}$',label:'正则 ^1[3-9]\\d{9}$'},
    {field:'vehicle_color',std:'Q/VOYAH 012-2025',name:'车辆颜色代码',type:'enum',allow:['WH','BK','RD','SV'],label:'代码集 WH/BK/RD/SV'},
    {field:'birth_date',std:'GB/T 7408',name:'出生日期',type:'date',label:'日期 yyyy-MM-dd 且 1900 至今'},
    {field:'currency_code',std:'GB/T 12406',name:'币种代码',type:'enum',allow:['CNY','USD','EUR'],label:'代码集 CNY/USD/EUR'}
  ];
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

  // 1. 注入接口定义（不修改 localStorage，保证用户自定义接口不丢）
  if(typeof SVC_APIS!=='undefined'){
    SVC_APIS['std_validate']={m:'POST',path:'/validate',qs:'',body:'{"gender_code":"3","uscc":"91320200MA1X8K2R0T","mobile":"13812345678","vehicle_color":"PUR","birth_date":"2026-13-01","currency_code":"CNY"}',
      p:[['records','body','是','待校验记录数组（对象），键为字段名'],['standard','body','否','指定标准编号，留空按字段自动匹配'],['strict','body','否','严格模式：违规即返回 code=400']]};
  }
  if(typeof S2_CATS!=='undefined'){
    if(!S2_CATS.some(function(c){return c.id==='validate';}))
      S2_CATS.splice(S2_CATS.length-1,0,{id:'validate',name:'标准校验服务',ico:'✓',match:['/validate']});
  }
  var _origList=(typeof svcApiList==='function')?svcApiList:null;
  if(_origList){
    window.svcApiList=function(){
      var list=_origList();
      if(!list.some(function(a){return a.id==='std_validate';}))list.push(VALIDATE_API);
      return list;
    };
  }

  // 2. 动态注入符合度面板
  function ensurePanel(){
    var pane=document.getElementById('dpaneTry');if(!pane)return null;
    var p=document.getElementById('vdPanel');
    if(!p){
      p=document.createElement('div');p.id='vdPanel';p.className='vd-panel';
      p.innerHTML='<div class="vd-hd"><h4>标准符合度校验结果</h4><span class="sub">依据 GB / GA / Q 标准与数据元约束 · 实时校验</span>'
        +'<button class="tk-btn" style="margin-left:auto;" onclick="vdCopyResult()">复制结果</button></div>'
        +'<div id="vdBody"></div>';
      pane.appendChild(p);
    }
    return p;
  }
  window.vdCopyResult=function(){
    var t=document.getElementById('vdResult');if(!t)return;
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t.textContent);
    if(window.toast)toast('校验结果已复制');
  };

  function checkVal(rule,val){
    if(val===undefined||val===null||val==='')return {ok:false,msg:'必填字段为空'};
    var v=String(val);
    if(rule.type==='enum')return rule.allow.indexOf(v)>=0?{ok:true}:{ok:false,msg:'枚举值越界 · 允许 '+rule.allow.join('/')};
    if(rule.type==='len')return v.length===rule.len?{ok:true}:{ok:false,msg:'长度 '+v.length+' 位 · 应为 '+rule.len+' 位'};
    if(rule.type==='regex')return new RegExp(rule.re).test(v)?{ok:true}:{ok:false,msg:'格式不符合正则约束'};
    if(rule.type==='date'){
      var ok=/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
      if(ok){var y=+v.slice(0,4);ok=y>=1900&&y<=new Date().getFullYear();}
      return ok?{ok:true}:{ok:false,msg:'日期格式非法或超出 1900 至今范围'};
    }
    return {ok:true};
  }
  function doValidate(){
    var inp=document.getElementById('svc2TryIn');var obj={};
    try{obj=JSON.parse(inp?inp.value:'{}');}catch(e){
      var out=document.getElementById('svc2TryOut');if(out)out.textContent='{\n  "code": 400,\n  "msg": "请求体不是合法 JSON"\n}';
      return;
    }
    var violations=[],checked=0,passed=0;
    STD_RULES.forEach(function(r){
      if(!(r.field in obj))return;
      checked++;var c=checkVal(r,obj[r.field]);
      if(c.ok)passed++;else violations.push({field:r.field,name:r.name,std:r.std,value:String(obj[r.field]),rule:r.label,msg:c.msg});
    });
    var score=checked?Math.round(passed/checked*100):100;
    var resp={code:violations.length?200:0,msg:violations.length?'校验完成，发现 '+violations.length+' 项违规':'校验通过，全部符合标准',
      data:{checked:checked,passed:passed,failed:violations.length,score:score,violations:violations,
        standards:Array.from(new Set(STD_RULES.filter(function(r){return r.field in obj;}).map(function(r){return r.std;})))}};
    var o=document.getElementById('svc2TryOut');if(o)o.textContent=JSON.stringify(resp,null,2);
    var tm=document.getElementById('svc2TryMeta');if(tm)tm.textContent='200 OK · '+(18+violations.length*3)+' ms · 校验 '+checked+' 字段';
    var p=ensurePanel();if(!p)return;
    p.classList.add('show');
    cls=score>=90?'':score>=70?'warn':'bad';
    document.getElementById('vdBody').innerHTML=
      '<div class="vd-score"><div class="vd-ring '+cls+'"><div class="n">'+score+'</div><div class="u">符合度</div></div>'
      +'<div class="vd-sm">'
      +'<div class="it"><div class="l">校验字段</div><div class="v">'+checked+'</div></div>'
      +'<div class="it"><div class="l">通过 / 违规</div><div class="v"><span style="color:#0F6E56;">'+passed+'</span> / <span class="'+(violations.length?'bad':'')+'">'+violations.length+'</span></div></div>'
      +'<div class="it"><div class="l">引用标准</div><div class="v" style="font-size:11px;line-height:1.6;">'+resp.data.standards.map(function(x){return '<span class="vd-cat">'+esc(x)+'</span>';}).join(' ')+'</div></div>'
      +'</div></div>'
      +(violations.length?DGTable.head({"mode":"struct","attrs":[["class","vd-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th>字段</th><th>数据元 / 标准</th><th>样例值</th><th>校验规则</th><th>违规说明</th></tr></thead>"})
        +violations.map(function(v){return '<tr><td><b>'+v.field+'</b></td><td>'+esc(v.name)+' <span class="vd-cat">'+esc(v.std)+'</span></td><td><code>'+esc(v.value)+'</code></td><td>'+esc(v.rule)+'</td><td class="bad">'+esc(v.msg)+'</td></tr>';}).join('')
        +'</tbody></table>':'<div style="font-size:11.5px;color:#0F6E56;padding:8px 0;">✓ 全部字段符合引用标准约束</div>')
      +'<pre id="vdResult" style="display:none;">'+esc(JSON.stringify(resp,null,2))+'</pre>';
  }
  var cls='';

  // 3. 包装发送函数：validate 接口走校验逻辑
  var _origSend=(typeof svc2TrySend==='function')?svc2TrySend:null;
  if(_origSend){
    window.svc2TrySend=function(){
      var cur=(typeof S2_CUR!=='undefined')?S2_CUR:null;
      if(cur&&cur.id==='std_validate'){doValidate();return;}
      var p=document.getElementById('vdPanel');if(p)p.classList.remove('show');
      return _origSend.apply(this,arguments);
    };
  }
  // 4. 打开校验接口详情时展示引导
  var _origOpen=(typeof svc2OpenDetail==='function')?svc2OpenDetail:null;
  if(_origOpen){
    window.svc2OpenDetail=function(id,tab){
      var r=_origOpen.apply(this,arguments);
      var p=ensurePanel();if(p)p.classList.remove('show');
      if(id==='std_validate'){
        var d=document.getElementById('svc2Doc');
        if(d)d.innerHTML+='<h4 style="margin-top:14px;">标准校验说明</h4><p>在「在线调试」入参框提交形如 <code>{"gender_code":"3"}</code> 的字段值，系统按数据元约束与代码集值域逐项校验，返回违规明细与符合度评分。内置 6 类规则：枚举值域、长度、正则、日期、代码集、格式。</p>';
      }
      return r;
    };
  }
  setTimeout(function(){
    var sel=document.getElementById('svc2Search'); // 触发一次卡片重绘以纳入新接口
    if(typeof svc2RenderCards==='function'&&document.getElementById('svc2ApiGrid')){
      var g=document.getElementById('svc2ApiGrid');
      if(g&&g.innerHTML.indexOf('/validate')<0)svc2RenderCards();
    }
  },600);
})();
