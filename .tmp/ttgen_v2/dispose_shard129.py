#!/usr/bin/env python3
# 2026-12-07 同质化修复：分片129（12-06批543道）存量处置
# 数量递增退回181（96道黑点换皮题全退 + 纯数量题85道）、元素换算退回23，共204道标记 offline
import json, shutil, os

REPO = '/root/workspace/repo-yc'
BK = '/root/workspace/repo-yc/.tmp/backup_homo_20261207'
os.makedirs(BK, exist_ok=True)

# ---- 1. 备份 ----
for f in ['assets/qk-tuitui-129.js', 'assets/qbank-index.json', 'assets/qbank-idmap.json']:
    src = os.path.join(REPO, f)
    dst = os.path.join(BK, os.path.basename(f) + '.bak_homo')
    if not os.path.exists(dst):
        shutil.copy2(src, dst)
print('backup OK ->', BK)

# ---- 2. 读分片 ----
shard_path = os.path.join(REPO, 'assets/qk-tuitui-129.js')
raw = open(shard_path, encoding='utf-8').read()
head, body = raw.split('window.YC_MORE_QBANKS.push(', 1)
b = body.rstrip()
assert b.endswith(']);')
qs = json.loads(b[:-2])  # 剥掉结尾的 ');'，保留 JSON 数组的 ']'
assert len(qs) == 543

# ---- 3. 筛选退回题 ----
offline_ids = []
# 3a. 数量+位置（黑点换皮题）全退：96道
dual = [q['id'] for q in qs if q['__sub'] == '数量+位置']
assert len(dual) == 96
offline_ids += dual
# 3b. 纯数量题按子类配额退回（保留：数量规律28/面数量12/线数量32，共72；退回其余85）
keep_plain = {'数量规律': 28, '面数量': 12, '线数量': 32}
back_plain = {'数量规律': 34, '面数量': 15, '线数量': 36}
for sub in keep_plain:
    ids = [q['id'] for q in qs if q['__sub'] == sub]
    assert len(ids) == keep_plain[sub] + back_plain[sub], (sub, len(ids))
    offline_ids += ids[-back_plain[sub]:]  # 按id序退回末尾
# 3c. 元素换算：保留15道diff4 + 33道diff3（按id序取前33），退回23道diff3
conv3 = sorted([q['id'] for q in qs if q['__sub'] == '元素换算' and q['diff'] == 3])
conv4 = [q['id'] for q in qs if q['__sub'] == '元素换算' and q['diff'] == 4]
assert len(conv3) == 56 and len(conv4) == 15
offline_ids += conv3[33:]
assert len(offline_ids) == 204, len(offline_ids)

# ---- 4. 标记 offline 并回写 ----
n_off = 0
for q in qs:
    if q['id'] in set(offline_ids):
        assert 'status' not in q
        q['status'] = 'offline'
        n_off += 1
assert n_off == 204
new_body = json.dumps(qs, ensure_ascii=False, separators=(',', ':'))
new_shard = head + 'window.YC_MORE_QBANKS.push(' + new_body + ');'
open(shard_path, 'w', encoding='utf-8').write(new_shard)
print('shard129 rewritten:', len(qs), '题, offline', n_off, ', active', len(qs) - n_off)

# ---- 5. 升级索引 ----
idx_path = os.path.join(REPO, 'assets/qbank-index.json')
idx = json.load(open(idx_path, encoding='utf-8'))
f129 = idx['files']['qk-tuitui-129']
assert f129['count'] == 543
f129['count'] = 339
f129['bytes'] = len(new_shard.encode('utf-8'))
idx['modules']['tuitui']['count'] = idx['modules']['tuitui']['count'] - 204
idx['total'] -= 204
idx['mergedTotal'] -= 204
idx['v'] = 'tt156'
json.dump(idx, open(idx_path, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('index: tt155->tt156, total', idx['total'], ', tuitui', idx['modules']['tuitui']['count'])

# ---- 6. idmap 保留（下线题仍物理在分片内，保收藏与报错回查） ----
idmap = json.load(open(os.path.join(REPO, 'assets/qbank-idmap.json'), encoding='utf-8'))
n129 = sum(1 for v in idmap.values() if v == 'qk-tuitui-129')
assert n129 == 543
print('idmap unchanged: 129条目保留', n129)

# ---- 7. 退回清单 ----
reason_of = {}
for qid in dual: reason_of[qid] = '数量递增单点标记换皮题（数量+位置黑点标记）'
for sub in back_plain:
    ids = [q['id'] for q in qs if q['__sub'] == sub]
    for qid in ids[-back_plain[sub]:]: reason_of[qid] = f'数量递增超配额退回（{sub}）'
for qid in conv3[33:]: reason_of[qid] = '元素换算超配额退回（diff3）'
manifest = {
    'date': '2026-12-07',
    'scope': '12-06批已上架543道（分片129，tt-33602~tt-34144）',
    'action': '标记offline退回待重生成，不物理删除；idmap保留；索引tt156',
    'total_offline': 204,
    'active': 339,
    'by_reason': {
        '数量递增单点标记换皮题（数量+位置黑点标记）': 96,
        '数量递增超配额退回（数量规律）': 34,
        '数量递增超配额退回（面数量）': 15,
        '数量递增超配额退回（线数量）': 36,
        '元素换算超配额退回（diff3）': 23,
    },
    'offline_ids': sorted(offline_ids),
}
json.dump(manifest, open(os.path.join(BK, '退回清单-分片129.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('退回清单 written, 共', len(offline_ids), '道')
