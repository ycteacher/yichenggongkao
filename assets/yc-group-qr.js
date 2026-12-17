/* yc-group-qr.js v9: 2026-12-09 站长指令「微信群容易炸，改用QQ群；弹窗位置直接把二维码贴上去」——
   内测群二维码投放恢复，全部改挂 QQ 群码（群号 1137514256，长期有效，不再有过期换码问题）：
     - 全屏弹层 showPopup：大图居中 + 群名 + QQ群号 + 引导文案 +「我知道了」/「不再提醒」
     - 自动弹恢复（v2 频控口径）：交卷出分 / 注册完成 / 每日打卡完成触发，每天最多2次；
       「不再提醒」= 本次使用内静音（含悬浮窗），下次打开第一时间再提醒一次
     - 常驻小卡：首页左下角悬浮（小码直接可见，点卡片=弹层）
     - 内嵌卡：个人中心面板顶部横幅、错题本/收藏页顶部、结果页、专项/空题进群交流卡、
       materials/pdf/videos 独立页底部
   v7: 2026-12-09 群码全线下线（已被本版取代）
   v6: 2026-12-02 自动弹窗移除
   v5: 首页悬浮小卡左下角缩小版
   v4: 「亿成公考应用内测群」二维码投放组件
   数据源：assets/group_qr_config.json（全站唯一，改配置即全站换码，页面零改动）
   埋点 yc_group_qr_show / yc_group_qr_click，带 scene 与触发方式(auto/manual) */
(function(){
  if (window.YCGroupQR) return;

  /* ---------- 配置：默认值兜底，fetch 覆盖（network-first 由 SW 保证新鲜） ---------- */
  var cfg = {
    group_name: '刷题神器内测群',
    platform: 'qq',
    group_id: '1137514256',
    img_url: 'https://yichenggongkao-1538963435.cos.ap-beijing.myqcloud.com/assets/group-qr-qq-20261209.png',
    version: '20261209',
    updated_at: '2026-12-09',
    valid_until: '',
    expire_lead_days: 0,
    fallback_text: '群码更新中，请打开手机QQ搜索群号 1137514256 直接加入'
  };
  try {
    fetch('./assets/group_qr_config.json?t=' + Date.now(), {cache:'no-store'})
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){ if (j && typeof j === 'object') { for (var k in cfg) { if (j[k] !== undefined) cfg[k] = j[k]; } } })
      .catch(function(){});
  } catch(e) {}

  /* ---------- 频控状态：每天最多2次自动弹；「不再提醒」=仅本次使用内静音，下次打开第一时间再提醒 ---------- */
  var KEY = 'ycgk.gqr.v1', DAY = 864e5, DAILY_CAP = 2;
  var SESS_MUTE = 'yc-gqr-mute-sess';   /* sessionStorage：本次使用内不再弹、悬浮窗隐藏 */
  var pageAutoFired = false; /* 同一页面不重复自动弹 */
  function sessMuted(){
    try { return sessionStorage.getItem(SESS_MUTE) === '1'; } catch(e) { return false; }
  }
  function stGet(){
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch(e) {}
    if (!s || typeof s !== 'object') s = { d:'', n:0, opens:0, mute:0 };
    var t = todayStr();
    if (s.d !== t) { s.d = t; s.n = 0; s.opens = 0; }
    if (!s.n) s.n = 0;
    if (!s.opens) s.opens = 0;
    if (!s.mute) s.mute = 0;
    return s;
  }
  function stSet(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch(e) {} }
  function todayStr(){
    var d = new Date();
    return d.getFullYear() + '-' + ('0'+(d.getMonth()+1)).slice(-2) + '-' + ('0'+d.getDate()).slice(-2);
  }

  /* ---------- 有效期：QQ群码长期有效，valid_until 为空即永不过期 ---------- */
  function validEnd(){ try { return cfg.valid_until ? new Date(cfg.valid_until + 'T23:59:59') : null; } catch(e) { return null; } }
  function expiredOrSoon(){
    var end = validEnd(); if (!end || isNaN(end.getTime())) return false; /* 长期有效 */
    var now = Date.now();
    if (now >= end.getTime()) return true;
    return (end.getTime() - now) / DAY <= (cfg.expire_lead_days || 2);
  }
  function validLabel(){
    if (!cfg.valid_until) return 'QQ群码长期有效';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cfg.valid_until || '');
    return m ? ('有效期至 ' + parseInt(m[2],10) + '月' + parseInt(m[3],10) + '日') : cfg.valid_until;
  }
  function imgSrc(){
    var u = cfg.img_url || '';
    return u + (u.indexOf('?') > -1 ? '&' : '?') + 'v=' + (cfg.version || '1');
  }
  var GUIDE = '长按保存或截图 → 打开手机QQ「扫一扫」→ 右上角「相册」选这张图 → 即可进群（也可QQ搜索群号直接加）';

  /* ---------- 埋点 ---------- */
  function track(ev, scene, trigger){
    try { if (window.YCTrack && window.YCTrack.track) window.YCTrack.track(ev, { scene: scene, trigger: trigger }); } catch(e) {}
  }

  /* ---------- 全屏弹层 ---------- */
  var ov = null;
  function closePopup(){
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null;
  }
  function showPopup(scene, trigger){
    if (ov) closePopup();
    track('yc_group_qr_show', scene, trigger);
    ov = document.createElement('div');
    ov.setAttribute('data-yc-gqr-popup', scene);
    ov.style.cssText = 'position:fixed;inset:0;z-index:1050;background:rgba(20,16,12,.62);display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit';
    var box = document.createElement('div');
    box.style.cssText = 'background:#FFFDF8;border-radius:22px;max-width:340px;width:100%;max-height:88vh;overflow-y:auto;padding:20px 18px;text-align:center;box-shadow:0 16px 48px rgba(0,0,0,.28)';
    var soon = expiredOrSoon();
    var html = '<div style="font-size:17px;font-weight:800;color:#202020">' + esc(cfg.group_name) + '</div>';
    if (soon) {
      html += '<div style="margin:14px 0 4px;font-size:38px">🔄</div>' +
        '<div style="margin:8px 0 2px;font-size:14px;line-height:1.7;color:#5b5560">' + esc(cfg.fallback_text) + '</div>';
    } else {
      html += '<div style="margin:6px 0 0;font-size:12.5px;color:#8A8378">QQ群 · 群号 ' + esc(cfg.group_id || '') + ' · 通知＋交流都在这个群</div>' +
        '<div style="margin:12px auto 0;background:#fff;border-radius:14px;padding:10px;box-shadow:0 2px 10px rgba(0,0,0,.06);display:inline-block">' +
        '<img src="' + esc(imgSrc()) + '" alt="进群二维码" style="display:block;width:236px;max-width:64vw;height:auto;border-radius:8px" draggable="false">' +
        '</div>' +
        '<div style="margin-top:10px;font-size:12.5px;line-height:1.8;color:#5b5560;text-align:left;background:#F7F5F0;border-radius:10px;padding:9px 12px">' + esc(GUIDE) + '</div>';
    }
    html += '<div style="margin-top:6px;font-size:12px;color:#B3AC9E">' + esc(validLabel()) + ' · 版本更新、公告与交流都在这个群</div>' +
      '<button id="yc-gqr-close" type="button" style="margin-top:14px;width:100%;border:0;border-radius:999px;background:#B02A2A;color:#fff;font-size:15px;font-weight:700;padding:12px 0;cursor:pointer;font-family:inherit">我知道了</button>' +
      '<button id="yc-gqr-mute" type="button" style="margin-top:8px;border:0;background:none;color:#B3AC9E;font-size:12px;cursor:pointer;font-family:inherit;text-decoration:underline">不再提醒</button>';
    box.innerHTML = html;
    ov.appendChild(box);
    ov.addEventListener('click', function(e){ if (e.target === ov) closePopup(); });
    document.body.appendChild(ov);
    var btn = document.getElementById('yc-gqr-close');
    if (btn) btn.addEventListener('click', closePopup);
    var mute = document.getElementById('yc-gqr-mute');
    if (mute) mute.addEventListener('click', function(){
      try { sessionStorage.setItem(SESS_MUTE, '1'); } catch(e) {}
      closePopup();
      removeHomeCard();
    });
  }

  /* ---------- 自动弹（受频控：每天最多2次） / 手动点开（不受频控） ---------- */
  function autoPopup(scene, force){
    if (ov) return true;
    var s = stGet();
    if (s.mute) return false; /* 用户选过永久不再提醒 */
    if (sessMuted()) return false;
    if (!force && s.n >= DAILY_CAP) return false;
    if (!force && pageAutoFired) return false;
    if (!force) { s.n += 1; stSet(s); pageAutoFired = true; }
    showPopup(scene, 'auto');
    return true;
  }
  function manual(scene){ showPopup(scene, 'manual'); }

  /* ---------- 常驻小卡：小二维码直接展示，点卡片=全屏弹层 ---------- */
  function qrCard(scene, title, sub, imgSize){
    var soon = expiredOrSoon();
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-yc-gqr-card', scene);
    b.style.cssText = 'display:flex;align-items:center;gap:12px;width:100%;border:1.5px solid #F0D9D2;background:#FFFDF8;border-radius:14px;padding:10px 12px;text-align:left;cursor:pointer;font-family:inherit';
    var imgHtml = soon ? '' :
      '<img src="' + esc(imgSrc()) + '" alt="进群二维码" style="width:' + (imgSize||64) + 'px;height:' + (imgSize||64) + 'px;border-radius:8px;flex-shrink:0;background:#fff" draggable="false">';
    var textHtml = soon
      ? '<span style="display:block;font-size:13px;font-weight:800;color:#B02A2A">' + esc(cfg.fallback_text) + '</span>'
      : '<span style="display:block;font-size:13.5px;font-weight:800;color:#202020">' + esc(title) + '</span>' +
        (sub ? '<span style="display:block;margin-top:2px;font-size:11.5px;color:#8A8378">' + esc(sub) + '</span>' : '') +
        '<span style="display:block;margin-top:3px;font-size:10.5px;line-height:1.5;color:#B3AC9E">QQ群号 ' + esc(cfg.group_id || '') + ' · 扫码或搜索直接加</span>';
    b.innerHTML = imgHtml + '<span style="min-width:0;flex:1">' + textHtml + '</span>' +
      '<span style="flex-shrink:0;font-size:12px;font-weight:700;color:#fff;background:#B02A2A;border-radius:999px;padding:6px 12px">进群 ›</span>';
    b.addEventListener('click', function(){ track('yc_group_qr_click', scene, 'manual'); manual(scene); });
    return b;
  }
  function mountCard(scene, el){
    if (!el) return;
    el.appendChild(qrCard(scene, '刷题神器内测交流群', '内测交流群 · 最新版本公告第一时间同步', 64));
  }

  /* ---------- 首页底部小卡（常驻，fixed 于底部导航上方） ----------
     站长令 2026-12-18：左下角进群悬浮小卡下线——本函数直接返回，不再创建悬浮卡；
     页内嵌卡（个人中心/错题本/结果页等）不受影响 */
  var homeCard = null;
  function ensureHomeCard(){
    return; /* 2026-12-18 站长令：悬浮小卡下线 */
    if (sessMuted()) { removeHomeCard(); return; } /* 本次使用内静音：悬浮窗暂时不显示 */
    if (homeCard && homeCard.parentNode) return;
    removeHomeCard();
    homeCard = document.createElement('div');
    homeCard.id = 'yc-gqr-home';
    homeCard.style.cssText = 'position:fixed;left:12px;bottom:84px;z-index:9450;width:118px;font-family:inherit';
    var soon = expiredOrSoon();
    var inner = soon
      ? '<div style="display:flex;align-items:center;gap:6px;background:#FFFDF8;border:1.5px solid #F0D9D2;border-radius:10px;padding:6px 8px;box-shadow:0 4px 12px rgba(176,42,42,.15)">' +
        '<span style="min-width:0;flex:1;font-size:10.5px;font-weight:800;color:#B02A2A;line-height:1.4">' + esc(cfg.fallback_text) + '</span></div>'
      : '<div style="display:flex;align-items:center;gap:7px;background:#FFFDF8;border:1.5px solid #F0D9D2;border-radius:10px;padding:6px 8px;box-shadow:0 4px 12px rgba(176,42,42,.15);cursor:pointer">' +
        '<img src="' + esc(imgSrc()) + '" alt="进群二维码" style="width:38px;height:38px;border-radius:6px;flex-shrink:0;background:#fff" draggable="false">' +
        '<span style="flex-shrink:0;font-size:11px;font-weight:700;color:#fff;background:#B02A2A;border-radius:999px;padding:4px 8px">进群 ›</span></div>';
    /* v9：小卡加 × 关闭钮（站长令 2026-12-13：可关闭，关掉本次不再出现，下次登录才再出现） */
    var closeBtn = document.createElement('span');
    closeBtn.textContent = '×';
    closeBtn.style.cssText = 'position:absolute;top:-7px;right:-7px;width:18px;height:18px;line-height:16px;text-align:center;font-size:13px;font-weight:800;color:#fff;background:#B02A2A;border-radius:50%;box-shadow:0 2px 6px rgba(176,42,42,.35);cursor:pointer;z-index:1';
    closeBtn.addEventListener('click', function(e){
      e.stopPropagation();
      try { sessionStorage.setItem(SESS_MUTE, '1'); } catch(err) {}
      removeHomeCard();
      track('yc_group_qr_close', 'home', 'manual');
    });
    homeCard.innerHTML = inner;
    homeCard.appendChild(closeBtn);
    homeCard.addEventListener('click', function(){ track('yc_group_qr_click', 'home', 'manual'); manual('home'); });
    document.body.appendChild(homeCard);
    track('yc_group_qr_show', 'home', 'auto');
  }
  function removeHomeCard(){ if (homeCard && homeCard.parentNode) homeCard.parentNode.removeChild(homeCard); homeCard = null; }

  /* ---------- 工具 ---------- */
  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function q(sel){ return document.querySelector(sel); }
  function byId(id){ return document.getElementById(id); }
  function removeIf(id){ var o = byId(id); if (o && o.parentNode) o.parentNode.removeChild(o); }

  /* ---------- S0：专项页/空题占位（进群交流） ---------- */
  var TOPIC_NAMES = ['军队文职', '教师编', '央国企', '事业编', '医疗编', '三支一扶', '选调生'];
  function mountS0(){
    var exit = q('[data-testid="topic-exit"]');
    if (exit) {
      var h1 = document.querySelector('#container h1');
      var name = (h1 && h1.textContent || '').replace(/\s/g,'');
      var hit = '';
      for (var i = 0; i < TOPIC_NAMES.length; i++) { if (name.indexOf(TOPIC_NAMES[i]) > -1) { hit = TOPIC_NAMES[i]; break; } }
      if (!hit) return;
      var id = 'yc-gqr-s0-topic';
      if (byId(id)) return;
      var card = entryCard('topic-' + hit, hit + '题库持续上新 · 欢迎进群交流', '版本更新与上线公告第一时间同步');
      card.id = id;
      card.style.marginTop = '12px';
      var header = exit.parentNode; /* 头部行 */
      if (header && header.parentNode) header.parentNode.insertBefore(card, header.nextSibling);
      track('yc_group_qr_show', 'topic-' + hit, 'auto');
      return;
    }
    /* 空题/加载占位：占位文案后插入入口 */
    var nodes = document.querySelectorAll('#container p, #container div');
    for (var j = 0; j < nodes.length; j++) {
      var t = nodes[j].textContent || '';
      if ((t.indexOf('题库加载中，马上就好') > -1 || t.indexOf('题目正在整理中') > -1 || t.indexOf('暂无题目') > -1) && nodes[j].children.length === 0) {
        var box = nodes[j].closest ? nodes[j].closest('.rounded-3xl, .py-20, div') : null;
        var host = box && box.parentNode ? box : nodes[j];
        if (byId('yc-gqr-s0-empty') || (host.parentNode && host.parentNode.querySelector && host.parentNode.querySelector('[data-yc-gqr-entry]'))) return;
        var c2 = entryCard('pick-empty', '该模块持续上新 · 欢迎进群交流', '版本更新与上线公告第一时间同步');
        c2.id = 'yc-gqr-s0-empty';
        c2.style.marginTop = '12px';
        if (host.parentNode) host.parentNode.insertBefore(c2, host.nextSibling);
        track('yc_group_qr_show', 'pick-empty', 'auto');
        return;
      }
    }
    /* 空白选题页（模块无题库时 React 渲染 null）：tabbar 在、无退出标记、内容近空 */
    var tb = q('.yc-tabbar');
    if (tb && !q('[data-testid$="-exit"]') && !q('[data-testid="retry-quiz"]')) {
      var cont = q('#container');
      if (cont && cont.textContent.replace(/\s/g,'').length < 30 && !byId('yc-gqr-s0-blank')) {
        var c3 = entryCard('pick-empty', '该模块持续上新 · 欢迎进群交流', '版本更新与上线公告第一时间同步');
        c3.id = 'yc-gqr-s0-blank';
        c3.style.cssText += ';margin:24px 16px 0';
        cont.appendChild(c3);
        track('yc_group_qr_show', 'pick-empty', 'auto');
      }
    }
  }
  function entryCard(scene, text, sub){
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-yc-gqr-entry', scene);
    b.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:1.5px dashed #B02A2A;background:#FFF5F2;border-radius:14px;padding:12px 14px;text-align:left;cursor:pointer;font-family:inherit';
    b.innerHTML = '<span style="min-width:0"><span style="display:block;font-size:13.5px;font-weight:800;color:#B02A2A">' + esc(text) + '</span>' +
      (sub ? '<span style="display:block;margin-top:2px;font-size:11.5px;color:#8A8378">' + esc(sub) + '</span>' : '') + '</span>' +
      '<span style="flex-shrink:0;font-size:12px;font-weight:700;color:#fff;background:#B02A2A;border-radius:999px;padding:6px 12px">进群 ›</span>';
    b.addEventListener('click', function(){ track('yc_group_qr_click', scene, 'manual'); manual(scene); });
    return b;
  }

  /* ---------- 路由观察 ---------- */
  var tickPending = false;
  function tick(){
    tickPending = false;
    if (!document.body) return;
    var inApp = q('#root') && q('.yc-tabbar');
    var quizExit = q('[data-testid="quiz-exit"]');
    var pickExit = q('[data-testid="pick-exit"]');
    var retryQuiz = q('[data-testid="retry-quiz"]');
    var wrongBack = q('[data-testid="wrong-back"]');
    var favBack = q('[data-testid="fav-back"]');
    var topicExit = q('[data-testid="topic-exit"]');

    /* S3 做题页「这题有问题？进群直接问」保持下线（2026-12-06 用户要求：刷题页移除进群提示） */
    if (quizExit) {
      removeHomeCard();
    } else { removeIf('yc-gqr-s3'); }

    /* S1 结果页：常驻小卡 + 交卷/出分后自动弹（受频控） */
    if (retryQuiz) {
      removeHomeCard();
      if (!byId('yc-gqr-s1')) {
        var c1 = qrCard('result', '做题遇到问题？进群交流', '版本公告与交流都在群内同步', 64);
        c1.id = 'yc-gqr-s1';
        c1.style.marginTop = '10px';
        var anchor1 = retryQuiz.parentNode;
        if (anchor1) anchor1.insertBefore(c1, retryQuiz);
        track('yc_group_qr_show', 'result', 'auto');
      }
      autoPopup('result');
    } else { removeIf('yc-gqr-s1'); }

    /* S4 错题本 / 收藏页：顶部常驻小卡（二维码直接可见） */
    if (wrongBack || favBack) {
      removeHomeCard();
      var scene4 = wrongBack ? 'wrong' : 'fav';
      if (!byId('yc-gqr-s4')) {
        var e4 = qrCard(scene4, wrongBack ? '错题不过夜，进群交流' : '收藏的题不会做？进群问老师', '群内交流解题思路与备考经验', 56);
        e4.id = 'yc-gqr-s4';
        e4.style.marginTop = '12px';
        var h4 = (wrongBack || favBack).parentNode;
        if (h4 && h4.parentNode) h4.parentNode.insertBefore(e4, h4.nextSibling);
        track('yc_group_qr_show', scene4, 'auto');
      }
    } else { removeIf('yc-gqr-s4'); }

    /* 个人中心（学习账号面板）顶部横幅 */
    mountProfile();

    /* 每日打卡完成：计划页任务刷完提示出现时自动弹（受频控） */
    if (inApp && !pageAutoFired) {
      var contTxt = (q('#container') && q('#container').textContent) || '';
      if (contTxt.indexOf('今天的任务已经刷完') > -1) autoPopup('checkin');
    }

    if (inApp) {
      if (topicExit || pickExit) { removeHomeCard(); mountS0(); }
      else if (quizExit || retryQuiz || wrongBack || favBack) { /* 上面已处理 */ }
      else {
        /* 首页：底部常驻小卡 */
        ensureHomeCard();
        mountS0();
      }
    } else {
      removeHomeCard();
    }
  }

  /* ---------- 个人中心（学习账号面板）顶部横幅 ---------- */
  function mountProfile(){
    var panel = q('.yc-sync-ov.on .yc-sync-card');
    if (!panel) { removeIf('yc-gqr-profile'); return; }
    if (byId('yc-gqr-profile') && byId('yc-gqr-profile').parentNode === panel) return;
    removeIf('yc-gqr-profile');
    var c = qrCard('profile', '刷题神器内测交流群', '内测交流群 · 最新版本公告第一时间同步', 56);
    c.id = 'yc-gqr-profile';
    c.style.marginBottom = '12px';
    panel.insertBefore(c, panel.firstChild);
    track('yc_group_qr_show', 'profile', 'auto');
  }

  function scheduleTick(){
    if (tickPending) return;
    tickPending = true;
    setTimeout(tick, 220);
  }

  /* ---------- S6 注册完成 ---------- */
  function watchRegister(){
    var ACC = 'yicheng-gk-account-v1';
    var timer = setInterval(function(){
      var has = false;
      try { has = !!localStorage.getItem(ACC); } catch(e) {}
      if (!has) return;
      clearInterval(timer);
      var s = stGet();
      if (s.s6) return;
      s.s6 = 1; stSet(s);
      setTimeout(function(){ autoPopup('register'); }, 1200); /* 让位注册成功提示 */
    }, 1500);
    setTimeout(function(){ clearInterval(timer); }, 10 * 60 * 1000);
  }

  /* ---------- S5 独立资料页（页面标题保留，进群卡文案已改为交流/公告） ---------- */
  function mountStandalone(){
    var page = window.__YC_GQR_PAGE;
    if (!page) return;
    if (byId('yc-gqr-s5')) return;
    var wrap = document.createElement('div');
    wrap.id = 'yc-gqr-s5';
    wrap.style.cssText = 'max-width:820px;margin:8px auto 24px;padding:0 16px;font-family:inherit';
    var soon = expiredOrSoon();
    if (soon) {
      wrap.innerHTML = '<div style="background:#FFFDF8;border:1px solid #F0E4D4;border-radius:16px;padding:12px 14px;text-align:center">' +
        '<div style="font-size:13px;font-weight:800;color:#B02A2A">' + esc(cfg.fallback_text) + '</div></div>';
    } else {
      var card = qrCard(page, '刷题神器内测交流群', '内测交流群 · 最新版本公告第一时间同步', 64);
      wrap.appendChild(card);
    }
    document.body.appendChild(wrap);
    track('yc_group_qr_show', page, 'auto');
  }

  /* ---------- 启动 ---------- */
  function start(){
    if (window.__YC_GQR_PAGE) { mountStandalone(); return; }
    var mo = null;
    try {
      mo = new MutationObserver(scheduleTick);
      mo.observe(document.body, { childList: true, subtree: true });
    } catch(e) {}
    setInterval(scheduleTick, 1500); /* 兜底轮询，防观察器漏事件 */
    scheduleTick();
    watchRegister();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  /* ---------- 对外 API ---------- */
  window.YCGroupQR = {
    mount: function(scene, el){ if (el) { var c = entryCard(scene, (el.getAttribute && el.getAttribute('data-text')) || '进内测交流群', ''); el.appendChild(c); } },
    mountCard: mountCard,
    popup: manual,
    autoPopup: autoPopup,
    config: cfg
  };
})();

/* ---------- 模考定向弹窗追加（2026-12-16 站长令：第二次模考9位真实报名学员，上线即弹） ----------
   独立IIFE，不影响上方二维码功能；白名单只存手机号md5前16位（不含明文）；
   倒计时目标 2026-12-20 17:00（北京时间），实时滚动到秒；开考后自动停弹；
   弹出即写回执池 ycgk-mock9-pop-v1（key16→{n,t}，读合并写回 fail-open），供站长核对触达名单；
   答题视图/已有弹层时延迟60秒重试；每次进站都弹（站长令「无论何时上线都弹出」） */
(function(){
  var EXAM_MS = Date.parse('2026-12-20T17:00:00+08:00');
  var LIST = {'fe4cb5ceb546cba7':1,'d9782bad2b677b7c':1,'b37d7daa4a28e36a':1,'b5c69224a070657e':1,'9d0553feafc78f7b':1,'c6c991fb97a80058':1,'6ff8504da24db87b':1,'47567ff919d6682a':1,'cd2c0a284bba8bd0':1};
  var POOL = 'ycgk-mock9-pop-v1';
  var COPY = '还有3天的冲刺课已经给你安排了，注意查收短信，会有助教老师联系你，约听1~2个小时的小课，听完课把你需要的资料说一下，把资料领回来就行';
  function acc(){ try{ return JSON.parse(localStorage.getItem('yicheng-gk-account-v1'))||{}; }catch(e){ return {}; } }
  function busy(){
    if(document.querySelector('[data-testid="quiz-exit"],[data-testid="pick-exit"],[data-testid="essay-exit"]'))return true;
    if(document.getElementById('ycAckMask')||document.getElementById('yc-mockpop')||document.getElementById('ycMock9Mask'))return true;
    return false;
  }
  function pad(n){ return (n<10?'0':'')+n; }
  function receipt(k,n){
    function get(cb){
      var done=false, urls=['https://textdb.online/'+POOL,'https://textdb.dev/api/data/'+POOL], i=0;
      (function next(){
        if(i>=urls.length){cb('{}');return}
        var ctl=new AbortController(), to=setTimeout(function(){ctl.abort()},6000);
        fetch(urls[i++],{cache:'no-store',signal:ctl.signal}).then(function(r){clearTimeout(to);return r.ok?r.text():Promise.reject()}).then(function(t){clearTimeout(to);if(done)return;done=true;cb(t&&t.trim()?t:'{}')},function(){clearTimeout(to);next()});
      })();
    }
    function put(v){
      try{
        fetch('https://textdb.online/update',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'key='+encodeURIComponent(POOL)+'&value='+encodeURIComponent(v)}).then(function(){},function(){});
        fetch('https://textdb.dev/api/data/'+POOL,{method:'POST',headers:{'Content-Type':'text/plain'},body:v}).then(function(){},function(){});
      }catch(e){}
    }
    get(function(t){
      var d={}; try{ var j=JSON.parse(t); if(j&&typeof j==='object'&&!Array.isArray(j))d=j; }catch(e){}
      d[k]={n:n,t:Date.now()}; put(JSON.stringify(d));
    });
  }
  function show(k,n){
    if(document.getElementById('ycMock9Mask'))return;
    var mask=document.createElement('div'); mask.id='ycMock9Mask';
    mask.style.cssText='position:fixed;inset:0;z-index:2147483840;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;';
    var box=document.createElement('div');
    box.style.cssText='background:linear-gradient(160deg,#fffdf8,#fdf3e7);border-radius:18px;max-width:420px;width:100%;padding:24px 20px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 12px 48px rgba(0,0,0,.4);text-align:center;font-family:inherit;box-sizing:border-box;';
    box.innerHTML=
      '<div style="font-size:34px;line-height:1">🎯</div>'+
      '<div style="margin-top:8px;font-size:17px;font-weight:900;color:#1f2937">第二次模考大赛 · 考前安排</div>'+
      '<div style="margin-top:12px;font-size:12px;color:#7c6f57">距 12月20日（周日）17:00 开考还有</div>'+
      '<div id="ycMock9Cd" style="margin-top:4px;font-size:26px;font-weight:900;color:#c8102e;font-variant-numeric:tabular-nums;letter-spacing:1px">--</div>'+
      '<div style="margin-top:12px;font-size:14px;color:#374151;line-height:1.8;text-align:left;word-break:break-word">'+COPY+'</div>'+
      '<button id="ycMock9Btn" style="margin-top:18px;width:100%;padding:13px 6px;border-radius:12px;border:none;background:#c8102e;color:#fff;font-size:15px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(200,16,46,.35);font-family:inherit">我知道了</button>';
    mask.appendChild(box); document.body.appendChild(mask);
    var cd=document.getElementById('ycMock9Cd'), iv=setInterval(tick,1000); tick();
    function tick(){
      var ms=EXAM_MS-Date.now();
      if(ms<=0){ cd.textContent='已开考'; clearInterval(iv); return; }
      var s=Math.floor(ms/1000), d=Math.floor(s/86400); s%=86400; var h=Math.floor(s/3600); s%=3600; var m=Math.floor(s/60); s%=60;
      cd.textContent=d+' 天 '+pad(h)+' 时 '+pad(m)+' 分 '+pad(s)+' 秒';
    }
    document.getElementById('ycMock9Btn').addEventListener('click',function(){
      var el=document.getElementById('ycMock9Mask'); if(el)el.remove(); clearInterval(iv);
    });
    receipt(k,n);
  }
  function tryShow(){
    var a=acc(), k=a.md5?String(a.md5).slice(0,16):''; if(!k||!LIST[k])return;
    if(Date.now()>=EXAM_MS)return;
    if(busy()){ setTimeout(tryShow,60000); return; }
    setTimeout(function(){ if(!busy())show(k,a.nick||''); },2500);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tryShow); else tryShow();
})();
