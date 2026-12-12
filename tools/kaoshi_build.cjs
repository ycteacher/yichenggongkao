/* 从 mock-paper-130.json 构建最终 kaoshi.html（整卷 base64 内嵌） */
const fs = require('fs');
const raw = JSON.parse(fs.readFileSync('.tmp/mock-paper-130.json', 'utf8'));
const compact = raw.map(q => ({ m: q.module, p: q.prompt, f: q.fig || '', o: q.options, a: q.answer, e: q.explanation || '' }));
const json = JSON.stringify(compact);
const b64 = Buffer.from(json, 'utf8').toString('base64');
let tpl = fs.readFileSync('tools/kaoshi_template.html', 'utf8');
if (!tpl.includes('__PAPER_B64__')) { console.error('模板缺少占位符'); process.exit(1); }
fs.writeFileSync('kaoshi.html', tpl.replace('__PAPER_B64__', b64));
console.log('kaoshi.html written,', fs.statSync('kaoshi.html').size, 'bytes, 题数', compact.length);
