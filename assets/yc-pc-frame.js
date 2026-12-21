/* ============================================================
   亿成公考 · PC 全域宽屏化导航 v5（2026-12-22）
   - 仅 ≥1024px 渲染 60px PC 导航条；<1024px 零改动零回归
   - 与 index.html PC SPA v5 同一套路由（hash 深链直达）
   - v3：①被 iframe 嵌套时不再重复注入导航（修复双导航条 bug）
         ②内嵌页同步主壳主题（ycgk.theme：护眼/深色全页真生效，
           白底/深字整页翻色，动态渲染内容同样覆盖）
   - v5：①NAV 改三元组（名称/hash路由/独立页地址），单一来源
         ②index.html SPA：同一套导航菜单并入站内顶栏（.yc-topbar），
           hash 路由点击不再整页刷新，hashchange 自动高亮当前项；
           顶栏菜单样式由本文件注入（不加载 yc-pc-frame.css，避免
           宽屏样式层误伤 SPA 布局），全站导航条目永远一致
   - 零外链依赖
   ============================================================ */
(function () {
  'use strict';
  /* [名称, SPA hash 路由, 独立页地址]：独立页优先 */
  var NAV = [
    ['首页', '#/home'],
    ['题库刷题', '#/qbank'],
    ['申论学习', '#/shenlun'],
    ['专项练习', '#/special'],
    ['错题本', '#/wrong'],
    ['模考大赛', null, './mokao.html'],
    ['积分商城', null, './jifen.html'],
    ['速算训练', '#/calc'],
    ['学习报告', '#/report'],
    ['个人中心', '#/me']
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
    if (document.getElementById('yc-pcnav') || document.getElementById('yc-pcnav-menu')) return;
    if (window.matchMedia && !window.matchMedia('(min-width:1024px)').matches) return; /* 手机/平板零改动 */
    if (!document.body) return;
    /* 被 iframe 嵌套时不注入导航：外层壳已有同一条，避免双导航叠影 */
    try { if (window.self !== window.top) return; } catch (e) { return; }
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var isMokao = page === 'mokao.html';
    if (page === 'index.html') { bootIndex(); return; }
    document.body.classList.add('yc-pc-on');
    if (isMokao) document.body.classList.add('yc-pc-mokao');
    var html = '<div class="yc-pcnav-in"><a class="yc-logo" href="./index.html#/home">亿成公考</a>';
    for (var i = 0; i < NAV.length; i++) {
      var href = NAV[i][2] || ('./index.html' + NAV[i][1]);
      var on = (isMokao && NAV[i][2] === './mokao.html');
      html += '<a class="yc-nav-it' + (on ? ' on' : '') + '" href="' + href + '">' + NAV[i][0] + '</a>';
    }
    html += '</div>';
    var nav = document.createElement('nav');
    nav.id = 'yc-pcnav';
    nav.innerHTML = html;
    document.body.insertBefore(nav, document.body.firstChild);
  }

  /* ---------- index.html SPA：同一套导航并入站内顶栏 ---------- */
  var INDEX_CSS = ''
    + '.yc-topbar .yc-pcnav-menu{display:flex;align-items:center;gap:2px;flex:1 1 auto;min-width:0;margin:0 10px;overflow-x:auto;scrollbar-width:none}'
    + '.yc-topbar .yc-pcnav-menu::-webkit-scrollbar{display:none}'
    + '.yc-topbar .yc-pcnav-menu a.yc-nav-it{font-size:15px;color:#5b4a3f;padding:7px 12px;border-radius:9px;text-decoration:none;white-space:nowrap;transition:background .15s,color .15s}'
    + '.yc-topbar .yc-pcnav-menu a.yc-nav-it:hover{background:#faf1ea;color:#a40d24}'
    + '.yc-topbar .yc-pcnav-menu a.yc-nav-it.on{background:#a40d24;color:#fff;font-weight:700}'
    + 'html[data-theme="dark"] .yc-topbar .yc-pcnav-menu a.yc-nav-it{color:#b8bec9}'
    + 'html[data-theme="dark"] .yc-topbar .yc-pcnav-menu a.yc-nav-it:hover{background:#2a2d33;color:#e8b4ae}'
    + 'html[data-theme="dark"] .yc-topbar .yc-pcnav-menu a.yc-nav-it.on{background:#a40d24;color:#fff}'
    + 'html[data-theme="eye"] .yc-topbar .yc-pcnav-menu a.yc-nav-it{color:#41573f}'
    + 'html[data-theme="eye"] .yc-topbar .yc-pcnav-menu a.yc-nav-it:hover{background:#e2efdd;color:#a40d24}';

  function setActiveIndex() {
    var menu = document.getElementById('yc-pcnav-menu');
    if (!menu) return;
    var h = (location.hash || '#/home').toLowerCase();
    var links = menu.querySelectorAll('a.yc-nav-it');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href') || '';
      links[i].className = 'yc-nav-it' + (href === h ? ' on' : '');
    }
  }

  function bootIndex() {
    var tryInject = function () {
      var bar = document.querySelector('.yc-topbar');
      if (!bar || bar.querySelector('.yc-pcnav-menu')) return !!bar;
      if (!document.getElementById('yc-index-nav-css')) {
        var st = document.createElement('style');
        st.id = 'yc-index-nav-css';
        st.textContent = INDEX_CSS;
        document.head.appendChild(st);
      }
      var menu = document.createElement('div');
      menu.className = 'yc-pcnav-menu';
      menu.id = 'yc-pcnav-menu';
      for (var i = 0; i < NAV.length; i++) {
        var a = document.createElement('a');
        a.className = 'yc-nav-it';
        a.textContent = NAV[i][0];
        a.href = NAV[i][2] || NAV[i][1];
        menu.appendChild(a);
      }
      var brand = bar.querySelector('.yc-brand');
      var actions = bar.querySelector('.yc-top-actions');
      if (brand && brand.nextSibling) bar.insertBefore(menu, brand.nextSibling);
      else if (actions) bar.insertBefore(menu, actions);
      else bar.appendChild(menu);
      setActiveIndex();
      return true;
    };
    if (tryInject()) return;
    var n = 0;
    var timer = setInterval(function () { if (tryInject() || ++n > 40) clearInterval(timer); }, 150);
  }

  window.addEventListener('hashchange', function () {
    if (document.getElementById('yc-pcnav-menu')) setActiveIndex();
  });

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
