/* yc-draft.js v4 — 做题页草稿纸（双层事件隔离）
   v4：手机端彻底停用草稿纸（用户 2026-11-30 指示：手机版通通不要，平板/电脑保留）——
   触屏且屏幕短边<600px 判定为手机，脚本直接退出（不建面板、不建小圆钮）；
   平板（触屏且短边≥600px）保持默认展开，电脑端保持默认收起成小圆钮。
   v3：修复电脑端草稿纸卡住写不了字 + 长按/选中弹系统剪切粘贴蓝框（v161 提交只升了缓存参数，本文件漏改，现真实落地）：
   ① 草稿纸与画布全面禁选（user-select/-webkit-user-select/-webkit-touch-callout/outline/::selection 透明）；
   ② 草稿纸内右键/长按菜单拦截（contextmenu preventDefault）；
   ③ 展开期间整页临时禁选（html.yc-draft-lock，input/textarea 例外），收起即恢复；
   ④ 手掌防误触：单指针作画（记录 activePointerId，作画中忽略其他指针；触控笔 pen 优先接管）；
   ⑤ 电脑端加固：canvas mousedown preventDefault、dragstart 拦截、draggable=false。
   v2：手机/平板默认展开，电脑端（鼠标设备，含桌面PWA）默认收起成小圆钮，本会话手动展开/收起仍被记住。
   用户反馈：草稿画到选项会误选。方案：草稿是独立浮层，笔迹事件只落在草稿画布上，
   永远不会穿透到选项；主包选项已恢复整行可点（2026-11-27，此前「仅点ABCD徽标可选」导致点选项文字无反应）。
   - 进做题页默认展开（可收起成右侧小圆钮，本次会话记住展开/收起状态）
   - 笔 / 橡皮 / 清空；每题笔迹分开保存，切题自动切换，退出做题自动清空
   - 纯 DOM 层增强，不碰主包；加载失败不影响刷题 */
(function(){
  'use strict';
  if (window.__ycDraft) return; window.__ycDraft = true;

  /* v4：手机端彻底停用——触屏且屏幕短边<600px 判定为手机，直接退出，不建任何草稿元素 */
  function isPhone(){
    try {
      var touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      if (!touch) return false; /* 鼠标设备＝电脑，保留 */
      return Math.min(screen.width, screen.height) < 600; /* 触屏短边≥600＝平板，保留 */
    } catch(e){ return false; }
  }
  if (isPhone()) return;

  var PAD_H = 38;            /* 展开高度 vh */
  var COL = { ink:'#1F2937', red:'#B91C1C' };
  var strokes = {};          /* {questionKey: [stroke,...]} */
  var curKey = '';
  var tool = 'pen';          /* pen | eraser */
  var drawing = false, cur = null;
  var activePid = null;      /* 手掌防误触：当前作画指针 id */
  var activeType = '';       /* 当前作画指针类型（touch/mouse/pen） */
  var open = true;
  var pad = null, canvas = null, ctx = null, handle = null;

  function quizEl(){ return document.querySelector('button[data-testid="quiz-exit"]'); }
  function quizCounter(){
    var spans = document.querySelectorAll('span');
    for (var i = 0; i < spans.length; i++){
      var t = spans[i].textContent && spans[i].textContent.trim();
      if (t && /^\d+\s*\/\s*\d+$/.test(t)) return t.replace(/\s/g, '');
    }
    return null;
  }

  var style = document.createElement('style');
  style.textContent =
    '#yc-draft-pad{position:fixed;left:0;right:0;bottom:0;z-index:2147483001;height:' + PAD_H + 'vh;' +
    'background:#FFFDF7;border-top:2px solid #15803D;border-radius:18px 18px 0 0;' +
    'box-shadow:0 -8px 30px rgba(0,0,0,.18);display:none;flex-direction:column;font-family:inherit;}' +
    '#yc-draft-pad.on{display:flex;}' +
    /* v3：草稿纸整体禁选禁长按菜单，杜绝系统剪切粘贴蓝框 */
    '#yc-draft-pad,#yc-draft-pad *{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}' +
    '#yc-draft-pad *::selection{background:transparent;}' +
    '#yc-draft-head{display:flex;align-items:center;gap:8px;padding:7px 12px;border-bottom:1px dashed #E5E1D8;flex:none;}' +
    '#yc-draft-head b{font-size:13px;color:#202020;}' +
    '#yc-draft-head .yc-d-tip{font-size:11px;color:#8A8378;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
    '.yc-d-btn{border:1px solid #E5E1D8;background:#fff;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;color:#4A463F;cursor:pointer;font-family:inherit;}' +
    '.yc-d-btn.on{background:#15803D;border-color:#15803D;color:#fff;}' +
    '#yc-draft-cv{flex:1;min-height:0;width:100%;touch-action:none;cursor:crosshair;display:block;outline:none;}' +
    '#yc-draft-handle{position:fixed;right:12px;bottom:96px;z-index:2147483001;display:none;' +
    'background:#15803D;color:#fff;border:none;border-radius:999px;padding:10px 16px;font-size:13px;font-weight:800;' +
    'box-shadow:0 6px 22px rgba(0,0,0,.32);cursor:pointer;font-family:inherit;}' +
    '#yc-draft-handle.on{display:block;}' +
    /* v3：展开期间整页临时禁选（输入框例外），防长按草稿边缘选中正文弹蓝框 */
    'html.yc-draft-lock,html.yc-draft-lock *{user-select:none!important;-webkit-user-select:none!important;-webkit-touch-callout:none!important;}' +
    'html.yc-draft-lock input,html.yc-draft-lock textarea{user-select:text!important;-webkit-user-select:text!important;}';
  document.head.appendChild(style);

  function build(){
    pad = document.createElement('div'); pad.id = 'yc-draft-pad';
    pad.innerHTML =
      '<div id="yc-draft-head">' +
        '<b>✏️ 草稿纸</b>' +
        '<span class="yc-d-tip">笔迹只落在草稿上，不会误触选项 · 每题分开保存</span>' +
        '<button class="yc-d-btn on" data-t="pen" type="button">笔</button>' +
        '<button class="yc-d-btn" data-t="eraser" type="button">橡皮</button>' +
        '<button class="yc-d-btn" data-t="clear" type="button">清空</button>' +
        '<button class="yc-d-btn" data-t="fold" type="button">收起 ▾</button>' +
      '</div>' +
      '<canvas id="yc-draft-cv"></canvas>';
    document.body.appendChild(pad);
    canvas = pad.querySelector('#yc-draft-cv');
    ctx = canvas.getContext('2d');
    canvas.setAttribute('draggable', 'false'); /* v3：电脑端禁拖拽 */

    pad.addEventListener('click', function(e){
      var b = e.target.closest('[data-t]'); if (!b) return;
      var t = b.getAttribute('data-t');
      if (t === 'pen' || t === 'eraser'){ tool = t; syncTool(); }
      else if (t === 'clear'){ strokes[curKey] = []; resize(); }
      else if (t === 'fold'){ setOpen(false); }
    });
    function syncTool(){
      pad.querySelectorAll('[data-t]').forEach(function(x){
        if (x.getAttribute('data-t') === 'pen' || x.getAttribute('data-t') === 'eraser')
          x.classList.toggle('on', x.getAttribute('data-t') === tool);
      });
      canvas.style.cursor = tool === 'pen' ? 'crosshair' : 'cell';
    }
    pad.__syncTool = syncTool;

    /* v3：草稿纸内右键/长按菜单与拖拽选择全拦截 */
    pad.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    pad.addEventListener('dragstart', function(e){ e.preventDefault(); });
    pad.addEventListener('selectstart', function(e){ e.preventDefault(); });

    handle = document.createElement('button');
    handle.id = 'yc-draft-handle'; handle.type = 'button';
    handle.textContent = '✏️ 草稿';
    handle.addEventListener('click', function(){ setOpen(true); });
    document.body.appendChild(handle);

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', function(e){ if (drawing) up(e); });
    /* v3：电脑端加固——mousedown 默认行为（拖拽选择/焦点抢夺）会打断作画，直接拦掉 */
    canvas.addEventListener('mousedown', function(e){ e.preventDefault(); });
    canvas.addEventListener('dragstart', function(e){ e.preventDefault(); });

    try {
      var saved = sessionStorage.getItem('yc-draft-open');
      if (saved !== null) open = saved === '1';
      else open = isTouchDevice(); /* 平板默认展开；电脑端（含桌面PWA）默认收起成小圆钮；手机已在入口退出 */
    } catch(e){ open = isTouchDevice(); }
    setOpen(open);
  }

  /* 触屏设备（平板）= 粗指针或多点触控；鼠标设备（电脑网页/桌面PWA）= false；手机已在入口退出 */
  function isTouchDevice(){
    try { return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0; }
    catch(e){ return 'ontouchstart' in window; }
  }

  function setOpen(v){
    open = v;
    if (pad){ pad.classList.toggle('on', v); if (v) requestAnimationFrame(resize); }
    if (handle) handle.classList.toggle('on', !v);
    /* v3：展开期间整页临时禁选，收起即恢复 */
    try { document.documentElement.classList.toggle('yc-draft-lock', v); } catch(e){}
    try { sessionStorage.setItem('yc-draft-open', v ? '1' : '0'); } catch(e){}
  }

  function pos(e){
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width),
             y: (e.clientY - r.top) * (canvas.height / r.height) };
  }
  function down(e){
    if (e.button !== undefined && e.button !== 0) return;
    /* v3：手掌防误触——作画中忽略其他指针；触控笔（pen）优先接管（结束当前笔迹换笔） */
    if (drawing){
      if (e.pointerType === 'pen' && activeType !== 'pen'){ up({}); }
      else return;
    }
    e.preventDefault();
    drawing = true;
    activePid = e.pointerId; activeType = e.pointerType || '';
    try { canvas.setPointerCapture(e.pointerId); } catch(err){}
    cur = { tool: tool, color: COL.ink, w: tool === 'pen' ? 2.5 : 14, pts: [pos(e)] };
    if (!strokes[curKey]) strokes[curKey] = [];
    strokes[curKey].push(cur);
    if (tool === 'eraser') eraseAt(cur.pts[0]);
  }
  function move(e){
    if (!drawing || (activePid !== null && e.pointerId !== undefined && e.pointerId !== activePid)) return;
    e.preventDefault();
    var p = pos(e);
    cur.pts.push(p);
    if (cur.tool === 'eraser') eraseAt(p);
    redraw();
  }
  function up(e){
    if (activePid !== null && e && e.pointerId !== undefined && e.pointerId !== activePid) return;
    drawing = false; cur = null; activePid = null; activeType = ''; redraw();
  }
  function eraseAt(p){
    var arr = strokes[curKey]; if (!arr) return;
    var R = 14 * (canvas.width / canvas.getBoundingClientRect().width || 1);
    strokes[curKey] = arr.filter(function(s){
      if (s === cur) return true;
      for (var i = 0; i < s.pts.length; i++){
        var dx = s.pts[i].x - p.x, dy = s.pts[i].y - p.y;
        if (dx*dx + dy*dy < (R + s.w) * (R + s.w)) return false;
      }
      return true;
    });
  }
  function redraw(){
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    /* 方格底纹 */
    ctx.strokeStyle = '#EFEAE0'; ctx.lineWidth = 1;
    var step = 24;
    for (var x = step; x < canvas.width; x += step){ ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
    for (var y = step; y < canvas.height; y += step){ ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
    var arr = strokes[curKey] || [];
    for (var i = 0; i < arr.length; i++){
      var s = arr[i]; if (s.tool === 'eraser') continue;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var j = 0; j < s.pts.length; j++){ j ? ctx.lineTo(s.pts[j].x, s.pts[j].y) : ctx.moveTo(s.pts[j].x, s.pts[j].y); }
      if (s.pts.length === 1) ctx.lineTo(s.pts[0].x + .1, s.pts[0].y + .1);
      ctx.stroke();
    }
  }
  function resize(){
    if (!canvas || !canvas.parentNode) return;
    var r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h){ canvas.width = w; canvas.height = h; }
    redraw();
  }

  /* ---------- 做题页检测与切题 ---------- */
  var lastCounter = null;
  function tick(){
    var on = !!quizEl();
    if (on){
      if (!pad) build();
      var c = quizCounter() || '';
      if (c !== lastCounter){
        lastCounter = c;
        if (c){ curKey = c; if (open) requestAnimationFrame(resize); }
      }
      if (open) requestAnimationFrame(resize);
    } else {
      lastCounter = null;
      if (pad && pad.parentNode){ pad.parentNode.removeChild(pad); pad = null; }
      if (handle && handle.parentNode){ handle.parentNode.removeChild(handle); handle = null; }
      /* v3：退出做题页时解除整页禁选 */
      try { document.documentElement.classList.remove('yc-draft-lock'); } catch(e){}
      strokes = {}; curKey = '';
    }
  }
  setInterval(tick, 400);
})();
