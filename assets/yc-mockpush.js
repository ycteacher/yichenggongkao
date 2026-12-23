/* yc-mockpush.js v1: 第二次模考（2026-12-20 17:00）全站高频弹窗
   行为：未报名且未永久关闭者，每次进站必弹 + 站内每3分钟可再弹；
        已报名（本地 yc-mock-mine-v1）或已点「我不想参加本次考试」（yc-mock2-optout）不弹。
   内容：实时倒计时 + 今天17:00第二次模考大赛开考 + 立即报名(mokao.html#baoming) + 永久关闭。 */
(function(){
  if (window.__ycMockPush) return; window.__ycMockPush = 1;
  return; /* 12-24站长令：模考大赛已结束，整站隐藏模考入口与弹窗（页面文件保留，随时可恢复），本弹窗脚本停用 */

  var START_MS = new Date('2026-12-20T17:00:00+08:00').getTime();
  var END_MS   = new Date('2026-12-20T19:00:00+08:00').getTime();
  var OPTOUT_KEY = 'yc-mock2-optout';
  var MINE_KEY = 'yc-mock-mine-v1';
  var LAST_KEY = 'yc-mock2-lastpop';
  var REPEAT_MS = 3 * 60 * 1000;

  function rd(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }
  function optedOut(){ try{ return localStorage.getItem(OPTOUT_KEY)==='1'; }catch(e){ return false; } }
  function signedUp(){ var m=rd(MINE_KEY); return !!(m && typeof m==='object' && m.code); }
  function isKaoshiPage(){ return /(^|\/)kaoshi\.html(\?|#|$)/.test(location.pathname+location.search) || location.pathname.indexOf('kaoshi.html')>=0; }

  function cdText(){
    var d = START_MS - Date.now();
    if (d <= 0) return Date.now() < END_MS ? '已开考' : '本场已收卷';
    var s = Math.floor(d/1000), h = Math.floor(s/3600), m = Math.floor(s%3600/60), sec = s%60;
    function pad(n){ return (n<10?'0':'')+n; }
    return pad(h)+':'+pad(m)+':'+pad(sec);
  }

  var cdEl = null, timerId = null;
  function show(){
    if (document.getElementById('ycMockMask')) return;
    var mask=document.createElement('div');
    mask.id='ycMockMask';
    mask.style.cssText='position:fixed;inset:0;z-index:2147483840;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:16px;';
    var box=document.createElement('div');
    box.style.cssText='background:linear-gradient(160deg,#fffdf8,#fff3ec);border-radius:18px;max-width:420px;width:100%;padding:26px 22px calc(20px + env(safe-area-inset-bottom,0px));box-shadow:0 12px 48px rgba(0,0,0,.4);text-align:center;font-family:inherit;';
    box.innerHTML=
      '<div style="font-size:42px;line-height:1">📣</div>'+
      '<div style="margin-top:10px;font-size:17px;font-weight:800;color:#c2410c;line-height:1.6">今天 17:00 第二次模考大赛开考</div>'+
      '<div style="margin-top:8px;font-size:13px;color:#7c6a5e">距开考还有 <b id="ycMockCd" style="font-size:22px;color:#e0562a;letter-spacing:1px">'+cdText()+'</b></div>'+
      '<a href="mokao.html#baoming" style="margin-top:18px;display:block;padding:13px 6px;border-radius:12px;background:#e0562a;color:#fff;font-size:15px;font-weight:700;text-decoration:none;box-shadow:0 4px 14px rgba(224,86,42,.35)">立即报名</a>'+
      '<button id="ycMockNo" style="margin-top:12px;background:none;border:none;color:#9ca3af;font-size:12px;cursor:pointer;text-decoration:underline">我不想参加本次考试</button>'+
      '<div style="margin-top:8px;font-size:11px;color:#c8b8ac">亿成公考 · 第二次模考大赛（12·20）</div>';
    mask.appendChild(box);
    document.body.appendChild(mask);
    cdEl = document.getElementById('ycMockCd');
    timerId = setInterval(function(){
      if (!cdEl) { clearInterval(timerId); return; }
      cdEl.textContent = cdText();
    }, 1000);
    document.getElementById('ycMockNo').addEventListener('click', function(){
      try{ localStorage.setItem(OPTOUT_KEY,'1'); }catch(e){}
      var m2=document.getElementById('ycMockMask');
      if(m2)m2.remove();
      if(timerId)clearInterval(timerId);
    });
  }

  function maybe(force){
    if (optedOut() || signedUp()) return;
    if (Date.now() >= END_MS) return;
    if (isKaoshiPage()) return; /* 考场页有自己的倒计时条，不叠加弹窗 */
    if (!force) {
      var last = 0;
      try{ last = parseInt(localStorage.getItem(LAST_KEY)||'0',10)||0; }catch(e){}
      if (Date.now() - last < REPEAT_MS) return;
    }
    try{ localStorage.setItem(LAST_KEY, String(Date.now())); }catch(e){}
    show();
  }

  function boot(){
    maybe(true);
    setInterval(function(){ maybe(false); }, 30 * 1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
