/* 亿成公考 全站「一键更新」悬浮按钮 v2（2026-12-25 站长令：从左下角挪到顶部居中）
   - 仅视口 <1024px（手机/平板）显示，电脑端不显示；iframe 内不注入；index.html 顶栏已有更新按钮，不注入本脚本
   - 位置：顶部居中悬浮小按钮（2026-12-25 起原左下角位置废弃）
   - 点击流程与首页顶栏一键更新完全一致：
     ① 通知 SW skip-waiting ② 发 yc-clear-cache 清 SW 缓存 ③ 强制网络重拉本页引用资源
     ④ 带 ?upd=时间戳 重载 ⑤ 回来后提示「✓ 已更新到最新版本」（sessionStorage: ycUpdOk） */
(function(){
  if(window.__ycUpdChip) return; window.__ycUpdChip=1;
  try{ if(window.self!==window.top) return; }catch(e){ return; } /* iframe 内不注入 */
  try{
    var pp=(location.pathname||'').replace(/\/+$/,'').toLowerCase();
    if(pp===''||pp==='/'||pp==='/index.html') return; /* 仅根路径首页自带顶栏更新，子站 index 不受影响 */
  }catch(e){}

  var updating=false;

  function doUpdate(btn){
    if(updating) return; updating=true;
    if(btn){ btn.disabled=true; btn.classList.add('yc-updating'); btn.textContent='⟳'; btn.style.animation='ycUpdSpin 1s linear infinite'; }
    /* 新版本处于 waiting 时，点击才正式激活并刷新 */
    try{
      if(navigator.serviceWorker){
        navigator.serviceWorker.getRegistration().then(function(reg){
          if(reg&&reg.waiting){ try{ reg.waiting.postMessage({type:'yc-skip-waiting'}); }catch(e){} }
        });
      }
    }catch(e){}
    var go=function(){
      try{ sessionStorage.setItem('ycUpdOk', String(Date.now())); }catch(e){}
      var url=location.pathname+'?upd='+Date.now();
      /* 强制从网络重新拉取最新页面，绕过浏览器缓存，确保更新真实生效 */
      if(window.fetch){
        fetch(location.pathname, {cache:'reload'}).then(function(){ location.replace(url); }).catch(function(){ location.replace(url); });
      } else { location.replace(url); }
    };
    /* 把当前页面用到的所有脚本、样式也强制走一次网络，刷新浏览器缓存 */
    var refreshAssets=function(){
      if(!window.fetch) return Promise.resolve();
      var seen={}, urls=[], els=document.querySelectorAll('script[src],link[href]');
      for(var i=0;i<els.length;i++){
        var u=els[i].src||els[i].href;
        if(!u) continue;
        try{ u=new URL(u, location.href).href; }catch(e){ continue; }
        if(!/^https?:/.test(u)) continue;
        if(u.indexOf(location.origin)!==0) continue; /* 只刷本站资源 */
        if(seen[u]) continue; seen[u]=1; urls.push(u);
      }
      return Promise.all(urls.map(function(u){
        return fetch(u, {cache:'reload'}).catch(function(){});
      }));
    };
    var swClear=function(){
      return new Promise(function(resolve){
        if(!navigator.serviceWorker || !navigator.serviceWorker.controller){ resolve(); return; }
        try{
          var ch=new MessageChannel(), done=false;
          ch.port1.onmessage=function(){ if(!done){done=true;resolve();} };
          setTimeout(function(){ if(!done){done=true;resolve();} },1500);
          navigator.serviceWorker.controller.postMessage({type:'yc-clear-cache'},[ch.port2]);
        }catch(e){ resolve(); }
      });
    };
    swClear().then(function(){ return refreshAssets(); }).then(go).catch(go);
  }

  function mount(){
    if(document.getElementById('yc-upd-chip')) return;
    var css=document.createElement('style');
    css.id='yc-upd-chip-css';
    /* v3（2026-12-29 站长令：更新按钮在平板/手机上压住页面文字，很严重影响体感）
       改为右下角小圆钮（仅图标 ⟳，40px），不再悬浮在顶部压标题/正文：
       - 有底部 Tab 栏的页面（videos 等四Tab页）自动抬高到 Tab 栏上方；
       - 手机端右侧悬浮工具条在 bottom:92px，本钮贴底 14px，二者不重叠；
       - 电脑端（≥1024px）仍不显示。 */
    css.textContent=
      '#yc-upd-chip{position:fixed;right:12px;bottom:calc(14px + env(safe-area-inset-bottom, 0px));z-index:2147482900;'+
      'width:40px;height:40px;border-radius:50%;align-items:center;justify-content:center;'+
      'background:rgba(31,41,49,.92);color:#FDE68A;border:1.5px solid rgba(253,230,138,.85);'+
      'font-size:17px;font-weight:700;cursor:pointer;padding:0;line-height:1;'+
      'box-shadow:0 4px 16px rgba(0,0,0,.3);'+
      'font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;}'+
      '#yc-upd-chip:active{transform:scale(.92)}'+
      '#yc-upd-chip.yc-updating{opacity:.75;pointer-events:none}'+
      '@keyframes ycUpdSpin{to{transform:rotate(360deg)}}'+
      '@media (min-width:1024px){#yc-upd-chip{display:none!important}}';
    document.head.appendChild(css);
    var b=document.createElement('button');
    b.id='yc-upd-chip'; b.type='button'; b.setAttribute('aria-label','一键更新到最新版本'); b.title='一键更新：卡顿、打不开或数据不新时点这里';
    b.textContent='⟳';
    b.addEventListener('click',function(){ doUpdate(b); });
    document.body.appendChild(b);
    /* 有底部导航栏的页面：抬高到导航栏上方，不压 Tab */
    try{
      if(document.querySelector('.yc4-bar, #ycmb-tabbar')) b.style.bottom='calc(76px + env(safe-area-inset-bottom, 0px))';
    }catch(e){}
    var mq=window.matchMedia('(max-width:1023.98px)');
    var applyVis=function(){ if(!updating) b.style.display=mq.matches?'flex':'none'; };
    if(mq.addEventListener) mq.addEventListener('change',applyVis); else if(mq.addListener) mq.addListener(applyVis);
    applyVis();
  }

  /* 更新完成提示：一键更新跳转回来后，明确告诉用户"已经是最新版" */
  function toast(){
    var ok=null;
    try{ ok=sessionStorage.getItem('ycUpdOk'); if(ok) sessionStorage.removeItem('ycUpdOk'); }catch(e){}
    if(!ok) return;
    var t=document.createElement('div');
    t.id='yc-upd-toast';
    t.textContent='✓ 已更新到最新版本';
    t.style.cssText='position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:2147483647;'+
      'background:#15803D;color:#fff;border-radius:999px;padding:10px 20px;font-size:14px;font-weight:700;'+
      'box-shadow:0 6px 22px rgba(21,128,61,.35);font-family:inherit;white-space:nowrap;';
    var mount2=function(){
      if(!document.body){ setTimeout(mount2,120); return; }
      document.body.appendChild(t);
      setTimeout(function(){ t.style.transition='opacity .4s'; t.style.opacity='0'; },2600);
      setTimeout(function(){ if(t.parentNode) t.parentNode.removeChild(t); },3100);
    };
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount2); else mount2();
  }

  toast();
  if(document.body) mount(); else document.addEventListener('DOMContentLoaded',mount);
})();
