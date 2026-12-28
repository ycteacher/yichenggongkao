/* ============================================================
   亿成公考 · 手机端/平板 UI 重构 v5（yc-mobile-ui.js）
v5：合并3D入口——原「图形3D强化练习」卡改为「图推3D练习」直达 tuiliu-3d.html，全站只留一个3D入口（12-18站长令）
v4：新增「图推3D练习」宽卡直达 tuiliu-3d.html（12-18站长令：手机/平板同步上新）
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

  /* 12-23站长令：临时直播刷题专区已撤，管理员判定函数随入口一并移除 */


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

  /* ---------- 统一做题数据口径（改版一期 12-28站长令） ----------
     一张做题事件日表 yicheng-gk-events-v1：{v, days:{'YYYY-MM-DD':{n,c}}, total:{n,c}, seeded}
     首页数据卡、刷题页统计条、数据页、「我的」连续学习全部读这一份，消除
     「连续学习2天vs9天」「做题20道vs123道」等口径矛盾。 */
  var EVKEY = 'yicheng-gk-events-v1';
  function evLoad() {
    var e = lsGet(EVKEY);
    if (!e || typeof e !== 'object' || !e.total) e = { v: 1, days: {}, total: { n: 0, c: 0 }, seeded: false };
    if (!e.days) e.days = {};
    return e;
  }
  function evSave(e) { lsSet(EVKEY, e); }
  function studyTotals(s) {
    var a = (s && s.totalAnswered) || 0, c = (s && s.totalCorrect) || 0;
    if (!a && s && s.moduleProgress) {
      Object.keys(s.moduleProgress).forEach(function (k) {
        a += (s.moduleProgress[k].answered || 0);
        c += (s.moduleProgress[k].correct || 0);
      });
    }
    return { n: a, c: c };
  }
  /* 首次启用：以现有做题累计为基线，历史不丢、口径从今天起统一 */
  function evSeed() {
    var e = evLoad();
    if (e.seeded) return e;
    var t = studyTotals(study());
    e.total = { n: t.n, c: t.c };
    e.seeded = true;
    evSave(e);
    return e;
  }
  /* 拦截做题存档写入：总量出现增量即记入当天事件（各刷题入口同源生效） */
  function evOnStudyWrite(val) {
    try {
      var s = JSON.parse(val);
      if (!s || typeof s !== 'object') return;
      var e = evSeed();
      var t = studyTotals(s);
      var dn = t.n - e.total.n, dc = t.c - e.total.c;
      if (dn === 0 && dc === 0) return;
      if (dn > 0 || dc > 0) {
        var d = todayKey();
        var day = e.days[d] || { n: 0, c: 0 };
        day.n += Math.max(0, dn); day.c += Math.max(0, dc);
        e.days[d] = day;
        e.total.n += Math.max(0, dn); e.total.c += Math.max(0, dc);
      } else {
        /* 云端回档/换账号导致总量缩小：总量跟随，不产生负事件 */
        e.total.n = t.n; e.total.c = t.c;
      }
      /* 日表只保留最近120天，防无限膨胀 */
      var keys = Object.keys(e.days).sort();
      while (keys.length > 120) { delete e.days[keys.shift()]; }
      evSave(e);
    } catch (err) {}
  }
  (function patchStudyWrites() {
    try {
      var raw = localStorage.setItem;
      localStorage.setItem = function (k, v) {
        if (k === 'yicheng-gk-study-v1') evOnStudyWrite(v);
        return raw.call(localStorage, k, v);
      };
    } catch (e) {}
  })();
  /* 统一口径读数：全站唯一 */
  function uniTotal() { var e = evSeed(); return { n: e.total.n || 0, c: e.total.c || 0 }; }
  function uniToday() {
    var e = evSeed(), d = e.days[todayKey()];
    return d ? d.n : 0;
  }
  function uniRate() { var t = uniTotal(); return t.n ? Math.round(t.c / t.n * 100) : 0; }
  function uniStreak() {
    var e = evSeed(), set = {}, d = new Date();
    Object.keys(e.days).forEach(function (k) { if (e.days[k].n > 0) set[k] = 1; });
    if (!set[todayKey()]) d.setDate(d.getDate() - 1);
    function key(x) { return x.toISOString().slice(0, 10); }
    var n = 0;
    while (set[key(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function uniWeek() {
    var e = evSeed(), out = [], d = new Date();
    for (var i = 6; i >= 0; i--) {
      var x = new Date(d.getTime() - i * 86400000);
      var k = x.toISOString().slice(0, 10);
      out.push({ d: k, n: (e.days[k] && e.days[k].n) || 0 });
    }
    return out;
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
    { t: '专项练习', d: '选模块·定题量·开练', ic: '🎯', fn: function () { proxyEntry('开始今天的练习'); } },
    { t: '申论练习', d: '归纳·分析·公文·大作文', ic: '📝', fn: function () { proxyEntry('申论练习'); } },
    /* 12-24站长令：原「模考大赛」入口撤下（模考已结束整站隐藏），页面文件保留随时可恢复 */
    { t: '速算特训', d: '草稿验算 + AI 圈错', ic: '⚡', fn: function () { proxyEntry('速算特训'); } }
  ];

  /* ---------- 模考大赛横条（12-27站长令：第3次模考三端入口恢复——1月2日19:00开考，倒计时到点显示已开考，点击直达 mokao.html） ---------- */
  function buildMockBar() {
    var bar = el('button', 'ycmb-mock-bar');
    bar.type = 'button';
    bar.innerHTML = '<span class="ic">🏆</span>' +
      '<span class="tx"><b>第3次模考大赛 · 现在开始报名啦 <span class="cd">…</span></b>' +
      '<span class="sub">1月2日（周六）19:00开考 · 小米平板等真实奖品真排名</span></span>' +
      '<span class="btn-go">立即报名 ›</span>';
    (function () {
      var OPEN_AT = new Date('2027-01-02T19:00:00+08:00').getTime();
      var cd = bar.querySelector('.cd');
      var go = bar.querySelector('.btn-go');
      function tick() {
        if (!bar.parentNode) return;
        var left = OPEN_AT - Date.now();
        if (left <= 0) {
          if (cd) cd.textContent = '已开考';
          if (go) go.textContent = '去考试 ›';
          return;
        }
        var d = Math.floor(left / 86400000), h = Math.floor(left % 86400000 / 3600000);
        if (cd) cd.textContent = '剩' + d + '天' + h + '时';
      }
      /* 首帧等插入DOM后再刷（rAF），否则parentNode守卫拦下首帧，徽标空挂60秒 */
      requestAnimationFrame(function () { tick(); });
      setInterval(tick, 60000);
    })();
    bar.addEventListener('click', function () { location.href = './mokao.html'; });
    return bar;
  }

  /* ---------- 积分商城横条（12-23站长令：首页横条撤下，入口保留在「我的」页工具组） ---------- */

  /* ---------- 「我们是谁」横幅（12-18站长令：与PC端 buildWhoBar 同款，手机端独立实现） ---------- */
  function buildWhoBar() {
    var whoBar = el('section', 'yc-who-bar ycmb-who-bar');
    whoBar.innerHTML = '<svg class="yc-who-ico" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true" focusable="false">' +
    '<defs>' +
    '<linearGradient id="ycBananaGm" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#FFEF9E"/><stop offset=".5" stop-color="#FFD44D"/><stop offset="1" stop-color="#EFA22B"/>' +
    '</linearGradient>' +
    '<linearGradient id="ycBananaLeafm" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="#7ED99A"/><stop offset="1" stop-color="#3FA66B"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M20 9.2c2.8-3.4 7.6-4.6 11.2-2.7-1.1 3.7-4.8 6.3-9.1 6.1-1-.05-1.8-.5-2.1-1.4z" fill="url(#ycBananaLeafm)"/>' +
    '<path d="M18.6 12.4c-2-.4-3.8 1.2-4 3.4C13.2 30.2 22.4 46.8 39.4 54.5c5.8 2.6 12.4 1.9 15.4-1.4 1.6-1.8.5-4.5-1.8-4.9-3.4-.6-8-1.4-12.8-3.8C28.4 38.9 21.8 27.8 21 15.8c-.2-1.8-1-3-2.4-3.4z" fill="url(#ycBananaGm)" stroke="#B07A1A" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M18.4 17.2c1.4 9.4 7.2 18.8 16 24.2" fill="none" stroke="#FFF6CF" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>' +
    '<path d="M17.2 10.4c-1.4.4-2.3 1.6-2.3 3 0 .7.2 1.3.7 1.8l4.8-1c.2-1.7-1.2-3.4-3.2-3.8z" fill="#8A5A24"/>' +
    '<path d="M52.6 49.8c1.5.4 3 .6 4.3.7" fill="none" stroke="#8A5A24" stroke-width="2.6" stroke-linecap="round"/>' +
    '</svg>' +
    '<div class="yc-who-l"><b>我们是谁｜10年公考老兵，陪你把基础分拿稳</b><span>20位平均教龄5年以上的真实实战老师，不讲套路只讲干货</span></div>' +
    '<span class="yc-who-go">认识一下 ›</span>';
    whoBar.addEventListener('click', function () { location.href = './team.html?v=5'; });
    return whoBar;
  }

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

    /* 12-23站长令：过期模考横条整条撤下（第二次模考12-20已结束，不展示"已截止"），buildMockBar 停用保留备查 */

    /* 「我们是谁」横幅已撤（12-23站长令：首页不放，入口挪到「我的」页工具与手册组） */

    /* 积分商城横条已撤（12-23站长令：首页不放，入口在「我的」页工具与手册组） */

    /* 12-27晚站长令：第3次模考横条置顶（原排在打卡卡下方不够显眼，提到首页最顶、打卡大卡上方） */
    home.appendChild(buildMockBar());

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

    /* P0：今日动作卡 6 张 + 内测名额进度条（2026-12-22 站长拍板，与 PC 首页同源数据 yc-action-daily-v1 / textdb ycgk-reg-v1） */
    if (window.YC_FLAGS && YC_FLAGS.homeActions) {
      var actCard = el('div', 'ycmb-act-card');
      var actHtml = '<div class="ycmb-act-h">⚡ 今日动作<span>做完一项亮一项</span></div><div class="ycmb-act-grid">';
      [
        { ic: '📝', t: '今日模考', u: './kaoshi.html?from=home_action', k: 'mock' }, /* 12-27站长令：第3次模考恢复，与PC端今日动作同源 */
        { ic: '🦁', t: '河南要情', u: './henan/index.html?from=home_action', k: 'hn' },
        { ic: '🎧', t: '今日通勤', u: './suishang-listen.html?from=home_action', k: 'listen' },
        { ic: '🧠', t: '今日默写', u: './zhishi-moxie.html?from=home_action', k: 'moxie' },
        { ic: '🎮', t: '菜鸟闯关', u: './shuliang-newbie.html?from=home_action', k: 'newbie' },
        { ic: '🤖', t: 'AI批阅', u: './ai-review.html?from=home_action', k: 'ai' }
      ].forEach(function (a) {
        var done = a.k === 'hn' ? false : (typeof window.ycActDone === 'function' && ycActDone(a.k));
        var st = a.k === 'hn' ? (done ? '已读' : '未读') : (done ? '✓ 已完成' : '未完成');
        actHtml += '<button type="button" class="ycmb-act' + (done ? ' done' : '') + '" data-u="' + a.u + '" data-k="' + a.k + '">' +
          '<span class="ic">' + a.ic + '</span><b>' + a.t + '</b><span class="st">' + st + '</span></button>';
      });
      actHtml += '</div>';
      actCard.innerHTML = actHtml;
      actCard.querySelectorAll('.ycmb-act').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.k === 'hn' && typeof window.ycAct === 'function') ycAct('hn');
          location.href = b.dataset.u;
        });
      });
      home.appendChild(actCard);
    }
    if (window.YC_FLAGS && YC_FLAGS.regProgress) {
      try {
        if (localStorage.getItem('yc-regbar-off-v1') !== todayKey()) {
          var rb = el('div', 'ycmb-regbar');
          rb.innerHTML = '<div class="t">🎁 内测名额<button type="button" class="x" aria-label="今天不再显示">✕</button></div>' +
            '<div class="bar"><i style="width:0%"></i></div><div class="s">查询中…</div>';
          home.appendChild(rb);
          rb.querySelector('.x').addEventListener('click', function () {
            try { localStorage.setItem('yc-regbar-off-v1', todayKey()); } catch (e) {}
            rb.remove();
          });
          if (typeof window.ycRegCount === 'function') {
            ycRegCount(function (n) {
              var bar = rb.querySelector('.bar i'), s = rb.querySelector('.s');
              if (!bar || !s) return;
              if (n > 0) {
                bar.style.width = Math.min(100, Math.round(n / 1000 * 1000) / 10) + '%';
                s.innerHTML = '<b>' + n + '</b> / 1000 名已认领 · <b>当前注册永久免费</b>';
              } else rb.remove(); /* 台账读不到：整块隐藏，不造数 */
            });
          } else rb.remove();
        }
      } catch (e) {}
    }

    /* 开始刷题 */
    var start = el('button', 'ycmb-start', '开始刷题');
    start.type = 'button';
    start.addEventListener('click', function () { proxyEntry('开始今天的练习'); });
    home.appendChild(start);

    /* 2027省考联考倒计时（12-24站长令：距3·13笔试实时倒计时，点击直达河南专区备考） */
    var lk = el('button', 'ycmb-wide ycmb-lk', '<span class="ic">⏳</span><span class="tx"><span class="nm">2027省考联考倒计时 <span class="yc-lk-cd">…</span></span><span class="ct">预计3月13日（周六）笔试 · 河南真题卷已上架</span></span><span class="ar">›</span>');
    lk.type = 'button';
    lk.addEventListener('click', function () { location.href = './henan/'; });
    home.appendChild(lk);
    (function () {
      var TARGET = new Date('2027-03-13T09:00:00+08:00').getTime();
      var cd = lk.querySelector('.yc-lk-cd');
      function tick() {
        if (!cd || !document.body.contains(cd)) return;
        var left = TARGET - Date.now();
        if (left <= 0) { cd.textContent = '已开考'; return; }
        var d = Math.floor(left / 86400000), h = Math.floor(left % 86400000 / 3600000);
        cd.textContent = '剩' + d + '天' + h + '时';
      }
      tick();
      setInterval(tick, 60000);
    })();

    /* AI语音面试官（仅手机/平板：本脚本只在≤1023px运行，PC端天然无入口）
       站长12-11令：放在显眼位置——提到「开始刷题」正下方首位，高亮样式 */
    var iv = el('button', 'ycmb-wide ycmb-hot', '<span class="ic">🎤</span><span class="tx"><span class="nm">AI面试官</span><span class="ct">结构化面试 · 开口陪练 · 免费内测</span></span><span class="ar">›</span>');
    iv.type = 'button';
    iv.addEventListener('click', function () { location.href = './interview.html'; });
    home.appendChild(iv);

    /* 菜鸟专区双入口（12-19站长令：数量+资料两专区合并一处，颜色区分，一眼可感知）
       蓝=数量关系（对应专区深蓝风），绿=资料分析（对应专区薄荷绿风） */
    var nb = el('div', 'ycmb-newbie');
    nb.innerHTML = '<div class="ycmb-nb-head"><b>菜鸟专区</b><span>零基础小白必进 · 一关一关拿分</span></div>' +
      '<div class="ycmb-nb-row">' +
      '<button type="button" class="ycmb-nb-btn sl"><span class="ic">🧮</span><span class="nm">数量关系</span><span class="ct">数学不好？优先来这里磨</span></button>' +
      '<button type="button" class="ycmb-nb-btn zl"><span class="ic">📊</span><span class="nm">资料分析</span><span class="ct">找对、列对、算前两位</span></button>' +
      '</div>';
    nb.querySelector('.sl').addEventListener('click', function () { location.href = './shuliang-newbie.html'; });
    nb.querySelector('.zl').addEventListener('click', function () { location.href = './ziliao-newbie.html'; });
    home.appendChild(nb);

    /* 12-23站长令：临时直播刷题专区入口整个删掉（直播用完了，不是隐藏） */

    /* 改版一期（12-28站长令）：视频板块一级入口撤下（死板块），功能不删——
       视频课程入口收进「我的 › 专题与视频 › 视频课程」 */

    /* 通勤必听（2026-12-20 站长令：手机/平板新首页补入口，与PC端同源直达） */
    var lp = el('button', 'ycmb-wide', '<span class="ic">🎧</span><span class="tx"><span class="nm">通勤必听</span><span class="ct">每日时政音频，通勤路上听</span></span><span class="ar">›</span>');
    lp.type = 'button';
    lp.addEventListener('click', function () { location.href = './suishang-listen.html'; });
    home.appendChild(lp);

    /* 河南专区（2026-12-20 站长令：手机/平板新首页补入口，与PC端同源直达） */
    var hn = el('button', 'ycmb-wide', '<span class="ic">🌾</span><span class="tx"><span class="nm">河南专区</span><span class="ct">河南考情资料与视频，持续更新</span></span><span class="ar">›</span>');
    hn.type = 'button';
    hn.addEventListener('click', function () { location.href = './henan/'; });
    home.appendChild(hn);

    /* 六大模块 */
    home.appendChild(el('div', 'ycmb-sec', '<h3>刷题模块</h3><span>点击直达</span>'));
    var g6 = el('div', 'ycmb-grid6');
    refs.mods = [];
    MODULES.forEach(function (m) {
      var b = el('button', 'ycmb-mod', '<span class="ic">' + m.ic + '</span><span class="nm">' + m.t + '</span><span class="ct">—</span>');
      b.type = 'button';
      b.addEventListener('click', function () { proxyEntry(m.t); });
      g6.appendChild(b);
      refs.mods.push({ t: m.t, ct: b.querySelector('.ct') });
    });
    home.appendChild(g6);

    /* 图推 + 3D专项 + 错题本 */
    var tt = el('button', 'ycmb-wide', '<span class="ic">🧊</span><span class="tx"><span class="nm">图形推理</span><span class="ct">2242 题题库 · 真题全量</span></span><span class="ar">›</span>');
    tt.type = 'button';
    tt.addEventListener('click', function () { proxyEntry('图形推理'); });
    home.appendChild(tt);
    /* 图推3D练习（12-18站长令：合并原「图形3D强化练习」入口，全站只留这一个3D入口，直达五模式练习台+AI拆题） */
    var tt3d = el('button', 'ycmb-wide', '<span class="ic">🧊</span><span class="tx"><span class="nm">图推3D练习</span><span class="ct">折叠·拼合·切割·三视图·真题演练+AI拆题</span></span><span class="ar">›</span>');
    tt3d.type = 'button';
    tt3d.addEventListener('click', function () { location.href = './tuiliu-3d.html'; });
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

  /* ---------- 底部 4 Tab（改版一期 12-28站长令：首页/刷题/数据/我的） ---------- */
  var TABS = [
    { k: 'home', ic: '🏠', t: '首页' },
    { k: 'study', ic: '📚', t: '刷题' },
    { k: 'data', ic: '📈', t: '数据' },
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
  /* 改版一期（12-28站长令）：刷题页跳转定位修复——点「刷题」不再强制滚到顶部/专项区，
     离开刷题页时记住滚动位置，回到刷题页停留在原位置（首次进入停在顶部） */
  var lastStudyY = 0;
  function saveStudyPos() {
    try { if (!document.body.classList.contains('ycmb-home-on')) lastStudyY = window.scrollY || 0; } catch (e) {}
  }
  function go(k) {
    if (k !== 'study') saveStudyPos();
    /* 「我的」是覆盖层页：切到其他页签先收起（yc-fourtab 暴露的关闭入口） */
    if (k !== 'mine' && document.body.classList.contains('yc4-mine-open')) {
      if (typeof window.__yc4closeMine === 'function') window.__yc4closeMine();
    }
    if (k === 'home') {
      reactTab('study');
      document.body.classList.add('ycmb-home-on');
      document.body.classList.remove('ycmb-data-on');
      setTab('home');
      if (home) home.scrollTop = 0;
    } else if (k === 'study') {
      leaveHome();
      document.body.classList.remove('ycmb-data-on');
      reactTab('study'); setTab('study');
      /* 停留在原位置：恢复上次刷题页滚动位置，不强制定位 */
      ensureQbankUI();
      setTimeout(function () {
        try { window.scrollTo({ top: lastStudyY || 0 }); } catch (e) { window.scrollTo(0, lastStudyY || 0); }
        ensureQbankUI();
      }, 60);
    } else if (k === 'data') {
      leaveHome();
      reactTab('study');
      document.body.classList.add('ycmb-data-on');
      setTab('data');
      refreshData();
    } else if (k === 'mine') {
      leaveHome();
      document.body.classList.remove('ycmb-data-on');
      reactTab('mine'); setTab('mine');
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
    var tt2 = { n: uniTotal().n, rate: uniRate() };
    refs.rateTxt.textContent = tt2.rate + '%';
    refs.rateNum.textContent = tt2.rate + '%';
    refs.totalNum.textContent = tt2.n >= 10000 ? (tt2.n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : tt2.n;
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
    /* 统一口径回写刷题页统计条（累计做题/正确率/连续学习天），消除各处口径矛盾 */
    patchStatsGrid();
    if (document.body.classList.contains('ycmb-data-on')) refreshData();
  }

  /* 刷题页顶部统计条改为统一口径读数 */
  function patchStatsGrid() {
    var g = document.querySelector('.page-shell section.grid.grid-cols-3');
    if (!g) return;
    var cells = g.children;
    if (!cells || cells.length < 3) return;
    function setNum(cell, val) {
      var p = cell.querySelector('p');
      if (p && p.textContent !== String(val)) p.textContent = val;
    }
    try {
      setNum(cells[0], uniTotal().n);
      setNum(cells[1], uniRate() + '%');
      setNum(cells[2], uniStreak());
    } catch (e) {}
  }

  /* ---------- 数据页（改版一期：底部「数据」Tab，统一口径基础做题数据） ---------- */
  var dataPage = null, dataRefs = {};
  function buildDataPage() {
    if (dataPage) return;
    dataPage = el('div', ''); dataPage.id = 'ycmb-datapage';
    var hd = el('div', 'ycmb-dp-hd');
    hd.innerHTML = '<b>学习数据</b><span>全站统一口径 · 每次做题实时累计</span>';
    dataPage.appendChild(hd);
    var grid = el('div', 'ycmb-dp-grid');
    [
      { k: 'total', t: '累计做题', u: '道' },
      { k: 'today', t: '今日做题', u: '道' },
      { k: 'rate', t: '累计正确率', u: '' },
      { k: 'streak', t: '连续学习', u: '天' }
    ].forEach(function (m) {
      var c = el('div', 'ycmb-dp-card', '<div class="v">0<i>' + m.u + '</i></div><div class="t">' + m.t + '</div>');
      grid.appendChild(c);
      dataRefs[m.k] = c.querySelector('.v');
    });
    dataPage.appendChild(grid);
    /* 近7天做题 */
    var wk = el('div', 'ycmb-dp-week');
    wk.innerHTML = '<div class="ycmb-dp-wt">近7天做题</div><div class="bars"></div>';
    dataPage.appendChild(wk);
    dataRefs.bars = wk.querySelector('.bars');
    /* 错题提醒行 */
    var wr = el('button', 'ycmb-dp-wrong', '');
    wr.type = 'button';
    wr.addEventListener('click', function () { go('study'); setTimeout(function () { proxyEntry('错题本'); }, 350); });
    dataPage.appendChild(wr);
    dataRefs.wrong = wr;
    /* 说明 */
    var note = el('div', 'ycmb-dp-note', '数据说明：做题数、正确率、连续学习天数全站同一份记录（含速算、专项、整套卷、申论批阅外的行测做题），每天累计一次，多端登录以本机记录为准。');
    dataPage.appendChild(note);
    document.body.appendChild(dataPage);
  }
  function refreshData() {
    buildDataPage();
    var t = uniTotal();
    dataRefs.total.innerHTML = fmtNum(t.n) + '<i>道</i>';
    dataRefs.today.innerHTML = fmtNum(uniToday()) + '<i>道</i>';
    dataRefs.rate.innerHTML = uniRate() + '<i>%</i>';
    dataRefs.streak.innerHTML = uniStreak() + '<i>天</i>';
    var wk = uniWeek(), max = 1;
    wk.forEach(function (x) { if (x.n > max) max = x.n; });
    dataRefs.bars.innerHTML = wk.map(function (x) {
      var h = Math.max(4, Math.round(x.n / max * 100));
      var lb = x.d.slice(5).replace('-', '/');
      return '<div class="bar"><div class="col' + (x.n ? '' : ' zero') + '"><i style="height:' + h + '%"></i></div><span>' + lb + '</span><b>' + (x.n || '') + '</b></div>';
    }).join('');
    var w = wrongCount();
    dataRefs.wrong.innerHTML = w > 0
      ? '<span>📕</span><b>' + w + ' 道错题待重练</b><span class="go">去复盘 ›</span>'
      : '<span>📕</span><b>错题本暂时是空的，继续刷题吧</b>';
  }
  function fmtNum(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n); }

  /* ---------- 刷题页顶部「全部 / 专项」切换（改版一期：刷题+专项合并同一页面） ---------- */
  var qToggle = null;
  function qbankMode() {
    try { return localStorage.getItem('yicheng-gk-qtab-v1') === 'zhuan' ? 'zhuan' : 'all'; } catch (e) { return 'all'; }
  }
  function setQbankMode(m, opts) {
    try { localStorage.setItem('yicheng-gk-qtab-v1', m); } catch (e) {}
    applyQbankMode(m, opts);
  }
  function findZhuanSection() {
    var hs = document.querySelectorAll('.page-shell h2');
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].textContent.trim() === '专项刷题' && hs[i].closest('.page-shell')) {
        var sec = hs[i].closest('section');
        if (sec) return sec;
      }
    }
    return null;
  }
  function applyQbankMode(m, opts) {
    if (!qToggle) return;
    var btns = qToggle.querySelectorAll('button');
    btns[0].classList.toggle('on', m === 'all');
    btns[1].classList.toggle('on', m === 'zhuan');
    if (m === 'zhuan') {
      var sec = findZhuanSection();
      if (sec) {
        /* 打路径标记：page-shell 直子级与中间容器只保留专项链路 */
        sec.setAttribute('data-ycmb-zk', '1');
        var p = sec.parentElement;
        while (p && p.classList && !p.classList.contains('page-shell')) {
          if (p.tagName === 'SECTION' || p.tagName === 'DIV') p.setAttribute('data-ycmb-zk', '1');
          p = p.parentElement;
        }
        document.body.classList.add('ycmb-zhuan-on');
        /* 仅在用户主动切换到专项时滚动定位，重渲染补挂不抢滚动 */
        if (opts && opts.scroll) sec.scrollIntoView({ block: 'start' });
      } else {
        document.body.classList.remove('ycmb-zhuan-on');
      }
    } else {
      document.body.classList.remove('ycmb-zhuan-on');
    }
  }
  function ensureQbankUI() {
    /* 顶部切换条：粘在刷题页顶部（React 重渲染后自动补挂） */
    var shell = document.querySelector('.page-shell');
    if (!shell) return;
    if (!qToggle || !qToggle.parentNode || qToggle.parentNode !== shell) {
      if (qToggle && qToggle.parentNode) qToggle.parentNode.removeChild(qToggle);
      qToggle = el('div', 'ycmb-qtoggle');
      qToggle.innerHTML = '<button type="button" class="on">全部刷题</button><button type="button">专项刷题</button>';
      qToggle.children[0].addEventListener('click', function () { setQbankMode('all'); });
      qToggle.children[1].addEventListener('click', function () { setQbankMode('zhuan', { scroll: true }); });
      shell.insertBefore(qToggle, shell.firstChild);
    }
    applyQbankMode(qbankMode());
    patchStatsGrid();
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
      { ic: '🪙', t: '积分商城', u: './jifen.html' },
      { ic: '🤝', t: '我们是谁', u: './team.html' },
      { ic: '🎮', t: '记忆游戏', u: './youxi.html' },
      { ic: '⚡', t: '速算特训', e: '速算特训' },
      { ic: '📝', t: '我的笔记', e: '我的笔记' },
      { ic: '🔍', t: '母题拆解', e: '母题拆解手册' },
      { ic: '📚', t: '常识知识点', e: '常识 130 个知识点' },
      { ic: '📋', t: '冲刺计划', e: '专项刷题冲刺计划' }
    ]},
    { title: '桌面与客服', items: [
      /* 改版一期（12-28站长令）：「放到桌面」保留、收进菜单（悬浮条在手机/平板撤下） */
      { ic: '🖥️', t: '放到桌面', fn: function () { var b = document.getElementById('ycfbDesktop'); if (b) b.click(); } },
      { ic: '💬', t: '联系客服', fn: function () { var b = document.getElementById('ycfbKefu'); if (b) b.click(); } }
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
      /* 改版一期：视频板块一级入口撤下，视频课程收进「我的」（功能不删） */
      { ic: '🎬', t: '视频课程', u: './videos.html' }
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
          if (it.fn) { it.fn(); return; }
          if (it.u) { location.href = it.u; return; }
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
    if (document.body.classList.contains('ycmb-data-on')) { setTab('data'); return; }
    if (rt === 'study') {
      if (document.body.classList.contains('ycmb-home-on')) setTab('home');
      else {
        /* 用户从原首页操作后回到原首页：保持当前非首页 Tab 高亮 */
        var cur = tabbar.querySelector('button.on');
        if (!cur || cur.getAttribute('data-ycmbk') === 'home' || cur.getAttribute('data-ycmbk') === 'study') setTab('study');
        /* 刷题页顶部「全部/专项」切换条 + 统计条统一口径：React 重渲染后自动补挂 */
        ensureQbankUI();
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
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
