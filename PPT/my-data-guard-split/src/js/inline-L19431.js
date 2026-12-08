
/* ===== v82 飞书扫码登录 demo 交互 ===== */
(function(){
  var timer=null, sec=60, step=0;
  var mask=document.getElementById('fsMask');
  function setState(cls,text){
    var s=document.getElementById('fsState');if(!s)return;
    s.className='fs-state'+(cls?' '+cls:'');
    var sp=s.querySelector('span');if(sp)sp.textContent=text;
  }
  function paintQr(){
    var src=document.querySelector('#pane-qr .qr-frame svg'), qr=document.getElementById('fsQr');
    if(src&&qr&&!qr.firstChild) qr.appendChild(src.cloneNode(true));
  }
  function tick(){
    sec--;var b=document.getElementById('fsSec');if(b)b.textContent=sec;
    if(sec<=0){clearInterval(timer);timer=null;step=3;
      setState('err','二维码已失效');
      var m=document.getElementById('fsQrMask');if(m)m.classList.remove('on');
      var r=document.getElementById('fsRefresh');if(r)r.classList.add('on');
      var d=document.getElementById('fsDemoBtn');if(d)d.disabled=true;
    }
  }
  function startTimer(){clearInterval(timer);sec=60;var b=document.getElementById('fsSec');if(b)b.textContent=60;timer=setInterval(tick,1000);}
  window.fsOpen=function(){
    if(!mask)return;
    /* v82b: 若被插在 .content 等容器内，移到 body 保证 fixed 全屏 */
    if(mask.parentElement!==document.body) document.body.appendChild(mask);
    mask.classList.add('on');step=0;
    var m=document.getElementById('fsQrMask');if(m)m.classList.remove('on');
    var r=document.getElementById('fsRefresh');if(r)r.classList.remove('on');
    var d=document.getElementById('fsDemoBtn');if(d)d.disabled=false;
    setState('','请使用飞书扫描二维码');paintQr();startTimer();
  };
  window.fsClose=function(){if(mask)mask.classList.remove('on');clearInterval(timer);timer=null;};
  window.fsRefresh=function(){
    var qr=document.getElementById('fsQr');if(qr)qr.innerHTML='';
    paintQr();step=0;
    var m=document.getElementById('fsQrMask');if(m)m.classList.remove('on');
    var r=document.getElementById('fsRefresh');if(r)r.classList.remove('on');
    var d=document.getElementById('fsDemoBtn');if(d)d.disabled=false;
    setState('','请使用飞书扫描二维码');startTimer();
    if(typeof toast==='function')toast('二维码已刷新，有效期重新计时');
  };
  window.fsSimScan=function(){
    if(step!==0)return;
    step=1;clearInterval(timer);timer=null;
    setState('ok','已扫描，请在飞书中确认登录');
    var m=document.getElementById('fsQrMask');if(m)m.classList.add('on');
    var d=document.getElementById('fsDemoBtn');if(d)d.disabled=true;
    setTimeout(function(){
      step=2;setState('ok','登录成功，正在进入…');
      setTimeout(function(){
        fsClose();
        if(typeof showPage==='function')showPage('list');
        if(typeof toast==='function')toast('飞书扫码登录成功 · 马海容');
      },850);
    },1300);
  };
})();
