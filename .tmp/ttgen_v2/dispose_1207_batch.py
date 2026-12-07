#!/usr/bin/env python3
# 2026-12-07 同质化修复：12-07待审581道按新配额筛选
# 退回230道（黑点换皮119 + 纯数量超配额71 + 换算超配额40），保留351道，更新CSV交付物
import json, os, csv, io

D = '/root/workspace/repo-yc/.tmp/ttgen_v2/out/2026-12-07'
BK = '/root/workspace/repo-yc/.tmp/backup_homo_20261207'
os.makedirs(BK, exist_ok=True)

# 备份原 qualified 与 CSV
for f in os.listdir(D):
    if f == 'qualified.json' or f.startswith('候选题CSV') or f.startswith('生产日报'):
        src = os.path.join(D, f)
        dst = os.path.join(BK, '1207_' + f)
        if not os.path.exists(dst):
            import shutil; shutil.copy2(src, dst)
print('12-07 原文件已备份')

qs = json.load(open(os.path.join(D, 'qualified.json'), encoding='utf-8'))
assert len(qs) == 581, len(qs)

TAG_OF_SUB = {'数量规律': '数量递增', '面数量': '数量递增', '线数量': '数量递增', '数量+位置': '数量递增',
              '位置平移': '平移遍历', '旋转': '平移遍历', '黑白运算': '叠加运算', '对称性': '对称轴',
              '部分数': '笔画部分', '笔画数': '笔画部分', '元素遍历': '元素遍历', '元素换算': '元素换算', '三重复合': '三重复合'}

# ---- 筛选 ----
dual_back, keep = [], []
reason_of = {}
for q in qs:
    sub, diff = q['__sub'], q['diff']
    if sub == '数量+位置':
        dual_back.append(q); reason_of[q['id']] = '数量递增单点标记换皮题（数量+位置黑点标记）'
    elif sub in ('数量规律', '面数量', '线数量'):
        keep.append(q)
    elif sub == '元素换算' and diff == 3:
        keep.append(q)
    else:
        keep.append(q)

# 纯数量题保留72（数量规律28/面数量12/线数量32，与分片129口径一致），其余退回
keep_plain = {'数量规律': 28, '面数量': 12, '线数量': 32}
by_sub = {}
for q in keep:
    by_sub.setdefault(q['__sub'], []).append(q)
new_keep, new_back = [], []
for sub, quota in keep_plain.items():
    lst = sorted(by_sub[sub], key=lambda q: q['id'])
    new_keep += lst[:quota]
    for q in lst[quota:]:
        new_back.append(q); reason_of[q['id']] = f'数量递增超配额退回（{sub}）'
# 元素换算 diff3 保留33（按id序取前33），其余退回；diff4 全保留
conv3 = sorted([q for q in by_sub['元素换算'] if q['diff'] == 3], key=lambda q: q['id'])
new_keep += conv3[:33]
for q in conv3[33:]:
    new_back.append(q); reason_of[q['id']] = '元素换算超配额退回（diff3）'
keep = new_keep + [q for q in keep if q['__sub'] in ('位置平移', '旋转', '黑白运算', '对称性', '部分数', '笔画数', '元素遍历', '三重复合') or (q['__sub'] == '元素换算' and q['diff'] == 4)]
back = dual_back + new_back

assert len(back) == 230, len(back)
assert len(keep) == 351, len(keep)
# 校验保留集tag分布
dist = {}
for q in keep: dist[TAG_OF_SUB[q['__sub']]] = dist.get(TAG_OF_SUB[q['__sub']], 0) + 1
print('保留351道tag分布:', json.dumps(dist, ensure_ascii=False))

# ---- 回写 qualified.json（仅保留351道）----
json.dump(keep, open(os.path.join(D, 'qualified.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

# ---- 退回清单 ----
manifest = {
    'date': '2026-12-07',
    'scope': '12-07待审581道（未上架，候选CSV已交付）',
    'action': '退回重生成，不进终审、不入库；保留351道继续专家预审',
    'total_back': 230,
    'kept': 351,
    'by_reason': {
        '数量递增单点标记换皮题（数量+位置黑点标记）': 119,
        '数量递增超配额退回（数量规律）': sum(1 for r in reason_of.values() if r == '数量递增超配额退回（数量规律）'),
        '数量递增超配额退回（面数量）': sum(1 for r in reason_of.values() if r == '数量递增超配额退回（面数量）'),
        '数量递增超配额退回（线数量）': sum(1 for r in reason_of.values() if r == '数量递增超配额退回（线数量）'),
        '元素换算超配额退回（diff3）': 40,
    },
    'back_ids': sorted(reason_of.keys()),
}
json.dump(manifest, open(os.path.join(D, '退回清单-2026-12-07.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('退回清单 written:', len(back), '道')

# ---- 重新导出CSV（351道 → 3分片）----
os.system(f'cd /root/workspace/repo-yc/.tmp/ttgen_v2 && node export_csv.cjs {D}/qualified.json {D} 2026-12-07')
# 清理旧的多余分片（原4分片，现3分片）
old4 = os.path.join(D, '候选题CSV-2026-12-07-分片4.csv')
if os.path.exists(old4) and os.path.getsize(old4) < 2000:
    os.remove(old4)
    print('已移除空的分片4')
