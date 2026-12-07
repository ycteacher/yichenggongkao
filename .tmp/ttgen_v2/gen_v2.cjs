// 图推候选题生成器 v2（2026-12-06 紧急调整指令）
// 产能：每日600道候选题（简单270/中等210/难90/比较困难30）
// 铁律：只输出候选题JSON，绝不写线上题库；入库须经专家预审
// 用法：node gen_v2.cjs <YYYY-MM-DD> <outdir>
const fs = require('fs');
const path = require('path');

const dayStr = process.argv[2] || '2026-12-06';
const outDir = process.argv[3] || path.join(__dirname, 'out', dayStr);

// ---- 随机数（按日期播种，逐日不同）----
let seed = 0;
for (const ch of dayStr) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
if (seed <= 0) seed += 1;
let s = seed;
function rnd() { s = (s * 48271) % 2147483647; return s / 2147483647; }
function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function pick(arr) { return arr[ri(0, arr.length - 1)]; }
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---- SVG 基础 ----
function svgWrap(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="100%" style="max-width:120px;height:auto"><rect x="0" y="0" width="120" height="120" fill="white" stroke="#333" stroke-width="1"/>` + inner + `</svg>`;
}
// 散布槽位 3x3（间距35，元素直径≤26，最小间隙≥9px）
const SCATTER_SLOTS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) SCATTER_SLOTS.push([25 + c * 35, 25 + r * 35]);
// 换算题 4x3 格（间距30x35）
const CELLS = [];
for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) CELLS.push([15 + c * 30, 25 + r * 35]);
function polyPts(cx, cy, n, r, rot) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = (rot || 0) + i * 2 * Math.PI / n - Math.PI / 2; pts.push((cx + r * Math.cos(a)).toFixed(2) + ',' + (cy + r * Math.sin(a)).toFixed(2)); }
  return pts.join(' ');
}
function starPts(cx, cy, R, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const rad = i % 2 === 0 ? R : r; const a = i * Math.PI / 5 - Math.PI / 2; pts.push((cx + rad * Math.cos(a)).toFixed(2) + ',' + (cy + rad * Math.sin(a)).toFixed(2)); }
  return pts.join(' ');
}
const ST = `fill="none" stroke="#1a1a1a" stroke-width="3.0"`;
// 2026-12-06 模板多样性扩充：新增六边形/菱形/圆环/十字，支持尺寸抖动（直径≤26）
function drawShape(shape, cx, cy, r) {
  const R = r || 12, R2 = r || 13;
  switch (shape) {
    case 'square': return `<rect x="${(cx - R).toFixed(2)}" y="${(cy - R).toFixed(2)}" width="${(R * 2).toFixed(2)}" height="${(R * 2).toFixed(2)}" ${ST}/>`;
    case 'triangle': return `<polygon points="${polyPts(cx, cy, 3, R2)}" ${ST}/>`;
    case 'pentagon': return `<polygon points="${polyPts(cx, cy, 5, R2)}" ${ST}/>`;
    case 'hexagon': return `<polygon points="${polyPts(cx, cy, 6, R2)}" ${ST}/>`;
    case 'diamond': return `<polygon points="${polyPts(cx, cy, 4, R2, Math.PI / 4)}" ${ST}/>`;
    case 'star': return `<polygon points="${starPts(cx, cy, R2, r ? R2 / 2 : 6)}" ${ST}/>`;
    case 'circle': return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${R}" ${ST}/>`;
    case 'ring': return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${R}" ${ST}/><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(R / 2).toFixed(2)}" ${ST}/>`;
    case 'plus': return `<path d="M ${(cx - R).toFixed(2)} ${cy.toFixed(2)} H ${(cx + R).toFixed(2)} M ${cx.toFixed(2)} ${(cy - R).toFixed(2)} V ${(cy + R).toFixed(2)}" ${ST}/>`;
  }
}
// 灰色干扰元素（不参与计数：stroke="none"）
function drawMini(kind, cx, cy) {
  if (kind === 'dot') return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="4" fill="#888" stroke="none"/>`;
  return `<rect x="${(cx - 4).toFixed(2)}" y="${(cy - 4).toFixed(2)}" width="8.00" height="8.00" fill="#888" stroke="none"/>`;
}
function jit(p, m) { return [p[0] + ri(-(m || 4), m || 4), p[1] + ri(-(m || 4), m || 4)]; }
// 2026-12-06 布局族扩充：3x3网格 / 自由散布(两两间距≥35) / 六位圆环，扩大6px指纹空间
function freeSlots(k) {
  const pts = [];
  for (let t = 0; t < 200 && pts.length < k; t++) {
    const p = [ri(18, 102), ri(18, 102)];
    if (pts.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= 35)) pts.push(p);
  }
  return pts.length === k ? pts : null;
}
function ringSlots(k) {
  const R0 = 38, a0 = ri(0, 11) * Math.PI / 12;
  return Array.from({ length: k }, (_, i) => {
    const a = a0 + i * 2 * Math.PI / k;
    return [Math.round(60 + R0 * Math.cos(a)), Math.round(60 + R0 * Math.sin(a))];
  });
}
function scatterMix(shape, n, miniKind, m) {
  const total = n + (m || 0);
  // 2026-12-07 考点-布局绑定：数量题优先圆环布局（ring最多7元素保证间距）
  const lay = CUR_TAG === '数量递增'
    ? (total <= 7 ? pick(['ring', 'ring', 'ring', 'grid3', 'free']) : pick(['grid3', 'free']))
    : pick(total <= 6 ? ['grid3', 'grid3', 'free', 'ring'] : ['grid3', 'grid3', 'free']);
  let slots = lay === 'free' ? freeSlots(total) : lay === 'ring' ? ringSlots(total) : null;
  if (!slots) slots = shuffle(SCATTER_SLOTS);
  const r = ri(10, 13);
  const tg = slots.slice(0, n).map(p => drawShape(shape, ...jit(p), r));
  const ds = m ? slots.slice(n, n + m).map(p => drawMini(miniKind, ...jit(p, 3))) : [];
  return tg.concat(ds).join('');
}
const QMARK = `<span style="font-size:32px;font-weight:bold;margin:0 8px;">？</span>`;
const NAMES = { square: '正方形', triangle: '三角形', pentagon: '五边形', star: '五角星', circle: '圆形', hexagon: '六边形', diamond: '菱形', ring: '圆环', plus: '十字形' };
const EXAMS = ['国考', '省考', '事业编', '医疗编', '教师编', '通用基础'];
const STD_PROMPT = '从所给的四个选项中，选择最合适的一个填入问号处，使之呈现一定的规律性。';
function seqFig(figs) { return figs.join('') + QMARK; }
function expl4(obs, ding, tui, ol) {
  return `【观察】${obs}\n【定考点】${ding}\n【推规律】${tui}\n【逐项排除】${ol}`;
}
function mkQ(id, sub, exam, prompt, fig, options, answer, explanation, diff) {
  return { id: 'tt-' + id, module: 'tuitui', prompt, fig, options, answer, explanation, diff, __sub: sub, exam };
}
// 2px 量化（与闸口一致，用于批内粗去重）
function quant(svg) { return svg.replace(/\d+\.?\d*/g, m => String(Math.round(parseFloat(m) / 2) * 2)); }

// ============ 生成期全库预避让（2026-12-06，与gates_v2 6px口径完全一致） ============
const crypto = require('crypto'), vm = require('vm'), ppath = require('path');
function quant6(svg) { return svg.replace(/\d+\.?\d*/g, m => String(Math.round(parseFloat(m) / 6) * 6)); }
function md5x(str) { return crypto.createHash('md5').update(str).digest('hex'); }
const BANK_FP = new Set(), BANK_OPT_SIG = new Set();
(function loadBankFps() {
  const assets = ppath.join(__dirname, '..', '..', 'assets');
  const files = fs.readdirSync(assets).filter(f => /^qk-tuitui-\d+\.js$/.test(f) || f === 'qk-tuitui-material.js');
  for (const f of files) {
    const raw = fs.readFileSync(ppath.join(assets, f), 'utf8');
    for (const m of raw.matchAll(/<svg[\s\S]*?<\/svg>/g)) BANK_FP.add(md5x(quant6(m[0].replace(/\\/g, ''))));
    const sb = { window: {} };
    try { vm.runInNewContext(raw, sb); } catch (e) { continue; }
    const qs = sb.window.YC_MORE_QBANKS[sb.window.YC_MORE_QBANKS.length - 1] || [];
    for (const q of qs) {
      if (q && q.fig === '' && Array.isArray(q.options) && q.options.length === 4) {
        BANK_OPT_SIG.add(String(q.prompt).replace(/\s+/g, '') + '|' + q.options.map(o => md5x(quant6(String(o)))).sort().join(','));
      }
    }
  }
  console.log(`bank pre-avoid: ${BANK_FP.size} frame fps, ${BANK_OPT_SIG.size} empty-fig opt sigs`);
})();
function figHitsBank(fig) {
  for (const m of String(fig).match(/<svg[\s\S]*?<\/svg>/g) || []) if (BANK_FP.has(md5x(quant6(m)))) return true;
  return false;
}
function optSigHitsBank(q) {
  const sig = String(q.prompt).replace(/\s+/g, '') + '|' + q.options.map(o => md5x(quant6(String(o)))).sort().join(',');
  return BANK_OPT_SIG.has(sig);
}

// ============ 一、简单（1档）：单一规律、无干扰 ============

// 1. 数量规律
function genCount1(id) {
  const shape = pick(['square', 'triangle', 'pentagon', 'star', 'circle', 'hexagon', 'diamond', 'ring', 'plus']);
  const a = ri(2, 4), d = pick([1, -1]);
  const counts = [a, a + d, a + 2 * d], ans = a + 3 * d;
  if (ans < 1 || ans > 6) return null;
  const dset = shuffle([ans + 1, ans - 1, ans + 2, ans - 2].filter(v => v >= 0 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: svgWrap(scatterMix(shape, ans)), ok: true, n: ans }, ...dset.map(n => ({ s: svgWrap(scatterMix(shape, n)), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const dir = d === 1 ? '增加' : '减少';
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项为${o.n}个${NAMES[shape]}，与推导数量一致，符合全部规律，当选。` : `${L}项为${o.n}个${NAMES[shape]}，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '数量规律', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => svgWrap(scatterMix(shape, n)))),
    all.map(o => o.s), answer,
    expl4(
      `题干三幅图均由若干个${NAMES[shape]}零散排布组成，图形之间没有位置移动，也没有样式叠加变化，元素种类单一，适合从数量维度寻找规律。`,
      `各图中${NAMES[shape]}的位置排布是随机的，前后没有平移或旋转特征，样式也完全一致，优先考虑数量规律；位置类与样式类规律均不成立，排除。`,
      `图1→图2→图3：${NAMES[shape]}数量依次为 ${counts.join('、')}，每次${dir}1个，呈等差递变，故问号处应为 ${ans} 个${NAMES[shape]}。`,
      ol), CUR_DIFF);
}

// 2. 面数量
function genFaces1(id) {
  const k = ri(2, 4);
  const counts = [k, k + 1, k + 2], ans = k + 3;
  function faceFig(n) {
    const rx = 20 + ri(-4, 4), ry = 22 + ri(-4, 4), rw = 80 + ri(-4, 4), rh = 76 + ri(-4, 4);
    const lines = [];
    const xs = [];
    for (let i = 0; i < n - 1; i++) { let x; do { x = rx + 8 + i * ((rw - 16) / (n - 1)) + ri(-6, 6); } while (xs.some(v => Math.abs(v - x) < 7)); xs.push(x); lines.push(`<line x1="${x.toFixed(2)}" y1="${ry.toFixed(2)}" x2="${x.toFixed(2)}" y2="${(ry + rh).toFixed(2)}" ${ST}/>`); }
    return svgWrap(`<rect x="${rx.toFixed(2)}" y="${ry.toFixed(2)}" width="${rw.toFixed(2)}" height="${rh.toFixed(2)}" ${ST}/>` + lines.join(''));
  }
  const dset = shuffle([ans + 1, ans - 1, ans + 2, k].filter(v => v >= 1 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: faceFig(ans), ok: true, n: ans }, ...dset.map(n => ({ s: faceFig(n), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项有${o.n}个封闭区域，与推导数量一致，符合全部规律，当选。` : `${L}项有${o.n}个封闭区域，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '面数量', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => faceFig(n))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图都是由一个大框加若干条竖线组成，线条没有旋转或移动，图形样式前后一致，封闭区域的个数一目了然，适合从面（封闭区域）的数量入手。',
      '大框和竖线的位置没有平移、旋转规律，线条粗细样式也不变，排除位置类和样式类考点；框内被竖线分隔出的封闭区域个数呈规律变化，考虑面数量。',
      `图1→图2→图3：封闭区域数依次为 ${counts.join('、')}，每次增加1个，呈等差递变，故问号处应为 ${ans} 个面。`,
      ol), CUR_DIFF);
}

// 3. 线数量
function genLines1(id) {
  const a = ri(2, 5), d = pick([1, -1]);
  const counts = [a, a + d, a + 2 * d], ans = a + 3 * d;
  if (ans < 1 || ans > 7) return null;
  function lineFig(n) {
    const segs = [];
    for (let i = 0; i < n; i++) {
      const y = 25 + i * (78 / Math.max(n, 1)) + ri(-4, 4);
      const x1 = 18 + ri(0, 18), x2 = x1 + 45 + ri(0, 12);
      segs.push(`<line x1="${x1}" y1="${y.toFixed(2)}" x2="${x2}" y2="${y.toFixed(2)}" ${ST}/>`);
    }
    return svgWrap(segs.join(''));
  }
  const dset = shuffle([ans + 1, ans - 1, ans + 2, a + 2 * d].filter(v => v >= 1 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: lineFig(ans), ok: true, n: ans }, ...dset.map(n => ({ s: lineFig(n), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const dir = d === 1 ? '增加' : '减少';
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项有${o.n}条线段，与推导数量一致，符合全部规律，当选。` : `${L}项有${o.n}条线段，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '线数量', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => lineFig(n))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图均由若干条水平方向的线段组成，线段长短、位置略有差异，但没有旋转或平移的规律，图形构成简单，适合从线段的数量入手。',
      '线段的方向大体一致，不存在旋转或移动规律，样式类与位置类考点均不成立，排除；线段条数逐幅变化，考虑线数量规律。',
      `图1→图2→图3：线段数依次为 ${counts.join('、')}，每次${dir}1条，呈等差递变，故问号处应为 ${ans} 条线段。`,
      ol), CUR_DIFF);
}

// 4. 部分数
function genParts1(id) {
  const a = ri(2, 4), d = pick([1, -1]);
  const counts = [a, a + d, a + 2 * d], ans = a + 3 * d;
  if (ans < 1 || ans > 7) return null;
  function blob(cx, cy) {
    const n = ri(5, 6), r0 = 7 + rnd() * 3, pts = [];
    for (let i = 0; i < n; i++) { const ang = i * 2 * Math.PI / n + rnd() * 0.5; const r = r0 + rnd() * 3; pts.push(((cx + r * Math.cos(ang))).toFixed(2) + ',' + ((cy + r * Math.sin(ang))).toFixed(2)); }
    return `<polygon points="${pts.join(' ')}" ${ST}/>`;
  }
  function partFig(n) { return svgWrap(shuffle(SCATTER_SLOTS).slice(0, n).map(p => blob(...jit(p))).join('')); }
  const dset = shuffle([ans + 1, ans - 1, ans + 2, a + 2 * d].filter(v => v >= 1 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: partFig(ans), ok: true, n: ans }, ...dset.map(n => ({ s: partFig(n), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const dir = d === 1 ? '增加' : '减少';
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项有${o.n}个独立部分，与推导数量一致，符合全部规律，当选。` : `${L}项有${o.n}个独立部分，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '部分数', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => partFig(n))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图均由若干个互不相连的小块组成，每个小块都是一个独立的连通部分，图形没有旋转或叠加特征，适合从部分（连通部分）的数量入手。',
      '小块的位置是散乱的，没有平移或旋转规律，样式也一致，排除位置类和样式类考点；互不相连的小块个数逐幅变化，考虑部分数规律。',
      `图1→图2→图3：图形部分数依次为 ${counts.join('、')}，每次${dir}1个，呈等差递变，故问号处应为 ${ans} 个部分。`,
      ol), CUR_DIFF);
}

// 5. 对称性
function isSymmetricPts(pts) {
  const n = pts.length;
  const cx = pts.reduce((sum, p) => sum + p[0], 0) / n, cy = pts.reduce((sum, p) => sum + p[1], 0) / n;
  for (let deg = 0; deg < 180; deg += 1) {
    const a = deg * Math.PI / 180, c2 = Math.cos(2 * a), s2 = Math.sin(2 * a);
    let ok = true;
    for (const p of pts) {
      const dx = p[0] - cx, dy = p[1] - cy;
      const rx = dx * c2 + dy * s2, ry = dx * s2 - dy * c2;
      if (!pts.some(q => Math.hypot(q[0] - cx - rx, q[1] - cy - ry) < 1.5)) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}
function genSym1(id) {
  function symShape() {
    const t = ri(0, 3);
    if (t === 0) return `<polygon points="${polyPts(60, 62, 3, 30)}" ${ST}/>`;
    if (t === 1) return `<rect x="35" y="37" width="50" height="50" ${ST}/>`;
    if (t === 2) return `<polygon points="${polyPts(60, 62, 5, 30)}" ${ST}/>`;
    return `<polygon points="${polyPts(60, 62, 6, 30)}" ${ST}/>`;
  }
  function asymShape() {
    for (let tries = 0; tries < 200; tries++) {
      const n = ri(4, 5), pts = [];
      for (let i = 0; i < n; i++) { const ang = i * 2 * Math.PI / n - Math.PI / 2 + (rnd() - 0.5) * 0.8; const r = 16 + rnd() * 22; pts.push([60 + r * Math.cos(ang), 62 + r * Math.sin(ang)]); }
      if (!isSymmetricPts(pts)) return `<polygon points="${pts.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ')}" ${ST}/>`;
    }
    return null;
  }
  const answer = ri(0, 3);
  const opts = [];
  for (let i = 0; i < 4; i++) {
    if (i === answer) { opts.push(svgWrap(symShape())); continue; }
    const a = asymShape();
    if (!a) return null;
    opts.push(svgWrap(a));
  }
  const label = 'ABCD'[answer];
  return mkQ(id, '对称性', pick(EXAMS), '下列四个图形中，属于轴对称图形的是：',
    '', opts, answer,
    expl4(
      '题干给出四个不规则摆放的图形，要求从中找出轴对称图形。观察每个图形的轮廓：有的左右匀称，有的歪斜不对称，适合从对称性这一属性维度入手。',
      '四个图形元素种类不同、数量也不同，数量类规律无从谈起；图形也没有位置移动，排除数量类与位置类考点，考虑对称性这一属性规律。',
      `逐一检验对称轴：${label}项图形沿一条直线折叠后两侧可完全重合，是轴对称图形；其余三项找不到任何对称轴。`,
      ['A', 'B', 'C', 'D'].map(L => {
        if (L === label) return `${L}项图形沿一条直线折叠后两侧可完全重合，是轴对称图形，符合全部规律，当选。`;
        return `${L}项图形轮廓歪斜不规则，怎么折都无法两侧重合，找不到对称轴，排除；`;
      }).join('')),
    1);
}

// 6. 位置平移（扩充：6种标记样式×3种格子尺寸×更多步长×格内微移，保证闸口后每批40-50题）
// 2026-12-07修复：原4样式×固定40px格在闸口6px量化下指纹空间仅约36个，62道定额闸口后只剩36道；
// 现扩充格子尺寸(30/34/40)与标记样式(空心三角形/空心小方块)，指纹空间扩至约6倍。
function genMove1(id) {
  const v = pick([1, -1, 2, -2, 3, -3, 4, -4, 5, -5]);
  const p0 = ri(0, 8);
  const pos = (x) => ((x % 9) + 9) % 9;
  const seq = [p0, pos(p0 + v), pos(p0 + 2 * v)];
  const ans = pos(p0 + 3 * v);
  const dset = [pos(p0 + 2 * v), pos(p0 + 4 * v), pos(p0 + 5 * v), p0, pos(p0 + v)].filter((x, i, arr) => x !== ans && arr.indexOf(x) === i).slice(0, 3);
  if (dset.length < 3) return null;
  const gjit = ri(-6, 6);
  const style = ri(0, 5);
  const mname = ['黑点', '空心圆圈', '实心三角形', '实心小方块', '空心三角形', '空心小方块'][style];
  function marker(cx, cy) {
    if (style === 0) return `<circle cx="${cx}" cy="${cy}" r="10" fill="#1a1a1a"/>`;
    if (style === 1) return `<circle cx="${cx}" cy="${cy}" r="9" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
    if (style === 2) return `<polygon points="${polyPts(cx, cy, 3, 11)}" fill="#1a1a1a"/>`;
    if (style === 3) return `<rect x="${(cx - 9).toFixed(2)}" y="${(cy - 9).toFixed(2)}" width="18.00" height="18.00" fill="#1a1a1a"/>`;
    if (style === 4) return `<polygon points="${polyPts(cx, cy, 3, 11)}" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
    return `<rect x="${(cx - 9).toFixed(2)}" y="${(cy - 9).toFixed(2)}" width="18.00" height="18.00" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  const cell = pick([30, 34, 40]);
  const off = (120 - 3 * cell) / 2;
  function gridFig(cellIdx) {
    const jx = ri(-3, 3), jy = ri(-3, 3);
    const cx = off + (cellIdx % 3) * cell + cell / 2 + jx, cy = off + Math.floor(cellIdx / 3) * cell + cell / 2 + jy;
    const L1 = off + cell + gjit, L2 = off + 2 * cell + gjit;
    return svgWrap(`<line x1="${L1}" y1="0" x2="${L1}" y2="120" stroke="#999" stroke-width="1"/><line x1="${L2}" y1="0" x2="${L2}" y2="120" stroke="#999" stroke-width="1"/><line x1="0" y1="${L1}" x2="120" y2="${L1}" stroke="#999" stroke-width="1"/><line x1="0" y1="${L2}" x2="120" y2="${L2}" stroke="#999" stroke-width="1"/>` + marker(cx, cy));
  }
  const all = shuffle([{ s: gridFig(ans), ok: true, c: ans }, ...dset.map(c => ({ s: gridFig(c), ok: false, c }))]);
  const answer = all.findIndex(o => o.ok);
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项${mname}位于第 ${o.c % 3 + 1} 列第 ${Math.floor(o.c / 3) + 1} 行，符合全部规律，当选。` : `${L}项${mname}位于第 ${o.c % 3 + 1} 列第 ${Math.floor(o.c / 3) + 1} 行，不符合移动规律，排除；`; }).join('');
  return mkQ(id, '位置平移', pick(EXAMS), STD_PROMPT,
    seqFig(seq.map(gridFig)),
    all.map(o => o.s), answer,
    expl4(
      `题干三幅图都是同一个九宫格，格内只有一个${mname}，元素种类、数量均不变，只有所在格子在变，适合从位置平移的角度找规律。`,
      `${mname}数量不变、样式不变，数量类与样式类考点均不成立，排除；${mname}格子在逐幅变化，考虑位置平移规律。`,
      `${mname}每次沿九宫格循环移动 ${Math.abs(v)} 格。图1→图2→图3依次推进，故问号处${mname}应位于第 ${ans % 3 + 1} 列第 ${Math.floor(ans / 3) + 1} 行。`,
      ol), CUR_DIFF);
}

// 7. 旋转
function genRot1(id) {
  const step = pick([45, 90, 135, -45, -90]);
  const a0 = pick([0, 45, 90, 135, 180, 225, 270, 315]);
  const seq = [a0, a0 + step, a0 + 2 * step];
  const ans = ((a0 + 3 * step) % 360 + 360) % 360;
  const dset = [a0 + 2 * step, a0 + 4 * step, a0 + step, a0 + 5 * step]
    .map(x => ((x % 360) + 360) % 360)
    .filter((x, i, arr) => x !== ans && arr.indexOf(x) === i).slice(0, 3);
  if (dset.length < 3) return null;
  const acx = 60 + ri(-6, 6), acy = 60 + ri(-6, 6), alen = 36 + ri(-8, 8);
  function arrowFig(deg) {
    return svgWrap(`<g transform="rotate(${deg},${acx},${acy})"><line x1="${acx}" y1="${acy}" x2="${acx}" y2="${acy - alen}" ${ST}/><polygon points="${acx},${acy - alen - 10} ${acx - 10},${acy - alen + 8} ${acx + 10},${acy - alen + 8}" fill="#1a1a1a"/><circle cx="${acx}" cy="${acy}" r="4" fill="#1a1a1a"/></g>`);
  }
  const all = shuffle([{ s: arrowFig(ans), ok: true, d: ans }, ...dset.map(d => ({ s: arrowFig(d), ok: false, d }))]);
  const answer = all.findIndex(o => o.ok);
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项箭头指向 ${o.d}° 方向，符合全部规律，当选。` : `${L}项箭头指向 ${o.d}° 方向，不符合旋转规律，排除；`; }).join('');
  return mkQ(id, '旋转', pick(EXAMS), STD_PROMPT,
    seqFig(seq.map(arrowFig)),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图都是同一个箭头，箭头长短、样式完全一致，只有指向在变，适合从旋转的角度找规律。',
      '箭头只有指向在变，元素数量与样式均不变，数量类与样式类考点不成立，排除；指向逐幅变化，考虑旋转规律。',
      `箭头每次绕中心旋转 ${Math.abs(step)}°（${step > 0 ? '顺时针' : '逆时针'}）。图1→图2→图3依次旋转，故问号处箭头应指向 ${ans}° 方向。`,
      ol), CUR_DIFF);
}

// 8. 黑白运算
function genBW1(id) {
  const bits4 = () => [ri(0, 1), ri(0, 1), ri(0, 1), ri(0, 1)];
  const xor4 = (a, b) => a.map((v, i) => v ^ b[i]);
  function miniRect(x, y, black, size) {
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${black ? 'black' : 'white'}" stroke="#333" stroke-width="1"/>`;
  }
  function cellInner(col, row, bits, size, pad) {
    const bx = col * 40 + pad, by = row * 40 + pad, u = (size + 2);
    return bits.map((b, i) => miniRect(bx + (i % 2) * u, by + Math.floor(i / 2) * u, !!b, size)).join('');
  }
  function gridFig(cells) {
    let inner = `<line x1="40" y1="0" x2="40" y2="120" stroke="#999" stroke-width="1"/><line x1="80" y1="0" x2="80" y2="120" stroke="#999" stroke-width="1"/><line x1="0" y1="40" x2="120" y2="40" stroke="#999" stroke-width="1"/><line x1="0" y1="80" x2="120" y2="80" stroke="#999" stroke-width="1"/>`;
    cells.forEach((bits, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      if (bits) inner += cellInner(col, row, bits, 16, 3);
      else inner += `<rect x="${col * 40 + 3}" y="${row * 40 + 3}" width="34" height="34" fill="#e8e8e8" stroke="#333" stroke-width="1"/>`;
    });
    return svgWrap(inner);
  }
  function optFig(bits) {
    const u = 36;
    return svgWrap(bits.map((b, i) => miniRect(24 + (i % 2) * u, 24 + Math.floor(i / 2) * u, !!b, 34)).join(''));
  }
  const A1 = bits4(), B1 = bits4(), A2 = bits4(), B2 = bits4(), A3 = bits4(), B3 = bits4();
  const C1 = xor4(A1, B1), C2 = xor4(A2, B2), ans = xor4(A3, B3);
  const dset = [];
  let guard = 0;
  while (dset.length < 3 && guard++ < 200) {
    const w = bits4();
    if (w.join('') !== ans.join('') && !dset.some(x => x.join('') === w.join(''))) dset.push(w);
  }
  if (dset.length < 3) return null;
  const cells = [A1, B1, C1, A2, B2, C2, A3, B3, null];
  const all = shuffle([{ s: optFig(ans), ok: true, v: ans.join('') }, ...dset.map(w => ({ s: optFig(w), ok: false, v: w.join('') }))]);
  const answer = all.findIndex(o => o.ok);
  const bitCN = b => b.map(v => v ? '黑' : '白').join('');
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项四小格为「${o.v.split('').map(v => v === '1' ? '黑' : '白').join('')}」，符合全部规律，当选。` : `${L}项四小格为「${o.v.split('').map(v => v === '1' ? '黑' : '白').join('')}」，不符合叠加规律，排除；`; }).join('');
  return mkQ(id, '黑白运算', pick(EXAMS), STD_PROMPT,
    gridFig(cells),
    all.map(o => o.s), answer,
    expl4(
      '题干是九宫格，每格内再分四个小格，小格有黑有白。前两行每行都是「左格+中格=右格」的结构，第三行右格空缺，适合从黑白叠加的角度找规律。',
      '每格内小格的数量不呈数量递变，位置也不移动，数量类与位置类考点不成立，排除；同色、异色叠加后颜色发生变化，考虑黑白运算（样式叠加）规律。',
      '逐格验证：黑+黑=白，黑+白=黑，白+白=白（同色得白、异色得黑）。第一、二行均成立；第三行前两格叠加，问号处四小格为「' + bitCN(ans) + '」。',
      ol), CUR_DIFF);
}

// 9. 元素遍历
function genTravel1(id) {
  const elems = ['circle', 'triangle', 'square'];
  const EN = { circle: '圆形', triangle: '三角形', square: '正方形' };
  const gj = ri(-3, 3);
  function elemFig(grid) {
    let inner = `<line x1="${40 + gj}" y1="0" x2="${40 + gj}" y2="120" stroke="#999" stroke-width="1"/><line x1="${80 + gj}" y1="0" x2="${80 + gj}" y2="120" stroke="#999" stroke-width="1"/><line x1="0" y1="${40 + gj}" x2="120" y2="${40 + gj}" stroke="#999" stroke-width="1"/><line x1="0" y1="${80 + gj}" x2="120" y2="${80 + gj}" stroke="#999" stroke-width="1"/>`;
    grid.forEach((sh, i) => {
      if (!sh) return;
      const cx = 20 + (i % 3) * 40 + gj, cy = 20 + Math.floor(i / 3) * 40 + gj;
      inner += drawShape(sh, cx, cy);
    });
    return svgWrap(inner);
  }
  let grid = new Array(9).fill(null);
  const rows = [shuffle(elems), shuffle(elems), shuffle(elems)];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) grid[r * 3 + c] = rows[r][c];
  const missIdx = ri(0, 8);
  const ans = rows[Math.floor(missIdx / 3)][missIdx % 3];
  grid[missIdx] = null;
  const dset = [];
  for (const x of shuffle(elems)) { if (x !== ans && !dset.includes(x)) dset.push(x); }
  function optFig(sh, filled) {
    let inner = `<line x1="40" y1="0" x2="40" y2="120" stroke="#999" stroke-width="1"/><line x1="80" y1="0" x2="80" y2="120" stroke="#999" stroke-width="1"/><line x1="0" y1="40" x2="120" y2="40" stroke="#999" stroke-width="1"/><line x1="0" y1="80" x2="120" y2="80" stroke="#999" stroke-width="1"/>`;
    if (sh === 'circle') inner += `<circle cx="60.00" cy="60.00" r="12" fill="${filled ? '#1a1a1a' : 'none'}" stroke="#1a1a1a" stroke-width="3.0"/>`;
    else if (sh === 'square') inner += `<rect x="48.00" y="48.00" width="24.00" height="24.00" fill="${filled ? '#1a1a1a' : 'none'}" stroke="#1a1a1a" stroke-width="3.0"/>`;
    else inner += `<polygon points="${polyPts(60, 60, 3, 13)}" fill="${filled ? '#1a1a1a' : 'none'}" stroke="#1a1a1a" stroke-width="3.0"/>`;
    return svgWrap(inner);
  }
  const all = shuffle([
    { s: optFig(ans, false), ok: true, d: EN[ans] },
    ...dset.map(e => ({ s: optFig(e, false), ok: false, d: EN[e] })),
    { s: optFig(ans, true), ok: false, d: '实心' + EN[ans] },
  ]);
  const answer = all.findIndex(o => o.ok);
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项为空心${o.d}，符合全部规律，当选。` : (o.d.indexOf('实心') === 0 ? `${L}项为${o.d}，样式与本行已有元素不符，排除；` : `${L}项为${o.d}，该元素在本行已出现，不符合遍历规律，排除；`); }).join('');
  return mkQ(id, '元素遍历', pick(EXAMS), STD_PROMPT,
    elemFig(grid),
    all.map(o => o.s), answer,
    expl4(
      '题干是九宫格，每格内有一个元素，元素种类有圆形、三角形、正方形三种。逐行观察：每行三种元素各出现一次，没有重复，适合从元素遍历（种类齐全）的角度找规律。',
      '元素数量每行都是三个，不呈数量递变；元素位置也没有移动规律，数量类与位置类考点不成立，排除；每行元素种类遍历不重复，考虑元素遍历规律。',
      `每一行均包含圆形、三角形、正方形三种元素各一个。问号所在行已出现${EN[rows[Math.floor(missIdx / 3)][(missIdx % 3) === 0 ? 1 : 0]]}和${EN[rows[Math.floor(missIdx / 3)][(missIdx % 3) === 2 ? 1 : 2]]}，问号处应为空心${EN[ans]}。`,
      ol), CUR_DIFF);
}

// ============ 二、中等（2档）：单一规律+干扰图形，或简单双重复合 ============

// 10. 数量规律 + 灰色干扰图形
function genCountD(id) {
  const shape = pick(['square', 'triangle', 'pentagon', 'star', 'circle', 'hexagon', 'diamond', 'ring', 'plus']);
  const miniKind = shape === 'square' ? 'dot' : 'mini';
  const a = ri(1, 3), d = pick([1, -1]);
  const counts = [a, a + d, a + 2 * d], ans = a + 3 * d;
  if (ans < 1 || ans > 6) return null;
  const m = ri(2, 3);
  const dset = shuffle([ans + 1, ans - 1, ans + 2, ans - 2].filter(v => v >= 0 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: svgWrap(scatterMix(shape, ans, miniKind, m)), ok: true, n: ans }, ...dset.map(n => ({ s: svgWrap(scatterMix(shape, n, miniKind, m)), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const dir = d === 1 ? '增加' : '减少';
  const miniCN = miniKind === 'dot' ? '灰色小圆点' : '灰色小方块';
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项为${o.n}个${NAMES[shape]}，与推导数量一致，符合全部规律，当选。` : `${L}项为${o.n}个${NAMES[shape]}，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '数量规律', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => svgWrap(scatterMix(shape, n, miniKind, m)))),
    all.map(o => o.s), answer,
    expl4(
      `题干三幅图中既有若干个${NAMES[shape]}，还混有${m}个${miniCN}。灰色小元素与目标元素颜色、形状都不同，属于干扰图形，观察时应先把干扰排除，只看${NAMES[shape]}的数量。`,
      `若把${miniCN}也计入数量，数列没有规律，说明它们只是干扰；${NAMES[shape]}的位置随机、样式一致，排除位置类与样式类考点，只考虑${NAMES[shape]}的数量规律。`,
      `只数${NAMES[shape]}：图1→图2→图3数量依次为 ${counts.join('、')}，每次${dir}1个，呈等差递变，故问号处应为 ${ans} 个${NAMES[shape]}。`,
      ol), CUR_DIFF);
}

// 11. 线数量 + 灰色干扰点
function genLinesD(id) {
  const a = ri(1, 4), d = pick([1, -1]);
  const counts = [a, a + d, a + 2 * d], ans = a + 3 * d;
  if (ans < 1 || ans > 6) return null;
  const m = ri(2, 3);
  function lineFig(n) {
    const segs = [];
    for (let i = 0; i < n; i++) {
      const y = 25 + i * (70 / Math.max(n, 1)) + ri(-4, 4);
      const x1 = 15 + ri(0, 15), x2 = x1 + 45 + ri(0, 12);
      segs.push(`<line x1="${x1}" y1="${y.toFixed(2)}" x2="${x2}" y2="${y.toFixed(2)}" ${ST}/>`);
    }
    const dots = [];
    for (let i = 0; i < m; i++) dots.push(`<circle cx="105" cy="${(28 + i * 30).toFixed(2)}" r="4" fill="#888" stroke="none"/>`);
    return svgWrap(segs.join('') + dots.join(''));
  }
  const dset = shuffle([ans + 1, ans - 1, ans + 2, a + 2 * d].filter(v => v >= 1 && v !== ans)).slice(0, 3);
  if (dset.length < 3) return null;
  const all = shuffle([{ s: lineFig(ans), ok: true, n: ans }, ...dset.map(n => ({ s: lineFig(n), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const dir = d === 1 ? '增加' : '减少';
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项有${o.n}条线段，与推导数量一致，符合全部规律，当选。` : `${L}项有${o.n}条线段，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '线数量', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => lineFig(n))),
    all.map(o => o.s), answer,
    expl4(
      `题干三幅图中除若干条线段外，右侧还固定有${m}个灰色小圆点。灰点不是线段，属于干扰图形，观察时应排除干扰，只数线段条数。`,
      `若把灰点一并计入，总数没有规律，说明灰点只是干扰；线段方向大体一致、无旋转平移，排除位置类与样式类考点，考虑线段数量规律。`,
      `只数线段：图1→图2→图3依次为 ${counts.join('、')} 条，每次${dir}1条，呈等差递变，故问号处应为 ${ans} 条线段。`,
      ol), CUR_DIFF);
}

// 12. 数量+位置 双重复合（2档步长1 / 3档步长2）
function genDual(id, diff) {
  const marker = DUAL_MARKERS[dualMarkerSeq++ % DUAL_MARKERS.length]; // 2026-12-07 标记四选一轮换
  const step = diff === 2 ? 1 : 2;
  const shape = pick(['triangle', 'square', 'circle', 'pentagon', 'star', 'hexagon', 'diamond', 'ring', 'plus']);
  // 2026-12-07修复：3档步长2时 ansN=a+6，原上限6导致 genDual3 恒返null；放宽至8（角部槽位最多8个）
  const a = diff === 2 ? ri(1, 3) : ri(1, 2);
  const counts = [a, a + step, a + 2 * step], ansN = a + 3 * step;
  if (ansN > 8) return null;
  const corners = [[30, 30], [90, 30], [90, 90], [30, 90]];
  const p0 = ri(0, 3);
  const dots = [p0, (p0 + 1) % 4, (p0 + 2) % 4, (p0 + 3) % 4];
  function frameFig(k, corner) {
    const [dx, dy] = corners[corner];
    const need = 13 + 9 + 8;
    const slots = SCATTER_SLOTS.filter(p => Math.hypot(p[0] - dx, p[1] - dy) >= need);
    const pts = shuffle(slots).slice(0, k);
    return svgWrap(pts.map(p => drawShape(shape, ...jit(p))).join('') + marker.svg(dx, dy));
  }
  const ansCell = dots[3];
  const wrongCells = [dots[0], dots[1], dots[2]].filter(c => c !== ansCell);
  // 2026-12-07修复：3档干扰数量改为向下取值并封顶8，避免超出角部槽位导致画不满
  const wrongN = (diff === 2 ? [ansN + 1, ansN - 1, ansN + 2] : [ansN - 1, ansN - 2, ansN + 1])
    .filter(v => v >= 0 && v !== ansN && v <= 8);
  if (wrongN.length < 2) return null;
  const combo = shuffle([
    { n: ansN, c: ansCell, ok: true },
    { n: ansN, c: wrongCells[0], ok: false, bad: '位置' },
    { n: wrongN[0], c: ansCell, ok: false, bad: '数量' },
    { n: wrongN[1] !== undefined ? wrongN[1] : wrongN[0] + 1, c: wrongCells[1], ok: false, bad: '数量和位置' },
  ]);
  if (new Set(combo.map(x => x.n + '-' + x.c)).size !== 4) return null;
  const all = shuffle(combo);
  const answer = all.findIndex(o => o.ok);
  const dir = step === 1 ? '1' : '2';
  const posCN = c => `第 ${corners[c][0] < 60 ? '左' : '右'}上${corners[c][1] < 60 ? '' : '下'}`.replace('上上', '上').replace('上下', '下').replace('下上', '上').replace('下下', '下') + '角';
  const ol = all.map((o, i) => {
    const L = 'ABCD'[i];
    const d1 = o.n === ansN, d2 = o.c === ansCell;
    if (d1 && d2) return `${L}项为${o.n}个${NAMES[shape]}、${marker.name}在${posCN(o.c)}，两步规律均符合，当选。`;
    if (!d1 && d2) return `${L}项为${o.n}个${NAMES[shape]}、${marker.name}在${posCN(o.c)}，数量不符合第一步规律，排除；`;
    if (d1 && !d2) return `${L}项为${o.n}个${NAMES[shape]}、${marker.name}在${posCN(o.c)}，位置不符合第二步规律，排除；`;
    return `${L}项为${o.n}个${NAMES[shape]}、${marker.name}在${posCN(o.c)}，数量与位置均不符合规律，排除；`;
  }).join('');
  return mkQ(id, '数量+位置', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map((n, i) => frameFig(n, dots[i]))),
    all.map(o => svgWrap((() => { const [dx, dy] = corners[o.c]; const need = 13 + 9 + 8; const slots = SCATTER_SLOTS.filter(p => Math.hypot(p[0] - dx, p[1] - dy) >= need); return shuffle(slots).slice(0, o.n).map(p => drawShape(shape, ...jit(p))).join('') + marker.svg(dx, dy); })())),
    answer,
    expl4(
      `题干三幅图中各有若干个${NAMES[shape]}和一个${marker.name}，${NAMES[shape]}的数量在变，${marker.name}的位置也在变，是典型的双重复合特征，需要拆成两条规律分别推导。`,
      `单一看数量或单一看位置都只能解释一半变化，两条线索互相印证，属于数量+位置复合考点；样式前后一致，排除样式类规律。`,
      `第一步（数量）：${NAMES[shape]}数量依次为 ${counts.join('、')}，每次${dir === '1' ? '增加' : '增加'}${dir}个，问号处应为 ${ansN} 个；第二步（位置）：${marker.name}沿四个角顺时针每次移动一角，图3${marker.name}在${posCN(dots[2])}，问号处应到${posCN(ansCell)}。`,
      ol), CUR_DIFF);
}

// ============ 三、难（3档）：元素换算 / 笔画数 / 双重复合进阶 ============

// 13. 元素换算（1大=2小）
function genConv3(id) {
  const c = 2;
  const frames = [
    { b: 2, s: 0 }, { b: 1, s: 4 }, { b: 0, s: 8 },
  ];
  const units = frames.map(f => c * f.b + f.s);
  if (units[1] - units[0] !== units[2] - units[1]) return null;
  const ansU = units[2] + (units[1] - units[0]);
  const combos = shuffle([
    { b: 5, s: 0 }, { b: 4, s: 0 }, { b: 3, s: 1 }, { b: 2, s: 5 },
  ].map(x => ({ ...x, u: c * x.b + x.s })));
  const ansCombo = combos.find(x => x.u === ansU);
  const dset = combos.filter(x => x.u !== ansU).slice(0, 3);
  if (!ansCombo || dset.length < 3) return null;
  function fig(b, s) {
    const elems = [];
    const bigCells = shuffle(CELLS).slice(0, b).map(p => jit(p, 3));
    for (const p of bigCells) elems.push(`<circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r="11" ${ST}/>`);
    const free = CELLS.filter(p => !bigCells.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 20));
    const sp = shuffle(free).slice(0, s);
    for (const p of sp) { const q2 = jit(p, 3); elems.push(`<polygon points="${polyPts(q2[0], q2[1], 3, 8)}" ${ST}/>`); }
    return svgWrap(elems.join(''));
  }
  const all = shuffle([{ s: fig(ansCombo.b, ansCombo.s), ok: true, b: ansCombo.b, s2: ansCombo.s, u: ansCombo.u }, ...dset.map(x => ({ s: fig(x.b, x.s), ok: false, b: x.b, s2: x.s, u: x.u }))]);
  const answer = all.findIndex(o => o.ok);
  const desc = o => `为${o.b}个大圆和${o.s2}个小三角形，按1个大圆=2个小三角形换算共${o.u}个小三角形`;
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项${desc(o)}，符合全部规律，当选。` : `${L}项${desc(o)}，不符合换算后的递变规律，排除；`; }).join('');
  return mkQ(id, '元素换算', pick(EXAMS), STD_PROMPT,
    seqFig(frames.map(f => fig(f.b, f.s))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图中有大小两种元素：大圆和小三角形。直接数元素总个数，三幅图分别是2、5、8个，看似递变，但选项中找不到对应个数的图形，说明直接计数行不通，需要考虑两种元素之间的换算。',
      '大圆和小三角形同时出现且个数此消彼长，这是元素换算的典型特征；位置与样式均无规律，排除位置类与样式类考点。',
      `设1个大圆=2个小三角形，逐幅换算：图1为2个大圆=4个小三角形，图2为1个大圆+4个小三角形=6个，图3为8个小三角形=8个，即 4、6、8，每次增加2个，故问号处应为 ${ansU} 个小三角形当量。`,
      ol), CUR_DIFF);
}

// 14. 笔画数
function genStroke3(id) {
  function fig8(cx, cy) {
    return `<path d="M ${cx} ${cy} C ${cx - 12} ${cy - 15}, ${cx + 12} ${cy - 15}, ${cx} ${cy} C ${cx - 12} ${cy + 15}, ${cx + 12} ${cy + 15}, ${cx} ${cy}" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  function circleP(cx, cy) {
    return `<path d="M ${cx - 12} ${cy} a 10 10 0 1 0 20 0 a 10 10 0 1 0 -20 0" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  function squareP(cx, cy) {
    return `<path d="M ${cx - 10} ${cy - 10} h 20 v 20 h -20 z" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  function triP(cx, cy) {
    return `<path d="M ${polyPts(cx, cy, 3, 11).split(' ').map((p, i) => (i === 0 ? 'M ' : 'L ') + p).join(' ')} z" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  const POS = [[25, 30], [62, 30], [99, 30], [25, 80], [62, 80], [99, 80]];
  const f8c = jit(POS[0], 6), f8w = 10 + ri(0, 4), f8h = 13 + ri(0, 3);
  function fig8(cx, cy) {
    return `<path d="M ${cx} ${cy} C ${cx - f8w} ${cy - f8h}, ${cx + f8w} ${cy - f8h}, ${cx} ${cy} C ${cx - f8w} ${cy + f8h}, ${cx + f8w} ${cy + f8h}, ${cx} ${cy}" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  function frame(n) {
    // n 笔 = 1个八字环 + (n-1)个简单环
    const elems = [fig8(f8c[0], f8c[1])];
    const others = shuffle([circleP, squareP, triP]);
    for (let i = 0; i < n - 1; i++) { const p = jit(POS[i + 1], 3); elems.push(others[i % 3](p[0], p[1])); }
    return svgWrap(elems.join(''));
  }
  const counts = [1, 2, 3], ans = 4;
  const dset = [2, 3, 5];
  const all = shuffle([{ s: frame(ans), ok: true, n: ans }, ...dset.map(n => ({ s: frame(n), ok: false, n }))]);
  const answer = all.findIndex(o => o.ok);
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项可${o.n}笔画出，与推导一致，符合全部规律，当选。` : `${L}项可${o.n}笔画出，不符合递变规律，排除；`; }).join('');
  return mkQ(id, '笔画数', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map(n => frame(n))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图都含有一个「8」字形的环，环旁配有圆形、方形、三角形等简单封闭图形。这类交叉环最容易让人误判部分数，观察时要紧扣「一笔能否画成」这一特征。',
      '图形元素种类杂、位置散，数量类与位置类规律都不明显；「8」字环虽有两个圈，但笔画交接处连续，可一笔画成，考虑笔画数规律。',
      `「8」字环本身1笔可画出，每多一个独立的封闭图形多1笔：图1→图2→图3依次为 1、2、3 笔，每次增加1笔，故问号处应为 4 笔图形。`,
      ol), CUR_DIFF);
}

// ============ 四、比较困难（4档）：三重复合 / 高隐蔽换算 ============

// 15. 三重复合：旋转+数量+填充
function genTriple4(id) {
  const step = pick([45, 90, -45, -90]);
  const a0 = pick([0, 45, 90, 135, 180, 225, 270, 315]);
  const k = ri(1, 3);
  const angles = [a0, a0 + step, a0 + 2 * step];
  const counts = [k, k + 1, k + 2];
  const fills = ['solid', 'hollow', 'solid'];
  const ansFill = 'hollow';
  const ansA = ((a0 + 3 * step) % 360 + 360) % 360;
  const ansN = k + 3;
  const tcx = 60 + ri(-3, 3), tcy = 26 + ri(-2, 2);
  function arrowFig2(deg) {
    return `<g transform="rotate(${deg},${tcx},${tcy})"><line x1="${tcx}" y1="${tcy}" x2="${tcx}" y2="${tcy - 14}" ${ST}/><polygon points="${tcx},${tcy - 20} ${tcx - 8},${tcy - 6} ${tcx + 8},${tcy - 6}" fill="#1a1a1a"/><circle cx="${tcx}" cy="${tcy}" r="3" fill="#1a1a1a"/></g>`;
  }
  const TRI_SLOTS = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) TRI_SLOTS.push([20 + c * 27, 62 + r * 30]);
  function tri(cx, cy, solid) {
    return `<polygon points="${polyPts(cx, cy, 3, 9)}" fill="${solid ? '#1a1a1a' : 'none'}" stroke="#1a1a1a" stroke-width="3.0"/>`;
  }
  function frame(n, deg, fillMode) {
    const pts = shuffle(TRI_SLOTS).slice(0, n);
    return svgWrap(arrowFig2(deg) + pts.map(p => tri(...jit(p, 3), fillMode === 'solid')).join(''));
  }
  function mkOpt(n, deg, fillMode) { return svgWrap(arrowFig2(deg) + shuffle(TRI_SLOTS).slice(0, n).map(p => tri(...jit(p, 3), fillMode === 'solid')).join('')); }
  const norm = x => ((x % 360) + 360) % 360;
  const wrongA = norm(a0 + 2 * step), wrongN = k + 2;
  const combo = [
    { n: ansN, a: ansA, f: ansFill, ok: true },
    { n: ansN, a: ansA, f: 'solid', ok: false, bad: '填充' },
    { n: wrongN, a: ansA, f: ansFill, ok: false, bad: '数量' },
    { n: ansN, a: wrongA, f: ansFill, ok: false, bad: '旋转' },
  ];
  if (new Set(combo.map(x => x.n + '-' + x.a + '-' + x.f)).size !== 4) return null;
  const all = shuffle(combo);
  const answer = all.findIndex(o => o.ok);
  const dir = step > 0 ? '顺时针' : '逆时针';
  const fillCN = f => f === 'solid' ? '实心' : '空心';
  const ol = all.map((o, i) => {
    const L = 'ABCD'[i];
    if (o.ok) return `${L}项箭头指向 ${norm(o.a)}°、含${o.n}个${fillCN(o.f)}三角形，三步规律均符合，当选。`;
    if (o.bad === '填充') return `${L}项箭头与数量都对，但三角形为实心，不符合第三步填充规律，排除；`;
    if (o.bad === '数量') return `${L}项箭头与填充都对，但只有${o.n}个三角形，不符合第二步数量规律，排除；`;
    return `${L}项数量与填充都对，但箭头指向 ${norm(o.a)}°，不符合第一步旋转规律，排除；`;
  }).join('');
  return mkQ(id, '三重复合', pick(EXAMS), STD_PROMPT,
    seqFig(counts.map((n, i) => frame(n, angles[i], fills[i]))),
    all.map(o => mkOpt(o.n, o.a, o.f)),
    answer,
    expl4(
      '题干每幅图上半部分有一个箭头，下半部分有若干个三角形。箭头指向在变，三角形个数在变，三角形的实心与空心也在交替，一图三变，是典型的三重复合特征，需要拆成三条规律分别推导。',
      '只看单一维度都无法解释全部变化，三条线索互相印证，属于旋转+数量+填充的三重复合考点，难度最高，需逐步验证。',
      `第一步（旋转）：箭头每次${dir}旋转 ${Math.abs(step)}°，图3指向 ${norm(angles[2])}°，问号处应指向 ${ansA}°；第二步（数量）：三角形依次为 ${counts.join('、')} 个，每次增加1个，问号处应为 ${ansN} 个；第三步（填充）：实心、空心交替出现，图3为实心，问号处应为空心。`,
      ol), CUR_DIFF);
}

// 16. 高隐蔽换算（1大=3小）
function genConvH4(id) {
  const c = 3;
  const frames = [
    { b: 2, s: 0 }, { b: 2, s: 3 }, { b: 4, s: 0 },
  ];
  const units = frames.map(f => c * f.b + f.s);
  if (units[1] - units[0] !== units[2] - units[1]) return null;
  const ansU = units[2] + (units[1] - units[0]);
  const combos = [
    { b: 5, s: 0 }, { b: 4, s: 0 }, { b: 3, s: 1 }, { b: 1, s: 6 },
  ].map(x => ({ ...x, u: c * x.b + x.s }));
  const ansCombo = combos.find(x => x.u === ansU);
  const dset = combos.filter(x => x.u !== ansU).slice(0, 3);
  if (!ansCombo || dset.length < 3) return null;
  function fig(b, s) {
    const elems = [];
    const bigCells = shuffle(CELLS).slice(0, b).map(p => jit(p, 3));
    for (const p of bigCells) elems.push(`<circle cx="${p[0].toFixed(2)}" cy="${p[1].toFixed(2)}" r="11" ${ST}/>`);
    const free = CELLS.filter(p => !bigCells.some(u => Math.hypot(u[0] - p[0], u[1] - p[1]) < 20));
    const sp = shuffle(free).slice(0, s);
    for (const p of sp) { const q2 = jit(p, 3); elems.push(`<polygon points="${polyPts(q2[0], q2[1], 3, 8)}" ${ST}/>`); }
    return svgWrap(elems.join(''));
  }
  const all = shuffle([{ s: fig(ansCombo.b, ansCombo.s), ok: true, b: ansCombo.b, s2: ansCombo.s, u: ansCombo.u }, ...dset.map(x => ({ s: fig(x.b, x.s), ok: false, b: x.b, s2: x.s, u: x.u }))]);
  const answer = all.findIndex(o => o.ok);
  const desc = o => `为${o.b}个大圆和${o.s2}个小三角形，按1个大圆=3个小三角形换算共${o.u}个小三角形`;
  const ol = all.map((o, i) => { const L = 'ABCD'[i]; return o.ok ? `${L}项${desc(o)}，符合全部规律，当选。` : `${L}项${desc(o)}，不符合换算后的递变规律，排除；`; }).join('');
  return mkQ(id, '元素换算', pick(EXAMS), STD_PROMPT,
    seqFig(frames.map(f => fig(f.b, f.s))),
    all.map(o => o.s), answer,
    expl4(
      '题干三幅图中大圆与小三角形混排，大圆个数依次为2、2、4，小三角形个数为0、3、0，两个数列单独看都没有递变规律，元素总个数2、5、4也忽多忽少，直接计数完全行不通，属于高隐蔽的数量换算题。',
      '两种元素同现且此消彼长、单一计数均无规律，是元素换算的强隐蔽特征；位置与样式无规律，排除位置类与样式类考点。',
      `设1个大圆=3个小三角形，逐幅换算：图1为2个大圆=6个，图2为2个大圆+3个小三角形=9个，图3为4个大圆=12个，即 6、9、12，每次增加3个，故问号处应为 ${ansU} 个小三角形当量。`,
      ol), CUR_DIFF);
}

// ============ 主流程（2026-12-07 同质化修复：考点配额+run-length强制切换+标记轮换） ============
// 上下文变量：wrapper 设置当前档位与考点标签，各生成器 mkQ 结尾统一取 CUR_DIFF
let CUR_DIFF = 1, CUR_TAG = '';
function withCtx(diff, tag, fn) {
  const w = (id) => {
    CUR_DIFF = diff; CUR_TAG = tag;
    const q = fn(id);
    if (q) { q.diff = diff; q.rule_tag = [tag]; }
    return q;
  };
  w.TAG = tag;
  return w;
}
// 数量+位置题标记四选一轮换（禁止批量复用黑点；gates_v2 同步识别4种标记）
const DUAL_MARKERS = [
  { name: '黑点', svg: (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#1a1a1a"/>` },
  { name: '空心圈', svg: (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#1a1a1a" stroke-width="3.0"/>` },
  { name: '短线', svg: (x, y) => `<line x1="${x - 9}" y1="${y}" x2="${x + 9}" y2="${y}" stroke="#1a1a1a" stroke-width="3.0"/>` },
  { name: '小灰块', svg: (x, y) => `<rect x="${x - 7}" y="${y - 7}" width="14.00" height="14.00" fill="#888" stroke="none"/>` },
];
let dualMarkerSeq = 0;
// 固定生成约束（输出到每批日报，专家预审可见）
const GEN_CONSTRAINTS = [
  '考点配额：单纯数量等差递增≤12%（72/600）；平移/旋转遍历20%；黑白运算/去同存异18%；对称性15%；笔画数/部分数15%；元素遍历12%；元素换算8%。',
  '同一底层范式（rule_tag）连续最多3道，第4道强制切换考点。',
  '考点-布局绑定：数量题优先圆环布局，平移/旋转用九宫格，黑白运算/遍历用行列网格，不全自由散布。',
  '数量+位置题标记四选一轮换（黑点/空心圈/短线/小灰块），禁止批量复用同一标记；纯数量题不带位置标记。',
  '禁止批量复用相同推理范式；每题强制打 rule_tag 标签，闸口按配额实时校验，超限直接丢弃。',
];
// 每档位 tag 分配矩阵（已核算满足难度配额+tag上限：数量递增72/平移遍历115/叠加103/对称85/笔画部分90/遍历72/换算48）
const ALLOC = {
  1: { '数量递增': 17, '平移遍历': 65, '叠加运算': 58, '对称轴': 45, '笔画部分': 33, '元素遍历': 52 },
  2: { '数量递增': 25, '平移遍历': 50, '叠加运算': 45, '对称轴': 40, '笔画部分': 30, '元素遍历': 20 },
  3: { '数量递增': 30, '笔画部分': 27, '元素换算': 33 },
  4: { '三重复合': 15, '元素换算': 15 },
};
const RUN_MAX = 3; // 同一底层范式连续上限，第4道强制切换

const GEN_BY_DIFF = {
  1: [
    withCtx(1, '数量递增', genCount1), withCtx(1, '数量递增', genFaces1), withCtx(1, '数量递增', genLines1),
    withCtx(1, '平移遍历', genMove1), withCtx(1, '平移遍历', genRot1),
    withCtx(1, '叠加运算', genBW1), withCtx(1, '对称轴', genSym1),
    withCtx(1, '笔画部分', genParts1), withCtx(1, '元素遍历', genTravel1),
  ],
  2: [
    withCtx(2, '数量递增', genCountD), withCtx(2, '数量递增', genLinesD), withCtx(2, '数量递增', (id) => genDual(id, 2)),
    withCtx(2, '平移遍历', genMove1), withCtx(2, '平移遍历', genRot1),
    withCtx(2, '叠加运算', genBW1), withCtx(2, '对称轴', genSym1),
    withCtx(2, '笔画部分', genParts1), withCtx(2, '元素遍历', genTravel1),
  ],
  3: [
    withCtx(3, '数量递增', (id) => genDual(id, 3)),
    withCtx(3, '笔画部分', genStroke3), withCtx(3, '元素换算', genConv3),
  ],
  4: [
    withCtx(4, '三重复合', genTriple4), withCtx(4, '元素换算', genConvH4),
  ],
};
const QUOTA = [[1, 270], [2, 210], [3, 90], [4, 30]];

const dayOffset = Math.round((new Date(dayStr + 'T00:00:00+08:00') - new Date('2026-12-06T00:00:00+08:00')) / 86400000);
const START = 33001 + dayOffset * 1000;

const questions = [];
let idN = START;
const figSeen = new Set();
const stats = {};
// 专家反馈落实（2026-12-06回执）：
// 风险项1：位置平移为公考高频基础考点，每600题产出至少40-50题（平移遍历1档65+2档50，闸口后满足）
// 风险项2：三重复合必须打标difficulty=4【比较困难】，严禁打到3（生成时硬校验）
// 优化项：ABCD答案分布差值控制在±15以内（接受时软约束，终检兜底）
const BALANCE_MAX_GAP = 15;
const ansCount = [0, 0, 0, 0];
function canAccept(q) {
  if (q.__sub === '三重复合' && q.diff !== 4) throw new Error('三重复合难度打标错误(必须diff=4): ' + q.id);
  return ansCount[q.answer] - Math.min(...ansCount) < BALANCE_MAX_GAP;
}
function tryGen(g) {
  let q = null;
  try { q = g(idN + 1); } catch (e) { q = null; }
  if (!q) return null;
  if (q.fig !== '') {
    if (figHitsBank(q.fig)) return null; // 生成期预避让：撞存量直接重试，不流入闸口
    const fps = (q.fig.match(/<svg[\s\S]*?<\/svg>/g) || []).map(sv => quant6(sv)); // 2026-12-07：批内去重改6px，与闸口口径一致，避免2px去重放行、6px闸口击杀浪费定额
    if (fps.some(fp => figSeen.has(fp))) return null;
    fps.forEach(fp => figSeen.add(fp));
  } else if (Array.isArray(q.options) && q.options.length === 4 && optSigHitsBank(q)) {
    return null; // fig空题选项组合撞存量，重试
  }
  return q;
}
function commit(q) {
  idN++;
  q.生成批次 = dayStr;
  questions.push(q);
  ansCount[q.answer]++;
}
// tag→生成器组
const TAG_GENS = {};
for (const [d, arr] of Object.entries(GEN_BY_DIFF)) {
  TAG_GENS[d] = {};
  for (const g of arr) (TAG_GENS[d][g.TAG] = TAG_GENS[d][g.TAG] || []).push(g);
}
const genRound = {};
const tail = []; // 跨档位共享：同一底层范式连续最多3道（含档位边界）
for (const [diff, quota] of QUOTA) {
  const remain = { ...ALLOC[diff] };
  const total = Object.values(remain).reduce((a, b) => a + b, 0);
  if (total !== quota) throw new Error(`ALLOC[${diff}]合计${total}≠配额${quota}`);
  let got = 0, attempts = 0;
  while (got < total && attempts < total * 150) {
    attempts++;
    // run-length：尾部同一tag连续已达上限则强制切换
    let blocked = null;
    if (tail.length >= RUN_MAX) {
      const t = tail[tail.length - 1];
      let run = 0;
      for (let i = tail.length - 1; i >= 0 && tail[i] === t; i--) run++;
      if (run >= RUN_MAX) blocked = t;
    }
    let elig = Object.keys(remain).filter(t => remain[t] > 0 && t !== blocked);
    let fallback = false;
    if (!elig.length && blocked && remain[blocked] > 0) { elig = [blocked]; fallback = true; } // 仅剩被限tag时放行并告警
    if (!elig.length) break;
    // 剩余量最大优先（随机打破平局），均匀消耗各考点配额，避免单考点集中
    const mx = Math.max(...elig.map(t => remain[t]));
    const top = elig.filter(t => remain[t] === mx);
    const tag = top[ri(0, top.length - 1)];
    if (fallback) console.error(`WARN diff${diff}: 仅剩${tag}可出，run-length被迫放宽`);
    const gens = TAG_GENS[diff][tag];
    if (!gens) throw new Error(`diff${diff} 缺少tag=${tag}的生成器`);
    const gi = (genRound[diff + '|' + tag] = (genRound[diff + '|' + tag] || 0) + 1) - 1;
    const q = tryGen(gens[gi % gens.length]);
    if (!q || !canAccept(q)) continue;
    commit(q);
    remain[tag]--; got++;
    tail.push(tag);
  }
  const tagStat = {};
  questions.filter(q => q.diff === diff).forEach(q => { const t = q.rule_tag[0]; tagStat[t] = (tagStat[t] || 0) + 1; });
  stats['diff' + diff] = { target: quota, generated: got, attempts, tags: tagStat };
  if (got < quota) console.error(`WARN diff${diff}: only ${got}/${quota}`);
}

// 终检：三重复合打标与答案分布
const triBad = questions.filter(q => q.__sub === '三重复合' && q.diff !== 4);
if (triBad.length) throw new Error(`终检失败：三重复合难度打标错误 ${triBad.length} 道`);
const ansGap = Math.max(...ansCount) - Math.min(...ansCount);
if (ansGap > BALANCE_MAX_GAP) console.error(`WARN answer gap ${ansGap} > ${BALANCE_MAX_GAP}`);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'questions.json'), JSON.stringify(questions));
fs.writeFileSync(path.join(outDir, 'gen_stats.json'), JSON.stringify({ ...stats, constraints: GEN_CONSTRAINTS }, null, 1));
const bySub = {};
questions.forEach(q => bySub[q.__sub] = (bySub[q.__sub] || 0) + 1);
console.log(`generated ${questions.length} candidates for ${dayStr}`);
console.log('by difficulty:', JSON.stringify(stats));
console.log('by sub:', JSON.stringify(bySub));
const byTag = {};
questions.forEach(q => byTag[q.rule_tag[0]] = (byTag[q.rule_tag[0]] || 0) + 1);
console.log('by tag:', JSON.stringify(byTag));
console.log('constraints:', GEN_CONSTRAINTS.length, '条已写入 gen_stats.json');
console.log('answer dist:', [0, 1, 2, 3].map(a => questions.filter(q => q.answer === a).length).join('/'));
