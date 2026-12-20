/* yc-track.js v2: 数据埋点层
   事件名+时间戳+匿名锚点(md5)，不含手机号明文；
   本地队列暂存，定期重试上报 textdb；失败静默降级，不影响主功能。
   v2: 修复内嵌 md5（T[5] 常数转录错误 1200143054→1200080426、UTF-8 长度口径），
       与 tools/md5_ref.js 同源（blueimp 核心，BSD）。 */
/* v3: 用户来源归因——解析 ?from= 参数，首触写入 localStorage(yc-user-source)，
   全事件携带来源 key；新增 yc_source_visit(首次进入) 与 yc_source_installed(安装/standalone) 事件；
   来源映射集中在 SOURCE_MAP，新增来源只加映射不改逻辑。 */
/* v10: 实时在线心跳——每30s向 api.ycgongkao.top 上报匿名会话（设备三分类+页面路径），
   供站长后台实时在线/今日访问统计；失败静默，不影响主功能。 */
/* v6: 修复上报卡死（2026-11-30）——读取改双源+超时8s+定时/可见性补发，详见 flush 注释。
   v7: 修复双镜像分叉丢事件（2026-12-01）——flush 读取改「两个镜像都等齐后合并事件池再写回」，
       此前 got 取最后到达的镜像（race 决定），读到旧镜像时写回会抹掉另一镜像上的新事件。 */
(function(){
  if(window.YCTrack) return;
  var QKEY='ycgk.track.q.v1', UIDKEY='ycgk.track.uid.v1';
  var PUTS=[
    /* v8: online 源改表单 POST——池超 ~19KB 后 GET 拼 URL 超平台上限被重置（探针实测），事件池 11-30 起全量压单（v174 预警链路同类坑）
       v9: online 写入成功判定改看响应体——textdb.online 有 20 万字符上限，超限时返回 HTTP 200 但 body={"status":0}，
       原 v8 只看 HTTP 状态码把超限写入误判成功，池涨到压线后 online 静默停更（12-03 实测根因）。 */
    function(k,v,cb){fetch('https://textdb.online/update/?key='+encodeURIComponent(k),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'value='+encodeURIComponent(v)}).then(function(r){return r.text().then(function(t){var ok=false;try{ok=JSON.parse(t).status===1}catch(e){}cb(ok)})},function(){cb(false)})},
    function(k,v,cb){fetch('https://textdb.dev/api/data/'+k,{method:'POST',headers:{'Content-Type':'text/plain'},body:v}).then(function(r){cb(!!r.ok)},function(){cb(false)})}
  ];
  function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lss(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  /* 标准 MD5（RFC 1321），UTF-8 输入，小写 hex。blueimp 核心精简版 */
  function md5(str){
    function safeAdd(x,y){var lsw=(x&0xFFFF)+(y&0xFFFF);var msw=(x>>16)+(y>>16)+(lsw>>16);return (msw<<16)|(lsw&0xFFFF);}
    function bitRol(num,cnt){return (num<<cnt)|(num>>>(32-cnt));}
    function md5cmn(q,a,b,x,s,t){return safeAdd(bitRol(safeAdd(safeAdd(a,q),safeAdd(x,t)),s),b);}
    function md5ff(a,b,c,d,x,s,t){return md5cmn((b&c)|(~b&d),a,b,x,s,t);}
    function md5gg(a,b,c,d,x,s,t){return md5cmn((b&d)|(c&~d),a,b,x,s,t);}
    function md5hh(a,b,c,d,x,s,t){return md5cmn(b^c^d,a,b,x,s,t);}
    function md5ii(a,b,c,d,x,s,t){return md5cmn(c^(b|~d),a,b,x,s,t);}
    function binlMD5(x,len){
      x[len>>5]|=0x80<<(len%32);
      x[(((len+64)>>>9)<<4)+14]=len;
      var i,olda,oldb,oldc,oldd;
      var a=1732584193,b=-271733879,c=-1732584194,d=271733878;
      for(i=0;i<x.length;i+=16){
        olda=a;oldb=b;oldc=c;oldd=d;
        a=md5ff(a,b,c,d,x[i],7,-680876936);d=md5ff(d,a,b,c,x[i+1],12,-389564586);c=md5ff(c,d,a,b,x[i+2],17,606105819);b=md5ff(b,c,d,a,x[i+3],22,-1044525330);
        a=md5ff(a,b,c,d,x[i+4],7,-176418897);d=md5ff(d,a,b,c,x[i+5],12,1200080426);c=md5ff(c,d,a,b,x[i+6],17,-1473231341);b=md5ff(b,c,d,a,x[i+7],22,-45705983);
        a=md5ff(a,b,c,d,x[i+8],7,1770035416);d=md5ff(d,a,b,c,x[i+9],12,-1958414417);c=md5ff(c,d,a,b,x[i+10],17,-42063);b=md5ff(b,c,d,a,x[i+11],22,-1990404162);
        a=md5ff(a,b,c,d,x[i+12],7,1804603682);d=md5ff(d,a,b,c,x[i+13],12,-40341101);c=md5ff(c,d,a,b,x[i+14],17,-1502002290);b=md5ff(b,c,d,a,x[i+15],22,1236535329);
        a=md5gg(a,b,c,d,x[i+1],5,-165796510);d=md5gg(d,a,b,c,x[i+6],9,-1069501632);c=md5gg(c,d,a,b,x[i+11],14,643717713);b=md5gg(b,c,d,a,x[i],20,-373897302);
        a=md5gg(a,b,c,d,x[i+5],5,-701558691);d=md5gg(d,a,b,c,x[i+10],9,38016083);c=md5gg(c,d,a,b,x[i+15],14,-660478335);b=md5gg(b,c,d,a,x[i+4],20,-405537848);
        a=md5gg(a,b,c,d,x[i+9],5,568446438);d=md5gg(d,a,b,c,x[i+14],9,-1019803690);c=md5gg(c,d,a,b,x[i+3],14,-187363961);b=md5gg(b,c,d,a,x[i+8],20,1163531501);
        a=md5gg(a,b,c,d,x[i+13],5,-1444681467);d=md5gg(d,a,b,c,x[i+2],9,-51403784);c=md5gg(c,d,a,b,x[i+7],14,1735328473);b=md5gg(b,c,d,a,x[i+12],20,-1926607734);
        a=md5hh(a,b,c,d,x[i+5],4,-378558);d=md5hh(d,a,b,c,x[i+8],11,-2022574463);c=md5hh(c,d,a,b,x[i+11],16,1839030562);b=md5hh(b,c,d,a,x[i+14],23,-35309556);
        a=md5hh(a,b,c,d,x[i+1],4,-1530992060);d=md5hh(d,a,b,c,x[i+4],11,1272893353);c=md5hh(c,d,a,b,x[i+7],16,-155497632);b=md5hh(b,c,d,a,x[i+10],23,-1094730640);
        a=md5hh(a,b,c,d,x[i+13],4,681279174);d=md5hh(d,a,b,c,x[i],11,-358537222);c=md5hh(c,d,a,b,x[i+3],16,-722521979);b=md5hh(b,c,d,a,x[i+6],23,76029189);
        a=md5hh(a,b,c,d,x[i+9],4,-640364487);d=md5hh(d,a,b,c,x[i+12],11,-421815835);c=md5hh(c,d,a,b,x[i+15],16,530742520);b=md5hh(b,c,d,a,x[i+2],23,-995338651);
        a=md5ii(a,b,c,d,x[i],6,-198630844);d=md5ii(d,a,b,c,x[i+7],10,1126891415);c=md5ii(c,d,a,b,x[i+14],15,-1416354905);b=md5ii(b,c,d,a,x[i+5],21,-57434055);
        a=md5ii(a,b,c,d,x[i+12],6,1700485571);d=md5ii(d,a,b,c,x[i+3],10,-1894986606);c=md5ii(c,d,a,b,x[i+10],15,-1051523);b=md5ii(b,c,d,a,x[i+1],21,-2054922799);
        a=md5ii(a,b,c,d,x[i+8],6,1873313359);d=md5ii(d,a,b,c,x[i+15],10,-30611744);c=md5ii(c,d,a,b,x[i+6],15,-1560198380);b=md5ii(b,c,d,a,x[i+13],21,1309151649);
        a=md5ii(a,b,c,d,x[i+4],6,-145523070);d=md5ii(d,a,b,c,x[i+11],10,-1120210379);c=md5ii(c,d,a,b,x[i+2],15,718787259);b=md5ii(b,c,d,a,x[i+9],21,-343485551);
        a=safeAdd(a,olda);b=safeAdd(b,oldb);c=safeAdd(c,oldc);d=safeAdd(d,oldd);
      }
      return [a,b,c,d];
    }
    function binl2hex(binarray){
      var hexTab='0123456789abcdef',str='',i;
      for(i=0;i<binarray.length*4;i++){
        str+=hexTab.charAt((binarray[i>>2]>>((i%4)*8+4))&0xF)+
             hexTab.charAt((binarray[i>>2]>>((i%4)*8))&0xF);
      }
      return str;
    }
    function str2binl(s){
      var bin=[],mask=(1<<8)-1,i;
      var u=unescape(encodeURIComponent(s));
      for(i=0;i<u.length*8;i+=8)bin[i>>5]|=(u.charCodeAt(i/8)&mask)<<(i%32);
      return bin;
    }
    return binl2hex(binlMD5(str2binl(str),unescape(encodeURIComponent(str)).length*8));
  }
  window.__ycmd5=md5;
  /* 匿名锚点：注册手机号md5+设备ID，不含明文 */
  function anchor(){
    var u=ls(UIDKEY);
    if(!u){
      var phone=(function(){try{var s=JSON.parse(ls('yicheng-gk-account-v1')||'null');return (s&&s.md5)||''}catch(e){return ''}})();
      var did=ls('ycgk.did.v1')||'';
      u=md5((phone||'anon')+'|'+did).slice(0,16);
      lss(UIDKEY,u);
    }
    return u;
  }
  function queue(){try{return JSON.parse(ls(QKEY)||'[]')}catch(e){return []}}
  function saveQ(q){try{lss(QKEY,JSON.stringify(q.slice(-200)))}catch(e){}}
  function track(ev,extra){
    try{
      var q=queue();
      var sc=''; try{ var us=JSON.parse(ls(SRC_KEY)||'null'); if(us&&us.key)sc=us.key; }catch(e){}
      q.push({e:String(ev).slice(0,40),t:Date.now(),a:anchor(),s:sc,x:extra||null});
      saveQ(q);
      flush();
    }catch(e){}
  }
  var flushing=false;
  var POOL_KEY='ycgk-track-v1', POOL_GETS=['https://textdb.online/'+POOL_KEY,'https://textdb.dev/api/data/'+POOL_KEY], POOL_CAP=2000; /* v9: 3000→2000——每事件约83字节，3000条约200KB压 textdb.online 20万字符写入上限，2000条约133KB留足余量 */
  function putPool(pool,cb){
    var s=JSON.stringify(pool),done=0,ok=false;
    PUTS.forEach(function(p){p(POOL_KEY,s,function(r){done++;if(r)ok=true;if(done===PUTS.length)cb(ok)})});
  }
  function flush(){
    if(flushing)return;
    var q=queue();
    if(!q.length)return;
    flushing=true;
    var batch={v:2,ts:Date.now(),ev:q.slice(-100)};
    function fin(ok){
      flushing=false;
      if(ok){var q2=queue();saveQ(q2.slice(batch.ev.length))}
    }
    /* 读-合并-写：多设备事件池合并，避免互相覆盖
       v2 fail-closed：读失败/超时/读到异常内容时不再降级覆盖写（防云池被清空），事件留在本地队列下次再发
       v6 修复上报卡死（2026-11-30）：①读取改双源（主源+备源，任一成功即用，此前只读主源，主源抽风时事件永久压本地）；
          ②超时 2.5s→8s；③新增每 3 分钟定时重发 + 页面回前台/隐藏时补发，积压事件自动清欠
       v7 修复双镜像分叉（2026-12-01）：两个镜像都等齐后，事件池取并集（t|e|a 去重）再写回两个镜像；
          此前 got 取最后到达的镜像，读到旧镜像时写回会抹掉另一镜像上的新事件 */
    var done=false;
    var timer=setTimeout(function(){
      if(done)return;done=true;
      fin(false);
    },8000);
    var gotLists=[],pending=POOL_GETS.length;
    function settle(){
      if(done)return;done=true;clearTimeout(timer);
      if(!gotLists.length){ fin(false); return; }
      var seen={},evs=[];
      gotLists.forEach(function(list){
        list.forEach(function(e){
          if(!e)return;
          var k=e.t+'|'+e.e+'|'+(e.a||'');
          if(!seen[k]){seen[k]=1;evs.push(e);}
        });
      });
      var add=batch.ev.filter(function(e){return !seen[e.t+'|'+e.e+'|'+(e.a||'')]});
      putPool({v:2,ts:Date.now(),ev:evs.concat(add).slice(-POOL_CAP)},function(r){fin(r)});
    }
    POOL_GETS.forEach(function(u){
      fetch(u+'?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){
        if(done)return;
        var pool=null;try{pool=JSON.parse(t)}catch(e){}
        if(pool&&pool.v===2&&Array.isArray(pool.ev)){ gotLists.push(pool.ev); }
        if(--pending>0)return;
        settle();
      }).catch(function(){
        if(done)return;
        if(--pending>0)return;
        settle();
      });
    });
  }
  /* ---------- 用户来源归因（v3） ---------- */
  var SRC_KEY='yc-user-source';
  var SOURCE_MAP={share_video:'通过外链分享视频获取用户'};
  /* 转发活动（2026-11-29 起）：from=zf-XXXXXXXX 专属链接，zf- 后为邀请人账号 md5 前 8 位 */
  function srcKeyInfo(k){
    if(SOURCE_MAP[k])return {k:k,n:SOURCE_MAP[k]};
    if(/^zf-[0-9A-Za-z]{4,16}$/.test(k))return {k:k,n:'转发活动'};
    return null;
  }
  function getSrc(){ try{ var s=JSON.parse(ls(SRC_KEY)||'null'); return (s&&s.key)?s:null; }catch(e){ return null; } }
  function srcName(k){ var i=srcKeyInfo(k); return i?i.n:(SOURCE_MAP[k]||''); }
  function initSource(){
    try{
      var m=location.search.match(/[?&]from=([a-zA-Z0-9_-]{1,32})/);
      if(!m||!srcKeyInfo(m[1]))return;               /* 未知来源不记录 */
      if(getSrc())return;                            /* 首触归因：已有记录不覆盖不重报 */
      lss(SRC_KEY,JSON.stringify({key:m[1],at:Date.now()}));
      track('yc_source_visit',{k:m[1],n:srcKeyInfo(m[1]).n});
    }catch(e){}
  }
  function reportInstalled(){
    try{
      if(ls('yc-src-inst.v1'))return;                /* 每台设备只报一次 */
      lss('yc-src-inst.v1','1');
      var sc=getSrc();
      track('yc_source_installed',{k:(sc&&sc.key)||'',n:sc?srcName(sc.key):'',at:sc?sc.at:0});
    }catch(e){}
  }
  window.YCTrack={track:track,flush:flush,anchor:anchor,md5:md5,getSrc:getSrc,srcName:srcName,reportInstalled:reportInstalled,SOURCE_MAP:SOURCE_MAP};
  try{initSource()}catch(e){}
  try{
    if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)reportInstalled();
    window.addEventListener('appinstalled',reportInstalled);
  }catch(e){}
  /* v6: 定时与可见性补发——本地有积压时每 3 分钟重试，回前台/切后台时补发一次 */
  try{
    setInterval(function(){ try{ if(queue().length)flush(); }catch(e){} },3*60*1000);
    document.addEventListener('visibilitychange',function(){ try{ if(!document.hidden&&queue().length)flush(); }catch(e){} });
    window.addEventListener('pagehide',function(){ try{ if(queue().length)flush(); }catch(e){} });
  }catch(e){}
  try{track('open')}catch(e){}

  /* v10: 实时在线心跳 */
  try{
    function hbDev(){
      var w=0;
      try{w=Math.min(screen.width||0,screen.height||0)}catch(e){}
      var touch=false;
      try{touch=('ontouchstart' in window)||((navigator.maxTouchPoints||0)>0)}catch(e){}
      var ua=navigator.userAgent||'';
      if(/iPad|Tablet|PlayBook|Silk/i.test(ua)||(touch&&w>=600&&w<=1024))return 'tablet';
      if(/Mobi|Android|iPhone/i.test(ua)||(touch&&w>0&&w<600))return 'phone';
      return 'pc';
    }
    function hbSid(){
      try{
        var k='ycgk.hb.sid.v1',v=ls(k);
        if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);lss(k,v);}
        return v;
      }catch(e){return 'anon'+Math.random().toString(36).slice(2)+Date.now().toString(36)}
    }
    var HB_API='https://api.ycgongkao.top/api/pub/heartbeat';
    var HB_SID=hbSid(),HB_DEV=hbDev();
    function hbBeat(){
      try{
        var u=anchor();
        fetch(HB_API,{method:'POST',headers:{'Content-Type':'text/plain'},keepalive:true,
          body:JSON.stringify({sid:HB_SID,d:HB_DEV,u:u||'',p:(location.pathname||'').slice(0,80)})
        }).catch(function(){});
      }catch(e){}
    }
    hbBeat();
    setInterval(function(){try{if(document.visibilityState!=='hidden')hbBeat()}catch(e){}},30000);
    document.addEventListener('visibilitychange',function(){try{if(document.visibilityState==='visible')hbBeat()}catch(e){}});
  }catch(e){}

  /* v11: 媒体观看时长统计——视频/音频播放心跳累计上报（河南专区视频、通勤必听音频、各页播放器）。
     播放中每秒累计、每15秒上报增量；暂停/播完/离开页面补报；sendBeacon 兜底防丢。
     videos.html 的 localPlayer 自带统计（ycgk-vid-v1），跳过避免重复计数。失败静默。 */
  try{
    (function(){
      var MS_API='https://api.ycgongkao.top/api/pub/mediastat';
      function msKey(el){
        try{
          var k=(el.dataset&&(el.dataset.ycMediaId||el.dataset.ycId))||el.id||'';
          if(!k){var src=el.currentSrc||el.src||'';k='m'+(src?src.split('/').pop().replace(/\.[a-z0-9]+(\?.*)?$/i,'').slice(-40):'x');}
          return (location.pathname.replace(/^\//,'').replace(/\.html?$/,'')||'p')+'|'+String(k).slice(0,100);
        }catch(e){return 'unknown'}
      }
      function msTitle(el){
        try{
          if(el.dataset&&el.dataset.ycTitle)return el.dataset.ycTitle;
          var sels=['#vidTitle','#ttl'];
          for(var i=0;i<sels.length;i++){var q=document.querySelector(sels[i]);if(q&&q.textContent&&q.textContent.trim())return q.textContent.trim().slice(0,80);}
        }catch(e){}
        return '';
      }
      function msSend(el,ev,useBeacon){
        try{
          var a=el.__ycacc;if(!a)return;
          var delta=a.sec-a.reported;if(delta<=0&&ev==='hb')return;
          if(delta<0)delta=0;
          var body={k:a.k,t:a.t,p:(location.pathname||'').slice(0,80),u:anchor(),s:Math.round(delta),ev:ev};
          if(ev==='end')body.st=Math.round(a.sec);
          a.reported=a.sec;
          if(useBeacon&&navigator.sendBeacon){navigator.sendBeacon(MS_API,new Blob([JSON.stringify(body)],{type:'text/plain'}));return;}
          fetch(MS_API,{method:'POST',headers:{'Content-Type':'text/plain'},keepalive:ev!=='hb',body:JSON.stringify(body)}).catch(function(){});
        }catch(e){}
      }
      function msTick(el){
        try{
          var a=el.__ycacc;if(!a)return;
          if(!el.paused&&!el.ended&&!document.hidden)a.sec+=1;
          a.n=(a.n||0)+1;
          if(a.n%15===0)msSend(el,'hb',false);
        }catch(e){}
      }
      function msStart(el){
        try{
          if(el.id==='localPlayer')return;
          if(!el.__ycacc)el.__ycacc={k:msKey(el),t:msTitle(el),sec:0,reported:0,n:0,started:false,timer:null};
          var a=el.__ycacc;
          if(!a.started){a.started=true;msSend(el,'start',false);}
          if(!a.timer)a.timer=setInterval(function(){msTick(el)},1000);
        }catch(e){}
      }
      function msStop(el,final){
        try{
          var a=el.__ycacc;if(!a)return;
          if(a.timer){clearInterval(a.timer);a.timer=null;}
          if(a.sec>0)msSend(el,final?'end':'hb',final);
          a.sec=0;a.reported=0;
        }catch(e){}
      }
      function isMedia(el){return el&&(el.tagName==='VIDEO'||el.tagName==='AUDIO')}
      document.addEventListener('play',function(e){var el=e.target;if(isMedia(el))msStart(el)},true);
      document.addEventListener('pause',function(e){var el=e.target;if(isMedia(el))msStop(el,false)},true);
      document.addEventListener('ended',function(e){var el=e.target;if(isMedia(el))msStop(el,true)},true);
      window.addEventListener('pagehide',function(){
        try{
          var els=document.querySelectorAll('video,audio');
          for(var i=0;i<els.length;i++){var el=els[i];if(el.__ycacc&&el.__ycacc.sec>0)msSend(el,'end',true);}
        }catch(e){}
      },true);
    })();
  }catch(e){}
})();
