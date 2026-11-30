# -*- coding: utf-8 -*-
"""空间构造专项题库生成器：六面体展开图折叠 + 三视图，全部脚本验算。

六面体：从11种有效展开图中取型，BFS折叠成3D，对面关系由构造保证，
       再用独立校验函数复核（法向量两两平行反向且位置相对）。
三视图：体素模型投影，选项由投影矩阵计算生成，干扰项为真实错误视图。
"""
import json, random, math

SYMBOLS = ["●", "▲", "■", "★", "◆", "✚"]

def _enum_nets():
    """枚举全部六连方块（hexomino），折叠验证后保留能折成正方体的展开图。
    标准结论：恰有11种。此处以折叠模拟为准，不依赖手写清单。"""
    seen = set()
    nets = []
    def norm(cells):
        xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
        x0, y0 = min(xs), min(ys)
        return tuple(sorted((x-x0, y-y0) for x, y in cells))
    def variants(cells):
        out = set()
        cur = cells
        for _ in range(2):
            for _ in range(4):
                out.add(norm(cur))
                cur = [( -y, x) for x, y in cur]  # 旋转90°
            cur = [(x, -y) for x, y in cur]  # 镜像
        return out
    start = (0, 0)
    shapes = []
    def grow(cells):
        if len(cells) == 6:
            n = norm(cells)
            if n not in seen:
                seen.add(n)
                shapes.append(sorted(cells))
            return
        for (x, y) in list(cells):
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nb = (x+dx, y+dy)
                if nb not in cells:
                    grow(cells | {nb})
    grow({start})
    valid = []
    valid_keys = set()
    for cells in shapes:
        placed = fold_net(cells)
        ok, _ = verify_cube(placed)
        if ok:
            k = min(variants([tuple(c) for c in cells]))
            if k not in valid_keys:
                valid_keys.add(k)
                valid.append(cells)
    return valid

NETS_11 = None  # 延迟初始化

DIRS = {"R": (1,0), "L": (-1,0), "U": (0,1), "D": (0,-1)}

def fold_net(net):
    """全矩阵折叠：每个面跟踪线性映射 R 与平移 t。
    基面：R=I, t=0，局部法向 (0,0,-1)（外表面朝下，立方体向上折）。
    邻面 = 绕公共棱（3D中 p_edge=M·(dx/2,dy/2,0)，方向 axis=M·(-dy,dx,0)）旋转 -90°。
    """
    cells = set(net)
    base = (0,0) if (0,0) in cells else net[0]
    I3 = ((1,0,0),(0,1,0),(0,0,1))
    placed = {base: ((0.0,0.0,0.0), I3, (0.0,0.0,0.0))}  # cell -> (center, R, t)
    queue = [base]
    def m_apply(M, t, v):
        return tuple(M[i][0]*v[0]+M[i][1]*v[1]+M[i][2]*v[2]+t[i] for i in range(3))
    def rot_vec(R, v):
        return tuple(R[i][0]*v[0]+R[i][1]*v[1]+R[i][2]*v[2] for i in range(3))
    def rot_axis(axis, ang):
        # Rodrigues: 绕单位轴 axis 旋转 ang
        x,y,z = axis
        c_,s_ = math.cos(ang), math.sin(ang)
        C = 1-c_
        return ((c_+x*x*C, x*y*C-z*s_, x*z*C+y*s_),
                (y*x*C+z*s_, c_+y*y*C, y*z*C-x*s_),
                (z*x*C-y*s_, z*y*C+x*s_, c_+z*z*C))
    def mat_mul(A, B):
        return tuple(tuple(sum(A[i][k]*B[k][j] for k in range(3)) for j in range(3)) for i in range(3))
    def mat_vec(R, v):
        return tuple(R[i][0]*v[0]+R[i][1]*v[1]+R[i][2]*v[2] for i in range(3))
    while queue:
        cur = queue.pop(0)
        cpos, R, t = placed[cur]
        cx, cy = cur
        for d, (dx, dy) in DIRS.items():
            nb = (cx+dx, cy+dy)
            if nb not in cells or nb in placed:
                continue
            # 展开态：邻面 = 当前面平移 (dx,dy,0)
            # 公共棱：3D 点 p_edge = M·(dx/2, dy/2, 0)，方向 axis = R·(-dy, dx, 0)
            p_edge = m_apply(R, t, (dx*0.5, dy*0.5, 0.0))
            axis = rot_vec(R, (-dy, dx, 0.0))
            Fold = rot_axis(axis, -math.pi/2)
            # M' = T(p_edge)·Fold·T(-p_edge)·M·T(dx,dy,0)
            # 中心 = M'·(0,0,0) = p_edge + Fold·(M·(dx,dy,0) - p_edge)
            unfolded_center = m_apply(R, t, (float(dx), float(dy), 0.0))
            rel = tuple(unfolded_center[i] - p_edge[i] for i in range(3))
            ncenter = tuple(p_edge[i] + sum(Fold[i][k]*rel[k] for k in range(3)) for i in range(3))
            # 线性部分：R' = Fold·R
            nR = mat_mul(Fold, R)
            # M'·v = p_edge + Fold·(R·v + unfolded_center - p_edge)
            # 故 ntt = p_edge + Fold·(unfolded_center - p_edge)
            ntt = tuple(p_edge[i] + sum(Fold[i][k]*(unfolded_center[k]-p_edge[k]) for k in range(3)) for i in range(3))
            placed[nb] = (ncenter, nR, ntt)
            queue.append(nb)
    # 转成 (center, normal) 形式
    out = {}
    for cell, (center, R, t) in placed.items():
        out[cell] = (center, rot_vec(R, (0.0, 0.0, -1.0)))
    return out

def verify_cube(placed):
    if len(placed) != 6:
        return False, "面数不为6"
    normals = sorted(tuple(int(v) for v in n) for _, n in placed.values())
    expect = sorted([(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)])
    if normals != expect:
        return False, f"法向异常: {normals}"
    # 强校验：center - 0.5*normal 对所有面应为同一点（立方体中心）
    centers = set()
    for pos, n in placed.values():
        c = tuple(round(pos[i] - 0.5*n[i], 4) for i in range(3))
        centers.add(c)
    if len(centers) != 1:
        return False, f"面心不共立方体中心: {centers}"
    return True, "ok"

def opposite_pairs(placed):
    by_n = {}
    for cell, (pos, n) in placed.items():
        by_n[tuple(int(v) for v in n)] = cell
    pairs = []
    for n, cell in by_n.items():
        anti = tuple(-v for v in n)
        if anti in by_n and cell < by_n[anti]:
            pairs.append((cell, by_n[anti]))
    return pairs

def net_svg(net, cell_of_symbol):
    cells = list(net)
    xs = [c[0] for c in cells]; ys = [c[1] for c in cells]
    x0, x1 = min(xs), max(xs); y0, y1 = min(ys), max(ys)
    S = 64; pad = 10
    W = (x1-x0+1)*S + 2*pad; H = (y1-y0+1)*S + 2*pad
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="100%" style="max-width:{W}px;height:auto">']
    parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="white"/>')
    for (cx, cy) in cells:
        X = pad + (cx-x0)*S; Y = pad + (y1-cy)*S
        sym = cell_of_symbol[(cx,cy)]
        parts.append(f'<rect x="{X}" y="{Y}" width="{S}" height="{S}" fill="#FAF8F3" stroke="#333" stroke-width="2"/>')
        parts.append(f'<text x="{X+S/2}" y="{Y+S/2+10}" text-anchor="middle" font-size="30" font-weight="700" fill="#202020">{sym}</text>')
    parts.append('</svg>')
    return "".join(parts)

def voxel_svg(voxels, view):
    if view == "front":
        proj = {}
        for (x,y,z) in voxels: proj.setdefault((x,z), 0); proj[(x,z)] += 1
        xs = [k[0] for k in proj]; zs = [k[1] for k in proj]
    elif view == "top":
        proj = {}
        for (x,y,z) in voxels: proj.setdefault((x,y), 0); proj[(x,y)] += 1
        xs = [k[0] for k in proj]; zs = [k[1] for k in proj]
    else:
        proj = {}
        for (x,y,z) in voxels: proj.setdefault((y,z), 0); proj[(y,z)] += 1
        xs = [k[0] for k in proj]; zs = [k[1] for k in proj]
    x0, x1 = min(xs), max(xs); z0, z1 = min(zs), max(zs)
    S = 44; pad = 8
    W = (x1-x0+1)*S + 2*pad; H = (z1-z0+1)*S + 2*pad
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="100%" style="max-width:{W}px;height:auto">']
    parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="white"/>')
    for (cx, cz) in proj:
        X = pad + (cx-x0)*S; Y = pad + (z1-cz)*S
        parts.append(f'<rect x="{X}" y="{Y}" width="{S}" height="{S}" fill="#E8E4DB" stroke="#333" stroke-width="1.5"/>')
    parts.append('</svg>')
    return "".join(parts)

def iso_svg(voxels):
    S = 20
    W = 240; H = 200
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="100%" style="max-width:{W}px;height:auto">']
    parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="white"/>')
    c30 = math.cos(math.pi/6); s30 = math.sin(math.pi/6)
    def proj(x,y,z):
        u = (x - y)*c30; v = (x + y)*s30 - z
        return (120 + u*S, 150 + v*S)
    faces = []
    vset = set(voxels)
    for (x,y,z) in voxels:
        p000 = proj(x,y,z+1); p100 = proj(x+1,y,z+1); p110 = proj(x+1,y+1,z+1); p010 = proj(x,y+1,z+1)
        if (x,y,z+1) not in vset:
            faces.append((z, [p010,p110,p100,p000], "#F5F1E8"))
        if (x,y-1,z) not in vset:
            pA = proj(x,y,z); pB = proj(x+1,y,z); pT = proj(x+1,y,z+1); pT2 = proj(x,y,z+1)
            faces.append((y, [pA,pB,pT,pT2], "#D8D2C4"))
        if (x+1,y,z) not in vset:
            pR0 = proj(x+1,y,z); pR1 = proj(x+1,y+1,z); pRT = proj(x+1,y+1,z+1); pRT2 = proj(x+1,y,z+1)
            faces.append((x, [pR0,pR1,pRT,pRT2], "#C4BDA9"))
    faces.sort(key=lambda f: -f[0])
    for _, pts, fill in faces:
        d = " ".join(f"{p[0]:.1f},{p[1]:.1f}" for p in pts)
        parts.append(f'<polygon points="{d}" fill="{fill}" stroke="#333" stroke-width="1"/>')
    parts.append('</svg>')
    return "".join(parts)

def gen_cube_questions(n=6, seed=20261201):
    global NETS_11
    if NETS_11 is None:
        NETS_11 = _enum_nets()
        assert len(NETS_11) == 11, f"有效展开图应为11种，实际{len(NETS_11)}"
    random.seed(seed)
    qs = []
    used_nets = random.sample(NETS_11, n)
    for i, net in enumerate(used_nets):
        placed = fold_net(net)
        ok, msg = verify_cube(placed)
        assert ok, f"net {i} fold fail: {msg}"
        pairs = opposite_pairs(placed)
        assert len(pairs) == 3
        cells = list(net)
        random.shuffle(cells)
        sym_of = {c: SYMBOLS[j] for j, c in enumerate(cells)}
        ask_pair = random.choice(pairs)
        a, b = ask_pair
        ask_sym = sym_of[a]
        correct = sym_of[b]
        others = [sym_of[c] for c in cells if sym_of[c] not in (ask_sym, correct)]
        random.shuffle(others)
        opts = [correct] + others[:3]
        # 答案分布平衡：第i题答案轮转至 (i%4)
        target = i % 4
        ci = opts.index(correct)
        opts[ci], opts[target] = opts[target], opts[ci]
        ans = opts.index(correct)
        svg = net_svg(net, sym_of)
        pair_desc = "、".join(f"{sym_of[x]}—{sym_of[y]}" for x, y in pairs)
        q = {
            "id": f"kj-10{i+1}",
            "module": "kongjian",
            "exam": "省考",
            "__sub": "六面体折叠",
            "diff": 2,
            "prompt": f"下图是正方体的展开图，将它折成正方体后，与「{ask_sym}」相对的面上的符号是：",
            "fig": svg,
            "options": opts,
            "answer": ans,
            "explanation": f"折叠后三组对面为：{pair_desc}。与「{ask_sym}」相对的面是「{correct}」。技巧：同行或同列相隔一个面的是对面；Z字形两端是对面。拿不准时点「3D演示」看折叠动画。",
            "_net": net,
            "_sym_of": {f"{k[0]},{k[1]}": v for k, v in sym_of.items()},
        }
        qs.append(q)
    return qs

def gen_view_questions(n=3, seed=20261202):
    random.seed(seed)
    qs = []
    i = 0
    tries = 0
    while len(qs) < n and tries < 50:
        tries += 1
        voxels = set()
        for x in range(3):
            for y in range(3):
                h = random.choice([1,1,2,2,3])
                for z in range(h):
                    voxels.add((x,y,z))
        correct_svg = voxel_svg(voxels, "front")
        top_svg = voxel_svg(voxels, "top")
        left_svg = voxel_svg(voxels, "left")
        mod = set(voxels)
        corner = max(voxels, key=lambda v: (v[0], v[1], v[2]))
        mod.discard(corner)
        if not mod: continue
        mod_svg = voxel_svg(mod, "front")
        opts = [correct_svg, top_svg, left_svg, mod_svg]
        if len(set(opts)) < 4:
            continue
        # 答案分布平衡：第i题答案轮转至 (i%4)
        target = i % 4
        ci = opts.index(correct_svg)
        opts[ci], opts[target] = opts[target], opts[ci]
        ans = opts.index(correct_svg)
        i += 1
        q = {
            "id": f"kj-20{i}",
            "module": "kongjian",
            "exam": "省考",
            "__sub": "三视图",
            "diff": 2,
            "prompt": "下图是由相同小正方体搭成的几何体，从正面看（主视方向），得到的视图是：",
            "fig": iso_svg(voxels),
            "options": opts,
            "answer": ans,
            "explanation": "主视图从正前方向后看：每一列的高度取该列前后方向的最大值。可在 3D 工具中拖动旋转，转到正面视角即可对照。",
            "_voxels": sorted(voxels),
        }
        qs.append(q)
    return qs

if __name__ == "__main__":
    cube_qs = gen_cube_questions(6)
    view_qs = gen_view_questions(3)
    all_qs = cube_qs + view_qs
    js = "window.YC_MORE_QBANKS=window.YC_MORE_QBANKS||[];window.YC_MORE_QBANKS.push(" + json.dumps(all_qs, ensure_ascii=False) + ");"
    with open("/root/workspace/repo-yc/assets/qk-kongjian-01.js", "w", encoding="utf-8") as f:
        f.write(js)
    print("生成题目数:", len(all_qs))
    for q in all_qs:
        print(q["id"], q["__sub"], "答案", "ABCD"[q["answer"]])
    # 独立复核：重新折叠验证每道六面体题的答案
    for q in cube_qs:
        net = q["_net"]
        placed = fold_net(net)
        ok, msg = verify_cube(placed)
        assert ok
        pairs = opposite_pairs(placed)
        sym_of = {tuple(map(int, k.split(","))): v for k, v in q["_sym_of"].items()}
        ask = q["prompt"].split("「")[1].split("」")[0]
        found = False
        for a, b in pairs:
            if sym_of.get(a) == ask:
                assert sym_of[b] == q["options"][q["answer"]], f"{q['id']} 答案复核失败"
                found = True
                break
            if sym_of.get(b) == ask:
                assert sym_of[a] == q["options"][q["answer"]], f"{q['id']} 答案复核失败"
                found = True
                break
        assert found, f"{q['id']} 未找到题干符号"
    print("六面体题答案独立复核：全部通过")
