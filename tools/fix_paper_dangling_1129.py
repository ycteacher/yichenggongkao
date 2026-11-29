#!/usr/bin/env python3
"""2026-11-29 考试日修复：86套卷中193处引用指向21个已删言语题（11-25清理时从分片删除，
旧idmap掩盖至11-28晚重建才暴露）。替换为同模块（言语）现存题，难度按模块分布加权，
避开去重拟删名单，同卷不重复、优先跨卷未用题号。只改 index-b34.js 的 qids 数组。"""
import json, re, random, collections

random.seed(20261129)
IDX_FP = 'assets/index-b34.js'
idmap = json.load(open('assets/qbank-idmap.json'))
dm = set(json.load(open('tools/dedup_map.json')).keys())
src = open(IDX_FP, encoding='utf-8').read()

papers = {}
for m in re.finditer(r'\{"id":"(pp-[A-Za-z0-9_-]+)"[^{}]*?"qids":\[([^\]]*)\]', src):
    papers[m.group(1)] = (m.start(), m.end(), re.findall(r'"([^"]+)"', m.group(2)))

missing = collections.defaultdict(list)
for pid,(_,_,qids) in papers.items():
    for pos,q in enumerate(qids):
        if q not in idmap: missing[q].append((pid,pos))
print('distinct missing:', len(missing), 'refs:', sum(len(v) for v in missing.values()))
assert all(q.startswith('yy-') for q in missing), 'unexpected prefix'

# 言语候选池：idmap 在册 + 分片实测在册 + 非去重名单
import glob, os
file_ids = set()
for fp in glob.glob('assets/qk-yanyu-*.js') + glob.glob('assets/cs-bank-*.js'):
    s = open(fp,encoding='utf-8').read()
    file_ids |= set(re.findall(r'"id":"(yy-[0-9]+)"[^}]*?"diff":(\d+)', s) and ())
    for m in re.finditer(r'\{"id":"(yy-[0-9]+)"(?:(?!\{"id":").)*?"diff":(\d+)', s):
        file_ids.add((m.group(1), m.group(2)))
diff_by_id = dict(file_ids)
all_ref = set()
for _,_,qids in papers.values(): all_ref.update(qids)
ref_count = collections.Counter()
for _,_,qids in papers.values():
    for q in qids: ref_count[q]+=1

pool = collections.defaultdict(list)  # diff -> ids
for k,f in idmap.items():
    if not k.startswith('yy-') or k in dm or k in missing: continue
    if f.split('-')[0] != 'qk' or 'yanyu' not in f: continue
    d = diff_by_id.get(k)
    if d is None: continue
    pool[int(d)].append(k)
print('yy pool:', {d: len(v) for d,v in sorted(pool.items())},
      'fresh:', {d: len([c for c in v if c not in all_ref]) for d,v in sorted(pool.items())})
tot = sum(len(v) for v in pool.values())
dist = [(d, len(v)/tot) for d,v in sorted(pool.items())]

def pick(taken):
    r = random.random(); acc = 0; d = dist[0][0]
    for dd,w in dist:
        acc += w
        if r <= acc: d = dd; break
    cands = [c for c in pool[d] if c not in all_ref and c not in taken]
    if not cands:
        avail = [c for c in pool[d] if c not in taken] or [c for v in pool.values() for c in v if c not in taken]
        mn = min(ref_count[c] for c in avail)
        cands = [c for c in avail if ref_count[c] == mn]
    return random.choice(cands)

repl = {}
new_taken = set()
for q, positions in missing.items():
    for pid,pos in positions:
        cur = set(papers[pid][2]) | new_taken
        nid = pick(cur)
        repl[(pid,pos)] = nid
        new_taken.add(nid)
print('replacements:', len(repl), 'distinct new:', len(new_taken),
      'cross-paper reuse:', len(new_taken) - len(set(repl.values())))

edits = collections.defaultdict(dict)
for (pid,pos),nid in repl.items(): edits[pid][pos] = nid
out = src
for pid in sorted(edits, key=lambda p: papers[p][0], reverse=True):
    s0,s1,qids = papers[pid]
    for pos,nid in edits[pid].items(): qids[pos] = nid
    body = ','.join('"%s"' % q for q in qids)
    new_seg = re.sub(r'"qids":\[[^\]]*\]', '"qids":[%s]' % body, src[s0:s1], count=1)
    out = out[:s0] + new_seg + out[s1:]
open(IDX_FP,'w',encoding='utf-8').write(out)
print('written, size:', len(out))
