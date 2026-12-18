/* 亿成公考 · 行测/职测切换 v1（2026-12-18 站长令）
   题库(#/qbank)与专项练习(#/special)两页顶部统一切换【行测学习】【职测学习】：
   1) 按题目 exam 标签过滤，仅透出当前分类适用题；无标签/通用题两边都出；
   2) 刷题记录、正确率、错题本按分类分开统计（职测用带 :zc 后缀的独立键，行测沿用原键，老数据自然归行测）；
   3) 两页复用同一套过滤与切换逻辑；规则正则集中在下方常量，站长可随时调整。
   仅本文件 + index.html 最小接线 + sw.js 版本抬升，题目数据零改动。 */
window.YCXCZC = (function () {
  'use strict';
  var CAT_KEY = 'ycgk-xczc-cat-v1';
  /* 分类标签规则（exam 字段为脏数据，规则集中此处便于调整）：
     职测：事业编/事业单位/职测/医疗编/医疗卫生等；
     行测：国考/省考/公务员/行测/行政职业能力/选调/公考真题/联考/预测等；
     其余（空、通用基础、教师编、军队文职、央国企、社区、三支一扶及无法判断的整卷名）= 双边通用，两边都透出。 */
  var ZC_RE = /事业编|事业单位|职测|医疗编|医疗卫生|卫生/;
  var XC_RE = /国考|省考|公务员|行测|行政职业能力|选调|公考真题|联考|预测/;
  function get() {
    try { return localStorage.getItem(CAT_KEY) === 'zc' ? 'zc' : 'xc'; } catch (e) { return 'xc'; }
  }
  function set(cat) {
    try { localStorage.setItem(CAT_KEY, cat === 'zc' ? 'zc' : 'xc'); } catch (e) {}
  }
  /* 单题是否属于当前分类：职测标签仅职测；行测标签仅行测；其余通用两边都出 */
  function matchQ(q) {
    var e = (q && q.exam) ? String(q.exam) : '';
    if (!e) return true;
    if (ZC_RE.test(e)) return get() === 'zc';
    if (XC_RE.test(e)) return get() === 'xc';
    return true;
  }
  /* 统计键后缀：职测 :zc，行测原键（老数据归行测） */
  function studySuffix() { return get() === 'zc' ? ':zc' : ''; }
  /* 按分类记忆的轻量偏好（题量/难度档等）：键 yc-xczc-pref-<cat>-<k> */
  function pref(k, v) {
    var key = 'yc-xczc-pref-' + get() + '-' + k;
    if (typeof v === 'undefined') { try { return localStorage.getItem(key); } catch (e) { return null; } }
    try { localStorage.setItem(key, String(v)); } catch (e) {}
    return String(v);
  }
  /* 页顶切换条：两页复用；点击只改分类并回调重渲染，不改 hash */
  function bar(onChange) {
    var wrap = document.createElement('div');
    wrap.className = 'yc-xczc-bar';
    wrap.setAttribute('role', 'tablist');
    var btns = {};
    [['xc', '行测学习'], ['zc', '职测学习']].forEach(function (it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'yc-xczc-btn' + (get() === it[0] ? ' on' : '');
      b.textContent = it[1];
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', get() === it[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (get() === it[0]) return;
        set(it[0]);
        var bs = wrap.querySelectorAll('.yc-xczc-btn');
        for (var i = 0; i < bs.length; i++) {
          var on = bs[i] === b;
          bs[i].classList.toggle('on', on);
          bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
        }
        try { onChange(); } catch (e) {}
      });
      btns[it[0]] = b;
      wrap.appendChild(b);
    });
    wrap.__sync = function () {
      btns.xc.classList.toggle('on', get() === 'xc');
      btns.zc.classList.toggle('on', get() === 'zc');
      btns.xc.setAttribute('aria-selected', get() === 'xc' ? 'true' : 'false');
      btns.zc.setAttribute('aria-selected', get() === 'zc' ? 'true' : 'false');
    };
    return wrap;
  }
  return { get: get, set: set, matchQ: matchQ, studySuffix: studySuffix, pref: pref, bar: bar };
})();
