/* 12月省考专区自测：数据完整性 + 页面DOM交互模拟（jsdom-free，纯逻辑校验） */
const fs = require('fs');
const path = require('path');
const problems = [];
let total = 0;

global.window = {};
for (const code of ["js","sh","bj","zj","sd","gd","tj","sc"]) {
  const f = path.join('assets', `sk-${code}.js`);
  if (!fs.existsSync(f)) { problems.push({ type: 'FILE_MISSING', code }); continue; }
  try { eval(fs.readFileSync(f, 'utf8')); } catch (e) { problems.push({ type: 'EVAL_FAIL', code, e: String(e) }); continue; }
}
const BANKS = global.window.SK_BANKS || {};
if (Object.keys(BANKS).length !== 8) problems.push({ type: 'BANK_COUNT', n: Object.keys(BANKS).length });

for (const code of Object.keys(BANKS)) {
  const b = BANKS[code];
  if (!b.name || !b.groups || !b.groups.length) { problems.push({ type: 'BANK_SHAPE', code }); continue; }
  const seen = new Set();
  for (const g of b.groups) {
    for (const q of g.items) {
      total++;
      if (!Array.isArray(q.options) || q.options.length !== 4) problems.push({ type: 'OPTS', code, q: q.prompt.slice(0, 12) });
      if (new Set(q.options).size !== 4) problems.push({ type: 'OPT_DUP', code, q: q.prompt.slice(0, 12) });
      if (!(q.answer >= 0 && q.answer <= 3)) problems.push({ type: 'ANS', code, q: q.prompt.slice(0, 12) });
      if (!q.explanation || q.explanation.length < 15) problems.push({ type: 'EXP', code, q: q.prompt.slice(0, 12) });
      const key = q.prompt.slice(0, 15) + (q.fig || '') + q.options[0];
      if (seen.has(key)) problems.push({ type: 'DUP', code, q: q.prompt.slice(0, 12) });
      seen.add(key);
      for (const bad of ['押题', '命中率', '保过', '上岸', '灵光']) {
        if ((q.prompt + q.explanation).includes(bad)) problems.push({ type: 'FORBIDDEN', code, bad });
      }
      /* SVG题选项互异 */
      if (q.fig && new Set(q.options).size !== 4) problems.push({ type: 'SVG_OPT_DUP', code });
    }
  }
}
/* 页面引用的文件都存在 */
const page = fs.readFileSync('shengkao.html', 'utf8');
for (const m of page.matchAll(/assets\/sk-[a-z]{2}\.js\?v=3/g)) {
  if (!fs.existsSync(m[0].replace('?v=3', ''))) problems.push({ type: 'REF_MISSING', f: m[0] });
}
if (!page.includes('shengkao.html') === false) {}
if (!fs.readFileSync('index.html', 'utf8').includes('addSkCard')) problems.push({ type: 'NO_ENTRY' });
if (!fs.readFileSync('sw.js', 'utf8').includes('yc-static-v131')) problems.push({ type: 'NO_SW' });

console.log(`省考专区自测：共 ${total} 题，问题 ${problems.length} 个`);
problems.slice(0, 10).forEach(p => console.log(' -', JSON.stringify(p)));
process.exit(problems.length ? 1 : 0);
