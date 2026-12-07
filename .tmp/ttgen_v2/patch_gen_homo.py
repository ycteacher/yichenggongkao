#!/usr/bin/env python3
# 2026-12-07 同质化修复：gen_v2.cjs 改造（CUR_DIFF/CUR_TAG、ALLOC矩阵、run-length、标记轮换、布局绑定）
import io, sys, re

F = '/root/workspace/repo-yc/.tmp/ttgen_v2/gen_v2.cjs'
src = io.open(F, encoding='utf-8').read()
orig = src

# ---------- 1. 15处 mkQ 难度参数改 CUR_DIFF ----------
for pat, expect in [(r'ol\), 1\);', 8), (r'ol\), 2\);', 2), (r'ol\), diff\);', 1), (r'ol\), 3\);', 2), (r'ol\), 4\);', 2)]:
    n = len(re.findall(pat, src))
    assert n == expect, f'{pat} 出现 {n} 次，预期 {expect}'
    src = re.sub(pat, 'ol), CUR_DIFF);', src)

# ---------- 2. scatterMix 数量题优先 ring ----------
old_lay = "  const lay = pick(total <= 6 ? ['grid3', 'grid3', 'free', 'ring'] : ['grid3', 'grid3', 'free']);"
assert src.count(old_lay) == 1
new_lay = ("  // 2026-12-07 考点-布局绑定：数量题优先圆环布局（ring最多7元素保证间距）\n"
           "  const lay = CUR_TAG === '数量递增'\n"
           "    ? (total <= 7 ? pick(['ring', 'ring', 'ring', 'grid3', 'free']) : pick(['grid3', 'free']))\n"
           "    : pick(total <= 6 ? ['grid3', 'grid3', 'free', 'ring'] : ['grid3', 'grid3', 'free']);")
src = src.replace(old_lay, new_lay)

# ---------- 3. genDual 标记轮换 + 文案参数化 ----------
m_open = src.index('function genDual(id, diff) {')
m_end = src.index('// ============ 三、难')
region = src[m_open:m_end]
assert region.count('黑点') == 8, f'genDual区黑点出现{region.count("黑点")}次'
# 3a. 函数开头插入标记轮换
old_head = 'function genDual(id, diff) {\n  const step = diff === 2 ? 1 : 2;'
assert region.startswith(old_head.split('\n')[0])
region = region.replace(
    'function genDual(id, diff) {\n',
    'function genDual(id, diff) {\n  const marker = DUAL_MARKERS[dualMarkerSeq++ % DUAL_MARKERS.length]; // 2026-12-07 标记四选一轮换\n',
    1)
# 3b. frameFig 与选项内联 SVG 的黑点 → marker.svg
old_circ = '`<circle cx="${dx}" cy="${dy}" r="9" fill="#1a1a1a"/>`'
assert region.count(old_circ) == 2, f'黑点SVG出现{region.count(old_circ)}次'
region = region.replace(old_circ, 'marker.svg(dx, dy)')
# 3c. 文案 黑点 → ${marker.name}
region = region.replace('黑点', '${marker.name}')
src = src[:m_open] + region + src[m_end:]

# ---------- 4. 主流程重写 ----------
START_MARK = '// ============ 主流程 ============'
END_MARK = '// 终检：三重复合打标与答案分布'
i0 = src.index(START_MARK)
i1 = src.index(END_MARK)

new_mid = '''// ============ 主流程（2026-12-07 同质化修复：考点配额+run-length强制切换+标记轮换） ============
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
    const fps = (q.fig.match(/<svg[\\s\\S]*?<\\/svg>/g) || []).map(sv => quant6(sv)); // 2026-12-07：批内去重改6px，与闸口口径一致，避免2px去重放行、6px闸口击杀浪费定额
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
for (const [diff, quota] of QUOTA) {
  const remain = { ...ALLOC[diff] };
  const total = Object.values(remain).reduce((a, b) => a + b, 0);
  if (total !== quota) throw new Error(`ALLOC[${diff}]合计${total}≠配额${quota}`);
  const tail = [];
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
    // 按剩余量加权随机，避免单考点集中
    const sum = elig.reduce((a, t) => a + remain[t], 0);
    let r = rnd() * sum, tag = elig[0];
    for (const t of elig) { r -= remain[t]; if (r <= 0) { tag = t; break; } }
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
'''
src = src[:i0] + new_mid + '\n' + src[i1:]

# ---------- 5. gen_stats.json 输出约束与tag分布 ----------
old_write = "fs.writeFileSync(path.join(outDir, 'gen_stats.json'), JSON.stringify(stats, null, 1));"
assert src.count(old_write) == 1
src = src.replace(old_write, "fs.writeFileSync(path.join(outDir, 'gen_stats.json'), JSON.stringify({ ...stats, constraints: GEN_CONSTRAINTS }, null, 1));")

old_log = "console.log('by sub:', JSON.stringify(bySub));"
assert src.count(old_log) == 1
src = src.replace(old_log, old_log + "\nconst byTag = {};\nquestions.forEach(q => byTag[q.rule_tag[0]] = (byTag[q.rule_tag[0]] || 0) + 1);\nconsole.log('by tag:', JSON.stringify(byTag));\nconsole.log('constraints:', GEN_CONSTRAINTS.length, '条已写入 gen_stats.json');")

assert src != orig
io.open(F, 'w', encoding='utf-8').write(src)
print('gen_v2.cjs patched OK,', len(src.splitlines()), 'lines')
