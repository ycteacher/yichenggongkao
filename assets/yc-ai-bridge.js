/* ============================================================
   亿成公考 · AI 能力桥接 v1（yc-ai-bridge.js）
   改版三期（2026-12-28 站长授权）：
   ① 速算手写 AI 判错搬上网页端/手机端——灵光 App 内已有
      window.lingguang.ai.vllm 桥；普通浏览器没有，补一个网页版
      桥：笔迹图直接调站内 AI 看图中转（GLM-4V，密钥只在服务器，
      前端零密钥），返回格式与 App 桥一致（{content:"…"}），
      React 判错解析逻辑零改动。
   ② 按人每日限额（window.ycAIQuota）：AI 批改/智能分析每人
      每天 5 次（申论 AI 批阅 / 综应 AI 批阅 / 面试 AI 批改 /
      AI 智能分析共用一个池）；速算 AI 判错单独 10 次/天
      （高频练习环节，独立计数不挤占批改额度）。
      计数存本机 localStorage，超限给友好提示。
   依赖：无。加载时机：须先于主 React 包执行（defer 顺序保证）。
   ============================================================ */
(function () {
  'use strict';

  /* ---------- ① 速算手写 AI 判错 · 网页版桥 ---------- */
  var BRIDGE_VER = 'v1';
  function ensureLingguang() {
    if (!window.lingguang) window.lingguang = {};
    if (!window.lingguang.ai) window.lingguang.ai = {};
  }
  function isDataUrl(s) { return typeof s === 'string' && s.indexOf('data:image/') === 0; }

  function polyfill() {
    ensureLingguang();
    /* App 桥已提供的能力不覆盖 */
    if (typeof window.lingguang.uploadImage !== 'function') {
      window.lingguang.uploadImage = function (o) {
        var f = o && o.filePath;
        if (!isDataUrl(f)) return Promise.reject(new Error('unsupported image'));
        /* 网页版不落服务器图床：直接把 base64 图传给看图中转 */
        return Promise.resolve({ url: f });
      };
    }
    if (typeof window.lingguang.ai.vllm !== 'function') {
      window.lingguang.ai.vllm = function (o) {
        var img = '', txt = '';
        (o && o.content ? o.content : []).forEach(function (c) {
          if (!c) return;
          if (c.type === 'image') img = c.content || '';
          if (c.type === 'text') txt = c.content || '';
        });
        if (!isDataUrl(img)) return Promise.reject(new Error('no image'));
        /* 按人限次：速算判错独立 10 次/天 */
        if (window.ycAIQuota && !window.ycAIQuota.charge('suan')) {
          return Promise.reject(new Error('QUOTA_SUAN'));
        }
        return fetch('https://api.ycgongkao.top/api/ai/vision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{
              role: 'user',
              content: [
                { type: 'image_url', image_url: { url: img } },
                { type: 'text', text: txt }
              ]
            }]
          })
        }).then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        }).then(function (j) {
          var t = (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '';
          if (!t) throw new Error('empty');
          return { content: t };
        });
      };
    }
  }

  /* ---------- ② 按人每日限额 ---------- */
  var QKEY = 'yicheng-gk-ai-quota-v1';
  var LIMITS = { main: 5, suan: 10 };   /* main=批改/分析共用池；suan=速算判错 */
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(QKEY) || 'null');
      if (!v || v.d !== today() || typeof v.main !== 'number') v = { d: today(), main: 0, suan: 0 };
      return v;
    } catch (e) { return { d: today(), main: 0, suan: 0 }; }
  }
  function save(v) { try { localStorage.setItem(QKEY, JSON.stringify(v)); } catch (e) {} }

  window.ycAIQuota = {
    /* 剩余次数；kind: 'main' | 'suan' */
    left: function (kind) {
      var k = kind || 'main';
      return Math.max(0, (LIMITS[k] || 0) - read()[k]);
    },
    /* 扣一次；返回 false 表示今日已用完 */
    charge: function (kind) {
      var k = kind || 'main';
      var v = read();
      if (v[k] >= (LIMITS[k] || 0)) return false;
      v[k] += 1;
      save(v);
      return true;
    },
    limit: function (kind) { return LIMITS[kind || 'main'] || 0; },
    used: function (kind) { return read()[kind || 'main'] || 0; }
  };

  polyfill();
})();
