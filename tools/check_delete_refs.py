#!/usr/bin/env python3
"""删题/清仓前置防呆：检查将要删除的分片文件是否仍被套卷引用。

背景：2026-12-06/07/08 三次线上断链（207/1130/406处）均由批量删题漏核
index-b34.js 套卷引用引起。删任何 qk-*.js / cs-bank-*.js 之前先跑本脚本。

用法（在仓库根目录）：
  python3 tools/check_delete_refs.py assets/qk-tuitui-130.js [更多文件...]

  # 提交前全量兜底（检查在卷引用是否全部可加载）：
  python3 tools/check_delete_refs.py --all

退出码：发现引用/悬空返回 1（可直接用作提交闸门），干净返回 0。
只读检查，不改任何文件。material 素材文件不算可加载分片。
"""
import json, re, sys, glob, collections

def paper_refs(src):
    papers = {}
    for m in re.finditer(r'\{"id":"(pp-[A-Za-z0-9_-]+)"[^{}]*?"qids":\[([^\]]*)\]', src):
        papers[m.group(1)] = re.findall(r'"([^"]+)"', m.group(2))
    return papers

def shard_ids(fp):
    raw = open(fp, encoding='utf-8').read()
    return set(re.findall(r'"id"\s*:\s*"([^"]{1,32})"', raw))

def main():
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        return 2
    src = open('assets/index-b34.js', encoding='utf-8').read()
    papers = paper_refs(src)

    if '--all' in args:
        loadable = set()
        for fp in glob.glob('assets/qk-*.js') + glob.glob('assets/cs-bank-*.js'):
            if 'material' in fp:
                continue
            loadable |= shard_ids(fp)
        all_refs = collections.Counter(q for qs in papers.values() for q in qs)
        dead = {q: c for q, c in all_refs.items() if q not in loadable}
        dup = {p: [q for q, c in collections.Counter(qs).items() if c > 1]
               for p, qs in papers.items()}
        dup = {k: v for k, v in dup.items() if v}
        yt = {p: len(q) for p, q in papers.items() if p.startswith('pp-yt')}
        bad_yt = {k: v for k, v in yt.items() if v != 129}
        print(f"papers={len(papers)} refs={sum(all_refs.values())} 悬空={len(dead)} "
              f"卷内重复={len(dup)} pp-yt非129={len(bad_yt)}")
        if dead:
            print("悬空题号（前20）:", dict(list(dead.items())[:20]))
        for p, qs in list(dup.items())[:5]:
            print("卷内重复:", p, qs)
        if bad_yt:
            print("押题卷题数异常:", bad_yt)
        return 1 if (dead or dup or bad_yt) else 0

    targets = [a for a in args if not a.startswith('-')]
    del_ids = set()
    for fp in targets:
        del_ids |= shard_ids(fp)
    hit = collections.defaultdict(list)  # qid -> [(paper, idx)]
    for pid, qs in papers.items():
        for i, q in enumerate(qs):
            if q in del_ids:
                hit[q].append((pid, i))
    n_papers = len({p for v in hit.values() for p, _ in v})
    n_refs = sum(len(v) for v in hit.values())
    print(f"待删文件 {len(targets)} 个，含题 {len(del_ids)} 道；"
          f"被套卷引用 {n_refs} 处、涉及 {n_papers} 套卷。")
    if hit:
        sample = list(hit.items())[:10]
        for q, locs in sample:
            print(f"  {q}: {len(locs)}处，如 {locs[:3]}")
        print("❌ 先替换这些引用再删文件（参考 a202204/6bac58b 先例："
              "同模块同难度现存题、跨卷零复用、只改 index-b34.js 的 qids）。")
        return 1
    print("✅ 无套卷引用，可安全删除。")
    return 0

if __name__ == '__main__':
    sys.exit(main())
