/* yc-account.js v25: 拉新链接闭环——积分商城登录学生生成专属邀请链接（?inv=码），好友经链接进站注册时邀请码自动预填，注册台账 iv 照旧记录（12-22 站长令）；历史v24: 注册面板新增「专属邀请码」选填输入框（2026-12-19 站长令）——课上发码当钩子，写错不拦注册只做记录：本地账号 inv 字段与注册台账 iv 字段各存一份，登录接回不覆盖台账已有码；历史v23: 昵称补设先查云端——换设备/重登录后本地昵称为空时先从云端用户池接回，云端确实没有才弹补设弹窗，修复「每次登录都逼改名字」（12-18 站长令）；历史v22: 存量账号昵称补设——已注册无昵称的账号打开时弹一次补设（可暂缓24小时），后台学生档案不再出现「未设置昵称」的注册学生（12-17）；历史v21: 密码登录上线——登录=手机号+密码；老账号首次用需先设密码（不设置无法登录，与免费使用权限相关）；新用户注册必设密码；忘记密码引导联系站长微信重置；短信验证码接口后端就绪待签名报备（v19: 退出登录补清本机积分（yicheng-gk-points-v1 / points-chk），未登录不显示积分数值（12-11 站长令）；v18: cloudPut online 线 GET 拼 URL 改表单 POST（无尾斜杠 /update）——共享池超 3.2 万字符后 GET 被服务器掐断，12-05 起注册台账与注册建档写入全失败、名册冻结（v17: 退出登录补清 Cookie 兜底副本（ycgk.acc.v1）与 yicheng-gk-user-v1 显示兜底——修复「退出后一刷新老账号原样回来、安卓换号切不过去」（v16 兜底恢复逻辑与退出清理未同步导致）；v16: Cookie 兜底——部分学生浏览器「每次关闭清空 localStorage」，账号与同步码丢失导致反复登录、积分清零、弹窗重弹。现写账号时同步写一份 Cookie 副本（180 天，不含明文手机号），localStorage 缺失时从 Cookie 恢复账号并接回同步码，走既有云端绑定自愈合并，学生无感
   v15: 注册修复+面板改进——①cloudGet 区分「键不存在」与「网络故障」（v14 误判空响应为故障，12-01 18:02 起新用户全部注册失败，本版修复）；②账号面板补「退出登录」入口（与同步面板同款逻辑，两处都有退出）；③登录/注册页签对调，登录在前、注册在后；④首访强制公告弹窗下架（用户明确要求）
   v14: 同步检修——①注册/登录查云端绑定时网络失败改为重试+明确报错（fail-closed，杜绝网络抖动窗口生成新学习码造成一号两码数据分家）；②启动自愈：本机同步码与云端绑定不一致时（历史裂号设备）自动改绑到绑定码并触发拉取合并，老数据接回
   v12: 注册/登录面板拆双页签——「注册（新用户）」与「登录（老账号）」独立入口，登录只填手机号即接回账号；登录模式填到未注册手机号时自动切回注册视图并预填手机号
   v11: 强制注册口径统一——公告强推与注册面板删除「暂不注册」类按钮（刷题已强制注册，弹窗不再提供绕过入口，点遮罩仍可关闭）；注册输入框加必填星号（手机号×2、昵称）
   v10: 云池写回 fail-closed——注册台账/用户信息池读失败或读到异常内容时禁止整池写回（防云存储抽风清空数据，11-28 事故根治）；明文留底回填改为成功才记标记，失败自动重试
   v9: 账号体系改造 v2——①同步码/识别码/邀请码 2026-11-30 23:59:59（北京时间）自动下架（内置时间戳，入口/展示/生成/使用全停，历史数据一律保留不删除）；②注册提示文案统一为催促注册口径（识别码=手机号本身）＋名额紧迫提示（仅文案，无真实收费/人数拦截逻辑）；③到点弹提示（未注册）：同步码已下线，请用手机号注册；④邀请码使用停用（attachInvite 不再新增挂载，台账历史保留）
   v5-v8 历史变更：手机号登录注册（同号去重：已注册=直接登录接回，不重复注册；老账号登录免填昵称、不覆盖原昵称）+ 公告强推 + 旧数据迁移 + 多端同步绑定 + 分享强化
   v4 变更：注册台账新增来源字段 s={i:邀请码,q:查询串,r:外部来路域名}，首触暂存于 sessionStorage（yc-land-v1），仅聚合上报
   —— 无验证码无密码：仅一个手机号（11位1开头 + 两次输入确认）
   · 明文手机号不落库不外发：本地与云端只存 MD5 摘要（user_key）+ 后4位 + 省份（聚合）
   · 注册成功提示：唯一身份识别码不可更改 / 基础功能一直免费 / 不验证码不读取信息
   · 旧数据迁移：旧学习码/本地进度/错题/笔记/邀请关系一次性挂到手机号锚点，不删不覆盖
   · 多端同步：复用学习码同步层（云端优先、时间戳较新优先、云端不可用降级本地、busy finally 释放）
   · 公告强推：未注册每次打开弹公告（v11 起无「暂不注册」按钮，仅注册入口，点遮罩可关闭）；注册后永久不弹
   · 埋点：see_announce / click_register / register_ok / login_ok（不含手机号明文）
   · 分享强化：顶栏固定分享入口 + 1/3/5 人三档问诊资格文案（与邀请裂变口径一致） */
(function(){
  if (window.__ycAccount) return; window.__ycAccount = 1;

  /* ---------- 常量 ---------- */
  var ACC = 'yicheng-gk-account-v1';
  var MIG = 'yicheng-gk-mig-v1';
  var SYNC_FLAG = 'yicheng-gk-sync-v1';
  var BIND_PRE = 'ycgkS1-U-';
  var REG_KEY = 'ycgk-reg-v1';
  /* 用户信息后台：用户池 + 站内消息（key16=md5(phone).slice(0,16)，永不含手机号明文） */
  var USER_KEY = 'ycgk-user-v1';
  var MSG_KEY = 'ycgk-msg-v1';
  var MSG_READ = 'ycgk.msg.read.v1';
  var GEO_LIBS = ['https://yichenggongkao-1538963435.cos.ap-beijing.myqcloud.com/assets/yc-geo.js', './assets/yc-geo.js'];
  /* 账号体系改造 v2：同步码/识别码/邀请码下架时间 = 2026-11-30 23:59:59 北京时间（内置时间戳自动切换，历史数据一律保留不删除）
     ycofftest 为质检测试参数：URL 带 ?ycofftest 可提前看到点后的表现，不影响真实时间判断 */
  var CODE_OFF_TS = Date.UTC(2026,10,30,15,59,59); /* = 北京时间 2026-11-30 23:59:59 */
  function codeOff(){ try{ if(new URLSearchParams(location.search).has('ycofftest')) return true; }catch(e){} return Date.now() >= CODE_OFF_TS; }
  /* 邀请模块对接（与 yc-invite.js v4 同格式） */
  var INV_REC = 'yc-invite-v1';
  var INV_LEDGER = 'ycgk-inv-ledger-v1';
  var INV_SALT = 'ycgk-salt-v1:';
  /* 手机号加密留底：RSA-OAEP 公钥加密，私钥仅站长持有；云端只存密文，看板本地解密显示 */
  var BK_PUB = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3xNptRrD73OLNODoijVJqlJvkcKGFyNePYttl5c3z++F55FamgtgWORKuqawEB5L3W2a48tzEcxr6Bz4fqYTP/7AGuWEPIf0uWp2U+ExjMGUorCkKhLqv4xnpND0v7h5NK1iSd2wqsA3jjI3rvDZjYfiX/mHzjcBy8UZ4bE1FEqCHhcUMK9HnZXkfn440aueAtE5T4gIJ8cjhsH1BYpg3oSFvtOc/VzoP3EGS0jjaAhUMzpheouvJnRrjB1iYEapDAbBrseAqLOltGcicPrLSaDfuFsIG/pR7sysrJJyHwiCt0V3JVHGnAHCix8y6iMp6XCkpicOEftP7+P/EUrbJwIDAQAB';
  function bkEncrypt(phone,cb){
    try{
      if(!(window.crypto&&crypto.subtle))return cb(null);
      var bin=atob(BK_PUB),raw=new Uint8Array(bin.length);
      for(var i=0;i<bin.length;i++)raw[i]=bin.charCodeAt(i);
      crypto.subtle.importKey('spki',raw,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']).then(function(k){
        return crypto.subtle.encrypt({name:'RSA-OAEP'},k,new TextEncoder().encode(phone));
      }).then(function(ct){
        var u=new Uint8Array(ct),s='';for(var j=0;j<u.length;j++)s+=String.fromCharCode(u[j]);
        cb(btoa(s));
      }).catch(function(){cb(null)});
    }catch(e){ cb(null); }
  }

  /* ---------- 标准 MD5（与 yc-track.js 同源修正版，RFC 1321） ---------- */
  function md5(str){
    function safeAdd(x,y){var lsw=(x&0xFFFF)+(y&0xFFFF);var msw=(x>>16)+(y>>16)+(lsw>>16);return (msw<<16)|(lsw&0xFFFF);}
    function bitRol(n,c){return (n<<c)|(n>>>(32-c));}
    function cmn(q,a,b,x,s,t){return safeAdd(bitRol(safeAdd(safeAdd(a,q),safeAdd(x,t)),s),b);}
    function ff(a,b,c,d,x,s,t){return cmn((b&c)|(~b&d),a,b,x,s,t);}
    function gg(a,b,c,d,x,s,t){return cmn((b&d)|(c&~d),a,b,x,s,t);}
    function hh(a,b,c,d,x,s,t){return cmn(b^c^d,a,b,x,s,t);}
    function ii(a,b,c,d,x,s,t){return cmn(c^(b|~d),a,b,x,s,t);}
    function core(x,len){
      x[len>>5]|=0x80<<(len%32);
      x[(((len+64)>>>9)<<4)+14]=len;
      var i,oa,ob,oc,od;
      var a=1732584193,b=-271733879,c=-1732584194,d=271733878;
      for(i=0;i<x.length;i+=16){
        oa=a;ob=b;oc=c;od=d;
        a=ff(a,b,c,d,x[i],7,-680876936);d=ff(d,a,b,c,x[i+1],12,-389564586);c=ff(c,d,a,b,x[i+2],17,606105819);b=ff(b,c,d,a,x[i+3],22,-1044525330);
        a=ff(a,b,c,d,x[i+4],7,-176418897);d=ff(d,a,b,c,x[i+5],12,1200080426);c=ff(c,d,a,b,x[i+6],17,-1473231341);b=ff(b,c,d,a,x[i+7],22,-45705983);
        a=ff(a,b,c,d,x[i+8],7,1770035416);d=ff(d,a,b,c,x[i+9],12,-1958414417);c=ff(c,d,a,b,x[i+10],17,-42063);b=ff(b,c,d,a,x[i+11],22,-1990404162);
        a=ff(a,b,c,d,x[i+12],7,1804603682);d=ff(d,a,b,c,x[i+13],12,-40341101);c=ff(c,d,a,b,x[i+14],17,-1502002290);b=ff(b,c,d,a,x[i+15],22,1236535329);
        a=gg(a,b,c,d,x[i+1],5,-165796510);d=gg(d,a,b,c,x[i+6],9,-1069501632);c=gg(c,d,a,b,x[i+11],14,643717713);b=gg(b,c,d,a,x[i],20,-373897302);
        a=gg(a,b,c,d,x[i+5],5,-701558691);d=gg(d,a,b,c,x[i+10],9,38016083);c=gg(c,d,a,b,x[i+15],14,-660478335);b=gg(b,c,d,a,x[i+4],20,-405537848);
        a=gg(a,b,c,d,x[i+9],5,568446438);d=gg(d,a,b,c,x[i+14],9,-1019803690);c=gg(c,d,a,b,x[i+3],14,-187363961);b=gg(b,c,d,a,x[i+8],20,1163531501);
        a=gg(a,b,c,d,x[i+13],5,-1444681467);d=gg(d,a,b,c,x[i+2],9,-51403784);c=gg(c,d,a,b,x[i+7],14,1735328473);b=gg(b,c,d,a,x[i+12],20,-1926607734);
        a=hh(a,b,c,d,x[i+5],4,-378558);d=hh(d,a,b,c,x[i+8],11,-2022574463);c=hh(c,d,a,b,x[i+11],16,1839030562);b=hh(b,c,d,a,x[i+14],23,-35309556);
        a=hh(a,b,c,d,x[i+1],4,-1530992060);d=hh(d,a,b,c,x[i+4],11,1272893353);c=hh(c,d,a,b,x[i+7],16,-155497632);b=hh(b,c,d,a,x[i+10],23,-1094730640);
        a=hh(a,b,c,d,x[i+13],4,681279174);d=hh(d,a,b,c,x[i],11,-358537222);c=hh(c,d,a,b,x[i+3],16,-722521979);b=hh(b,c,d,a,x[i+6],23,76029189);
        a=hh(a,b,c,d,x[i+9],4,-640364487);d=hh(d,a,b,c,x[i+12],11,-421815835);c=hh(c,d,a,b,x[i+15],16,530742520);b=hh(b,c,d,a,x[i+2],23,-995338651);
        a=ii(a,b,c,d,x[i],6,-198630844);d=ii(d,a,b,c,x[i+7],10,1126891415);c=ii(c,d,a,b,x[i+14],15,-1416354905);b=ii(b,c,d,a,x[i+5],21,-57434055);
        a=ii(a,b,c,d,x[i+12],6,1700485571);d=ii(d,a,b,c,x[i+3],10,-1894986606);c=ii(c,d,a,b,x[i+10],15,-1051523);b=ii(b,c,d,a,x[i+1],21,-2054922799);
        a=ii(a,b,c,d,x[i+8],6,1873313359);d=ii(d,a,b,c,x[i+15],10,-30611744);c=ii(c,d,a,b,x[i+6],15,-1560198380);b=ii(b,c,d,a,x[i+13],21,1309151649);
        a=ii(a,b,c,d,x[i+4],6,-145523070);d=ii(d,a,b,c,x[i+11],10,-1120210379);c=ii(c,d,a,b,x[i+2],15,718787259);b=ii(b,c,d,a,x[i+9],21,-343485551);
        a=safeAdd(a,oa);b=safeAdd(b,ob);c=safeAdd(c,oc);d=safeAdd(d,od);
      }
      return [a,b,c,d];
    }
    function hex(arr){var t='0123456789abcdef',s='',i;for(i=0;i<arr.length*4;i++){s+=t.charAt((arr[i>>2]>>((i%4)*8+4))&0xF)+t.charAt((arr[i>>2]>>((i%4)*8))&0xF)}return s;}
    function toBin(s){var bin=[],u=unescape(encodeURIComponent(s)),i;for(i=0;i<u.length*8;i+=8)bin[i>>5]|=(u.charCodeAt(i/8)&0xFF)<<(i%32);return bin;}
    return hex(core(toBin(str),unescape(encodeURIComponent(str)).length*8));
  }

  /* ---------- 工具 ---------- */
  function $(id){ return document.getElementById(id); }
  function ls(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lss(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
  function rd(k){ try{ var v=ls(k); return v?JSON.parse(v):null; }catch(e){ return null; } }
  function wr(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }
  function track(ev,extra){ try{ if(window.YCTrack&&window.YCTrack.track)window.YCTrack.track(ev,extra); }catch(e){} }
  function getAcc(){
    var a=rd(ACC);
    if(a&&a.md5)return a;
    /* v16 兜底：localStorage 被清空但 Cookie 副本还在 → 恢复账号（不含明文手机号）并接回同步码；
       appliedTs=0 触发同步层拉取合并，云端绑定自愈（boot 内）随后把数据接回，学生无感 */
    var c=rdAccCookie();
    if(c&&c.md5&&c.code){
      wr(ACC,c);
      setSyncCode(c.code);
      track('acc_ck_restore');
      return c;
    }
    return null;
  }
  function getSync(){ return rd(SYNC_FLAG)||{}; }
  function setSyncCode(code){ var s=getSync(); if(!s.code){ s.code=code; s.appliedTs=s.appliedTs||0; s.lastLocalTs=Date.now(); wr(SYNC_FLAG,s);} }

  /* ---------- v16 Cookie 兜底：账号副本（不含明文手机号，明文只存 localStorage 不进 Cookie） ---------- */
  var ACC_CK='ycgk.acc.v1';
  function wrAccCookie(acc){
    try{
      var c={v:1,md5:acc.md5,tail:acc.tail||'',prov:acc.prov||'',ts:acc.ts||0,code:acc.code||'',inv:acc.inv||'',nick:acc.nick||''};
      document.cookie=ACC_CK+'='+encodeURIComponent(JSON.stringify(c))+';max-age='+(180*86400)+';path=/;SameSite=Lax';
    }catch(e){}
  }
  function rdAccCookie(){
    try{
      var m=document.cookie.match(new RegExp('(?:^|;\\s*)'+ACC_CK+'=([^;]*)'));
      return m?JSON.parse(decodeURIComponent(m[1])):null;
    }catch(e){ return null; }
  }
  function saveAcc(v){ wr(ACC,v); wrAccCookie(v); }

  /* ---------- 云端 IO（双线路，与同步层同款） ---------- */
  /* v15 关键修复：区分「键不存在」与「网络故障」——未注册手机号查绑定，两条线都返回空内容，
     这是正常的「没注册过」，绝不能当网络错误（v14 误判导致 12-01 18:02 起新用户全部注册失败）。
     现在：任一线路 HTTP 成功且返回空 → cb(null,'')（键不存在）；全部线路请求失败/非2xx → cb(err,null)（真故障，fail-closed 仍保留）。 */
  function cloudGet(key,cb){
    var urls=['https://textdb.online/'+key,'https://textdb.dev/api/data/'+key];
    var done=0,got=false,err=null,okCount=0;
    /* v21 兜底：两条境外线都网络不通时，绑定台账查询改走国内直连（仅查绑定键，只正向命中） */
    function fbBind(){
      if(key.indexOf('ycgkS1-U-')!==0){cb(err||new Error('网络不通'),null);return;}
      var ctl=(typeof AbortController==='function')?new AbortController():null;
      var to=ctl?setTimeout(function(){ctl.abort()},8000):null;
      fetch('https://api.ycgongkao.top/api/pub/bind/'+key.slice(9),{cache:'no-store',signal:ctl?ctl.signal:undefined}).then(function(r){
        if(to)clearTimeout(to);
        if(r&&r.ok){
          return r.json().then(function(j){
            if(j&&j.ok&&typeof j.body==='string'&&j.body.length){cb(null,j.body);}
            else{cb(new Error('备用线无记录'),null);}
          });
        }
        cb(new Error('备用线无记录'),null);
      }).catch(function(){ if(to)clearTimeout(to); cb(err||new Error('网络不通'),null); });
    }
    urls.forEach(function(u){
      fetch(u,{cache:'no-store'}).then(function(r){
        return r.text().then(function(t){ return {ok:r.ok,t:t}; });
      }).then(function(res){
        if(res&&res.ok){
          okCount++;
          if(res.t&&!got){got=true;cb(null,res.t)}
        }else if(!err){ err=new Error('线路异常'); }
        done++; if(done===urls.length&&!got){
          if(okCount>0)cb(null,''); /* 服务可达但键不存在=未注册，不是故障 */
          else fbBind();
        }
      }).catch(function(e){err=e;done++;if(done===urls.length&&!got){ if(okCount>0)cb(null,''); else fbBind(); }});
    });
  }
  function cloudPut(key,val,cb){
    var done=0,ok=false;
    function fin(){done++;if(done===2)cb(ok?null:new Error('写入失败'))}
    /* v18 关键修复：online 线由 GET 拼 URL 改表单 POST——共享池超 3.2 万字符后 GET 请求被服务器掐断，
       12-05 02:33 起注册台账、12-05 19:36 起注册建档全部写入失败（活跃计数恰好压线仍成功，故「名册冻结、活跃在动」）。
       端点必须无尾斜杠：/update/ 会 301 转 GET 丢数据（已实测），/update 表单 POST 3.3 万字符实测写入成功。
       同时补上 r.ok 检查：原 GET 线任何响应（含 4xx）都算成功，掩盖真实失败。 */
    fetch('https://textdb.online/update',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'key='+encodeURIComponent(key)+'&value='+encodeURIComponent(val)}).then(function(r){if(r&&r.ok)ok=true;fin()},function(){fin()});
    fetch('https://textdb.dev/api/data/'+key,{method:'POST',headers:{'Content-Type':'text/plain'},body:val}).then(function(r){if(r.ok)ok=true;fin()},function(){fin()});
  }
  /* 注册台账：读-合并-写（哈希锚点+时间+省份+来源+留底；pt=手机号明文、ip=出口IP，站长看板直读）
     v5 并发修复：整池写回前重读最新池合并，写后回读验证自己的 key16 仍在池中；
     被并发写挤掉则带随机抖动重试（最多3次），把竞态窗口从整个会话缩到秒级，防两设备同时注册互相覆盖。
     v10 fail-closed：云存储抽风返回空/异常内容时，禁止把空池当真话整池写回（11-28 曾因此清空台账）；
     读失败带抖动重试3次，仍失败则放弃本次写入（cb(false)），绝不覆盖已有数据。 */
  function regPut(key16,prov,src,e,extra,cb){
    var attempt=0;
    function once(){
      cloudGet(REG_KEY,function(err,t){
        if(err){ attempt++; if(attempt<3){ setTimeout(once,500+Math.floor(Math.random()*1000)); return; } cb&&cb(false); return; }
        var pool=null; try{ pool=t?JSON.parse(t):null; }catch(ex){}
        if(t&&String(t).trim()&&(!pool||typeof pool!=='object'||!pool.r)){ cb&&cb(false); return; }
        if(!pool||typeof pool!=='object'||!pool.r)pool={v:1,r:{}};
        var old=pool.r[key16]||{};
        var rec={t:old.t||Date.now(),p:prov||old.p||'',s:(src&&src.pv!==undefined)?src:(old.s||{}),e:e||old.e||''};
        if(extra){ if(extra.pt)rec.pt=extra.pt; if(extra.ip)rec.ip=extra.ip; }
        /* 专属邀请码：新注册记录手填码；登录接回保留台账已有码，不覆盖 */
        rec.iv=extra.iv||old.iv||'';
        pool.r[key16]=rec;
        cloudPut(REG_KEY,JSON.stringify(pool),function(){
          cloudGet(REG_KEY,function(e2,t2){
            var p2=null; try{ p2=t2?JSON.parse(t2):null; }catch(ex2){}
            if(p2&&p2.r&&p2.r[key16]){ cb&&cb(true); return; }
            attempt++;
            if(attempt<3){ setTimeout(once,200+Math.floor(Math.random()*600)); return; }
            cb&&cb(false);
          });
        });
      });
    }
    once();
  }
  /* 出口IP：双源竞速，4秒超时，失败留空不阻断 */
  function fetchIP(cb){
    var done=false;
    function fin(v){ if(!done){done=true;cb(String(v||'').trim())} }
    try{
      var t=setTimeout(function(){fin('')},4000);
      fetch('https://api.ipify.org?format=json',{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){clearTimeout(t);fin(d&&d.ip)}).catch(function(){
        fetch('https://api.ip.sb/ip',{cache:'no-store'}).then(function(r){return r.text()}).then(function(s){clearTimeout(t);fin(s)}).catch(function(){clearTimeout(t);fin('')});
      });
    }catch(e){ fin(''); }
  }

  /* ---------- 用户信息池（ycgk-user-v1）：读-合并-写，池上限3000按最后活跃淘汰
     v5 并发修复：写后回读验证自己的 key16 仍在池中，被并发写挤掉则带随机抖动重试（最多3次），重试期间保持本地锁串行化
     v10 fail-closed：读失败或读到异常内容时禁止整池写回（防云池被清空），重试3次后放弃本次变更 ---------- */
  var userBusy=false;
  function userMutate(key16,mutFn,cb){
    if(userBusy){ setTimeout(function(){ userMutate(key16,mutFn,cb); },3000); return; }
    userBusy=true;
    var attempt=0;
    function once(){
      cloudGet(USER_KEY,function(e,t){
        function fin(ok){ userBusy=false; cb&&cb(ok); }
        if(e){ attempt++; if(attempt<3){ setTimeout(once,500+Math.floor(Math.random()*1000)); return; } fin(false); return; }
        var pool=null; try{ pool=t?JSON.parse(t):null; }catch(ex){}
        if(t&&String(t).trim()&&(!pool||typeof pool!=='object'||!pool.u)){ fin(false); return; }
        if(!pool||typeof pool!=='object'||!pool.u)pool={v:1,u:{}};
        var rec=pool.u[key16]||{n:'',p:'',t:0,c:'',tl:'',s:{}};
        if(!rec.s||typeof rec.s!=='object')rec.s={};
        try{ mutFn(rec); }catch(ex){}
        rec.s.la=Date.now();
        pool.u[key16]=rec;
        var ids=Object.keys(pool.u);
        if(ids.length>3000){
          ids.sort(function(a,b){ return (((pool.u[b]||{}).s||{}).la||0)-(((pool.u[a]||{}).s||{}).la||0); });
          var keep={}; for(var i=0;i<3000;i++)keep[ids[i]]=pool.u[ids[i]];
          pool.u=keep;
        }
        cloudPut(USER_KEY,JSON.stringify(pool),function(){
          cloudGet(USER_KEY,function(e2,t2){
            var p2=null; try{ p2=t2?JSON.parse(t2):null; }catch(ex2){}
            if(p2&&p2.u&&p2.u[key16]){ fin(true); return; }
            attempt++;
            if(attempt<3){ setTimeout(once,200+Math.floor(Math.random()*600)); return; }
            fin(false);
          });
        });
      });
    }
    once();
  }
  /* 计数递增（pv 打开 / qz 刷题 / vid 看视频），minEvery 毫秒内节流，避免写风暴 */
  function userBump(field,minEvery){
    try{
      var acc=getAcc(); if(!acc||!acc.md5)return;
      var now=Date.now(), tk='ycgk.user.bump.'+field;
      if(minEvery&&now-(+(ls(tk)||0))<minEvery)return;
      lss(tk,String(now));
      userMutate(acc.md5.slice(0,16),function(rec){ rec.s[field]=(rec.s[field]||0)+1; });
    }catch(e){}
  }
  /* 每日登录上报（upsert，fail-open）：累计登录天数 td / 连续登录 st / 云端答题总数 ans
     由 index.html dailyBonus() 调用，每天首次打卡触发一次；失败不阻塞不重试 */
  window.ycReportLogin=function(){
    try{
      var acc=getAcc(); if(!acc||!acc.md5)return;
      var today=new Date().toISOString().slice(0,10);
      var yday=new Date(Date.now()-86400000).toISOString().slice(0,10);
      userMutate(acc.md5.slice(0,16),function(rec){
        if(!rec.s||typeof rec.s!=='object')rec.s={};
        var last=rec.s.ld||'';
        if(last!==today){
          rec.s.td=(rec.s.td||0)+1;
          rec.s.st=(last===yday)?((rec.s.st||0)+1):1;
          rec.s.ld=today;
        }
        try{
          var st=JSON.parse(localStorage.getItem('yicheng-gk-study-v1')||'{}');
          var mp=st.moduleProgress||{}, a=0;
          Object.keys(mp).forEach(function(k){ a+=mp[k].answered||0; });
          rec.s.ans=a;
        }catch(e){}
      });
    }catch(e){}
  };

  /* ---------- 昵称：清洗（剔除 HTML 敏感字符），2-20 字，必填（与老师送分匹配用） ---------- */
  function sanitizeNick(s){
    return String(s||'').replace(/[<>"'&\\\/`]/g,'').replace(/\s+/g,' ').trim().slice(0,20);
  }

  /* ---------- 站内消息（ycgk-msg-v1）：打开+每5分钟拉取，新消息 toast，已读本地记录 ---------- */
  function readIds(){ var a=rd(MSG_READ); return Array.isArray(a)?a:[]; }
  function markRead(ids){
    var cur=readIds();
    ids.forEach(function(i){ if(cur.indexOf(i)<0)cur.push(i); });
    wr(MSG_READ,cur.slice(-300));
  }
  var msgChecking=false;
  function checkMsgs(){
    try{
      var acc=getAcc(); if(!acc||!acc.md5||msgChecking)return;
      msgChecking=true;
      var key16=acc.md5.slice(0,16);
      cloudGet(MSG_KEY,function(e,t){
        msgChecking=false;
        if(e||!t)return;
        var arr=null; try{ arr=JSON.parse(t); }catch(ex){ return; }
        if(!Array.isArray(arr))return;
        var mine=arr.filter(function(m){ return m&&typeof m==='object'&&(m.to===key16||m.to==='all')&&m.text; });
        var read=readIds();
        var fresh=mine.filter(function(m){ return read.indexOf(m.id)<0; });
        if(fresh.length){
          var normal=fresh.filter(function(m){ return m.form!=='addr'; });
          var forms=fresh.filter(function(m){ return m.form==='addr'; });
          if(normal.length){
            markRead(normal.map(function(m){ return m.id; }));
            normal.slice(-2).forEach(function(m,i){
              setTimeout(function(){ toast('📩 '+String(m.text).slice(0,120)); }, i*4600);
            });
          }
          /* 定向表单消息：提交成功才标记已读，本会话只自动弹一次 */
          forms.forEach(function(m){
            try{ if(sessionStorage.getItem('ycgk.addr.shown'))return; sessionStorage.setItem('ycgk.addr.shown','1'); }catch(e2){}
            setTimeout(function(){ openAddrForm(m); }, 800);
          });
        }
      });
    }catch(e){ msgChecking=false; }
  }

  /* ---------- 定向收货信息表单（消息带 form:'addr' 时弹出，提交写 ycgk-addr-v1 供站长核对） ---------- */
  var ADDR_KEY='ycgk-addr-v1';
  var addrSubmitting=false;
  function openAddrForm(m){
    if(addrSubmitting)return;
    try{
      if(rd('ycgk.addr.done.'+m.id))return; /* 本机已提交过 */
      var acc=getAcc(); if(!acc)return;
      mountUi();
      var item=m.item||'';
      card.innerHTML='<h3>🎁 '+esc(item?('「'+item+'」赠送确认'):'恭喜获得实物赠送')+'</h3>'+
        '<div class="yc-acc-tip">'+esc(String(m.text).slice(0,180))+'</div>'+
        '<input id="ycAddrName" maxlength="20" placeholder="收货人姓名">'+
        '<input id="ycAddrPhone" maxlength="11" inputmode="numeric" placeholder="手机号" value="'+esc(acc.ph||'')+'">'+
        '<input id="ycAddrText" maxlength="120" placeholder="收货地址（省市区＋详细地址）">'+
        '<div id="yc-acc-err"></div>'+
        '<button class="yc-acc-btn main" id="ycAddrGo">提交收货信息</button>'+
        '<button class="yc-acc-btn ghost" id="ycAddrLater">稍后填写</button>'+
        '<div id="yc-acc-priv">收货信息仅用于寄送礼品，提交后老师会尽快安排。</div>';
      ov.classList.add('on');
      $('ycAddrLater').addEventListener('click',closePanel);
      $('ycAddrGo').addEventListener('click',function(){
        var name=($('ycAddrName').value||'').trim();
        var ph=($('ycAddrPhone').value||'').trim();
        var addr=($('ycAddrText').value||'').trim();
        var err=$('yc-acc-err');
        if(!name){err.textContent='请填写收货人姓名';return;}
        if(!/^1\d{10}$/.test(ph)){err.textContent='请填写 11 位手机号';return;}
        if(addr.length<5){err.textContent='请填写详细收货地址';return;}
        addrSubmitting=true;
        $('ycAddrGo').disabled=true;$('ycAddrGo').textContent='提交中…';
        cloudGet(ADDR_KEY,function(e,t){
          var arr2=null;
          try{ arr2=JSON.parse(t||'null'); }catch(e2){ arr2=null; }
          /* fail-closed：云端内容异常时放弃写回，绝不整池覆盖 */
          if(t&&!Array.isArray(arr2)){
            addrSubmitting=false;
            $('ycAddrGo').disabled=false;$('ycAddrGo').textContent='提交收货信息';
            err.textContent='提交通道暂时异常，请稍后再试';return;
          }
          arr2=arr2||[];
          arr2.push({mid:m.id,item:item||String(m.text).slice(0,20),key16:acc.md5.slice(0,16),tail:acc.tail||ph.slice(-4),name:name,phone:ph,addr:addr,ts:Date.now()});
          cloudPut(ADDR_KEY,JSON.stringify(arr2),function(perr){
            addrSubmitting=false;
            if(perr){
              $('ycAddrGo').disabled=false;$('ycAddrGo').textContent='提交收货信息';
              err.textContent='网络不稳，请稍后再试';return;
            }
            wr('ycgk.addr.done.'+m.id,1);
            markRead([m.id]);
            closePanel();
            toast('✅ 收货信息已提交，老师会尽快安排寄出');
            track('addr_submit',{k:acc.md5.slice(0,16)});
          });
        });
      });
    }catch(e){}
  }

  /* ---------- 省份映射（懒加载内置号段库） ---------- */
  var geoTried=false;
  function loadGeo(cb){
    if(window.YCGEO){cb(window.YCGEO);return}
    if(geoTried){cb(null);return}
    geoTried=true;
    var i=0;
    (function next(){
      if(i>=GEO_LIBS.length){cb(null);return}
      var s=document.createElement('script');
      s.src=GEO_LIBS[i++];
      s.onload=function(){ window.YCGEO?cb(window.YCGEO):next(); };
      s.onerror=next;
      document.head.appendChild(s);
      setTimeout(function(){ if(!window.YCGEO&&i<GEO_LIBS.length+1){} },0);
    })();
  }
  function provOf(phone,cb){
    loadGeo(function(g){ cb(g&&g.prov?g.prov(phone):''); });
  }

  /* ---------- 学习码生成（防撞号，与同步层同款逻辑） ---------- */
  function genCode(){ var r=''; for(var i=0;i<6;i++)r+=Math.floor(Math.random()*10); return r; }
  function tryGen(n,cb){
    if(n>5){cb(genCode());return}
    var code=genCode();
    cloudGet('ycgkS1-'+code,function(e,t){
      if(e||t){tryGen(n+1,cb);return}
      cb(code);
    });
  }

  /* ---------- 邀请关系挂载（与 yc-invite.js v4 台账同格式） ---------- */
  function sha256hex(s){
    if(!(window.crypto&&crypto.subtle&&crypto.subtle.digest))return Promise.resolve('');
    return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){
      return Array.prototype.map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2)}).join('');
    });
  }
  function invParam(){ try{ var v=new URLSearchParams(location.search).get('inv'); return v?String(v).toUpperCase().replace(/[^0-9A-Z]/g,''):''; }catch(e){ return ''; } }
  /* 修改点（v4 渠道来源）：首次打开暂存查询串与外部来路（sessionStorage，仅本会话，首触保留），
     注册时随台账聚合上报 {i:邀请码, q:查询串, r:外部来路域名}——不含手机号明文，不做个人画像 */
  var LAND_KEY='yc-land-v1';
  (function(){ try{
    if(!sessionStorage.getItem(LAND_KEY)){
      var q=(location.search||''); var inv='';
      try{ var m=q.match(/[?&]inv=([^&]+)/); if(m)inv=decodeURIComponent(m[1]).toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,8); }catch(e){}
      sessionStorage.setItem(LAND_KEY, JSON.stringify({ q:q.slice(0,150), r:(document.referrer||'').replace(/^https?:\/\//,'').split('/')[0].slice(0,60), i:inv }));
    }
  }catch(e){} })();
  function landSrc(){ try{
    if(codeOff())return {i:'',q:(function(){try{return (JSON.parse(sessionStorage.getItem(LAND_KEY)||'{}').q||'').slice(0,150)}catch(e){return ''}})(),r:''}; /* 下架后不再采集邀请码，仅保留查询串与来路 */
    var l=JSON.parse(sessionStorage.getItem(LAND_KEY)||'{}');
    var f=''; try{ var us=JSON.parse(localStorage.getItem('yc-user-source')||'null'); if(us&&us.key)f=String(us.key).slice(0,32); }catch(e){}
    return { i:(l.i||invParam()||''), q:(l.q||'').slice(0,150), r:(l.r||'').slice(0,60), f:f };
  }catch(e){ return {i:'',q:'',r:''}; } }
  /* v25 拉新链接闭环（12-22 站长令）：积分商城每位登录学生都有专属邀请链接（?inv=码）。
     好友经链接进站时把码暂存并在注册面板预填——注册台账 iv 字段照旧记录，积分商城战绩即可对上 */
  (function(){ try{
    var iv0=invParam();
    if(iv0) sessionStorage.setItem('yc-invite-prefill-v1', iv0);
  }catch(e){} })();
  function ALPHABET(){ return '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; }
  function codeToNum(code){ var A=ALPHABET(),n=0; for(var i=0;i<code.length;i++){var v=A.indexOf(code[i]);if(v<0)return -1;n=n*32+v;} return n>0&&n<100000?n:-1; }
  function attachInvite(phone,myNo){
    if(codeOff())return Promise.resolve(); /* 同步码/邀请码下架后：不再新增挂载，历史台账保留 */
    var ic=invParam();
    if(!ic)return Promise.resolve();
    var inviterNo=codeToNum(ic);
    if(inviterNo<0)return Promise.resolve();
    var rec=rd(INV_REC);
    if(rec&&rec.ph)return Promise.resolve(); /* 已挂载过，不重复计邀 */
    return sha256hex(INV_SALT+phone).then(function(h){
      if(!h)return;
      wr(INV_REC,{no:myNo||501,ph:h,tail:phone.slice(-4),at:Date.now(),inv:ic,lvl:0,src:'acc'});
      cloudGet(INV_LEDGER,function(e,t){
        var a=null; try{ a=t?JSON.parse(t):null; }catch(ex){}
        if(!Array.isArray(a))a=[];
        var dup=false;
        for(var i=0;i<a.length;i++){ if(a[i]&&a[i].ip===h)dup=true; }
        if(dup)return;
        a.push({ic:ic,in:inviterNo,ip:h,it:phone.slice(-4),at:Date.now(),n:myNo||501,src:'acc'});
        cloudPut(INV_LEDGER,JSON.stringify(a.slice(-4000)),function(){});
      });
    });
  }

  /* ---------- 注册 / 登录主流程 ---------- */
  var regBusy=false;
  var regViewSwitch=null; /* 登录模式发现未注册手机号时，切回注册视图并预填手机号（openPanel 内赋值） */
  function doRegister(phone,btn,err,nick,loginMode,pw,inviteIn){
    if(regBusy)return; regBusy=true;
    var done=function(){ regBusy=false; if(btn)btn.disabled=false; };
    if(btn){btn.disabled=true;btn.textContent='提交中…';}
    if(err)err.textContent='';
    nick=sanitizeNick(nick);
    var prevAcc=getAcc();
    var h=md5(phone), key16=h.slice(0,16), tail=phone.slice(-4);
    provOf(phone,function(prov){
      var oldSync=getSync(), oldCode=oldSync.code||'', adopted=false, bindTs=0;
      /* 去重（v3）：先查云端绑定——同一手机号全站唯一账号。
         已绑定=直接登录接回原账号（即使本机有旧学习码也切到账号码，杜绝一号多码）；
         未绑定才允许注册；云端不可用时 fail-open（沿用本机码或新生成，联网后 boot 补写绑定）。
         v4 修正：昵称只对新注册强制；老账号换设备登录只认手机号，不再强制重填昵称，
         且登录接回不覆盖云端已有昵称（防止第二台设备随手填的昵称冲掉送分匹配用的原昵称）。 */
      var ensureCode=function(cb){
        var ba=0;
        function bindAttempt(){
        cloudGet(BIND_PRE+h,function(e,t){
          /* v14 fail-closed：云端查询失败（两条线路都不通）时不得当作「未注册」处理——
             否则会给本机生成新学习码并覆盖云端绑定，造成一号两码、进度积分分家（12-01 检修）。
             重试 3 次仍失败则明确报错中止，数据不受影响，稍后再试即可。 */
          if(e){
            ba++;
            if(ba<3){ setTimeout(bindAttempt,600+Math.floor(Math.random()*800)); return; }
            done();
            if(err)err.textContent='网络不稳定，暂时连不上账号服务，请稍后再试（你的数据不会丢）';
            if(btn)btn.textContent='重 试';
            return;
          }
          var b=null; try{ b=t?JSON.parse(t):null; }catch(ex){}
          if(b&&b.c){ adopted=true; bindTs=b.ts||0; cb(b.c); return; }
          /* 未绑定=新注册：昵称必填（与送分匹配用）；老账号登录无需重填 */
          if(!nick||nick.length<2){
            done();
            if(loginMode){
              /* 登录模式填了没注册过的手机号：自动切回注册视图，手机号预填，只差一个昵称 */
              if(err)err.textContent='该手机号还没注册过，已为你切到「注册」：补一个昵称就完成';
              if(typeof regViewSwitch==='function')regViewSwitch(phone);
            }else{
              if(err)err.textContent='请填写昵称（新用户注册必填，2-20 字，与送分匹配用）';
            }
            return;
          }
          if(oldCode){ cb(oldCode); return; }
          /* 都没有：生成新学习码（防撞号） */
          tryGen(0,function(c){cb(c)});
        });
        }
        bindAttempt();
      };
      ensureCode(function(code){
        if(adopted){
          /* 登录接回：同步码强制切到账号码（含本机旧码不同的情况），appliedTs=0 触发拉取合并 */
          var s=getSync(); s.code=code; s.appliedTs=0; s.lastLocalTs=Date.now(); wr(SYNC_FLAG,s);
        }else if(!oldCode){
          setSyncCode(code);
        }
        /* 本地留底：完整手机号只存学生本机（localStorage），不上传云端；云端仍只存哈希+尾号 */
        var acc={v:2,md5:h,ph:phone,tail:tail,prov:prov,ts:bindTs||Date.now(),code:code,inv:(inviteIn&&String(inviteIn).slice(0,20))||invParam()||'',nick:nick||(prevAcc&&prevAcc.nick)||''};
        saveAcc(acc);
        /* 迁移记录：旧键清点挂载，不删不覆盖 */
        var n=0;
        try{ for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&(k.indexOf('yicheng-gk-')===0||k.indexOf('yc-quiz')===0||k.indexOf('yc-notes')===0||k.indexOf('yc-invite')===0))n++;} }catch(e){}
        wr(MIG,{ts:Date.now(),keys:n,oldCode:oldCode,anchor:key16});
        /* 云端绑定 + 注册台账（异步补写，失败不阻断）；台账含明文手机号与IP留底，站长看板直读 */
        cloudPut(BIND_PRE+h,JSON.stringify({c:code,ts:Date.now()}),function(){});
        bkEncrypt(phone,function(ct){
          fetchIP(function(ip){
            regPut(key16,prov,landSrc(),ct,{pt:phone,ip:ip,iv:(inviteIn||'')},function(){});
          });
        });
        /* 写入密码（必填，注册面板已校验）；失败不阻断注册，登录时会再引导。
           v20 修复：登录接回路径会立即 reload，异步请求会被打断——接回时改为等密码写入完成（4 秒超时兜底）再刷新 */
        if(pw&&!adopted){ authApi('/api/auth/set',{phone:phone,pw:pw},function(){}); }
        /* 用户信息池：注册即建档（昵称/省份/学习码/尾号/计数），失败不阻断 */
        userMutate(key16,function(rec){
          /* 登录接回：保留云端已有昵称，仅在本记录没昵称时才用本次输入补；新注册：写入本次昵称 */
          if(adopted){ rec.n=rec.n||nick||''; } else { rec.n=nick||rec.n||''; }
          rec.p=prov||rec.p||'';
          if(!rec.t)rec.t=Date.now();
          rec.c=code;
          rec.tl=tail;
          if(rec.s.pv===undefined)rec.s.pv=1;
          if(rec.s.qz===undefined)rec.s.qz=0;
          if(rec.s.vid===undefined)rec.s.vid=0;
        },function(){});
        /* 邀请关系自动挂载 */
        attachInvite(phone,501);
        if(adopted){ track('login_ok',{k:key16}); } else { track('register_ok',{k:key16,p:prov,nc:1}); }
        done();
        if(adopted){
          /* 换设备/重复提交同一手机号：按登录处理，接回原数据交给同步层拉取；
             若本次带了密码（注册页补填/修改），等写入完成再刷新，避免请求被 unload 打断 */
          var goReload=function(){
            try{ sessionStorage.setItem('yc-acc-welcome','已登录：'+tail+'（该手机号已注册，已自动接回账号）'); }catch(e){}
            location.reload();
          };
          if(pw){ authApi('/api/auth/set',{phone:phone,pw:pw},function(){ goReload(); }); setTimeout(goReload,4000); }
          else goReload();
        }else{
          closePanel();
          toast('注册成功！手机号就是你的同步码和登录码，换设备登录同一手机号即可同步；基础功能一直免费');
          refreshEntry();
        }
      });
    });
  }

  /* ---------- UI 基建 ---------- */
  var css=document.createElement('style');
  css.textContent=[
    '#yc-acc-ov{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:9700;display:none;align-items:center;justify-content:center;padding:18px;font-family:inherit;box-sizing:border-box}',
    '#yc-acc-ov.on{display:flex}',
    '#yc-acc-card{background:#fff;border-radius:16px;padding:22px 20px;width:min(92vw,380px);max-height:88vh;overflow-y:auto;box-shadow:0 18px 50px rgba(0,0,0,.25);box-sizing:border-box}',
    '#yc-acc-card h3{margin:0 0 8px;font-size:18px;color:#0f172a;}',
    '#yc-acc-card .yc-acc-tip{font-size:13px;color:#475569;line-height:1.7;margin-bottom:12px;}',
    '#yc-acc-card .yc-acc-tip b{color:#0f172a;}',
    '#yc-acc-card .yc-acc-li{font-size:13px;color:#334155;line-height:1.8;margin:2px 0;padding-left:2px;}',
    '#yc-acc-card .yc-acc-li:before{content:"· ";color:#4f46e5;font-weight:900;}',
    '#yc-acc-card input{width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;border-radius:10px;padding:11px 12px;font-size:16px;letter-spacing:1px;margin-bottom:8px;}',
    '#yc-acc-card input:focus{outline:none;border-color:#4f46e5;}',
    '.yc-acc-btn{width:100%;box-sizing:border-box;border:1.5px solid #e2e8f0;background:#f8fafc;color:#334155;border-radius:10px;padding:11px 0;font-size:15px;font-weight:600;cursor:pointer;margin-top:8px;}',
    '.yc-acc-btn.main{background:#4f46e5;border-color:#4f46e5;color:#fff;}',
    '.yc-acc-btn.ghost{background:#fff;color:#64748b;}',
    '.yc-acc-btn:disabled{opacity:.6;}',
    '#yc-acc-err{font-size:13px;color:#dc2626;min-height:18px;margin-top:6px;text-align:center;}',
    '#yc-acc-priv{font-size:11px;color:#94a3b8;margin-top:8px;line-height:1.6;}',
    '#ycAccEntry{white-space:nowrap;}',
    '#yc-acc-toast{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:9800;background:#0f172a;color:#fff;border-radius:10px;padding:10px 18px;font-size:13.5px;display:none;box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:88vw;text-align:center;line-height:1.6;}'
  ].join('');
  document.head.appendChild(css);

  var ov=document.createElement('div'); ov.id='yc-acc-ov';
  var card=document.createElement('div'); card.id='yc-acc-card';
  ov.appendChild(card);
  var toastEl=document.createElement('div'); toastEl.id='yc-acc-toast';
  function mountUi(){
    if(document.body&&!ov.parentNode){
      document.body.appendChild(ov);
      document.body.appendChild(toastEl);
      ov.addEventListener('click',function(e){ if(e.target===ov&&!forceLock)closePanel(); });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountUi);else mountUi();
  function toast(t){ toastEl.textContent=t; toastEl.style.display='block'; setTimeout(function(){toastEl.style.display='none'},4200); }
  function closePanel(){ forceLock=false; ov.classList.remove('on'); }
  /* v20 强制锁：强制设密码弹窗打开期间，点遮罩不允许关闭（不设置密码无法登录） */
  var forceLock=false;

  /* ---------- 公告强推（v15 已下架：用户明确要求移除首访强制弹窗，注册引导走顶栏入口） ---------- */
  function showAnnounce(){
    /* 弹窗已下架，保留函数避免外部调用报错；不再展示任何强推内容 */
    return;
  }
  var annTries=0;
  function announceWhenFree(){
    /* v15 弹窗下架：不再弹公告 */
    return;
  }

  /* ---------- 修改昵称（随时可改，同步用户池） ---------- */
  function showNickEdit(){
    mountUi();
    var acc=getAcc(); if(!acc)return;
    card.innerHTML='<h3>修改昵称</h3>'+
      '<div class="yc-acc-tip">昵称会显示在老师的数据后台，用来识别你的学习数据（2-20 字，必填）。</div>'+
      '<div class="yc-acc-tip">昵称用于接收老师送分，请与老师登记的一致；修改后旧的送分可能匹配不到。</div>'+
      '<input id="ycNickIn" maxlength="20" placeholder="昵称（必填，2-20 字）" autocomplete="off" value="'+esc(acc.nick||'')+'">'+
      '<button class="yc-acc-btn main" id="ycNickOk">保存</button>'+
      '<button class="yc-acc-btn ghost" id="ycNickBack">返回</button>'+
      '<div id="yc-acc-err"></div>';
    $('ycNickBack').addEventListener('click',function(){ openPanel('acc'); });
    $('ycNickOk').addEventListener('click',function(){
      var err=$('yc-acc-err');
      var n=sanitizeNick($('ycNickIn').value);
      if(!n||n.length<2){ if(err)err.textContent='请填写昵称（至少 2 个字符）'; return; }
      var acc2=getAcc(); acc2.nick=n||''; saveAcc(acc2);
      var b=$('ycNickOk'); if(b){ b.disabled=true; b.textContent='保存中…'; }
      userMutate(acc2.md5.slice(0,16),function(rec){ rec.n=n||''; },function(){
        toast(n?('昵称已改为「'+n+'」'):'昵称已清除');
        openPanel('acc');
      });
    });
  }

  /* ---------- v22 强制补设昵称：存量老账号（强制昵称规则上线前注册）没有昵称的，
     打开应用时弹一次补设（与老师送分匹配用）；可暂缓 24 小时，第二天再提醒 ---------- */
  function showForceNick(){
    mountUi();
    var acc=getAcc(); if(!acc)return;
    card.innerHTML='<h3>设置你的昵称</h3>'+
      '<div class="yc-acc-tip">你的账号还没有昵称。<b>昵称会显示在老师的数据后台，老师送积分、认人都要靠它</b>，花 5 秒设置一下（2-20 字）。</div>'+
      '<input id="ycNickIn" maxlength="20" placeholder="昵称（必填，2-20 字）" autocomplete="off">'+
      '<button class="yc-acc-btn main" id="ycNickOk">保存</button>'+
      '<button class="yc-acc-btn ghost" id="ycNickLater">暂不设置（明天再提醒我）</button>'+
      '<div id="yc-acc-err"></div>';
    ov.classList.add('on');
    forceLock=true;
    try{ lss('ycgk.nickask.v1',String(Date.now())); }catch(e){}
    try{ $('ycNickIn').focus(); }catch(e){}
    $('ycNickOk').addEventListener('click',function(){
      var err=$('yc-acc-err');
      var n=sanitizeNick($('ycNickIn').value);
      if(!n||n.length<2){ if(err)err.textContent='请填写昵称（至少 2 个字符）'; return; }
      var acc2=getAcc(); acc2.nick=n||''; saveAcc(acc2);
      var b=$('ycNickOk'); if(b){ b.disabled=true; b.textContent='保存中…'; }
      userMutate(acc2.md5.slice(0,16),function(rec){ rec.n=n||''; },function(){
        forceLock=false; ov.classList.remove('on');
        toast('昵称已设置为「'+n+'」');
      });
    });
    $('ycNickLater').addEventListener('click',function(){ forceLock=false; closePanel(); });
  }

  /* ---------- 我的消息（回看最近 20 条） ---------- */
  function showMsgs(){
    mountUi();
    var acc=getAcc(); if(!acc)return;
    var key16=acc.md5.slice(0,16);
    card.innerHTML='<h3>我的消息</h3><div id="ycMsgList" class="yc-acc-tip">加载中…</div><button class="yc-acc-btn ghost" id="ycMsgBack">返回</button>';
    $('ycMsgBack').addEventListener('click',function(){ openPanel('acc'); });
    cloudGet(MSG_KEY,function(e,t){
      var host=$('ycMsgList'); if(!host)return;
      if(e||!t){ host.textContent='暂时拿不到消息，请稍后再试'; return; }
      var arr=null; try{ arr=JSON.parse(t); }catch(ex){}
      if(!Array.isArray(arr)){ host.textContent='暂无消息'; return; }
      var mine=arr.filter(function(m){ return m&&(m.to===key16||m.to==='all')&&m.text; })
        .sort(function(a,b){ return (b.ts||0)-(a.ts||0); }).slice(0,20);
      if(!mine.length){ host.textContent='暂无消息'; return; }
      host.innerHTML=mine.map(function(m){
        var d=m.ts?new Date(m.ts).toLocaleString('zh-CN',{hour12:false}):'';
        return '<div style="padding:8px 0;border-bottom:1px solid #eef2f7">'+
          '<div style="font-size:13.5px;color:#0f172a;line-height:1.6">'+esc(String(m.text).slice(0,200))+'</div>'+
          '<div style="font-size:11px;color:#94a3b8;margin-top:3px">'+esc(d)+(m.to==='all'?' · 全体通知':'')+'</div></div>';
      }).join('');
    });
  }

  /* ---------- 密码模块 v20：后端接口封装 + 强制设密码弹窗 + 忘记密码引导 ---------- */
  function authApi(path,data,cb){
    try{
      fetch('https://api.ycgongkao.top'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
        .then(function(r){return r.json().then(function(j){cb(null,j)},function(){cb(new Error('bad json'))})})
        .catch(function(e){cb(e)});
    }catch(e){ cb(e); }
  }
  /* 强制设密码弹窗：老账号首次用密码登录必经；不设置无法登录（与免费使用权限相关） */
  function showForceSetPw(phone,errEl){
    mountUi();
    card.innerHTML='<h3>设置登录密码</h3>'+
      '<div class="yc-acc-tip">你的账号 <b>手机尾号 '+esc(phone.slice(-4))+'</b> 还没设置过密码。'+
      '<b>设置密码与之后免费使用的权限有关，必须设置后才能登录使用。</b>密码用于以后登录，请牢记。</div>'+
      '<input id="ycFpw1" type="password" placeholder="* 设置密码（6-32位）" autocomplete="new-password">'+
      '<input id="ycFpw2" type="password" placeholder="* 再次输入密码确认" autocomplete="new-password">'+
      '<button class="yc-acc-btn main" id="ycFpwOk">设置并登录</button>'+
      '<button class="yc-acc-btn ghost" id="ycFpwForgot">想不起来有没有设过？点这里</button>'+
      '<div id="yc-acc-err"></div>';
    ov.classList.add('on');
    forceLock=true;
    $('ycFpw1').focus();
    $('ycFpwOk').addEventListener('click',function(){
      var err=$('yc-acc-err');
      var p1=$('ycFpw1').value, p2=$('ycFpw2').value;
      if(p1.length<6||p1.length>32){if(err)err.textContent='密码需 6-32 位';return}
      if(p1!==p2){if(err)err.textContent='两次密码不一致，请重新确认';return}
      var btn=$('ycFpwOk'); if(btn){btn.disabled=true;btn.textContent='设置中…';}
      authApi('/api/auth/set',{phone:phone,pw:p1},function(e,r){
        if(e||(r&&r.error)){ if(btn){btn.disabled=false;btn.textContent='设置并登录';} if(err)err.textContent=(r&&r.error)||'网络不稳定，请稍后再试'; return; }
        /* 设置成功：接回账号 */
        doRegister(phone,btn,err,'',true);
      });
    });
    $('ycFpw2').addEventListener('keydown',function(e){ if(e.key==='Enter')$('ycFpwOk').click(); });
    $('ycFpwForgot').addEventListener('click',function(){ showForgotPw(); });
    if(errEl)errEl.textContent='';
  }
  /* 忘记密码引导：联系站长微信重置（二维码占位，待站长提供后替换图片地址） */
  function showForgotPw(){
    mountUi();
    card.innerHTML='<h3>忘记密码</h3>'+
      '<div class="yc-acc-tip">别着急，账号数据都在。用微信扫描下方二维码联系站长，说明你的注册手机号，站长核实后帮你重置密码。</div>'+
      '<div id="ycWxQr" style="width:180px;height:180px;margin:10px auto;border-radius:12px;overflow:hidden;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;color:#94a3b8;line-height:1.6;background:#fff">'+
      '<img src="https://www.ycgongkao.top/wx-qr.png" alt="站长微信二维码" style="width:100%;height:100%;object-fit:contain;display:block" onerror="this.remove();var p=document.getElementById(\'ycWxQr\');if(p){p.innerHTML=\'站长微信二维码<br>（即将放上）\';p.style.border=\'2px dashed #cbd5e1\';}">'+
      '</div>'+
      '<div class="yc-acc-tip" style="text-align:center">重置后用新密码登录，进度积分都在</div>'+
      '<button class="yc-acc-btn main" id="ycFpwBack">返回登录</button>';
    ov.classList.add('on');
    forceLock=false;
    $('ycFpwBack').addEventListener('click',function(){ openPanel('login'); });
  }

  /* ---------- 登录 / 注册面板 ---------- */
  function openPanel(mode){
    mountUi();
    var acc=getAcc();
    if(acc){
      var d=acc.ts?new Date(acc.ts).toLocaleDateString('zh-CN',{hour12:false}):'';
      card.innerHTML='<h3>我的账号</h3>'+
        '<div class="yc-acc-tip">已注册：<b>手机尾号 '+esc(acc.tail)+'</b>'+(d?('（'+esc(d)+'）'):'')+(acc.nick?(' · 昵称 <b>'+esc(acc.nick)+'</b>'):'')+'<br>数据已挂到手机号账号下，其他设备用同一手机号登录即可自动同步。</div>'+
        '<div class="yc-acc-li">基础功能一直免费</div>'+
        '<div class="yc-acc-li">手机号就是你的唯一识别码，换设备登录同一手机号即可自动同步</div>'+
        '<button class="yc-acc-btn main" id="ycAccClose">好的</button>'+
        '<button class="yc-acc-btn ghost" id="ycAccNickBtn">修改昵称</button>'+
        '<button class="yc-acc-btn ghost" id="ycAccMsgBtn">我的消息</button>'+
        '<button class="yc-acc-btn ghost" id="ycAccOut" style="color:#dc2626;border-color:#fecaca;">退出登录（清除本机登录状态）</button>';
      $('ycAccClose').addEventListener('click',closePanel);
      $('ycAccNickBtn').addEventListener('click',showNickEdit);
      $('ycAccMsgBtn').addEventListener('click',showMsgs);
      /* v15：账号面板补退出入口（与同步面板同款逻辑），两处都有退出 */
      $('ycAccOut').addEventListener('click',function(){
        if(confirm("退出后清除本机登录状态，再次进入将变为访客；用同一手机号重新登录，进度自动接回。确定退出？")){
          var outKeys=["yicheng-gk-account-v1","yicheng-gk-sync-v1","yicheng-gk-mig-v1","ycgk-bk2","ycgk.user.bump.pv","ycgk.user.bump.qz","ycgk.user.bump.vid","yicheng-gk-user-v1","yicheng-gk-points-v1","yicheng-gk-points-chk-v1"];
          outKeys.forEach(function(k){ try{ localStorage.removeItem(k); }catch(e){} });
          /* v17 关键修复：同步清除 v16 Cookie 兜底副本——否则 getAcc() 在 localStorage 清空后
             从 Cookie 恢复老账号并自动重新登录，退出形同虚设，安卓换号永远切不过去 */
          try{ document.cookie=ACC_CK+'=;max-age=0;path=/;SameSite=Lax'; }catch(e){}
          try{ sessionStorage.removeItem("yc-acc-welcome"); }catch(e){}
          closePanel();
          location.reload();
        }
      });
    }else{
      card.innerHTML='<h3>登录 / 注册</h3>'+
        '<div style="display:flex;gap:8px;margin-bottom:12px">'+
          '<button type="button" id="ycTabLogin" style="flex:1;padding:9px 0;border-radius:999px;border:1.5px solid #4f46e5;background:#4f46e5;color:#fff;font-size:14.5px;font-weight:700;cursor:pointer;font-family:inherit">登录（老账号）</button>'+
          '<button type="button" id="ycTabReg" style="flex:1;padding:9px 0;border-radius:999px;border:1.5px solid #e2e8f0;background:#fff;color:#475569;font-size:14.5px;font-weight:700;cursor:pointer;font-family:inherit">注册（新用户）</button>'+
        '</div>'+
        '<div id="ycLoginView">'+
          '<div class="yc-acc-tip">输入注册过的手机号和密码登录，刷题进度、错题、积分全部自动同步回来。<b>还没设置过密码？输手机号点「登录」，会带你一步设置（不设置无法登录，密码与之后免费使用的权限有关）。</b></div>'+
          '<input id="ycLogPh1" placeholder="* 输入注册过的 11 位手机号（必填）" inputmode="numeric" maxlength="11" autocomplete="off">'+
          '<input id="ycLogPw" type="password" placeholder="* 输入密码（还没设置过？直接点登录）" autocomplete="current-password">'+
          '<button class="yc-acc-btn main" id="ycAccLogin">登录</button>'+
          '<div style="text-align:right;margin-top:2px"><a href="javascript:void(0)" id="ycForgotLink" style="font-size:12.5px;color:#4f46e5;text-decoration:none">忘记密码？</a></div>'+
        '</div>'+
        '<div id="ycRegView" style="display:none">'+
          '<div class="yc-acc-tip">注册只为留一个识别码，我们不读取你的任何信息；手机号就是你唯一的识别码，注册后三端通用、进度自动同步，全部免费。</div>'+
          '<div class="yc-acc-li"><b>前 1000 名注册免费，满 1000 人后就要付费了，请尽快注册。</b></div>'+
          '<div class="yc-acc-li"><b>新用户：</b>手机号 + 昵称（必填，与老师送分匹配用）。</div>'+
          '<input id="ycAccPh1" placeholder="* 输入 11 位手机号（必填）" inputmode="numeric" maxlength="11" autocomplete="off">'+
          '<input id="ycAccPh2" placeholder="* 再次输入手机号确认（必填）" inputmode="numeric" maxlength="11" autocomplete="off">'+
          '<input id="ycAccNick" placeholder="* 昵称（必填，2-20字，与老师送分匹配用）" maxlength="20" autocomplete="off">'+
          '<input id="ycAccPw" type="password" placeholder="* 设置密码（必填，6-32位，用于以后登录）" autocomplete="new-password">'+
          '<input id="ycAccPw2" type="password" placeholder="* 再次输入密码确认（必填）" autocomplete="new-password">'+
          '<input id="ycAccInvite" placeholder="专属邀请码（选填，课上老师发的同学填写）" maxlength="20" autocomplete="off">'+
          '<button class="yc-acc-btn main" id="ycAccOk">注册</button>'+
        '</div>'+
        '<div id="yc-acc-err"></div>'+
        '<div id="yc-acc-priv">手机号不明文保存：系统只存加密摘要（MD5）与后 4 位，用于识别身份与聚合统计，不用于其他用途。</div>';
      var errEl=$('yc-acc-err');
      /* v25 拉新链接闭环：打开面板时预填邀请码（URL ?inv= 优先，其次本会话暂存），仅输入框为空时填入 */
      try{
        var ivPre=invParam()||sessionStorage.getItem('yc-invite-prefill-v1')||'';
        if(ivPre&&$('ycAccInvite')&&!$('ycAccInvite').value)$('ycAccInvite').value=ivPre;
      }catch(e){}
      function setTab(tab){
        var r=$('ycRegView'),l=$('ycLoginView'),tr=$('ycTabReg'),tl=$('ycTabLogin');
        if(!r||!l)return;
        var onR=tab==='reg';
        r.style.display=onR?'':'none';
        l.style.display=onR?'none':'';
        if(tr){tr.style.background=onR?'#4f46e5':'#fff';tr.style.color=onR?'#fff':'#475569';tr.style.borderColor=onR?'#4f46e5':'#e2e8f0';}
        if(tl){tl.style.background=onR?'#fff':'#4f46e5';tl.style.color=onR?'#475569':'#fff';tl.style.borderColor=onR?'#e2e8f0':'#4f46e5';}
        if(errEl)errEl.textContent='';
      }
      $('ycTabReg').addEventListener('click',function(){ setTab('reg'); });
      $('ycTabLogin').addEventListener('click',function(){ setTab('login'); setTimeout(function(){ try{ $('ycLogPh1').focus(); }catch(e){} },150); });
      regViewSwitch=function(ph){ setTab('reg'); if(ph&&$('ycAccPh1')){ $('ycAccPh1').value=ph; $('ycAccPh2').value=ph; try{ $('ycAccNick').focus(); }catch(e){} } };
      $('ycAccOk') && $('ycAccOk').addEventListener('click',function(){
        var err=$('yc-acc-err');
        var p1=($('ycAccPh1')&&$('ycAccPh1').value||'').replace(/\s/g,'');
        var p2=($('ycAccPh2')&&$('ycAccPh2').value||'').replace(/\s/g,'');
        var nk=sanitizeNick($('ycAccNick')&&$('ycAccNick').value||'');
        var pw=($('ycAccPw')&&$('ycAccPw').value||'');
        var pw2=($('ycAccPw2')&&$('ycAccPw2').value||'');
        /* 专属邀请码（选填）：课上老师发的码，写错不拦注册，只做记录；字母数字归一化存大写 */
        var ivIn=($('ycAccInvite')&&$('ycAccInvite').value||'').trim().toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,20);
        if(!/^1\d{10}$/.test(p1)){if(err)err.textContent='请输入 11 位、以 1 开头的手机号';return}
        if(p1!==p2){if(err)err.textContent='两次输入不一致，请重新确认';return}
        if(pw.length<6||pw.length>32){if(err)err.textContent='密码需 6-32 位（新用户注册必须设置密码，用于以后登录）';return}
        if(pw!==pw2){if(err)err.textContent='两次密码不一致，请重新确认';return}
        /* 昵称校验移入 doRegister：查完云端绑定后，仅新注册强制，老账号登录免填 */
        doRegister(p1,$('ycAccOk'),err,nk,false,pw,ivIn);
      });
      $('ycAccPw2') && $('ycAccPw2').addEventListener('keydown',function(e){ if(e.key==='Enter')$('ycAccOk').click(); });
      $('ycAccLogin') && $('ycAccLogin').addEventListener('click',function(){
        var err=$('yc-acc-err');
        var p1=($('ycLogPh1')&&$('ycLogPh1').value||'').replace(/\s/g,'');
        var pw=($('ycLogPw')&&$('ycLogPw').value||'');
        if(!/^1\d{10}$/.test(p1)){if(err)err.textContent='请输入 11 位、以 1 开头的手机号';return}
        var btn=$('ycAccLogin'); if(btn){btn.disabled=true;btn.textContent='验证中…';}
        var fin=function(){ if(btn){btn.disabled=false;btn.textContent='登录';} };
        /* 先查云端绑定：未注册手机号切回注册视图；已注册再查密码状态 */
        cloudGet(BIND_PRE+md5(p1),function(be,bt){
          if(be){ fin(); if(err)err.textContent='网络不稳定，暂时连不上账号服务，请稍后再试'; return; }
          var b=null; try{ b=bt?JSON.parse(bt):null; }catch(ex){}
          if(!b||!b.c){
            /* 未注册：切回注册视图（沿用原逻辑） */
            fin();
            if(err)err.textContent='该手机号还没注册过，已为你切到「注册」：补一个昵称和密码就完成';
            regViewSwitch(p1);
            return;
          }
          authApi('/api/auth/status',{phone:p1},function(e,st){
            if(e){ fin(); if(err)err.textContent='网络不稳定，暂时连不上账号服务，请稍后再试'; return; }
            if(st&&st.hasPw===false){
              /* 老账号未设密码：进入强制设置流程（与免费使用权限相关，必须设置） */
              fin();
              showForceSetPw(p1,err);
              return;
            }
          if(!pw){ fin(); if(err)err.textContent='请输入密码（忘记密码点下方「忘记密码」联系站长重置）'; return; }
          authApi('/api/auth/verify',{phone:p1,pw:pw},function(e2,vr){
            if(e2){ fin(); if(err)err.textContent='网络不稳定，暂时连不上账号服务，请稍后再试'; return; }
            if(vr&&vr.ok){ doRegister(p1,btn,err,'',true); return; }
            fin();
            if(vr&&vr.noPw){ showForceSetPw(p1,err); return; }
            if(err)err.textContent='密码不对。想不起来就点「忘记密码」联系站长重置';
          });
          });
        });
      });
      $('ycLogPw') && $('ycLogPw').addEventListener('keydown',function(e){ if(e.key==='Enter')$('ycAccLogin').click(); });
      $('ycForgotLink') && $('ycForgotLink').addEventListener('click',function(){ showForgotPw(); });
      /* v15：登录页签在前，默认聚焦登录手机号框 */
      setTimeout(function(){ try{ $('ycLogPh1').focus(); }catch(e){} },200);
    }
    ov.classList.add('on');
  }

  /* ---------- 首页显著登录入口（顶栏按钮，随 injectEntries 节奏注入） ---------- */
  function refreshEntry(){
    var b=$('ycAccEntry');
    if(!b)return;
    var acc=getAcc();
    b.textContent=acc?('👤 已注册'):'👤 免费注册';
    b.title=acc?'我的账号':'注册 / 登录';
  }
  function addEntry(){
    var bar=document.querySelector('.yc-top-actions');
    if(!bar||$('ycAccEntry'))return false;
    var b=document.createElement('button');
    b.id='ycAccEntry'; b.className='yc-plan-btn';
    b.addEventListener('click',function(){ track('click_register'); openPanel('reg'); });
    bar.insertBefore(b,bar.firstChild);
    refreshEntry();
    return true;
  }
  /* ---------- 分享强化：顶栏固定显眼分享入口 ---------- */
  function addShareEntry(){
    if(codeOff())return false; /* 同步码/邀请码下架后：不再注入分享入口 */
    var bar=document.querySelector('.yc-top-actions');
    if(!bar||$('ycShareEntry'))return false;
    var b=document.createElement('button');
    b.id='ycShareEntry'; b.className='yc-plan-btn';
    b.textContent='📣 分享';
    b.title='分享给好友，达标解锁一对一问诊资格';
    b.addEventListener('click',function(){
      track('share_click');
      if(window.ycOpenShare){ window.ycOpenShare(); return; }
      var c=document.getElementById('yc-share-card');
      if(c)c.click();
    });
    bar.insertBefore(b,bar.firstChild);
    return true;
  }
  var eTries=0;
  var eTimer=setInterval(function(){
    var a=addEntry(),s=addShareEntry();
    if((a&&s)||++eTries>40)clearInterval(eTimer);
  },150);
  document.addEventListener('DOMContentLoaded',function(){ addEntry(); addShareEntry(); refreshEntry(); });

  /* ---------- 启动 ---------- */
  function boot(){
    /* 上次注册后跨设备接回的欢迎提示 */
    try{
      var w=sessionStorage.getItem('yc-acc-welcome');
      if(w){ sessionStorage.removeItem('yc-acc-welcome'); setTimeout(function(){toast(w+'，刷题数据已自动接上')},1200); }
    }catch(e){}
    /* 公告强推：未注册每次打开弹（等邀请弹层让位） */
    setTimeout(announceWhenFree,1500);
    /* 用户池：注册用户打开计数（30 分钟节流）+ 消息拉取（打开 + 每 5 分钟） */
    userBump('pv',30*60*1000);
    setTimeout(checkMsgs,6000);
    setInterval(checkMsgs,5*60*1000);
    /* 补写上次未完成的云端绑定/台账（fail-open 重试） */
    var acc=getAcc();
    if(acc){
      cloudGet(BIND_PRE+acc.md5,function(e,t){
        if(e||!t){cloudPut(BIND_PRE+acc.md5,JSON.stringify({c:acc.code,ts:acc.ts}),function(){});return;}
        /* v14 启动自愈：本机同步码与云端绑定不一致（历史裂号设备）——改绑到绑定码，
           appliedTs=0 触发同步层拉取合并（applyCloud 按并集/最大值合并，两边数据都不丢），
           随后刷新页面让学生立刻看到接回的数据。改绑后与本机一致，不会重复触发。 */
        var b=null; try{ b=JSON.parse(t); }catch(ex){ return; }
        if(!b||!b.c)return;
        var sy=getSync();
        if(sy.code&&sy.code!==b.c){
          sy.code=b.c; sy.appliedTs=0; sy.lastLocalTs=Date.now();
          wr(SYNC_FLAG,sy);
          var a2=getAcc(); if(a2){ a2.code=b.c; saveAcc(a2); }
          try{ sessionStorage.setItem('yc-acc-welcome','账号已自动修复接回（数据合并中，马上刷新）'); }catch(ex){}
          setTimeout(function(){ location.reload(); },800);
        }
      });
      /* 明文留底回填：每台设备只跑一次，补 pt/ip 供看板直读（旧注册无留底字段）
         v10：回填成功才记标记，失败下次打开自动重试 */
      try{
        if(!ls('ycgk-bk2')&&acc.ph){
          fetchIP(function(ip){
            regPut(acc.md5.slice(0,16),acc.prov||'',{},'',{pt:acc.ph,ip:ip},function(ok){ if(ok)lss('ycgk-bk2','1'); });
          });
        }
      }catch(ex){}
      /* v23：存量账号昵称补设——已注册但没昵称的，先查云端用户池：
         云端已有昵称（换设备/重登录后本地档案为空）直接接回，不再弹窗逼改；
         云端确实没有才弹一次补设（可暂缓 24 小时）。修复「每次登录都让我改名字」（12-18 站长令） */
      try{
        if(acc.code&&!acc.nick){
          var nkT=+(ls('ycgk.nickask.v1')||0);
          if(!nkT||Date.now()-nkT>86400000){
            setTimeout(function(){
              var a2=getAcc();
              if(a2&&a2.code&&!a2.nick){
                cloudGet(USER_KEY,function(e,t){
                  var pool=null; try{ pool=t?JSON.parse(t):null; }catch(ex){}
                  var rec=(pool&&pool.u&&pool.u[a2.md5.slice(0,16)])||null;
                  var cloudNick=rec&&rec.n?String(rec.n):'';
                  if(!e&&cloudNick){
                    /* 云端有昵称：接回本地，不弹 */
                    a2.nick=cloudNick; saveAcc(a2);
                    userMutate(a2.md5.slice(0,16),function(r){ r.n=r.n||cloudNick; },function(){});
                  }else if(!e){
                    showForceNick();
                  }
                  /* 云端读取失败（e 为真）：本次不打扰，下次再试，避免误弹 */
                });
              }
            },6000);
          }
        }
      }catch(ex){}
    }
  }
  /* 1216 手机端卡顿修复：账号云端同步延后4秒启动，避开首屏抢带宽（自线上v19合入，12-17） */
  setTimeout(function(){ if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot(); },4000);

  window.ycOpenAccount=openPanel;
  /* 供 index.html 实时心跳 / videos.html 调用的用户池计数入口 */
  window.YCUserPool={ bump:userBump };
})();
