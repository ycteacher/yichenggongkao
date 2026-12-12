/* yc-mockpop.js v5: 模考大赛活动弹窗（2026-12-13 周日 19:00 开考）
   v5（2026-12-12 站长批准放宽，报名0人救急）：恢复进站自动弹——
   加载后延迟6秒自动弹一次（每次进站会话最多一次，sessionStorage 记忆）；
   已报名不弹、24h内点过暂不参加/×不弹、答题进行中不弹、活动结束后不自动弹；
   入口点击逻辑不变。
   v4（2026-12-10 二次整改令 P0-4）：默认不弹——去掉进站自动弹；
   仅用户主动点模考入口（侧边栏「模考大赛」/ 首页顶部横幅按钮）时弹；
   点「暂不参加」或 × 后写 localStorage yc-mockpop-snooze-v1，24 小时内不再弹；
   已报名学生不弹；答题进行中不弹。
   展示/点击走 YCTrack 埋点（mock_popup_show / mock_popup_click，按匿名锚点去重统计人数），
   点击写入 localStorage yc-mock-src=popup，mokao.html 报名记录带 src 字段归因，
   转化率 = 弹窗报名人数 / 弹窗展示人数。 */
(function(){
  if (window.__ycMockPop) return; window.__ycMockPop = 1;
  var SRC = 'yc-mock-src';
  var SNOOZE = 'yc-mockpop-snooze-v1';
  var DAY = 24 * 3600 * 1000;
  var START = new Date('2026-12-13T19:00:00+08:00').getTime();
  var END   = new Date('2026-12-13T21:00:00+08:00').getTime();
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
  /* 24 小时内点过「暂不参加」/ ×：不再弹 */
  function snoozed(){
    try{ var t=parseInt(ls(SNOOZE)||'0',10); return t && Date.now()-t < DAY; }catch(e){ return false; }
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
    var goTxt = ph==='during' ? '开始考试' : (ph==='after' ? '查看活动' : '立即报名');
    var goHref = ph==='during' ? 'kaoshi.html' : 'mokao.html';
    var sub = ph==='during' ? '开考了！点击按钮直接进考场，120 分钟倒计时已开始' :
              (ph==='after' ? '本场考试已结束，点按钮查看活动与成绩安排' :
               '免费报名 · 130 题全真模考 · 真实排名真实发奖');
    ov.innerHTML =
      '<div id="yc-mockpop-card" style="position:relative;width:100%;max-width:340px;background:linear-gradient(160deg,#fffdf6,#fdf3dd);border-radius:20px;padding:26px 22px 20px;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,.35);">'+
        '<button id="yc-mockpop-x" aria-label="关闭" style="position:absolute;top:8px;right:12px;background:none;border:none;font-size:22px;color:#b9a77f;cursor:pointer;line-height:1;">&times;</button>'+
        '<div style="font-size:34px;line-height:1;">🏆</div>'+
        '<div style="font-size:20px;font-weight:900;color:#7a1a12;margin-top:6px;letter-spacing:1px;">首届模考大赛</div>'+
        '<div style="display:inline-block;margin-top:8px;background:#c8102e;color:#fff;font-size:12.5px;font-weight:800;border-radius:999px;padding:5px 14px;letter-spacing:.5px;">12月13日（周日）19:00 准时开考</div>'+
        '<div style="margin-top:12px;background:#fff;border:1.5px dashed #e8b44a;border-radius:14px;padding:10px 8px;">'+
          '<div style="font-size:11.5px;color:#8a7a5c;font-weight:700;letter-spacing:2px;">距开考还剩</div>'+
          '<div id="yc-mockpop-cd" style="font-size:26px;font-weight:900;color:#c8102e;font-variant-numeric:tabular-nums;margin-top:2px;letter-spacing:1px;">--</div>'+
        '</div>'+
        '<div style="font-size:12.5px;color:#5b4a2f;margin-top:10px;line-height:1.7;">'+sub+'</div>'+
        '<button id="yc-mockpop-go" style="display:block;width:100%;margin-top:14px;background:linear-gradient(135deg,#c8102e,#a00d24);color:#fff;border:none;border-radius:999px;padding:13px 0;font-size:16.5px;font-weight:900;letter-spacing:3px;cursor:pointer;font-family:inherit;">'+goTxt+'</button>'+
        '<button id="yc-mockpop-no" style="background:none;border:none;margin-top:10px;font-size:12px;color:#b9a77f;cursor:pointer;font-family:inherit;">暂不参加，先逛逛</button>'+
      '</div>';
    document.body.appendChild(ov);
    var cd = ov.querySelector('#yc-mockpop-cd');
    function tick(){ if(cd) cd.textContent = cdText(); }
    tick();
    var iv = setInterval(function(){
      if(!document.getElementById('yc-mockpop')){ clearInterval(iv); return; }
      tick();
    }, 1000);
    function close(){ try{ lss(SNOOZE, String(Date.now())); }catch(e){} var el=document.getElementById('yc-mockpop'); if(el) el.parentNode.removeChild(el); clearInterval(iv); }
    ov.querySelector('#yc-mockpop-x').addEventListener('click', close);
    ov.querySelector('#yc-mockpop-no').addEventListener('click', close);
    ov.addEventListener('click', function(e){ if(e.target===ov) close(); });
    ov.querySelector('#yc-mockpop-go').addEventListener('click', function(){
      track('mock_popup_click');
      lss(SRC, 'popup');
      close();
      setTimeout(function(){ window.location.href = goHref; }, 60);
    });
  }

  /* 主动打开入口：侧边栏「模考大赛」/ 首页横幅按钮调用；24h 内点过暂不参加则静默跳过 */
  function show(){
    try{
      if (document.getElementById('yc-mockpop')) return;
      if (registered()) return;
      if (snoozed()) return;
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
  /* v5 自动弹：进站延迟6秒，每会话最多一次；未报名/未静默/非答题中/活动未结束才弹 */
  function autoShow(){
    try{
      if (phase()==='after') return;
      if (registered()) return;
      if (snoozed()) return;
      if (inExamView()) return;
      if (document.getElementById('yc-mockpop')) return;
      try{ if (sessionStorage.getItem('yc-mockpop-auto-v5')) return; sessionStorage.setItem('yc-mockpop-auto-v5','1'); }catch(e){}
      show();
    }catch(e){}
  }
  setTimeout(autoShow, 6000);
  window.YCMockPop = { show: show };
})();
