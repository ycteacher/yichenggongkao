/* 亿成公考 · 河南本土特色题 v1（2026-12-18 站长令）
   河南专区(henan/index.html)入口卡 → 主站 #/qbank?henan=1 河南真题模式：
   1) 题池只收考过的原题：exam 字段含「河南」试卷名的真题（全库扫描 336 道：言语117/资料93/常识71/数量55，2016-2026）；
   2) 题卡与解析页展示来源标签（exam 原文，含「网友回忆版」照实显示）；
   3) 支持年份快筛（#/qbank?henan=1&year=2017，按 exam 中「YYYY年」提取比对）；
   4) 事业编河南真题暂缺，职测分类下如实标注「事业编真题暂缺，补充中」，不伪造数据。
   仅本文件 + index.html 最小接线 + henan/index.html 入口卡 + sw.js 版本抬升，题目数据零改动。 */
window.YCHENAN = (function () {
  'use strict';
  var RE = /河南/;
  /* 真实统计（2026-12-18 全库扫描 exam 含「河南」的考过原题，非估算） */
  var STATS = {
    total: 336,
    modules: { yanyu: 117, ziliao: 93, changshi: 71, shuliang: 55 },
    years: { '2016': 81, '2017': 99, '2018': 2, '2019': 94, '2020': 16, '2022': 12, '2023': 6, '2024': 2, '2025': 9, '2026': 15 }
  };
  /* 河南模式开关：由 index.html render() 在 #/qbank?henan=1 路由时设置，离开路由置 null */
  function active() { return !!window.__ycHenan; }
  function year() { return (window.__ycHenan && window.__ycHenan.year) || ''; }
  function isHenanQ(q) { return !!(q && q.exam && RE.test(String(q.exam))); }
  /* 单题是否入当前河南池：exam 含「河南」；激活年份快筛时再按「YYYY年」比对 */
  function matchQ(q) {
    if (!active()) return true;
    if (!isHenanQ(q)) return false;
    var y = year();
    if (y) {
      var m = String(q.exam).match(/(\d{4})年/);
      if (!m || m[1] !== String(y)) return false;
    }
    return true;
  }
  /* 来源标签 HTML（题卡顶部 + 解析块共用；exam 原文照实展示） */
  function srcHtml(q) {
    if (!isHenanQ(q)) return '';
    return '<span class="yc-henan-src">📄 来源：' + esc(String(q.exam)) + '</span>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* 样式注入一次（河南横幅 + 来源标签，随组件走便于统一调整） */
  var styled = false;
  function ensureStyle() {
    if (styled) return;
    styled = true;
    var st = document.createElement('style');
    st.textContent = [
      '.yc-henan-banner{background:linear-gradient(120deg,#0F5C2E,#15803D 60%,#2FA35C);color:#fff;border-radius:14px;padding:18px 20px;margin:0 0 14px;}',
      '.yc-henan-banner h3{font-size:17px;font-weight:700;display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
      '.yc-henan-banner .yc-hn-sub{font-size:13px;opacity:.92;margin-top:6px;line-height:1.6}',
      '.yc-henan-banner .yc-hn-note{font-size:12px;opacity:.8;margin-top:6px}',
      '.yc-henan-years{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}',
      '.yc-henan-years button{border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.14);color:#fff;border-radius:999px;padding:4px 12px;font-size:12.5px;cursor:pointer;font-family:inherit}',
      '.yc-henan-years button:hover{background:rgba(255,255,255,.28)}',
      '.yc-henan-years button.on{background:#fff;color:#15803D;font-weight:600;border-color:#fff}',
      '.yc-henan-exit{display:inline-block;margin-top:10px;font-size:12.5px;color:#fff;opacity:.9;text-decoration:underline;cursor:pointer;background:none;border:none;padding:0;font-family:inherit}',
      '.yc-q-src{display:inline-block;font-size:12px;color:#15803D;background:#E7F4EC;border:1px solid #CBE7D6;border-radius:6px;padding:2px 8px;margin-bottom:8px;line-height:1.5}',
      '.yc-expl .yc-henan-src{display:inline-block;font-size:12px;color:#15803D;background:#E7F4EC;border:1px solid #CBE7D6;border-radius:6px;padding:2px 8px;margin-top:8px;line-height:1.5}'
    ].join('');
    document.head.appendChild(st);
  }
  /* 题库页河南横幅：真实题量 + 年份快筛 + 退出专区；onExit 回调由调用方决定（默认回 #/qbank） */
  function banner() {
    ensureStyle();
    var y = year();
    var box = document.createElement('div');
    box.className = 'yc-henan-banner';
    var modTxt = '言语理解 117 · 资料分析 93 · 常识判断 71 · 数量关系 55';
    box.innerHTML = '<h3>🦁 河南本土特色题 <span style="font-size:12px;font-weight:400;background:rgba(255,255,255,.2);border-radius:999px;padding:2px 10px">只收考过的原题</span></h3>' +
      '<div class="yc-hn-sub">共 ' + STATS.total + ' 道河南考卷真题（' + modTxt + '），每道题标注来源试卷与年份。</div>' +
      '<div class="yc-hn-note">事业编（职测）河南真题暂缺，补充中——当前池为河南省考等行测原卷。</div>' +
      '<div class="yc-henan-years" role="group" aria-label="年份快筛"></div>' +
      '<button type="button" class="yc-henan-exit">退出河南专区，回完整题库 ›</button>';
    var yrs = box.querySelector('.yc-henan-years');
    var mk = function (label, yv) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (y === yv) b.classList.add('on');
      b.addEventListener('click', function () {
        location.hash = yv ? ('#/qbank?henan=1&year=' + encodeURIComponent(yv)) : '#/qbank?henan=1';
      });
      yrs.appendChild(b);
    };
    mk('全部年份', '');
    Object.keys(STATS.years).sort().forEach(function (yy) { mk(yy + '年（' + STATS.years[yy] + '）', yy); });
    box.querySelector('.yc-henan-exit').addEventListener('click', function () { location.hash = '#/qbank'; });
    return box;
  }
  return { RE: RE, STATS: STATS, active: active, year: year, isHenanQ: isHenanQ, matchQ: matchQ, srcHtml: srcHtml, banner: banner };
})();
