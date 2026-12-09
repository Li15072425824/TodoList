
/* ===== P1-2 · 标准→规则一键生成 + 变更影响分析 ===== */
(function(){
  var GEN_KEY='dg_std_rule_gen_v1';
  var generated={};
  try{generated=JSON.parse(localStorage.getItem(GEN_KEY)||'{}');}catch(e){}
  function save(){try{localStorage.setItem(GEN_KEY,JSON.stringify(generated));}catch(e){}}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  var DE_RULES={
    'de_person_name':{dim:'完整性',rule:'非空校验',thr:'空值率 = 0',expr:'person_name IS NOT NULL'},
    'de_gender_code':{dim:'有效性',rule:'枚举值域校验',thr:'值域 ∈ {0,1,2,9}',expr:'gender_code IN (0,1,2,9)'},
    'de_uscc':{dim:'有效性',rule:'格式校验',thr:'18 位含校验位',expr:'LEN(uscc)=18'},
    'de_mobile':{dim:'有效性',rule:'正则校验',thr:'^1[3-9]\\d{9}$',expr:'REGEXP(mobile)'},
    'de_plate_no':{dim:'有效性',rule:'格式校验',thr:'GA 36-2018',expr:'REGEXP(plate_no)'},
    'de_birth_date':{dim:'及时性',rule:'区间校验',thr:'1900-01-01 ~ 今',expr:'birth_date BETWEEN'},
    'de_currency_code':{dim:'一致性',rule:'代码集比对',thr:'∈ GB/T 12406',expr:'currency_code IN (CNY,USD,EUR)'},
    'de_store_code':{dim:'有效性',rule:'格式校验',thr:'6 位数字',expr:'REGEXP(store_code)'}
  };
  var STD_CHANGE=[
    {std:'GB/T 2261.1',name:'性别代码',v1:'V1.0 2024-03',v2:'V1.1 2026-11',tables:['dim_mdm_supplier','dwd_plm_employee'],fields:['gender_code','sex_code'],rules:['性别代码值域校验 V1.0','枚举完整性校验'],impact:'新增值 9=未说明，历史编码映射需更新'},
    {std:'Q/VOYAH 012-2025',name:'车辆颜色代码',v1:'V1.0 2025-06',v2:'V1.2 2026-11',tables:['dwd_plm_vehicle'],fields:['color_code','vehicle_color'],rules:['车辆颜色代码集比对'],impact:'代码集新增 2 项，历史遗留编码需归一'}
  ];

  // 1. 数据元表加"生成规则"列（DOM 注入，不动静态 HTML/pnid）
  function injectGenCol(){
    var tbl=document.getElementById('stdDEBody');if(!tbl)return;
    var head=tbl.closest('table').querySelector('thead tr');
    if(head&&!head.querySelector('.sr-h')){var th=document.createElement('th');th.className='sr-h';th.textContent='生成规则';head.appendChild(th);}
    Array.prototype.forEach.call(tbl.querySelectorAll('tr'),function(tr){
      if(tr.querySelector('.sr-cell'))return;
      var td=document.createElement('td');td.className='sr-cell';
      var code=(tr.getAttribute('data-de')||tr.querySelector('.tname span')?.textContent||'').trim();
      if(!code){td.textContent='—';tr.appendChild(td);return;}
      var done=!!generated[code];
      td.innerHTML='<span class="sr-gen'+(done?' done':'')+'" data-code="'+esc(code)+'" onclick="srGenRule(\''+esc(code)+'\',this)">'+(done?'已生成 ✓':'生成规则')+'</span>';
      tr.appendChild(td);
    });
  }
  window.srGenRule=function(code,el){
    if(generated[code]){if(window.toast)toast('规则已生成：'+code+' · 可在「规则列表」查看');return;}
    var def=DE_RULES[code]||{};
    generated[code]={t:new Date().toLocaleString('zh-CN'),rule:def.rule||'按标准生成'};save();
    /* P0-3 真正写入规则列表数据源（字段级规则，挂到供应商主数据表） */
    var tbl='dim_mdm_supplier';
    if(typeof window.rlAddRule==='function'){
      window.rlAddRule(tbl,'f',{name:(def.rule||'标准校验')+' · '+code,desc:'按标准数据元 '+code+' 生成 · '+(def.thr||''),
        dim:def.dim||'有效性',thr:def.thr||'',sql:def.expr||'',src:'自定义',custom:false,strong:false});
    }
    if(el){el.className='sr-gen done';el.textContent='已生成 ✓';}
    if(window.toast)toast('已按标准数据元 '+code+' 生成校验规则 · 可在「规则列表」查看/启用');
  };

  // 2. 变更影响抽屉
  var mask=null;
  function ensureMask(){
    if(mask)return mask;
    mask=document.createElement('div');mask.className='dw-mask';mask.id='ciMask';
    mask.innerHTML='<aside class="dw" style="width:820px;"><div class="ci-hd"><span class="t">引用关系与变更历史</span><span class="sub">标准版本更替影响分析 · A21/A31</span><span class="x" onclick="ciClose()">×</span></div><div class="ci-bd" id="ciBody"></div></aside>';
    mask.onclick=function(e){if(e.target===mask)ciClose();};
    document.body.appendChild(mask);return mask;
  }
  window.ciOpen=function(){
    var m=ensureMask();m.classList.add('show');
    document.getElementById('ciBody').innerHTML=
      '<div class="ci-flow"><span>标准发布 / 版本更替</span><span>→</span><span class="hi">影响分析</span><span>→</span><span>数据元 / 字段</span><span>→</span><span>规则重跑</span><span>→</span><span>工单闭环</span></div>'
      +'<div class="ci-stats">'
      +'<div class="ci-stat"><div class="l">受影响标准</div><div class="n">'+STD_CHANGE.length+'</div></div>'
      +'<div class="ci-stat"><div class="l">影响表</div><div class="n warn">3</div></div>'
      +'<div class="ci-stat"><div class="l">影响字段</div><div class="n">4</div></div>'
      +'<div class="ci-stat"><div class="l">关联规则</div><div class="n">3</div></div></div>'
      +STD_CHANGE.map(function(c){
        return '<div class="ci-sec"><h4>'+esc(c.name)+' · '+esc(c.std)+'</h4>'
          +'<div class="ci-std"><span class="code">'+esc(c.std)+'</span><span class="ver">'+esc(c.v1)+'</span><span style="color:var(--ink-4);">→</span><span class="ver new">'+esc(c.v2)+'</span><span class="nm">'+esc(c.impact)+'</span></div>'
          +DGTable.head({"mode":"struct","attrs":[["class","ci-tbl"]],"seams":{"pre":"","mid1":"","mid2":"<tbody><tr><td>表</td><td>"},"theadRaw":"<thead><tr><th>影响对象</th><th>清单</th><th>状态</th><th>建议动作</th></tr></thead>"})+c.tables.map(function(x){return '<code>'+x+'</code>';}).join(' · ')+'</td><td><span class="ci-tag aff">需回归</span></td><td>重跑体检报告</td></tr>'
          +'<tr><td>字段</td><td>'+c.fields.map(function(x){return '<code>'+x+'</code>';}).join(' · ')+'</td><td><span class="ci-tag chg">待复核</span></td><td>核对新值域映射</td></tr>'
          +'<tr><td>规则</td><td>'+c.rules.map(function(x){return esc(x);}).join(' · ')+'</td><td><span class="ci-tag chg">待更新</span></td><td>同步规则阈值</td></tr>'
          +'</tbody></table>'
          +'<div class="ci-btns"><button class="tk-btn" onclick="ciClose()">关闭</button><button class="tk-btn solid" onclick="ciApply(\''+esc(c.std)+'\')">应用变更并重跑规则</button></div></div>';
      }).join('');
  };
  window.ciClose=function(){if(mask)mask.classList.remove('show');};
  window.ciApply=function(std){
    if(window.toast)toast('已应用标准 '+std+' 变更 · 已触发关联规则重跑');
    ciClose();
  };
  // 3. 在标准库顶部加"引用关系与变更历史"按钮
  function injectBtn(){
    var page=document.getElementById('page-standards');if(!page)return;
    if(document.getElementById('srImpactBtn'))return;
    var main=page.querySelector('.tpl-main');
    if(!main)return;
    var bar=document.createElement('div');bar.className='sr-toolbar';
    bar.innerHTML='<span class="sr-tb-btn" id="srImpactBtn" onclick="srOpenImpact()">⤳ 引用关系与变更历史</span>';
    main.insertBefore(bar,main.firstChild);
  }
  window.srOpenImpact=function(){ciOpen();};
  setTimeout(function(){injectGenCol();injectBtn();},500);
  var _stdTab=(typeof stdTab==='function')?stdTab:null;
  if(_stdTab)window.stdTab=function(){var r=_stdTab.apply(this,arguments);setTimeout(function(){injectGenCol();injectBtn();},80);return r;};
})();
