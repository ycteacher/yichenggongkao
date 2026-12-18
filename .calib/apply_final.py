# -*- coding: utf-8 -*-
"""登峰造极边界校准(45%→65%) + 11347 题复核结果统一落库。
规则:
- cur=0 的储备题一律不动;
- id 在 Work Buddy 结果中: act==REVIEW_KEEP 或 conf=='低' → 保持原 diff;
  否则按 WB 的 rate 用新边界重判 (≥75→1, ≥65→2, <65→3);
- 不在 WB 中: 首轮 action==UPDATE 且 conf∈(高,中) → 按 est 新边界重判; 否则保持原 diff;
- 未校准模块完全不动。
只改 diff 字段; 回写前备份改动分片到 /tmp; 断言每片题数不变。
"""
import json, glob, os, sys, shutil, collections

REPO = '/root/workspace/repo-yc'
os.chdir(REPO)
DRY_RUN = os.environ.get('DRY_RUN') == '1'
sys.path.insert(0, '/root/workspace/repo-yc/.calib')
from calib_ziliao import parse_arr  # noqa: E402  (与各脚本一致的数组定位)

PY = sys.executable

MODULES = {
    'panduan':   'assets/qk-panduan-*.js',
    'shuliang':  'assets/qk-shuliang-*.js',
    'yanyu':     'assets/qk-yanyu-*.js',
    'zhengzhi':  'assets/qk-zhengzhi-*.js',
    'ziliao':    'assets/qk-ziliao-*.js',
    'changshi':  'assets/qk-changshi-*.js',
}

def new_by_rate(rate):
    """新边界: ≥75→1(初出茅庐), ≥65→2(渐入佳境), <65→3(登峰造极)"""
    if rate >= 75: return 1
    if rate >= 65: return 2
    return 3

def parse_arr_full(txt):
    """返回 (数组结束位置, 数组)"""
    i = txt.find('push(')
    if i < 0: return None
    i += len('push(')
    depth = 0; instr = False; esc = False
    for j in range(i, len(txt)):
        ch = txt[j]
        if esc: esc = False; continue
        if ch == '\\': esc = True; continue
        if ch == '"': instr = not instr; continue
        if instr: continue
        if ch in '[{': depth += 1
        elif ch in ']}':
            depth -= 1
            if depth == 0: return j + 1, json.loads(txt[i:j+1])
    return None

# ---------- 加载 Work Buddy 复核结果 ----------
wb = {}
for f in sorted(glob.glob('.calib/review_results/batch_*_result.json')):
    b = json.load(open(f, encoding='utf-8'))
    for r in b['results']:
        wb[r['id']] = r
assert len(wb) == 11347, f'WB 结果应为 11347 条, 实际 {len(wb)}'

# ---------- 加载首轮判定缓存 ----------
firstpass = json.load(open('/tmp/firstpass.json', encoding='utf-8'))
assert len(firstpass) == 56159, f'首轮缓存应为 56159 条, 实际 {len(firstpass)}'

# ---------- 逐板块落库 ----------
BACKUP_DIR = '/tmp/qk-backup-final'
os.makedirs(BACKUP_DIR, exist_ok=True)

changes = {}           # id -> (old, new, src)  src: wb / fp
shard_report = {}
for module, pattern in MODULES.items():
    for f in sorted(glob.glob(pattern)):
        if 'groups' in f:
            continue  # groups 类分片无数组，跳过
        txt = open(f, encoding='utf-8').read()
        pr = parse_arr_full(txt)
        assert pr, f'{f} 未定位到数组'
        end, arr = pr
        n_before = len(arr)
        changed_ids = []
        for q in arr:
            if not isinstance(q, dict) or 'diff' not in q:
                continue
            cur = q['diff']
            if cur == 0:
                continue  # 储备题不动
            qid = q.get('id')
            new = None; src = None
            if qid in wb:
                r = wb[qid]
                if r['act'] == 'REVIEW_KEEP' or r['conf'] == '低':
                    new = None  # 保持原 diff
                else:
                    new = new_by_rate(int(r['rate'])); src = 'wb'
            else:
                fp = firstpass.get(qid)
                if fp and fp.get('action') == 'UPDATE' and fp.get('conf') in ('高', '中'):
                    new = new_by_rate(int(fp['est'])); src = 'fp'
            if new is not None and new != cur:
                q['diff'] = new
                changed_ids.append((qid, cur, new, src))
                changes[qid] = (cur, new, src)
        if changed_ids and not DRY_RUN:
            # 备份原分片
            bpath = os.path.join(BACKUP_DIR, os.path.basename(f))
            if not os.path.exists(bpath):
                shutil.copy2(f, bpath)
            # 回写
            new_txt = txt[:txt.find('push(') + 5] + json.dumps(arr, ensure_ascii=False, separators=(',', ':')) + txt[end:]
            open(f, 'w', encoding='utf-8').write(new_txt)
            # 断言题数不变
            txt2 = open(f, encoding='utf-8').read()
            pr2 = parse_arr_full(txt2)
            assert pr2 and len(pr2[1]) == n_before, f'{f} 回写后题数变化!'
        shard_report[f] = len(changed_ids)
    print(f'[{module}] done')

# ---------- 汇总 ----------
dist = collections.Counter()
for module, pattern in MODULES.items():
    for f in sorted(glob.glob(pattern)):
        if 'groups' in f:
            continue
        pr = parse_arr_full(open(f, encoding='utf-8').read())
        for q in pr[1]:
            if isinstance(q, dict):
                dist[q.get('diff')] += 1

# tuitui 完全不动，其原分布 (1:76/2:283/3:28) 并入总口径核对
tui = collections.Counter()
for f in sorted(glob.glob('assets/qk-tuitui-*.js')):
    pr = parse_arr_full(open(f, encoding='utf-8').read())
    for q in pr[1]:
        if isinstance(q, dict):
            tui[q.get('diff', 0)] += 1
assert dict(tui) == {1: 76, 2: 283, 3: 28}, f'tuitui 分布被改动! {dict(tui)}'

EXPECT_6 = {1: 16729, 2: 17639, 3: 3887, None: 17517}          # 六板块
EXPECT_ALL = {1: 16805, 2: 17922, 3: 3915, None: 17517}        # 含 tuitui 的总口径
assert dict(dist) == EXPECT_6, f'六板块分布不符! {dict(dist)}'
merged = {k: dist.get(k, 0) + tui.get(k, 0) for k in set(dist) | set(tui)}
assert merged == EXPECT_ALL, f'总口径分布不符! {merged}'

print('改动分片数:', sum(1 for v in shard_report.values() if v))
print('总改档题数:', len(changes))
print('六板块 diff 分布:', {str(k): v for k, v in sorted(dist.items(), key=lambda x: str(x[0]))})
print('总口径(含tuitui):', {str(k): v for k, v in sorted(merged.items(), key=lambda x: str(x[0]))})
json.dump({'shards': shard_report,
           'total_changed': len(changes),
           'dist': {str(k): v for k, v in dist.items()}},
          open('.calib/apply_final_report.json', 'w'), ensure_ascii=False, indent=1)
print('报告已写入 .calib/apply_final_report.json')
