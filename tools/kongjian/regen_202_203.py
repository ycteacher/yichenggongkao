# -*- coding: utf-8 -*-
"""重生成 kj-202 / kj-203：把两道同模板的正面三视图换成更难的俯视图/左视图题（4×4 堆积）。
复用 gen_questions.py 的体素投影与 SVG 绘制，答案由投影矩阵计算保证。"""
import sys, json, re, random
sys.path.insert(0, '/root/workspace/repo-yc/tools/kongjian')
import gen_questions as G

def gen_view(vid, view, view_cn, seed, n_cols=4, hmax=4):
    random.seed(seed)
    tries = 0
    while True:
        tries += 1
        assert tries < 200, '生成失败'
        voxels = set()
        for x in range(n_cols):
            for y in range(n_cols):
                h = random.choice([0,1,1,2,2,3,3,hmax])
                for z in range(h):
                    voxels.add((x,y,z))
        # 俯视图需非平凡：8~14 格且至少一个空位
        top_cells = len({(x,y) for (x,y,z) in voxels})
        if not (8 <= top_cells <= n_cols*n_cols-2):
            continue
        correct_svg = G.voxel_svg(voxels, view)
        # 干扰项：另两个真实视图 + 去掉最高角块的正面视图
        others = [G.voxel_svg(voxels, v) for v in ('front','top','left') if v != view]
        mod = set(voxels)
        corner = max(voxels, key=lambda v:(v[0],v[1],v[2]))
        mod.discard(corner)
        if not mod: continue
        others.append(G.voxel_svg(mod, view))
        opts = [correct_svg] + others
        if len(set(opts)) < 4: continue
        random.shuffle(opts)
        ans = opts.index(correct_svg)
        tip = {'top':'俯视图从上往下看：每个位置取该位置的最高层数，行列为前后×左右。',
               'left':'左视图从左往右看：每一列的高度取该列左右方向的最大值。'}[view]
        return {
            "id": vid, "module": "kongjian", "exam": "省考", "__sub": "三视图",
            "diff": 4,
            "prompt": f"下图是由相同小正方体搭成的几何体，{view_cn}得到的视图是：",
            "fig": G.iso_svg(voxels),
            "options": opts, "answer": ans,
            "explanation": tip + " 可在 3D 工具中拖动旋转，转到对应视角即可对照。",
            "_voxels": sorted(voxels),
        }

q202 = gen_view('kj-202', 'top',  '从上面看（俯视方向），', 20261205)
q203 = gen_view('kj-203', 'left', '从左面看（左视方向），', 20261206)

path = '/root/workspace/repo-yc/assets/qk-kongjian-01.js'
s = open(path, encoding='utf-8').read()

def replace_obj(s, qid, newq):
    # 定位 {"id": "kj-2xx" 对象边界（对象内无嵌套 {，_voxels/_sym_of 除外——本文件 view 题只有 _voxels 列表）
    key = '"id": "%s"' % qid
    i = s.find(key)
    assert i > 0, qid + ' 未找到'
    start = s.rfind('{', 0, i)
    assert start > 0
    # 对象结束：下一个 '}, {"id"' 或末尾 ']})'
    nxt = s.find('{"id"', i)
    if nxt > 0:
        end = s.rfind('},', i, nxt)
    else:
        end = s.rfind('}', i)  # 末对象：最后一个 } 即对象收尾
    assert end > i, qid
    old = s[start:end+1]
    assert qid in old and old.count('"id"') == 1, (qid, old.count('"id"'))
    new = json.dumps(newq, ensure_ascii=False)
    return s[:start] + new + s[end+1:], old

s, old202 = replace_obj(s, 'kj-202', q202)
s, old203 = replace_obj(s, 'kj-203', q203)
open(path, 'w', encoding='utf-8').write(s)

# 复核：重新解析全文件，确认 JSON 合法、题量不变、新题答案正确
m = re.search(r'window\.YC_MORE_QBANKS\.push\((\[.*\])\);?\s*$', s, re.S)
assert m, '整体结构解析失败'
arr = json.loads(m.group(1))
ids = [q['id'] for q in arr]
assert len(arr) == 9 and len(set(ids)) == 9, ids
for q in arr:
    if q['id'] in ('kj-202','kj-203'):
        v = set(map(tuple, q['_voxels']))
        view = 'top' if q['id']=='kj-202' else 'left'
        assert q['options'][q['answer']] == G.voxel_svg(v, view), q['id']+' 答案复核失败'
        assert q['diff'] == 4
print('替换完成：kj-202(俯视/4×4)、kj-203(左视/4×4)，题量', len(arr), '，答案', 'ABCD'[q202['answer']], 'ABCD'[q203['answer']])
