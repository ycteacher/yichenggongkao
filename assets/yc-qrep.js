/* 一键报错 v2（2026-12-21 站长令）：题目右上角报错按钮，可附截图；报错直达站长，修复后弹窗回告。
   零侵入：MutationObserver 监听题卡 DOM 自动挂按钮，兼容 .yc-qcard（主站刷题）与 .qcard（河南专卷）。
   数据契约：POST https://api.ycgongkao.top/api/pub/qreport {uid,qid,mod,cat,note,page,qp,img?}
   截图：前端 canvas 压缩（长边900px JPEG），base64 随报错提交，服务器落盘。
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
    '.yc-qrep-btn{position:absolute;top:6px;right:6px;z-index:5;border:1px solid #E5E1D8;background:rgba(251,249,244,.95);color:#8A8378;font-size:11px;line-height:1;padding:5px 9px;border-radius:999px;cursor:pointer;-webkit-tap-highlight-color:transparent;box-shadow:0 1px 4px rgba(0,0,0,.06)}' +
    '.yc-qrep-btn:hover{color:#B91C1C;border-color:#DC2626;background:#FDEBEB}' +
    '.yc-qcard,.qcard{position:relative}' +
    '.yc-qcard>.yc-q-prompt,.qcard>.qp{padding-right:64px}' +
    '#yc-qrep-mask{position:fixed;inset:0;z-index:2147483645;background:rgba(20,20,24,.55);display:flex;align-items:center;justify-content:center;padding:18px;box-sizing:border-box}' +
    '#yc-qrep-box{background:#fff;border-radius:16px;max-width:380px;width:100%;max-height:86vh;overflow-y:auto;padding:18px 16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font-family:inherit;box-sizing:border-box}' +
    '#yc-qrep-box .t{font-size:15px;font-weight:800;color:#202020;margin-bottom:12px}' +
    '#yc-qrep-box .cats{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}' +
    '#yc-qrep-box .cats button{font-size:13px;padding:8px 14px;border-radius:999px;border:1.5px solid #E5E1D8;background:#FBF9F4;color:#4A463F;cursor:pointer}' +
    '#yc-qrep-box .cats button.on{border-color:#DC2626;background:#FDEBEB;color:#B91C1C;font-weight:700}' +
    '#yc-qrep-box textarea{width:100%;min-height:64px;border:1.5px solid #E5E1D8;border-radius:10px;background:#FBF9F4;padding:8px 10px;font-size:13px;font-family:inherit;color:#202020;resize:vertical;box-sizing:border-box}' +
    '#yc-qrep-box textarea:focus{outline:none;border-color:#DC2626}' +
    '#yc-qrep-box .imgrow{display:flex;align-items:center;gap:10px;margin-top:10px}' +
    '#yc-qrep-box .imgadd{font-size:12px;padding:7px 12px;border-radius:999px;border:1.5px dashed #C9C3B7;background:#FBF9F4;color:#6B655B;cursor:pointer}' +
    '#yc-qrep-box .imgprev{position:relative;display:none}' +
    '#yc-qrep-box .imgprev img{width:64px;height:64px;object-fit:cover;border-radius:8px;border:1px solid #E5E1D8;display:block}' +
    '#yc-qrep-box .imgprev .rm{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;background:#DC2626;color:#fff;border:none;font-size:12px;line-height:20px;padding:0;cursor:pointer;text-align:center}' +
    '#yc-qrep-box .act{display:flex;gap:10px;margin-top:14px;justify-content:flex-end}' +
    '#yc-qrep-box .act button{font-size:14px;padding:9px 18px;border-radius:10px;border:none;cursor:pointer}' +
    '#yc-qrep-box .act .x{background:#F1EDE4;color:#4A463F}' +
    '#yc-qrep-box .act .ok{background:linear-gradient(135deg,#DC2626,#B91C1C);color:#fff;font-weight:800}' +
    '#yc-qrep-box .act .ok:disabled{opacity:.55}' +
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

  /* ---------- 截图压缩 ---------- */
  function compress(file, cb) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var MAX = 900, w = img.naturalWidth, h = img.naturalHeight, sc = Math.min(1, MAX / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.72));
        } catch (e) { cb(reader.result); }
      };
      img.onerror = function () { cb(null); };
      img.src = reader.result;
    };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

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
      '<div class="imgrow"><button type="button" class="imgadd">📷 附截图（可选）</button><span class="imgprev"><img alt="截图预览"><button type="button" class="rm">×</button></span></div>' +
      '<input type="file" accept="image/*" style="display:none">' +
      '<div class="act"><button type="button" class="x">取消</button><button type="button" class="ok">提交报错</button></div>' +
      '<div class="hint">报错直达站长，附截图定位更快；修好后进站会弹窗告诉你</div>';
    mask.appendChild(box);
    var sel = 0, imgData = null; /* 2026-12-21站长令：默认选中「题目有问题」，杜绝未选类型时按钮无反应 */
    var fileInput = box.querySelector('input[type=file]');
    var prevWrap = box.querySelector('.imgprev'), prevImg = box.querySelector('.imgprev img');
    Array.prototype.forEach.call(box.querySelectorAll('.cats button'), function (x, xi) {
      if (xi === 0) x.classList.add('on'); /* 默认选中第一项 */
      x.addEventListener('click', function () {
        sel = +x.getAttribute('data-i');
        Array.prototype.forEach.call(box.querySelectorAll('.cats button'), function (y) { y.classList.remove('on'); });
        x.classList.add('on');
      });
    });
    box.querySelector('.imgadd').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) return;
      compress(f, function (data) {
        if (!data) { alert('这张图读不出来，换一张试试'); return; }
        imgData = data; prevImg.src = data; prevWrap.style.display = 'inline-block';
      });
      fileInput.value = '';
    });
    box.querySelector('.rm').addEventListener('click', function () { imgData = null; prevWrap.style.display = 'none'; });
    box.querySelector('.x').addEventListener('click', function () { mask.remove(); });
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.remove(); });
    box.querySelector('.ok').addEventListener('click', function () {
      if (sel < 0) { alert('先选一个报错类型'); return; }
      var okBtn = box.querySelector('.ok');
      okBtn.disabled = true; okBtn.textContent = '提交中…';
      var note = '';
      try { note = box.querySelector('textarea').value.slice(0, 300); } catch (e) {}
      var payload = { uid: uid(), qid: qid, mod: mod, cat: sel, note: note, page: location.hash.slice(0, 120), qp: qp, t: Date.now() };
      var sendIt = function () {
        fetch(API, { method: 'POST', body: JSON.stringify(payload), keepalive: true }).catch(function () {});
        /* 2026-12-21站长令：成功回告改弹窗内提示，不再依赖 alert（浏览器拦截对话框时按钮会像死的一样） */
        box.innerHTML = '<div style="padding:26px 8px;text-align:center"><div style="font-size:34px;line-height:1">✅</div><div style="font-size:15px;font-weight:800;color:#15803D;margin-top:10px">报错已提交</div><div style="font-size:12.5px;color:#8A8378;margin-top:6px;line-height:1.7">站长会尽快处理<br>修好后进站会弹窗告诉你</div></div>';
        setTimeout(function () { mask.remove(); }, 2200);
      };
      if (imgData) payload.img = imgData;
      sendIt();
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
