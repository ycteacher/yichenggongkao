/* 亿成公考 · 刷题增强 v3：浮条贴在「答题卡」右侧空白处（跟随滚动，滚出屏幕自动隐藏）
   + 作答后才计时（每题60秒，规则可见）+ 一键报错分类。纯 DOM 层增强。
   v33（2026-12-13 站长令）：①逐题练习顶栏自带报错按钮时浮条报错入口隐藏，不再重复；
   ②PC(≥1024px) 独立页不再挂报错浮窗，手机端保留；③申论/综应页左下角报错保留。 */
(function(){
  if (window.__ycEnhance) return; window.__ycEnhance = true;

  var ERR_KEY = "ycgk-err-v1";
  var EP_GET = ["https://textdb.online/" + ERR_KEY, "https://textdb.dev/api/data/" + ERR_KEY];
  var EP_PUT = [
    function(v){ return fetch("https://textdb.online/update/?key=" + encodeURIComponent(ERR_KEY) + "&value=" + encodeURIComponent(v)); },
    function(v){ return fetch("https://textdb.dev/api/data/" + ERR_KEY, { method: "POST", headers: { "Content-Type": "text/plain" }, body: v }); }
  ];
  var TIMER_KEY = "yc-timer-v1", PEND_KEY = "yc-err-pending-v1";
  var TIMELOG_KEY = "yc-time-log-v1";
  var SEC_PER_Q = 60; /* 每题限时（秒），计时规则对外可见 */

  /* ---------- 浮条 ---------- */
  var style = document.createElement('style');
  /* 修改点：浮条改横排（计时器＋报错两按钮挨在一起），整体靠右对齐，不再竖排堆叠挡题目 */
  style.textContent = '#yc-enh-bar{position:fixed;right:12px;top:60px;z-index:2147483000;display:none;align-items:center;flex-direction:row;gap:8px;font-family:inherit;}';
  /* 修改点（P2宽屏 v4）：电脑端(≥1400px)做题材料常驻左侧、材料+题目整体居中。
     旧版用 margin/fixed 的 50% 百分比定位，遇到带 transform 的父级容器时百分比参照错乱，
     导致整体左偏、右侧大片空白；改为 JS 实测像素定位（先置零测参照原点，再写目标像素值），
     任何父级变换下都严格居中。 */
  document.head.appendChild(style);
  var bar = document.createElement('div');
  bar.id = 'yc-enh-bar';
  var timerEl = document.createElement('div');
  timerEl.style.cssText = 'display:none;align-items:center;gap:8px;background:#1F2937;color:#fff;border-radius:999px;padding:9px 14px;font-size:15px;font-weight:800;box-shadow:0 6px 22px rgba(0,0,0,.32);cursor:pointer;user-select:none;-webkit-user-select:none;white-space:nowrap;';
  timerEl.innerHTML = '<span id="yc-timer-ic" style="font-size:14px;opacity:.8;">⏱</span><span id="yc-timer-txt">--:--</span>';
  timerEl.title = '作答后自动开始计时（每题60秒）；点一下暂停/继续';
  var ruleEl = document.createElement('span');
  ruleEl.id = 'yc-timer-rule';
  ruleEl.style.cssText = 'display:none;font-size:11px;font-weight:700;color:#6B6558;background:#fff;border:1px solid #E5E1D8;border-radius:999px;padding:8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.10);white-space:nowrap;';
  var errBtn = document.createElement('button');
  errBtn.style.cssText = 'display:none;border:none;background:#B91C1C;color:#fff;border-radius:999px;padding:9px 14px;font-size:14px;font-weight:800;box-shadow:0 6px 22px rgba(0,0,0,.32);cursor:pointer;font-family:inherit;white-space:nowrap;';
  errBtn.textContent = '⚠ 一键报错';
  var totalEl = document.createElement('div');
  totalEl.style.cssText = 'display:none;align-items:center;gap:8px;background:#15803D;color:#fff;border-radius:999px;padding:9px 14px;font-size:15px;font-weight:800;box-shadow:0 6px 22px rgba(0,0,0,.32);cursor:pointer;user-select:none;-webkit-user-select:none;white-space:nowrap;';
  totalEl.innerHTML = '<span id="yc-total-ic" style="font-size:14px;opacity:.8;">⏳</span><span id="yc-total-txt">00:00</span>';
  totalEl.title = '本次做题总用时；点一下暂停/继续';
  bar.appendChild(totalEl); bar.appendChild(timerEl); bar.appendChild(ruleEl); bar.appendChild(errBtn);

  function mountBar(){ if (!bar.parentNode) document.body.appendChild(bar); }
  mountBar();

  var toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:2147483646;background:#1F2937;color:#fff;border-radius:999px;padding:10px 20px;font-size:14px;font-weight:700;box-shadow:0 6px 22px rgba(0,0,0,.35);font-family:inherit;white-space:nowrap;opacity:0;transition:opacity .3s;pointer-events:none;max-width:92vw;overflow:hidden;text-overflow:ellipsis;';
  document.body.appendChild(toast);
  var toastTm = null;
  function showToast(msg){
    toast.textContent = msg; toast.style.opacity = '1';
    clearTimeout(toastTm);
    toastTm = setTimeout(function(){ toast.style.opacity = '0'; }, 2600);
  }

  /* ---------- 工具 ---------- */
  function quizEl(){ return document.querySelector('button[data-testid="quiz-exit"]'); }
  function quizCounter(){
    var spans = document.querySelectorAll('span');
    for (var i = 0; i < spans.length; i++){
      var t = spans[i].textContent && spans[i].textContent.trim();
      if (t && /^\d+\s*\/\s*\d+$/.test(t)) return t.replace(/\s/g, '');
    }
    return null;
  }
  function quizQid(){
    var el = document.querySelector('[data-qid]');
    return el ? (el.getAttribute('data-qid') || '') : '';
  }
  function quizTitle(){
    var h = document.querySelector('h1');
    return h ? h.textContent.trim() : '';
  }
  /* v31：报错自动带题型——优先取刷题进度行里的模块名（言语/资料/图推等），
     其次从页面标题匹配模块关键词，最后退回页面文件名 */
  function quizCat(){
    var CATS = ['言语','判断','数量','资料','常识','图推','申论','综应','面试','政治理论','公基','军队','事业','法律','政治'];
    try {
      var spans = document.querySelectorAll('span');
      for (var i = 0; i < spans.length; i++){
        var t = (spans[i].textContent || '').trim();
        if (CATS.indexOf(t) > -1) return t;
      }
    } catch(e){}
    var hay = (quizTitle() || '') + ' ' + (document.title || '');
    for (var j = 0; j < CATS.length; j++){ if (hay.indexOf(CATS[j]) > -1) return CATS[j]; }
    try { return (location.pathname.split('/').pop() || '').replace(/\.html?$/i, '') || '未知'; } catch(e){ return '未知'; }
  }
  function quizPrompt(){
    /* v4: 表格题按行保留「|」结构，避免抓成挤连文本（此前 md-tbl 被 textContent 拆散） */
    try {
      var tbl = document.querySelector('.md-tbl');
      if (tbl && tbl.parentNode){
        var out = [], hasTbl = false;
        var kids = tbl.parentNode.childNodes;
        for (var i = 0; i < kids.length; i++){
          var n = kids[i];
          if (n === tbl){
            hasTbl = true;
            var rows = tbl.querySelectorAll('tr'), lines = [];
            for (var r = 0; r < rows.length; r++){
              var cs = rows[r].querySelectorAll('th,td'), arr = [];
              for (var c = 0; c < cs.length; c++) arr.push((cs[c].textContent || '').trim());
              lines.push('| ' + arr.join(' | ') + ' |');
              if (r === 0){
                var sep = [];
                for (var k = 0; k < arr.length; k++) sep.push('---');
                lines.push('| ' + sep.join(' | ') + ' |');
              }
            }
            out.push(lines.join('\n'));
          } else if (n.nodeType === 3 || n.tagName === 'P'){
            var t = (n.textContent || '').trim();
            if (t) out.push(t);
          }
        }
        if (hasTbl){
          var s = out.join('\n').trim();
          if (s.length > 8) return s.slice(0, 300);
        }
      }
    } catch(e){}
    var nodes = document.querySelectorAll('p.whitespace-pre-line, .whitespace-pre-line');
    for (var i = 0; i < nodes.length; i++){
      var t = (nodes[i].textContent || '').trim();
      if (t.length > 8) return t.slice(0, 160);
    }
    return '';
  }
  function fmt(ms){
    if (ms <= 0) return '时间到';
    var s = Math.ceil(ms / 1000), m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + ('0' + (s % 60)).slice(-2);
  }

  /* ---------- 浮条定位：贴在「答题卡」右侧空白处，随滚动跟随，滚出屏幕即隐藏 ---------- */
  var cardEl = null;
  function answerCardEl(){
    var els = document.querySelectorAll('button, div[role="button"], div');
    for (var i = els.length - 1; i >= 0; i--){
      var t = (els[i].textContent || '').replace(/\s/g, '');
      if (/答题卡\d+\/\d+$/.test(t) && els[i].querySelectorAll('*').length <= 8) return els[i];
    }
    return null;
  }
  /* 修改点：浮条整体靠右对齐（right:12px），与答题卡行同高——该行右侧是空白区，不挡题目内容 */
  function placeBar(){
    if (!quizEl()){ return; }
    cardEl = answerCardEl();
    if (!cardEl){
      bar.style.top = '60px'; bar.style.right = '12px'; bar.style.left = 'auto'; bar.style.bottom = 'auto';
      bar.style.display = 'flex';
      return;
    }
    var r = cardEl.getBoundingClientRect();
    var vh = window.innerHeight;
    if (r.bottom < 40 || r.top > vh - 60){
      bar.style.display = 'none'; /* 答题卡行滚出屏幕，浮条收起，不挡内容 */
      return;
    }
    bar.style.display = 'flex';
    bar.style.bottom = 'auto';
    bar.style.left = 'auto';
    bar.style.right = '12px';
    bar.style.top = Math.max(8, r.top) + 'px';
  }
  window.addEventListener('scroll', function(){ if (quizEl()) placeBar(); }, { passive: true, capture: true });
  window.addEventListener('resize', function(){ if (quizEl()) placeBar(); });

  /* ---------- 宽屏分栏（v4）：材料常驻左侧 + 材料/题目整体居中，像素实测定位 ---------- */
  var WIDE_MIN = 1400, MAT_W = 520, GAP = 40, QUIZ_W = 768;
  var wideShell = null, wideMat = null, wideTm = null;
  function shellEl(){ return document.querySelector('.page-shell-compact'); }
  function matElOf(shell){
    if (!shell) return null;
    for (var i = 0; i < shell.children.length; i++){
      var cl = shell.children[i].classList;
      /* 材料卡特征：mt-5 rounded-3xl bg-white p-5，且无边框（带 border 的是报错横幅，不参与分栏） */
      if (cl.contains('mt-5') && cl.contains('rounded-3xl') && cl.contains('bg-white') && cl.contains('p-5') && !cl.contains('border')) return shell.children[i];
    }
    return null;
  }
  function clearWide(shell, mat){
    if (shell){ shell.style.marginLeft = ''; shell.style.marginRight = ''; }
    if (mat){ mat.style.position = ''; mat.style.left = ''; mat.style.top = ''; mat.style.width = ''; mat.style.maxHeight = ''; mat.style.overflowY = ''; mat.style.marginTop = ''; }
  }
  /* 两遍校正：先按线性假设写入，再实测残差修正一次，父级带缩放变换也能对齐 */
  function placeTo(el, prop, target, isFixedLeft){
    el.style[prop] = '0px';
    var base = el.getBoundingClientRect().left;
    var v = target - base;
    el.style[prop] = Math.max(0, v) + 'px';
    var drift = target - el.getBoundingClientRect().left;
    if (Math.abs(drift) > 2){ el.style[prop] = Math.max(0, v + drift) + 'px'; }
  }
  function applyWide(){
    var shell = shellEl();
    if (!shell || !quizEl()){
      if (wideShell){ clearWide(wideShell, wideMat); wideShell = null; wideMat = null; }
      return;
    }
    var vw = document.documentElement.clientWidth;
    var mat = matElOf(shell);
    if (vw < WIDE_MIN){
      if (wideShell || (mat && mat.style.position === 'fixed')) clearWide(shell, mat || wideMat);
      wideShell = shell; wideMat = null;
      return;
    }
    var total = (mat ? MAT_W + GAP : 0) + QUIZ_W;
    var left = Math.max(0, (vw - total) / 2);
    wideShell = shell; wideMat = mat;
    /* 题目列：目标左缘 = 分栏起点 +（有材料时）材料宽+间距 */
    placeTo(shell, 'marginLeft', left + (mat ? MAT_W + GAP : 0));
    shell.style.marginRight = '0px';
    if (mat){
      mat.style.position = 'fixed';
      mat.style.top = '80px';
      mat.style.width = MAT_W + 'px';
      mat.style.maxHeight = 'calc(100vh - 120px)';
      mat.style.overflowY = 'auto';
      mat.style.marginTop = '0px';
      placeTo(mat, 'left', left);
    }
  }
  function scheduleWide(){ clearTimeout(wideTm); wideTm = setTimeout(function(){ applyWide(); if (quizEl()) placeBar(); }, 120); }
  window.addEventListener('resize', function(){ scheduleWide(); });
  try {
    new MutationObserver(scheduleWide).observe(document.body, { childList: true, subtree: true });
  } catch(e){}

  /* ---------- 计时器：作答后才开始 ---------- */
  var tState = null; /* {key, total(分钟), started, end, paused, remain} */
  function loadTimer(){ try { return JSON.parse(localStorage.getItem(TIMER_KEY) || 'null'); } catch(e){ return null; } }
  function saveTimer(){ try { localStorage.setItem(TIMER_KEY, JSON.stringify(tState)); } catch(e){} }

  function ensureTimer(key, total){
    var saved = loadTimer();
    if (tState && tState.key === key) return;
    if (saved && saved.key === key && saved.total === total && (saved.started ? (saved.end > Date.now() || saved.paused) : true)){
      tState = saved;
    } else {
      tState = { key: key, total: total, started: false, end: 0, paused: false, remain: 0 };
      saveTimer();
    }
  }
  function startTimer(){
    if (!tState || tState.started) return;
    tState.started = true;
    tState.end = Date.now() + tState.total * 60000;
    saveTimer(); renderTimer();
    if (!document.querySelector('[data-testid="quiz-timer"]')) showToast('计时开始：每题 ' + SEC_PER_Q + ' 秒 × 共 ' + tState.total + ' 题');
  }
  /* 刷题屏内的任何作答交互（点选项/上一题/下一题/答题卡）触发计时；退出与收藏不触发 */
  document.addEventListener('click', function(e){
    if (!tState || tState.started) return;
    if (!quizEl()) return;
    var tgt = e.target;
    if (!tgt || !tgt.closest) return;
    var b = tgt.closest('button');
    if (!b || b === timerEl || b.closest('#yc-enh-bar')) return;
    var dt = b.getAttribute('data-testid') || '';
    if (dt === 'quiz-exit' || dt === 'fav-toggle') return;
    startTimer();
  }, true);
  timerEl.addEventListener('click', function(){
    if (!tState) return;
    if (!tState.started){ showToast('作答后自动开始计时'); return; }
    if (tState.end <= Date.now()) return;
    tState.paused = !tState.paused;
    if (tState.paused){ tState.remain = tState.end - Date.now(); }
    else { tState.end = Date.now() + (tState.remain || 0); }
    saveTimer(); renderTimer();
  });
  function renderTimer(){
    if (!tState) return;
    var txt = document.getElementById('yc-timer-txt');
    var ic = document.getElementById('yc-timer-ic');
    if (!tState.started){
      if (txt) txt.textContent = fmt(tState.total * 60000);
      if (ic) ic.textContent = '⏱';
      timerEl.style.background = '#6B7280';
      return;
    }
    var remain = tState.paused ? tState.remain : (tState.end - Date.now());
    if (txt) txt.textContent = tState.paused ? '暂停 ' + fmt(remain) : fmt(remain);
    if (ic) ic.textContent = tState.paused ? '▶' : '⏱';
    if (remain <= 0){
      timerEl.style.background = '#B91C1C';
      if (txt) txt.textContent = '时间到，注意节奏';
      if (ic) ic.textContent = '⏱';
    } else if (remain <= 60000){
      timerEl.style.background = '#B91C1C';
    } else {
      timerEl.style.background = '#1F2937';
    }
  }
  setInterval(function(){
    if (tState && timerEl.style.display !== 'none'){
      renderTimer();
    }
  }, 500);

  /* ---------- 作答用时记录：每题用时 + 整卷用时，交卷或退出都入账，供个人看板展示 ---------- */
  var qStart = 0, lastPos = null, sess = null; /* sess: {t, n, s, q:[]} */
  function saveLog(sess){
    if (!sess || !sess.s || sess.s < 5) return;
    try {
      var log = JSON.parse(localStorage.getItem(TIMELOG_KEY) || '[]');
      var d = new Date();
      sess.at = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      log.unshift(sess);
      if (log.length > 100) log = log.slice(0, 100);
      localStorage.setItem(TIMELOG_KEY, JSON.stringify(log));
    } catch(e){}
  }
  function flushQ(){
    if (!sess || !qStart) return;
    var sec = Math.round((Date.now() - qStart) / 1000);
    if (sec > 0 && sec < 3600) sess.q.push(sec);
    qStart = Date.now();
  }
  function saveSession(){
    if (!sess) return;
    flushQ();
    saveLog(sess);
    sess = null; qStart = 0; lastPos = null;
  }
  /* 每秒累计作答时长（页面可见且未暂停才计） */
  setInterval(function(){
    if (!sess || !tState || !tState.started || tState.paused) return;
    if (document.visibilityState !== 'visible') return;
    if (!quizEl()) return;
    sess.s += 1;
  }, 1000);
  /* 点交卷立即入账 */
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    var txt = (b.textContent || '').replace(/\s/g, '');
    var isSubmit = /^交卷/.test(txt) || txt === '查看结果';
    if (isSubmit && sess){ saveSession(); }
  }, true);

  /* ---------- 一键报错：先选问题类型 ---------- */
  var typeModal = document.createElement('div');
  typeModal.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:1050;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;font-family:inherit;';
  typeModal.innerHTML = '<div style="background:#fff;border-radius:18px;padding:20px;width:86%;max-width:340px;">'
    + '<p style="font-size:16px;font-weight:800;margin:0 0 4px;">这道题属于哪类问题？</p>'
    + '<p style="font-size:12px;color:#8A8378;margin:0 0 14px;">会自动带上板块、题号和题干，选好类型方便统计修复</p>'
    + '<button data-t="题目问题" style="display:block;width:100%;text-align:left;border:1px solid #E5E1D8;background:#FAF8F3;border-radius:12px;padding:12px 14px;font-size:14px;font-weight:700;margin-bottom:8px;cursor:pointer;">📝 题目问题（题干/选项/答案有误）</button>'
    + '<button data-t="跳转问题" style="display:block;width:100%;text-align:left;border:1px solid #E5E1D8;background:#FAF8F3;border-radius:12px;padding:12px 14px;font-size:14px;font-weight:700;margin-bottom:8px;cursor:pointer;">🔗 跳转或页面显示问题</button>'
    + '<button data-t="其他问题" style="display:block;width:100%;text-align:left;border:1px solid #E5E1D8;background:#FAF8F3;border-radius:12px;padding:12px 14px;font-size:14px;font-weight:700;margin-bottom:12px;cursor:pointer;">💬 其他问题</button>'
    + '<button id="yc-err-cancel" style="display:block;width:100%;border:none;background:transparent;color:#8A8378;font-size:13px;cursor:pointer;padding:6px;">取消</button>'
    + '</div>';
  document.body.appendChild(typeModal);

  function errDedupeKey(x){ return [x.t, x.type, x.title, x.pos, x.id, (x.q || '').slice(0, 40)].join('|'); }
  /* v25：报错条目并集合并——同一条报错去重，保留已处理/带说明的版本 */
  function mergeErrLists(lists){
    var map = {}, order = [];
    lists.forEach(function(list){
      (list || []).forEach(function(x){
        if (!x || typeof x !== 'object') return;
        var k = errDedupeKey(x);
        if (!map[k]) { map[k] = x; order.push(x); return; }
        var p = map[k];
        var pw = (p.status && p.status !== '待处理') || p.note || p.handled_at;
        var xw = (x.status && x.status !== '待处理') || x.note || x.handled_at;
        if (xw && !pw) map[k] = x;
      });
    });
    return order;
  }
  function sendReport(rep, cb){
    Promise.allSettled(EP_GET.map(function(u){ return fetch(u, { cache: 'no-store' }).then(function(r){ return r.text(); }); }))
      .then(function(rs){
        /* v25 双源合并上报：两个镜像都读、条目取并集后一起写回两个镜像——
           修复此前「谁先回就用谁」：读到旧镜像时写回会抹掉另一镜像上的新报错（12-01 报错停在49条的根因）。
           fail-closed 保留：云端有内容但都解析不出报错池结构时，放弃本次上报（报告留在本地待重发），绝不整池覆盖 */
        var lists = [], sawAny = false;
        for (var i = 0; i < rs.length; i++){
          if (rs[i].status === 'fulfilled' && rs[i].value && rs[i].value.trim()){
            sawAny = true;
            try { var d = JSON.parse(rs[i].value); if (d && Array.isArray(d.list)) lists.push(d.list); } catch(e){}
          }
        }
        if (sawAny && !lists.length){ cb(false); return; }
        var merged = mergeErrLists(lists);
        merged.unshift(rep);
        if (merged.length > 300) merged = merged.slice(0, 300);
        var str = JSON.stringify({ list: merged });
        return Promise.allSettled(EP_PUT.map(function(f){ return f(str); }));
      })
      .then(function(rs){
        if(!rs) return; /* 上一阶段已放弃上报并回调，这里直接结束 */
        var ok = rs.some && rs.some(function(r){ return r.status === 'fulfilled'; });
        cb(!!ok);
      })
      .catch(function(){ cb(false); });
  }
  function flushPending(){
    var pend = [];
    try { pend = JSON.parse(localStorage.getItem(PEND_KEY) || '[]'); } catch(e){}
    if (!pend.length) return;
    var item = pend.shift();
    sendReport(item, function(ok){
      if (ok){
        try { localStorage.setItem(PEND_KEY, JSON.stringify(pend)); } catch(e){}
      }
    });
  }
  function submitReport(type){
    var title = quizTitle(), pos = quizCounter(), q = quizPrompt(), qid = quizQid();
    if (!q){ q = '（未取到题干）'; }
    /* 申诉预填：定向冻结通知跳转后，报错自动带上申诉标记与订单号 */
    var appeal = null;
    try { appeal = JSON.parse(localStorage.getItem('yicheng-gk-appeal-prefill-v1') || 'null'); } catch(e){}
    if (appeal && appeal.tag === 'appeal' && appeal.oids && appeal.oids.length){
      type = '申诉';
      q = '申诉-订单 ' + appeal.oids.join('、') + '（请在此补充申诉说明）';
    }
    if (!confirm('向亿成老师反馈这道题的问题？\n\n类型：' + type + '\n会一起带上：' + title + ' 第' + (pos || '?') + '题' + (qid ? '（编号 ' + qid + '）' : '') + '\n「' + q.slice(0, 50) + '…」')) return;
    var rep = { t: new Date().toLocaleString('zh-CN', { hour12: false }), type: type, title: title, pos: pos || '', id: qid, cat: quizCat(), q: q, ua: (navigator.userAgent || '').slice(0, 80) };
    /* 紧急级别自动判定：白屏/打不开/兑换支付类 = 紧急（dash 顶部红幅提醒），题目内容类 = 普通 */
    rep.sev = /白屏|打不开|无法打开|闪退|兑换|支付/.test(type + ' ' + q) ? 'urgent' : 'normal';
    if (appeal && appeal.tag === 'appeal'){ rep.tag = 'appeal'; rep.oids = appeal.oids; try { localStorage.removeItem('yicheng-gk-appeal-prefill-v1'); } catch(e){} }
    errBtn.disabled = true; errBtn.textContent = '提交中…';
    sendReport(rep, function(ok){
      errBtn.disabled = false; errBtn.textContent = '⚠ 一键报错';
      if (ok){
        var where = title + ' 第' + (pos || '?') + '题' + (qid ? '（编号 ' + qid + '）' : '');
        showToast('已提交！您报错的是「' + where + '」，感谢反馈，我们会尽快核实！');
        flushPending();
      }
      else {
        try {
          var pend = JSON.parse(localStorage.getItem(PEND_KEY) || '[]');
          pend.push(rep);
          localStorage.setItem(PEND_KEY, JSON.stringify(pend.slice(-20)));
        } catch(e){}
        showToast('网络不稳，已本地记录，稍后自动重试');
      }
    });
  }
  errBtn.addEventListener('click', function(){
    typeModal.style.display = 'flex';
  });
  typeModal.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    typeModal.style.display = 'none';
    if (b.id === 'yc-err-cancel') return;
    submitReport(b.getAttribute('data-t') || '其他问题');
  });

  /* ---------- 套卷总计时（P2：电脑端做套卷看不到计时）：本次做题累计用时，可暂停 ---------- */
  var pKey = null, pSec = 0, pPaused = false;
  function fmtSec(n){ var m = Math.floor(n / 60); return (m < 10 ? '0' : '') + m + ':' + ('0' + (n % 60)).slice(-2); }
  totalEl.addEventListener('click', function(){
    if (pKey === null) return;
    pPaused = !pPaused;
    document.getElementById('yc-total-ic').textContent = pPaused ? '▶' : '⏳';
    document.getElementById('yc-total-txt').textContent = (pPaused ? '暂停 ' : '') + fmtSec(pSec);
  });
  setInterval(function(){
    if (pKey === null || pPaused) return;
    if (document.visibilityState !== 'visible' || !quizEl()) return;
    pSec += 1;
    document.getElementById('yc-total-txt').textContent = fmtSec(pSec);
  }, 1000);

  /* ---------- 收藏夹入口轻提示（P3）：点收藏后告知收藏夹位置，不重做功能 ---------- */
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest ? e.target.closest('[data-testid="fav-toggle"]') : null;
    if (!b) return;
    setTimeout(function(){
      var star = b.querySelector('.material-icons');
      var fav = star && (star.textContent || '').trim() === 'star';
      showToast(fav ? '已收藏本题！底部「★ 收藏」页签随时回看' : '已取消收藏');
    }, 80);
  }, true);

  /* ---------- 屏幕侦测 ---------- */
  var lastQuizKey = null, lastEssaySeen = false;
  function detect(){
    var q = quizEl();
    if (q){
      mountBar();
      var pos = quizCounter(), total = pos ? parseInt(pos.split('/')[1], 10) : 0;
      var title = quizTitle();
      var key = title + '|' + total;
      if (key !== lastQuizKey){
        lastQuizKey = key;
        pKey = key; pSec = 0; pPaused = false;
        document.getElementById('yc-total-ic').textContent = '⏳';
        document.getElementById('yc-total-txt').textContent = '00:00';
        if (total > 0) ensureTimer(key, total);
        if (window.__ycResumeN){
          showToast('已回到上次进度：第 ' + window.__ycResumeN + ' 题，接着刷');
          try { delete window.__ycResumeN; } catch(e){ window.__ycResumeN = null; }
        }
      }
      if (total > 0){
        /* qp 顶栏计时（v244起）已覆盖时，浮动胶囊隐藏，避免双计时显示与规则冲突 */
        var qpT = document.querySelector('[data-testid="quiz-timer"]');
        timerEl.style.display = qpT ? 'none' : 'flex';
        if (!qpT) renderTimer();
        /* 修改点：计时规则不再以浮层展示（挡题目）；规则信息保留在计时器长按提示与开始计时提示里 */
        ruleEl.style.display = 'none';
        /* 用时跟踪：作答开始后建会话，翻题即结算上一题用时 */
        if (tState && tState.started){
          if (!sess){
            sess = { t: title, n: total, s: 0, q: [] };
            qStart = Date.now(); lastPos = pos;
          } else if (sess.t !== title || sess.n !== total){
            saveSession(); /* 换组：旧会话先落盘，再开新会话 */
            sess = { t: title, n: total, s: 0, q: [] };
            qStart = Date.now(); lastPos = pos;
          }
          if (pos && pos !== lastPos){ flushQ(); lastPos = pos; }
        }
      }
      /* 站长令 2026-12-13：逐题练习顶栏自带「⚠ 报错」按钮时，浮条报错入口不再重复显示 */
      errBtn.style.display = document.querySelector('.yc-q-report') ? 'none' : 'block';
      placeBar();
      flushPending();
    } else {
      if (lastQuizKey !== null){
        lastQuizKey = null; tState = null;
        if (pKey !== null && pSec >= 30) showToast('本次做题用时 ' + fmtSec(pSec) + '，交卷或退出都会记录');
        pKey = null; pSec = 0; pPaused = false;
        saveSession(); /* 离开刷题屏，用时入账 */
        try { localStorage.removeItem(TIMER_KEY); } catch(e){}
      }
      timerEl.style.display = 'none'; ruleEl.style.display = 'none'; errBtn.style.display = 'none';
      /* 申论/综应练习页：报错按钮固定在左下角，不挡内容 */
      var h = document.querySelector('h1');
      var isEssay = h && /申论练习|综应练习/.test(h.textContent || '');
      if (isEssay){
        mountBar();
        errBtn.style.display = 'block';
        bar.style.display = 'flex';
        bar.style.top = 'auto';
        bar.style.bottom = '20px';
        bar.style.right = '12px';
        bar.style.left = 'auto';
        if (!lastEssaySeen){
          lastEssaySeen = true;
          if (window.__ycEssayResume){
            showToast('已回到上次写到的第 ' + window.__ycEssayResume + ' 题');
            try { delete window.__ycEssayResume; } catch(e){ window.__ycEssayResume = null; }
          }
        }
      } else {
        lastEssaySeen = false;
        bar.style.display = 'none';
      }
    }
  }
  var mo = new MutationObserver(function(){ setTimeout(detect, 120); });
  var startTries = 0;
  /* 全页面统一一键报错（P1-6）：独立页面（资料/专项/对答案/视频等，无 #root 主应用）
     也提供同款报错入口——固定右下角，报错自动带上页面标题，走同一报错池 */
  function liteMode(){
    /* 站长令 2026-12-13：PC 独立页不挂报错浮窗（固定功能区已够用），手机端保留 */
    if (window.innerWidth >= 1024) return;
    mountBar();
    bar.style.display = 'flex';
    bar.style.top = 'auto'; bar.style.bottom = '20px'; bar.style.right = '12px'; bar.style.left = 'auto';
    totalEl.style.display = 'none'; timerEl.style.display = 'none'; ruleEl.style.display = 'none';
    errBtn.style.display = 'block';
  }
  function start(){
    if (document.getElementById('root')){
      mo.observe(document.getElementById('root'), { childList: true, subtree: true });
      detect();
    } else if (++startTries > 8){
      liteMode();
    } else {
      setTimeout(start, 400);
    }
  }
  start();

  /* ---------- 首页视频专区置顶（2026-12-12 站长令：手机版视频入口藏太深，提到首页顶上） ----------
     仅主站首页生效：①应用内首页把「视频讲解」横幅从页底移到吉祥物横幅正下方（首屏可见）；
     ②落地页在「快捷入口」标题上方插一张醒目的视频专区大卡。index.html 零改动，纯注入层。 */
  (function(){
    if (!/index\.html$|\/$/.test(location.pathname)) return;
    function promoteAppBanner(){
      var banner = document.getElementById('yc-video-banner');
      var mascot = document.querySelector('.yc-mascot-bar');
      if (!banner || !mascot || banner.previousElementSibling === mascot) return;
      mascot.parentNode.insertBefore(banner, mascot.nextSibling);
    }
    function landingCard(){
      var head = document.querySelector('.yc-lf-quick-h');
      if (!head || document.getElementById('yc-video-top-card')) return;
      var card = document.createElement('div');
      card.id = 'yc-video-top-card';
      card.style.cssText = 'display:flex;align-items:center;gap:12px;padding:15px 16px;margin:14px 0 10px;border-radius:16px;background:linear-gradient(135deg,#7C2D12,#C2410C 60%,#F59E0B);color:#fff;box-shadow:0 4px 14px rgba(194,65,12,.35);cursor:pointer';
      card.innerHTML = '<span style="font-size:26px">🎬</span>' +
        '<div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:800">视频讲解专区</div>' +
        '<div style="font-size:12px;opacity:.92;margin-top:3px">亿成老师精讲课 · 跨省精讲 · 逐题配音讲解</div></div>' +
        '<span style="font-size:13px;font-weight:700;opacity:.95">去看 ›</span>';
      card.addEventListener('click', function(){ location.href = './videos.html'; });
      head.parentNode.insertBefore(card, head);
    }
    var homeMo = new MutationObserver(function(){
      promoteAppBanner();
      landingCard();
    });
    homeMo.observe(document.body, { childList: true, subtree: true });
    promoteAppBanner();
    landingCard();
  })();

  /* ---------- 手机误开「电脑版/桌面版网站」救回提示 v1 ----------
     现象：学生在手机浏览器菜单里误开了「电脑版/桌面版网站」后，整站按电脑宽度渲染，
     页面缩成一小条，且站内没有入口能切回来（该开关只在浏览器菜单里）。
     方案：触屏 + 手机级屏幕（短边<600）+ 视口却达到电脑宽度（≥900px）时，
     判定为电脑版渲染，弹出一条可关闭的提示，教学生一步切回手机版。平板不打扰。 */
  (function(){
    function isTouch(){ try{ return ('ontouchstart' in window) || navigator.maxTouchPoints > 0; }catch(e){ return false; } }
    function shortSide(){ try{ return Math.min(screen.width || 9999, screen.height || 9999); }catch(e){ return 9999; } }
    function looksLikeDesktopModeOnPhone(){
      if (!isTouch()) return false;
      if (shortSide() >= 600) return false;            /* 平板不算 */
      return (window.innerWidth || 0) >= 900;           /* 手机屏幕却按电脑宽度渲染 */
    }
    function showHint(){
      if (document.getElementById('yc-dm-hint')) return;
      var el = document.createElement('div');
      el.id = 'yc-dm-hint';
      el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:76px;z-index:2147483000;background:#111827;color:#fff;border-radius:14px;padding:13px 14px;font-size:14px;line-height:1.6;box-shadow:0 8px 28px rgba(0,0,0,.4);font-family:inherit';
      el.innerHTML = '<b style="color:#FBBF24">📱 当前打开的是「电脑版」页面</b><br>' +
        '点浏览器右上角 <b>⋮</b>（或 ☰）菜单，找到<b>「电脑版 / 桌面版网站」</b>，把它关掉再刷新，就回手机版了。' +
        '<span id="yc-dm-ok" style="float:right;font-weight:800;opacity:.85;cursor:pointer;padding:2px 6px">知道了</span>';
      el.querySelector('#yc-dm-ok').addEventListener('click', function(){ el.remove(); });
      document.body.appendChild(el);
      try{ sessionStorage.setItem('yc-dm-hint','1'); }catch(e){}
    }
    function check(){
      if (!looksLikeDesktopModeOnPhone()) return;
      try{ if(sessionStorage.getItem('yc-dm-hint')) return; }catch(e){}
      showHint();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check);
    else check();
    setTimeout(check, 1500);
    window.addEventListener('resize', function(){ try{ var h=document.getElementById('yc-dm-hint'); if(h && !looksLikeDesktopModeOnPhone()) h.remove(); }catch(e){} });
  })();
})();
