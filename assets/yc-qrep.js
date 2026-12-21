/* 一键报错 v1（2026-12-21 站长令）：全站题目右上角报错按钮，报错直达站长；修复后站内弹窗回告。
   零侵入：MutationObserver 监听题卡 DOM 自动挂按钮，兼容 .yc-qcard（主站刷题）与 .qcard（河南专卷）。
   数据契约：POST https://api.ycgongkao.top/api/pub/qreport {uid,qid,mod,cat,note,page,qp}
   修复通知：GET /api/pub/qreport/notice?uid= 拉取即已读。 */
(function () {
  'use strict';
  if (window.__ycQRep) return;
  window.__ycQRep = true;

  var API = 'https://api.ycgongkao.top/api/pub/qreport';
  var CATS = ['题目有问题', '跳转有问题', '其他问题'];

  /* ---------- 样式 ---------- */
  var css = document.createElement('style');
  css.textContent =
    '.yc-qrep-btn{position:absolute;top:8px;right:8px;z-index:5;border:1px solid #E5E1D8;background:rgba(251,249,244,.92);color:#8A8378;font-size:11px;line-height:1;padding:5px 9px;border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.yc-qrep-btn:hover{color:#B91C1C;border-color:#DC2626;background:#FDEBEB}' +
    '.yc-qcard,.qcard{position:relative}' +
    '#yc-qrep-mask{position:fixed;inset:0;z-index:2147483645;background:rgba(20,20,24,.55);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}' +
    '#yc-qrep-box{background:#fff;border-radius:16px;max-width:360px;width:100%;padding:18px 16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:inherit;box-sizing:border-box}' +
    '#yc-qrep-box .t{font-size:15px;font-weight:800;color:#202020;margin-bottom:12px}' +
    '#yc-qrep-box .cats{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
    '#yc-qrep-box .cats button{font-size:13px;padding:8px 14px;border-radius:999px;border:1.5px solid #E5E1D8;background:#FBF9F4;color:#4A463F;cursor:pointer}' +
    '#yc-qrep-box .cats button.on{border-color:#DC2626;background:#FDEBEB;color:#B91C1C;font-weight:700}' +
    '#yc-qrep-box textarea{width:100%;min-height:70px;border:1.5px solid #E5E1D8;border-radius:10px;background:#FBF9F4;padding:8px 10px;font-size:13px;font-family:inherit;color:#202020;resize:vertical;box-sizing:border-box}' +
    '#yc-qrep-box textarea:focus{outline:none;border-color:#DC2626}' +
    '#yc-qrep-box .act{display:flex;gap:10px;margin-top:12px;justify-content:flex-end}' +
    '#yc-qrep-box .act button{font-size:14px;padding:9px 18px;border-radius:10px;border:none;cursor:pointer}' +
    '#yc-qrep-box .act .x{background:#F1EDE4;color:#4A463F}' +
    '#yc-qrep-box .act .ok{background:linear-gradient(135deg,#DC2626,#B91C1C);color:#fff;font-weight:800}' +
    '#yc-qrep-box .hint{font-size:11px;color:#8A8378;margin-top:10px;line-height:1.6}';
  document.head.appendChild(css);

  /* ---------- 设备标识 ---------- */
  function uid() {
    try {
      var k = 'yicheng-gk-uid-v1', v = localStorage.getItem(k);
      if (!v) { v = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem(k, v); }
      return v;
    } catch (e) { return 'anon'; }
  }

  /* ---------- 挂按钮 ---------- */
  function promptOf(card) {
    var el = card.querySelector('.yc-q-prompt') || card.querySelector('.qp') || card.querySelector('.yc-tt-ex-q');
    return el ? el.textContent.replace(/\s+/g, ' ').slice(0, 80) : '';
  }
  function mount(card) {
    if (!card || card.__ycQRep) return;
    card.__ycQRep = 1;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'yc-qrep-btn';
    b.textContent = '⚠ 报错';
    b.setAttribute('data-qid', card.getAttribute('data-yc-qid') || card.getAttribute('data-qid') || '');
    b.setAttribute('data-mod', card.getAttribute('data-yc-mod') || '');
    card.appendChild(b);
  }
  function scan(root) {
    var list = (root || document).querySelectorAll('.yc-qcard:not([data-yc-qrep]) , .qcard:not([data-yc-qrep])');
    Array.prototype.forEach.call(list, function (c) { c.setAttribute('data-yc-qrep', '1'); mount(c); });
  }
  var mo = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) {
      var n = muts[i];
      if (n.type === 'childList') {
        for (var j = 0; j < n.addedNodes.length; j++) {
          var node = n.addedNodes[j];
          if (node.nodeType !== 1) continue;
          if (node.classList && (node.classList.contains('yc-qcard') || node.classList.contains('qcard'))) { node.setAttribute('data-yc-qrep', '1'); mount(node); }
          scan(node);
        }
      }
    }
  });

  /* ---------- 弹窗与提交 ---------- */
  function open(btn) {
    var old = document.getElementById('yc-qrep-mask'); if (old) old.remove();
    var card = btn.closest('.yc-qcard') || btn.closest('.qcard');
    var qid = btn.getAttribute('data-qid') || (card && (card.getAttribute('data-yc-qid') || card.getAttribute('data-qid'))) || '';
    var mod = btn.getAttribute('data-mod') || (card && card.getAttribute('data-yc-mod')) || '';
    var qp = card ? promptOf(card) : '';
    var mask = document.createElement('div'); mask.id = 'yc-qrep-mask';
    var box = document.createElement('div'); box.id = 'yc-qrep-box';
    box.innerHTML = '<div class="t">一键报错' + (qid ? ' · ' + qid : '') + '</div>' +
      '<div class="cats">' + CATS.map(function (c, i) { return '<button type="button" data-i="' + i + '">' + c + '</button>'; }).join('') + '</div>' +
      '<textarea placeholder="补充说明（可选）：哪里不对，写两句更好定位"></textarea>' +
      '<div class="act"><button type="button" class="x">取消</button><button type="button" class="ok">提交报错</button></div>' +
      '<div class="hint">报错直达站长，修好后进站会弹窗告诉你</div>';
    mask.appendChild(box);
    var sel = -1;
    Array.prototype.forEach.call(box.querySelectorAll('.cats button'), function (x) {
      x.addEventListener('click', function () {
        sel = +x.getAttribute('data-i');
        Array.prototype.forEach.call(box.querySelectorAll('.cats button'), function (y) { y.classList.remove('on'); });
        x.classList.add('on');
      });
    });
    box.querySelector('.x').addEventListener('click', function () { mask.remove(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    box.querySelector('.ok').addEventListener('click', function () {
      if (sel < 0) { alert('先选一个报错类型'); return; }
      var note = '';
      try { note = box.querySelector('textarea').value.slice(0, 300); } catch (e) {}
      var payload = { uid: uid(), qid: qid, mod: mod, cat: sel, note: note, page: location.hash.slice(0, 120), qp: qp, t: Date.now() };
      fetch(API, { method: 'POST', body: JSON.stringify(payload), keepalive: true }).catch(function () {});
      mask.remove();
      alert('报错已提交，站长会尽快处理；修好后进站会弹窗告诉你。');
    });
    document.body.appendChild(mask);
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.yc-qrep-btn') : null;
    if (b) { e.preventDefault(); e.stopPropagation(); open(b); }
  }, true);

  /* ---------- 修复回告 ---------- */
  function checkNotices() {
    try {
      var u = uid(); if (u === 'anon') return;
      fetch(API + '/notice?uid=' + encodeURIComponent(u)).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.ok && j.data && j.data.length) {
          var msg = j.data.map(function (n) { return '你报错的问题已处理：' + (n.msg || '已修复'); }).join('\n');
          alert(msg);
        }
      }).catch(function () {});
    } catch (e) {}
  }

  function boot() { scan(document); mo.observe(document.body, { childList: true, subtree: true }); checkNotices(); }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot); else boot();
})();
