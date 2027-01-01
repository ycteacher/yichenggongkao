/* yc-leadpop.js v5: 引流弹窗（2026-12-23 站长令；2026-12-25 站长令：进站的人全部给弹窗；2026-12-29 站长令：弹窗取消；2027-01-01 站长令：恢复弹窗）
   v3（2026-12-25）：本地已看标记 seen key v1→v2，全部进站用户（含看过旧弹窗的设备）重弹一次，弹出后仍一台设备只弹一次；文案口径不变；
   需求：强制弹窗体验差 → 新弹窗只对没看过的新用户弹一次；
   弹出即写本地标记（该设备此后不再自动弹，含点「立即报名」/「不再提醒」/✕ 任何方式关闭）；
   底部提供「不再提醒」按钮；
   云端统计：seen/go/off 计数（ycgk-leadpop-stats-v1，GET合并→POST写回，fail-open）；
   云端开关：ycgk-leadpop-cfg-v1 为 {off:true} 时全站停弹（1.5s 超时 fail-open 照常弹）；
   排除：已报1元课学员（ycgk-paid-v1 完整手机号或尾号命中即跳过，fail-open）、答题视图、已有遮罩 */
(function(){
  if (window.__ycLeadPop) return; window.__ycLeadPop = 1;

  /* 2027-01-01 站长令：恢复引流弹窗（2026-12-29 曾停弹）。12-29 的硬停 return 已移除，
     云端开关 ycgk-leadpop-cfg-v1 已同步 off:false；如需再停弹，恢复下一行 return 并把云端开关置 off:true。 */
  /* return; */

  var SEEN_KEY = 'ycgk-leadpop-seen-v3'; /* v5（2027-01-01）：恢复弹窗，seen key v2→v3，全部设备重弹一次（照12-25全员重弹先例），弹出后仍一台设备只弹一次 */
  var CFG_KEY  = 'ycgk-leadpop-cfg-v1';
  var ST_KEY   = 'ycgk-leadpop-stats-v1';
  var PAID_KEY = 'ycgk-paid-v1';

  function rd(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function markSeen(){ try{ localStorage.setItem(SEEN_KEY, String(Date.now())); }catch(e){} }

  /* 云端读写（与 yc-notice.js 同款双源）；实测 textdb 响应约1.5-2.8s，超时放宽到4s，避免开关读取被误超时 */
  function fetchT(u,ms){
    var ctl=new AbortController();
    var to=setTimeout(function(){ctl.abort()},ms||4000);
    return fetch(u,{cache:'no-store',signal:ctl.signal}).then(function(r){clearTimeout(to);return r},function(e){clearTimeout(to);throw e});
  }
  function cloudGet(key,cb){
    var urls=['https://textdb.online/'+key,'https://textdb.dev/api/data/'+key];
    var i=0,done=false;
    (function next(){
      if(i>=urls.length){cb(true,null);return}
      fetchT(urls[i++],4000).then(function(r){return r.ok?r.text():Promise.reject()}).then(function(t){
        if(done)return;
        if(t&&t.trim()){done=true;cb(false,t);}else{next();}
      },next);
    })();
  }
  function cloudPut(key,val){
    try{
      fetch('https://textdb.dev/api/data/'+key,{method:'POST',headers:{'Content-Type':'text/plain'},body:val}).catch(function(){});
      if(val.length<1500){ fetch('https://textdb.online/update/?key='+encodeURIComponent(key)+'&value='+encodeURIComponent(val)).catch(function(){}); }
    }catch(e){}
  }

  /* 统计：GET合并→POST写回，fail-open */
  function stat(k){
    cloudGet(ST_KEY,function(err,t){
      var d={v:1,seen:0,go:0,off:0};
      if(!err&&t){ try{ var p=JSON.parse(t); if(p&&p.v===1){ d.seen=+p.seen||0; d.go=+p.go||0; d.off=+p.off||0; } }catch(e){} }
      d[k]=(d[k]||0)+1;
      cloudPut(ST_KEY,JSON.stringify(d));
    });
  }

  /* 已报1元课名单：完整手机号或尾号命中即跳过（fail-open 照常弹） */
  function paidCheck(cb){
    var ids=null;
    try{
      var acc=rd('yicheng-gk-account-v1');
      if(acc&&acc.tail) ids={tail:String(acc.tail),ph:String(acc.ph||acc.phone||'')};
    }catch(e){}
    if(!ids){ cb(false); return; } /* 未登录无号码可查，照常弹 */
    fetchT('https://textdb.dev/api/data/'+PAID_KEY+'?t='+Date.now(),3000).then(function(r){return r.text()}).then(function(t){
      var paid=null; try{ paid=JSON.parse(t); }catch(e){}
      var pl=(paid&&paid.v===1&&paid.p)?paid.p:{};
      if(ids.ph&&pl[ids.ph]){ cb(true); return; }
      for(var k in pl){ if(String(k).slice(-4)===ids.tail){ cb(true); return; } }
      cb(false);
    }).catch(function(){ cb(false); });
  }

  function inQuizView(){
    try{
      if(document.querySelector('div[id^="ycOb"],[data-testid="quiz-exit"],[data-testid="option-0"]')) return true;
      if(window.YCNotify&&YCNotify.inExamView&&YCNotify.inExamView()) return true;
    }catch(e){}
    return false;
  }

  function show(){
    try{
      if(document.getElementById('ycLeadPopMask')) return;
      if(document.querySelector('#ycGiftMask,#ycMockPopMask')) return; /* 弹出前复检：其他弹层先弹则本轮让位（未写seen，下次进站再弹） */
      markSeen(); stat('seen');
      var m=document.createElement('div'); m.id='ycLeadPopMask';
      m.style.cssText='position:fixed;inset:0;z-index:1050;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:20px';
      var box=document.createElement('div');
      box.style.cssText='background:#fff;border-radius:16px;max-width:360px;width:100%;padding:22px 20px;font-family:inherit;box-shadow:0 12px 40px rgba(0,0,0,.4);text-align:center;position:relative';
      box.innerHTML='<div style="position:absolute;top:10px;right:14px;font-size:18px;color:#9ca3af;cursor:pointer" id="ycLeadPopX">✕</div>'+
        '<div style="font-size:38px;line-height:1">🎁</div>'+
        '<div style="font-size:18px;font-weight:800;color:#DC2626;margin:10px 0 2px">上课就送 10 次 1 对 1</div>'+
        '<div style="font-size:12px;color:#6b7280;margin-bottom:10px">3天带刷课 · 免费报名 · 权益3个月内有效</div>'+
        '<div style="background:#F0FDF4;border:1px solid #BBF7D0;border-radius:12px;padding:12px 12px;text-align:left;font-size:13px;line-height:1.9;color:#374151">'+
        '· <b>5次真人申论批改</b> + <b>5次真人视频问诊</b>（每次90分钟）<br>'+
        '· 亿成老师亲自直播，讲透六大板块 <b>153个秒题技巧</b><br>'+
        '· 权益覆盖到<b>3月省考</b>，考前都能用<br>'+
        '· 考前<b>预测卷免费更新</b>，跟着大考走</div>'+
        '<button id="ycLeadPopGo" style="margin-top:14px;width:100%;padding:12px 0;border:none;border-radius:10px;background:#15803D;color:#fff;font-size:15px;font-weight:800;cursor:pointer">立即报名，锁定福利</button>'+
        '<button id="ycLeadPopOff" style="margin-top:8px;width:100%;padding:10px 0;border:none;border-radius:10px;background:#f3f4f6;color:#6b7280;font-size:13px;cursor:pointer">不再提醒</button>';
      m.appendChild(box); document.body.appendChild(m);
      function close(k){
        stat(k); m.remove();
      }
      document.getElementById('ycLeadPopGo').addEventListener('click',function(){ close('go'); try{ window.location.href='yiyuan.html'; }catch(e){} });
      document.getElementById('ycLeadPopOff').addEventListener('click',function(){ close('off'); });
      document.getElementById('ycLeadPopX').addEventListener('click',function(){ m.remove(); });
    }catch(e){}
  }

  function boot(){
    try{
      if(localStorage.getItem(SEEN_KEY)) return; /* 看过=点过=✕=不再提醒：该设备永不再自动弹 */
      if(inQuizView()) return;
      if(document.querySelector('.yc-modal-mask,#ycGiftMask,#ycMockPopMask')) return;
      cloudGet(CFG_KEY,function(err,t){
        try{
          if(!err&&t){ var c=JSON.parse(t); if(c&&c.off) return; } /* 站长远程开关：off 即全站停弹 */
        }catch(e){}
        paidCheck(function(paid){ if(paid) return; show(); });
      });
    }catch(e){}
  }

  function ready(){
    try{ if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',function(){ setTimeout(boot,4000); }); } else { setTimeout(boot,4000); } }catch(e){ setTimeout(boot,4000); }
  }
  ready();
})();
