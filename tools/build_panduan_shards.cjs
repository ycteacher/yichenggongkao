/* 判断推理图文课配套刷题分片构建（2026-12-22）
 * 站长令：判断推理11条图文课目录页从现有题库挑对口题配上，逐题核验正确性，配不上不强凑。
 * 题源：assets/qk-panduan-01~15.js（12519题）+ assets/qk-tuitui-135.js（371题，已视觉核验）。
 * 产出：assets/vid-kj-panduan-b1..b10.js + vid-kj-panduan-mix.js（每片10题）。
 * 只新增分片文件，不改任何已有题目ID/题干/答案。 */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = { YC_MORE_QBANKS: [] };
const A = p => path.join(__dirname, '..', 'assets', p);
for (const f of fs.readdirSync(A('')).filter(f => /^qk-(panduan-\d+|tuitui-135)\.js$/.test(f)).sort()) {
  eval(fs.readFileSync(A(f), 'utf8'));
}
let all = [];
for (const arr of global.window.YC_MORE_QBANKS) all = all.concat(arr);
const byId = new Map(all.map(q => [q.id, q]));
console.log('题源总数', all.length);

/* ---------- 分块（按优先级，一题只进一块） ---------- */
function classify(q) {
  const p = q.prompt || '';
  if (q.__sub === '类比推理') return 'b7';
  if (q.__sub === '定义判断') return 'b8';
  if (q.module === 'tuitui') return 'b9';
  if (q.__sub !== '逻辑判断') return null;
  if (/真话|假话|说谎|只有一人|全对|全错|都为真|都为假|一真一假|两真两假|同为真|同为假/.test(p)) return 'b2';
  if (/三段论|所有的?[^。？?]{0,12}(都|不)|有些[^。？?]{0,8}(是|不是)/.test(p) && /推出/.test(p)) return 'b3';
  if (/甲[、,和]|乙[、,和]|丙[、,和]|第[一二三四五1-5]名|排名|名次|分别(来自|在|是|担任)/.test(p)) return 'b4';
  if (/削弱|加强|反驳|质疑|以下哪项如果为真/.test(p)) return 'b5';
  if (/前提|假设|最可能解释|最能解释|有助于/.test(p)) return 'b6';
  if (/推出/.test(p) && /如果|只有|除非|并非|且|或|不(一定|可能|必然)|只要/.test(p)) return 'b1';
  return null;
}
/* ---------- 逐题核验 ---------- */
const LETTER = ['A', 'B', 'C', 'D'];
function validate(q) {
  const errs = [];
  if (!q.prompt || q.prompt.trim().length < 6) errs.push('题干过短');
  if (!Array.isArray(q.options) || q.options.length !== 4) errs.push('选项数≠4');
  if (q.options && q.options.some(o => typeof o !== 'string' || !o.trim())) errs.push('选项空');
  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) errs.push('答案越界');
  if (!q.explanation || q.explanation.trim().length < 8) errs.push('解析缺失');
  if (/^(略|无|同上)[。.]?$/.test((q.explanation || '').trim())) errs.push('解析占位');
  if (q.options && new Set(q.options).size !== 4) errs.push('选项重复');
  /* 解析里若写明答案字母，须与 answer 一致 */
  const m = (q.explanation || '').match(/(?:正确)?答案[：:是]?\s*([ABCD])/);
  if (m && LETTER[q.answer] !== m[1]) errs.push(`解析答案${m[1]}与answer${LETTER[q.answer]}不符`);
  return errs;
}
let bad = 0;
const badIds = new Set();
for (const q of all) { const e = validate(q); if (e.length) { bad++; badIds.add(q.id); if (bad <= 15) console.log('异常题', q.id, e.join(',')); } }
console.log('题库结构核验：异常', bad, '/', all.length, '（选题时全部排除）');

const buckets = { b1: [], b2: [], b3: [], b4: [], b5: [], b6: [], b7: [], b8: [], b9: [] };
for (const q of all) { if (badIds.has(q.id)) continue; const b = classify(q); if (b) buckets[b].push(q); }
for (const [k, v] of Object.entries(buckets)) console.log(k, v.length);

/* ---------- 选题：每块10题，难度均衡、跨分片分散 ---------- */
function pick(bank, n) {
  const byDiff = { 1: [], 2: [], 3: [] };
  for (const q of bank) { const d = q.diff || 2; (byDiff[d] || byDiff[2]).push(q); }
  for (const d of Object.keys(byDiff)) byDiff[d].sort((a, b) => a.id < b.id ? -1 : 1);
  /* 3:4:3 配比，不足时从其余档位补齐 */
  const quota = { 1: Math.round(n * 0.3), 3: Math.round(n * 0.3) };
  quota[2] = n - quota[1] - quota[3];
  const out = [];
  const cursor = { 1: 0, 2: 0, 3: 0 };
  for (const d of ['1', '2', '3']) {
    for (let i = 0; i < quota[d] && cursor[d] < byDiff[d].length; i++) out.push(byDiff[d][cursor[d]++]);
  }
  for (const d of ['2', '1', '3']) {
    while (out.length < n && cursor[d] < byDiff[d].length) out.push(byDiff[d][cursor[d]++]);
  }
  return out.slice(0, n);
}
const used = new Set();
const shards = {};
for (const b of Object.keys(buckets)) {
  const cand = buckets[b].filter(q => !used.has(q.id));
  const sel = pick(cand, 10);
  sel.forEach(q => used.add(q.id));
  shards[b] = sel;
}
/* b10 总复习 + index 综合混合：跨九大块轮转各取，保证题型覆盖 */
function mixedPick(n, offset) {
  const sel = [];
  const blockKeys = Object.keys(buckets);
  for (let round = 0; round < n; round++) {
    const b = blockKeys[(round + offset) % blockKeys.length];
    const cand = buckets[b].filter(q => !used.has(q.id) && !sel.includes(q));
    if (!cand.length) continue;
    const one = pick(cand, 1)[0];
    if (one) sel.push(one);
    if (sel.length >= n) break;
  }
  /* 不足时从剩余池补齐 */
  while (sel.length < n) {
    const rest = Object.values(buckets).flat().filter(q => !used.has(q.id) && !sel.includes(q));
    if (!rest.length) break;
    sel.push(pick(rest, 1)[0]);
  }
  sel.forEach(q => used.add(q.id));
  return sel;
}
shards.b10 = mixedPick(10, 0);
shards.mix = mixedPick(10, 4);
for (const [k, v] of Object.entries(shards)) console.log('选定', k, v.length, '难度', v.map(q => q.diff || 2).join(''));

/* ---------- 写分片 ---------- */
const BLOCKNAME = {
  b1: '翻译推理', b2: '真假推理', b3: '集合推理与三段论', b4: '分析推理', b5: '加强削弱',
  b6: '前提假设·日常结论·原因解释', b7: '类比推理', b8: '定义判断', b9: '图形推理', b10: '速查总表·口诀·陷阱', mix: '判断推理技巧全解·综合'
};
let report = [];
for (const [k, qs] of Object.entries(shards)) {
  const bank = 'vid-kj-panduan-' + k;
  const out = qs.map((q, i) => ({
    id: 'kkpanduan-' + k + '-q' + (i + 1),
    module: k === 'b9' ? 'tuitui' : 'panduan',
    prompt: q.prompt,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
    diff: q.diff || 2,
    src: q.id,
    _shard: bank
  }));
  const js = 'window.YC_MORE_QBANKS=window.YC_MORE_QBANKS||[];window.YC_MORE_QBANKS.push(' + JSON.stringify(out) + ');';
  fs.writeFileSync(A(bank + '.js'), js);
  report.push({ bank, n: out.length, src: out.map(q => q.src).join(',') });
  console.log('写出', bank, out.length, '题，源ID:', out.map(q => q.src).join(','));
}
fs.writeFileSync(path.join(__dirname, 'panduan_shards_report.json'), JSON.stringify(report, null, 2));
console.log('完成');
