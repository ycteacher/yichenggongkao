/* yc-verann.js v1: 版本更新公告弹窗（长期复用）
   数据源：云端 ycgk-verann-v1（textdb），格式 {ver,title,feats:[...],off}
          —— 公告内容与版本号走云端配置，改公告不发版；时效性文案只写云端，不写死代码
   行为：首页打开后拉取配置（总预算 1.5s，超时/失败本次静默不弹，严禁阻塞渲染）
        → 延迟约 2.5s 弹出（与 yc-notice 强推错开：等其关闭再弹，最多等 12s）
        → 本地 yc-ver-ack-v1 存已确认的版本号字符串，版本不等才弹
        → 点「确定」（或点遮罩）写入 ack，该版本永久不再弹
   硬约束：?goto= 深链进入不弹、不写 ack（下次正常访问再弹）；
          答题/模考视图一律不弹（不写 ack）；弹窗期间 body 锁滚动、不 autofocus、
          z-index 高于底栏与强推通知、底部避让 safe-area-inset-bottom */
(function(){
  if (window.__ycVerAnn) return; window.__ycVerAnn = 1;

  var KEY = 'ycgk-verann-v1';
  var ACK = 'yc-ver-ack-v1';
  var bootAt = Date.now();

  /* 本地兜底文案：仅当云端返回成功但字段缺失时补齐；不含时效性内容 */
  var FALLBACK_FEATS = [
    '全新四Tab底栏：刷题 / 视频 / 错题 / 我的，一屏直达',
    '界面焕新，常用功能更顺手',
    '同步引擎升级，学习记录多端更稳'
  ];

  /* 深链进入：本次不弹、不写 ack（同步快照，避免后续清参影响判断） */
  var deepLink = false;
  try {
    deepLink = /[?&]goto=/.test(location.search) || !!sessionStorage.getItem('yc-goto-link.v1');
  } catch(e) {}
  if (deepLink) return;

  function ackVer(){ try{ return localStorage.getItem(ACK) || ''; }catch(e){ return ''; } }
  function setAck(v){ try{ localStorage.setItem(ACK, v); }catch(e){} }

  /* 答题/模考视图判定：复用 YCNotify + 四Tab答题态（原底栏被移除）+ 模考弹层 */
  function inExam(){
    try{
      if (window.YCNotify && YCNotify.inExamView && YCNotify.inExamView()) return true;
      if (document.body.classList.contains('yc4-nobar')) return true;
      /* 模考/计划弹层（div.yc-ob-mask，含未加 .on 的过渡帧）+ 答题视图标记 */
      if (document.querySelector('.yc-ob-mask,[data-testid="quiz-exit"],[data-testid="option-0"]')) return true;
    }catch(e){}
    return false;
  }

  /* 云端拉取：双源顺试，总预算 1.5s；空响应视为失败继续下一源 */
  function fetchCfg(cb){
    var urls = ['https://textdb.online/' + KEY, 'https://textdb.dev/api/data/' + KEY];
    var i = 0, got = false, finished = false;
    var total = setTimeout(function(){
      if (!finished){ finished = true; cb(true, null); }
    }, 1500);
    (function next(){
      if (got || finished) return;
      if (i >= urls.length){
        if (!finished){ finished = true; clearTimeout(total); cb(true, null); }
        return;
      }
      var u = urls[i++];
      var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var one = ctl ? setTimeout(function(){ try{ ctl.abort(); }catch(e){} }, 1200) : null;
      fetch(u, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function(r){
        if (one) clearTimeout(one);
        return r.ok ? r.text() : Promise.reject();
      }).then(function(t){
        if (got || finished) return;
        if (t && String(t).trim()){ got = true; finished = true; clearTimeout(total); cb(false, t); }
        else next();
      }, function(){
        if (one) clearTimeout(one);
        next();
      });
    })();
  }

  function check(){
    fetchCfg(function(err, t){
      if (err || !t) return; /* 拉取超时/失败：本次静默不弹 */
      var cfg = null; try{ cfg = JSON.parse(t); }catch(e){ return; }
      if (!cfg || typeof cfg !== 'object') return;
      if (cfg.off) return; /* 站长可置 off:true 下线公告 */
      var ver = String(cfg.ver || '').trim();
      if (!ver) return;
      if (ackVer() === ver) return; /* 版本相等不弹 */
      var feats = (Array.isArray(cfg.feats) && cfg.feats.length) ? cfg.feats : FALLBACK_FEATS;
      var title = String(cfg.title || '').trim() || ('亿成公考 已更新至 ' + ver);
      var delay = Math.max(0, 2500 - (Date.now() - bootAt));
      setTimeout(function(){ maybeShow(ver, title, feats); }, delay);
    });
  }

  function maybeShow(ver, title, feats){
    if (inExam()) return; /* 答题/模考中：不弹、不写 ack */
    /* 与强推通知错峰：等 ycNoticeMask 关闭再弹，最多等 12s，超时放弃本次 */
    var waited = 0;
    (function wait(){
      if (document.getElementById('ycNoticeMask')){
        waited += 400;
        if (waited > 12000) return;
        setTimeout(wait, 400);
        return;
      }
      if (inExam()) return;
      show(ver, title, feats);
    })();
  }

  function show(ver, title, feats){
    if (document.getElementById('ycVerAnnMask')) return;
    var prevOverflow = '';
    try{ prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }catch(e){}

    function close(){
      var m = document.getElementById('ycVerAnnMask');
      if (m) m.remove();
      try{ document.body.style.overflow = prevOverflow; }catch(e){}
      setAck(ver); /* 点确定（或遮罩）→ 记录版本号，该版本永不再弹 */
    }

    var mask = document.createElement('div');
    mask.id = 'ycVerAnnMask';
    mask.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,.72);' +
      'display:flex;align-items:center;justify-content:center;padding:14px;' +
      'padding-bottom:calc(14px + env(safe-area-inset-bottom, 0px));';
    mask.addEventListener('click', function(e){ if (e.target === mask) close(); });

    var box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    box.style.cssText = 'background:#fff;border-radius:16px;max-width:420px;width:100%;max-height:88vh;' +
      'overflow-y:auto;box-shadow:0 18px 60px rgba(0,0,0,.45);font-family:inherit;';

    var head = document.createElement('div');
    head.style.cssText = 'padding:22px 20px 0;text-align:center;';
    var tag = document.createElement('span');
    tag.textContent = '新版本';
    tag.style.cssText = 'display:inline-block;background:#fdeeec;color:#c0392b;font-size:11px;font-weight:700;' +
      'letter-spacing:2px;border-radius:999px;padding:3px 12px;';
    var h2 = document.createElement('div');
    h2.textContent = title;
    h2.style.cssText = 'margin-top:10px;font-size:19px;font-weight:800;color:#1f2937;letter-spacing:.5px;';
    head.appendChild(tag); head.appendChild(h2);

    var ul = document.createElement('ul');
    ul.style.cssText = 'list-style:none;margin:16px 20px 4px;padding:0;text-align:left;';
    for (var i = 0; i < feats.length && i < 5; i++){
      var li = document.createElement('li');
      li.style.cssText = 'display:flex;align-items:flex-start;gap:8px;padding:7px 0;font-size:14px;color:#374151;line-height:1.55;';
      var dot = document.createElement('span');
      dot.textContent = '✓';
      dot.style.cssText = 'flex:none;color:#c0392b;font-weight:800;';
      var tx = document.createElement('span');
      tx.textContent = String(feats[i] || '');
      li.appendChild(dot); li.appendChild(tx);
      ul.appendChild(li);
    }

    var foot = document.createElement('div');
    foot.style.cssText = 'padding:14px 20px calc(14px + env(safe-area-inset-bottom, 0px));';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = '确定';
    btn.style.cssText = 'width:100%;padding:13px 6px;border:none;border-radius:12px;background:#c0392b;color:#fff;' +
      'font-size:16px;font-weight:700;letter-spacing:4px;cursor:pointer;font-family:inherit;';
    btn.addEventListener('click', close);
    foot.appendChild(btn);

    box.appendChild(head); box.appendChild(ul); box.appendChild(foot);
    mask.appendChild(box);
    document.body.appendChild(mask);
    /* 不 autofocus：不调用 focus()，不抢占输入焦点 */
  }

  function boot(){
    if (document.readyState === 'complete' || document.readyState === 'interactive'){ check(); }
    else{ window.addEventListener('DOMContentLoaded', check); }
  }
  boot();
})();
