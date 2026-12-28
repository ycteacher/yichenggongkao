/* ============================================================
   亿成公考 · 四Tab底栏注入层（方案B · 真实H5工程版）
   职责：换底栏 + 新增「我的」覆盖层 + 视频页挂底栏。
   不重建 React 页面内容；所有数据动态读取，无演示区块。
   依赖锚点（均已在 index.html 核实）：
   .yc-tabbar button（练习/错题本/收藏/资料/卷子）、#ycChipAcc、
   #ycChipPts、#ycPopSetBtn、#ycPlanTopBtn、#yc-share-card、#root
   ============================================================ */
(function () {
  'use strict';
  if (window.__ycFourTab) return;
  /* 站长令 12-22：电脑版（宽屏≥1024）不注入底部四Tab栏；12-23修复：阈值 768→1024，
     平板(768-1023)恢复构建 .yc4-bar（被 yc-mobile-ui.css 隐藏，学生不可见），
     解锁 yc-mobile-ui.js 新首页/5Tab/AI面试官卡在平板上的 boot 门槛 */
  try { if (window.innerWidth >= 1024) return; } catch (e) {}
  window.__ycFourTab = true;

  var doc = document, rootEl = doc.documentElement;

  /* ---------- 风险点①：iOS 判定（衬线仅 iOS 启用） ---------- */
  (function markIOS() {
    try {
      var ua = navigator.userAgent || '';
      var isIOS = /iP(hone|ad|od)/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      if (isIOS) rootEl.classList.add('yc4-ios');
    } catch (e) {}
  })();

  /* ---------- 页面判定 ---------- */
  var PAGE = (window.__YC_FOURTAB_PAGE === 'videos') ? 'videos' : 'app';

  /* ---------- 小工具 ---------- */
  function ls(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function el(tag, cls, html) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  /* 轮询取原底栏按钮（React 异步渲染） */
  function tabBtn(name, cb, tries) {
    var n = 0, iv = setInterval(function () {
      n++;
      var btns = doc.querySelectorAll('.yc-tabbar button');
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].textContent.indexOf(name) > -1) { clearInterval(iv); cb(btns[i]); return; }
      }
      if (n > (tries || 150)) clearInterval(iv);
    }, 200);
  }
  /* 点击原底栏按钮：先点，找不到再轮询 */
  function clickTab(name) {
    var btns = doc.querySelectorAll('.yc-tabbar button');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent.indexOf(name) > -1) { btns[i].click(); return; }
    }
    tabBtn(name, function (b) { b.click(); });
  }

  /* ---------- SVG 图标（内嵌，无字体依赖） ---------- */
  var ICONS = {
    study: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5V5.5"/><path d="M9 8h7M9 11.5h5"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.5l5 2.5-5 2.5z"/></svg>',
    wrong: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h13l3 3v13H4z"/><path d="M9 10l6 6M15 10l-6 6"/></svg>',
    mine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.2" r="3.6"/><path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>',
    grid: {
      file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M9 9h6M9 13h6M9 17h4"/></svg>',
      horn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4l10 5V5z"/><path d="M14 8.5c2.5 0 4.5 1.6 4.5 3.5s-2 3.5-4.5 3.5"/><path d="M7 19l1.5 2.5"/></svg>',
      chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-5M13 16V7M18 16v-8"/></svg>',
      coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 10c0-1 1.1-1.8 2.5-1.8s2.5.8 2.5 1.8-1.1 1.6-2.5 2-2.5 1-2.5 2 1.1 1.8 2.5 1.8 2.5-.8 2.5-1.8"/></svg>',
      gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M4 13h16M12 9v11"/><path d="M12 9c-3.5 0-5-1.5-5-3s1.5-2 2.5-2S12 6 12 9zM12 9c3.5 0 5-1.5 5-3s-1.5-2-2.5-2S12 6 12 9z"/></svg>',
      gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4M6 6l1.7 1.7M16.3 16.3L18 18M18 6l-1.7 1.7M7.7 16.3L6 18"/></svg>',
      sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.9-3M4 13a8 8 0 0 0 14.9 3"/><path d="M4 5v4h4M20 19v-4h-4"/></svg>',
      plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/><path d="M9 15l2 2 4-4"/></svg>',
      heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 3c0 5.4-7.5 10-7.5 10z"/></svg>',
      chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
      user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.2" r="3.6"/><path d="M4.5 20.5c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg>'
    }
  };

  /* ---------- 底栏 ---------- */
  var bar = el('div', 'yc4-bar');
  bar.setAttribute('role', 'tablist');
  var tabs = [
    { k: 'study', t: '刷题', icon: ICONS.study },
    { k: 'video', t: '视频', icon: ICONS.video },
    { k: 'wrong', t: '错题', icon: ICONS.wrong },
    { k: 'mine', t: '我的', icon: ICONS.mine }
  ];
  var tabBtns = {};
  tabs.forEach(function (tb) {
    var b = el('button', '', tb.icon + '<span>' + tb.t + '</span>');
    b.type = 'button';
    b.dataset.yc4k = tb.k;
    b.addEventListener('click', function () {
      if (tb.k === 'study') clickTab('练习');
      else if (tb.k === 'wrong') clickTab('错题本');
      else if (tb.k === 'video') {
        if (PAGE === 'videos') return;
        location.href = './videos.html';
      } else if (tb.k === 'mine') {
        if (PAGE === 'videos') {
          try { sessionStorage.setItem('yc4-goto-mine', '1'); } catch (e) {}
          location.href = './index.html?goto=mine';
        } else toggleMine();
      }
    });
    tabBtns[tb.k] = b;
    bar.appendChild(b);
  });
  doc.body.appendChild(bar);

  /* ---------- 我的页（覆盖层，数据全动态） ---------- */
  var mine = el('div', 'yc4-mine');
  mine.innerHTML =
    '<button type="button" class="yc4-m-close" aria-label="收起">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
    '</button>' +
    '<div class="yc4-m-hello">我的学习</div>' +
    '<div class="yc4-m-profile">' +
      '<div class="yc4-m-l">' +
        '<div class="yc4-av">' + ICONS.grid.user + '</div>' +
        '<div><b class="yc4-m-nick">…</b><small class="yc4-m-streak">…</small></div>' +
      '</div>' +
      '<button type="button" class="yc4-sync-pill" data-st="off"><span class="yc4-dot"></span><span class="yc4-sync-txt">…</span></button>' +
    '</div>' +
    '<div class="yc4-sec-title">常用功能</div>' +
    '<div class="yc4-m-panel"><div class="yc4-mgrid">' +
      ['资料领取|file|blue', '考试通告|horn|orange', '数据看板|chart|green',
       '我的积分|coin|orange', '邀请好友|gift|blue', '偏好设置|gear|gray']
        .map(function (s) {
          var p = s.split('|');
          return '<button type="button" class="yc4-mg" data-act="' + p[0] + '">' +
            '<span class="yc4-ig ' + p[2] + '">' + ICONS.grid[p[1]] + '</span><span>' + p[0] + '</span></button>';
        }).join('') +
    '</div></div>' +
    '<div class="yc4-sec-title">更多</div>' +
    '<div class="yc4-mrow">' +
      '<div class="yc4-r" data-act="sync"><div class="yc4-l">' + ICONS.grid.sync + '学习码多设备同步</div>' + ICONS.grid.chev + '</div>' +
      '<div class="yc4-r" data-act="plan"><div class="yc4-l">' + ICONS.grid.plan + '学习计划与方向</div>' + ICONS.grid.chev + '</div>' +
      '<div class="yc4-r" data-act="pref"><div class="yc4-l">' + ICONS.grid.gear + '偏好设置</div>' + ICONS.grid.chev + '</div>' +
      '<div class="yc4-r" data-act="logout" style="color:#dc2626;"><div class="yc4-l">' + ICONS.grid.gear + '退出登录 / 切换账号</div>' + ICONS.grid.chev + '</div>' +
    '</div>';
  doc.body.appendChild(mine);

  var mineOpen = false;
  function openMine() {
    if (mineOpen) return;
    mineOpen = true;
    refreshMine();
    mine.classList.add('on');
    doc.body.classList.add('yc4-mine-open');
    setTab('mine');
  }
  function closeMine() {
    if (!mineOpen) return;
    mineOpen = false;
    mine.classList.remove('on');
    doc.body.classList.remove('yc4-mine-open');
    syncActiveFromOriginal();
  }
  function toggleMine() { mineOpen ? closeMine() : openMine(); }
  /* 改版一期：供 yc-mobile-ui 切换其他页签时收起「我的」页 */
  try { window.__yc4closeMine = closeMine; } catch (e) {}
  mine.querySelector('.yc4-m-close').addEventListener('click', closeMine);

  /* ---------- 我的页：动态数据（无写死演示数据） ---------- */
  function refreshMine() {
    /* 昵称：account-v1 的 nick，其次尾号；空 → 未设置昵称 */
    var acc = ls('yicheng-gk-account-v1') || ls('yicheng-gk-user-v1') || null;
    var nickEl = mine.querySelector('.yc4-m-nick');
    var nick = (acc && acc.nick) || '';
    if (nick) {
      nickEl.textContent = nick;
      nickEl.classList.remove('yc4-nick-empty');
    } else {
      var tail = acc && (acc.tail4 || acc.phoneTail || acc.tail) || '';
      nickEl.textContent = tail ? ('尾号 ' + tail) : '未设置昵称';
      nickEl.classList.add('yc4-nick-empty');
    }
    /* 连续学习：统一口径 yicheng-gk-events-v1（与首页/数据页同源），无记录回退打卡 */
    var days = 0;
    try {
      var ev = ls('yicheng-gk-events-v1');
      if (ev && ev.days) {
        var set = {}, d = new Date();
        Object.keys(ev.days).forEach(function (k) { if (ev.days[k] && ev.days[k].n > 0) set[k] = 1; });
        function dkey(x) { return x.toISOString().slice(0, 10); }
        if (!set[dkey(d)]) d.setDate(d.getDate() - 1);
        while (set[dkey(d)]) { days++; d.setDate(d.getDate() - 1); }
      }
    } catch (e) {}
    if (!days) {
      var st = ls('yicheng-gk-study-v1') || {};
      days = (st && st.streakDays) || 0;
    }
    mine.querySelector('.yc4-m-streak').textContent =
      days > 0 ? ('已连续学习 ' + days + ' 天') : '开始今天的学习吧';
    mirrorChip();
  }

  /* 同步胶囊：实时镜像 #ycChipAcc 文案与状态 */
  var chipStates = [
    { re: /登录同步/, st: 'off' },
    { re: /同步中/, st: 'busy' },
    { re: /同步失败|重试/, st: 'err' },
    { re: /离线中/, st: 'off' },
    { re: /已同步/, st: 'ok' }
  ];
  function mirrorChip() {
    var chip = doc.getElementById('ycChipAcc');
    var pill = mine.querySelector('.yc4-sync-pill');
    if (!chip || !pill) return;
    var txt = (chip.textContent || '').trim();
    var st = 'off';
    for (var i = 0; i < chipStates.length; i++) {
      if (chipStates[i].re.test(txt)) { st = chipStates[i].st; break; }
    }
    pill.dataset.st = st;
    pill.querySelector('.yc4-sync-txt').textContent = txt || '同步状态未知';
  }
  /* 同步芯片由同步层延迟创建：轮询等它出现后再挂观察器 */
    (function waitChip() {
      var n = 0, iv = setInterval(function () {
        n++;
        var c = doc.getElementById('ycChipAcc');
        if (c) {
          clearInterval(iv);
          mirrorChip();
          if (window.MutationObserver) {
            new MutationObserver(mirrorChip).observe(c, { subtree: true, childList: true, characterData: true });
          }
          return;
        }
        if (n > 300) clearInterval(iv);
      }, 200);
    })();
  mine.querySelector('.yc4-sync-pill').addEventListener('click', function () {
    closeMine();
    var c = doc.getElementById('ycChipAcc');
    if (c) c.click();
  });

  /* ---------- 宫格与列表动作 ---------- */
  mine.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.dataset.act;
    if (act === '资料领取') { closeMine(); clickTab('资料'); }
    else if (act === '考试通告') { location.href = './notices.html'; }
    else if (act === '数据看板') { location.href = './dash-9f3k2m7q.html'; }
    else if (act === '我的积分') {
      closeMine();
      var pts = doc.getElementById('ycChipPts');
      if (pts) pts.click();
      else clickTab('资料');
    } else if (act === '邀请好友') {
      closeMine();
      clickTab('资料');
      /* 切到资料视图后轮询点击邀请卡 */
      var n = 0, iv = setInterval(function () {
        n++;
        var card = doc.getElementById('yc-share-card');
        if (card) { clearInterval(iv); card.click(); return; }
        if (n > 100) clearInterval(iv);
      }, 200);
    } else if (act === '偏好设置' || act === 'pref') {
      closeMine();
      var s = doc.getElementById('ycPopSetBtn');
      if (s) s.click();
    } else if (act === 'sync') {
      closeMine();
      var c = doc.getElementById('ycChipAcc');
      if (c) c.click();
    } else if (act === 'plan') {
      closeMine();
      var p = doc.getElementById('ycPlanTopBtn');
      if (p) p.click();
    } else if (act === 'logout') {
      /* v17 配套：与 yc-account.js 退出登录同款清理（含 v16 Cookie 兜底副本），
         修复安卓「退出后一刷新老账号原样回来、换号切不过去」 */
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
  });

  /* ---------- 原底栏激活态同步 + 全屏视图检测 ---------- */
  function setTab(k) {
    for (var key in tabBtns) tabBtns[key].classList.toggle('on', key === k);
  }
  function syncActiveFromOriginal() {
    if (PAGE === 'videos') { setTab('video'); return; }
    if (mineOpen) return;
    var btns = doc.querySelectorAll('.yc-tabbar button');
    var k = 'study'; /* 默认刷题（首页=练习） */
    for (var i = 0; i < btns.length; i++) {
      var tx = btns[i].textContent, on = btns[i].classList.contains('on');
      if (!on) continue;
      if (tx.indexOf('错题本') > -1) k = 'wrong';
      else if (tx.indexOf('练习') > -1) k = 'study';
      else if (tx.indexOf('资料') > -1) k = 'study';
      else if (tx.indexOf('卷子') > -1) k = 'study';
      else if (tx.indexOf('收藏') > -1) k = 'study';
    }
    setTab(k);
  }
  function observeOriginalBar() {
    var ob = doc.querySelector('.yc-tabbar');
    if (ob && window.MutationObserver) {
      new MutationObserver(syncActiveFromOriginal).observe(ob, { subtree: true, attributes: true, attributeFilter: ['class'] });
      return true;
    }
    return false;
  }
  if (!observeOriginalBar()) {
    if (PAGE === 'videos') { setTab('video'); }
    else tabBtn('练习', function () { observeOriginalBar(); syncActiveFromOriginal(); });
  }

  /* React 移除原底栏（答题/选岗/申论全屏视图）→ 隐藏新底栏并收起我的页
     视频页本无原底栏，跳过该判定，新底栏常驻 */
  var hadBar = PAGE === 'videos';
  setInterval(function () {
    if (PAGE === 'videos') return;
    var has = !!doc.querySelector('.yc-tabbar');
    if (has !== hadBar) {
      hadBar = has;
      doc.body.classList.toggle('yc4-nobar', !has);
      if (!has) closeMine();
      else syncActiveFromOriginal();
    }
  }, 400);

  /* ---------- 激活四Tab层 ---------- */
  doc.body.classList.add('yc4-on');
  if (PAGE === 'videos') doc.body.classList.add('yc4-videos');

  /* ---------- ?goto=mine 深链（含 videos 页回跳标记） ---------- */
  (function gotoMine() {
    var want = false;
    try {
      if (/[?&]goto=mine/.test(location.search)) {
        want = true;
        try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
      } else if (sessionStorage.getItem('yc4-goto-mine') === '1') {
        want = true;
      }
      sessionStorage.removeItem('yc4-goto-mine');
    } catch (e) {}
    if (want && PAGE === 'app') {
      var n = 0, iv = setInterval(function () {
        n++;
        if (doc.querySelector('.yc-tabbar')) { clearInterval(iv); openMine(); return; }
        if (n > 150) clearInterval(iv);
      }, 200);
    }
  })();

  /* ---------- 图片加载失败兜底：yc4- 容器内破图隐藏留占位 ---------- */
  doc.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.closest && t.closest('.yc4-bar, .yc4-mine')) {
      t.style.visibility = 'hidden';
      t.setAttribute('data-yc4-broken', '1');
    }
  }, true);
})();
