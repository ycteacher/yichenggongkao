/* ============================================================
   亿成公考 · PC 全域宽屏化导航 v1（2026-12-10 综合定稿令）
   - 仅 ≥1024px 渲染 60px PC 导航条；<1024px 零改动零回归
   - 与 index.html PC SPA v5 同一套路由（hash 深链直达）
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
    ['速算训练', './index.html#/calc'],
    ['学习报告', './index.html#/report'],
    ['个人中心', './index.html#/me']
  ];

  function boot() {
    if (document.getElementById('yc-pcnav')) return;
    if (window.matchMedia && !window.matchMedia('(min-width:1024px)').matches) return; /* 手机/平板零改动 */
    if (!document.body) return;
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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  /* 窗口从窄拉宽时补渲染（导航条样式由 CSS 媒体查询控制，窄屏自动隐藏） */
  window.addEventListener('resize', function () {
    if (window.innerWidth >= 1024) boot();
  });
})();
