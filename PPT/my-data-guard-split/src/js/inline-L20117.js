
/* ===== 新手指引全套 L0~L4 · 自包含，不改现有页面结构 ===== */
(function(){
  'use strict';
  var KEY='dg_guide_v1';
  var S={welcome:'',tasks:{},tips:{}};
  try{var _s=localStorage.getItem(KEY);if(_s){var _o=JSON.parse(_s);if(_o&&typeof _o==='object'){S.welcome=_o.welcome||'';S.tasks=_o.tasks||{};S.tips=_o.tips||{};}}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
  function el(tag,cls,html){var d=document.createElement(tag);if(cls)d.className=cls;if(html!=null)d.innerHTML=html;return d;}
  function q(sel,root){return (root||document).querySelector(sel);}
  function qa(sel,root){return Array.prototype.slice.call((root||document).querySelectorAll(sel));}
  function ap(){return q('.page.active');}
  function toastIt(m){if(typeof window.toast==='function')window.toast(m);}

  /* ---------- 工作台任务清单 ---------- */
  var TASKS=[
    {k:'check',n:'完成一次一键体检'},
    {k:'rule',n:'确认规则 / 从标准生成规则'},
    {k:'ticket',n:'处理一个工单'},
    {k:'verify',n:'完成一次复验'},
    {k:'api',n:'调用一个服务接口'},
    {k:'feedback',n:'查看治理成效 / 变更影响'}
  ];
  function taskDone(k){if(!k||S.tasks[k])return;S.tasks[k]=1;save();renderTasks();}
  function renderTasks(){
    var box=q('#ggTaskList');if(!box)return;
    var done=TASKS.filter(function(t){return S.tasks[t.k];}).length;
    var pct=q('#ggTaskPct');if(pct)pct.textContent=done+' / '+TASKS.length+' 完成';
    box.innerHTML=TASKS.map(function(t){
      return '<div class="gg-task-i'+(S.tasks[t.k]?' done':'')+'" data-k="'+t.k+'"><span class="ck">'+(S.tasks[t.k]?'✓':'')+'</span>'+t.n+'</div>';
    }).join('');
    qa('.gg-task-i',box).forEach(function(x){x.onclick=function(){var k=x.getAttribute('data-k');S.tasks[k]=!S.tasks[k];save();renderTasks();};});
  }
  function initTasks(){
    var home=q('#page-home .content');if(!home||q('#ggTaskCard'))return;
    var lead=q('.home-lead',home);
    var c=el('div','card gg-task');c.id='ggTaskCard';
    c.innerHTML='<div class="gg-task-h"><div><b>新手任务清单</b><span>跟着做完这 6 件事，你就掌握 DataGuard 了 · 点击可手动勾选</span></div><span class="rt" id="ggTaskPct">0 / 6 完成</span></div><div class="gg-task-list" id="ggTaskList"></div>';
    if(lead&&lead.nextSibling)home.insertBefore(c,lead.nextSibling);else home.insertBefore(c,home.firstChild);
    renderTasks();
  }

  /* ---------- L0 登录演示卡 ---------- */
  function initLogin(){
    var card=q('#page-login .glass-card');if(!card||q('#ggLoginCard'))return;
    var box=el('div','gg-login-card');box.id='ggLoginCard';
    box.innerHTML='<div class="gg-lc-l"><b>演示账号 · 直接登录即可</b><span>马海容 / 123456 · 数据治理组</span></div><button type="button" class="gg-btn pri" id="ggStartBtn">3 分钟上手 →</button>';
    var foot=q('.login-foot',card);
    if(foot)card.insertBefore(box,foot);else card.appendChild(box);
    q('#ggStartBtn',box).onclick=function(){if(typeof window.doLogin==='function')window.doLogin();setTimeout(function(){welcomeOpen(true);},900);};
  }

  /* ---------- L1 首次欢迎 · 场景选择 ---------- */
  var SCENES=[
    {k:'A',ic:'①',t:'从零体检一张表',d:'适合第一次使用：先给表做一次全面体检，把发现的问题派工治理，最后看到质量分真的提升。',steps:['发起一键体检，确认 AI 生成的规则','在接入治理里处理异常','从告警记录看归因，派发工单（真实落库到工单管理）','处理工单并触发复验','在工作台看治理成效']},
    {k:'B',ic:'②',t:'从标准校验数据',d:'适合集成场景：先定标准，再通过接口把标准提供给系统调用，违规数据反哺整改。',steps:['在质量标准查看数据元与代码集','在标准服务找到标准接口','在线调试试调用，看符合度','一键调用看异常与记录','回到标准库看变更影响与生成规则']}
  ,{k:'C',ic:'③',t:'上线前质量检测',d:'新增需求上线前：在测试环境体检，按达标门槛判定，不达标转单整改，达标后一键上线并自动纳入监控。',steps:['一键体检（选择测试环境）','在接入治理运行准入判定（≥90 达标 / <80 拦截）','不达标项转质检工单并整改','达标后点「上线 · 纳入监控」','在质量监控看巡检与告警闭环']}
  ,{k:'D',ic:'④',t:'已上线表持续监控',d:'已上线的表靠规则长期守护：定时巡检发现问题、派单整改，让质量分持续提升。',steps:['规则管理按表 / 按模板配置规则','质量监控手动巡检或等定时巡检','告警记录看归因，派发工单','处理工单并复验','工作台看质量提升']}
  ];
  function welcomeOpen(force){
    if(!force&&S.welcome)return;
    if(q('#ggWelcome'))return;
    var mask=el('div','gg-mask');mask.id='ggWelcome';
    var w=el('div','gg-welcome');
    w.innerHTML='<div class="gg-welcome-hd"><div><h2>欢迎使用 DataGuard</h2><p>你今天想先做哪件事？选一条路线，我会带你把关键步骤走一遍，随时可以跳过。</p></div><span class="gg-x" title="关闭">×</span></div><div class="gg-cards"></div><div class="gg-welcome-foot"><span>四条路线都可以随时从右上角「帮助」重新播放</span><button type="button" class="gg-btn" id="ggSkip">跳过，自己逛逛</button></div>';
    var cards=q('.gg-cards',w);
    SCENES.forEach(function(sc){
      var c=el('div','gg-card');
      c.innerHTML='<div class="ic">'+sc.ic+'</div><h3>'+sc.t+'</h3><p>'+sc.d+'</p><ol>'+sc.steps.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ol><button type="button" class="gg-btn pri">开始引导 →</button>';
      q('button',c).onclick=function(){mask.parentNode&&mask.parentNode.removeChild(mask);S.welcome=sc.k;save();guideStart(sc.k);};
      cards.appendChild(c);
    });
    q('.gg-x',w).onclick=function(){mask.parentNode&&mask.parentNode.removeChild(mask);S.welcome='skip';save();};
    q('#ggSkip',w).onclick=function(){mask.parentNode&&mask.parentNode.removeChild(mask);S.welcome='skip';save();};
    mask.appendChild(w);document.body.appendChild(mask);
  }

  /* ---------- L2 场景路线引导 ---------- */
  var ROUTES={
    A:[
      {page:'onboard',find:'一键体检',t:'① 发起一键体检',d:'选择体检环境（测试 / 生产），选一张表启动体检，AI 会根据字段和数据生成规则，试跑即出达标结论。',task:'check'},
      {page:'onboard',find:'#op1',t:'② 确认 AI 生成的规则',d:'体检完成后在这里确认并启用规则；启用后才会计入质量监控与后续告警。',task:'rule'},
      {page:'alerts',find:'生成工单',t:'③ 看告警归因，派发工单',d:'告警按归因方分成「数据中台」和「源头系统」，点「生成工单」会真实创建一条工单并落入「工单管理」。',task:'ticket'},
      {page:'ticket',find:'#tkBody',t:'④ 处理工单并触发复验',d:'点「处理」登记动作，标记完成后再点「复验」。只有复验通过，质量分才会回流到表质量档案。',task:'verify'},
      {page:'home',find:'#wbImpact',t:'⑤ 看治理成效',d:'复验通过后，这里会自动回填治理前后的质量分。这就是整条链路的价值。',task:'feedback'}
    ],
    B:[
      {page:'standards',find:'#page-standards .tpl-main',t:'① 从质量标准出发',d:'数据元与代码集是校验口径的来源。字段挂接标准之后才参与引用完整性稽核。',task:'rule'},
      {page:'stdsvc2',find:'#tabS2Api',t:'② 在标准服务找接口',d:'这里把标准能力开放成 API。左侧按分类筛，顶部搜索框按名称 / 路径 / 方法搜。',task:'api'},
      {page:'stdsvc2',act:'stdApi',tab:'try',find:'#dtabTry',t:'③ 在线调试试调用',d:'点接口卡片进入详情，在「在线调试」里改入参、看响应，右侧有 cURL / JS / Python 调用样例。',task:'api'},
      {page:'stdsvc2',act:'stdApi',tab:'call',find:'#dtabCall',t:'④ 一键调用看异常与记录',d:'「一键调用」免配置直接体验，还能切换 401 / 429 / 400 异常场景，调用记录可点击回填。',task:'api'},
      {page:'standards',find:'#srImpactBtn',t:'⑤ 回到标准看变更影响',d:'违规字段可以反哺整改工单；标准变更时，这里能看到受影响的字段、规则与表。',task:'feedback'}
    ]
  };
  ROUTES.C=[
    {page:'onboard',find:'一键体检',t:'① 体检（测试环境）',d:'上线前在「测试环境」对表做体检，试跑报告会给出达标结论：≥90 达标 / 80–89 有条件 / <80 不达标。',task:'check'},
    {page:'intake',find:'运行准入判定',t:'② 运行准入判定',d:'基于体检报告逐项判定，三态结论：通过 / 有条件 / 拦截。达标门槛一目了然。',task:'rule'},
    {page:'intake',find:'转质检工单',t:'③ 不达标项转工单整改',d:'在判定明细里勾选不通过项，「转质检工单」推给责任方，整改后可复检。',task:'ticket'},
    {page:'intake',find:'上线 · 纳入监控',t:'④ 达标后上线',d:'准入通过后点「上线 · 纳入监控」，表集自动进入质量监控任务列表开始巡检。',task:'verify'},
    {page:'monitor',find:'手动巡检',t:'⑤ 上线后持续监控',d:'定时巡检或手动巡检发现异常会进入告警列表，后续与场景一的工单闭环一致。',task:'feedback'}
  ];
  ROUTES.D=[
    {page:'tablecfg',find:'按表配置',t:'① 配置监控规则',d:'两种手段：按表逐条配置，或从规则模板库按模板批量套用，配置后自动生成监控任务。',task:'rule'},
    {page:'monitor',find:'手动巡检',t:'② 巡检',d:'定时任务按调度周期自动巡检；也可点「手动巡检」立即跑一轮，异常即时进告警。',task:'check'},
    {page:'alerts',find:'生成工单',t:'③ 异常跟进',d:'巡检异常进入告警列表并自动归因，点「生成工单」真实落库到工单管理。',task:'ticket'},
    {page:'ticket',find:'#tkBody',t:'④ 处理与复验',d:'处理工单并复验，只有复验通过，质量分才会回流到表质量档案。',task:'verify'},
    {page:'home',find:'#wbImpact',t:'⑤ 质量提升',d:'工作台治理成效看板自动回填治理前后质量分，量化治理价值。',task:'feedback'}
  ];
  var GI=-1,ROUTE=null;
  function guideStart(k){
    ROUTE=ROUTES[k];if(!ROUTE||!ROUTE.length)return;
    S.welcome=k;save();GI=-1;guideStep(0);
  }
  function findTarget(s){
    if(!s)return null;
    var p=ap();
    if(s.charAt(0)==='#')return (p&&p.querySelector(s))||q(s);
    var scope=p||document;
    var ns=qa('.nav-item',scope);
    for(var i=0;i<ns.length;i++)if(ns[i].textContent.indexOf(s)>=0)return ns[i];
    var es=qa('button,.tk-act,.svc-mini,.link,.alert-act .link',scope);
    for(var j=0;j<es.length;j++)if(es[j].textContent.indexOf(s)>=0)return es[j];
    return null;
  }
  function guideStep(n){
    if(!ROUTE||n>=ROUTE.length){guideEnd();return;}
    GI=n;var st=ROUTE[n];
    if(st.page&&typeof window.showPage==='function'){
      var cur=ap();
      if(!cur||cur.id!=='page-'+st.page)window.showPage(st.page);
    }
    if(st.act==='stdApi'&&typeof window.svc2OpenDetail==='function'){
      setTimeout(function(){try{window.svc2OpenDetail('std_de',st.tab);}catch(e){}place();},180);
    }
    setTimeout(place,240);
  }
  function place(){
    if(!ROUTE||GI<0||!ROUTE[GI])return;
    var st=ROUTE[GI];
    var ov=q('#ggOv'),ring=q('#ggRing'),bub=q('#ggBub');
    if(!ov){
      ov=el('div','gg-ov');ov.id='ggOv';
      ring=el('div','gg-ring');ring.id='ggRing';
      bub=el('div','gg-bub');bub.id='ggBub';
      document.body.appendChild(ov);document.body.appendChild(ring);document.body.appendChild(bub);
    }
    var box=findTarget(st.find);
    if(box){
      var r=box.getBoundingClientRect();
      ring.style.display='block';
      ring.style.left=(r.left-5)+'px';ring.style.top=(r.top-5)+'px';
      ring.style.width=(r.width+10)+'px';ring.style.height=(r.height+10)+'px';
      box.scrollIntoView&&box.scrollIntoView({block:'center',inline:'nearest'});
      r=box.getBoundingClientRect();
      ring.style.left=(r.left-5)+'px';ring.style.top=(r.top-5)+'px';
    }else{
      ring.style.display='none';
    }
    bub.innerHTML='<div class="gg-bub-step"></div><h4></h4><p></p><div class="gg-bub-ft"><button type="button" class="gg-btn" data-a="exit">退出引导</button><button type="button" class="gg-btn" data-a="prev">上一步</button><button type="button" class="gg-btn pri sp" data-a="next">'+(GI===ROUTE.length-1?'完成引导':'下一步')+'</button></div>';
    q('.gg-bub-step',bub).textContent='第 '+(GI+1)+' / '+ROUTE.length+' 步 · '+S.welcome+' 路线';
    q('h4',bub).textContent=st.t;q('p',bub).textContent=st.d;
    var bw=bub.offsetWidth||326,bh=bub.offsetHeight||180,x=12,y=12;
    if(box){
      var br=box.getBoundingClientRect();
      x=br.right+14;if(x+bw>window.innerWidth-12)x=br.left-bw-14;
      y=br.top-6;if(y+bh>window.innerHeight-12)y=window.innerHeight-bh-12;
    }else{x=(window.innerWidth-bw)/2;y=(window.innerHeight-bh)/2;}
    bub.style.left=Math.max(12,x)+'px';bub.style.top=Math.max(12,y)+'px';
    qa('button',bub).forEach(function(b){b.onclick=function(){
      var a=b.getAttribute('data-a');
      if(a==='exit')guideEnd();
      else if(a==='prev')guideStep(Math.max(0,GI-1));
      else{
        if(ROUTE[GI]&&ROUTE[GI].task)taskDone(ROUTE[GI].task);
        if(GI===ROUTE.length-1)guideEnd();else guideStep(GI+1);
      }
    };});
    if(st.task&&GI===0)taskDone(st.task);
  }
  function guideEnd(){
    ['ggOv','ggRing','ggBub'].forEach(function(id){var e=q('#'+id);if(e&&e.parentNode)e.parentNode.removeChild(e);});
    ROUTE=null;toastIt('引导完成 · 可随时从右上角「帮助」重播');
  }

  /* ---------- L3 关键页首次气泡 ---------- */
  var TIPS={
    home:{t:'治理成效看板',d:'这里展示工单复验后的质量分提升。初始为 0 是正常的——完成一次「处理 → 复验」后会自动回填。'},
    ticket:{t:'工单状态机',d:'待处理 → 处理中 → 已完成 → 已复验。注意：只有「复验通过」才会把质量分回流到表质量档案。'},
    stdsvc2:{t:'调试台 vs 一键调用',d:'「在线调试」可以改入参、看样例代码，适合排查；「一键调用」免配置直接体验，还能模拟 401 / 429 / 400 异常。'},
    standards:{t:'标准如何变成规则',d:'数据元表右侧的「生成规则」可把标准口径落成校验规则；顶部「引用关系与变更历史」能看标准变更影响哪些表。'}
  };
  function tipOnPage(pid){
    if(!TIPS[pid]||S.tips[pid])return;
    if(q('#ggTip'))return;
    var c=TIPS[pid];
    var t=el('div','gg-tip');t.id='ggTip';
    t.innerHTML='<span class="x">×</span><h4>提示 · '+c.t+'</h4><p>'+c.d+'</p>';
    function close(){if(t.parentNode)t.parentNode.removeChild(t);S.tips[pid]=1;save();}
    q('.x',t).onclick=close;
    document.body.appendChild(t);
    setTimeout(close,12000);
  }

  /* ---------- L4 帮助中心 ---------- */
  var TERMS=[
    ['六性维度','完整性 / 准确性 / 一致性 / 及时性 / 有效性 / 唯一性，是规则的六个观察角度。'],
    ['强 / 弱规则','强规则命中会阻断写入，弱规则命中只告警；连续告警的弱规则可升级为强规则。'],
    ['归因方','告警归因到「数据中台」或「源头系统」，决定工单派给哪个责任团队。'],
    ['复验','重跑关联规则、对比治理前后质量分；只有复验通过工单才闭环并回写质量分。'],
    ['符合度','调用 /validate 按数据元与代码集校验字段值后得出的标准合规评分。'],
    ['质量体检','一次性快照，报告只在「质量体检 › 体检记录」查看，不写入质量档案。'],
    ['质量档案','配好规则后周期巡检的结果，是持续跟踪而非一次性快照。'],
    ['关联范围','规则作用层级：表级或字段级；一个自定义模板只配一条规则。'],
    ['灰度发布','标准版本先小范围生效（草稿 → 灰度 → 全量 → 归档），降低变更风险。'],
    ['MCP 服务','面向大模型与智能体的 Tools / Resources / Prompts 能力目录，与接口服务共享标准数据。']
  ];
  var FAQ=[
    ['为什么复验后质量分没涨？','「误报关闭」不计入提升；其它处理结果按规则回写，提升幅度可在「复验记录」核对。'],
    ['第一次使用从哪开始？','登录后选「从零体检一张表」或「从标准校验数据」，按高亮步骤走一遍即可。'],
    ['标准服务和质量标准有什么区别？','质量标准维护数据元、代码集等口径；标准服务把这些口径开放为 API 与 MCP 工具，供系统调用与校验。'],
    ['规则怎么变成周期监控？','规则生成后关联质量监控任务，按调度周期自动执行，异常进入告警并生成工单。'],
    ['数据是真的吗？','当前是内部演示环境，全部为脱敏样例数据，修改只保存在本机浏览器。']
  ];
  function helpOpen(){
    if(q('#ggHelp'))return;
    var d=el('div','gg-help');d.id='ggHelp';
    d.innerHTML='<div class="gg-help-hd"><div><h3>新手指引 · 帮助中心</h3><div class="sub">场景路线 / 术语表 / 常见问题 · 随时重播</div></div><span class="gg-x" title="关闭">×</span></div>'
      +'<div class="gg-help-bd">'
      +'<div class="gg-sec"><h4>场景路线 · 重播引导</h4>'
      +'<div class="gg-route" data-k="A"><b>① 从零体检一张表</b><p>一键体检 → 接入治理 → 告警归因 → 工单处理 → 复验 → 治理成效</p></div>'
      +'<div class="gg-route" data-k="B"><b>② 从标准校验数据</b><p>质量标准 → 服务接口 → 在线调试 → 一键调用 → 变更影响 / 反哺</p></div>'
      +'<div class="gg-route" data-k="C"><b>③ 上线前质量检测（测试环境）</b><p>测试环境体检 → 准入判定（达标门槛）→ 转单整改 → 上线纳入监控 → 持续巡检</p></div>'
      +'<div class="gg-route" data-k="D"><b>④ 已上线表持续监控</b><p>按表 / 按模板配置规则 → 定时或手动巡检 → 告警归因 → 工单处理复验 → 质量提升</p></div></div>'
      +'<div class="gg-sec"><h4>术语表</h4>'+TERMS.map(function(x){return '<div class="gg-term"><b>'+x[0]+'</b><span>'+x[1]+'</span></div>';}).join('')+'</div>'
      +'<div class="gg-sec"><h4>常见问题</h4>'+FAQ.map(function(x){return '<details class="gg-faq"><summary>'+x[0]+'</summary><p>'+x[1]+'</p></details>';}).join('')+'</div>'
      +'</div><div class="gg-help-ft"><button type="button" class="gg-btn" id="ggReset">重置新手引导</button><span style="font-size:11px;color:var(--ink-4);">重置后下次登录重新出现欢迎页</span><button type="button" class="gg-btn pri sp" id="ggHelpClose">知道了</button></div>';
    q('.gg-x',d).onclick=function(){d.parentNode&&d.parentNode.removeChild(d);};
    q('#ggHelpClose',d).onclick=function(){d.parentNode&&d.parentNode.removeChild(d);};
    qa('.gg-route',d).forEach(function(x){x.onclick=function(){d.parentNode&&d.parentNode.removeChild(d);guideStart(x.getAttribute('data-k'));};});
    q('#ggReset',d).onclick=function(){try{localStorage.removeItem(KEY);}catch(e){}location.reload();};
    document.body.appendChild(d);
  }

  /* ---------- 初始化 ---------- */
  function boot(){
    initLogin();initTasks();
    qa('.tb-ic').forEach(function(b){
      if(b.textContent.indexOf('帮助')>=0){b.onclick=function(){helpOpen();};b.title='新手指引与帮助';}
    });
    var hb=q('#page-home .topbar .tb-right');
    if(hb&&!q('#ggHomeHelp',hb)){
      var h=el('div','tb-ic');h.id='ggHomeHelp';h.title='新手指引与帮助';h.onclick=function(){helpOpen();};
      h.innerHTML='<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.2" stroke="currentColor" stroke-width="1.3"></circle><path d="M6.3 6.2a1.8 1.8 0 1 1 2.6 1.7c-.6.3-.9.7-.9 1.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path><circle cx="8" cy="11.6" r=".9" fill="currentColor"></circle></svg><span>帮助</span>';
      hb.insertBefore(h,hb.firstChild);
    }
    if(typeof window.doLogin==='function'){
      var old=window.doLogin;
      window.doLogin=function(){var r=old.apply(this,arguments);setTimeout(function(){welcomeOpen(false);},820);return r;};
    }
    var oldShow=window.showPage;
    if(typeof oldShow==='function')window.showPage=function(id){var r=oldShow.apply(this,arguments);var pid=String(id||'').replace(/^page-/,'');setTimeout(function(){tipOnPage(pid);},280);return r;};
  }
  /* ---- 场景迭代 · 达标门槛 / 环境选择 / 监控补真 ---- */
  window.OBENV='测试环境';
  window.obEnvPick=function(node){
    if(!node)return;
    var seg=node.parentNode;
    [].slice.call(seg.querySelectorAll('span')).forEach(function(s){s.classList.toggle('on',s===node);});
    window.OBENV=node.getAttribute('data-v')||'测试环境';
    if(window.toast)toast('已切换体检环境：'+window.OBENV+'（试跑与达标结论将按该环境口径出具）');
  };
  window.dgGateOf=function(rate){
    if(rate>=90)return{cls:'g-ok',lb:'达标',ic:'✓',d:'综合得分 ≥90 · 可接入 / 上线，进入定时监控'};
    if(rate>=80)return{cls:'g-warn',lb:'有条件通过',ic:'!',d:'综合得分 80–89 · 建议整改后复检，达标前不纳入生产接入'};
    return{cls:'g-bad',lb:'不达标',ic:'✕',d:'综合得分 <80 · 阻断接入 / 上线，须完成治理并复检'};
  };
  window.dgGateHtml=function(rate,env){
    var g=window.dgGateOf(rate);
    return '<div class="gg-gate '+g.cls+'"><span class="gic">'+g.ic+'</span><div><b>达标结论 · '+g.lb+'</b><div class="gd">'+g.d+(env?' · 体检环境：'+env:'')+'</div></div></div>';
  };
  window.monEnableAll=function(){
    var tb=document.getElementById('monTb');if(!tb)return;
    var n=0;
    [].slice.call(tb.querySelectorAll('tr')).forEach(function(tr){
      var st=tr.children[4];if(!st)return;
      var s=st.querySelector('.stt');
      if(s&&!s.classList.contains('ok')){s.classList.add('ok');s.textContent='运行中';n++;}
    });
    toast(n?('已批量启用 '+n+' 个监控任务'):'全部监控任务均处于运行中');
  };
  window.monInspect=function(){
    var tb=document.getElementById('monTb');if(!tb)return;
    var rows=[].slice.call(tb.querySelectorAll('tr'));
    var d=new Date();function p2(n){return (n<10?'0':'')+n;}
    var now=p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes());
    var bad=0;
    rows.forEach(function(tr,i){
      var last=tr.children[5];if(!last)return;
      var isBad=(i%3===1);
      last.innerHTML='<span style="font-size:11px;color:'+(isBad?'#dc2626':'var(--ink-3)')+';">'+now+' · '+(isBad?'异常':'正常')+'</span>';
      if(isBad)bad++;
    });
    var card=document.getElementById('alertCard');
    if(card){
      var h3=card.querySelector('h3');
      if(h3){
        var div=document.createElement('div');div.className='alert-row';
        div.innerHTML='<span class="alert-lv p1">P1</span><div class="alert-main"><div class="t1">数据量环比超阈值 · <span class="mono" style="font-size:11px;">dim_mdm_supplier</span></div><div class="t2">触发规则：环比跌幅 &gt; 15% ｜ 来源：手动巡检 '+now+' ｜ 建议归因：源头系统 · 可生成工单跟进</div></div><div class="alert-val">-23.5%<span>阈值 ±20%</span></div>';
        h3.parentNode.insertBefore(div,h3.nextSibling);
      }
    }
    toast('手动巡检完成 · '+rows.length+' 个任务 · 发现 '+bad+' 项异常 · 告警已生成，可到「告警记录」查看并派发工单');
  };
  (function(){
    function svc2Pos(){
      var body=document.querySelector('#paneS2Api .svc2-body');
      if(!body||document.getElementById('svc2PosBanner'))return;
      var d=document.createElement('div');d.id='svc2PosBanner';d.className='svc2-pos';
      d.innerHTML='<b>定位</b>：面向业务系统<b>前端录入校验</b> —— 统一数据元 / 代码集口径，录入时即校验（强规则拦截 / 弱规则告警），保证数据进入中台是干净的；已上线表由「质量监控」持续巡检，保障业务稳定运行。';
      body.insertBefore(d,body.firstChild);
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',svc2Pos);else setTimeout(svc2Pos,0);
  })();
  boot();
})();
