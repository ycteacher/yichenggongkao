/* ============================================================
   亿成公考 · PC 全域宽屏化导航 v3（2026-12-22）
   - 仅 ≥1024px 渲染 60px PC 导航条；<1024px 零改动零回归
   - 与 index.html PC SPA v5 同一套路由（hash 深链直达）
   - v3：①被 iframe 嵌套时不再重复注入导航（修复双导航条 bug）
         ②内嵌页同步主壳主题（ycgk.theme：护眼/深色全页真生效，
           白底/深字整页翻色，动态渲染内容同样覆盖）
   - 零外链依赖
   ============================================================ */
(function () {
  'use strict';
  var NAV = [
    ['首页', './index.html#/home'],
    ['题库刷题', './index.html#/qbank'],
    ['申论学习', './index.html#/shenlun'],
    ['专项练习', './index.html#/special'],
    ['错题本', './index.html#/wrong'],
    ['模考大赛', './mokao.html'],
    ['积分商城', './jifen.html'],
    ['速算训练', './index.html#/calc'],
    ['学习报告', './index.html#/report'],
    ['个人中心', './index.html#/me']
  ];

  /* ---------- 主题同步：内嵌页跟随主壳的护眼/深色 ---------- */
  var THEME_CSS = ''
    + 'html[data-theme="eye"] body{background:#C9E4CB!important}'
    + 'html[data-theme="eye"] .topbar{background:rgba(214,236,216,.95)!important;border-bottom-color:#b2d4b6!important}'
    + 'html[data-theme="eye"] input:not([type="checkbox"]):not([type="radio"]),html[data-theme="eye"] textarea,html[data-theme="eye"] select{background:#F4FAF2!important;color:#1F2937!important}'
    + 'html[data-theme="dark"] body{background:#121417!important}'
    + 'html[data-theme="dark"] .topbar{background:rgba(24,26,30,.95)!important;border-bottom-color:#2a2d33!important}'
    + 'html[data-theme="dark"] input:not([type="checkbox"]):not([type="radio"]),html[data-theme="dark"] textarea,html[data-theme="dark"] select{background:#1d2025!important;color:#e5e7eb!important;border-color:#33363c!important}';

  function currentTheme() {
    try {
      var t = localStorage.getItem('ycgk.theme');
      return (t === 'eye' || t === 'dark') ? t : '';
    } catch (e) { return ''; }
  }

  function sweepTheme(t) {
    if (!document.body) return;
    var isEye = t === 'eye';
    var surface = isEye ? '#F4FAF2' : '#1d2025';
    var els = document.body.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.__ycThemed) continue;
      el.__ycThemed = true;
      var cs;
      try { cs = getComputedStyle(el); } catch (e) { continue; }
      var bg = cs.backgroundColor;
      if (bg === 'rgb(255, 255, 255)' || bg === 'rgba(255, 255, 255, 1)') {
        el.style.backgroundColor = surface;
      }
      if (!isEye) {
        var m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(cs.color);
        if (m && +m[1] < 70 && +m[2] < 70 && +m[3] < 70) el.style.color = '#e5e7eb';
      }
    }
  }

  function applyTheme() {
    var t = currentTheme();
    var root = document.documentElement;
    if (!t) { root.removeAttribute('data-theme'); return; }
    if (root.getAttribute('data-theme') === t) return;
    root.setAttribute('data-theme', t);
    if (!document.getElementById('yc-theme-inner')) {
      var st = document.createElement('style');
      st.id = 'yc-theme-inner';
      st.textContent = THEME_CSS;
      document.head.appendChild(st);
    }
    sweepTheme(t);
    /* 动态渲染的内容（视频卡片、列表等）也覆盖 */
    if (!applyTheme._obs) {
      applyTheme._obs = true;
      var pending = null;
      var mo = new MutationObserver(function () {
        if (pending) return;
        pending = setTimeout(function () { pending = null; sweepTheme(currentTheme()); }, 300);
      });
      var startObs = function () {
        if (document.body) mo.observe(document.body, { childList: true, subtree: true });
      };
      if (document.body) startObs(); else document.addEventListener('DOMContentLoaded', startObs);
    }
  }

  /* 主壳切换主题时，内嵌页自动跟随（storage 事件跨文档广播） */
  window.addEventListener('storage', function (e) {
    if (e && e.key === 'ycgk.theme') location.reload();
  });

  function boot() {
    if (document.getElementById('yc-pcnav')) return;
    if (window.matchMedia && !window.matchMedia('(min-width:1024px)').matches) return; /* 手机/平板零改动 */
    if (!document.body) return;
    /* 被 iframe 嵌套时不注入导航：外层壳已有同一条，避免双导航叠影 */
    try { if (window.self !== window.top) return; } catch (e) { return; }
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var isMokao = page === 'mokao.html';
    document.body.classList.add('yc-pc-on');
    if (isMokao) document.body.classList.add('yc-pc-mokao');
    var html = '<div class="yc-pcnav-in"><a class="yc-logo" href="./index.html#/home">亿成公考</a>';
    for (var i = 0; i < NAV.length; i++) {
      var on = (isMokao && NAV[i][1] === './mokao.html');
      html += '<a class="yc-nav-it' + (on ? ' on' : '') + '" href="' + NAV[i][1] + '">' + NAV[i][0] + '</a>';
    }
    html += '</div>';
    var nav = document.createElement('nav');
    nav.id = 'yc-pcnav';
    nav.innerHTML = html;
    document.body.insertBefore(nav, document.body.firstChild);
  }

  function start() {
    boot();
    applyTheme();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
  /* 窗口从窄拉宽时补渲染（导航条样式由 CSS 媒体查询控制，窄屏自动隐藏） */
  window.addEventListener('resize', function () {
    if (window.innerWidth >= 1024) boot();
  });
})();
