#!/usr/bin/env node
/* 模考大赛组卷选题脚本：从已校验题库中按卷型配比选题，输出 kaoshi-data.json */
const fs = require('fs');

function loadShard(path) {
  const t = fs.readFileSync(path, 'utf8');
  const out = [];
  const fn = new Function('out', t.replace(/window\.YC_MORE_QBANKS\s*=\s*window\.YC_MORE_QBANKS\s*\|\|\s*\[\]\s*;?/g, '').replace(/window\.YC_MORE_QBANKS\.push\(/g, 'out.push(...'));
  fn(out);
  return out;
}
function loadAll(prefix, n) {
  let out = [];
  for (let i = 1; i <= n; i++) {
    const p = `assets/qk-${prefix}-${String(i).padStart(2, '0')}.js`;
    if (fs.existsSync(p)) out = out.concat(loadShard(p));
  }
  return out;
}

const yanyu = loadAll('yanyu', 8);
const panduan = loadAll('panduan', 13);
const shuliang = loadAll('shuliang', 13);
const ziliao = loadAll('ziliao', 4);
const changshi = loadAll('changshi', 1);
const zhengshi = loadAll('zhengzhi', 4);
const tuitui = loadShard('assets/qk-tuitui-135.js');

console.log('pool:', { yanyu: yanyu.length, panduan: panduan.length, shuliang: shuliang.length, ziliao: ziliao.length, changshi: changshi.length, zhengshi: zhengshi.length, tuitui: tuitui.length });

// 质量过滤
function ok(q) {
  return q && Array.isArray(q.options) && q.options.length === 4 &&
    Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3 &&
    typeof q.prompt === 'string' && q.prompt.trim().length >= 8 &&
    (q.diff === undefined || (q.diff >= 1 && q.diff <= 2));
}
function norm(p) { return p.replace(/\s+/g, ''); }

const seen = new Set();
function dedup(list) {
  const out = [];
  for (const q of list) {
    if (!ok(q)) continue;
    const k = norm(q.prompt);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

// 确定性伪随机（固定种子，保证可复现）
let seed = 20261213;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
function pick(list, n) { return shuffle(list).slice(0, n); }
// 优先真题来源；剔除模板痕迹解析
const EXAM_OK = /省考|国考|事业编|公考真题|联考|三支一扶|军队文职|央国企|政法|选调/;
const BAD_EXPL = /mx\+ny|由两种情形得/;
function pickPref(list, n) {
  const good = list.filter(q => EXAM_OK.test(q.exam || '') && !BAD_EXPL.test(q.explanation || ''));
  const rest = list.filter(q => !good.includes(q));
  return pick(good, n).concat(pick(rest, Math.max(0, n - Math.min(good.length, n)))).slice(0, n);
}
function bySub(list, sub, n) { return pickPref(list.filter(q => (q.__sub || '').includes(sub)), n); }

const paper = [];

// ===== 一、言语理解 30 =====
{
  const pool = dedup(yanyu);
  const a = bySub(pool, '选词填空', 12);
  const b = bySub(pool.filter(q => !a.includes(q)), '片段阅读', 12);
  const rest = pool.filter(q => !a.includes(q) && !b.includes(q));
  const c = bySub(rest, '语句', 4).concat(bySub(rest.filter(q => !c1(rest, q)), '病句|语病', 0));
  // 语句表达不足时用片段阅读/选词补齐
  let c2 = bySub(rest.filter(q => !a.includes(q) && !b.includes(q) && !c.includes(q)), '表达', 6 - c.length);
  while (a.length + b.length + c.length + c2.length < 30) {
    const extra = rest.find(q => !a.includes(q) && !b.includes(q) && !c.includes(q) && !c2.includes(q));
    if (!extra) break;
    c2.push(extra);
  }
  paper.push(...a, ...b, ...c, ...c2);
  console.log('言语:', a.length, b.length, c.length, c2.length);
}
function c1(rest, q) { return false; }

// ===== 二、判断推理 30：图形10 + 定义10 + 类比5 + 逻辑5 =====
{
  const tt = dedup(tuitui).filter(q => q.fig && q.fig.includes('ttimg'));
  // 图形按子类分散选，避免同考点扎堆
  const groups = {};
  tt.forEach(q => { const g = (q.__sub || '其他').split(',')[0]; (groups[g] = groups[g] || []).push(q); });
  const fig = [];
  const gk = Object.keys(groups);
  let round = 0;
  while (fig.length < 10 && round < 30) {
    for (const g of gk) {
      if (fig.length >= 10) break;
      const q = groups[g][round];
      if (q && !fig.includes(q)) fig.push(q);
    }
    round++;
  }
  const pd = dedup(panduan).filter(q => !fig.includes(q));
  const d = bySub(pd, '定义判断', 10);
  const e = bySub(pd.filter(q => !d.includes(q)), '类比推理', 5);
  const f = bySub(pd.filter(q => !d.includes(q) && !e.includes(q)), '逻辑判断', 5);
  paper.push(...fig, ...d, ...e, ...f);
  console.log('判断:', fig.length, d.length, e.length, f.length);
}

// ===== 三、数量关系 15 =====
{
  const pool = dedup(shuliang).filter(q => !BAD_EXPL.test(q.explanation || ''));
  paper.push(...pickPref(pool, 15));
  console.log('数量: 15');
}

// ===== 自编资料分析材料（数值已核算，宁缺毋滥） =====
const AUTHORED_ZILIAO = [
  { id: 'zk-matA-1', module: 'ziliao', __sub: '增长率与增长量', diff: 2, exam: '模考自编',
    prompt: '材料一：2022—2025年某市快递业务发展情况如下表：\n\n| 年份 | 业务量（亿件） | 业务收入（亿元） |\n|---|---|---|\n| 2022 | 8.2 | 96 |\n| 2023 | 10.6 | 118 |\n| 2024 | 13.5 | 142 |\n| 2025 | 16.9 | 175 |\n\n2025年该市快递业务量比2024年增长约：',
    options: ['25.2%', '21.5%', '18.9%', '28.4%'], answer: 0,
    explanation: '2025年业务量16.9亿件，2024年13.5亿件，增速=16.9÷13.5−1≈25.2%。' },
  { id: 'zk-matA-2', module: 'ziliao', __sub: '简单计算', diff: 2, exam: '模考自编',
    prompt: '材料一：2022—2025年某市快递业务发展情况如下表：\n\n| 年份 | 业务量（亿件） | 业务收入（亿元） |\n|---|---|---|\n| 2022 | 8.2 | 96 |\n| 2023 | 10.6 | 118 |\n| 2024 | 13.5 | 142 |\n| 2025 | 16.9 | 175 |\n\n2023年该市快递平均每件业务收入约为多少元？',
    options: ['11.1', '10.2', '12.3', '9.8'], answer: 0,
    explanation: '单件收入=业务收入÷业务量=118÷10.6≈11.1元/件。' },
  { id: 'zk-matA-3', module: 'ziliao', __sub: '增长率与增长量', diff: 2, exam: '模考自编',
    prompt: '材料一：2022—2025年某市快递业务发展情况如下表：\n\n| 年份 | 业务量（亿件） | 业务收入（亿元） |\n|---|---|---|\n| 2022 | 8.2 | 96 |\n| 2023 | 10.6 | 118 |\n| 2024 | 13.5 | 142 |\n| 2025 | 16.9 | 175 |\n\n2022—2025年该市快递业务收入的年均增速约为：',
    options: ['22.2%', '18.5%', '25.6%', '16.3%'], answer: 0,
    explanation: '年均增速=(175÷96)^(1/3)−1≈22.2%。' },
  { id: 'zk-matA-4', module: 'ziliao', __sub: '比重', diff: 2, exam: '模考自编',
    prompt: '材料一：2022—2025年某市快递业务发展情况如下表：\n\n| 年份 | 业务量（亿件） | 业务收入（亿元） |\n|---|---|---|\n| 2022 | 8.2 | 96 |\n| 2023 | 10.6 | 118 |\n| 2024 | 13.5 | 142 |\n| 2025 | 16.9 | 175 |\n\n2024年该市快递业务收入占2022—2025年四年收入总和的比重约为：',
    options: ['26.7%', '24.1%', '29.3%', '31.8%'], answer: 0,
    explanation: '四年总和=96+118+142+175=531亿元，比重=142÷531≈26.7%。' },
  { id: 'zk-matA-5', module: 'ziliao', __sub: '综合判断', diff: 2, exam: '模考自编',
    prompt: '材料一：2022—2025年某市快递业务发展情况如下表：\n\n| 年份 | 业务量（亿件） | 业务收入（亿元） |\n|---|---|---|\n| 2022 | 8.2 | 96 |\n| 2023 | 10.6 | 118 |\n| 2024 | 13.5 | 142 |\n| 2025 | 16.9 | 175 |\n\n能够从上述资料中推出的是：',
    options: ['2023年业务量同比增速高于2024年', '2024—2025年业务收入之和超过2022—2023年之和的1.6倍', '2025年单位业务量收入高于2022年', '2026年上半年业务量同比增速超过30%'], answer: 0,
    explanation: '2023年增速=10.6÷8.2−1≈29.3%，2024年=13.5÷10.6−1≈27.4%，前者高，A对；B项317÷214≈1.48倍，不到1.6倍；C项2025年单件收入175÷16.9≈10.4元低于2022年96÷8.2≈11.7元；D项材料无2025年上半年数据，无法推出。' },
  { id: 'zk-matB-1', module: 'ziliao', __sub: '增长率与增长量', diff: 2, exam: '模考自编',
    prompt: '材料二：2022—2025年某省新能源汽车产量与充电桩累计数量如下表：\n\n| 年份 | 产量（万辆） | 充电桩累计（万台） |\n|---|---|---|\n| 2022 | 25.4 | 12.6 |\n| 2023 | 34.8 | 17.9 |\n| 2024 | 46.2 | 24.3 |\n| 2025 | 58.9 | 32.1 |\n\n2025年该省新能源汽车产量比2024年增长约：',
    options: ['27.5%', '23.6%', '31.2%', '19.8%'], answer: 0,
    explanation: '增速=58.9÷46.2−1≈27.5%。' },
  { id: 'zk-matB-2', module: 'ziliao', __sub: '比重', diff: 2, exam: '模考自编',
    prompt: '材料二：2022—2025年某省新能源汽车产量与充电桩累计数量如下表：\n\n| 年份 | 产量（万辆） | 充电桩累计（万台） |\n|---|---|---|\n| 2022 | 25.4 | 12.6 |\n| 2023 | 34.8 | 17.9 |\n| 2024 | 46.2 | 24.3 |\n| 2025 | 58.9 | 32.1 |\n\n2023年该省新能源汽车产量占2022—2025年四年产量总和的比重约为：',
    options: ['21.1%', '18.7%', '24.3%', '26.9%'], answer: 0,
    explanation: '四年总和=25.4+34.8+46.2+58.9=165.3万辆，比重=34.8÷165.3≈21.1%。' },
  { id: 'zk-matB-3', module: 'ziliao', __sub: '增长量', diff: 2, exam: '模考自编',
    prompt: '材料二：2022—2025年某省新能源汽车产量与充电桩累计数量如下表：\n\n| 年份 | 产量（万辆） | 充电桩累计（万台） |\n|---|---|---|\n| 2022 | 25.4 | 12.6 |\n| 2023 | 34.8 | 17.9 |\n| 2024 | 46.2 | 24.3 |\n| 2025 | 58.9 | 32.1 |\n\n2022—2025年该省充电桩累计数量年均增加约多少万台？',
    options: ['6.5', '7.8', '5.2', '9.7'], answer: 0,
    explanation: '年均增加=(32.1−12.6)÷3=6.5万台。' },
  { id: 'zk-matB-4', module: 'ziliao', __sub: '基期与现期', diff: 2, exam: '模考自编',
    prompt: '材料二：2022—2025年某省新能源汽车产量与充电桩累计数量如下表：\n\n| 年份 | 产量（万辆） | 充电桩累计（万台） |\n|---|---|---|\n| 2022 | 25.4 | 12.6 |\n| 2023 | 34.8 | 17.9 |\n| 2024 | 46.2 | 24.3 |\n| 2025 | 58.9 | 32.1 |\n\n若2026年该省新能源汽车产量同比增长25%，则2026年产量约为多少万辆？',
    options: ['73.6', '70.2', '76.9', '68.4'], answer: 0,
    explanation: '58.9×1.25=73.6万辆（58.9+58.9÷4=58.9+14.7=73.6）。' },
  { id: 'zk-matB-5', module: 'ziliao', __sub: '综合判断', diff: 2, exam: '模考自编',
    prompt: '材料二：2022—2025年某省新能源汽车产量与充电桩累计数量如下表：\n\n| 年份 | 产量（万辆） | 充电桩累计（万台） |\n|---|---|---|\n| 2022 | 25.4 | 12.6 |\n| 2023 | 34.8 | 17.9 |\n| 2024 | 46.2 | 24.3 |\n| 2025 | 58.9 | 32.1 |\n\n能够从上述资料中推出的是：',
    options: ['2023—2025年每年产量同比增速均高于20%', '2024年产量与充电桩累计数量之比高于2023年', '2025年充电桩累计增量少于2024年', '2022年充电桩累计数量突破15万台'], answer: 0,
    explanation: '2023年增速≈37.0%、2024年≈32.8%、2025年≈27.5%，均高于20%，A对；B项2024年比值46.2÷24.3≈1.90低于2023年34.8÷17.9≈1.94；C项2025年增量7.8万台多于2024年6.4万台；D项2022年为12.6万台，未突破15万台。' }
];

// ===== 四、资料分析 20：4 篇材料 × 5 题 =====
{
  const pool = dedup(ziliao);
  const groups = new Map();
  for (const q of pool) {
    const m = q.prompt.match(/^材料：([\s\S]*?)根据/);
    if (!m || m[1].replace(/\s+/g, '').length < 30) continue;
    const mat = m[1].replace(/\s+/g, '');
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(q);
  }
  const cands = [...groups.values()].filter(g => g.length >= 5).map(g => {
    const subs = new Set(g.map(q => q.__sub));
    return { g: g.slice(0, 5), score: subs.size * 10 + g.length };
  });
  cands.sort((a, b) => b.score - a.score);
  const chosen = [];
  const usedMats = new Set();
  for (const c of cands) {
    if (chosen.length >= 4) break;
    const mk = norm(c.g[0].prompt).slice(0, 60);
    if (usedMats.has(mk)) continue;
    usedMats.add(mk);
    chosen.push(c.g);
  }
  chosen.forEach(g => paper.push(...g));
  console.log('资料: 题库组数', chosen.length, chosen.map(g => g.length));
  // 题库材料不足 4 篇时，补充自编材料（数值已核算）
  paper.push(...AUTHORED_ZILIAO.slice(0, (4 - chosen.length) * 5));
}

// ===== 五、常识与公共基础知识 35 =====
{
  const pool = dedup(changshi).concat(dedup(zhengshi));
  paper.push(...pickPref(pool, 35));
  console.log('常识: 35');
}


// ===== 答案均衡化：轮换选项使四个选项答案分布均匀 =====
// 自编题优先处理（连续同字母最显眼）；解析含字母引用的题库题不动，
// 自编综合判断题解析字母随轮换同步改写；位置敏感选项（"以上都对"类）不轮换。
{
  const hasLetterRef = q => {
    const e = q.explanation || '';
    return /[ABCD](?=项|对|错|选项)|选[ABCD]|故[ABCD]|[ABCD]正确/.test(e)
      || /^\s*[ABCD][。，,.、]/.test(e); // 解析以"字母。"开头（题库资料题格式）
  };
  const posSensitive = q => q.options.some(o => /以上|上述说法|都正确|都不正确|均正确/.test(o));
  const canRotate = q => {
    if (posSensitive(q)) return false;
    if (!hasLetterRef(q)) return true;
    return q.id.startsWith('zk-'); // 自编题解析字母可同步改写
  };
  const remapExpl = (q, k) => {
    q.explanation = q.explanation.replace(/([ABCD])(?=对|项)/g, (_, L) => 'ABCD'[('ABCD'.indexOf(L) + k) % 4]);
  };
  const counts = [0, 0, 0, 0];
  paper.forEach(q => counts[q.answer]++);
  const deficit = [33, 33, 32, 32].map((t, i) => t - counts[i]);
  let moved = 0;
  const rotateTo = (q, t) => {
    const k = (t - q.answer + 4) % 4;
    if (k) {
      // new[j] = old[(j-k+4)%4]：原第 i 位内容移到第 (i+k)%4 位，与答案位一致
      q.options = q.options.map((_, j) => q.options[(j - k + 4) % 4]);
      q.answer = t;
      if (hasLetterRef(q)) remapExpl(q, k);
      moved++;
    }
  };
  // 第一遍：自编10题按 3A 3B 2C 2D 固定轮转，避免连续同字母
  const zkList = paper.filter(q => q.id.startsWith('zk-'));
  const zkTarget = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1];
  zkList.forEach((q, i) => {
    if (posSensitive(q)) return;
    const old = q.answer, t = zkTarget[i];
    rotateTo(q, t);
    deficit[old]++; deficit[t]--;
  });
  // 第二遍：其余题贪心补全局缺口
  for (const q of paper) {
    if (q.id.startsWith('zk-') || !canRotate(q)) continue;
    const cands = [0, 1, 2, 3].map(k => ({ k, letter: (q.answer + k) % 4 }));
    cands.sort((a, b) => deficit[b.letter] - deficit[a.letter] || a.k - b.k);
    const best = cands[0];
    if (deficit[best.letter] <= 0) continue;
    const old = q.answer;
    rotateTo(q, best.letter);
    deficit[old]++; deficit[best.letter]--;
  }
  console.log('均衡化: 轮换', moved, '题, 剩余缺口', deficit.join(','));
}

console.log('总题数:', paper.length);
if (paper.length !== 130) { console.error('题数不是130，退出'); process.exit(1); }

// 输出
const out = paper.map((q, i) => ({
  n: i + 1,
  id: q.id,
  module: q.module,
  sub: q.__sub || '',
  exam: q.exam || '',
  diff: q.diff || 2,
  prompt: q.prompt,
  fig: q.fig || '',
  options: q.options,
  answer: q.answer,
  explanation: q.explanation || ''
}));
fs.writeFileSync('.tmp/mock-paper-130.json', JSON.stringify(out, null, 1));
console.log('written .tmp/mock-paper-130.json');
// 摘要
const sec = {};
out.forEach(q => { const k = q.module + '/' + (q.sub.split(',')[0] || '?'); sec[k] = (sec[k] || 0) + 1; });
console.log(sec);
