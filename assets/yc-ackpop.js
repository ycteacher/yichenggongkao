/* yc-ackpop.js v1: 站长晚安弹窗（2026-12-11 凌晨）
   数据源：云端 ycgk-msg-v1 中 form:'ack' 的定向消息（与站内消息同池，仅弹窗不 toast）
   行为：打开+每5分钟拉取 → 未读的 ack 消息弹居中卡片（消息文本+「我知道啦」按钮）
        点「我知道啦」→ 写本地已读（与 yc-account 共用 ycgk.msg.read.v1，账号系统不再 toast）
        → 云端回执池 ycgk-msg-ack-v1 记 {消息id:{key16:{n:昵称,t:时间}}}（读合并→写回，fail-open）
   依赖：仅注册学员（yicheng-gk-account-v1 有 md5）；未注册不拉不弹 */
(function(){
  if (window.__ycAckPop) return; window.__ycAckPop = 1;

  var MSG_KEY = 'ycgk-msg-v1';
  var READ_KEY = 'ycgk.msg.read.v1';
  var ACK_KEY = 'ycgk-msg-ack-v1';
  var checked = false;

  function rd(k){ try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } }
  function wr(k,v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }
  function readIds(){ var a=rd(READ_KEY); return Array.isArray(a)?a:[]; }
  function markRead(ids){
    var cur=readIds();
    ids.forEach(function(i){ if(cur.indexOf(i)<0)cur.push(i); });
    wr(READ_KEY,cur.slice(-300));
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }

  /* textdb 双源读写（与 yc-notice/yc-account 同款） */
  function fetchT(u,ms){
    var ctl=new AbortController();
    var to=setTimeout(function(){ctl.abort()},ms||6000);
    return fetch(u,{cache:'no-store',signal:ctl.signal}).then(function(r){clearTimeout(to);return r},function(e){clearTimeout(to);throw e});
  }
  function cloudGet(key,cb){
    var urls=['https://textdb.online/'+key,'https://textdb.dev/api/data/'+key];
    var i=0,done=false;
    (function next(){
      if(i>=urls.length){cb(true,null);return}
      fetchT(urls[i++],6000).then(function(r){return r.ok?r.text():Promise.reject()}).then(function(t){
        if(done)return;
        if(t&&t.trim()){done=true;cb(false,t);}else{next();}
      },next);
    })();
  }
  function cloudPut(key,val,cb){
    var ok=false,n=0;
    function fin(){ n++; if(n>=2)cb(ok); }
    try{
      fetch('https://textdb.online/update',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'key='+encodeURIComponent(key)+'&value='+encodeURIComponent(val)}).then(function(){ok=true;fin()},fin);
      fetch('https://textdb.dev/api/data/'+key,{method:'POST',headers:{'Content-Type':'text/plain'},body:val}).then(function(r){if(r.ok)ok=true;fin()},fin);
    }catch(e){ cb(false); }
  }

  function myKey16(){
    try{ var a=rd('yicheng-gk-account-v1'); return (a&&a.md5)?a.md5.slice(0,16):null; }catch(e){ return null; }
  }
  function myNick(){
    try{ var a=rd('yicheng-gk-account-v1'); return (a&&a.nick)?String(a.nick):''; }catch(e){ return ''; }
  }

  function show(m){
    if(document.getElementById('ycAckMask'))return;
    markRead([m.id]); /* 先记已读：账号系统 6 秒后的 checkMsgs 不再 toast 同一条 */
    var isGift=(m.form==='gift');
    var mask=document.createElement('div');
    mask.id='ycAckMask';
    mask.style.cssText='position:fixed;inset:0;z-index:2147483850;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:16px;';
    var box=document.createElement('div');
    box.style.cssText='background:linear-gradient(160deg,#fffdf8,#f6fbf7);border-radius:18px;max-width:420px;width:100%;padding:26px 22px calc(20px + env(safe-area-inset-bottom,0px));box-shadow:0 12px 48px rgba(0,0,0,.4);text-align:center;font-family:inherit;';
    box.innerHTML=
      (isGift
        ? '<div style="font-size:44px;line-height:1">🎁</div>'+
          '<div style="margin-top:10px;font-size:17px;font-weight:800;color:#B45309">恭喜！你有一份意外惊喜</div>'+
          '<div style="margin-top:12px;font-size:15px;font-weight:600;color:#1f2937;line-height:1.8;white-space:pre-wrap;word-break:break-word;text-align:left;background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;padding:14px 14px">'+esc(String(m.text||'').slice(0,300))+'</div>'+
          '<button id="ycAckBtn" style="margin-top:20px;width:100%;padding:13px 6px;border-radius:12px;border:none;background:#15803D;color:#fff;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(21,128,61,.35)">确 定</button>'+
          '<div style="margin-top:10px;font-size:11px;color:#9ca3af">亿成公考 · 专属福利</div>'
        : '<div style="font-size:44px;line-height:1">🌙</div>'+
          '<div style="margin-top:12px;font-size:16px;font-weight:800;color:#1f2937;line-height:1.7;white-space:pre-wrap;word-break:break-word">'+esc(String(m.text||'').slice(0,300))+'</div>'+
          '<button id="ycAckBtn" style="margin-top:20px;width:100%;padding:13px 6px;border-radius:12px;border:none;background:#15803D;color:#fff;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(21,128,61,.35)">我知道啦</button>'+
          '<div style="margin-top:10px;font-size:11px;color:#9ca3af">亿成公考 · 站长深夜问候</div>');
    mask.appendChild(box);
    document.body.appendChild(mask);
    document.getElementById('ycAckBtn').addEventListener('click',function(){
      var m2=document.getElementById('ycAckMask');
      if(m2)m2.remove();
      /* 云端回执：读合并→写回（fail-open，失败不重试不阻塞） */
      cloudGet(ACK_KEY,function(e,t){
        var data={};
        if(!e&&t&&t.trim()){ try{ var d=JSON.parse(t); if(d&&typeof d==='object'&&!Array.isArray(d))data=d; }catch(ex){} }
        var k=myKey16()||('dev'+(Date.now()%100000));
        if(!data[m.id]||typeof data[m.id]!=='object')data[m.id]={};
        if(!data[m.id][k])data[m.id][k]={n:myNick(),t:Date.now()};
        cloudPut(ACK_KEY,JSON.stringify(data),function(){});
      });
    });
  }

  function check(){
    var k16=myKey16(); if(!k16)return;
    cloudGet(MSG_KEY,function(e,t){
      if(e||!t)return;
      var arr=null; try{ arr=JSON.parse(t); }catch(ex){ return; }
      if(!Array.isArray(arr))return;
      var read=readIds();
      var mine=arr.filter(function(m){ return m&&typeof m==='object'&&(m.form==='ack'||m.form==='gift')&&m.to===k16&&m.text&&read.indexOf(m.id)<0; });
      if(mine.length)setTimeout(function(){ show(mine[mine.length-1]); }, 1800);
    });
  }

  function boot(){
    if(checked)return; checked=true;
    check();
    setInterval(check,5*60*1000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
