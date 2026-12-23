/* yc-mockpop.js v8: 模考大赛活动弹窗（2026-12-20 周日 17:00 开考）
   v8（2026-12-18 站长令「关一次就别再弹了」）：
   ①× / 「先逛逛」/ 点遮罩关闭后，写 localStorage 永久标记（yc-mockpop-closed-v1），
     之后永不自动弹；主动入口（模考页/侧边栏 YCMockPop.show()）不受影响；
   ②主按钮「去报名」点击仅本次不再弹（sessionStorage），不写永久标记——
     用户是去报名不是拒绝，若未报名成功返回后仍可看到入口提醒。
   v7（2026-12-18 站长令「一会儿弹一次，我自己都烦了」）：
   ①恢复会话频控：本次浏览（sessionStorage）自动弹只弹一次；
   ②× / 「先逛逛」/ 点遮罩关闭后，本次浏览不再自动弹（写 sessionStorage，
     关标签页即失效，下次进站照常弹一次）；主动入口（模考页/侧边栏）不受影响。
   v6（2026-12-15 站长令「这个弹窗一直在，现在就上」）：
   ①内容改版：首届模考大赛 5 位获奖同学名单（名次/尾号/分数/奖品）+ 第2次模考大赛
     12月20日（本周日）17:00 开考倒计时，主按钮直达 mokao.html 报名页走原有报名流程；
   ②频控放宽：去掉 sessionStorage 会话记忆与 24h snooze——除已报名、答题进行中、
     活动结束后外，每次进站都弹；× 与「先逛逛」仅关闭本次，不写任何静默记录；
   ③入口点击逻辑、hashchange 收起、埋点（mock_popup_show / mock_popup_click）、
     yc-mock-src=popup 归因均保留。
   v5（2026-12-12 站长批准放宽，报名0人救急）：恢复进站自动弹（每会话一次）。
   v4（2026-12-10 二次整改令 P0-4）：默认不弹，仅入口点击时弹。
   展示/点击走 YCTrack 埋点（mock_popup_show / mock_popup_click，按匿名锚点去重统计人数），
   点击写入 localStorage yc-mock-src=popup，mokao.html 报名记录带 src 字段归因，
   转化率 = 弹窗报名人数 / 弹窗展示人数。 */
(function(){
  if (window.__ycMockPop) return; window.__ycMockPop = 1;
  return; /* 12-24站长令：模考大赛已结束，整站隐藏模考入口与弹窗（页面文件保留，随时可恢复），本弹窗脚本停用 */
  var SRC = 'yc-mock-src';
  var SESS = 'yc-mockpop-sess'; /* v7：本次浏览已关闭标记（sessionStorage，关标签页即失效） */
  var CLOSED = 'yc-mockpop-closed-v1'; /* v8：永久关闭标记（localStorage，×/先逛逛/遮罩关闭一次后永不自动弹） */
  var START = new Date('2026-12-20T17:00:00+08:00').getTime();
  var END   = new Date('2026-12-20T19:00:00+08:00').getTime();
  /* 首届模考大赛获奖名单（与 mokao.html 公布口径一致，手机号脱敏） */
  var WINNERS = [
    { rank:'第1名', tail:'182****4127', score:118, prize:'米家无雾加湿器 3-800（一等奖）＋ 300元现金' },
    { rank:'第2名', tail:'138****4626', score:117, prize:'米家台灯 2 Lite ＋ 300元现金' },
    { rank:'第3名', tail:'131****4129', score:116, prize:'米家台灯 2 Lite ＋ 300元现金' },
    { rank:'第4名', tail:'134****4131', score:115, prize:'米家台灯 2 Lite' },
    { rank:'第5名', tail:'187****1012', score:114, prize:'米家台灯 2 Lite' }
  ];
  function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function pad(n){ return (n<10?'0':'')+n; }
  function phase(){ var n=Date.now(); return n<START?'before':(n<=END?'during':'after'); }
  function cdText(){
    var n=Date.now();
    if(n<START){
      var s=Math.floor((START-n)/1000), d=Math.floor(s/86400); s%=86400;
      var h=Math.floor(s/3600); s%=3600; var m=Math.floor(s/60), sec=s%60;
      return (d>0? d+' 天 ':'')+pad(h)+':'+pad(m)+':'+pad(sec);
    }
    return phase()==='during' ? '考试进行中' : '本场已结束';
  }
  function track(ev){ try{ if(window.YCTrack && YCTrack.track) YCTrack.track(ev); }catch(e){} }
  /* 已报名：本地存有带报名码的记录就不再打扰 */
  function registered(){
    try{ var r=JSON.parse(ls('yc-mock-mine-v1')||'null'); return !!(r && r.code); }catch(e){ return false; }
  }
  /* 答题进行中不弹：做题/模考视图存在时静默跳过本次 */
  function inExamView(){
    try{
      if (window.YCNotify && YCNotify.inExamView) return !!YCNotify.inExamView();
      if (document.querySelector('.quiz-exit,#option-0,body.yc4-nobar')) return true;
      if (/^ycOb/.test(document.body && document.body.className || '')) return true;
    }catch(e){}
    return false;
  }

  function build(){
    var ph = phase();
    var ov = document.createElement('div');
    ov.id = 'yc-mockpop';
    ov.style.cssText = 'position:fixed;inset:0;z-index:1050;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px;';
    var goTxt = ph==='during' ? '进入考场' : '立即报名第2次模考';
    var goHref = ph==='during' ? 'kaoshi.html' : 'mokao.html';
    var rows = WINNERS.map(function(w){
      return '<div style="display:flex;align-items:baseline;gap:6px;padding:4px 0;border-bottom:1px dashed #f0e2bd;font-size:12.5px;line-height:1.5;text-align:left;">'+
        '<span style="font-weight:900;color:#c8102e;white-space:nowrap;">'+w.rank+'</span>'+
        '<span style="color:#5b4a2f;white-space:nowrap;">'+w.tail+'</span>'+
        '<span style="font-weight:800;color:#7a1a12;white-space:nowrap;">'+w.score+'分</span>'+
        '<span style="color:#8a7a5c;flex:1;">'+w.prize+'</span>'+
      '</div>';
    }).join('');
    ov.innerHTML =
      '<div id="yc-mockpop-card" style="position:relative;width:100%;max-width:400px;background:linear-gradient(160deg,#fffdf6,#fdf3dd);border-radius:20px;padding:24px 20px 18px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.35);">'+
        '<button id="yc-mockpop-x" aria-label="关闭" style="position:absolute;top:8px;right:12px;background:none;border:none;font-size:22px;color:#b9a77f;cursor:pointer;line-height:1;">&times;</button>'+
        '<div style="font-size:30px;line-height:1;">🏆</div>'+
        '<div style="font-size:19px;font-weight:900;color:#7a1a12;margin-top:6px;letter-spacing:1px;">首届模考大赛 · 获奖名单</div>'+
        '<div style="margin-top:12px;background:#fff;border:1.5px dashed #e8b44a;border-radius:14px;padding:8px 10px;">'+rows+'</div>'+
        '<div style="margin-top:12px;background:#7a1a12;border-radius:14px;padding:12px 10px;color:#fff;">'+
          '<div style="font-size:15.5px;font-weight:900;letter-spacing:1px;">第2次模考大赛</div>'+
          '<div style="font-size:12.5px;margin-top:3px;opacity:.92;">12月20日（本周日）17:00 开考 · 报名已开启</div>'+
          '<div style="font-size:11.5px;color:#f3d9a0;font-weight:700;letter-spacing:2px;margin-top:8px;">距开考还剩</div>'+
          '<div id="yc-mockpop-cd" style="font-size:24px;font-weight:900;font-variant-numeric:tabular-nums;margin-top:2px;letter-spacing:1px;">--</div>'+
        '</div>'+
        '<div style="font-size:12px;color:#5b4a2f;margin-top:10px;line-height:1.7;">免费报名 · 真实排名真实发奖 · 一等奖小米平板<br>报过名的同学不用重复填</div>'+
        '<button id="yc-mockpop-go" style="display:block;width:100%;margin-top:12px;background:linear-gradient(135deg,#c8102e,#a00d24);color:#fff;border:none;border-radius:999px;padding:13px 0;font-size:16.5px;font-weight:900;letter-spacing:3px;cursor:pointer;font-family:inherit;">'+goTxt+'</button>'+
        '<button id="yc-mockpop-no" style="background:none;border:none;margin-top:8px;font-size:12px;color:#b9a77f;cursor:pointer;font-family:inherit;">先逛逛</button>'+
      '</div>';
    document.body.appendChild(ov);
    var cd = ov.querySelector('#yc-mockpop-cd');
    function tick(){ if(cd) cd.textContent = cdText(); }
    tick();
    var iv = setInterval(function(){
      if(!document.getElementById('yc-mockpop')){ clearInterval(iv); return; }
      tick();
    }, 1000);
    /* v8：×/先逛逛/遮罩=永久关闭（localStorage）；主按钮=仅本次（站长令 2026-12-18） */
    function close(forever){
      var el=document.getElementById('yc-mockpop'); if(el) el.parentNode.removeChild(el); clearInterval(iv);
      try{ sessionStorage.setItem(SESS,'1'); }catch(e){}
      if(forever){ try{ localStorage.setItem(CLOSED,'1'); }catch(e){} }
    }
    ov.querySelector('#yc-mockpop-x').addEventListener('click', function(){ close(true); });
    ov.querySelector('#yc-mockpop-no').addEventListener('click', function(){ close(true); });
    ov.addEventListener('click', function(e){ if(e.target===ov) close(true); });
    ov.querySelector('#yc-mockpop-go').addEventListener('click', function(){
      track('mock_popup_click');
      lss(SRC, 'popup');
      close();
      setTimeout(function(){ window.location.href = goHref; }, 60);
    });
  }

  /* 主动打开入口：侧边栏「模考大赛」/ 首页横幅按钮调用 */
  function show(){
    try{
      if (document.getElementById('yc-mockpop')) return;
      if (registered()) return;
      if (inExamView()) return;
      track('mock_popup_show');
      build();
    }catch(e){}
  }
  /* 离开模考路由即自动收起弹窗（P0：任何遮罩不得拦截导航） */
  window.addEventListener('hashchange', function(){
    var ov = document.getElementById('yc-mockpop');
    if (ov && !/mokao/.test(location.hash || '')) ov.remove();
  });
  /* v8 自动弹：延迟2.5秒；×/先逛逛/遮罩关闭一次后永久不再自动弹（localStorage）；
     仅已报名/答题中/考后跳过。主动入口 YCMockPop.show() 不受关闭标记限制 */
  function autoShow(){
    try{
      if (phase()==='after') return;
      if (registered()) return;
      if (inExamView()) return;
      try{ if (localStorage.getItem(CLOSED)==='1') return; }catch(e){}
      try{ if (sessionStorage.getItem(SESS)==='1') return; }catch(e){}
      if (document.getElementById('yc-mockpop')) return;
      show();
    }catch(e){}
  }
  setTimeout(autoShow, 2500);
  window.YCMockPop = { show: show };
})();
