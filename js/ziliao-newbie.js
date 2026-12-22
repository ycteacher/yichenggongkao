/* ============================================================
   资料分析·菜鸟专区 独立脚本（v3 纵向单列流式，2026-12-22 站长拍板骨架）
   隔离约定：全部逻辑挂载 window.YCGK_ZILIAO_NEWBIE，不污染全局
   进度 key：ycgk-newbie-ziliao-progress-v1（独立，不混用数量专区/全站）
   错题 source 标签：newbie-ziliao
   积分：只调用站内既有 addPoints(n, reason, detail) 逻辑（本地键与全站一致），不改积分/商城
   v3 变更：新增第0关·名词认知（术语卡+易混词+5检测）；每关开头为什么学卡；
   讲义+视频+做题收进一张大卡；通关弹窗加「看我的总复盘」；辅助区（错题小本/误区避雷/快速回看）；
   新增 PROG.stats 首答正确率统计（仅新增字段，不动既有进度结构）
   ============================================================ */
(function () {
  'use strict';
  /* 对外命名空间（只读探测，不暴露写入口） */
  window.YCGK_ZILIAO_NEWBIE = window.YCGK_ZILIAO_NEWBIE || {};
  window.YCGK_ZILIAO_NEWBIE.version = 'v3';
  window.YCGK_ZILIAO_NEWBIE.progressKey = 'ycgk-newbie-ziliao-progress-v1';

  var DATA_URL = './site_data_json/newbie-ziliao/ziliao-newbie-v2.json?v=1';
  var SCRIPTS_URL = './site_data_json/newbie-ziliao/ziliao-newbie-scripts-v1.json';
  var K_PROG = 'ycgk-newbie-ziliao-progress-v1';
  var K_POINTS = 'yicheng-gk-points-v1';
  var K_CHK = 'yicheng-gk-points-chk-v1';
  var K_STUDY = 'yicheng-gk-study-v1';
  var K_WSRC = 'yicheng-gk-wrong-src-v1';
  var PASS_POINTS = 5;
  var SEGS = [['识别它', 0, 30], ['最笨第一步', 30, 95], ['变体长什么样', 95, 120]];
  function applySegs(lesson) {
    var sg = lesson && lesson.segs;
    if (Array.isArray(sg) && sg.length === 3 && sg.every(function (s) { return Array.isArray(s) && s.length === 3 && typeof s[1] === 'number' && typeof s[2] === 'number'; })) {
      SEGS = sg.map(function (s) { return [String(s[0]), s[1], s[2]]; });
    } else {
      SEGS = [['识别它', 0, 30], ['最笨第一步', 30, 95], ['变体长什么样', 95, 120]];
    }
  }

  /* ===== 每关一句话目标（关卡地图/路线条用） ===== */
  var GOALS = {
    mingci: '认清8个高频词，分清3组易混词',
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

  /* ===== 误区避雷专栏（静态内容） ===== */
  var PITFALLS = [
    '<b>增长率当增量用：</b>带%的是「率」，带单位的是「量」。增长30和增长30%差远了。',
    '<b>分母忘用基期：</b>增长率=增量÷基期，分母永远是「原来的」那个数。',
    '<b>同比环比混用：</b>同比跟去年比，环比跟上一期比，先看清跟谁比。',
    '<b>「累计」当「当月」：</b>材料里「1—9月累计420万」不是9月当月的数。',
    '<b>「增长到」当「增长了」：</b>增长到2倍=增长了100%；增长50%只是变成1.5倍。',
    '<b>单位没看清：</b>%、万吨、亿人次，先看单位再动笔，单位不同不能直接加减。',
    '<b>比重和增长率搞混：</b>比重是部分÷整体，跟时间变化无关；增长率才有同比环比。',
    '<b>综合题死磕：</b>综合分析先扫四个选项，挑最有把握的先判断，别从A硬磕到D。',
    '<b>精算到底：</b>资料分析算前两位就够选答案了，别列竖式精算。',
    '<b>平均数除反了：</b>月均=累计量÷月数，不是÷季度数；先想清楚「除以什么」。'
  ];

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
  function isMobile() { return window.matchMedia('(max-width: 767.9px)').matches; }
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
    p.stats = (p.stats && typeof p.stats === 'object') ? p.stats : {};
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
    /* 本关任一节已有进度也放行（兼容老用户） */
    var ch = realChapters()[ci];
    if (ch && ch.lessons.some(function (l) { return PROG.lessons[l.id] && PROG.lessons[l.id].done; })) return true;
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

  /* ===== 首答正确率统计（仅新增，不影响既有进度） ===== */
  function statRec(chId) {
    if (!PROG.stats[chId]) PROG.stats[chId] = { att: 0, ok: 0, seen: {} };
    if (!PROG.stats[chId].seen) PROG.stats[chId].seen = {};
    return PROG.stats[chId];
  }
  function statFirst(chId, key, correct) {
    var r = statRec(chId);
    if (r.seen[key]) return; /* 只记每题首次作答 */
    r.seen[key] = 1;
    r.att += 1;
    if (correct) r.ok += 1;
    saveProg();
  }
  function chRate(chId) {
    var r = PROG.stats[chId];
    if (!r || !r.att) return null;
    return Math.round(r.ok / r.att * 100);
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
  function myWrongList() {
    var out = [];
    try {
      var s = lsGet(K_STUDY) || {};
      var m = lsGet(K_WSRC) || {};
      var wq = Array.isArray(s.wrongQuestions) ? s.wrongQuestions : [];
      wq.forEach(function (qid) {
        if (m[qid] !== 'newbie-ziliao') return;
        /* qid: zlnewbie-<lessonId>-<idx> */
        var parts = qid.replace('zlnewbie-', '').split('-');
        var idx = parts.pop();
        var lessonId = parts.join('-');
        var ch = null, les = null;
        realChapters().forEach(function (c) {
          c.lessons.forEach(function (l) { if (l.id === lessonId) { ch = c; les = l; } });
        });
        if (!les) return;
        var it = les.items && les.items[+idx];
        if (!it) return;
        out.push({ qid: qid, ch: ch, lesson: les, item: it, idx: +idx });
      });
    } catch (e) {}
    return out;
  }

  /* ===== 运行态 ===== */
  var S = { ch: null, lesson: null, chIdx: 0, itemIdx: 0, done: false,
            cur: 0, peak: 0, watched: false, playing: false, clipEnd: 0, timer: null, video: null };

  function lessonRec(id) { return PROG.lessons[id] || null; }
  function simDur() { return S.lesson && S.lesson.simDur ? S.lesson.simDur : 120; }

  /* ===== 顶栏 / Hero / 路线条 ===== */
  function chLabel(ci) { return ci === 0 ? '第0关' : '第' + ci + '关'; }
  function renderTop() {
    var reals = realChapters();
    $('zlCrumbCh').textContent = S.ch ? chLabel(S.chIdx) + '·' + S.ch.name : '第X关';
    $('zlCrumbLes').textContent = S.lesson ? S.lesson.lessonTitle : '第X节';
    $('zlMProgTxt').textContent = chLabel(S.chIdx) + '/共' + reals.length + '关';
    $('zlMProgFill').style.width = Math.round(((S.chIdx + 1) / reals.length) * 100) + '%';
    $('zlHeroTxt').textContent = chLabel(S.chIdx) + '/共' + reals.length + '关';
    $('zlHeroFill').style.width = Math.round(((S.chIdx + 1) / reals.length) * 100) + '%';
    renderRouteBar();
    renderJump();
  }
  function renderRouteBar() {
    var reals = realChapters();
    var doneCount = reals.filter(chapterDone).length;
    $('zlRouteBar').textContent = '进度 ' + doneCount + '/' + reals.length + ' · 本关约' + estMin(S.lesson) + '分钟 · 本关只干一件事：' + goalText(S.ch);
  }
  function renderJump() {
    var box = $('zlJump'); box.innerHTML = '';
    realChapters().forEach(function (c, ci) {
      var done = chapterDone(c);
      var open = chapterOpen(ci);
      var isCur = S.ch && S.ch.id === c.id;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = (done ? 'zl-j-done' : '') + (isCur ? ' zl-j-cur' : '');
      b.textContent = (done ? '✓ ' : '') + chLabel(ci) + '·' + c.name;
      b.disabled = !open && !done;
      b.addEventListener('click', function () {
        if (!open && !done) { toast('先通关上一关'); return; }
        openLesson(c, ci, baodiLesson(c));
      });
      box.appendChild(b);
    });
  }

  /* ===== 沉浸提示 ===== */
  function immersion() {
    $('zlVeilTxt').innerHTML = esc(chLabel(S.chIdx) + ' · ' + (S.ch ? S.ch.name : '')) + '<small>' + esc(S.lesson ? S.lesson.lessonTitle : '') + '</small>';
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
      v.addEventListener('error', function () { toast('视频加载失败，请下拉刷新重试'); });
      box.appendChild(v);
      S.video = v;
      var pv = document.createElement('div');
      pv.style.cssText = 'position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;';
      pv.addEventListener('click', function (e) { e.stopPropagation(); togglePlay(); });
      box.appendChild(pv);
    } else {
      $('zlVideoWrap').style.display = 'none';
      return;
    }
    $('zlVideoWrap').style.display = 'block';
    var play = document.createElement('button');
    play.className = 'zl-vplay'; play.type = 'button'; play.id = 'zlVplay';
    play.setAttribute('aria-label', '播放'); play.textContent = '▶';
    play.addEventListener('click', togglePlay);
    box.appendChild(play);
    var ph = document.createElement('span');
    ph.className = 'zl-ph-t'; ph.id = 'zlVph';
    box.appendChild(ph);
  }
  function togglePlay() {
    if (S.video) {
      if (S.video.paused) { var pr = S.video.play(); if (pr && pr.catch) pr.catch(function () { toast('点一下视频画面即可播放'); }); S.playing = true; }
      else { S.video.pause(); S.playing = false; }
    } else {
      S.playing = !S.playing;
      if (S.playing) {
        S.timer = setInterval(function () {
          S.cur += 0.25;
          bumpPeak(S.cur / simDur());
          clipCheck();
          paintVideo();
          if (S.cur >= simDur()) { S.playing = false; clearInterval(S.timer); S.watched = true; persist(); paintVideo(); }
        }, 250);
      } else clearInterval(S.timer);
    }
    paintVideo();
  }
  function bumpPeak(r) {
    if (r > S.peak) { S.peak = r; persist(); }
  }
  function clipCheck() {
    if (S.clipEnd && S.cur >= S.clipEnd) {
      S.clipEnd = 0;
      if (S.video) S.video.pause(); else { S.playing = false; clearInterval(S.timer); }
      toast('老师讲到这里，听懂再继续');
      paintVideo();
    }
  }
  function seekTo(sec) {
    S.cur = sec;
    if (S.video) { try { S.video.currentTime = sec; } catch (e) {} }
    paintVideo();
  }
  function playClip(fromTs, toTs) {
    S.clipEnd = toTs;
    seekTo(fromTs);
    if (S.video) { var pr = S.video.play(); if (pr && pr.catch) pr.catch(function () {}); S.playing = true; }
    else if (!S.playing) togglePlay();
    paintVideo();
  }
  function paintVideo() {
    var t = $('zlVTime'), f = $('zlVFill'), p = $('zlVPeak'), play = $('zlVplay'), ph = $('zlVph');
    if (!t) return;
    t.textContent = fmt(S.cur) + ' / ' + fmt(curDur());
    f.style.width = Math.min(100, Math.round(S.cur / curDur() * 100)) + '%';
    p.textContent = '峰值' + Math.round(S.peak * 100) + '%';
    if (play) play.textContent = S.playing ? '❚❚' : '▶';
    if (ph) ph.style.display = (S.video || S.playing) ? 'none' : 'block';
  }
  function wireSeekBar() {
    var bar = document.querySelector('#zlVideoWrap .zl-vctrl .zl-bar');
    if (!bar) return;
    var dragging = false;
    function seekByEvent(e) {
      var r = bar.getBoundingClientRect();
      var ratio = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      seekTo(ratio * curDur());
    }
    bar.addEventListener('pointerdown', function (e) { dragging = true; seekByEvent(e); });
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

  /* ===== 引导式解析（三步：识别关键词→第一步→完整解法） ===== */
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
    return '<div class="zl-ana-h">引导式解析 · ' + esc(it.coreType || (S.lesson && S.lesson.coreType) || '') + '</div>' +
      '<div class="zl-step zl-kw"><div class="zl-st">第一步 · 识别关键词（圈四要素）</div><div class="zl-bd">' + kwTags(kws) + '</div></div>' +
      '<div class="zl-step"><div class="zl-st">第二步 · 第一步写什么</div><div class="zl-bd">' + fmtSteps(it.firstStep || '') + '</div></div>' +
      '<div class="zl-step"><div class="zl-st">第三步 · 完整解法</div><div class="zl-bd">' + esc(it.full || ('答案 ' + esc(it.options[it.correct]))) + '</div></div>' +
      (S.lesson && S.lesson.videoPath ? '<div class="zl-clip-note">答错时自动跳到老师讲题片段（' + (S.lesson.firstStepTs || 0) + 's 起，' + (it.endTs || (S.lesson.firstStepTs || 0) + 40) + 's 停）。<button type="button" data-replay>重听一遍</button></div>' : '');
  }
  function wireAna(root) {
    root.querySelectorAll('[data-replay]').forEach(function (b) {
      b.addEventListener('click', function () {
        var it = S.lesson.items[S.itemIdx];
        playClip(S.lesson.firstStepTs || 0, it.endTs || (S.lesson.firstStepTs || 0) + 40);
      });
    });
  }
  function renderAna(it) {
    var p = $('zlAnaInline');
    if (!it || (S.lesson.layer === 'liaowang')) { p.style.display = 'none'; p.innerHTML = ''; return; }
    p.innerHTML = anaHTML(it);
    wireAna(p);
    p.style.display = 'block';
    var d = $('zlDrawerBody');
    if (d) { d.innerHTML = anaHTML(it); wireAna(d); }
  }

  /* ===== 手机抽屉 ===== */
  function openDrawer() {
    if (!S.lesson || S.lesson.layer === 'liaowang') return;
    var d = $('zlDrawer');
    if (d) d.classList.add('zl-open');
  }
  function closeDrawer() { var d = $('zlDrawer'); if (d) d.classList.remove('zl-open'); }
  var dClose = $('zlDClose'); if (dClose) dClose.addEventListener('click', closeDrawer);

  /* ===== 随堂题（即点即判） ===== */
  function renderQuiz() {
    var items = S.lesson.items || [];
    if (!items.length) {
      $('zlQuizPane').style.display = 'none';
      $('zlActBtn').disabled = true; $('zlActBtn').textContent = '本节只读 · 不卡通关';
      $('zlMActBtn').disabled = true; $('zlMActBtn').textContent = '本节只读 · 不卡通关';
      $('zlCondHint').textContent = '';
      renderAna(null);
      return;
    }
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
    renderAna(null);
    setAction('idle');
    paintCond();
  }
  function answer(oi, btn) {
    if (S.done) return;
    touchStreak();
    var it = S.lesson.items[S.itemIdx];
    var qid = 'zlnewbie-' + S.lesson.id + '-' + S.itemIdx;
    statFirst(S.ch.id, qid, oi === it.correct);
    if (oi === it.correct) {
      btn.classList.add('zl-ok');
      Array.prototype.forEach.call($('zlQOpts').children, function (x) { x.disabled = true; });
      $('zlQFeed').textContent = '答对了 ✓';
      wrongRemove(qid);
      renderAna(null);
      var last = S.itemIdx >= (S.lesson.items || []).length - 1;
      if (last) { S.done = true; setAction('pass'); }
      else setAction('next');
    } else {
      btn.classList.add('zl-bad');
      Array.prototype.forEach.call($('zlQOpts').children, function (x) { if (x !== btn) x.disabled = true; });
      btn.disabled = false;
      S.wrongFirst = (S.wrongFirst || 0) + 1;
      $('zlQFeed').textContent = '答错了 · 解析已展开，可重新作答';
      wrongAdd(qid, 'newbie-ziliao');
      renderAna(it);
      if (S.lesson.videoPath) playClip(S.lesson.firstStepTs || 0, it.endTs || (S.lesson.firstStepTs || 0) + 40);
      setAction('retry');
      paintWrongCnt();
    }
  }
  function resetItem() {
    closeDrawer();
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
      btns.forEach(function (b) { b.classList.add('zl-go'); b.textContent = '我已看懂，去做随堂题 →'; b.onclick = function () { $('zlQuizPane').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    } else if (state === 'idle') {
      btns.forEach(function (b) { b.disabled = true; b.textContent = '请选择答案'; });
    } else if (state === 'retry') {
      btns.forEach(function (b) { b.classList.add('zl-re'); b.textContent = '重新作答'; b.onclick = function () { resetItem(); }; });
    } else if (state === 'next') {
      btns.forEach(function (b) { b.classList.add('zl-go'); b.textContent = '下一题 →'; b.onclick = function () { S.itemIdx++; renderQuiz(); }; });
    } else if (state === 'pass') {
      var reals = realChapters();
      var nx = reals[S.chIdx + 1];
      btns.forEach(function (b) {
        b.classList.add('zl-go');
        b.textContent = nx ? '解锁' + chLabel(S.chIdx + 1) + ' · ' + nx.name : '已完成全部关卡 🎉';
        b.onclick = doPass;
      });
    }
    paintCond();
  }
  function paintCond() {
    var el = $('zlCondHint');
    if (!S.lesson || !S.lesson.items || !S.lesson.items.length) { el.textContent = ''; return; }
    el.textContent = (!S.done && !S.watched && S.lesson.videoPath) ? '小贴士：看完讲解视频，做题更顺（不卡通关）' : '';
  }

  /* ===== 通关 ===== */
  function doPass() {
    if (!S.done) return;
    var rec = PROG.lessons[S.lesson.id] || {};
    if (!rec.done) {
      rec.done = 1; rec.ts = Date.now();
      PROG.lessons[S.lesson.id] = rec;
      saveProg();
      addPoints(PASS_POINTS, '材料专区通关', '「资料分析 · ' + (S.ch.name) + ' · ' + S.lesson.lessonTitle + '」通关 +' + PASS_POINTS);
      try { if (window.ycAct) ycAct('newbie'); } catch(e){}
    }
    var mins = S.startTs ? Math.max(1, Math.round((Date.now() - S.startTs) / 60000)) : 0;
    $('zlPassStat').textContent = '本关随堂题 ' + (S.lesson.items || []).length + ' 题全对 · 用时约 ' + mins + ' 分钟' +
      (S.wrongFirst ? ' · 中途答错 ' + S.wrongFirst + ' 次，错题已进错题小本' : ' · 一次全对，稳！');
    renderJump();
    renderOptional(S.ch, S.chIdx);
    var reals = realChapters();
    var next = null, nextCh = null, nextCi = 0;
    if (S.chIdx < reals.length - 1 && chapterOpen(S.chIdx + 1)) { nextCh = reals[S.chIdx + 1]; next = baodiLesson(nextCh); nextCi = S.chIdx + 1; }
    $('zlPassTxt').textContent = '+' + PASS_POINTS + ' 积分已入账（可去积分商城兑换好物）' + (next ? '，「' + next.lessonTitle + '」已就绪。' : '。当前内容已全部通关，后续章节制作中。');
    $('zlPassNext').textContent = next ? '进入' + chLabel(nextCi) + ' →' : '知道了';
    $('zlPassNext').onclick = function () {
      $('zlPassVeil').classList.remove('zl-show');
      if (next) openLesson(nextCh, nextCi, next);
    };
    $('zlPassReview').onclick = function () {
      $('zlPassVeil').classList.remove('zl-show');
      openReview();
    };
    $('zlPassStay').onclick = function () { $('zlPassVeil').classList.remove('zl-show'); };
    $('zlPassVeil').classList.add('zl-show');
  }

  /* ===== 总复盘 ===== */
  function openReview() {
    var reals = realChapters();
    var doneCh = reals.filter(chapterDone);
    var att = 0, ok = 0;
    reals.forEach(function (c) {
      var r = PROG.stats[c.id];
      if (r) { att += r.att; ok += r.ok; }
    });
    var rate = att ? Math.round(ok / att * 100) : null;
    var wrongs = myWrongList();
    /* 推荐回炉：已通关里正确率最低的 */
    var worst = null, worstRate = 101;
    doneCh.forEach(function (c) {
      var r = chRate(c.id);
      if (r !== null && r < 100 && r < worstRate) { worstRate = r; worst = c; }
    });
    var h = '<div class="zl-rv-stats">' +
      '<div class="zl-rv-stat"><b>' + doneCh.length + '/' + reals.length + '</b><span>已通关</span></div>' +
      '<div class="zl-rv-stat"><b>' + (rate === null ? '—' : rate + '%') + '</b><span>首答正确率</span></div>' +
      '<div class="zl-rv-stat"><b>' + wrongs.length + '</b><span>待消灭错题</span></div></div>';
    h += '<div class="zl-rv-sec"><h4>易错清单</h4>';
    if (wrongs.length) {
      h += '<ul>' + wrongs.slice(0, 5).map(function (w) {
        return '<li><b>' + esc(chLabel(reals.indexOf(w.ch)) + '·' + w.ch.name) + '</b>：' + esc(w.item.stem) + '</li>';
      }).join('') + (wrongs.length > 5 ? '<li>…共 ' + wrongs.length + ' 条，见「错题小本」</li>' : '') + '</ul>';
    } else {
      h += '<ul><li>暂无错题，保持住！</li></ul>';
    }
    h += '</div>';
    if (worst) {
      h += '<div class="zl-rv-sec"><h4>推荐回炉</h4><ul><li><b>' + esc(chLabel(reals.indexOf(worst)) + '·' + worst.name) + '</b>（首答正确率 ' + worstRate + '%），建议回去把随堂题再做一遍。</li></ul></div>';
    }
    $('zlReviewBody').innerHTML = h;
    $('zlReviewGo').style.display = worst ? 'block' : 'none';
    $('zlReviewGo').onclick = function () {
      $('zlReviewVeil').classList.remove('zl-show');
      if (worst) openLesson(worst, reals.indexOf(worst), baodiLesson(worst));
    };
    $('zlReviewClose').onclick = function () { $('zlReviewVeil').classList.remove('zl-show'); };
    $('zlReviewVeil').classList.add('zl-show');
  }
  $('zlAuxReview').addEventListener('click', openReview);

  /* ===== 为什么学卡 ===== */
  function renderWhy() {
    var w = S.ch && S.ch.why;
    if (!w) { $('zlWhyCard').style.display = 'none'; return; }
    $('zlWhyWhy').textContent = w.why;
    $('zlWhyHow').textContent = w.how;
    $('zlWhyWorth').textContent = w.worth;
    $('zlWhyCard').style.display = 'block';
  }
  $('zlWhyGo').addEventListener('click', function () {
    $('zlMainCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* ===== 辅助区：错题小本 / 误区避雷 ===== */
  function paintWrongCnt() {
    var n = myWrongList().length;
    $('zlWrongCnt').textContent = n ? n + ' 条' : '';
  }
  function renderWrongPanel() {
    var ws = myWrongList();
    var body = $('zlWrongBody');
    if (!ws.length) {
      body.innerHTML = '<div class="zl-wrong-empty">🎉 全对，没有错题！做错的题会自动收进这里。</div>';
      return;
    }
    var reals = realChapters();
    body.innerHTML = ws.map(function (w) {
      return '<div class="zl-wrong-item"><div class="zl-w-tag">' + esc(chLabel(reals.indexOf(w.ch)) + '·' + w.ch.name) + '</div>' +
        '<div class="zl-w-stem">' + esc(w.item.stem) + '</div>' +
        '<button type="button" data-wq="' + esc(w.qid) + '">去重做这道题 →</button></div>';
    }).join('');
    body.querySelectorAll('[data-wq]').forEach(function (b) {
      b.addEventListener('click', function () {
        var qid = b.getAttribute('data-wq');
        var parts = qid.replace('zlnewbie-', '').split('-');
        var idx = +parts.pop();
        var lessonId = parts.join('-');
        realChapters().forEach(function (c, ci) {
          c.lessons.forEach(function (l) {
            if (l.id === lessonId) {
              $('zlWrongPanel').style.display = 'none';
              openLesson(c, ci, l);
              S.itemIdx = Math.min(idx, (l.items || []).length - 1);
              renderQuiz();
              $('zlMainCard').scrollIntoView({ behavior: 'smooth' });
            }
          });
        });
      });
    });
  }
  $('zlAuxWrong').addEventListener('click', function () {
    var p = $('zlWrongPanel');
    var show = p.style.display === 'none';
    p.style.display = show ? 'block' : 'none';
    if (show) { renderWrongPanel(); p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  });
  $('zlWrongClose').addEventListener('click', function () { $('zlWrongPanel').style.display = 'none'; });
  $('zlAuxPit').addEventListener('click', function () {
    var p = $('zlPitPanel');
    var show = p.style.display === 'none';
    p.style.display = show ? 'block' : 'none';
    if (show) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('zlPitClose').addEventListener('click', function () { $('zlPitPanel').style.display = 'none'; });
  function renderPit() {
    $('zlPitList').innerHTML = PITFALLS.map(function (p) { return '<li>' + p + '</li>'; }).join('');
  }

  /* ===== 进入某关（纵向五步流） ===== */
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
    renderWhy();
    /* 大卡头 */
    $('zlMcHead').innerHTML = esc(chLabel(chIdx) + ' · ' + ch.name) + '<small>' + esc(lesson.lessonTitle) + ' · 预计' + estMin(lesson) + '分钟</small>';
    /* 认题型 */
    $('zlMcType').innerHTML = '<b>认题型：</b>' + esc(ch.note || lesson.coreType || '');
    /* 最笨步骤（讲义） */
    $('zlMcSteps').innerHTML = lesson.notes || '';
    /* 第0关：术语卡 + 易混词 */
    if (Array.isArray(lesson.terms) && lesson.terms.length) {
      $('zlTerms').style.display = 'grid';
      $('zlTerms').innerHTML = lesson.terms.map(function (t) {
        return '<div class="zl-term-card"><div class="zl-t-name">' + esc(t.term) + '</div>' +
          '<div class="zl-t-plain">' + esc(t.plain) + '</div>' +
          '<div class="zl-t-eg">举个例子：' + esc(t.eg) + '</div></div>';
      }).join('');
    } else { $('zlTerms').style.display = 'none'; $('zlTerms').innerHTML = ''; }
    if (Array.isArray(lesson.confusions) && lesson.confusions.length) {
      $('zlConfusions').style.display = 'grid';
      $('zlConfusions').innerHTML = lesson.confusions.map(function (c) {
        return '<div class="zl-conf-card"><div class="zl-c-vs">' + esc(c.a) + ' ≠ ' + esc(c.b) + '</div>' +
          '<div class="zl-c-diff">' + esc(c.diff) + '</div>' +
          '<div class="zl-c-eg">' + esc(c.eg) + '</div></div>';
      }).join('');
    } else { $('zlConfusions').style.display = 'none'; $('zlConfusions').innerHTML = ''; }
    buildVideo();
    wireSeekBar();
    renderSegbar();
    renderQuiz();
    renderOptional(ch, chIdx);
    paintWrongCnt();
    if (lesson.items && lesson.items.length) { setAction('handout'); }
    immersion();
    closeDrawer();
    window.scrollTo(0, 0);
  }

  /* ===== 延伸 / 瞭望（通关后选学，纵向排在大卡下方） ===== */
  function renderOptional(ch, chIdx) {
    var box = $('zlOptional'); box.innerHTML = '';
    var baodi = baodiLesson(ch);
    var passed = chapterDone(ch);
    ch.lessons.forEach(function (l) {
      if (l === baodi) return;
      var card = document.createElement('section');
      card.className = 'zl-opt-card ' + (l.layer === 'yanshen' ? 'zl-yanshen' : 'zl-liaowang');
      var tag = l.layer === 'yanshen' ? '延伸层 · 选学' : '瞭望层 · 只读';
      var inner = '<div class="zl-qno">' + tag + '</div><h3>' + esc(l.lessonTitle) + '</h3><div class="zl-rich">' + (l.notes || '') + '</div>';
      if (l.layer === 'yanshen' && Array.isArray(l.items) && l.items.length) {
        if (passed) {
          inner += '<div class="zl-opt-quiz"><div class="zl-qno">延伸随堂题 ' + l.items.length + ' 题（不计通关）</div><div class="zl-opts" data-optopts></div><div class="zl-qfeed" data-optfeed></div></div>';
        } else {
          inner += '<div class="zl-opt-quiz"><div class="zl-qno">延伸随堂题 · 先通关保底层再解锁</div><div style="font-size:12.5px;color:#7a8b80;margin-top:4px;">保底层＝先保证基础题不丢分，不追求偏难速算；通关后再选学延伸层。</div></div>';
        }
      }
      card.innerHTML = inner;
      box.appendChild(card);
      if (l.layer === 'yanshen' && passed && Array.isArray(l.items) && l.items.length) {
        var opts = card.querySelector('[data-optopts]');
        var feed = card.querySelector('[data-optfeed]');
        l.items.forEach(function (it) {
          it.options.forEach(function (op, oi) {
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = String.fromCharCode(65 + oi) + '．' + op;
            b.addEventListener('click', function () {
              Array.prototype.forEach.call(opts.children, function (x) { x.disabled = true; });
              if (oi === it.correct) { b.classList.add('zl-ok'); feed.textContent = '答对了 ✓'; }
              else { b.classList.add('zl-bad'); feed.textContent = '答错了 · 正确答案：' + it.options[it.correct] + '。' + (it.full || ''); }
            });
            opts.appendChild(b);
          });
        });
      }
    });
  }

  /* ===== 手机返回：回首页 ===== */
  $('zlMBack').addEventListener('click', function () { location.href = './index.html'; });

  /* ===== 首次进入三步引导 ===== */
  $('zlTourOk').addEventListener('click', function () {
    $('zlTour').classList.remove('zl-show');
    PROG.tourSeen = 1; saveProg();
  });
  function maybeTour() {
    if (PROG.tourSeen) return;
    $('zlTour').classList.add('zl-show');
  }

  /* ===== 启动：直接进当前关（第一个未通关的） ===== */
  loadProg();
  renderPit();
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
        var bl = baodiLesson(reals[i]);
        if (!(PROG.lessons[bl.id] && PROG.lessons[bl.id].done)) { target = bl; tCh = reals[i]; tCi = i; }
      }
    }
    if (!target && reals.length) { tCh = reals[0]; target = baodiLesson(tCh); tCi = 0; }
    if (target) { openLesson(tCh, tCi, target); maybeTour(); }
  }).catch(function () {
    document.querySelector('.zl-flow').insertAdjacentHTML('beforebegin', '<p class="zl-load-err">内容加载失败，请刷新重试</p>');
  });
})();
