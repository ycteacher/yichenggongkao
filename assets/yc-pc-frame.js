/* ============================================================
   亿成公考 · PC 全域宽屏化导航 v8（2026-12-22）
   - 仅 ≥1024px 渲染 60px PC 导航条 + 220px 常驻侧边栏；
     <1024px 零改动零回归
   - 与 index.html PC SPA v5 同一套路由（hash 深链直达）
   - v3：①被 iframe 嵌套时不再重复注入导航（修复双导航条 bug）
         ②内嵌页同步主壳主题（ycgk.theme：护眼/深色全页真生效，
           白底/深字整页翻色，动态渲染内容同样覆盖）
   - v5：①NAV 改三元组（名称/hash路由/独立页地址），单一来源
         ②index.html SPA：同一套导航菜单并入站内顶栏（.yc-topbar），
           hash 路由点击不再整页刷新，hashchange 自动高亮当前项；
           顶栏菜单样式由本文件注入（不加载 yc-pc-frame.css，避免
           宽屏样式层误伤 SPA 布局），全站导航条目永远一致
   - v7（12-22站长令「所有功能页侧边栏都不能消失」）：
         独立功能页 ≥1024px 渲染常驻左侧栏（SB_DATA 与 index.html
         同源四组：题库练习/学习工具/申论/数据），hash 项跳
         index.html#/路由，独立页项直达；当前页高亮；
         index.html SPA 自带侧栏不重复注入；iframe 内不注入
   - v8（12-22站长令「恢复之前的方式，多加一个积分商城就可以了，
         不要自己创新」）：①NAV 删掉错题本/速算训练/学习报告三项
         （侧栏 SB_DATA 不动，这三项仍可从侧栏进）；②index.html
         SPA 顶栏不再整栏替换——恢复原始六项（主页/AI聊天/行测/
         申论/职测/综应），bootIndex 只在末尾追加「积分商城」一个
         按钮（button+location.href，base.js 拦截 <a> 点击）；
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
    ['模考大赛', null, './mokao.html'],
    ['积分商城', null, './jifen.html'],
    ['记忆游戏', null, './youxi.html'],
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

  /* ---------- 常驻侧边栏（v7）：与 index.html SB_DATA 同源四组 ---------- */
  /* r = index.html SPA hash 路由；u = 独立页地址。改侧栏条目请同步 index.html 的 SB_DATA */
  var SB_DATA = [
    { t: '题库练习', items: [
      { r: 'special', ic: '🎯', t: '行测/职测专项练习' },
      { r: 'qbank', ic: '✏️', t: '行测/职测题库' },
      { r: 'wrong', ic: '📕', t: '错题集' },
      { r: 'fav', ic: '⭐', t: '收藏' },
      { r: 'notes', ic: '📝', t: '题目笔记' }
    ] },
    { t: '学习工具', items: [
      { r: 'common', ic: '💡', t: '常识知识' },
      { u: './zhishi-moxie.html', ic: '🧠', t: '知识默写' },
      { r: 'news', ic: '📰', t: '今日时政' },
      { r: 'calc', ic: '⚡', t: '速算训练' },
      { r: 'assess', ic: '🎓', t: '水平测试' },
      { r: 'knowledge', ic: '🧩', t: '知识拆解' },
      { u: './tuiliu-3d.html', ic: '🧊', t: '图推3D练习' },
      { r: 'idiom', ic: '📚', t: '成语积累' },
      { u: './suishang-listen.html', ic: '🎧', t: '通勤必听' },
      { u: './ai-review.html', ic: '🖖', t: 'AI批改记录' },
      { u: './renwu.html', ic: '📖', t: '公考人物志' },
      { r: 'plan', ic: '🗓️', t: '学习计划' },
      { r: 'ai-chat', ic: '🤖', t: 'AI聊天' },
      { u: './youxi.html', ic: '🎮', t: '记忆游戏' },
      { u: './interview.html', ic: '🎤', t: '面试专区' }
    ] },
    { t: '申论', items: [
      { u: './shenlun-words.html', ic: '📖', t: '申论规范词' },
      { u: './shenlun-fanwen.html', ic: '📜', t: '申论范文' },
      { u: './shenlun-jbg.html', ic: '🖋️', t: '申论基本功' },
      { u: './shenlun-gongwen.html', ic: '📋', t: '申论公文格式' },
      { r: 'shenlun', ic: '📄', t: '申论题库' },
      { r: 'shenlun-special', ic: '✍️', t: '申论专项' }
    ] },
    { t: '数据', items: [
      { r: 'report', ic: '📊', t: '学习报告' },
      { r: 'rank', ic: '🏆', t: '我的段位' },
      { u: './jifen.html', ic: '💰', t: '积分商城' },
      { r: 'me', ic: '👤', t: '个人中心' },
      { r: 'experience', ic: '🎖️', t: '体验馆计划' }
    ] }
  ];

  function buildSidebar() {
    if (document.getElementById('yc-sb2')) return;
    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    var sb = document.createElement('nav');
    sb.id = 'yc-sb2';
    var html = '';
    for (var g = 0; g < SB_DATA.length; g++) {
      html += '<div class="yc-sb2-g">' + SB_DATA[g].t + '</div>';
      for (var i = 0; i < SB_DATA[g].items.length; i++) {
        var it = SB_DATA[g].items[i];
        var href = it.u || ('./index.html#/' + it.r);
        var on = '';
        if (it.u) {
          var upage = it.u.split('/').pop().toLowerCase();
          if (upage === page) on = ' on';
        }
        html += '<a class="yc-sb2-i' + on + '" href="' + href + '"><span class="ic">' + it.ic + '</span><span>' + it.t + '</span></a>';
      }
    }
    sb.innerHTML = html;
    document.body.insertBefore(sb, document.body.firstChild);
  }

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
    /* v7：常驻侧边栏（index.html SPA 自带，不在此注入） */
    buildSidebar();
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

  /* ---------- index.html SPA：顶栏恢复原始六项，仅追加积分商城 ---------- */
  /* v8 站长令：不再整栏替换 SPA 顶栏（v6 的统一导航被站长否了）。
     原始顶栏是 index.html 内联的六个 .yc-nav-a 按钮（主页/AI聊天/
     行测/申论/职测/综应，data-chip/data-u 委托点击），一律不碰；
     只在末尾追加「积分商城」一个按钮（button+location.href，
     index.html 的 base.js 会拦截 <a> 点击，不能用 <a>）。 */
  function bootIndex() {
    var tryInject = function () {
      var nav = document.querySelector('.yc-hd .yc-nav') || document.querySelector('.yc-topbar');
      if (!nav) return false;
      var done = true;
      /* 积分商城按钮（12-22站长令） */
      if (nav.getAttribute('data-yc-jifen') !== '1') {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'yc-nav-a';
        b.textContent = '积分商城';
        b.setAttribute('data-href', './jifen.html');
        b.addEventListener('click', function () {
          location.href = this.getAttribute('data-href');
        });
        nav.appendChild(b);
        nav.setAttribute('data-yc-jifen', '1');
      }
      /* 记忆游戏按钮（12-22站长令：益智小游戏合集统称记忆游戏，挂工具栏） */
      if (nav.getAttribute('data-yc-youxi') !== '1') {
        var y = document.createElement('button');
        y.type = 'button';
        y.className = 'yc-nav-a';
        y.textContent = '记忆游戏';
        y.setAttribute('data-href', './youxi.html');
        y.addEventListener('click', function () {
          location.href = this.getAttribute('data-href');
        });
        nav.appendChild(y);
        nav.setAttribute('data-yc-youxi', '1');
      }
      return done;
    };
    if (tryInject()) return;
    var n = 0;
    var timer = setInterval(function () { if (tryInject() || ++n > 40) clearInterval(timer); }, 150);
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
