/* ============================================================
   亿成公考 · PC 全域宽屏化导航 v13（2026-12-24）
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
   - v10（12-22站长令）：学习工具组首项加「网站玩转」入口（./guide-tour.html），SPA 与独立页侧栏同步
   - v11（12-23站长令）：「网站玩转」入口下线（站长反馈影响使用，整功能移除），学习工具组恢复原状
   - v9（12-22站长令）：①NAV 删掉「积分商城」「记忆游戏」两项
         （独立页 jifen.html / youxi.html 仍可直达，侧栏 SB_DATA 不动）；
         ②bootIndex 不再往 index 顶栏注入这两个按钮，SPA 顶栏恢复
         原始六项，不再有任何注入；
   - v12（12-24站长令「侧栏乱跳/没有逻辑/高亮颜色不统一」整改）：
         ①SB_DATA 与 index.html 逐条核对同步——学习工具组补「记忆游戏」
         （youxi.html，SPA 侧栏此前漏配）、积分商城图标统一为🪙；
         ②侧栏/顶栏高亮色由红(#a40d24)统一为主站绿(#15803D/#EAF4EC)，
           样式改在 yc-pc-frame.css（v3），深色/护眼主题补 .on 配色；
   - v13（12-24站长令「一会儿白色一会儿黄色」根治）：主题扫描染色
         sweepTheme 支持切回默认主题时恢复原样（此前只染不退，护眼↔默认
         来回切就白黄互换残留）；动态内容染色防抖 300ms→50ms 减闪变；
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
    /* 12-24站长令：原「模考大赛」导航撤下（模考已结束整站隐藏），页面文件保留随时可恢复 */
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

  /* v13（12-24站长令「一会儿白一会儿黄」根治）：
     ①主题切回默认时，恢复 sweepTheme 染过的内联样式（此前只染不退，
       护眼→默认切换后页面残留黄底，来回切就白黄互换）；
     ②动态内容染色防抖 300ms→50ms，减轻「先白后黄」闪变；
     ③eye/dark 染色逻辑不变 */
  function sweepTheme(t) {
    if (!document.body) return;
    var isEye = t === 'eye';
    var isDark = t === 'dark';
    var surface = isEye ? '#F4FAF2' : '#1d2025';
    var els = document.body.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!t) {
        /* 回退默认主题：清掉之前染上的内联背景/字色 */
        if (el.__ycThemed) {
          el.style.backgroundColor = '';
          el.style.color = '';
          try { delete el.__ycThemed; } catch (e) { el.__ycThemed = false; }
        }
        continue;
      }
      if (el.__ycThemed) continue;
      el.__ycThemed = true;
      var cs;
      try { cs = getComputedStyle(el); } catch (e) { continue; }
      var bg = cs.backgroundColor;
      if (bg === 'rgb(255, 255, 255)' || bg === 'rgba(255, 255, 255, 1)') {
        el.style.backgroundColor = surface;
      }
      if (isDark) {
        var m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(cs.color);
        if (m && +m[1] < 70 && +m[2] < 70 && +m[3] < 70) el.style.color = '#e5e7eb';
      }
    }
  }

  function applyTheme() {
    var t = currentTheme();
    var root = document.documentElement;
    if (!t) {
      root.removeAttribute('data-theme');
      sweepTheme(''); /* v13：切回默认主题时清掉染过的内联样式，不再残留黄底 */
      return;
    }
    if (root.getAttribute('data-theme') === t) return;
    root.setAttribute('data-theme', t);
    if (!document.getElementById('yc-theme-inner')) {
      var st = document.createElement('style');
      st.id = 'yc-theme-inner';
      st.textContent = THEME_CSS;
      document.head.appendChild(st);
    }
    sweepTheme(t);
    /* 动态渲染的内容（视频卡片、列表等）也覆盖；v13：防抖 300ms→50ms 减轻先白后黄闪变 */
    if (!applyTheme._obs) {
      applyTheme._obs = true;
      var pending = null;
      var mo = new MutationObserver(function () {
        if (pending) return;
        pending = setTimeout(function () { pending = null; sweepTheme(currentTheme()); }, 50);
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
      { u: './jifen.html', ic: '🪙', t: '积分商城' },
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

  /* ---------- index.html SPA：顶栏保持原始六项，不再注入额外按钮 ---------- */
  /* v9 站长令：删掉 v8 往 index 顶栏追加的「积分商城」「记忆游戏」两个
     注入按钮（v8 的 bootIndex 注入逻辑整体移除）；SPA 顶栏恢复
     index.html 内联的六个 .yc-nav-a 按钮（主页/AI聊天/行测/申论/
     职测/综应），一律不碰。侧栏 SB_DATA 不动。 */
  function bootIndex() {
    /* v9：无注入动作，保留空实现避免外部调用报错 */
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
