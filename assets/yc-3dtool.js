/* yc-3dtool.js v2（2026-12-11 站长令：3D工具逐题化——每道题按题干信息渲染专属展开图）
   v1：通用1-4-1演示。v2：启动时加载 yc-3dmap.js（键=题图UUID），命中题的展开图形状、
   面图案（SVG原语+角标）、相对面关系全部按该题还原；未命中题回退通用演示并明确标注。
   独立注入层：不改刷题引擎任何代码，MutationObserver 监听题卡，
   题目标题含「3D」时在题图旁注入可拖拽旋转立方体（展开/折叠动画复用 kongjian.html 同套铰链约定）。
   折叠数学与 kongjian.html 一致：外表面朝观察者，CSS 坐标 Y 向下，立方体折向屏幕内。 */
(function () {
  'use strict';
  var FS = 92; /* 面边长 */
  var injected = new WeakSet();
  var PALETTE = ['#FDF2E3', '#E8F4EA', '#E3EEF9', '#F9E8E8', '#F3EBF7', '#EFF7EF'];

  /* 通用演示：1-4-1 十字展开图：底面(0,0)，左(-1,0)、右(1,0)、右二(2,0)、上(0,-1)、下(0,1) */
  var NET = [[0, 0], [-1, 0], [1, 0], [2, 0], [0, -1], [0, 1]];
  var SYM = { '0,0': '1', '-1,0': '2', '1,0': '3', '2,0': '4', '0,-1': '5', '0,1': '6' };
  var COL = { '0,0': '#FDF2E3', '-1,0': '#E8F4EA', '1,0': '#E3EEF9', '2,0': '#F9E8E8', '0,-1': '#F3EBF7', '0,1': '#EFF7EF' };

  /* 面图案原语（viewBox 0 0 100 100，与题图同向：上=展开图上方） */
  function artSVG(p) {
    var S = 'stroke="#33302A" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    var M = {
      A: '<path d="M20 82 L50 18 L80 82 M32 58 H68" ' + S + '/>',
      diag: '<path d="M15 85 L85 15" ' + S + '/>',
      dash: '<path d="M15 85 L85 15" stroke="#33302A" stroke-width="5" fill="none" stroke-dasharray="10 8"/>',
      diag2: '<path d="M20 85 L60 15 M45 92 L85 22" ' + S + '/>',
      diagSq: '<path d="M15 85 L85 15" ' + S + '/><rect x="42" y="42" width="18" height="18" ' + S + '/>',
      bend: '<path d="M20 20 L60 60 L85 35" ' + S + '/>',
      angle: '<path d="M30 20 L65 50 L30 80" ' + S + '/>',
      circle: '<circle cx="50" cy="50" r="26" ' + S + '/>',
      x: '<path d="M20 20 L80 80 M80 20 L20 80" ' + S + '/>',
      triO: '<path d="M50 18 L85 82 H15 Z" ' + S + '/>',
      triFL: '<path d="M15 85 L15 20 L80 85 Z" fill="#33302A"/>',
      triFR: '<path d="M85 85 L85 20 L20 85 Z" fill="#33302A"/>',
      vsplit: '<path d="M15 85 L15 25 L50 60 Z" fill="#33302A"/><path d="M85 85 L85 25 L50 60 Z" ' + S + '/>',
      triL: '<path d="M80 20 L80 80 L20 50 Z" ' + S + '/>',
      rectPair: '<rect x="30" y="40" width="20" height="22" fill="#33302A"/><rect x="50" y="40" width="20" height="22" ' + S + '/>',
      rectB: '<rect x="15" y="68" width="70" height="20" fill="#33302A"/>',
      curve: '<path d="M15 25 Q50 95 85 25" ' + S + '/>',
      blank: ''
    };
    return '<svg viewBox="0 0 100 100" width="62%" height="62%" preserveAspectRatio="xMidYMid meet" style="pointer-events:none">' + (M[p] || '') + '</svg>';
  }

  /* 题图UUID → 逐题数据键（兼容带连字符与不带连字符两种COS文件名，统一去连字符小写） */
  function qKey(card) {
    var img = card.querySelector('.yc-q-fig img');
    if (!img) return null;
    var m = (img.getAttribute('src') || '').match(/ttimg\/([0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12})/i);
    return m ? m[1].replace(/-/g, '').toLowerCase() : null;
  }

  function loadMap(cb) {
    if (window.YC_3D_MAP) return cb();
    var s = document.createElement('script');
    /* 按小时换缓存参数：地图逐批补录后学生端最多1小时内生效，同小时内仍可命中缓存 */
    s.src = './assets/yc-3dmap.js?t=' + Math.floor(Date.now() / 3600000);
    s.onload = cb;
    s.onerror = cb;
    document.head.appendChild(s);
  }

  function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function matVec(R, v) {
    return [
      R[0][0] * v[0] + R[0][1] * v[1] + R[0][2] * v[2],
      R[1][0] * v[0] + R[1][1] * v[1] + R[1][2] * v[2],
      R[2][0] * v[0] + R[2][1] * v[1] + R[2][2] * v[2]
    ];
  }
  function matMul(A, B) {
    var C = [], i, j, k;
    for (i = 0; i < 3; i++) { C[i] = []; for (j = 0; j < 3; j++) { var s = 0; for (k = 0; k < 3; k++) s += A[i][k] * B[k][j]; C[i][j] = s; } }
    return C;
  }
  function rotAxis(axis, ang) {
    var x = axis[0], y = axis[1], z = axis[2];
    var n = Math.sqrt(x * x + y * y + z * z); x /= n; y /= n; z /= n;
    var c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    return [
      [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
      [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
      [t * x * z - s * y, t * y * z + s * x, t * z * z + c]
    ];
  }
  /* cell -> {c:面心, R:姿态, n:外法向}，与 kongjian.html foldInfo 同一套 */
  function foldInfo(net) {
    var set = {}, i;
    for (i = 0; i < net.length; i++) set[net[i][0] + ',' + net[i][1]] = 1;
    var info = {}, base = net[0];
    info[base[0] + ',' + base[1]] = { c: [0, 0, 0], R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], n: [0, 0, 1] };
    var queue = [base], DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (queue.length) {
      var cur = queue.shift(), e = info[cur[0] + ',' + cur[1]], R = e.R;
      for (i = 0; i < 4; i++) {
        var dx = DIRS[i][0], dy = DIRS[i][1];
        var key = (cur[0] + dx) + ',' + (cur[1] + dy);
        if (!set[key] || info[key]) continue;
        var axis = [R[0][0] * dy + R[0][1] * (-dx), R[1][0] * dy + R[1][1] * (-dx), R[2][0] * dy + R[2][1] * (-dx)];
        var F = rotAxis(axis, -Math.PI / 2);
        var uc = vAdd(e.c, matVec(R, [dx, dy, 0]));
        var hp = vAdd(e.c, matVec(R, [dx / 2, dy / 2, 0]));
        var rel = vSub(uc, hp);
        var nc = vAdd(hp, matVec(F, rel));
        var nR = matMul(F, R);
        info[key] = { c: nc, R: nR, n: matVec(nR, [0, 0, 1]) };
        queue.push([cur[0] + dx, cur[1] + dy]);
      }
    }
    return info;
  }
  function oppositePairs(info) {
    var byN = {}, pairs = [], k;
    for (k in info) {
      var n = info[k].n.map(function (v) { return Math.round(v); });
      byN[n.join(',')] = k;
    }
    for (k in byN) {
      var parts = k.split(','), anti = [-parts[0], -parts[1], -parts[2]].join(',');
      if (byN[anti] && byN[k] < byN[anti]) pairs.push([byN[k], byN[anti]]);
    }
    return pairs;
  }

  var CSS = '.yc3d-box{margin:10px 0 4px;border:1px solid #E5E1D8;border-radius:14px;background:#FBF9F4;overflow:hidden}' +
    '.yc3d-head{display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;user-select:none;-webkit-user-select:none}' +
    '.yc3d-head b{font-size:13.5px;color:#15803D}' +
    '.yc3d-head .yc3d-tip{font-size:11.5px;color:#8A8378;margin-left:auto}' +
    '.yc3d-body{display:none;padding:0 12px 12px}' +
    '.yc3d-box.on .yc3d-body{display:block}' +
    '.yc3d-scene{position:relative;height:250px;border-radius:12px;overflow:hidden;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;background:radial-gradient(circle at 50% 42%,#FFFDF8 0%,#F1EDE3 78%,#E7E1D2 100%);border:1px solid #E5E1D8}' +
    '.yc3d-scene:active{cursor:grabbing}' +
    '.yc3d-persp{position:absolute;inset:0;perspective:900px;perspective-origin:50% 46%}' +
    '.yc3d-world{position:absolute;left:50%;top:52%;width:0;height:0;transform-style:preserve-3d}' +
    '.yc3d-f{position:absolute;width:' + FS + 'px;height:' + FS + 'px;background:#FDFBF6;border:2px solid #33302A;border-radius:6px;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d;font-size:34px;font-weight:700;color:#202020;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}' +
    '.yc3d-f span{pointer-events:none}' +
    '.yc3d-ctl{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}' +
    '.yc3d-btn{border:1px solid #E5E1D8;border-radius:12px;padding:9px 15px;font-size:13px;font-weight:800;font-family:inherit;cursor:pointer;background:#FAF8F3;color:#4A463F}' +
    '.yc3d-btn.pri{background:#15803D;border-color:#15803D;color:#fff}' +
    '.yc3d-btn:active{transform:scale(.96)}' +
    '.yc3d-pairs{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;min-height:20px}' +
    '.yc3d-pairs .pj{font-size:12px;font-weight:700;color:#4A463F;background:#FBF9F4;border:1px solid #E5E1D8;border-radius:999px;padding:3px 10px}' +
    '.yc3d-hint{margin-top:8px;font-size:12px;color:#8A8378;line-height:1.7}' +
    '.yc3d-hint b{color:#15803D}';

  function ensureCss() {
    if (document.getElementById('yc3d-css')) return;
    var st = document.createElement('style');
    st.id = 'yc3d-css';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function buildTool(data) {
    var box = document.createElement('div');
    box.className = 'yc3d-box on';
    box.innerHTML =
      '<div class="yc3d-head"><b>🧊 ' + (data ? '本题 3D 模型' : '3D 旋转工具') + '</b><span class="yc3d-tip">' + (data ? '展开图与本题一致 · 拖动旋转' : '通用演示 · 拖动旋转') + '</span></div>' +
      '<div class="yc3d-body">' +
      '<div class="yc3d-scene"><div class="yc3d-persp"><div class="yc3d-world"></div></div></div>' +
      '<div class="yc3d-ctl">' +
      '<button type="button" class="yc3d-btn pri" data-a="fold">展开 ◂</button>' +
      '<button type="button" class="yc3d-btn" data-a="spin">自动旋转</button>' +
      '<button type="button" class="yc3d-btn" data-a="reset">复位</button>' +
      '</div>' +
      '<div class="yc3d-pairs"></div>' +
      '<div class="yc3d-hint">' + (data
        ? '展开图形状与面图案按<b>本题</b>还原（面角标为图案名，对照题图认面）。先在脑中折，再拖动立方体对照：<b>相隔一个面的两个面是相对面</b>，「Z」两端也是相对面。点「折叠」看本题展开图变立体的全过程。'
        : '本题暂无专属模型，以下为通用演示。做折纸盒题时先在脑中折，再拖动立方体对照：展开图折叠后，<b>相隔一个面的两个面是相对面</b>，「Z」两端也是相对面。点「折叠」看展开图变立体的全过程。') +
      '</div>';
    return box;
  }

  function mount(box, data) {
    var world = box.querySelector('.yc3d-world');
    var scene = box.querySelector('.yc3d-scene');
    var pairsEl = box.querySelector('.yc3d-pairs');
    var btnFold = box.querySelector('[data-a="fold"]');
    var btnSpin = box.querySelector('[data-a="spin"]');
    /* 逐题数据：net=展开图格子，faces=每格图案/角标；未命中用通用1-4-1 */
    var net = data ? data.net : NET;
    var COL = {}, names = {};
    if (data) {
      net.forEach(function (c, i) {
        var k = c[0] + ',' + c[1];
        COL[k] = PALETTE[i % PALETTE.length];
        names[k] = (data.faces[k] && data.faces[k].t) || '';
      });
    } else {
      COL = { '0,0': '#FDF2E3', '-1,0': '#E8F4EA', '1,0': '#E3EEF9', '2,0': '#F9E8E8', '0,-1': '#F3EBF7', '0,1': '#EFF7EF' };
      names = SYM;
    }
    var info = foldInfo(net);
    var pairs = oppositePairs(info);

    /* 建面：层级挂载 + 铰链（与 kongjian.html buildCube 同一套） */
    var hinges = [];
    var root = document.createElement('div');
    root.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d;transform:translateZ(' + FS / 2 + 'px)';
    world.appendChild(root);
    var baseKey = net[0][0] + ',' + net[0][1];
    var base = mkFace(baseKey);
    base.style.left = (-FS / 2) + 'px';
    base.style.top = (-FS / 2) + 'px';
    root.appendChild(base);
    var placed = {}; placed[baseKey] = base;
    var queue = [baseKey];
    var DIRS = [[1, 0, 'Y', 1, '0%', '50%'], [-1, 0, 'Y', -1, '100%', '50%'], [0, 1, 'X', -1, '50%', '0%'], [0, -1, 'X', 1, '50%', '100%']];
    while (queue.length) {
      var ck = queue.shift(), pc = placed[ck];
      var cc = ck.split(',');
      for (var i = 0; i < 4; i++) {
        var d = DIRS[i];
        var nk = (+cc[0] + d[0]) + ',' + (+cc[1] + d[1]);
        if (!info[nk] || placed[nk]) continue;
        var f = mkFace(nk);
        if (d[0] === 1) { f.style.left = '100%'; f.style.top = '0'; }
        else if (d[0] === -1) { f.style.left = '-100%'; f.style.top = '0'; }
        else if (d[1] === 1) { f.style.left = '0'; f.style.top = '100%'; }
        else { f.style.left = '0'; f.style.top = '-100%'; }
        f.style.transformOrigin = d[4] + ' ' + d[5];
        pc.appendChild(f);
        placed[nk] = f;
        hinges.push({ el: f, axis: d[2], sign: d[3] });
        queue.push(nk);
      }
    }
    function mkFace(key) {
      var f = document.createElement('div');
      f.className = 'yc3d-f';
      f.style.background = COL[key] || '#FDFBF6';
      var d = data ? (data.faces[key] || {}) : null;
      if (d && d.p && d.p !== 'blank') {
        var w = document.createElement('div');
        w.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none';
        w.innerHTML = artSVG(d.p);
        f.appendChild(w);
      }
      var s = document.createElement('span');
      s.textContent = names[key] || '';
      if (d) s.style.cssText = 'position:absolute;left:5px;bottom:2px;font-size:11px;font-weight:700;color:#6B655A;pointer-events:none';
      f.appendChild(s);
      return f;
    }

    /* 状态 */
    var foldP = 1, foldTarget = 1, foldAnim = null;
    var rx = -22, ry = 32, spin = false, spinRaf = null;
    function applyHinges() {
      for (var i = 0; i < hinges.length; i++) {
        var h = hinges[i];
        h.el.style.transform = 'rotate' + h.axis + '(' + (h.sign * 90 * foldP) + 'deg)';
      }
    }
    function applyWorld() { world.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)'; }
    function renderPairs() {
      pairsEl.innerHTML = '';
      pairs.forEach(function (p) {
        var j = document.createElement('span');
        j.className = 'pj';
        j.textContent = '对面：' + names[p[0]] + ' ↔ ' + names[p[1]];
        pairsEl.appendChild(j);
      });
    }
    applyHinges(); applyWorld(); renderPairs();

    /* 折叠动画（展开时视角回到正对展开图） */
    function setFold(to) {
      foldTarget = to;
      if (foldAnim) cancelAnimationFrame(foldAnim);
      var from = foldP, t0 = null;
      var vFrom = { x: rx, y: ry }, vTo = to === 0 ? { x: 0, y: 0 } : { x: rx, y: ry };
      function step(ts) {
        if (t0 === null) t0 = ts;
        var t = Math.min(1, (ts - t0) / 650);
        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        foldP = from + (to - from) * e;
        rx = vFrom.x + (vTo.x - vFrom.x) * e;
        ry = vFrom.y + (vTo.y - vFrom.y) * e;
        applyHinges(); applyWorld();
        if (t < 1) foldAnim = requestAnimationFrame(step);
        else { foldAnim = null; btnFold.textContent = foldTarget === 1 ? '展开 ◂' : '折叠 ▸'; }
      }
      foldAnim = requestAnimationFrame(step);
    }

    /* 拖动旋转 */
    var dragging = false, lx = 0, ly = 0;
    function down(e) {
      dragging = true; lx = e.clientX; ly = e.clientY;
      try { scene.setPointerCapture(e.pointerId); } catch (err) {}
    }
    function move(e) {
      if (!dragging) return;
      ry += (e.clientX - lx) * 0.45;
      rx -= (e.clientY - ly) * 0.45;
      rx = Math.max(-89, Math.min(89, rx));
      lx = e.clientX; ly = e.clientY;
      applyWorld();
    }
    function up() { dragging = false; }
    scene.addEventListener('pointerdown', down);
    scene.addEventListener('pointermove', move);
    scene.addEventListener('pointerup', up);
    scene.addEventListener('pointercancel', up);

    /* 自动旋转 */
    function spinLoop() {
      if (!spin) return;
      ry += 0.6;
      applyWorld();
      spinRaf = requestAnimationFrame(spinLoop);
    }
    btnSpin.addEventListener('click', function () {
      spin = !spin;
      btnSpin.textContent = spin ? '停止旋转' : '自动旋转';
      if (spin) spinLoop();
      else if (spinRaf) cancelAnimationFrame(spinRaf);
    });
    btnFold.addEventListener('click', function () { setFold(foldTarget === 1 ? 0 : 1); });
    box.querySelector('[data-a="reset"]').addEventListener('click', function () {
      rx = -22; ry = 32; applyWorld();
    });

    /* 收起/展开 */
    box.querySelector('.yc3d-head').addEventListener('click', function () {
      box.classList.toggle('on');
      box.querySelector('.yc3d-tip').textContent = box.classList.contains('on') ? '拖动旋转 · 点此收起' : '点此展开工具';
    });
  }

  /* 注入：题卡出现且标题含 3D 时，在题图后插入工具（命中 yc-3dmap 的题用专属展开图） */
  function tryInject() {
    var titles = document.querySelectorAll('.yc-q-title');
    for (var i = 0; i < titles.length; i++) {
      if (!/3D/.test(titles[i].textContent || '')) continue;
      var main = titles[i].closest('.yc-col-main') || document;
      var cards = main.querySelectorAll('.yc-qcard');
      for (var j = 0; j < cards.length; j++) {
        var card = cards[j];
        if (injected.has(card)) continue;
        if (card.querySelector('.yc3d-box')) { injected.add(card); continue; }
        var fig = card.querySelector('.yc-q-fig');
        var anchor = fig || card.querySelector('.yc-q-prompt');
        if (!anchor) continue;
        ensureCss();
        var key = qKey(card);
        var data = (key && window.YC_3D_MAP && window.YC_3D_MAP[key]) || null;
        var box = buildTool(data);
        if (anchor.nextSibling) anchor.parentNode.insertBefore(box, anchor.nextSibling);
        else anchor.parentNode.appendChild(box);
        mount(box, data);
        injected.add(card);
      }
    }
  }

  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; tryInject(); });
  }

  function boot() {
    ensureCss();
    loadMap(function () { tryInject(); });
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();
