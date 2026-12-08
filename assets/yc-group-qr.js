/* yc-group-qr.js v7: 2026-12-09 站长指示「群二维码取消，挂一行『更多资讯关注微信公众号』就行」——
   全站群二维码入口全部下线：首页悬浮小卡、个人中心横幅、错题本/收藏/结果页卡片、
   专项催更卡、独立资料页底部卡、全屏弹层全部移除，不再展示任何群码图片。
   仅保留两处纯文字一行提示（无二维码、无按钮、不可点）：
     - 个人中心（学习账号面板）顶部：更多资讯关注微信公众号
     - 独立资料页（materials/pdf/videos，window.__YC_GQR_PAGE 标记）底部：更多资讯关注微信公众号
   v6: 2026-12-02 自动弹窗彻底移除，群码只保留常驻小卡/内嵌入口
   v4: 「亿成公考应用内测群」二维码投放组件（历史） */
(function(){
  if (window.YCGroupQR) return;

  var LINE_TEXT = '更多资讯关注微信公众号';

  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function q(sel){ return document.querySelector(sel); }
  function byId(id){ return document.getElementById(id); }
  function removeIf(id){ var o = byId(id); if (o && o.parentNode) o.parentNode.removeChild(o); }

  function makeLine(margin){
    var d = document.createElement('div');
    d.setAttribute('data-yc-gqr-line', '1');
    d.style.cssText = 'text-align:center;font-size:12px;color:#B3AC9E;letter-spacing:.5px;font-family:inherit;' + (margin || '');
    d.textContent = LINE_TEXT;
    return d;
  }

  /* ---------- 个人中心（学习账号面板）顶部一行 ---------- */
  function mountProfile(){
    var panel = q('.yc-sync-ov.on .yc-sync-card');
    if (!panel) { removeIf('yc-gqr-profile'); return; }
    if (byId('yc-gqr-profile') && byId('yc-gqr-profile').parentNode === panel) return;
    removeIf('yc-gqr-profile');
    var line = makeLine('margin-bottom:10px;');
    line.id = 'yc-gqr-profile';
    panel.insertBefore(line, panel.firstChild);
  }

  /* ---------- 独立资料页底部一行 ---------- */
  function mountStandalone(){
    if (!window.__YC_GQR_PAGE) return;
    if (byId('yc-gqr-s5')) return;
    var wrap = document.createElement('div');
    wrap.id = 'yc-gqr-s5';
    wrap.style.cssText = 'max-width:820px;margin:8px auto 24px;padding:0 16px;font-family:inherit';
    wrap.appendChild(makeLine(''));
    document.body.appendChild(wrap);
  }

  /* ---------- 历史点位清理：旧版本残留的群码卡片/悬浮窗一律移除 ---------- */
  function cleanup(){
    ['yc-gqr-home','yc-gqr-s0-topic','yc-gqr-s0-empty','yc-gqr-s0-blank','yc-gqr-s1','yc-gqr-s3','yc-gqr-s4'].forEach(removeIf);
    var cards = document.querySelectorAll('[data-yc-gqr-card],[data-yc-gqr-entry],[data-yc-gqr-popup]');
    for (var i = 0; i < cards.length; i++) {
      var n = cards[i];
      if (n.parentNode) n.parentNode.removeChild(n);
    }
  }

  var tickPending = false;
  function tick(){
    tickPending = false;
    if (!document.body) return;
    cleanup();
    mountProfile();
    if (window.__YC_GQR_PAGE) mountStandalone();
  }
  function scheduleTick(){
    if (tickPending) return;
    tickPending = true;
    setTimeout(tick, 220);
  }

  function start(){
    var mo = null;
    try {
      mo = new MutationObserver(scheduleTick);
      mo.observe(document.body, { childList: true, subtree: true });
    } catch(e) {}
    setInterval(scheduleTick, 1500); /* 兜底轮询，防观察器漏事件 */
    scheduleTick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  /* ---------- 对外 API：兼容旧签名，全部空操作 ---------- */
  window.YCGroupQR = {
    mount: function(){},
    mountCard: function(){},
    popup: function(){},
    autoPopup: function(){ return false; },
    config: { group_name: '', img_url: '', fallback_text: LINE_TEXT }
  };
})();
