
/* v81 兜底：任何预览环境确保至少一页可见 + 强制回顶部，避免停在空白滚动区 */
(function(){
  function fix(){
    try{
      var act=document.querySelector('.page.active');
      if(!act){var l=document.getElementById('page-login');if(l)l.classList.add('active');}
      window.scrollTo(0,0);
    }catch(e){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fix);
  else fix();
  window.addEventListener('load',function(){setTimeout(fix,60);});
  setTimeout(fix,350);
})();
