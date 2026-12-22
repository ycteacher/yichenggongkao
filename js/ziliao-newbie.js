/* ============================================================
   资料分析·菜鸟专区 独立脚本（v1）
   隔离约定：全部逻辑挂载 window.YCGK_ZILIAO_NEWBIE，不污染全局
   进度 key：ycgk-newbie-ziliao-progress-v1（独立，不混用数量专区/全站）
   错题 source 标签：newbie-ziliao
   积分：只调用站内既有 addPoints(n, reason, detail) 逻辑（本地键与全站一致），不改积分/商城
   ============================================================ */
(function () {
  'use strict';
  /* 对外命名空间（只读探测，不暴露写入口） */
  window.YCGK_ZILIAO_NEWBIE = window.YCGK_ZILIAO_NEWBIE || {};
  window.YCGK_ZILIAO_NEWBIE.version = 'v2';
  window.YCGK_ZILIAO_NEWBIE.progressKey = 'ycgk-newbie-ziliao-progress-v1';

  var DATA_URL = './site_data_json/newbie-ziliao/ziliao-newbie-v1.json?v=3';
  var SCRIPTS_URL = './site_data_json/newbie-ziliao/ziliao-newbie-scripts-v1.json';
  var K_PROG = 'ycgk-newbie-ziliao-progress-v1';
  var K_POINTS = 'yicheng-gk-points-v1';
  var K_CHK = 'yicheng-gk-points-chk-v1';
  var K_STUDY = 'yicheng-gk-study-v1';
  var K_WSRC = 'yicheng-gk-wrong-src-v1';
  var PASS_POINTS = 5;
  var WATCH_RATIO = 0.8;
  var SEGS = [['识别它', 0, 30], ['最笨第一步', 30, 95], ['变体长什么样', 95, 120]];
  /* 分段优先读课程数据的 segs 字段（[名, 起, 止]×3），无则回退默认值 */
  function applySegs(lesson) {
    var sg = lesson && lesson.segs;
    if (Array.isArray(sg) && sg.length === 3 && sg.every(function (s) { return Array.isArray(s) && s.length === 3 && typeof s[1] === 'number' && typeof s[2] === 'number'; })) {
      SEGS = sg.map(function (s) { return [String(s[0]), s[1], s[2]]; });
    } else {
      SEGS = [['识别它', 0, 30], ['最笨第一步', 30, 95], ['变体长什么样', 95, 120]];
    }
  }

  /* ===== 每关一句话目标 + 预计时间（v2 路线条/关卡地图用） ===== */
  var GOALS = {
    zhaoshu: '看到题先圈准 时间·主体·单位·累计当月',
    susuan: '会截位直除，算前两位就停',
    jiqi: '会套 基期=现期÷(1+增速)',
    zengzhangl: '看到增长率题，知道用 增量÷基期',
    zengzhangliang: '会用速查法口算增长量',
    bizhi: '会套 比重=部分÷整体',
    pingjun: '平均数倍数一除就出，综合题先易后难'
  };
  function goalText(ch) {
    if (!ch) return '';
    return GOALS[ch.id] || ('会套「' + baodiLesson(ch).lessonTitle + '」');
  }
  function estMin(lesson) {
    var items = (lesson && lesson.items) || [];
    return Math.max(3, Math.ceil((lesson && lesson.simDur ? lesson.simDur : 120) / 60) + items.length * 2);
  }

  /* ===== 小工具 ===== */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function isMobile() { return window.matchMedia('(max-width: 899.9px)').matches; }
  var toastTimer = null;
  function toast(msg) {
    var t = $('zlToast'); t.textContent = msg; t.classList.add('zl-show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('zl-show'); }, 2400);
  }

  /* ===== 数据与进度 ===== */
  var DATA = null, SCRIPTS = null, PROG = null;
  function loadProg() {
    var p = lsGet(K_PROG);
    if (!p || typeof p !== 'object') p = {};
    p.lessons = (p.lessons && typeof p.lessons === 'object') ? p.lessons : {};
    p.streakDays = p.streakDays || 0;
    PROG = p;
  }
  function saveProg() { lsSet(K_PROG, PROG); }
  function realChapters() {
    return (DATA.chapters || []).filter(function (c) { return c && Array.isArray(c.lessons) && c.lessons.length > 0; });
  }
  function baodiLesson(ch) {
    for (var i = 0; i < ch.lessons.length; i++) if (ch.lessons[i].layer === 'baodi') return ch.lessons[i];
    return ch.lessons[0];
  }
  function chapterDone(ch) {
    var b = baodiLesson(ch);
    return !!(PROG.lessons[b.id] && PROG.lessons[b.id].done);
  }
  function isOwnerAcc(){
    try{
      var a=JSON.parse(localStorage.getItem('yicheng-gk-account-v1')||'null');
      if(a&&(a.ph==='18521094888'||a.ph==='19128852034'||a.md5==='e7be8d95e5fe5a73a768b6f7a40bcc2d'))return true;
      var m=document.cookie.match(/(?:^|;\s*)ycgk\.acc\.v1=([^;]*)/);
      if(m){try{var c=JSON.parse(decodeURIComponent(m[1]));if(c&&(c.ph==='18521094888'||c.ph==='19128852034'||c.md5==='e7be8d95e5fe5a73a768b6f7a40bcc2d'))return true;}catch(e){}}
      return false;
    }catch(e){return false;}
  }
  function chapterOpen(ci) {
    if (isOwnerAcc()) return true;
    if (ci === 0) return true;
    return chapterDone(realChapters()[ci - 1]);
  }
  function touchStreak() {
    var t = today();
    if (PROG.lastActiveDate === t) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var ys = y.getFullYear() + '-' + ('0' + (y.getMonth() + 1)).slice(-2) + '-' + ('0' + y.getDate()).slice(-2);
    PROG.streakDays = (PROG.lastActiveDate === ys) ? (PROG.streakDays + 1) : 1;
    PROG.lastActiveDate = t;
    saveProg();
  }

  /* ===== 积分（站内既有逻辑原样调用，不改积分/商城） ===== */
  function addPoints(amount, reason, detail) {
    var p = lsGet(K_POINTS) || {};
    p.balance = (p.balance || 0) + amount;
    var t = today();
    if (p.todayDate !== t) { p.todayEarned = 0; p.todayDate = t; }
    if (amount > 0) p.todayEarned = (p.todayEarned || 0) + amount;
    p.ledger = p.ledger || [];
    p.ledger.unshift({ id: 'yc-' + Date.now(), time: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16), amount: amount, reason: reason, detail: detail });
    p.ledger = p.ledger.slice(0, 30);
    lsSet(K_POINTS, p);
    try { localStorage.setItem(K_CHK, JSON.stringify({ bal: p.balance || 0, t: Date.now() })); } catch (e) {}
  }

  /* ===== 错题本（ID 进 study-v1，来源标签独立键） ===== */
  function wrongAdd(qid, src) {
    try {
      var s = lsGet(K_STUDY) || {};
      var wq = Array.isArray(s.wrongQuestions) ? s.wrongQuestions.slice() : [];
      if (wq.indexOf(qid) === -1) { wq.push(qid); s.wrongQuestions = wq.slice(-200); lsSet(K_STUDY, s); }
    } catch (e) {}
    try {
      var m = lsGet(K_WSRC) || {};
      if (!m[qid]) { m[qid] = src; lsSet(K_WSRC, m); }
    } catch (e) {}
  }
  function wrongRemove(qid) {
    try {
      var s = lsGet(K_STUDY) || {};
      var wq = Array.isArray(s.wrongQuestions) ? s.wrongQuestions : [];
      var i = wq.indexOf(qid);
      if (i > -1) { wq.splice(i, 1); s.wrongQuestions = wq; lsSet(K_STUDY, s); }
    } catch (e) {}
    try {
      var m = lsGet(K_WSRC) || {};
      if (m[qid]) { delete m[qid]; lsSet(K_WSRC, m); }
    } catch (e) {}
  }

  /* ===== 运行态 ===== */
  var S = { ch: null, lesson: null, chIdx: 0, itemIdx: 0, done: false,
            cur: 0, peak: 0, watched: false, playing: false, clipEnd: 0, timer: null, video: null };

  function lessonRec(id) { return PROG.lessons[id] || null; }
  function simDur() { return S.lesson && S.lesson.simDur ? S.lesson.simDur : 120; }

  /* ===== 左栏地图渲染 ===== */
  function renderMap() {
    var box = $('zlMapList'); box.innerHTML = '';
    var chapters = DATA.chapters || [];
    var reals = realChapters();
    chapters.forEach(function (c, ci) {
      var ri = reals.indexOf(c);
      var done = chapterDone(c);
      var open = chapterOpen(ri);
      var isCur = S.ch && S.ch.id === c.id;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'zl-mnode' + (done ? ' done' : (isCur || open ? ' cur' : ' locked'));
      var pip = done ? '✓' : (open ? String(ci + 1) : '🔒');
      b.innerHTML = '<span class="zl-pip">' + pip + '</span>' +
        '<span class="zl-mtxt"><span class="zl-nm">' + esc(c.name) + '</span>' +
        '<span class="zl-sub2">' + esc(goalText(c)) + ' · 约' + estMin(baodiLesson(c)) + '分钟</span></span>' +
        (done ? '<span class="zl-stamp">已通关</span>' : (isCur ? '<span class="zl-stamp zl-stamp-cur">当前</span>' : ''));
      b.addEventListener('click', function () {
        if (!open && !done) { toast('先通关上一关的保底层'); return; }
        var target = null;
        /* 优先保底 → 延伸 → 瞭望，取第一个未完成的 */
        var order = c.lessons.slice().sort(function (a, b2) {
          var w = { baodi: 0, yanshen: 1, liaowang: 2 };
          return (Object.prototype.hasOwnProperty.call(w, a.layer) ? w[a.layer] : 9) - (Object.prototype.hasOwnProperty.call(w, b2.layer) ? w[b2.layer] : 9);
        });
        order.forEach(function (l) { if (!target && !(PROG.lessons[l.id] && PROG.lessons[l.id].done)) target = l; });
        if (!target) target = order[0];
        openLesson(c, ri, target);
      });
      box.appendChild(b);
    });
  }

  /* ===== 顶栏 ===== */
  function renderTop() {
    $('zlCrumbCh').textContent = S.ch ? S.ch.name : '第X关';
    $('zlCrumbLes').textContent = S.lesson ? layerTag(S.lesson) + S.lesson.lessonTitle : '第X节';
    $('zlMProgTxt').textContent = '第' + (S.chIdx + 1) + '关/共' + (DATA.chapters || []).length + '关';
    $('zlMProgFill').style.width = Math.round(((S.chIdx + 1) / (DATA.chapters || []).length) * 100) + '%';
    $('zlMapCur').textContent = '当前为第' + (S.chIdx + 1) + '关 · ' + (S.ch ? S.ch.name : '');
    renderRouteBar();
  }
  function renderRouteBar() {
    var reals = realChapters();
    var doneCount = reals.filter(chapterDone).length;
    $('zlRbCur').textContent = '当前第' + (S.chIdx + 1) + '关 · ' + (S.ch ? S.ch.name : '');
    $('zlRbDone').textContent = '已完成' + doneCount + '/' + reals.length;
    $('zlRbTime').textContent = '本关预计' + estMin(S.lesson) + '分钟';
    $('zlRbGoal').textContent = '通关目标：' + goalText(S.ch);
    if (S.lesson) $('zlOneThing').textContent = '本关只干一件事：学会「' + S.lesson.lessonTitle + '」';
    $('zlLayerHint').style.display = (S.lesson && S.lesson.layer === 'baodi') ? 'block' : 'none';
  }
  function layerTag(l) {
    return l.layer === 'baodi' ? '【保底层】' : (l.layer === 'yanshen' ? '【延伸层】' : '【瞭望层】');
  }

  /* ===== 沉浸提示 ===== */
  function immersion() {
    $('zlVeilTxt').innerHTML = '当前为第' + (S.chIdx + 1) + '关<small>' + esc(S.ch ? S.ch.name : '') + ' · ' + esc(S.lesson ? S.lesson.lessonTitle : '') + '</small>';
    $('zlVeil').classList.add('zl-show');
    setTimeout(function () { $('zlVeil').classList.remove('zl-show'); }, 1400);
  }

  /* ===== 视频（占位模拟播放 / 真视频二合一） ===== */
  function curDur() {
    return (S.video && S.video.duration && isFinite(S.video.duration)) ? S.video.duration : simDur();
  }
  function buildVideo() {
    var box = $('zlVbox');
    box.innerHTML = '';
    S.video = null;
    if (S.lesson.videoPath) {
      var v = document.createElement('video');
      v.src = S.lesson.videoPath; v.playsInline = true; v.preload = 'metadata';
      v.muted = false; v.volume = 1;
      v.addEventListener('timeupdate', function () {
        S.cur = v.currentTime;
        bumpPeak(v.duration ? v.currentTime / v.duration : 0);
        clipCheck();
        paintVideo();
      });
      v.addEventListener('loadedmetadata', function () { paintVideo(); });
      v.addEventListener('ended', function () { S.playing = false; paintVideo(); });
      v.addEventListener('click', togglePlay);
      v.addEventListener('error', function () { toast('视频加载失败，请下拉刷新重试'); });
      box.appendChild(v);
      var pv = document.createElement('button');
      pv.className = 'zl-vplay'; pv.id = 'zlVplay'; pv.type = 'button';
      pv.setAttribute('aria-label', '播放'); pv.textContent = '▶';
      pv.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
      box.appendChild(pv);
      S.video = v;
    } else {
      var ph = document.createElement('div');
      ph.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:8px;';
      ph.innerHTML = '<button class="zl-vplay" id="zlVplay" type="button" aria-label="播放">▶</button><span class="zl-ph-t">视频占位 · 正式版配讲解视频</span>';
      box.appendChild(ph);
      ph.querySelector('#zlVplay').addEventListener('click', togglePlay);
    }
    paintVideo();
  }
  function togglePlay() {
    if (S.video) {
      if (S.video.paused) {
        var pr = S.video.play();
        if (pr && pr.catch) pr.catch(function () { toast('点一下视频画面即可播放'); });
      } else { S.video.pause(); }
      paintVideo();
      return;
    }
    if (S.playing) { S.playing = false; clearInterval(S.timer); }
    else {
      S.playing = true;
      S.timer = setInterval(function () {
        S.cur = Math.min(simDur(), S.cur + 0.2);
        bumpPeak(S.cur / simDur());
        clipCheck();
        paintVideo();
        if (S.cur >= simDur()) { S.playing = false; clearInterval(S.timer); }
      }, 200);
    }
    paintVideo();
  }
  function bumpPeak(r) {
    if (!(r > 0)) return;
    S.peak = Math.max(S.peak, r);
    if (!S.watched && S.peak >= WATCH_RATIO) {
      S.watched = true;
      persist();
      toast('视频已看完 ✓（峰值' + Math.round(S.peak * 100) + '%）');
    } else {
      persist();
    }
    paintCond();
  }
  function clipCheck() {
    if (S.clipEnd && S.cur >= S.clipEnd) {
      S.clipEnd = 0;
      if (S.video) S.video.pause(); else { S.playing = false; clearInterval(S.timer); }
      toast('解析结束，返回做题');
      paintVideo();
    }
  }
  function seekTo(sec) {
    S.cur = Math.max(0, Math.min(curDur(), sec));
    if (S.video) { S.video.currentTime = Math.min(S.video.duration || curDur(), sec); }
    paintVideo();
  }
  function playClip(fromTs, toTs) {
    S.clipEnd = toTs;
    seekTo(fromTs);
    if (S.video) { S.video.play(); } else if (!S.playing) { togglePlay(); }
    toast('老师讲这道题 · 片段播放中');
  }
  function paintVideo() {
    var dur = curDur();
    var fill = $('zlVFill');
    if (fill) fill.style.width = Math.round((S.cur / dur) * 100) + '%';
    $('zlVTime').textContent = fmt(S.cur) + ' / ' + fmt(dur);
    $('zlVPeak').textContent = '峰值' + Math.round(S.peak * 100) + '%';
    var vp = $('zlVplay');
    if (vp) vp.textContent = (S.video ? !S.video.paused : S.playing) ? '⏸' : '▶';
  }
  function wireSeekBar() {
    var bar = document.querySelector('.zl-vctrl .zl-bar');
    if (!bar || bar.dataset.zlWired) return;
    bar.dataset.zlWired = '1';
    var dragging = false;
    function seekByEvent(e) {
      var r = bar.getBoundingClientRect();
      if (!r.width) return;
      var ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      seekTo(ratio * curDur());
    }
    bar.addEventListener('pointerdown', function (e) {
      dragging = true;
      if (bar.setPointerCapture) { try { bar.setPointerCapture(e.pointerId); } catch (err) {} }
      seekByEvent(e);
    });
    bar.addEventListener('pointermove', function (e) { if (dragging) seekByEvent(e); });
    bar.addEventListener('pointerup', function () { dragging = false; });
    bar.addEventListener('pointercancel', function () { dragging = false; });
  }
  function renderSegbar() {
    var sb = $('zlSegbar'); sb.innerHTML = '';
    SEGS.forEach(function (s) {
      var b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = '<b>' + s[0] + '</b>' + s[1] + '-' + s[2] + 's';
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(sb.children, function (x) { x.classList.remove('zl-hot'); });
        b.classList.add('zl-hot');
        seekTo(s[1]);
        if (S.video) S.video.play(); else if (!S.playing) togglePlay();
      });
      sb.appendChild(b);
    });
  }
  function persist() {
    var id = S.lesson.id;
    var rec = PROG.lessons[id] || {};
    rec.peak = S.peak; rec.watched = S.watched ? 1 : 0;
    if (rec.done) rec.done = 1;
    PROG.lessons[id] = rec;
    saveProg();
  }

  /* ===== Tab ===== */
  function switchTab(t) {
    Array.prototype.forEach.call($('zlTabs').children, function (x) { x.classList.toggle('zl-on', x.dataset.t === t); });
    $('zlHandoutPane').style.display = t === 'handout' ? 'block' : 'none';
    $('zlQuizPane').style.display = t === 'quiz' ? 'block' : 'none';
    setFlow(t === 'handout' ? 1 : 2);
    if (t === 'handout') setAction('handout');
  }
  $('zlTabs').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var t = b.dataset.t;
    if (t === 'ana') { openDrawer(); return; }
    switchTab(t);
    if (t === 'quiz') renderQuiz();
  });
  $('zlHandoutGo').addEventListener('click', function () { switchTab('quiz'); renderQuiz(); window.scrollTo(0, 0); });

  /* ===== 步骤条状态 ===== */
  function setFlow(step) {
    Array.prototype.forEach.call(document.querySelectorAll('#zlFlowbar .zl-f'), function (x) {
      var f = +x.dataset.f;
      x.classList.toggle('zl-f-on', f === step);
      x.classList.toggle('zl-f-done', f < step);
    });
  }

  /* ===== 引导式解析（三步折叠：默认展第一步，可一键全开） ===== */
  /* 公式按逗号拆行、单行完整展示不折断；关键词拆成固定小标签 */
  function fmtSteps(txt) {
    return String(txt || '').split('，').map(function (x) {
      return '<div class="zl-fml">' + esc(x) + '</div>';
    }).join('');
  }
  function kwTags(txt) {
    return String(txt || '').split('｜').map(function (x) {
      return '<span class="zl-kwtag">' + esc(x) + '</span>';
    }).join('');
  }
  function anaHTML(it) {
    var kws = it.keywords || '';
    return '<div class="zl-ana-h">引导式解析 · ' + esc(it.coreType || S.lesson.coreType) + '</div>' +
      '<div class="zl-step zl-kw"><div class="zl-st">第一步 · 识别关键词（圈四要素）</div><div class="zl-bd">' + kwTags(kws) + '</div></div>' +
      '<div class="zl-step zl-dim"><div class="zl-st">第二步 · 第一步写什么</div><div class="zl-bd">' + fmtSteps(it.firstStep || '') + '</div></div>' +
      '<div class="zl-step zl-dim"><div class="zl-st">第三步 · 完整解法</div><div class="zl-bd">' + esc(it.full || ('答案 ' + esc(it.options[it.correct]))) + '</div></div>' +
      '<button class="zl-ana-all" type="button" data-anaall>展开全部</button>' +
      '<div class="zl-clip-note">答错时自动跳到老师讲题片段（' + (S.lesson.firstStepTs || 0) + 's 起，' + (it.endTs || (S.lesson.firstStepTs || 0) + 40) + 's 停）。<button type="button" data-replay>重听一遍</button></div>';
  }
  function wireAna(root) {
    root.querySelectorAll('[data-anaall]').forEach(function (b) {
      b.addEventListener('click', function () {
        root.querySelectorAll('.zl-step.zl-dim').forEach(function (s) { s.classList.remove('zl-dim'); });
        b.disabled = true; b.textContent = '已全部展开';
      });
    });
    root.querySelectorAll('[data-replay]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = S.lesson.items[S.itemIdx];
        playClip(S.lesson.firstStepTs || 0, it.endTs || (S.lesson.firstStepTs || 0) + 40);
      });
    });
  }
  function renderAna(it) {
    if (S.lesson.layer === 'liaowang') return;
    var p = $('zlAnaPanel');
    p.innerHTML = anaHTML(it);
    wireAna(p);
    var d = $('zlDrawerBody');
    d.innerHTML = anaHTML(it);
    wireAna(d);
    paintAnaToggle();
  }
  /* 右栏解析默认折叠，点开才展开（v2） */
  var ANA_OPEN = false;
  function paintAnaToggle() {
    var t = $('zlAnaToggle');
    var name = (S.lesson && S.lesson.layer !== 'liaowang') ? (S.lesson.coreType || '') : '';
    t.textContent = '不会点这里：' + name + ' 引导式解析 ' + (ANA_OPEN ? '▾' : '▸');
  }
  $('zlAnaToggle').addEventListener('click', function () {
    ANA_OPEN = !ANA_OPEN;
    $('zlAnaBody').style.display = ANA_OPEN ? 'block' : 'none';
    paintAnaToggle();
  });

  /* ===== 手机抽屉 ===== */
  function openDrawer() {
    if (!S.lesson || S.lesson.layer === 'liaowang') return;
    renderAna(S.lesson.items[S.itemIdx]);
    $('zlDrawer').classList.add('zl-open');
  }
  $('zlDClose').addEventListener('click', function () { $('zlDrawer').classList.remove('zl-open'); });

  /* ===== 随堂题（即点即判；瞭望层无题） ===== */
  function renderQuiz() {
    var items = S.lesson.items || [];
    if (S.lesson.layer === 'liaowang' || !items.length) {
      $('zlQuizPane').style.display = 'none';
      $('zlHandoutPane').style.display = 'block';
      Array.prototype.forEach.call($('zlTabs').children, function (x) { x.classList.toggle('zl-on', x.dataset.t === 'handout'); });
      $('zlTabAna').style.display = 'none';
      $('zlReadCard').style.display = 'block';
      $('zlReadBody').innerHTML = '<div class="zl-rich">' + (S.lesson.notes || '') + '</div>';
      $('zlActBtn').disabled = true; $('zlActBtn').textContent = '瞭望层只读 · 不卡通关';
      $('zlMActBtn').disabled = true; $('zlMActBtn').textContent = '瞭望层只读 · 不卡通关';
      $('zlCondHint').textContent = '';
      renderAna(null);
      return;
    }
    $('zlReadCard').style.display = 'none';
    var it = items[S.itemIdx];
    $('zlQNo').textContent = '随堂题 ' + (S.itemIdx + 1) + '/' + items.length;
    $('zlQMat').style.display = it.material ? 'block' : 'none';
    $('zlQMatBody').textContent = it.material || '';
    $('zlQStem').textContent = it.stem;
    $('zlQFeed').textContent = '';
    var box = $('zlQOpts'); box.innerHTML = '';
    it.options.forEach(function (op, oi) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = String.fromCharCode(65 + oi) + '．' + op;
      b.addEventListener('click', function () { answer(oi, b); });
      box.appendChild(b);
    });
    renderAna(it);
    setAction('idle');
    paintCond();
  }
  function answer(oi, btn) {
    if (S.done) return;
    touchStreak();
    var it = S.lesson.items[S.itemIdx];
    var qid = 'zlnewbie-' + S.lesson.id + '-' + S.itemIdx;
    if (oi === it.correct) {
      btn.classList.add('zl-ok');
      Array.prototype.forEach.call($('zlQOpts').children, function (x) { x.disabled = true; });
      $('zlQFeed').textContent = '答对了 ✓';
      wrongRemove(qid);
      var last = S.itemIdx >= (S.lesson.items || []).length - 1;
      if (last) { S.done = true; setFlow(3); setAction('pass'); }  /* v3：随堂题全对即通关，视频为鼓励项 */
      else setAction('next');
    } else {
      btn.classList.add('zl-bad');
      Array.prototype.forEach.call($('zlQOpts').children, function (x) { if (x !== btn) x.disabled = true; });
      btn.disabled = false;
      S.wrongFirst = (S.wrongFirst || 0) + 1;
      $('zlQFeed').textContent = '答错了 · 已弹解析，可重新作答';
      wrongAdd(qid, 'newbie-ziliao');
      renderAna(it);
      if (isMobile()) openDrawer();
      playClip(S.lesson.firstStepTs || 0, it.endTs || (S.lesson.firstStepTs || 0) + 40);
      setAction('retry');
    }
  }
  function resetItem() {
    $('zlDrawer').classList.remove('zl-open');
    renderQuiz();
  }

  /* ===== 底部主按钮多态 ===== */
  function setAction(state) {
    var btns = [$('zlActBtn'), $('zlMActBtn')];
    btns.forEach(function (b) {
      b.className = 'zl-act-btn'; b.disabled = false;
      b.onclick = null;
    });
    if (state === 'handout') {
      btns.forEach(function (b) { b.classList.add('zl-go'); b.textContent = '我已看懂，去做随堂题 →'; b.onclick = function () { switchTab('quiz'); renderQuiz(); window.scrollTo(0, 0); }; });
    } else if (state === 'idle') {
      btns.forEach(function (b) { b.disabled = true; b.textContent = '请选择答案'; });
    } else if (state === 'retry') {
      btns.forEach(function (b) { b.classList.add('zl-re'); b.textContent = '重新作答'; b.onclick = function () { resetItem(); }; });
    } else if (state === 'next') {
      btns.forEach(function (b) { b.classList.add('zl-go'); b.textContent = '下一题 →'; b.onclick = function () { S.itemIdx++; renderQuiz(); }; });
    } else if (state === 'pass') {
      /* v3：全对即通关；按钮直接给「解锁下一关」 */
      var reals = realChapters();
      var nx = reals[S.chIdx + 1];
      var sameMore = S.ch.lessons.some(function (l) { return l !== S.lesson && !(PROG.lessons[l.id] && PROG.lessons[l.id].done); });
      btns.forEach(function (b) {
        b.classList.add('zl-go');
        b.textContent = sameMore ? '继续：本关延伸内容 →' : (nx ? '解锁第' + (S.chIdx + 2) + '关 · ' + nx.name : '已完成全部关卡 🎉');
        b.onclick = doPass;
      });
    }
    paintCond();
  }
  function paintCond() {
    var el = $('zlCondHint');
    if (!S.lesson || S.lesson.layer === 'liaowang') { el.textContent = ''; return; }
    /* v3：视频为鼓励项，不卡通关 */
    el.textContent = (!S.done && !S.watched && S.lesson.videoPath) ? '小贴士：看完讲解视频，做题更顺（不卡通关）' : '';
  }

  /* ===== 通关 ===== */
  function doPass() {
    if (!S.done) return;  /* v3：随堂题全对即通关，视频不设门槛 */
    var rec = PROG.lessons[S.lesson.id] || {};
    if (!rec.done) {
      rec.done = 1; rec.ts = Date.now();
      PROG.lessons[S.lesson.id] = rec;
      saveProg();
      addPoints(PASS_POINTS, '材料专区通关', '「资料分析 · ' + S.ch.name + ' · ' + S.lesson.lessonTitle + '」通关 +' + PASS_POINTS);
      try { if (window.ycAct) ycAct('newbie'); } catch(e){} /* P0：首页「今日动作·菜鸟闯关」完成标记 */
    }
    /* 通关反馈：本关用时与答错情况（v2） */
    var mins = S.startTs ? Math.max(1, Math.round((Date.now() - S.startTs) / 60000)) : 0;
    $('zlPassStat').textContent = '本关随堂题 ' + (S.lesson.items || []).length + ' 题全对 · 用时约 ' + mins + ' 分钟' +
      (S.wrongFirst ? ' · 中途答错 ' + S.wrongFirst + ' 次，错题已进错题本，回炉再看' : ' · 一次全对，稳！');
    renderMap();
    var reals = realChapters();
    var next = null, nextCh = null, nextCi = 0;
    var ls = S.ch.lessons;
    var li = ls.indexOf(S.lesson);
    /* 下一节：同章按 保底→延伸→瞭望 找下一个未完成 */
    var order = ls.slice().sort(function (a, b2) {
      var w = { baodi: 0, yanshen: 1, liaowang: 2 };
      return (Object.prototype.hasOwnProperty.call(w, a.layer) ? w[a.layer] : 9) - (Object.prototype.hasOwnProperty.call(w, b2.layer) ? w[b2.layer] : 9);
    });
    var oi = order.indexOf(S.lesson);
    if (oi > -1 && oi < order.length - 1) { next = order[oi + 1]; nextCh = S.ch; nextCi = S.chIdx; }
    else if (S.chIdx < reals.length - 1 && chapterOpen(S.chIdx + 1)) { nextCh = reals[S.chIdx + 1]; next = nextCh.lessons[0]; nextCi = S.chIdx + 1; }
    $('zlPassTxt').textContent = next ? ('+' + PASS_POINTS + ' 积分已入账，「' + next.lessonTitle + '」已就绪。') : ('+' + PASS_POINTS + ' 积分已入账。当前内容已全部通关，后续章节制作中。');
    $('zlPassNext').textContent = next ? '进入下一关 →' : '知道了';
    $('zlPassNext').onclick = function () {
      $('zlPassVeil').classList.remove('zl-show');
      if (next) openLesson(nextCh, nextCi, next);
    };
    $('zlPassStay').onclick = function () { $('zlPassVeil').classList.remove('zl-show'); };
    $('zlPassVeil').classList.add('zl-show');
  }

  /* ===== 进入某节 ===== */
  function openLesson(ch, chIdx, lesson) {
    S.ch = ch; S.chIdx = chIdx; S.lesson = lesson;
    applySegs(lesson);
    S.itemIdx = 0; S.done = false; S.cur = 0; S.clipEnd = 0; S.playing = false;
    S.startTs = Date.now(); S.wrongFirst = 0;
    clearInterval(S.timer);
    var rec = lessonRec(lesson.id) || {};
    S.peak = rec.peak || 0;
    S.watched = !!rec.watched || !!rec.done;
    PROG.lastChapterId = ch.id; PROG.lastLessonId = lesson.id;
    saveProg(); touchStreak();
    renderTop();
    renderMap();
    $('zlHandoutBody').innerHTML = '<div class="zl-rich">' + (lesson.notes || '讲义随本节内容加载…') + '</div>';
    buildVideo();
    wireSeekBar();
    renderSegbar();
    /* v2：单一主线——默认先看讲义，主按钮引导去做随堂题 */
    Array.prototype.forEach.call($('zlTabs').children, function (x) { x.classList.toggle('zl-on', x.dataset.t === 'handout'); });
    $('zlHandoutPane').style.display = 'block';
    $('zlQuizPane').style.display = 'none';
    $('zlTabAna').style.display = (isMobile() && lesson.layer !== 'liaowang') ? 'block' : 'none';
    renderQuiz();
    if (lesson.layer !== 'liaowang') { setFlow(1); setAction('handout'); }
    immersion();
    if (isMobile()) $('zlDrawer').classList.remove('zl-open');
    window.scrollTo(0, 0);
  }

  /* ===== 手机返回：回首页 ===== */
  $('zlMBack').addEventListener('click', function () { location.href = './index.html'; });

  /* ===== 首次进入三步引导（v2 轻量） ===== */
  $('zlTourOk').addEventListener('click', function () {
    $('zlTour').classList.remove('zl-show');
    PROG.tourSeen = 1; saveProg();
  });
  function maybeTour() {
    if (PROG.tourSeen) return;
    $('zlTour').classList.add('zl-show');
  }

  /* ===== 启动：直接进当前关（第一个未通关的保底层） ===== */
  loadProg();
  Promise.all([
    fetch(DATA_URL, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); }),
    fetch(SCRIPTS_URL, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (res) {
    DATA = res[0]; SCRIPTS = res[1];
    window.YCGK_ZILIAO_NEWBIE.data = DATA;
    window.YCGK_ZILIAO_NEWBIE.scripts = SCRIPTS;
    var reals = realChapters();
    var target = null, tCh = null, tCi = 0;
    if (PROG.lastLessonId) {
      reals.forEach(function (c, ci) {
        c.lessons.forEach(function (l) {
          if (l.id === PROG.lastLessonId && !(PROG.lessons[l.id] && PROG.lessons[l.id].done)) { target = l; tCh = c; tCi = ci; }
        });
      });
    }
    if (!target) {
      for (var i = 0; i < reals.length && !target; i++) {
        if (!chapterOpen(i)) break;
        var order = reals[i].lessons.slice().sort(function (a, b2) {
          var w = { baodi: 0, yanshen: 1, liaowang: 2 };
          return (Object.prototype.hasOwnProperty.call(w, a.layer) ? w[a.layer] : 9) - (Object.prototype.hasOwnProperty.call(w, b2.layer) ? w[b2.layer] : 9);
        });
        for (var k = 0; k < order.length && !target; k++) {
          if (!(PROG.lessons[order[k].id] && PROG.lessons[order[k].id].done)) { target = order[k]; tCh = reals[i]; tCi = i; }
        }
      }
    }
    if (!target && reals.length) { tCh = reals[0]; target = tCh.lessons[0]; tCi = 0; }
    if (target) { openLesson(tCh, tCi, target); maybeTour(); }
  }).catch(function () {
    document.querySelector('.zl-bench').insertAdjacentHTML('beforebegin', '<p class="zl-load-err">内容加载失败，请刷新重试</p>');
  });
})();
