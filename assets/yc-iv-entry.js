/* ============================================================
   亿成公考 · PC端「AI面试官」入口 v1（2026-12-15 站长令：网页版适配）
   仅 ≥1024px 渲染（PC 网页版），手机/平板走 yc-mobile-ui.js 原入口，零影响。
   独立文件零侵入：不改任何现有逻辑，只在 PC 端加一颗悬浮入口。
   ============================================================ */
(function () {
  'use strict';
  if (window.__YC_IV_ENTRY__) return;
  window.__YC_IV_ENTRY__ = true;
  function init() {
    if (window.innerWidth < 1024) return;            /* 仅 PC 网页版 */
    if (document.getElementById('yc-iv-entry')) return;
    var b = document.createElement('button');
    b.id = 'yc-iv-entry';
    b.type = 'button';
    b.innerHTML = '🎤 <span>AI面试官</span>';
    b.title = 'AI公考面试官 · 结构化面试开口陪练';
    b.style.cssText = 'position:fixed;right:26px;bottom:112px;z-index:1079;display:flex;align-items:center;gap:8px;'
      + 'padding:11px 20px;border:none;border-radius:26px;color:#fff;font-size:14px;font-weight:600;letter-spacing:.5px;'
      + 'cursor:pointer;font-family:inherit;background:linear-gradient(135deg,#7C3AED,#4F46E5);'
      + 'box-shadow:0 6px 20px rgba(79,70,229,.35);transition:transform .12s';
    b.addEventListener('mouseenter', function(){ b.style.transform='scale(1.05)'; });
    b.addEventListener('mouseleave', function(){ b.style.transform='scale(1)'; });
    b.addEventListener('click', function () { location.href = './interview.html'; });
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
})();
