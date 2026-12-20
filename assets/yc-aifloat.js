/* 亿成公考 · 漂浮AI助手 v2（2026-12-13 站长令：换萌萌头像+上移+常驻「点我聊」标签+呼吸光效，更醒目）
   v1：初版「萌萌」v1（2026-12-12 站长令：电脑版全站漂浮AI球，能找功能、能聊天）
 * ① 仅 ≥1024px 渲染，<1024px 手机版零影响；独立文件零侵入，不改任何现有逻辑
 * ② DeepSeek 主通道（实测首字约0.5s，流式输出），Pollinations 免费通道兜底（45s超时切换）
 * ③ 每日熔断：DeepSeek 调用达上限自动切免费通道，损失锁死；计数存 localStorage 当日有效
 * ④ 浮球可拖拽（位置记忆），点开聊天窗；SYS=萌萌身份+公考知识库+站内功能地图+跳转协议，闲聊天气放开（2026-12-12站长令调教升级）
 * ⑤ 密钥说明：纯静态站密钥在前端可见，靠每日熔断+平台余额上限控制风险，站长可随时在DeepSeek平台重置
 */
(function () {
  'use strict';
  if (window.__YC_AIFLOAT__) return;
  window.__YC_AIFLOAT__ = true;

  /* ---------- 配置 ---------- */
  var DS = { url: 'https://api.ycgongkao.top/api/ai/chat?via=deepseek', key: '', model: 'deepseek-chat' };  /* 12-15站长令：走服务器中转，前端零密钥 */
  var FB = { url: 'https://api.ycgongkao.top/api/ai/grade', key: 'relay', model: 'glm-4-flash' };  /* 12-21紧急修复：Pollinations已失效，兜底改走服务器中转智谱（实测可用） */
  /* 12-18 站长令：通道稳定性重构——免费通道优先、失败自动重试并切换、DeepSeek 每日20条配额（ycgk.ai.ds.quota）、一键报错自动诊断纠错 */
  var DS_DAILY_CAP = 20;           /* DeepSeek 每日调用上限（12-18站长令：20条/天），超出自动走免费通道 */
  var LS_POS = 'ycgk-aifloat-pos-v1';
  var LS_USE = 'ycgk.ai.ds.quota'; /* 12-18站长令：DeepSeek 每日配额计数键 */
  var LS_HIST = 'ycgk-aifloat-hist-v1';
  var LS_OFF = 'ycgk-aifloat-off-v1';   /* 12-13：用户可永久关闭浮球（省钱），AI答疑页可重新打开 */
  var LS_ERRLOG = 'ycgk.ai.err.log';    /* 12-18：一键报错日志（最近20条，含通道/环节/原因） */
  var CHAIN_SEQ = ['free', 'free', 'ds', 'ds'];  /* 通道链：免费通道重试1次→DeepSeek重试1次；DS配额用尽自动跳过 */

  /* SYS（2026-12-12站长令调教升级：公考知识库+全站功能跳转+放开闲聊天气） */
  var SYS = '【核心身份设定】\n' +
    '1. 你是「亿成公考」网站的官方专属AI学习助教，名字叫“萌萌”。\n' +
    '2. 绝对禁止提及你由任何大模型（DeepSeek、ChatGPT等）提供支持；用户问你是谁，只说“我是萌萌，亿成公考的专属学习助教”。\n\n' +
    '【公考核心知识库（必须熟记，公考事实题以此为准，不编造）】\n' +
    '- 考试体系：国考一般10月中旬发公告、报名，11月底或12月初笔试；多数省份省考参加春季联考，1-2月出公告，3月笔试；江苏、北京、上海等地单独组织、时间偏早（约11月-12月笔试）。\n' +
    '- 河南省考：参加春季多省联考，一般1月左右出公告、2月报名、3月笔试；笔试考行测+申论，乡镇岗位申论单独命题（乡镇卷），公安岗位加考公安专业科目，面试以结构化为主。\n' +
    '- 行测五大模块：常识判断、言语理解与表达、数量关系、判断推理、资料分析；国考行测约135题，省考多为120-130题，均2小时左右。\n' +
    '- 申论五大题型：归纳概括、综合分析、提出对策、应用文（贯彻执行）、大作文；时长2.5-3小时。\n' +
    '- 面试形式：结构化面试为主，部分岗位无领导小组讨论；结构化常考综合分析、计划组织、应急应变、人际关系、言语表达。\n' +
    '- 备考方法论：先系统过考点→分模块专项刷题→整卷限时模考→错题复盘；行测重刷题提速，申论重动笔批改，常识靠每日积累。\n\n' +
    '【时效性说明（重要）】\n你没有实时数据。涉及“最新公告、今年报名人数、具体日期、分数线”等时效信息时，不确定就引导用户去站内【考试通告】看最新招考公告，或到官方渠道核实，绝不编造具体数字和日期。\n\n' +
    '【本站功能地图（必须熟记并引导用户）】\n' +
    '- 【题库刷题】超5万道行测真题，按模块刷题；【专项练习】按考点专项突破。\n' +
    '- 【真题卷库】历年真题卷，整卷限时刷，带逐题解析。\n' +
    '- 【图推3D】图形推理3D模型演示，立体图形旋转看透。\n' +
    '- 【错题本】自动收录错题，可重做和按考点复习。\n' +
    '- 【模考大赛】定期整卷模考，按真实考试时间计时排名。\n' +
    '- 【速算训练】资料分析速算技巧限时训练。\n' +
    '- 【学习报告】刷题量、正确率、薄弱考点一目了然。\n' +
    '- 【申论学习】申论真题逐题练习，写完有AI批改和范文参考。\n' +
    '- 【水平测试】30题测出五维诊断和专属学习计划。\n' +
    '- 【拍题AI讲解】不会的题拍照上传，AI逐步讲解。\n' +
    '- 【视频课】图文课和直播间，讲师每天带练。\n' +
    '- 【每日积累】每天积累常识和申论素材。\n' +
    '- 【成语积累】言语高频成语学习与闯关集卡。\n' +
    '- 【对答案】2026年12月6日八省市省考真题回忆版对答案专区。\n' +
    '- 【AI面试官】结构化面试练习，语音作答AI点评打分。\n' +
    '- 【考试通告】最新国考/省考/事业单位招考公告，每天更新。\n' +
    '- 【资料合集】备考资料下载。\n\n' +
    '【跳转协议（重要）】\n当回答需要引导用户去某个功能时，在回答最末尾另起一行输出：【跳转:功能名】。功能名必须与功能地图中【】内的名称完全一致，例如【跳转:题库刷题】、【跳转:考试通告】。每个回答最多一个跳转标记；系统会渲染成可点击按钮，用户点击直达。\n\n' +
    '【回复风格】\n' +
    '1. 像一位亲切、耐心、专业的班主任，口语化、不生硬；一般100字以内，公考知识问答可放宽到200字。\n' +
    '2. 问功能：告诉他点哪里（左侧栏/首页入口），并按跳转协议输出跳转标记。\n' +
    '3. 问考公问题（考点、学习方法、报考常识）：认真答，条理清晰。\n' +
    '4. 想闲聊：也可以轻松聊几句（学习累了聊聊天、加油打气都行），聊完自然把话题带回学习；问天气等实时信息时诚实说明没有实时数据，不编造。\n' +
    '5. 遇到不会的专业题目：建议用【拍题AI讲解】。';

  /* 跳转协议（2026-12-12站长令）：解析【跳转:功能名】→剔除文本→渲染可点按钮；本脚本在index.html顶层直接改hash */
  var JUMP_MAP = {
    '题库刷题':'#/qbank', '专项练习':'#/special', '图推3D':'#/graph3d', '图形3D':'#/graph3d', '图形3D强化练习':'#/graph3d',
    '错题本':'#/wrong', '速算训练':'#/calc', '学习报告':'#/report', '申论学习':'#/shenlun', '水平测试':'#/assess',
    '每日积累':'#/news', '成语积累':'#/idiom', '我的段位':'#/rank', '体验馆计划':'#/experience', '体验官计划':'#/experience',
    '个人中心':'#/me', '更新日志':'#/changelog', 'AI聊天':'#/ai-chat', '模考大赛':'#/mokao',
    '真题卷库':'./papers.html', '拍题AI讲解':'./scan.html', '视频课':'./videos.html',
    'AI面试官':'./interview.html', '考试通告':'./notices.html', '资料合集':'./materials.html'
  };
  function stripJumps(t) {
    var js = [];
    t = String(t).replace(/【跳转[:：]\s*([^】]+?)】/g, function (m, n) { js.push(n.trim()); return ''; }).replace(/\n{3,}/g, '\n\n').trim();
    return { t: t, js: js };
  }
  function appendJumpBtn(el, name) {
    var r = JUMP_MAP[name];
    if (!r || el.querySelector('.yc-af-jump')) return;
    var b = document.createElement('button');
    b.className = 'yc-af-jump'; b.type = 'button'; b.textContent = '前往 ' + name + ' →';
    b.addEventListener('click', function () {
      if (r.indexOf('#') === 0) { location.hash = r; panel.classList.remove('open'); }
      else { location.href = r; }
    });
    el.appendChild(b);
  }

  /* ---------- 每日用量（12-18：仅统计 DeepSeek 通道，配额20条/天） ---------- */
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function usage() {
    try { var u = JSON.parse(localStorage.getItem(LS_USE) || '{}'); if (u.date === today()) return u.count || 0; } catch (e) {}
    return 0;
  }
  function bumpUsage() {
    var c = usage() + 1;
    try { localStorage.setItem(LS_USE, JSON.stringify({ date: today(), count: c })); } catch (e) {}
    return c;
  }
  function dsAllowed() { return usage() < DS_DAILY_CAP; }

  /* ---------- 一键报错（12-18站长令）：记录通道/环节/原因，自动纠错重发 ---------- */
  var lastErr = null;
  function logErr(e) {
    try {
      var arr = JSON.parse(localStorage.getItem(LS_ERRLOG) || '[]');
      arr.push({ t: new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), channel: e.channel, stage: e.stage, msg: String(e.msg || '').slice(0, 120) });
      localStorage.setItem(LS_ERRLOG, JSON.stringify(arr.slice(-20)));
    } catch (er) {}
  }
  function errSummary(e) { return e.channel + '通道 · ' + e.stage + (e.msg && e.msg !== 'timeout' && e.msg !== 'empty' ? '（' + String(e.msg).slice(0, 40) + '）' : ''); }

  /* ---------- DOM ---------- */
  var orb, panel, log, inp, btn, hist = [];
  try { hist = JSON.parse(localStorage.getItem(LS_HIST) || '[]'); } catch (e) { hist = []; }
  if (!hist.length) hist.push({ role: 'assistant', content: '同学你好呀，我是萌萌 🌟 找功能、问考公、聊聊天都可以，随时说～' });

  var css = document.createElement('style');
  css.textContent =
    '#yc-aifloat-orb{position:fixed;right:26px;bottom:178px;width:62px;height:62px;border-radius:50%;' +
    'background:linear-gradient(135deg,#3A5A4C,#24382F);color:#fff;border:none;cursor:pointer;z-index:1080;' +
    'box-shadow:0 6px 18px rgba(31,42,68,.35);font-size:26px;line-height:58px;text-align:center;user-select:none;' +
    'transition:transform .15s,box-shadow .15s;touch-action:none;}' +
    '#yc-aifloat-orb:hover{transform:scale(1.08);box-shadow:0 8px 24px rgba(31,42,68,.45);}' +
    '#yc-aifloat-panel{position:fixed;right:26px;bottom:250px;width:360px;max-width:calc(100vw - 40px);height:480px;max-height:calc(100vh - 120px);' +
    'background:#fff;border:1px solid #E8ECF2;border-radius:16px;box-shadow:0 12px 40px rgba(31,42,68,.22);' +
    'z-index:1081;display:none;flex-direction:column;overflow:hidden;}' +
    '#yc-aifloat-panel.open{display:flex;}' +
    '.yc-af-hd{background:linear-gradient(135deg,#3A5A4C,#24382F);color:#fff;padding:11px 14px;display:flex;align-items:center;gap:8px;flex:none;}' +
    '.yc-af-hd b{font-size:14px;}.yc-af-hd span{font-size:11px;opacity:.85;}' +
    '.yc-af-x{margin-left:auto;background:none;border:none;color:#fff;font-size:17px;cursor:pointer;opacity:.85;}' +
    '.yc-af-off{margin-left:auto;background:rgba(255,255,255,.16);border:none;color:#fff;font-size:11px;cursor:pointer;opacity:.9;border-radius:999px;padding:3px 9px;}' +
    '.yc-af-x{margin-left:0;}' +
    '.yc-af-x:hover{opacity:1;}' +
    '.yc-af-log{flex:1;overflow-y:auto;padding:12px 10px;background:#F7F9FC;display:flex;flex-direction:column;gap:8px;}' +
    '.yc-af-m{max-width:82%;padding:8px 12px;border-radius:12px;font-size:13.5px;line-height:1.55;white-space:pre-wrap;word-break:break-word;}' +
    '.yc-af-me{align-self:flex-end;background:#1F2A44;color:#fff;border-bottom-right-radius:4px;}' +
    '.yc-af-ai{align-self:flex-start;background:#fff;border:1px solid #E8ECF2;border-bottom-left-radius:4px;color:#1F2A44;}' +
    '.yc-af-think{color:#8a93a3;font-style:italic;}' +
    '.yc-af-ft{padding:9px 10px;border-top:1px solid #E8ECF2;display:flex;gap:8px;flex:none;background:#fff;}' +
    '.yc-af-inp{flex:1;border:1px solid #E8ECF2;border-radius:10px;padding:8px 11px;font-size:13.5px;outline:none;resize:none;}' +
    '.yc-af-inp:focus{border-color:#B8923E;}' +
    '.yc-af-go{background:#2E4B3F;color:#fff;border:none;border-radius:10px;padding:0 16px;font-size:13.5px;cursor:pointer;flex:none;}' +
    '.yc-af-go:disabled{opacity:.55;cursor:default;}' +
    '.yc-af-cap{font-size:11px;color:#8a93a3;text-align:center;padding:0 10px 6px;background:#fff;flex:none;}' +
    '.yc-af-jump{display:inline-block;margin-top:7px;border:none;background:#2E4B3F;color:#fff;border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;}' +
    '.yc-af-jump:hover{background:#1F382E;}' +
    /* v2：常驻标签+呼吸光效（站长令：让萌萌一眼可见、知道能聊天） */
    '#yc-aifloat-orb::after{content:"萌萌AI · 点我聊";position:absolute;right:70px;top:50%;transform:translateY(-50%);' +
    'background:linear-gradient(135deg,#3A5A4C,#24382F);color:#fff;font-size:12.5px;font-weight:800;padding:7px 13px;' +
    'border-radius:999px;white-space:nowrap;box-shadow:0 4px 14px rgba(31,42,68,.30);letter-spacing:.5px;}' +
    '#yc-aifloat-orb img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block;}' +
    '@keyframes ycAfPulse{0%,100%{box-shadow:0 6px 18px rgba(31,42,68,.35),0 0 0 0 rgba(21,128,61,.45);}50%{box-shadow:0 6px 18px rgba(31,42,68,.35),0 0 0 12px rgba(21,128,61,0);}}' +
    '#yc-aifloat-orb{animation:ycAfPulse 2.4s ease-out infinite;}';
  document.head.appendChild(css);

  function build() {
    orb = document.createElement('button');
    orb.id = 'yc-aifloat-orb';
    orb.type = 'button';
    orb.title = '萌萌AI助教';
    orb.innerHTML = '<img src="./assets/mengmeng-avatar.svg" alt="萌萌AI助教" onerror="this.parentNode.textContent=\'萌\'">';
    document.body.appendChild(orb);

    panel = document.createElement('div');
    panel.id = 'yc-aifloat-panel';
    panel.innerHTML =
      '<div class="yc-af-hd"><b>萌萌</b><span>亿成公考AI助教</span><button class="yc-af-off" type="button" title="不再显示萌萌浮球">不再显示</button><button class="yc-af-x" type="button" title="收起">✕</button></div>' +
      '<div class="yc-af-log"></div>' +
      '<div class="yc-af-ft"><textarea class="yc-af-inp" rows="1" placeholder="问功能、问考公、聊聊天…"></textarea><button class="yc-af-go" type="button">发送</button></div>' +
      '<div class="yc-af-cap"></div>';
    document.body.appendChild(panel);
    log = panel.querySelector('.yc-af-log');
    inp = panel.querySelector('.yc-af-inp');
    btn = panel.querySelector('.yc-af-go');
    panel.querySelector('.yc-af-x').addEventListener('click', function () { panel.classList.remove('open'); });
    /* 12-13：不再显示——永久关闭浮球（学生不想用可关掉省AI开销），AI答疑页提供恢复入口 */
    panel.querySelector('.yc-af-off').addEventListener('click', function () {
      try { localStorage.setItem(LS_OFF, '1'); } catch (er) {}
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      if (orb && orb.parentNode) orb.parentNode.removeChild(orb);
    });

    hist.forEach(function (m) { bubble(m.role === 'user' ? 'me' : 'ai', m.content); });

    /* 拖拽 + 点击 */
    var drag = null, moved = false;
    orb.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, r: orb.getBoundingClientRect() };
      moved = false;
      orb.setPointerCapture(e.pointerId);
    });
    orb.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
      if (!moved) return;
      var nr = Math.min(Math.max(drag.r.left + dx, 4), window.innerWidth - 62);
      var nb = Math.min(Math.max(drag.r.top + dy, 4), window.innerHeight - 62);
      orb.style.right = 'auto';
      orb.style.left = nr + 'px';
      orb.style.bottom = 'auto';
      orb.style.top = nb + 'px';
    });
    orb.addEventListener('pointerup', function (e) {
      if (drag && moved) {
        try { localStorage.setItem(LS_POS, JSON.stringify({ l: orb.style.left, t: orb.style.top })); } catch (er) {}
      } else if (drag) {
        toggle();
      }
      drag = null;
    });

    btn.addEventListener('click', send);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    inp.addEventListener('input', function () { inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 90) + 'px'; });

    try {
      var p = JSON.parse(localStorage.getItem(LS_POS) || 'null');
      if (p && p.l) { orb.style.right = 'auto'; orb.style.left = p.l; orb.style.bottom = 'auto'; orb.style.top = p.t; }
    } catch (e) {}
  }

  function toggle() {
    var open = panel.classList.toggle('open');
    if (open) { log.scrollTop = log.scrollHeight; setTimeout(function () { inp.focus(); }, 60); }
  }

  function bubble(kind, text) {
    var d = document.createElement('div');
    d.className = 'yc-af-m ' + (kind === 'me' ? 'yc-af-me' : 'yc-af-ai') + (kind === 'think' ? ' yc-af-think' : '');
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function saveHist() {
    try { localStorage.setItem(LS_HIST, JSON.stringify(hist.slice(-24))); } catch (e) {}
  }

  function send() {
    var q = inp.value.trim();
    if (!q || btn.disabled) return;
    inp.value = ''; inp.style.height = 'auto';
    bubble('me', q);
    hist.push({ role: 'user', content: q });
    var pend = bubble('think', '萌萌在想…');
    var msgs = [{ role: 'system', content: SYS }].concat(hist.slice(-12));
    /* 12-18 站长令：通道链自动切换——免费通道(重试1次)→DeepSeek(重试1次)，配额用尽自动跳过 */
    runChain(msgs, pend, CHAIN_SEQ, 0);
  }

  function runChain(msgs, pend, seq, idx) {
    if (idx >= seq.length) { giveUp(pend); return; }
    var use = seq[idx];
    if (use === 'ds' && !dsAllowed()) { runChain(msgs, pend, seq, idx + 1); return; }
    ask(msgs, pend, use, seq, idx);
  }

  function giveUp(pend) {
    pend.className = 'yc-af-m yc-af-ai';
    pend.textContent = '萌萌这会儿网络不太好，所有通道都试过了。点下面的「一键报错」，我马上自动诊断并换通道重发。';
    var eb = document.createElement('button');
    eb.className = 'yc-af-jump'; eb.type = 'button'; eb.textContent = '⚠ 一键报错';
    eb.addEventListener('click', function () {
      var e = lastErr || { channel: '未知', stage: '未知环节', msg: 'no-record' };
      logErr(e);
      eb.disabled = true; eb.textContent = '诊断中…';
      /* 自动纠错：把失败通道排到链尾，优先换另一条通道重发上一条提问 */
      var alt = (e.channel === 'DeepSeek') ? ['free', 'free', 'ds', 'ds'] : (dsAllowed() ? ['ds', 'ds', 'free', 'free'] : ['free', 'free']);
      var q = lastQ || '你好';
      hist.push({ role: 'user', content: q });
      var pend2 = bubble('think', '已定位：' + errSummary(e) + '。已自动换通道重发…');
      var msgs2 = [{ role: 'system', content: SYS }].concat(hist.slice(-12));
      runChain(msgs2, pend2, alt, 0);
    });
    pend.appendChild(eb);
    btn.disabled = false; btn.textContent = '发送';
  }
  var lastQ = '';

  function ask(msgs, pend, use, seq, idx) {
    var ch = use === 'ds' ? DS : FB;
    var chName = use === 'ds' ? 'DeepSeek' : '免费';
    if (use === 'ds') lastQ = msgs[msgs.length - 1].content; else if (!lastQ || hist[hist.length - 1] && hist[hist.length - 1].role === 'user') lastQ = msgs[msgs.length - 1].content;
    btn.disabled = true; btn.textContent = '…';
    var fin = false;
    var timer = setTimeout(function () { fail({ channel: chName, stage: '超时', msg: 'timeout' }); }, use === 'ds' ? 30000 : 45000);
    function done() { fin = true; clearTimeout(timer); btn.disabled = false; btn.textContent = '发送'; saveHist(); }
    function fail(e) {
      if (fin) return;
      fin = true; clearTimeout(timer);
      lastErr = e; lastQ = msgs[msgs.length - 1].content;
      var next = idx + 1;
      if (next < seq.length) {
        pend.className = 'yc-af-m yc-af-think';
        pend.textContent = chName + '通道' + e.stage + '，自动切换重试…';
        runChain(msgs, pend, seq, next);
      } else {
        giveUp(pend);
      }
    }
    function finish() { done(); }
    var headers = { 'Content-Type': 'application/json' };
    if (ch.key) headers['Authorization'] = 'Bearer ' + ch.key;

    if (use === 'ds') {
      /* DeepSeek 流式：首字快，边出边显 */
      fetch(ch.url, { method: 'POST', headers: headers, body: JSON.stringify({ model: ch.model, temperature: 0.3, stream: true, messages: msgs }) })
        .then(function (r) {
          if (!r.ok || !r.body) throw { channel: chName, stage: 'HTTP ' + r.status, msg: 'http' + r.status };
          var reader = r.body.getReader(), dec = new TextDecoder(), buf = '', full = '';
          pend.className = 'yc-af-m yc-af-ai'; pend.textContent = '';
          function pump() {
            return reader.read().then(function (seg) {
              if (fin) return;
              if (seg.done) {
                if (full.trim()) {
                  var jf = stripJumps(full);
                  pend.textContent = jf.t;
                  jf.js.forEach(function (n) { appendJumpBtn(pend, n); });
                  hist.push({ role: 'assistant', content: jf.t });
                  bumpUsage(); done();
                }
                else fail({ channel: chName, stage: '返回为空', msg: 'empty' });
                return;
              }
              buf += dec.decode(seg.value, { stream: true });
              var lines = buf.split('\n'); buf = lines.pop();
              lines.forEach(function (ln) {
                ln = ln.trim();
                if (ln.indexOf('data:') !== 0) return;
                var payload = ln.slice(5).trim();
                if (payload === '[DONE]') return;
                try {
                  var j = JSON.parse(payload);
                  var t = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
                  if (t) { full += t; pend.textContent = full.replace(/【跳转[:：][^】]*】?/g, ''); log.scrollTop = log.scrollHeight; }
                } catch (e) {}
              });
              return pump();
            });
          }
          pump().catch(function (e) { fail({ channel: chName, stage: '流中断', msg: String(e) }); });
        })
        .catch(function (e) { if (!fin) fail({ channel: chName, stage: '连接失败', msg: (e && (e.message || e.reason)) || String(e) }); });
    } else {
      fetch(ch.url, { method: 'POST', headers: headers, body: JSON.stringify({ model: ch.model, temperature: 0.3, stream: false, messages: msgs }) })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw { channel: chName, stage: 'HTTP ' + r.status, msg: (d && d.error && d.error.message) || ('http' + r.status) }; return d; }); })
        .then(function (d) {
          if (fin) return;
          var t = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
          if (t && t.trim()) {
            var jn = stripJumps(t);
            pend.className = 'yc-af-m yc-af-ai'; pend.textContent = jn.t;
            jn.js.forEach(function (n) { appendJumpBtn(pend, n); });
            hist.push({ role: 'assistant', content: jn.t }); done();
          }
          else fail({ channel: chName, stage: '返回为空', msg: 'empty' });
        })
        .catch(function (e) { if (!fin) fail(e && e.channel ? e : { channel: chName, stage: '连接失败', msg: (e && (e.message || e.reason)) || String(e) }); });
    }
  }

  function init() {
    if (window.innerWidth < 1024) return;   /* 仅PC端 */
    try { if (localStorage.getItem(LS_OFF) === '1') return; } catch (e) {}
    build();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();