// Workbuddy 软质检：考点同质化告警（2026-12-07 同质化修复指令第3项）
// 读取闸口产出的 qualified.json，统计 rule_tag 分布；
// 单一考点占比 > 20% → 输出【高同质化告警】，批次暂停流转入库，告警报告同步专家预审。
// 用法：node qc_tag_alert.cjs <qualified.json路径> [outdir]
// 退出码：0=正常放行；1=高同质化告警（暂停流转）；2=输入异常
const fs = require('fs');
const path = require('path');

const qFile = process.argv[2];
const outDir = process.argv[3] || (qFile ? path.dirname(qFile) : '.');
if (!qFile || !fs.existsSync(qFile)) { console.error('qualified.json 不存在: ' + qFile); process.exit(2); }
const qs = JSON.parse(fs.readFileSync(qFile, 'utf8'));

// 与 gates_v2.cjs 口径一致：优先 rule_tag，缺失时按 __sub 映射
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
const tagOf = q => (Array.isArray(q.rule_tag) && q.rule_tag[0]) || TAG_OF_SUB[q.__sub] || '未打标';

const dist = {};
for (const q of qs) { const t = tagOf(q); dist[t] = (dist[t] || 0) + 1; }
const total = qs.length;
const THRESHOLD = 0.20;
const alerts = Object.entries(dist)
  .filter(([, n]) => n / total > THRESHOLD)
  .map(([t, n]) => ({ tag: t, count: n, pct: +(n / total * 100).toFixed(1) }))
  .sort((a, b) => b.pct - a.pct);
const paused = alerts.length > 0;

const report = {
  generatedAt: new Date().toISOString(),
  inputFile: path.basename(qFile),
  total,
  threshold: '单一考点>20%告警',
  status: paused ? 'HIGH_HOMOGENEITY_ALERT' : 'OK',
  flowPaused: paused,
  distribution: dist,
  alerts,
  action: paused
    ? '批次暂停流转入库；告警报告同步专家预审，调整生成配额后重新生成并复检。'
    : '考点分布正常，可继续流转入库（专家预审仍按流程执行）。',
};
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'qc_tag_alert.json'), JSON.stringify(report, null, 1));

if (paused) {
  console.error('【高同质化告警】单一考点占比超20%：' + alerts.map(a => `${a.tag} ${a.count}道(${a.pct}%)`).join('、'));
  console.error('批次暂停流转入库，告警报告已写入 ' + path.join(outDir, 'qc_tag_alert.json') + '（同步专家预审）');
  process.exit(1);
}
console.log('考点分布正常（阈值20%）：' + JSON.stringify(dist));
console.log('质检报告：' + path.join(outDir, 'qc_tag_alert.json'));
