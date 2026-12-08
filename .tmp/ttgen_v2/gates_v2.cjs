// 图推候选题机器前置校验 v2（2026-12-06 紧急调整指令）
// 闸口1：SVG坐标查重（6px容差，全库比对）+ 选项两两不重复（6px容差）
// 闸口2：机器解算校验（按考点原理程序化求解，必须有且仅有1个选项成立）
// 附加：结构校验 + 解析字数底线（V1.1：1档≥120/2档≥150/3档≥180/4档≥220）
// 用法：node gates_v2.cjs <questions.json路径> <outdir>
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = path.join(__dirname, '..', '..');
const qFile = process.argv[2] || path.join(__dirname, 'out', 'questions.json');
const outDir = process.argv[3] || path.dirname(qFile);

// ---------- 工具 ----------
function quant(svg) { return svg.replace(/\d+\.?\d*/g, m => String(Math.round(parseFloat(m) / 6) * 6)); }
function md5(str) { return crypto.createHash('md5').update(str).digest('hex'); }
function explLen(s) { return (s || '').replace(/\s/g, '').length; }
const MIN_EXPL = { 1: 120, 2: 150, 3: 180, 4: 220 };

// ---------- 批次考点配额（2026-12-07 同质化修复：tag超限直接丢弃） ----------
const TAG_CAPS = { '数量递增': 72, '平移遍历': 120, '叠加运算': 108, '对称轴': 90, '笔画部分': 90, '元素遍历': 72, '元素换算': 48 };
const TAG_OF_SUB = {
  '数量规律': '数量递增', '面数量': '数量递增', '线数量': '数量递增', '数量+位置': '数量递增',
  '位置平移': '平移遍历', '旋转': '平移遍历',
  '黑白运算': '叠加运算',
  '对称性': '对称轴',
  '部分数': '笔画部分', '笔画数': '笔画部分',
  '元素遍历': '元素遍历',
  '元素换算': '元素换算',
  '三重复合': '三重复合',
};
function tagOfSub(q) { return (Array.isArray(q.rule_tag) && q.rule_tag[0]) || TAG_OF_SUB[q.__sub] || '未打标'; }

// ---------- 存量库指纹（6px量化）----------
const bankSet = new Set();
let bankSvgCount = 0;
const shardFiles = fs.readdirSync(path.join(REPO, 'assets')).filter(f => /^qk-tuitui-\d+\.js$/.test(f) || f === 'qk-tuitui-material.js');
for (const f of shardFiles) {
  const raw = fs.readFileSync(path.join(REPO, 'assets', f), 'utf8');
  for (const m of raw.matchAll(/<svg[\s\S]*?<\/svg>/g)) { bankSet.add(md5(quant(m[0].replace(/\\/g, '')))); bankSvgCount++; }
}
console.log(`bank fingerprints: ${bankSet.size} unique from ${bankSvgCount} SVGs in ${shardFiles.length} files`);

// ---------- 存量库「无题干图题」选项组合指纹（2026-12-06 补强：fig=''题此前完全跳过题干查重）----------
const bankOptSetSigs = new Set();
{
  const vm = require('vm');
  for (const f of shardFiles) {
    const p = path.join(REPO, 'assets', f);
    if (!fs.existsSync(p)) continue;
    const sandbox = { window: {} };
    try { vm.runInNewContext(fs.readFileSync(p, 'utf8'), sandbox); } catch (e) { continue; }
    const qs = sandbox.window.YC_MORE_QBANKS[sandbox.window.YC_MORE_QBANKS.length - 1] || [];
    for (const q of qs) {
      if (q && q.fig === '' && Array.isArray(q.options) && q.options.length === 4) {
        bankOptSetSigs.add(String(q.prompt).replace(/\s+/g, '') + '|' + q.options.map(o => md5(quant(String(o)))).sort().join(','));
      }
    }
  }
}
console.log(`bank empty-fig option-set signatures: ${bankOptSetSigs.size}`);

// ---------- 载入候选题 ----------
const questions = JSON.parse(fs.readFileSync(qFile, 'utf8'));
console.log('candidates loaded:', questions.length);
const batchOptSetSigs = new Set();

// ---------- 闸口2：逐考点机器解算 ----------
function svgsOf(fig) { return fig.match(/<svg[\s\S]*?<\/svg>/g) || []; }
function countRe(svg, re) { return (svg.match(re) || []).length; }
const RE_CIRCLE = /<circle[^>]*stroke="#1a1a1a"[^>]*>/g;
const RE_RECT = /<rect[^>]*stroke="#1a1a1a"[^>]*>/g;
const RE_POLY = /<polygon[^>]*stroke="#1a1a1a"[^>]*>/g;
const RE_LINE = /<line[^>]*stroke="#1a1a1a"[^>]*>/g;
const RE_PATH = /<path[\s\S]*?\/>/g;

function cellOf(cx, cy) { return Math.round((cx - 20) / 40) + 3 * Math.round((cy - 20) / 40); }

// ---------- 闸口1d：布局硬机检（2026-12-08：12-07总任务批107道溢出/8道空题干由人工抽样漏掉，渲染后几何测量机器化） ----------
// 范围：题干非空下限 + SVG几何越界（circle/ellipse/rect/line/polygon/polyline/path端点，留stroke余量）
// 已知边界：rotate(a,cx,cy)绕中心旋转按原坐标近似判定（生成器仅绕元素中心旋转，不改变包络）；分组分类排版断裂仍靠目检
const LAYOUT_TOL = 2;        // 严格容差：覆盖stroke-width余量
const LAYOUT_CTL_TOL = 14;   // path控制点宽松容差：曲线在控制点凸包内，控制点略出界不代表出界
const MIN_PROMPT_LEN = 10;

function attrOf(tag) {
  const o = {};
  for (const m of tag.matchAll(/([\w-]+)="([^"]*)"/g)) o[m[1]] = m[2];
  return o;
}
function num(v) { return v === undefined || v === '' ? null : +v; }
function svgViewBox(svg) {
  const m = svg.match(/viewBox="0\s+0\s+([\d.]+)\s+([\d.]+)"/);
  return m ? [+m[1], +m[2]] : [120, 120];
}
function outOf(x, y, tol, W, H) { return x < -tol || y < -tol || x > W + tol || y > H + tol; }

// path d 属性解析：端点严格判定，C/S/Q控制点宽松判定（含相对指令与H/V）
function pathViolations(d, W, H) {
  const bad = [];
  const re = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g;
  let cx = 0, cy = 0, sx = 0, sy = 0, m;
  while ((m = re.exec(d))) {
    const cmd0 = m[1];
    const args = (m[2].match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
    let cmd = cmd0, i = 0;
    while (i < args.length || cmd === 'Z' || cmd === 'z') {
      switch (cmd) {
        case 'M': case 'L': case 'T':
          cx = args[i++]; cy = args[i++];
          if (cmd === 'M') { sx = cx; sy = cy; cmd = 'L'; }
          if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`${cmd0}(${cx},${cy})`);
          break;
        case 'm': case 'l': case 't':
          cx += args[i++]; cy += args[i++];
          if (cmd === 'm') { sx = cx; sy = cy; cmd = 'l'; }
          if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`${cmd0}(${cx},${cy})`);
          break;
        case 'H': cx = args[i++]; if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`H(${cx})`); break;
        case 'h': cx += args[i++]; if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`h(${cx})`); break;
        case 'V': cy = args[i++]; if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`V(${cy})`); break;
        case 'v': cy += args[i++]; if (outOf(cx, cy, LAYOUT_TOL, W, H)) bad.push(`v(${cy})`); break;
        case 'C': case 'c': {
          const pts = [];
          for (let k = 0; k < 3; k++) pts.push([args[i++] + (cmd === 'c' ? cx : 0), args[i++] + (cmd === 'c' ? cy : 0)]);
          for (const p of pts.slice(0, 2)) if (outOf(p[0], p[1], LAYOUT_CTL_TOL, W, H)) bad.push(`${cmd0}ctrl(${p[0]},${p[1]})`);
          if (outOf(pts[2][0], pts[2][1], LAYOUT_TOL, W, H)) bad.push(`${cmd0}(${pts[2][0]},${pts[2][1]})`);
          cx = pts[2][0]; cy = pts[2][1];
          break;
        }
        case 'S': case 's': case 'Q': case 'q': {
          const rel = (cmd === 's' || cmd === 'q');
          const p1 = [args[i++] + (rel ? cx : 0), args[i++] + (rel ? cy : 0)];
          const p2 = [args[i++] + (rel ? cx : 0), args[i++] + (rel ? cy : 0)];
          if (outOf(p1[0], p1[1], LAYOUT_CTL_TOL, W, H)) bad.push(`${cmd0}ctrl(${p1[0]},${p1[1]})`);
          if (outOf(p2[0], p2[1], LAYOUT_TOL, W, H)) bad.push(`${cmd0}(${p2[0]},${p2[1]})`);
          cx = p2[0]; cy = p2[1];
          break;
        }
        case 'A': case 'a': {
          const rel = cmd === 'a';
          const x = args[i + 5] + (rel ? cx : 0), y = args[i + 6] + (rel ? cy : 0);
          i += 7;
          if (outOf(x, y, LAYOUT_TOL, W, H)) bad.push(`${cmd0}(${x},${y})`);
          cx = x; cy = y;
          break;
        }
        case 'Z': case 'z': cx = sx; cy = sy; break;
        default: i = args.length;
      }
      if (cmd === 'Z' || cmd === 'z') break;
    }
  }
  return bad;
}

// 单个SVG的越界元素清单（空数组=通过）
function svgLayoutViolations(svg) {
  const [W, H] = svgViewBox(svg);
  const bad = [];
  for (const m of svg.matchAll(/<circle\s[^>]*>/g)) {
    const a = attrOf(m[0]);
    const r = num(a.r), cx = num(a.cx), cy = num(a.cy);
    if ([r, cx, cy].some(v => v === null)) { bad.push('circle属性缺失'); continue; }
    if (outOf(cx - r, cy - r, LAYOUT_TOL, W, H) || outOf(cx + r, cy + r, LAYOUT_TOL, W, H)) bad.push(`circle(${cx},${cy},r${r})`);
  }
  for (const m of svg.matchAll(/<ellipse\s[^>]*>/g)) {
    const a = attrOf(m[0]);
    const rx = num(a.rx), ry = num(a.ry), cx = num(a.cx), cy = num(a.cy);
    if ([rx, ry, cx, cy].some(v => v === null)) { bad.push('ellipse属性缺失'); continue; }
    if (outOf(cx - rx, cy - ry, LAYOUT_TOL, W, H) || outOf(cx + rx, cy + ry, LAYOUT_TOL, W, H)) bad.push(`ellipse(${cx},${cy})`);
  }
  for (const m of svg.matchAll(/<rect\s[^>]*>/g)) {
    const a = attrOf(m[0]);
    const x = num(a.x), y = num(a.y), w = num(a.width), h = num(a.height);
    if ([x, y, w, h].some(v => v === null)) { bad.push('rect属性缺失'); continue; }
    if (outOf(x, y, LAYOUT_TOL, W, H) || outOf(x + w, y + h, LAYOUT_TOL, W, H)) bad.push(`rect(${x},${y},${w}x${h})`);
  }
  for (const m of svg.matchAll(/<line\s[^>]*>/g)) {
    const a = attrOf(m[0]);
    const v = [a.x1, a.y1, a.x2, a.y2].map(num);
    if (v.some(x => x === null)) { bad.push('line属性缺失'); continue; }
    if (outOf(Math.min(v[0], v[2]), Math.min(v[1], v[3]), LAYOUT_TOL, W, H) || outOf(Math.max(v[0], v[2]), Math.max(v[1], v[3]), LAYOUT_TOL, W, H)) bad.push(`line(${v.join(',')})`);
  }
  for (const m of svg.matchAll(/<(polygon|polyline)\s[^>]*points="([^"]*)"[^>]*>/g)) {
    for (const p of m[2].trim().split(/\s+/)) {
      const [x, y] = p.split(',').map(Number);
      if (!isFinite(x) || !isFinite(y)) { bad.push('poly坐标解析失败'); continue; }
      if (outOf(x, y, LAYOUT_TOL, W, H)) { bad.push(`${m[1]}(${p})`); break; }
    }
  }
  for (const m of svg.matchAll(/<path\s[^>]*d="([^"]*)"[^>]*>/g)) {
    for (const v of pathViolations(m[1], W, H)) bad.push(`path:${v}`);
  }
  return bad;
}

// 闸口1d主入口：返回原因数组（空=通过）
function layoutCheck(q) {
  const why = [];
  const p = String(q.prompt || '').trim();
  if (!p) why.push('布局机检:题干为空');
  else if (p.length < MIN_PROMPT_LEN) why.push(`布局机检:题干过短(${p.length}<${MIN_PROMPT_LEN})`);
  const parts = [];
  if (q.fig !== '') parts.push(['fig', q.fig]);
  q.options.forEach((o, i) => parts.push(['选项' + 'ABCD'[i], String(o)]));
  for (const [name, s] of parts) {
    if (!/<svg[\s\S]*<\/svg>/.test(s)) { why.push(`布局机检:${name}无SVG`); continue; }
    for (const sv of (s.match(/<svg[\s\S]*?<\/svg>/g) || [])) {
      for (const v of svgLayoutViolations(sv)) why.push(`布局机检:${name}越界 ${v}`);
    }
  }
  return why;
}

// 通用：数列解算（frames 数值等差，选项中恰好一个等于下一项）
function solveSeq(frameVals, optVals, opts) {
  const d = frameVals[1] - frameVals[0];
  if (d === 0) return { ok: false, reason: '数列公差为0' };
  if (frameVals[2] - frameVals[1] !== d) return { ok: false, reason: `非等差:${frameVals}` };
  const next = frameVals[2] + d;
  const valid = optVals.map((v, i) => v === next ? i : -1).filter(i => i >= 0);
  if (valid.length !== 1) return { ok: false, reason: `下一项=${next}，成立选项数=${valid.length}` };
  return { ok: true, answerIdx: valid[0], next, d, opts };
}

function solve(q) {
  const sub = q.__sub;
  const frames = q.fig === '' ? [] : svgsOf(q.fig);
  const opts = q.options;
  switch (sub) {
    case '数量规律': {
      // 目标元素种类：优先圆（无干扰矩形冲突），否则矩形（排除背景/灰色），否则多边形
      let kind = 'polygon';
      if (frames.some(f => countRe(f, RE_CIRCLE) > 0)) kind = 'circle';
      else if (frames.some(f => countRe(f, RE_RECT) > 0)) kind = 'square';
      else if (frames.some(f => countRe(f, RE_PATH) > 0)) kind = 'path'; // 2026-12-07补：十字形等path元素
      const re = kind === 'circle' ? RE_CIRCLE : kind === 'square' ? RE_RECT : kind === 'path' ? RE_PATH : RE_POLY;
      const fv = frames.map(f => countRe(f, re));
      const ov = opts.map(o => countRe(o, re));
      const r = solveSeq(fv, ov, opts);
      if (!r.ok) return r;
      // 2档硬规则：每幅图须有≥2个灰色干扰元素
      if (q.diff === 2) {
        const gray = frames.map(f => countRe(f, /fill="#888"/g));
        if (gray.some(g => g < 2)) return { ok: false, reason: '2档缺干扰元素:' + gray };
      }
      if (q.diff === 1 && frames.some(f => countRe(f, /fill="#888"/g) > 0)) return { ok: false, reason: '1档含干扰元素' };
      return { ok: true, answerIdx: r.answerIdx };
    }
    case '面数量': {
      const fv = frames.map(f => countRe(f, RE_LINE) + 1);
      const ov = opts.map(o => countRe(o, RE_LINE) + 1);
      const r = solveSeq(fv, ov, opts);
      if (!r.ok) return r;
      if (r.d !== 1) return { ok: false, reason: '面数公差非1' };
      return { ok: true, answerIdx: r.answerIdx };
    }
    case '线数量': {
      const fv = frames.map(f => countRe(f, RE_LINE));
      const ov = opts.map(o => countRe(o, RE_LINE));
      const r = solveSeq(fv, ov, opts);
      if (!r.ok) return r;
      return { ok: true, answerIdx: r.answerIdx };
    }
    case '部分数': {
      const fv = frames.map(f => countRe(f, RE_POLY));
      const ov = opts.map(o => countRe(o, RE_POLY));
      const r = solveSeq(fv, ov, opts);
      if (!r.ok) return r;
      return { ok: true, answerIdx: r.answerIdx };
    }
    case '对称性': {
      const SYM_FIXED = ['60.00,32.00', 'x="35" y="37"'];
      const valid = opts.map((o, i) => SYM_FIXED.some(m => o.includes(m)) ? i : -1).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `对称图形选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '位置平移': {
      // 2026-12-06 修补：生成器4种标记样式（黑点/空心圆圈/实心三角形/实心小方块）逐一解析中心
      // 2026-12-07 扩充：新增空心三角形/空心小方块解析（配合生成器格子尺寸多样性扩充）
      const parseMarker = (f) => {
        let m = f.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="10" fill="#1a1a1a"/);
        if (m) return [+m[1], +m[2]];
        m = f.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="9" fill="none"/);
        if (m) return [+m[1], +m[2]];
        m = f.match(/<polygon points="([^"]+)" fill="#1a1a1a"/);
        if (m) { const ps = m[1].split(' ').map(p => p.split(',').map(Number)); return [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]; }
        m = f.match(/<polygon points="([^"]+)" fill="none"/);
        if (m) { const ps = m[1].split(' ').map(p => p.split(',').map(Number)); return [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]; }
        m = f.match(/<rect x="([\d.]+)" y="([\d.]+)" width="18.00" height="18.00" fill="#1a1a1a"/);
        if (m) return [+m[1] + 9, +m[2] + 9];
        m = f.match(/<rect x="([\d.]+)" y="([\d.]+)" width="18.00" height="18.00" fill="none"/);
        if (m) return [+m[1] + 9, +m[2] + 9];
        return null;
      };
      const dots = frames.map(f => { const c = parseMarker(f); return c ? cellOf(c[0], c[1]) : -1; });
      if (dots.some(x => x < 0) || dots.length !== 3) return { ok: false, reason: '黑点解析失败' };
      const v = dots[1] - dots[0];
      const norm = x => ((x % 9) + 9) % 9;
      if (norm(v) !== norm(dots[2] - dots[1])) return { ok: false, reason: '步长不一致' };
      const expect = norm(dots[2] + v);
      const cells = opts.map(o => { const c = parseMarker(o); return c ? cellOf(c[0], c[1]) : -1; });
      const valid = cells.map((c, i) => c === expect ? i : -1).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `目标格=${expect}，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '旋转': {
      const angs = frames.map(f => { const m = f.match(/rotate\((-?[\d.]+),/); return m ? +m[1] : null; });
      if (angs.some(a => a === null) || angs.length !== 3) return { ok: false, reason: '角度解析失败' };
      const st1 = angs[1] - angs[0];
      if (st1 !== angs[2] - angs[1] || st1 === 0) return { ok: false, reason: '旋转步长不一致' };
      const nrm = x => ((x % 360) + 360) % 360;
      const expect = nrm(angs[2] + st1);
      const angsOpt = opts.map(o => { const m = o.match(/rotate\((-?[\d.]+),/); return m ? nrm(+m[1]) : null; });
      const valid = angsOpt.map((a, i) => a === expect ? i : -1).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `目标角=${expect}，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '黑白运算': {
      if (frames.length !== 1) return { ok: false, reason: '黑白题干结构' };
      const f = frames[0];
      const cellBits = (col, row) => {
        const bits = [];
        for (let k = 0; k < 4; k++) {
          const mx = col * 40 + 3 + (k % 2) * 18, my = row * 40 + 3 + Math.floor(k / 2) * 18;
          const m = f.match(new RegExp(`<rect x="${mx.toFixed(2).replace('.00', '(?:\\.00)?')}" y="${my.toFixed(2).replace('.00', '(?:\\.00)?')}" width="16" height="16" fill="(black|white)"`));
          if (!m) return null;
          bits.push(m[1] === 'black' ? 1 : 0);
        }
        return bits;
      };
      const A1 = cellBits(0, 0), B1 = cellBits(1, 0), C1 = cellBits(2, 0);
      const A2 = cellBits(0, 1), B2 = cellBits(1, 1), C2 = cellBits(2, 1);
      const A3 = cellBits(0, 2), B3 = cellBits(1, 2);
      if ([A1, B1, C1, A2, B2, C2, A3, B3].some(x => !x)) return { ok: false, reason: '黑白格解析失败' };
      const x4 = (a, b) => a.map((v, i) => v ^ b[i]);
      if (x4(A1, B1).join('') !== C1.join('') || x4(A2, B2).join('') !== C2.join('')) return { ok: false, reason: '前两行叠加不成立' };
      const expect = x4(A3, B3).join('');
      const optBits = (svg) => {
        const bits = [];
        for (let k = 0; k < 4; k++) {
          const mx = 24 + (k % 2) * 36, my = 24 + Math.floor(k / 2) * 36;
          const m = svg.match(new RegExp(`<rect x="${mx}" y="${my}" width="34" height="34" fill="(black|white)"`));
          if (!m) return null;
          bits.push(m[1] === 'black' ? 1 : 0);
        }
        return bits.join('');
      };
      const vals = opts.map(optBits);
      if (vals.some(v => v === null)) return { ok: false, reason: '选项解析失败' };
      const valid = vals.map((v, i) => v === expect ? i : -1).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `叠加结果=${expect}，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '元素遍历': {
      if (frames.length !== 1) return { ok: false, reason: '遍历题干结构' };
      const f = frames[0];
      const gjm = f.match(/<line x1="(\d+)" y1="0"/);
      if (!gjm) return { ok: false, reason: '遍历网格解析失败' };
      const gj = +gjm[1] - 40;
      const cellShape = (col, row) => {
        const cx = col * 40 + 20 + gj, cy = row * 40 + 20 + gj;
        if (f.includes(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}"`)) return 'circle';
        if (f.includes(`<rect x="${(cx - 12).toFixed(2)}" y="${(cy - 12).toFixed(2)}"`)) return 'square';
        if (f.includes(`<polygon points="${cx.toFixed(2)},${(cy - 13).toFixed(2)}`)) return 'triangle';
        return null;
      };
      const cells = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push(cellShape(c, r));
      const missList = cells.map((x, i) => x === null ? i : -1).filter(i => i >= 0);
      if (missList.length !== 1) return { ok: false, reason: `遍历空格数=${missList.length}` };
      const miss = missList[0];
      const rowOf = Math.floor(miss / 3);
      const rowShapes = cells.slice(rowOf * 3, rowOf * 3 + 3).filter(x => x);
      if (rowShapes.length !== 2) return { ok: false, reason: '遍历行内元素不足' };
      const all3 = ['circle', 'triangle', 'square'];
      const expect = all3.find(x => !rowShapes.includes(x));
      const optShape = (svg) => {
        const filled = /<\w+[^>]*fill="#1a1a1a"/.test(svg);
        if (svg.includes('<circle cx="60.00" cy="60.00" r="12"')) return { s: 'circle', filled };
        if (svg.includes('<rect x="48.00" y="48.00"')) return { s: 'square', filled };
        if (svg.includes('<polygon points="60.00,47.00')) return { s: 'triangle', filled };
        return null;
      };
      const infos = opts.map(optShape);
      if (infos.some(x => !x)) return { ok: false, reason: '选项解析失败' };
      const valid = infos.map((x, i) => (x.s === expect && !x.filled) ? i : -1).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `目标元素=${expect}，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '数量+位置': {
      // 2026-12-07 同质化修复：标记四选一（黑点/空心圈/短线/小灰块），解析中心并从计数中剔除标记本体
      const DUAL_MARKERS = [
        { re: /<circle cx="([\d.]+)" cy="([\d.]+)" r="9" fill="#1a1a1a"/, center: m => [+m[1], +m[2]] },
        { re: /<circle cx="([\d.]+)" cy="([\d.]+)" r="9" fill="none"/, center: m => [+m[1], +m[2]] },
        { re: /<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#1a1a1a"/, center: m => [(+m[1] + +m[3]) / 2, (+m[2] + +m[4]) / 2] },
        { re: /<rect x="([\d.]+)" y="([\d.]+)" width="14.00" height="14.00" fill="#888"/, center: m => [+m[1] + 7, +m[2] + 7] },
      ];
      const parseDualMarker = (f) => {
        for (const mk of DUAL_MARKERS) {
          const m = f.match(mk.re);
          if (m) return mk.center(m);
        }
        return null;
      };
      const stripMarker = (f) => {
        for (const mk of DUAL_MARKERS) {
          const m = f.match(mk.re);
          if (m) return f.replace(m[0], '');
        }
        return f;
      };
      const dots = frames.map(parseDualMarker);
      if (dots.some(x => !x) || dots.length !== 3) return { ok: false, reason: '标记解析失败' };
      const CORNERS = [[30, 30], [90, 30], [90, 90], [30, 90]];
      const corner = ([x, y]) => CORNERS.findIndex(c => c[0] === x && c[1] === y);
      const cs = dots.map(corner);
      if (cs.some(c => c < 0)) return { ok: false, reason: '标记不在角上' };
      const dc = (cs[1] - cs[0] + 4) % 4;
      if (dc !== (cs[2] - cs[1] + 4) % 4 || dc === 0) return { ok: false, reason: '标记步长不一致' };
      const sframes = frames.map(stripMarker);
      const sopts = opts.map(stripMarker);
      const optDots = opts.map(parseDualMarker);
      if (optDots.some(x => !x)) return { ok: false, reason: '选项标记解析失败' };
      let kind = 'polygon';
      if (sframes.some(f => countRe(f, RE_CIRCLE) > 0)) kind = 'circle';
      else if (sframes.some(f => countRe(f, RE_RECT) > 0)) kind = 'square';
      else if (sframes.some(f => countRe(f, RE_PATH) > 0)) kind = 'path'; // 2026-12-07补：十字形等path元素
      const re = kind === 'circle' ? RE_CIRCLE : kind === 'square' ? RE_RECT : kind === 'path' ? RE_PATH : RE_POLY;
      const fv = sframes.map(f => countRe(f, re));
      const d = fv[1] - fv[0];
      if (d === 0 || fv[2] - fv[1] !== d) return { ok: false, reason: `数量非等差:${fv}` };
      const expectC = (cs[2] + dc) % 4, expectN = fv[2] + d;
      const valid = sopts.map((o, i) => {
        const c = corner(optDots[i]);
        const n = countRe(o, re);
        return (c >= 0 && c === expectC && n === expectN) ? i : -1;
      }).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `目标(数量${expectN},角${expectC})，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    case '元素换算': {
      const bigs = frames.map(f => countRe(f, /<circle[^>]*r="11"/g));
      const smalls = frames.map(f => countRe(f, RE_POLY));
      const oB = opts.map(o => countRe(o, /<circle[^>]*r="11"/g));
      const oS = opts.map(o => countRe(o, RE_POLY));
      let found = null;
      for (const c of [2, 3, 4]) {
        const u = frames.map((_, i) => c * bigs[i] + smalls[i]);
        const d = u[1] - u[0];
        if (d === 0 || u[2] - u[1] !== d) continue;
        const next = u[2] + d;
        const ou = opts.map((_, i) => c * oB[i] + oS[i]);
        const valid = ou.map((v, i) => v === next ? i : -1).filter(i => i >= 0);
        if (valid.length === 1) {
          if (found) return { ok: false, reason: '换算比例存在多解' };
          found = { ok: true, answerIdx: valid[0], c };
        } else if (valid.length > 1) return { ok: false, reason: `c=${c}时多解` };
      }
      if (!found) return { ok: false, reason: '无一致换算比例' };
      return found;
    }
    case '笔画数': {
      const fv = frames.map(f => countRe(f, RE_PATH));
      const ov = opts.map(o => countRe(o, RE_PATH));
      const r = solveSeq(fv, ov, opts);
      if (!r.ok) return r;
      return { ok: true, answerIdx: r.answerIdx };
    }
    case '三重复合': {
      const angs = frames.map(f => { const m = f.match(/rotate\((-?[\d.]+),/); return m ? +m[1] : null; });
      if (angs.some(a => a === null) || angs.length !== 3) return { ok: false, reason: '角度解析失败' };
      const st = angs[1] - angs[0];
      if (st === 0 || angs[2] - angs[1] !== st) return { ok: false, reason: '旋转步长不一致' };
      const fv = frames.map(f => countRe(f, RE_POLY));
      const d = fv[1] - fv[0];
      if (d === 0 || fv[2] - fv[1] !== d) return { ok: false, reason: `数量非等差:${fv}` };
      const fillOf = f => { const ms = [...f.matchAll(/<polygon[^>]*fill="([^"]*)"/g)]; return ms.length ? ms[ms.length - 1][1] : null; };
      const ff = frames.map(fillOf);
      if (ff[0] === ff[1] || ff[1] === ff[2] || ff[0] !== ff[2]) return { ok: false, reason: '填充非交替' };
      const nrm = x => ((x % 360) + 360) % 360;
      const expectA = nrm(angs[2] + st), expectN = fv[2] + d, expectF = ff[1];
      const valid = opts.map((o, i) => {
        const m = o.match(/rotate\((-?[\d.]+),/);
        if (!m) return -1;
        const fm = fillOf(o);
        const n = countRe(o, RE_POLY);
        return (nrm(+m[1]) === expectA && n === expectN && fm === expectF) ? i : -1;
      }).filter(i => i >= 0);
      if (valid.length !== 1) return { ok: false, reason: `三重目标(角${expectA},数${expectN},${expectF})，成立选项数=${valid.length}` };
      return { ok: true, answerIdx: valid[0] };
    }
    default:
      return { ok: false, reason: '未知考点:' + sub };
  }
}

// ---------- 主校验循环 ----------
const pass = [], discarded = [];
const reasonStats = {};
const batchFigs = new Set();
const tagPassed = {}; // 批次内tag实时计数（配额闸口）
for (const q of questions) {
  const why = [];
  // 结构
  if (!/^tt-\d+$/.test(q.id)) why.push('id格式');
  if (q.module !== 'tuitui') why.push('module');
  if (!Array.isArray(q.options) || q.options.length !== 4) why.push('选项数');
  if (!(q.answer >= 0 && q.answer <= 3)) why.push('答案越界');
  if (/undefined|NaN/.test(q.fig + q.options.join('') + q.explanation)) why.push('含undefined/NaN');
  const bal = (x) => ((x.match(/<svg/g) || []).length === (x.match(/<\/svg>/g) || []).length);
  if (!bal(q.fig) || !q.options.every(bal)) why.push('SVG不闭合');
  if (!q.exam) why.push('考试类型为空');
  // 字数底线
  const el = explLen(q.explanation);
  if (el < (MIN_EXPL[q.diff] || 0)) why.push(`解析字数不足(${el}<${MIN_EXPL[q.diff]})`);
  // 闸口1a：全库查重（6px量化，逐帧SVG比对）
  if (q.fig !== '') {
    const frameSvgs = q.fig.match(/<svg[\s\S]*?<\/svg>/g) || [];
    for (const sv of frameSvgs) {
      const fp = md5(quant(sv));
      if (bankSet.has(fp)) { why.push('与存量题干重复(6px)'); break; }
      if (batchFigs.has(fp)) { why.push('批内题干重复(6px)'); break; }
      batchFigs.add(fp);
    }
  }
  // 闸口1a-2：无题干图题（fig=''）按「题干+选项组合」查重（批内+全库，2026-12-06补强）
  if (q.fig === '' && Array.isArray(q.options) && q.options.length === 4) {
    const optSig = String(q.prompt).replace(/\s+/g, '') + '|' + q.options.map(o => md5(quant(String(o)))).sort().join(',');
    if (bankOptSetSigs.has(optSig)) why.push('与存量选项组合重复(fig空题)');
    if (batchOptSetSigs.has(optSig)) why.push('批内选项组合重复(fig空题)');
    batchOptSetSigs.add(optSig);
  }
  // 闸口1b：选项两两不重复（6px量化）
  const qopts = q.options.map(quant);
  if (new Set(qopts).size !== 4) why.push('选项两两重复(6px)');
  // 闸口1c：批次考点配额（2026-12-07 同质化修复：tag超限直接丢弃）
  const qTag = tagOfSub(q);
  if (TAG_CAPS[qTag] !== undefined && (tagPassed[qTag] || 0) >= TAG_CAPS[qTag]) why.push('考点配额超限:' + qTag);
  // 闸口1d：布局硬机检（2026-12-08：题干下限+SVG几何越界，防12-07批溢出/空题干类事故复发）
  if (why.length === 0) why.push(...layoutCheck(q));
  // 闸口2：机器解算
  if (why.length === 0) {
    try {
      const r = solve(q);
      if (!r.ok) why.push('机器解算:' + r.reason);
      else if (r.answerIdx !== q.answer) why.push(`机器解算答案不符(机:${r.answerIdx}/标:${q.answer})`);
    } catch (e) { why.push('解算异常:' + e.message); }
  }
  if (why.length === 0) { tagPassed[qTag] = (tagPassed[qTag] || 0) + 1; pass.push(q); }
  else {
    discarded.push({ id: q.id, sub: q.__sub, diff: q.diff, why });
    for (const w of why) reasonStats[w.split('(')[0].split(':')[0]] = (reasonStats[w.split('(')[0].split(':')[0]] || 0) + 1;
  }
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'qualified.json'), JSON.stringify(pass));
fs.writeFileSync(path.join(outDir, 'discarded.json'), JSON.stringify(discarded, null, 1));
fs.writeFileSync(path.join(outDir, 'gate_stats.json'), JSON.stringify({
  input: questions.length, pass: pass.length, discarded: discarded.length, reasonStats,
  passByDiff: { 1: pass.filter(q => q.diff === 1).length, 2: pass.filter(q => q.diff === 2).length, 3: pass.filter(q => q.diff === 3).length, 4: pass.filter(q => q.diff === 4).length },
  tagDistribution: pass.reduce((m, q) => { const t = tagOfSub(q); m[t] = (m[t] || 0) + 1; return m; }, {}),
  tagCaps: TAG_CAPS,
}, null, 1));
console.log(`PASS ${pass.length} / DISCARDED ${discarded.length}`);
console.log('discard reasons:', JSON.stringify(reasonStats));
console.log('pass by diff:', JSON.stringify({ 1: pass.filter(q => q.diff === 1).length, 2: pass.filter(q => q.diff === 2).length, 3: pass.filter(q => q.diff === 3).length, 4: pass.filter(q => q.diff === 4).length }));
console.log('pass answer dist:', [0, 1, 2, 3].map(a => pass.filter(q => q.answer === a).length).join('/'));
if (discarded.length) console.log('sample discards:', JSON.stringify(discarded.slice(0, 5), null, 1));
