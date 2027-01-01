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

  /* ---------- 考试倒计时横幅（12-28站长令：只接省考口径——省考倒计时是唯一主锚点，不显示地方/本土考试） ----------
     文案按「预计3月中旬周末开考，以官方公告为准」；到点自动切换，过期整条隐藏。 */
  var EXAM_EVENTS = [
    { nm: '2027省考联考', dl: '笔试', t: '2027-03-13T09:00:00+08:00', u: './notices.html' }
  ];
  function buildExamBanner() {
    var banner = el('button', 'ycmb-exam-bar');
    banner.type = 'button';
    banner.innerHTML = '<span class="ic">⏳</span>' +
      '<span class="tx"><b class="nm">…</b><span class="sub">预计3月中旬周末开考 · 以官方公告为准</span></span>' +
      '<span class="cd">…</span>';
    var evIdx = -1;
    function pick() {
      var now = Date.now();
      for (var i = 0; i < EXAM_EVENTS.length; i++) {
        if (new Date(EXAM_EVENTS[i].t).getTime() > now) return i;
      }
      return -1;
    }
    function tick() {
      if (!banner.parentNode) return;
      if (evIdx < 0 || new Date(EXAM_EVENTS[evIdx].t).getTime() <= Date.now()) {
        evIdx = pick();
        if (evIdx < 0) { banner.parentNode.removeChild(banner); return; }
        banner.querySelector('.nm').textContent = EXAM_EVENTS[evIdx].nm + ' · ' + EXAM_EVENTS[evIdx].dl;
      }
      var left = new Date(EXAM_EVENTS[evIdx].t).getTime() - Date.now();
      var d = Math.floor(left / 86400000), h = Math.floor(left % 86400000 / 3600000);
      banner.querySelector('.cd').textContent = d > 0 ? ('剩' + d + '天' + h + '时') : ('剩' + h + '小时');
    }
    banner.addEventListener('click', function () {
      location.href = (evIdx >= 0 ? EXAM_EVENTS[evIdx].u : './notices.html');
    });
    /* 首帧等插入DOM后再刷（rAF），否则parentNode守卫拦下首帧，徽标空挂60秒 */
    requestAnimationFrame(function () { tick(); });
    setInterval(tick, 60000);
    return banner;
  }

  /* ---------- 模考横幅（改版二期 12-28站长令：统一样式与位置——倒计时+报名状态+入口按钮，不与考试倒计时横幅重复堆叠） ----------
     报名状态读本地报名记录 yc-mock-mine-v1（mokao.html 报名成功后写入）：已报名显示「已报名·待开考」。 */
  function buildMockBar() {
    var signed = false;
    try { var m = JSON.parse(localStorage.getItem('yc-mock-mine-v1') || 'null'); signed = !!(m && m.code); } catch (e) {}
    var bar = el('button', 'ycmb-mock-bar');
    bar.type = 'button';
    bar.innerHTML = '<span class="ic">🏆</span>' +
      '<span class="tx"><b>' + (signed ? '第3次模考大赛 · 已报名' : '第3次模考大赛 · 现在开始报名啦') + ' <span class="cd">…</span></b>' +
      '<span class="sub">' + (signed ? '1月2日（周六）19:00开考 · 记得准时进考场' : '1月2日（周六）19:00开考 · 小米平板等真实奖品真排名') + '</span></span>' +
      '<span class="btn-go">' + (signed ? '去考试 ›' : '立即报名 ›') + '</span>';
    (function () {
      var OPEN_AT = new Date('2027-01-02T19:00:00+08:00').getTime();
      var cd = bar.querySelector('.cd');
      var go = bar.querySelector('.btn-go');
      function tick() {
        if (!bar.parentNode) return;
        var left = OPEN_AT - Date.now();
        if (left <= 0) {
          if (cd) cd.textContent = '已开考';
          if (go && !signed) go.textContent = '去考试 ›';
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
    /* 备案前锁死：我们是谁入口暂不跳转（2026-12-30站长令） */
    whoBar.addEventListener('click', function () { /* dead link: team.html 备案前锁死 */ });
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

    /* 「我们是谁」横幅已撤（12-23站长令：首页不放，入口挪到「我的」页工具与手册组） */

    /* 积分商城横条已撤（12-23站长令：首页不放，入口在「我的」页工具与手册组） */

    /* 改版二期（12-28站长令）：首页重排——顶部考试倒计时横幅（原2027省考联考倒计时卡并入本横幅，省考事件点击直达河南专区） */
    home.appendChild(buildExamBanner());

    /* 改版二期：三张大按钮（刷题 / 模考 / 错题本） */
    var trio = el('div', 'ycmb-trio');
    var tDrill = el('button', 'ycmb-t3 t3-drill', '<span class="ic">📚</span><b>开始刷题</b><span>今天的目标等你</span>');
    tDrill.type = 'button';
    tDrill.addEventListener('click', function () { proxyEntry('开始今天的练习'); });
    var tMock = el('button', 'ycmb-t3 t3-mock', '<span class="ic">🏆</span><b>模考练习</b><span>整卷计时练节奏</span>');
    tMock.type = 'button';
    tMock.addEventListener('click', function () { location.href = './mokao.html'; });
    var tWrong = el('button', 'ycmb-t3 t3-wrong', '<span class="ic">📕</span><b>错题本</b><span>未掌握优先重练</span>');
    tWrong.type = 'button';
    refs.badge = el('span', 'ycmb-badge zero', '0');
    tWrong.appendChild(refs.badge);
    tWrong.addEventListener('click', function () { leaveHome(); reactTab('wrong'); });
    trio.appendChild(tDrill); trio.appendChild(tMock); trio.appendChild(tWrong);
    home.appendChild(trio);

    /* 改版二期：模考横幅统一位置（三张大按钮下方，不与考试倒计时横幅重复堆叠） */
    home.appendChild(buildMockBar());

    /* 改版三期+12-28站长令：AI 智能分析入口卡提前到模考横幅下方、加大加醒目（深蓝底白字，一眼可见） */
    var aiEntry = el('button', 'ycmb-wide ycmb-hot ycmb-ai-entry', '<span class="ic">🤖</span><span class="tx"><span class="nm">AI 智能分析 · 免费用</span><span class="ct">分析你的刷题数据：弱在哪、今天练什么 · 每人每天 5 次</span></span><span class="ar">›</span>');
    aiEntry.type = 'button';
    aiEntry.addEventListener('click', function () { location.hash = '#/aireview'; }); /* 2027-01-01站长令：SPA内嵌不整页跳转 */
    home.appendChild(aiEntry);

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

    /* P0：今日动作卡（12-28站长令：①「今日模考」改「模考大赛·火热报名中」；②「今日通勤」改回「通勤必听」；
       ③菜鸟拆数量/资料两个；④记忆游戏进今日动作；⑤不显示「未完成」字样；⑥按学生使用频次动态排序，常用的排前面） */
    if (window.YC_FLAGS && YC_FLAGS.homeActions) {
      var ACT_FREQ_KEY = 'ycmb-act-freq-v1';
      function actFreq() { var f = lsGet(ACT_FREQ_KEY); return (f && typeof f === 'object') ? f : {}; }
      var ACT_LIST = [
        { ic: '🏆', t: '模考大赛', u: './mokao.html?from=home_action', k: 'mock', fixed: '火热报名中' },
        { ic: '🎧', t: '通勤必听', u: '#/listen?from=home_action', k: 'listen' },
        { ic: '🧮', t: '菜鸟·数量', u: './shuliang-newbie.html?from=home_action', k: 'newbie' },
        { ic: '📊', t: '菜鸟·资料', u: './ziliao-newbie.html?from=home_action', k: 'newbie2' },
        { ic: '🎮', t: '记忆游戏', u: '#/youxi?from=home_action', k: 'game' },
        { ic: '🧠', t: '今日默写', u: '#/moxie?from=home_action', k: 'moxie' },
        { ic: '🤖', t: 'AI批阅', u: '#/aireview?from=home_action', k: 'ai' }
        /* 2027-01-01 站长令：河南专区入口暂时隐藏（页面保留，直链仍可达；恢复时取消下行注释） */
        /* ,{ ic: '🦁', t: '河南要情', u: './henan/index.html?from=home_action', k: 'hn' } */
      ];
      var freq = actFreq();
      var actSorted = ACT_LIST.slice().sort(function (a, b) {
        var fa = freq[a.k] || 0, fb = freq[b.k] || 0;
        if (fb !== fa) return fb - fa;
        return ACT_LIST.indexOf(a) - ACT_LIST.indexOf(b);
      });
      var actCard = el('div', 'ycmb-act-card');
      var actHtml = '<div class="ycmb-act-h">⚡ 今日动作<span>做完一项亮一项 · 常用的排前面</span></div><div class="ycmb-act-grid">';
      actSorted.forEach(function (a) {
        var done = a.k === 'hn' ? false : (typeof window.ycActDone === 'function' && ycActDone(a.k));
        var st = a.fixed || (done ? '✓ 已完成' : '去完成 ›');
        actHtml += '<button type="button" class="ycmb-act' + (done ? ' done' : '') + '" data-u="' + a.u + '" data-k="' + a.k + '">' +
          '<span class="ic">' + a.ic + '</span><b>' + a.t + '</b><span class="st">' + st + '</span></button>';
      });
      actHtml += '</div>';
      actCard.innerHTML = actHtml;
      actCard.querySelectorAll('.ycmb-act').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.k === 'hn' && typeof window.ycAct === 'function') ycAct('hn');
          try {
            var f2 = actFreq(); f2[b.dataset.k] = (f2[b.dataset.k] || 0) + 1; lsSet(ACT_FREQ_KEY, f2);
          } catch (e) {}
          if (b.dataset.u && b.dataset.u.charAt(0) === '#') { location.hash = b.dataset.u; } else { location.href = b.dataset.u; } /* 2027-01-01站长令：hash路由站内切换 */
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

    /* 改版二期（12-28站长令）：专区卡片组——保留现有专区入口，按使用频次排序 */
    home.appendChild(el('div', 'ycmb-sec', '<h3>专区</h3><span>按你的使用频次排序</span>'));
    home.appendChild(buildZones());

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

    /* 改版二期（12-28站长令）：工具类入口折叠收进「更多工具」，默认收起 */
    home.appendChild(buildMoreTools());

    document.body.appendChild(home);
  }

  /* ---------- 专区卡片组（改版二期：保留现有专区入口，按使用频次排序） ----------
     点击频次记 yicheng-gk-zone-freq-v1；无记录时按默认顺序（河南→菜鸟→申论→通勤→AI面试官）。 */
  var ZONE_KEY = 'yicheng-gk-zone-freq-v1';
  function zoneFreq() { var f = lsGet(ZONE_KEY); return (f && typeof f === 'object') ? f : {}; }
  function zoneBump(id) {
    var f = zoneFreq(); f[id] = (f[id] || 0) + 1; lsSet(ZONE_KEY, f);
  }
  var ZONES = [
    /* 2027-01-01 站长令：河南专区入口暂时隐藏（页面保留，直链仍可达；恢复时取消下行注释） */
    /* { id: 'hn', ic: '🌾', nm: '河南专区', ct: '河南考情资料与视频，持续更新', u: './henan/' }, */
    { id: 'nb', ic: '🧮', nm: '菜鸟专区', ct: '零基础小白必进 · 一关一关拿分', two: true },
    { id: 'shenlun', ic: '📝', nm: '申论练习', ct: '归纳·分析·公文·大作文', e: '申论练习' },
    { id: 'listen', ic: '🎧', nm: '通勤必听', ct: '每日时政音频，通勤路上听', u: '#/listen' },
    { id: 'aiiv', ic: '🎤', nm: 'AI面试官', ct: '结构化面试 · 开口陪练 · 免费内测', u: '#/interview' }
  ];
  function buildZones() {
    var freq = zoneFreq();
    var list = ZONES.slice().sort(function (a, b) {
      var fa = freq[a.id] || 0, fb = freq[b.id] || 0;
      if (fb !== fa) return fb - fa;
      return ZONES.indexOf(a) - ZONES.indexOf(b);
    });
    var wrap = el('div', 'ycmb-zones');
    list.forEach(function (z) {
      if (z.two) {
        var nb = el('div', 'ycmb-zone ycmb-zone-nb');
        nb.innerHTML = '<div class="zhead"><span class="ic">🧮</span><b>菜鸟专区</b><span class="zt">零基础小白必进</span></div>' +
          '<div class="zrow">' +
          '<button type="button" class="zbtn sl"><span class="ic">🧮</span><span class="nm">数量关系</span><span class="ct">数学不好？优先来这里磨</span></button>' +
          '<button type="button" class="zbtn zl"><span class="ic">📊</span><span class="nm">资料分析</span><span class="ct">找对、列对、算前两位</span></button>' +
          '</div>';
        nb.querySelector('.sl').addEventListener('click', function () { zoneBump('nb'); location.href = './shuliang-newbie.html'; });
        nb.querySelector('.zl').addEventListener('click', function () { zoneBump('nb'); location.href = './ziliao-newbie.html'; });
        wrap.appendChild(nb);
        return;
      }
      var b = el('button', 'ycmb-zone', '<span class="ic">' + z.ic + '</span><span class="tx"><span class="nm">' + z.nm + '</span><span class="ct">' + z.ct + '</span></span><span class="ar">›</span>');
      b.type = 'button';
      b.addEventListener('click', function () {
        zoneBump(z.id);
        if (z.u) { if (z.u.charAt(0) === '#') { location.hash = z.u; } else { location.href = z.u; } return; } /* 2027-01-01站长令 */
        if (z.e) proxyEntry(z.e);
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  /* ---------- 更多工具（12-28站长令：点开一次性展示全部工具，往下拉全在下面；修复点不开的问题） ---------- */
  function buildMoreTools() {
    var open = false;
    try { open = localStorage.getItem('ycmb-moretools-open') === '1'; } catch (e) {}
    var wrap = el('div', 'ycmb-moretools');
    var head = el('button', 'ycmb-mt-head', '<span>🧰 更多工具</span><span class="chev">▾</span>');
    head.type = 'button';
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
    var body = el('div', 'ycmb-mt-body');
    /* 12-29站长令：更多工具改小方块网格（跟电脑网页版一样），不再一条条拉太长 */
    var grid = el('div', 'ycmb-mt-grid');
    [
      { ic: '🎯', nm: '专项练习', ct: '选模块·定题量·开练', fn: function () { go('study'); setTimeout(function () { setQbankMode('zhuan', { scroll: true }); }, 420); } },
      { ic: '📄', nm: '整套卷子', ct: '成套真题·整卷计时', e: '整套卷子' },
      { ic: '🎲', nm: '考公组卷', ct: '随机组卷·想练就练', e: '考公随机组卷' },
      { ic: '🎲', nm: '考编组卷', ct: '事业编随机组卷', e: '考编随机组卷' },
      { ic: '📷', nm: '拍题讲解', ct: '拍照讲题·一步到位', e: '拍题讲解' },
      { ic: '🧊', nm: '图形推理', ct: '2242 题题库 · 真题全量', fn: function () { proxyEntry('图形推理'); } },
      { ic: '🧊', nm: '图推3D练习', ct: '折叠·拼合·切割·三视图·真题演练+AI拆题', u: '#/tuitui3d' },
      { ic: '⚡', nm: '速算特训', ct: '草稿验算 + AI 圈错', fn: function () { proxyEntry('速算特训'); } },
      { ic: '📝', nm: '我的笔记', ct: '刷题笔记随时记', e: '我的笔记' },
      { ic: '🔍', nm: '母题拆解', ct: '一题带一片·拆解手册', e: '母题拆解手册' },
      { ic: '📚', nm: '常识知识点', ct: '常识 130 个知识点', e: '常识 130 个知识点' },
      { ic: '📋', nm: '冲刺计划', ct: '专项刷题冲刺计划', e: '专项刷题冲刺计划' }
    ].forEach(function (m) {
      var b = el('button', 'ycmb-mt-sq', '<span class="ic">' + m.ic + '</span><span class="nm">' + m.nm + '</span><span class="ct">' + m.ct + '</span>');
      b.type = 'button';
      b.addEventListener('click', function () {
        if (m.u) { if (m.u.charAt(0) === '#') { location.hash = m.u; } else { location.href = m.u; } return; } /* 2027-01-01站长令 */
        if (m.fn) { m.fn(); return; }
        proxyEntry(m.e);
      });
      grid.appendChild(b);
    });
    body.appendChild(grid);
    function apply() {
      wrap.classList.toggle('open', open);
      head.querySelector('.chev').textContent = open ? '▴' : '▾';
      head.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    /* 用 pointer 事件直连，避免部分环境 click 被合成拦截；同时保留 click 兜底（防重复触发用标志位） */
    var toggled = 0;
    function toggle() {
      var now = Date.now();
      if (now - toggled < 400) return; /* 400ms 内只算一次，防 click+pointer 双触发 */
      toggled = now;
      open = !open;
      try { localStorage.setItem('ycmb-moretools-open', open ? '1' : '0'); } catch (e) {}
      apply();
      if (open) setTimeout(function () { try { wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {} }, 120);
    }
    head.addEventListener('click', toggle);
    apply();
    wrap.appendChild(head); wrap.appendChild(body);
    return wrap;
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
    /* 12-28站长令：数据页补返回按钮（与「我的」页同款返回栏），回首页 */
    var back = el('button', 'ycmb-dp-back', '‹ 返回');
    back.type = 'button';
    back.setAttribute('aria-label', '返回');
    back.addEventListener('click', function () { go('home'); });
    hd.appendChild(back);
    var tt = el('div', 'ycmb-dp-tt');
    tt.innerHTML = '<b>学习数据</b><span>全站统一口径 · 每次做题实时累计</span>';
    hd.appendChild(tt);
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
    /* 改版三期：AI 智能分析卡（今日已生成显示摘要，否则一键生成，跳 ai-review.html?auto=1 自动带数据开跑） */
    var ai = el('button', 'ycmb-dp-ai', '');
    ai.type = 'button';
    ai.addEventListener('click', function () { location.hash = '#/aireview?auto=1'; }); /* 2027-01-01站长令 */
    dataPage.appendChild(ai);
    dataRefs.ai = ai;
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
    /* 改版三期：AI 智能分析卡内容（今日缓存摘要 / 引导生成；做过题提示数据有更新） */
    var daily = null;
    try { daily = JSON.parse(localStorage.getItem('yicheng-gk-ai-daily-v1') || 'null'); } catch (e) {}
    var tk = todayKey();
    var hasDaily = !!(daily && daily.d === tk && daily.body);
    var aiStale = false;
    try { var ast = JSON.parse(localStorage.getItem('yicheng-gk-ai-stale-v1') || 'null'); aiStale = !!(ast && ast.d === tk); } catch (e) {}
    if (hasDaily) {
      var brief = String(daily.body).replace(/[#>*`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
      dataRefs.ai.innerHTML = '<span>🤖</span><b>今日 AI 智能分析' + (aiStale ? ' · 做题数据有更新' : '') + '</b><span class="go">' + escHtml(brief) + '… 查看全文 ›</span>';
    } else {
      dataRefs.ai.innerHTML = '<span>🤖</span><b>AI 智能分析</b><span class="go">' + (aiStale ? '今天做过题，生成今日分析 ›' : '按你的真实数据出报告 · 生成 ›') + '</span>';
    }
  }
  function fmtNum(n) { return n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(n); }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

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

  /* ---------- 我的页：分组折叠（改版二期 12-28站长令：按功能分组，每组可展开收起，默认收起次要组） ----------
     高频项（账号/资料领取/考试通告/邀请好友）常显在上方宫格；展开状态记 yicheng-gk-mine-groups-v1。 */
  var MINE_GKEY = 'yicheng-gk-mine-groups-v1';
  function mineGroupState() {
    var s = lsGet(MINE_GKEY);
    return (s && typeof s === 'object') ? s : {};
  }
  function closeMineProxy() {
    if (typeof window.__yc4closeMine === 'function') window.__yc4closeMine();
  }
  function inviteFriends() {
    closeMineProxy();
    /* 切到资料视图后轮询点击邀请卡（与一期同款链路） */
    var btns = document.querySelectorAll('.yc-tabbar button');
    for (var i = 0; i < btns.length; i++) { if (btns[i].textContent.indexOf('资料') > -1) { btns[i].click(); break; } }
    var n = 0, iv = setInterval(function () {
      n++;
      var card = document.getElementById('yc-share-card');
      if (card) { clearInterval(iv); card.click(); return; }
      if (n > 100) clearInterval(iv);
    }, 200);
  }
  function doLogout() {
    /* 与 yc-account.js 退出登录同款清理（含 v16 Cookie 兜底副本） */
    if (!confirm('退出后清除本机登录状态，再次进入将变为访客；用同一手机号重新登录，进度自动接回。确定退出？')) return;
    try {
      var outKeys = ['yicheng-gk-account-v1', 'yicheng-gk-sync-v1', 'yicheng-gk-mig-v1', 'ycgk-bk2',
        'ycgk.user.bump.pv', 'ycgk.user.bump.qz', 'ycgk.user.bump.vid', 'yicheng-gk-user-v1',
        'yicheng-gk-points-v1', 'yicheng-gk-points-chk-v1'];
      outKeys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      try { document.cookie = 'ycgk.acc.v1=;max-age=0;path=/;SameSite=Lax'; } catch (e) {}
      try { sessionStorage.removeItem('yc-acc-welcome'); } catch (e) {}
    } catch (e) {}
    location.reload();
  }
  var MINE_GROUPS = [
    { id: 'study', title: '学习数据', open: true, items: [
      { ic: '📊', t: '数据看板', fn: function () { location.href = './dash-9f3k2m7q.html'; } },
      { ic: '🗓️', t: '学习计划与方向', fn: function () { closeMineProxy(); var p = document.getElementById('ycPlanTopBtn'); if (p) p.click(); } }
    ]},
    { id: 'assets', title: '我的资产', open: true, items: [
      { ic: '🪙', t: '我的积分', fn: function () { closeMineProxy(); var pts = document.getElementById('ycChipPts'); if (pts) pts.click(); } },
      { ic: '🛍️', t: '积分商城', u: '#/jifen' },
      { ic: '🎁', t: '邀请好友', fn: inviteFriends }
    ]},
    { id: 'drill', title: '刷题与卷子', open: false, items: [
      { ic: '📂', t: '整套卷子', e: '整套卷子' },
      { ic: '🎲', t: '考公组卷', e: '考公随机组卷' },
      { ic: '🧮', t: '考编组卷', e: '考编随机组卷' },
      { ic: '📷', t: '拍题讲解', e: '拍题讲解' }
    ]},
    { id: 'daily', title: '每日积累', open: false, items: [
      { ic: '📰', t: '每日时政', e: '每日时政' },
      { ic: '🔥', t: '新闻热榜', e: '新闻热榜' },
      { ic: '🏛️', t: '今日史事', e: '今日史事' },
      { ic: '🧧', t: '每日成语', e: '每日成语' },
      { ic: '💡', t: '常识一条', e: '常识一条' }
    ]},
    { id: 'tools', title: '工具与手册', open: false, items: [
      { ic: '🤝', t: '我们是谁', fn: function () { /* dead link: team.html 备案前锁死 */ } },
      { ic: '🎮', t: '记忆游戏', u: '#/youxi' },
      { ic: '⚡', t: '速算特训', e: '速算特训' },
      { ic: '📝', t: '我的笔记', e: '我的笔记' },
      { ic: '🔍', t: '母题拆解', e: '母题拆解手册' },
      { ic: '📚', t: '常识知识点', e: '常识 130 个知识点' },
      { ic: '📋', t: '冲刺计划', e: '专项刷题冲刺计划' }
    ]},
    { id: 'kaobian', title: '考编专项', open: false, items: [
      { ic: '🏢', t: '事业编', e: '事业编专项' },
      { ic: '🎖️', t: '军队文职', e: '军队文职' },
      { ic: '🎓', t: '教师编', e: '教师编' },
      { ic: '🏦', t: '央国企', e: '央国企' }
    ]},
    { id: 'topics', title: '专题与视频', open: false, items: [
      { ic: '🚩', t: '国考专题', e: '国考专题页' },
      { ic: '⚖️', t: '执法卷专题', e: '执法卷专题页' },
      { ic: '🎬', t: '视频课程', u: './videos.html' }
    ]},
    { id: 'desk', title: '桌面与客服', open: false, items: [
      { ic: '🖥️', t: '放到桌面', fn: function () { var b = document.getElementById('ycfbDesktop'); if (b) b.click(); } },
      { ic: '💬', t: '联系客服', fn: function () { var b = document.getElementById('ycfbKefu'); if (b) b.click(); } }
    ]},
    { id: 'set', title: '设置', open: true, items: [
      { ic: '⚙️', t: '偏好设置', fn: function () { closeMineProxy(); var s = document.getElementById('ycPopSetBtn'); if (s) s.click(); } },
      { ic: '🔄', t: '学习码多设备同步', fn: function () { closeMineProxy(); var c = document.getElementById('ycChipAcc'); if (c) c.click(); } },
      { ic: '🚪', t: '退出登录 / 切换账号', fn: doLogout, danger: true }
    ]}
  ];
  function injectMine() {
    var mine = document.querySelector('.yc4-mine.on');
    if (!mine || mine.querySelector('.ycmb-mine-groups')) return;
    var wrap = el('div', 'ycmb-mine-groups');
    var st = mineGroupState();
    MINE_GROUPS.forEach(function (g) {
      var isOpen = (st[g.id] === undefined) ? !!g.open : !!st[g.id];
      var sec = el('div', 'ycmb-mgroup' + (isOpen ? ' open' : ''));
      sec.setAttribute('data-gid', g.id);
      var head = el('button', 'ycmb-mg-head', '<span class="tt">' + g.title + '</span><span class="chev">▾</span>');
      head.type = 'button';
      head.addEventListener('click', function () {
        var nowOpen = !sec.classList.contains('open');
        sec.classList.toggle('open', nowOpen);
        head.querySelector('.chev').textContent = nowOpen ? '▴' : '▾';
        var s2 = mineGroupState(); s2[g.id] = nowOpen; lsSet(MINE_GKEY, s2);
      });
      sec.appendChild(head);
      var grid = el('div', 'ycmb-mg-grid');
      g.items.forEach(function (it) {
        var b = el('button', 'ycmb-mg-item' + (it.danger ? ' danger' : ''), '<span class="ic">' + it.ic + '</span><span>' + it.t + '</span>');
        b.type = 'button';
        b.addEventListener('click', function () {
          if (it.fn) { it.fn(); return; }
          if (it.u) { if (it.u.charAt(0) === '#') { location.hash = it.u; } else { location.href = it.u; } return; } /* 2027-01-01站长令 */
          if (it.tab) { leaveHome(); reactTab(it.tab); }
          else proxyEntry(it.e);
        });
        grid.appendChild(b);
      });
      sec.appendChild(grid);
      wrap.appendChild(sec);
    });
    /* 2026-12-30 站长令：首页悬浮备案号撤下，备案号挪到「我的」页底部小字展示（合规可查） */
    if (!mine.querySelector('.ycmb-icp')) {
      var icp = el('div', 'ycmb-icp', '<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">豫ICP备2026065148号</a>');
      wrap.appendChild(icp);
    }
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
