/* 今日动作统一标记 v1（2026-12-22 P0 改版）
   各页完成动作时调用 window.ycAct(name) 写当日标记；首页/个人中心读 ycActDone(name) 渲染状态。
   另提供 ycRegCount(cb)：读 textdb 注册台账 ycgk-reg-v1，r 的 key 数即真实注册人数，失败回调 0。 */
(function () {
  'use strict';
  var KEY = 'yc-action-daily-v1';
  var NAMES = { mock: 1, listen: 1, moxie: 1, ai: 1, newbie: 1, hn: 1 };

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.d === today() && v.f && typeof v.f === 'object') return v;
    } catch (e) {}
    return { d: today(), f: {} };
  }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }

  /* 标记某动作今日已完成（幂等，可重复调用） */
  window.ycAct = function (name) {
    if (!NAMES[name]) return;
    var v = read();
    v.f[name] = true;
    write(v);
  };
  /* 查询某动作今日是否已完成 */
  window.ycActDone = function (name) {
    if (!NAMES[name]) return false;
    var v = read();
    return !!(v.f && v.f[name]);
  };

  /* 内测名额真实进度：textdb 单一数据源，60s 内存缓存；读不到回调 0（调用方隐藏进度条并报备） */
  var regCache = { t: 0, n: -1 };
  window.ycRegCount = function (cb) {
    if (regCache.n >= 0 && Date.now() - regCache.t < 60000) { try { cb(regCache.n); } catch (e) {} return; }
    try {
      fetch('https://textdb.online/ycgk-reg-v1')
        .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
        .then(function (d) {
          var n = 0;
          if (d && d.v === 1 && d.r && typeof d.r === 'object') n = Object.keys(d.r).length;
          if (n > 0) { regCache = { t: Date.now(), n: n }; }
          try { cb(n); } catch (e) {}
        })
        .catch(function () { try { cb(0); } catch (e) {} });
    } catch (e) { try { cb(0); } catch (e2) {} }
  };
})();
