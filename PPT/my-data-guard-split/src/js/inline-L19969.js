
/* ===== P2 · 告警/工单配置 + MCP服务 + 标准版本灰度 ===== */
(function(){
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var mask=null;
  function ensureMask(){
    if(mask)return mask;
    mask=document.createElement('div');mask.className='dw-mask';mask.id='cfgMask';
    mask.innerHTML='<aside class="dw" style="width:700px;"><div class="cfg-hd"><span class="t" id="cfgTitle">配置</span><span class="sub" id="cfgSub"></span><span class="x" onclick="cfgClose()">×</span></div><div class="cfg-bd" id="cfgBody"></div></aside>';
    mask.onclick=function(e){if(e.target===mask)cfgClose();};
    document.body.appendChild(mask);return mask;
  }
  window.cfgClose=function(){if(mask)mask.classList.remove('show');};

  var ALERT_CFG=[
    {n:'数据量波动',thr:'±20%',ch:'飞书 + 邮件',on:true,owner:'马海容'},
    {n:'更新延迟',thr:'> SLA 24h',ch:'飞书 + 企业微信',on:true,owner:'张伟'},
    {n:'新增全空字段',thr:'> 3 个 / 7 天',ch:'飞书',on:true,owner:'马海容'},
    {n:'核心备注缺失',thr:'> 5 个字段',ch:'邮件',on:false,owner:'刘志强'},
    {n:'枚举越界',thr:'> 10 行',ch:'飞书',on:true,owner:'王一诺'}
  ];
  var TICKET_CFG=[
    {n:'数据中台问题',assign:'数据治理组',sla:'24h',auto:true,pri:'P1'},
    {n:'源头系统问题',assign:'对应业务系统责任团队',sla:'48h',auto:true,pri:'P0'},
    {n:'误报 / 重复告警',assign:'数据治理组',sla:'12h',auto:false,pri:'P2'},
    {n:'标准校验违规',assign:'数据源 Owner',sla:'72h',auto:true,pri:'P2'}
  ];
  /* P0-5 配置持久化：读取已保存的开关状态 */
  var CFG_KEY='dg_cfg_switch_v1';
  try{
    var saved=JSON.parse(localStorage.getItem(CFG_KEY)||'null');
    if(saved){
      if(Array.isArray(saved.alert))saved.alert.forEach(function(v,i){if(ALERT_CFG[i]&&typeof v==='boolean')ALERT_CFG[i].on=v;});
      if(Array.isArray(saved.ticket))saved.ticket.forEach(function(v,i){if(TICKET_CFG[i]&&typeof v==='boolean')TICKET_CFG[i].auto=v;});
    }
  }catch(e){}
  window.cfgOpen=function(kind){
    var m=ensureMask();m.classList.add('show');
    var title=document.getElementById('cfgTitle'),sub=document.getElementById('cfgSub'),body=document.getElementById('cfgBody');
    if(kind==='alert'){
      title.textContent='告警配置';sub.textContent='A25 · 告警规则 / 阈值 / 通知接收人';
      body.innerHTML='<div class="cfg-sec"><h4>全局设置</h4>'
        +'<div class="cfg-row"><span class="lb">告警聚合窗口</span><div class="val">同一表同类型 30 分钟内合并推送</div></div>'
        +'<div class="cfg-row"><span class="lb">升级策略</span><div class="val">P0 超 SLA 2h 自动升级至负责人</div></div>'
        +'<div class="cfg-row"><span class="lb">静默时段</span><div class="val">周末 00:00-08:00 仅记录不推送</div></div></div>'
        +'<div class="cfg-sec"><h4>告警规则 · '+ALERT_CFG.length+' 条</h4>'
        +DGTable.head({"mode":"struct","attrs":[["class","cfg-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th>告警类型</th><th>阈值</th><th>通知渠道</th><th>负责人</th><th>启用</th></tr></thead>"})
        +ALERT_CFG.map(function(a,i){return '<tr><td><b>'+a.n+'</b></td><td>'+a.thr+'</td><td>'+a.ch+'</td><td>'+a.owner+'</td><td><span class="sw'+(a.on?' on':'')+'" onclick="cfgToggle(\'alert\','+i+',this)"></span></td></tr>';}).join('')
        +'</tbody></table></div>'
        +'<div class="tk-btns"><button class="tk-btn" onclick="cfgClose()">取消</button><button class="tk-btn solid" onclick="cfgSave(\'告警\')">保存告警配置</button></div>';
    }else if(kind==='ticket'){
      title.textContent='工单配置';sub.textContent='A35 · 分派规则 / SLA / 自动建单';
      body.innerHTML='<div class="cfg-sec"><h4>全局设置</h4>'
        +'<div class="cfg-row"><span class="lb">自动建单</span><div class="val">告警归因后自动生成工单（演示：需在告警记录点「生成工单」触发）</div></div>'
        +'<div class="cfg-row"><span class="lb">复验要求</span><div class="val">工单完成后必须复验通过方可关闭</div></div>'
        +'<div class="cfg-row"><span class="lb">成效回流</span><div class="val">复验通过后自动回写表质量分与规则命中率</div></div></div>'
        +'<div class="cfg-sec"><h4>分派规则 · '+TICKET_CFG.length+' 条</h4>'
        +DGTable.head({"mode":"struct","attrs":[["class","cfg-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody>"},"theadRaw":"<thead><tr><th>问题类型</th><th>分派给</th><th>SLA</th><th>优先级</th><th>自动建单</th></tr></thead>"})
        +TICKET_CFG.map(function(a,i){return '<tr><td><b>'+a.n+'</b></td><td>'+a.assign+'</td><td>'+a.sla+'</td><td>'+a.pri+'</td><td><span class="sw'+(a.auto?' on':'')+'" onclick="cfgToggle(\'ticket\','+i+',this)"></span></td></tr>';}).join('')
        +'</tbody></table></div>'
        +'<div class="tk-btns"><button class="tk-btn" onclick="cfgClose()">取消</button><button class="tk-btn solid" onclick="cfgSave(\'工单\')">保存工单配置</button></div>';
    }else if(kind==='gray'){
      title.textContent='标准版本 · 灰度发布';sub.textContent='A31 · 版本更替与灰度范围';
      var vers=[
        {std:'GB/T 2261.1 性别代码',v:'V1.1',st:'gray',range:'2 个业务系统 · 30% 流量',date:'2026-11-28'},
        {std:'Q/VOYAH 012-2025 车辆颜色',v:'V1.2',st:'live',range:'全量生效',date:'2026-11-20'},
        {std:'GB 32100-2015 统一社会信用代码',v:'V2.0',st:'draft',range:'待发布',date:'—'}
      ];
      body.innerHTML='<div class="cfg-sec"><h4>发布流程</h4>'
        +'<div class="cfg-row"><span class="lb">阶段</span><div class="val">草稿 → 灰度(30%) → 全量生效 → 旧版本归档</div></div>'
        +'<div class="cfg-row"><span class="lb">影响分析</span><div class="val">发布前自动生成受影响表/字段/规则清单</div></div></div>'
        +'<div class="cfg-sec"><h4>版本清单</h4><table class="cfg-tbl"><thead><tr><th>标准</th><th>版本</th><th>状态</th><th>灰度范围</th><th>生效时间</th><th>操作</th></tr></thead><tbody>'
        +vers.map(function(v,i){var lbl=v.st==='live'?'已全量':v.st==='gray'?'灰度中':'草稿';return '<tr><td>'+v.std+'</td><td><b>'+v.v+'</b></td><td><span class="gy-tag '+v.st+'">'+lbl+'</span></td><td>'+v.range+'</td><td>'+v.date+'</td><td><span class="fb-ct" onclick="cfgGrayAdv('+i+',\''+v.st+'\')">'+(v.st==='draft'?'启动灰度':v.st==='gray'?'推全量':'归档')+'</span></td></tr>';}).join('')
        +'</tbody></table></div>';
    }
  };
  window.cfgToggle=function(kind,i,el){
    var on=el.classList.toggle('on');
    var arr=kind==='alert'?ALERT_CFG:(kind==='ticket'?TICKET_CFG:null);
    if(arr&&arr[i])arr[i][kind==='alert'?'on':'auto']=on;
  };
  window.renderCfgPage=function(id){
    if(id==='alertcfg'){
      var tb=document.getElementById('acBody');if(!tb)return;
      tb.innerHTML=ALERT_CFG.map(function(a,i){return '<tr><td><b>'+a.n+'</b></td><td>'+a.thr+'</td><td>'+a.ch+'</td><td>'+a.owner+'</td><td><span class="sw'+(a.on?' on':'')+'" onclick="cfgToggle(\'alert\','+i+',this)"></span></td></tr>';}).join('');
      var n=document.getElementById('acRuleN');if(n)n.textContent=ALERT_CFG.length;
    }else if(id==='ticketcfg'){
      var n=document.getElementById('tcRuleN');if(n)n.textContent=TICKET_CFG.length;
      if(window.DG&&DG.has('page-ticketcfg-00')){
        DG.setRows('page-ticketcfg-00',TICKET_CFG.map(function(a,i){return {cells:[
          {type:'part', tag:'b',  text:a.n},
          {type:'text', text:a.assign},
          {type:'text', text:a.sla},
          {type:'text', text:a.pri},
          {type:'part', tag:'span', cls:'sw'+(a.auto?' on':''), onclick:'cfgToggle(\'ticket\','+i+',this)'}
        ]};}));
        return;
      }
      var tb=document.getElementById('tcBody');if(!tb)return;
      tb.innerHTML=TICKET_CFG.map(function(a,i){return '<tr><td><b>'+a.n+'</b></td><td>'+a.assign+'</td><td>'+a.sla+'</td><td>'+a.pri+'</td><td><span class="sw'+(a.auto?' on':'')+'" onclick="cfgToggle(\'ticket\','+i+',this)"></span></td></tr>';}).join('');
    }
  };
  window.cfgSave=function(n){
    var payload={alert:ALERT_CFG.map(function(a){return !!a.on;}),ticket:TICKET_CFG.map(function(a){return !!a.auto;}),t:new Date().toLocaleString('zh-CN')};
    try{localStorage.setItem(CFG_KEY,JSON.stringify(payload));}catch(e){}
    cfgClose();if(window.toast)toast(n+'配置已保存（本地持久化，刷新后保持）');
  };
  window.cfgGrayAdv=function(i,st){if(window.toast)toast(st==='draft'?'已启动 30% 灰度发布':st==='gray'?'已推全量生效':'旧版本已归档');};

  // 给两个占位菜单绑定 go
  function bindNav(){
    if(typeof _NAV==='undefined')return;
    ['告警配置','工单配置'].forEach(function(t){
      function walk(items){if(!items)return;items.forEach(function(it){
        if(it.t===t&&!it.page)it.go="cfgOpen('"+(t==='告警配置'?'alert':'ticket')+"')";
        walk(it.items);
      });}
      _NAV.forEach(function(g){walk(g.items);});
    });
  }
  bindNav();

  // MCP 服务目录替换占位
  function renderMcp(){
    var pane=document.getElementById('paneS2Mcp');if(!pane)return;
    if(pane.getAttribute('data-mcp-done'))return;
    var tools=[
      {n:'queryDataElement',ty:'Tool',ico:'◈',ds:'按编码 / 分类 / 名称检索数据元，返回类型、值域、约束与来源标准。供智能体在生成 SQL 或校验逻辑时引用标准口径。',p:'code · category · name'},
      {n:'getCodeSetItems',ty:'Tool',ico:'◫',ds:'返回代码集值 → 名称映射（如性别、行政区划、币种），供智能体做枚举翻译与合法性判断。',p:'code · page'},
      {n:'validateByStandard',ty:'Tool',ico:'✓',ds:'提交字段值按数据元/代码集约束校验，返回违规项与标准符合度评分，支撑智能体写入前自检。',p:'records · standard'},
      {n:'fieldStandardRef',ty:'Resource',ico:'◇',ds:'字段反查挂接标准资源，返回字段对应的数据元、引用标准与稽核通过率。',p:'{field}'},
      {n:'standardCatalog',ty:'Resource',ico:'▤',ds:'标准登记目录资源，返回 GB / GA / Q 标准编号、类型与实施日期。',p:'type'},
      {n:'qualityRulePrompt',ty:'Prompt',ico:'✎',ds:'提示词模板：基于质量标准生成数据质量校验规则（SQL），含维度、阈值与说明。',p:'de · dimension'}
    ];
    pane.innerHTML='<div class="mcp-hd"><h3>MCP 服务目录</h3><span class="sub">Model Context Protocol · 面向大模型与智能体的标准能力</span><span class="st">● 6 个能力已上线</span></div>'
      +'<div class="mcp-grid">'+tools.map(function(t){return '<div class="mcp-card"><div class="hd"><span class="ico">'+t.ico+'</span><span class="nm">'+t.n+'</span><span class="ty">'+t.ty+'</span></div>'
        +'<div class="ds">'+t.ds+'</div><div class="params">参数：<code>'+t.p.split(' · ').join('</code><code>')+'</code></div></div>';}).join('')+'</div>'
      +'<div class="svc2-tip" style="margin-top:14px;">智能体通过 MCP 协议发现并调用上述 Tools / Resources / Prompts，与「接口服务」共享同一套标准数据元与代码集。</div>';
    pane.setAttribute('data-mcp-done','1');
  }
  /* 原有逻辑只在 showPage('ticketcfg') 时渲染工单配置表；
     页面首屏（或从别处直接进入）时也要把数据灌进去，保持与静态表一致的初值。 */
  function cfgFirstPaint(){
    if(window.DG&&DG.has('page-ticketcfg-00'))window.renderCfgPage('ticketcfg');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',cfgFirstPaint);
  setTimeout(cfgFirstPaint,300);

  setTimeout(renderMcp,400);

  // 包装 showPage：切到标准库页时注入两个按钮（内容动态渲染后）
  var _showPage=(typeof showPage==='function')?showPage:null;
  if(_showPage)window.showPage=function(id){var r=_showPage.apply(this,arguments);if(id==='standards')setTimeout(function(){injectBtn();addGrayBtn();},120);if(id==='alertcfg'||id==='ticketcfg')setTimeout(function(){window.renderCfgPage(id);},0);return r;};

  // 标准库加版本灰度按钮
  function addGrayBtn(){
    var page=document.getElementById('page-standards');if(!page)return;
    if(document.getElementById('srGrayBtn'))return;
    var bar=page.querySelector('.sr-toolbar');if(!bar)return;
    var b=document.createElement('span');b.className='sr-tb-btn';b.id='srGrayBtn';
    b.innerHTML='⇅ 版本灰度发布';b.onclick=function(){cfgOpen('gray');};bar.appendChild(b);
  }
  setTimeout(addGrayBtn,600);
})();
