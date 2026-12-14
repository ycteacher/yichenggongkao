/* ============================================================
   亿成公考 · 手机端/平板 UI 重构 v4（yc-mobile-ui.js）
   v4：刷题模块六宫格/图形推理/图形3D/专项练习改直达 SPA 视图（#/qbank、#/graph3d、#/special），
       与 PC 同步——先见难度档位条（全部/初出茅庐/渐入佳境/登峰造极）再开练（12-14 站长令）；
       跳转前 ensureEntered() 对齐 PC enterApp() 效果（写 ycgk.pc-entered-v1、清 yc-landing 与引导层），
       否则未进过应用的游客会被落地页 DOM 盖住应用壳，档位条 0×0 不可见；
       其余 proxyEntry 代理入口（开始刷题/申论/速算/错题本/我的页）保持不变
   v3：AI面试官入口卡提到「开始刷题」正下方首位并高亮（12-11 站长令：放显眼位置）
   v2：新增「AI面试官」宽卡入口（interview.html）
   作用域：仅 ≤1023px 生效；PC（≥1024px）直接退出，零影响。
   职责：新首页覆盖层（打卡大卡/六模块/四宫格/数据卡）、
         底部 5 Tab、我的页低频功能分组；原功能全部以
         「点击代理」等价迁移，不删任何入口、不改 React 编译体。
   数据源：yicheng-gk-study-v1 / checkin-v1（沿用原字段与格式）
   ============================================================ */
(function () {
  'use strict';
  /* PC 端直接退出 */
  if (!window.matchMedia('(max-width:1023px)').matches) return;
  if (window.__ycMobileUI) return;
  window.__ycMobileUI = true;

  var NAVY = '#1F2A44', GOAL = 20;
  var todayKey = function () { try { return new Date().toISOString().slice(0, 10); } catch (e) { return ''; } };
  var lsGet = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* ---------- 原入口查找（点击代理） ---------- */
  function norm(s) { return (s || '').replace(/\s+/g, ''); }
  function findEntry(txt) {
    var shell = document.querySelector('.page-shell');
    if (!shell) return null;
    var want = norm(txt), best = null, bestLen = 1e9;
    var nodes = shell.querySelectorAll('button, a, [role="button"], div, section');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var t = norm(el.innerText);
      if (!t || t.indexOf(want) === -1) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 && r.height < 2 && el.tagName === 'DIV') continue;
      var isAct = el.tagName === 'BUTTON' || el.tagName === 'A' || el.getAttribute('role') === 'button';
      var score = t.length + (isAct ? -500 : 0);
      if (score < bestLen) { bestLen = score; best = el; }
    }
    return best;
  }
  function reactTab(key) {
    var b = document.querySelector('.yc4-bar [data-yc4k="' + key + '"]');
    if (b) b.click();
  }
  function activeReactTab() {
    var b = document.querySelector('.yc4-bar button.on');
    return b ? b.getAttribute('data-yc4k') : null;
  }
  /* 先确保 React 首页视图挂载（并收起「我的」面板），再点原入口（跨视图代理） */
  function viaHome(fn, tries) {
    if (document.body.classList.contains('yc4-mine-open')) {
      var x = document.querySelector('.yc4-mine.on .yc4-m-close');
      if (x) x.click(); else reactTab('study');
      setTimeout(function () { viaHome(fn, tries); }, 380);
      return;
    }
    if (activeReactTab() !== 'study') {
      reactTab('study');
      setTimeout(function () { viaHome(fn, tries); }, 380);
      return;
    }
    var el = fn();
    if (!el && (tries || 0) < 6) {
      setTimeout(function () { viaHome(fn, (tries || 0) + 1); }, 320);
      return;
    }
    if (el) el.click();
  }
  function proxyEntry(txt) {
    leaveHome();
    viaHome(function () { return findEntry(txt); });
  }
  /* 直达 SPA 视图（2026-12-14 站长令：手机/平板与 PC 同步——先见难度档位条再开练，不再代理点击旧首页入口直接开考）
     hash 相同时 SPA 不触发 hashchange，先回 '#/' 再落目标，保证重渲染 */
  /* 进入应用态（对齐 PC enterApp() 效果，该函数未暴露到 window，此处按单一真源 K_ENTERED 复刻）：
     未进入过应用时落地页 DOM 会盖住应用壳（档位条 0×0 的根因），跳转前先置进入态并清引导层 */
  function ensureEntered() {
    try {
      if (localStorage.getItem('ycgk.pc-entered-v1') !== '1') {
        localStorage.setItem('ycgk.pc-entered-v1', '1');
        document.body.classList.remove('yc-landing');
        var ov = document.getElementById('yc-dir-overlay');
        if (ov) ov.remove();
      }
    } catch (e) { /* 存储异常时按原状继续，不影响跳转 */ }
  }
  /* SPA 视图手机端适配（2026-12-14 站长令：手机/平板与 PC 同步见难度档位条）：
     index.html 中 .yc-spa-shell 写死 display:none，且 SPA 全部样式都包在 @media(min-width:1024px) 内，
     手机端即使显示 SPA 壳也是无样式裸 DOM。方案：
     ① 基础覆盖样式（ycmb-spa-css）：SPA 模式下显示壳、隐藏 React 壳与旧移动端 chrome、单列布局；
     ② 展开 PC 媒体查询（ycmb-spa-expanded）：运行时读取 @media(min-width:1024px) 块内容原样去壳注入，
        仅 SPA 模式期间挂载，退出即移除，PC（≥1024px）不受影响（本脚本 PC 直接退出） */
  function injectSpaCss() {
    if (document.getElementById('ycmb-spa-css')) return;
    var st = document.createElement('style');
    st.id = 'ycmb-spa-css';
    st.textContent =
      'body.ycmb-spa-on .yc-spa-shell{display:block!important}' +
      'body.ycmb-spa-on #root,body.ycmb-spa-on .yc-topbar,body.ycmb-spa-on .yc4-bar,' +
      'body.ycmb-spa-on .yc-fab,body.ycmb-spa-on #yc-gqr-home,body.ycmb-spa-on .yc-sync-off{display:none!important}' +
      'body.ycmb-spa-on .yc-sb{display:none!important}' +
      'body.ycmb-spa-on .yc-hd{display:none!important}' +
      'html body.ycmb-spa-on{padding-top:0!important;background:#F5F7FA!important}' +
      'body.ycmb-spa-on .yc-mn{margin:0;padding:14px 12px calc(76px + env(safe-area-inset-bottom,0px));min-height:100vh;box-sizing:border-box}' +
      'body.ycmb-spa-on .yc-mn-in{grid-template-columns:1fr;max-width:none;padding:0;gap:14px}' +
      'body.ycmb-spa-on .yc-mn-in.has-side{grid-template-columns:1fr}' +
      'body.ycmb-spa-on .yc-mn-in > .yc-col-side{display:none}';
    document.head.appendChild(st);
  }
  function expandPcMedia() {
    if (document.getElementById('ycmb-spa-expanded')) return;
    var parts = [];
    try {
      for (var s = 0; s < document.styleSheets.length; s++) {
        var rules = document.styleSheets[s].cssRules;
        if (!rules) continue;
        for (var i = 0; i < rules.length; i++) {
          var r = rules[i];
          if (r.type === 4 && /min-width:\s*1024px/.test(r.conditionText || '')) {
            var inner = r.cssText.replace(/^@media[^{]*\{/, '').replace(/\}\s*$/, '');
            if (inner.indexOf('yc-spa-shell') > -1 || inner.indexOf('yc-spx-') > -1) parts.push(inner);
          }
        }
      }
    } catch (e) { /* 读取失败时保持裸 DOM 可用，不阻断跳转 */ }
    if (!parts.length) return;
    var ex = document.createElement('style');
    ex.id = 'ycmb-spa-expanded';
    ex.textContent = parts.join('\n');
    document.head.appendChild(ex);
  }
  function collapsePcMedia() {
    var ex = document.getElementById('ycmb-spa-expanded');
    if (ex) ex.parentNode.removeChild(ex);
  }
  /* 当前 hash 是否为 SPA 路由（SPA 专用 hash 路由；'#/' 与 '#/home' 视为回手机首页） */
  function spaRouteActive() {
    var m = (location.hash || '').match(/^#\/([a-z0-9-]+)/);
    return !!(m && m[1] && m[1] !== 'home');
  }
  function setSpaMode(on) {
    document.body.classList.toggle('ycmb-spa-on', !!on);
    if (on) expandPcMedia(); else collapsePcMedia();
  }
  function goSpaView(hash) {
    ensureEntered();
    injectSpaCss();
    setSpaMode(true);
    leaveHome();
    setTab('study');
    if (location.hash === hash) {
      location.hash = '#/';
      setTimeout(function () { location.hash = hash; window.scrollTo({ top: 0 }); }, 0);
    } else {
      location.hash = hash;
      window.scrollTo({ top: 0 });
    }
  }

  /* ---------- 数据读取 ---------- */
  function study() { return lsGet('yicheng-gk-study-v1') || {}; }
  function checkinArr() { var c = lsGet('yicheng-gk-checkin-v1'); return Array.isArray(c) ? c : []; }
  function streakDays() {
    var ck = checkinArr(), set = {}, n = 0, d = new Date();
    ck.forEach(function (k) { set[k] = 1; });
    if (!set[todayKey()]) d.setDate(d.getDate() - 1);
    function key(x) { return x.toISOString().slice(0, 10); }
    while (set[key(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function todayDone() {
    var s = study();
    return (s.todayDate === todayKey()) ? (s.todayAnswered || 0) : 0;
  }
  function totals() {
    var s = study(), a = s.totalAnswered || 0, c = s.totalCorrect || 0;
    if (!a && s.moduleProgress) {
      Object.keys(s.moduleProgress).forEach(function (k) {
        a += (s.moduleProgress[k].answered || 0);
        c += (s.moduleProgress[k].correct || 0);
      });
    }
    return { a: a, c: c, rate: a ? Math.round(c / a * 100) : 0 };
  }
  function wrongCount() {
    var s = study();
    if (Array.isArray(s.wrongQuestions)) return s.wrongQuestions.length;
    var e = findEntry('错题本');
    if (e) { var m = norm(e.innerText).match(/(\d+)道错题/); if (m) return parseInt(m[1], 10); }
    return 0;
  }

  /* ---------- DOM 构建 ---------- */
  var home, tabbar, refs = {};
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function ringSvg(size, cls) {
    var r = (size - 8) / 2, c = 2 * Math.PI * r;
    return '<svg viewBox="0 0 ' + size + ' ' + size + '"><circle class="bg" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '"></circle>' +
      '<circle class="fg ' + cls + '" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke-dasharray="' + c + '" stroke-dashoffset="' + c + '"></circle></svg>';
  }
  function setRing(container, pct) {
    var fg = container.querySelector('circle.fg');
    if (!fg) return;
    var c = parseFloat(fg.getAttribute('stroke-dasharray'));
    fg.setAttribute('stroke-dashoffset', c * (1 - Math.min(1, Math.max(0, pct / 100))));
  }

  var MODULES = [
    { t: '常识判断', ic: '🧠' }, { t: '言语理解', ic: '📖' },
    { t: '数量关系', ic: '🔢' }, { t: '判断推理', ic: '🧩' },
    { t: '资料分析', ic: '📊' }, { t: '政治理论', ic: '🚩' }
  ];
  var GRID4 = [
    { t: '专项练习', d: '选模块·定题量·开练', ic: '🎯', fn: function () { goSpaView('#/special'); } },
    { t: '申论练习', d: '归纳·分析·公文·大作文', ic: '📝', fn: function () { proxyEntry('申论练习'); } },
    { t: '模考大赛', d: '12月13日 19:00 开考', ic: '🏆', fn: function () { leaveHome(); viaHome(function () { return findEntry('模考大赛'); }); } },
    { t: '速算特训', d: '草稿验算 + AI 圈错', ic: '⚡', fn: function () { proxyEntry('速算特训'); } }
  ];

  function buildHome() {
    if (home) return;
    home = el('div', ''); home.id = 'ycmb-home';

    /* 顶栏 */
    var hd = el('div', 'ycmb-header');
    hd.innerHTML = '<div class="ycmb-brand"><div class="ycmb-logo">上岸</div>' +
      '<div class="ycmb-slogan"><b>亿成公考</b><span>上岸有道 · 刷题测评一步到位</span></div></div>' +
      '<button class="ycmb-checkin-ico" type="button" aria-label="签到">✓</button>';
    home.appendChild(hd);
    refs.ckIco = hd.querySelector('.ycmb-checkin-ico');
    refs.ckIco.addEventListener('click', function () {
      home.scrollTo({ top: 0, behavior: 'smooth' });
      refs.card.style.transform = 'scale(.98)';
      setTimeout(function () { refs.card.style.transform = ''; }, 220);
    });

    /* 打卡大卡 */
    var card = el('div', 'ycmb-checkin-card');
    card.innerHTML = '<div class="ycmb-ck-top"><div class="ycmb-ck-left">' +
      '<div class="ycmb-ck-title">今日打卡</div>' +
      '<div class="ycmb-ck-streak"><b>0</b><span>天连续打卡</span></div>' +
      '<div class="ycmb-ck-sub"></div></div>' +
      '<div class="ycmb-ring">' + ringSvg(92) + '<div class="ycmb-ring-txt"><b>0/20</b><span>今日目标</span></div></div></div>' +
      '<button class="ycmb-ck-btn" type="button">一键打卡</button>';
    home.appendChild(card);
    refs.card = card;
    refs.streak = card.querySelector('.ycmb-ck-streak b');
    refs.ckSub = card.querySelector('.ycmb-ck-sub');
    refs.ring = card.querySelector('.ycmb-ring');
    refs.ringTxt = card.querySelector('.ycmb-ring-txt b');
    refs.ckBtn = card.querySelector('.ycmb-ck-btn');
    refs.ckBtn.addEventListener('click', doCheckin);

    /* 开始刷题 */
    var start = el('button', 'ycmb-start', '开始刷题');
    start.type = 'button';
    start.addEventListener('click', function () { proxyEntry('开始今天的练习'); });
    home.appendChild(start);

    /* AI语音面试官（仅手机/平板：本脚本只在≤1023px运行，PC端天然无入口）
       站长12-11令：放在显眼位置——提到「开始刷题」正下方首位，高亮样式 */
    var iv = el('button', 'ycmb-wide ycmb-hot', '<span class="ic">🎤</span><span class="tx"><span class="nm">AI面试官</span><span class="ct">结构化面试 · 开口陪练 · 免费内测</span></span><span class="ar">›</span>');
    iv.type = 'button';
    iv.addEventListener('click', function () { location.href = './interview.html'; });
    home.appendChild(iv);

    /* 视频讲解专区（2026-12-12 站长令：手机版视频入口藏太深，放到首页显眼位） */
    var vd = el('button', 'ycmb-wide', '<span class="ic">🎬</span><span class="tx"><span class="nm">视频讲解专区</span><span class="ct">亿成老师精讲课 · 逐题配音讲解</span></span><span class="ar">›</span>');
    vd.type = 'button';
    vd.addEventListener('click', function () { location.href = './videos.html'; });
    home.appendChild(vd);

    /* 六大模块 */
    home.appendChild(el('div', 'ycmb-sec', '<h3>刷题模块</h3><span>点击直达</span>'));
    var g6 = el('div', 'ycmb-grid6');
    refs.mods = [];
    MODULES.forEach(function (m) {
      var b = el('button', 'ycmb-mod', '<span class="ic">' + m.ic + '</span><span class="nm">' + m.t + '</span><span class="ct">—</span>');
      b.type = 'button';
      b.addEventListener('click', function () { goSpaView('#/qbank'); });
      g6.appendChild(b);
      refs.mods.push({ t: m.t, ct: b.querySelector('.ct') });
    });
    home.appendChild(g6);

    /* 图推 + 3D专项 + 错题本 */
    var tt = el('button', 'ycmb-wide', '<span class="ic">🧊</span><span class="tx"><span class="nm">图形推理</span><span class="ct">2242 题题库 · 真题全量</span></span><span class="ar">›</span>');
    tt.type = 'button';
    tt.addEventListener('click', function () { goSpaView('#/qbank'); });
    home.appendChild(tt);
    var tt3d = el('button', 'ycmb-wide', '<span class="ic">🧊</span><span class="tx"><span class="nm">图形3D强化练习</span><span class="ct">折纸盒 · 三视图 · 截面 · 立体拼合</span></span><span class="ar">›</span>');
    tt3d.type = 'button';
    tt3d.addEventListener('click', function () { goSpaView('#/graph3d'); });
    home.appendChild(tt3d);
    var wr = el('button', 'ycmb-wide', '<span class="ic">📕</span><span class="tx"><span class="nm">错题本</span><span class="ct">未掌握错题优先重练</span></span>');
    wr.type = 'button';
    refs.badge = el('span', 'ycmb-badge zero', '0');
    wr.appendChild(refs.badge);
    wr.addEventListener('click', function () { leaveHome(); reactTab('wrong'); });
    home.appendChild(wr);

    /* 核心四宫格 */
    home.appendChild(el('div', 'ycmb-sec', '<h3>常用功能</h3><span></span>'));
    var g4 = el('div', 'ycmb-grid4');
    GRID4.forEach(function (m) {
      var b = el('button', 'ycmb-g4', '<span class="ic">' + m.ic + '</span><span class="nm">' + m.t + '</span><span class="ct">' + m.d + '</span>');
      b.type = 'button';
      b.addEventListener('click', m.fn);
      g4.appendChild(b);
    });
    home.appendChild(g4);

    /* 学习数据两小卡 */
    home.appendChild(el('div', 'ycmb-sec', '<h3>学习数据</h3><span></span>'));
    var dt = el('div', 'ycmb-data');
    var d1 = el('div', 'ycmb-dcard', '<div class="ycmb-dring">' + ringSvg(54) + '<b>0%</b></div><div><div class="num">0%</div><div class="lb">累计正确率</div></div>');
    var d2 = el('div', 'ycmb-dcard', '<div><div class="num">0</div><div class="lb">累计做题</div></div>');
    dt.appendChild(d1); dt.appendChild(d2);
    home.appendChild(dt);
    refs.rateRing = d1.querySelector('.ycmb-dring');
    refs.rateTxt = d1.querySelector('.ycmb-dring b');
    refs.rateNum = d1.querySelector('.num');
    refs.totalNum = d2.querySelector('.num');

    document.body.appendChild(home);
  }

  /* ---------- 底部 5 Tab ---------- */
  var TABS = [
    { k: 'home', ic: '🏠', t: '首页' },
    { k: 'study', ic: '📚', t: '刷题' },
    { k: 'zhuan', ic: '🎯', t: '专项' },
    { k: 'report', ic: '📈', t: '报告' },
    { k: 'mine', ic: '👤', t: '我的' }
  ];
  function buildTabbar() {
    if (tabbar) return;
    tabbar = el('div', ''); tabbar.id = 'ycmb-tabbar';
    tabbar.setAttribute('role', 'tablist');
    TABS.forEach(function (tb) {
      var b = el('button', '', '<span class="ti">' + tb.ic + '</span><span>' + tb.t + '</span>');
      b.type = 'button';
      b.setAttribute('data-ycmbk', tb.k);
      b.addEventListener('click', function () { go(tb.k); });
      tabbar.appendChild(b);
    });
    document.body.appendChild(tabbar);
    document.body.classList.add('ycmb-ui-on');
  }
  function setTab(k) {
    if (!tabbar) return;
    tabbar.querySelectorAll('button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-ycmbk') === k);
    });
  }
  function leaveHome() {
    document.body.classList.remove('ycmb-home-on');
  }
  function go(k) {
    setSpaMode(false); /* 任何底部 Tab 导航都退出 SPA 视图，回到 React/手机首页 */
    if (k === 'home') {
      reactTab('study');
      document.body.classList.add('ycmb-home-on');
      setTab('home');
      if (home) home.scrollTop = 0;
    } else if (k === 'study') {
      leaveHome(); reactTab('study'); setTab('study');
      window.scrollTo({ top: 0 });
    } else if (k === 'zhuan') {
      leaveHome(); reactTab('study'); setTab('zhuan');
      setTimeout(function () {
        var sec = findEntry('专项刷题');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 420);
    } else if (k === 'report') {
      leaveHome(); setTab('report');
      viaHome(function () { return findEntry('个人数据看板'); });
    } else if (k === 'mine') {
      leaveHome(); reactTab('mine'); setTab('mine');
    }
  }

  /* ---------- 打卡 ---------- */
  function doCheckin() {
    var ck = checkinArr(), t = todayKey();
    if (ck.indexOf(t) < 0) {
      ck.push(t);
      if (ck.length > 60) ck = ck.slice(-60);
      lsSet('yicheng-gk-checkin-v1', ck);
    }
    refresh();
  }
  function refresh() {
    if (!refs.card) return;
    var t = todayKey(), ck = checkinArr(), done = ck.indexOf(t) >= 0;
    refs.streak.textContent = streakDays();
    refs.ckSub.textContent = done ? '今天已打卡，保持手感，继续刷题吧' : '点下方按钮完成今日打卡';
    var d = todayDone();
    refs.ringTxt.textContent = d + '/' + GOAL;
    setRing(refs.ring, d / GOAL * 100);
    refs.ckBtn.textContent = done ? '今日已打卡 ✓' : '一键打卡';
    refs.ckBtn.classList.toggle('done', done);
    refs.ckIco.classList.toggle('done', done);
    var tt2 = totals();
    refs.rateTxt.textContent = tt2.rate + '%';
    refs.rateNum.textContent = tt2.rate + '%';
    refs.totalNum.textContent = tt2.a >= 10000 ? (tt2.a / 10000).toFixed(1).replace(/\.0$/, '') + '万' : tt2.a;
    setRing(refs.rateRing, tt2.rate);
    var w = wrongCount();
    refs.badge.textContent = w > 99 ? '99+' : String(w);
    refs.badge.classList.toggle('zero', !w);
    /* 模块题量 */
    refs.mods.forEach(function (m) {
      var e = findEntry(m.t);
      if (e) {
        var mm = norm(e.innerText).match(/(\d+)题待练习/);
        m.ct.textContent = mm ? mm[1] + ' 题待练习' : '点击开始';
      } else m.ct.textContent = '点击开始';
    });
  }

  /* ---------- 我的页：低频功能分组 ---------- */
  var MINE_GROUPS = [
    { title: '刷题与卷子', items: [
      { ic: '📂', t: '整套卷子', e: '整套卷子' },
      { ic: '🎲', t: '考公组卷', e: '考公随机组卷' },
      { ic: '🧮', t: '考编组卷', e: '考编随机组卷' },
      { ic: '📷', t: '拍题讲解', e: '拍题讲解' }
    ]},
    { title: '每日积累', items: [
      { ic: '📰', t: '每日时政', e: '每日时政' },
      { ic: '🔥', t: '新闻热榜', e: '新闻热榜' },
      { ic: '🏛️', t: '今日史事', e: '今日史事' },
      { ic: '🧧', t: '每日成语', e: '每日成语' },
      { ic: '💡', t: '常识一条', e: '常识一条' }
    ]},
    { title: '工具与手册', items: [
      { ic: '⚡', t: '速算特训', e: '速算特训' },
      { ic: '📝', t: '我的笔记', e: '我的笔记' },
      { ic: '🔍', t: '母题拆解', e: '母题拆解手册' },
      { ic: '📚', t: '常识知识点', e: '常识 130 个知识点' },
      { ic: '📋', t: '冲刺计划', e: '专项刷题冲刺计划' }
    ]},
    { title: '考编专项', items: [
      { ic: '🏢', t: '事业编', e: '事业编专项' },
      { ic: '🎖️', t: '军队文职', e: '军队文职' },
      { ic: '🎓', t: '教师编', e: '教师编' },
      { ic: '🏦', t: '央国企', e: '央国企' }
    ]},
    { title: '专题与视频', items: [
      { ic: '🚩', t: '国考专题', e: '国考专题页' },
      { ic: '⚖️', t: '执法卷专题', e: '执法卷专题页' },
      { ic: '🎬', t: '视频课程', tab: 'video' }
    ]}
  ];
  function injectMine() {
    var mine = document.querySelector('.yc4-mine.on');
    if (!mine || mine.querySelector('.ycmb-mine-groups')) return;
    var wrap = el('div', 'ycmb-mine-groups');
    MINE_GROUPS.forEach(function (g) {
      wrap.appendChild(el('div', 'ycmb-mg-title', g.title));
      var grid = el('div', 'ycmb-mg-grid');
      g.items.forEach(function (it) {
        var b = el('button', 'ycmb-mg-item', '<span class="ic">' + it.ic + '</span><span>' + it.t + '</span>');
        b.type = 'button';
        b.addEventListener('click', function () {
          if (it.tab) { leaveHome(); reactTab(it.tab); }
          else proxyEntry(it.e);
        });
        grid.appendChild(b);
      });
      wrap.appendChild(grid);
    });
    mine.appendChild(wrap);
  }

  /* ---------- 状态同步（React 视图变化感知） ---------- */
  var lastReact = '';
  function sync() {
    if (!home) return;
    var rt = activeReactTab();
    var mineOpen = document.body.classList.contains('yc4-mine-open');
    if (mineOpen) { setTab('mine'); injectMine(); return; }
    if (rt === 'study') {
      if (document.body.classList.contains('ycmb-home-on')) setTab('home');
      else {
        /* 用户从原首页操作后回到原首页：保持当前非首页 Tab 高亮 */
        var cur = tabbar.querySelector('button.on');
        if (!cur || cur.getAttribute('data-ycmbk') === 'home' || cur.getAttribute('data-ycmbk') === 'study') setTab('study');
      }
    } else if (rt === 'video' || rt === 'wrong') {
      setTab('');
    }
    if (rt !== lastReact) { lastReact = rt; if (rt === 'study') setTimeout(refresh, 600); }
  }
  function boot() {
    if (!document.querySelector('.yc4-bar')) { setTimeout(boot, 300); return; }
    buildHome();
    buildTabbar();
    refresh();
    setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    var mo = new MutationObserver(function () {
      clearTimeout(window.__ycmbSyncT);
      window.__ycmbSyncT = setTimeout(sync, 240);
    });
    mo.observe(document.body, { childList: true, subtree: true });
    sync();
    go('home'); /* 手机端默认进入新首页 */
    /* 浏览器前进/后退或站内 hash 跳转时同步 SPA 视图显隐（含刷新后落在 SPA 路由的回访态） */
    window.addEventListener('hashchange', function () {
      injectSpaCss();
      setSpaMode(spaRouteActive());
    });
    if (spaRouteActive()) { injectSpaCss(); setSpaMode(true); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
