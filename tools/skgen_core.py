# -*- coding: utf-8 -*-
"""12月省考专区题库生成核心：数字推理/数学运算/科学推理(脚本验算) + 图形推理(出题器SVG规范, 难度1-3)"""
import random

# 数学题选项洗牌专用：固定种子保证生成结果可复现（此前用全局 random 导致每次运行选项顺序不同）
_SHUF = random.Random(20261206)
from fractions import Fraction

# ---------------- SVG 基础（对齐图推出题器规范） ----------------
def svg_wrap(inner, w=120, h=120, border=True):
    b = ' stroke="#333" stroke-width="1"' if border else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" '
            f'style="max-width:{w}px;height:auto"><rect x="0" y="0" width="{w}" height="{h}" fill="white"{b}/>' + inner + '</svg>')

def rot(pts, deg, cx=60, cy=60):
    import math
    a = math.radians(deg)
    out = []
    for x, y in pts:
        dx, dy = x - cx, y - cy
        out.append((cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)))
    return out

def mirror(pts, cx=60):
    return [(2 * cx - x, y) for x, y in pts]

def poly_svg(pts, fill="none", stroke="#1a1a1a", sw=3.0, extra=""):
    p = " ".join(f"{round(x,2)},{round(y,2)}" for x, y in pts)
    return f'<polygon points="{p}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>' + extra

def line_svg(x1, y1, x2, y2, stroke="#1a1a1a", sw=3.0):
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round"/>'

def circle_svg(cx, cy, r, fill="none", stroke="#1a1a1a", sw=3.0):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'

# ---------------- 图推1：旋转 ----------------
BASE_SHAPES = {
    "arrow": [(60, 18), (78, 52), (70, 52), (70, 96), (50, 96), (50, 52), (42, 52)],
    "flag": [(40, 20), (86, 34), (40, 48), (40, 20)],
    "L": [(36, 24), (60, 24), (60, 72), (88, 72), (88, 96), (36, 96)],
    "pin": [(60, 16), (84, 44), (70, 44), (86, 76), (52, 68), (34, 92), (36, 52), (20, 40)],
    "boot": [(40, 20), (62, 20), (62, 58), (92, 58), (92, 84), (40, 84)],
}

def _shape_key(pts):
    """平移归一化后的顶点集（忽略绕向与起点），用于形状级去重。"""
    mx = min(p[0] for p in pts); my = min(p[1] for p in pts)
    return tuple(sorted((round(x - mx, 1), round(y - my, 1)) for x, y in pts))


def gen_rotate(rng, diff):
    name = rng.choice(list(BASE_SHAPES))
    base = BASE_SHAPES[name]
    ang = rng.choice([90, 180, 270]) if diff <= 2 else rng.choice([45, 135, 225])
    correct = rot(base, ang)
    dis_mir = rot(mirror(base), ang)          # 镜像后旋转（对称图形下可能与正确项同形）
    dis_off = rot(base, ang + rng.choice([45, -45, 90]))  # 角度不对
    dis_mir2 = mirror(rot(base, ang))          # 旋转后镜像
    cands = [correct, dis_mir, dis_off, dis_mir2]
    keys = [_shape_key(c) for c in cands]
    opts = [svg_wrap(poly_svg(cands[0]))]
    used = {keys[0]}
    # 镜像干扰项与正确项同形时（轴对称基础图形），用确定性角度回退，不消耗随机数
    fallback = [ang + 180, ang + 90, ang - 90, ang + 135, ang - 135]
    for i in range(1, 4):
        c, k = cands[i], keys[i]
        if k in used:
            for fa in fallback:
                c2 = rot(base, fa % 360)
                k2 = _shape_key(c2)
                if k2 not in used:
                    c, k = c2, k2
                    break
            else:
                return None
        used.add(k)
        opts.append(svg_wrap(poly_svg(c)))
    ans = 0
    expl = (f"【旋转】把题干图形绕中心顺时针旋转{ang}度，各顶点的相对位置关系保持不变，只有整体方向改变，即得正确选项。"
            f"其余选项要么是逆时针旋转（方向反了），要么是先翻转（镜像）再旋转、图形左右关系反了，要么旋转角度不对，均排除。")
    fig = svg_wrap(poly_svg(base))
    return {"prompt": f"下列哪个图形是由题干图形绕中心顺时针旋转{ang}度后得到的？", "fig": fig,
            "options": opts, "answer": ans, "explanation": expl, "diff": diff, "__sub": "旋转"}

# ---------------- 图推2：一笔画（奇点数） ----------------
def odd_count(nodes, edges):
    deg = {n: 0 for n in nodes}
    for a, b in edges:
        deg[a] += 1; deg[b] += 1
    return sum(1 for v in deg.values() if v % 2 == 1)

def graph_svg(nodes, edges, w=120, h=120):
    parts = []
    for a, b in edges:
        x1, y1 = nodes[a]; x2, y2 = nodes[b]
        parts.append(line_svg(x1, y1, x2, y2))
    return svg_wrap("".join(parts), w, h)

def gen_onestroke(rng, diff):
    # 节点布局模板
    def rect_nodes(x0, y0, w, h):
        return {"a": (x0, y0), "b": (x0 + w, y0), "c": (x0 + w, y0 + h), "d": (x0, y0 + h)}
    cands = []
    # 1) 矩形+一条对角线: 奇点2 → 可一笔画
    n = rect_nodes(25, 25, 70, 70); e = [("a","b"),("b","c"),("c","d"),("d","a"),("a","c")]
    cands.append((n, e, odd_count(n, e)))
    # 2) 蝴蝶结(两个三角共顶点): 奇点0 → 可
    n = {"a": (60, 20), "b": (24, 92), "c": (96, 92), "d": (24, 28), "e": (96, 28)}
    e = [("a","b"),("b","c"),("c","a"),("a","d"),("d","e"),("e","a")]
    cands.append((n, e, odd_count(n, e)))
    # 3) 五角星: 奇点0 → 可
    import math
    pts = []
    for i in range(5):
        a = math.radians(-90 + i * 72)
        pts.append((60 + 44 * math.cos(a), 60 + 44 * math.sin(a)))
    n = {i: pts[i] for i in range(5)}
    e = [(0, 2), (2, 4), (4, 1), (1, 3), (3, 0)]
    cands.append((n, e, odd_count(n, e)))
    # 4) 矩形+两条对角线: 奇点4 → 不可
    n = rect_nodes(25, 25, 70, 70); e = [("a","b"),("b","c"),("c","d"),("d","a"),("a","c"),("b","d")]
    cands.append((n, e, odd_count(n, e)))
    # 5) 日字: 奇点4 → 不可
    n = {"a": (35, 20), "b": (85, 20), "c": (85, 60), "d": (35, 60), "e": (35, 100), "f": (85, 100)}
    e = [("a","b"),("b","c"),("c","d"),("d","a"),("d","e"),("e","f"),("f","c")]
    cands.append((n, e, odd_count(n, e)))
    # 5) 六边形+三条对角线: 每个顶点度数3 → 奇点6 → 不可
    import math as _m
    hn = {}
    for i in range(6):
        a = _m.radians(60 * i)
        hn[i] = (60 + 42 * _m.cos(a), 60 + 42 * _m.sin(a))
    e = [(0,1),(1,2),(2,3),(3,4),(4,5),(5,0),(0,3),(1,4),(2,5)]
    cands.append((hn, e, odd_count(hn, e)))
    # 6) 田字: 奇点4 → 不可
    n = {"a": (25, 25), "b": (85, 25), "c": (85, 85), "d": (25, 85), "e": (55, 25), "f": (55, 85), "g": (25, 55), "h": (85, 55), "i": (55, 55)}
    e = [("a","e"),("e","b"),("b","h"),("h","c"),("c","f"),("f","d"),("d","g"),("g","a"),("g","i"),("i","e"),("i","h"),("i","f")]
    cands.append((n, e, odd_count(n, e)))
    ok = [c for c in cands if c[2] in (0, 2)]
    bad = [c for c in cands if c[2] >= 4]
    rng.shuffle(ok); rng.shuffle(bad)
    pick_ok = rng.sample(ok, 1); pick_bad = rng.sample(bad, 3)
    items = pick_ok + pick_bad
    rng.shuffle(items)
    opts = [graph_svg(n, e) for n, e, _ in items]
    ans = next(i for i, (n, e, oc) in enumerate(items) if oc in (0, 2))
    expl = ("【一笔画】能一笔画成的图形，奇点（从该点引出的线条数为奇数的点）个数只能是0个或2个。"
            "逐项数奇点：正确选项的奇点为0个或2个，可以一笔画；其余三个图形各有4个奇点，无论从哪点起笔都画不成一笔，排除。")
    return {"prompt": "下列图形中，可以一笔画成（不重复地连续画出）的是（　）。", "fig": None,
            "options": opts, "answer": ans, "explanation": expl, "diff": diff, "__sub": "一笔画"}

# ---------------- 图推3：数面（封闭区域） ----------------
def gen_faces(rng, diff):
    n_seg = rng.randint(2, 4) if diff >= 2 else 1
    # 三角形内部从顶点引 n_seg 条线 → n_seg+1 个面
    apex = (60, 18); bl = (18, 100); br = (102, 100)
    inner = []
    for i in range(n_seg):
        x = 30 + (90 - 30) * i / max(1, n_seg - 1) if n_seg > 1 else 60
        inner.append(line_svg(apex[0], apex[1], x, 100))
    fig = svg_wrap(poly_svg([apex, br, bl]) + "".join(inner))
    faces = n_seg + 1
    correct = str(faces)
    ds = set()
    for d in (faces + 1, faces - 1, faces + 2, faces - 2, faces + 3):
        if d != faces and d > 0:
            ds.add(str(d))
        if len(ds) == 3:
            break
    opts = [correct] + list(ds)
    rng.shuffle(opts)
    ans = opts.index(correct)
    expl = (f"【数面】封闭区域（面）的个数＝内部线段数＋1。题干三角形内部从同一顶点引出{n_seg}条线，"
            f"把三角形分成{n_seg}＋1＝{faces}个封闭区域。其余选项多数了或少数了，排除。")
    return {"prompt": "题干图形中共有几个封闭区域（面）？", "fig": fig,
            "options": opts, "answer": ans, "explanation": expl, "diff": diff, "__sub": "数面"}

# ---------------- 图推4：去同存异 ----------------
ELEMS = ["c", "s", "t", "d", "p"]  # 圆/方/三角/菱形/五角星
def elem_svg(kind, cx, cy, r=13, color="#1a1a1a"):
    import math
    if kind == "c":
        return circle_svg(cx, cy, r, fill=color)
    if kind == "s":
        return f'<rect x="{cx-r}" y="{cy-r}" width="{2*r}" height="{2*r}" fill="{color}"/>'
    if kind == "t":
        p = f"{cx},{cy-r} {cx+r},{cy+r} {cx-r},{cy+r}"
        return f'<polygon points="{p}" fill="{color}"/>'
    if kind == "d":
        p = f"{cx},{cy-r} {cx+r},{cy} {cx},{cy+r} {cx-r},{cy}"
        return f'<polygon points="{p}" fill="{color}"/>'
    if kind == "p":
        pts = []
        for i in range(10):
            a = math.radians(-90 + i * 36)
            rr = r if i % 2 == 0 else r * 0.45
            pts.append(f"{cx+rr*math.cos(a):.2f},{cy+rr*math.sin(a):.2f}")
        return f'<polygon points="{" ".join(pts)}" fill="{color}"/>'

def slot_svg(elems, w=120, h=120):
    pos = [(35, 40), (85, 40), (35, 88), (85, 88)]
    parts = []
    for i, k in enumerate(elems):
        parts.append(elem_svg(k, pos[i][0], pos[i][1]))
    return svg_wrap("".join(parts), w, h)

def _cell_elems(elems, x0, y0, cell):
    """在一个 cell×cell 格子内画 1-4 个元素，返回 SVG 片段列表（不嵌套 svg）。"""
    cx = x0 + cell / 2
    cy = y0 + cell / 2
    if len(elems) == 0:
        return []
    if len(elems) == 1:
        return [elem_svg(elems[0], cx, cy, r=14)]
    if len(elems) == 2:
        return [elem_svg(elems[0], cx - 15, cy, r=11), elem_svg(elems[1], cx + 15, cy, r=11)]
    if len(elems) == 3:
        return [elem_svg(elems[0], cx - 16, cy, r=10), elem_svg(elems[1], cx + 16, cy, r=10),
                elem_svg(elems[2], cx, cy - 17, r=10)]
    return [elem_svg(elems[0], cx - 14, cy - 14, r=9), elem_svg(elems[1], cx + 14, cy - 14, r=9),
            elem_svg(elems[2], cx - 14, cy + 14, r=9), elem_svg(elems[3], cx + 14, cy + 14, r=9)]

def _panel_body(ox, oy, slots, cell):
    """在 (ox,oy) 处画一个带完整网格线的 2×2 面板，返回片段列表。"""
    size = cell * 2 + 2
    pos = [(1, 1), (cell + 1, 1), (1, cell + 1), (cell + 1, cell + 1)]
    # 先画白色底板，再画元素，最后画网格线，保证元素不被遮挡
    parts = [f'<rect x="{ox + 0.5}" y="{oy + 0.5}" width="{size - 1}" height="{size - 1}" fill="white" stroke="none"/>']
    for i, s in enumerate(slots):
        parts += _cell_elems(s, ox + pos[i][0], oy + pos[i][1], cell)
    parts.append(f'<rect x="{ox + 0.5}" y="{oy + 0.5}" width="{size - 1}" height="{size - 1}" fill="none" stroke="#555" stroke-width="1.2"/>')
    parts.append(f'<line x1="{ox + cell + 1}" y1="{oy + 1}" x2="{ox + cell + 1}" y2="{oy + size - 1}" stroke="#555" stroke-width="1.2"/>')
    parts.append(f'<line x1="{ox + 1}" y1="{oy + cell + 1}" x2="{ox + size - 1}" y2="{oy + cell + 1}" stroke="#555" stroke-width="1.2"/>')
    return parts

def panel_svg(slots, w=200):
    """单个 2×2 面板（用于选项）：完整边框+十字网格线，元素不越格。"""
    cell = 88
    size = cell * 2 + 2
    parts = _panel_body(0, 0, slots, cell)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="100%" style="max-width:132px;height:auto">'
            + "".join(parts) + '</svg>')

def duo_panel_svg(pa, pb):
    """题干用：图一、图二两个 2×2 面板并排，右侧大问号，整体一张 SVG。"""
    cell = 88
    size = cell * 2 + 2
    label_h = 22
    gap = 30
    qw = 44
    W = size + gap + size + qw
    H = label_h + size
    parts = []
    parts.append(f'<text x="{size / 2}" y="15" text-anchor="middle" font-size="13" fill="#8A8378">图一</text>')
    parts.append(f'<text x="{size + gap + size / 2}" y="15" text-anchor="middle" font-size="13" fill="#8A8378">图二</text>')
    parts += _panel_body(0, label_h, pa, cell)
    parts += _panel_body(size + gap, label_h, pb, cell)
    parts.append(f'<text x="{size + gap + size + qw / 2}" y="{label_h + size / 2 + 11}" text-anchor="middle" font-size="34" font-weight="800" fill="#B02A2A">？</text>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="100%" style="max-width:300px;height:auto">'
            + "".join(parts) + '</svg>')

def gen_xor(rng, diff):
    n = 4
    a = [set(rng.sample(ELEMS, rng.randint(1, 3))) for _ in range(n)]
    b = []
    for s in a:
        keep = set(rng.sample(list(s), k=min(len(s), rng.randint(0, len(s)))))
        add = set(rng.sample(ELEMS, rng.randint(0, 2)))
        merged = keep | add
        if len(merged) > 4:
            merged = set(list(merged)[:4])
        b.append(merged)
    res = [a[i] ^ b[i] for i in range(n)]
    if any(len(r) == 0 for r in res):
        return None
    union = [a[i] | b[i] for i in range(n)]
    inter = [a[i] & b[i] for i in range(n)]
    onlya = [a[i] - b[i] for i in range(n)]
    def render(slots):
        return panel_svg([sorted(s) for s in slots])
    opts = [render(res), render(union), render(inter), render(onlya)]
    seen = []
    for o in opts:
        if o in seen:
            return None
        seen.append(o)
    expl = ("【去同存异】逐槽位比对图一与图二：相同位置上相同的元素叠加后消去，只保留仅出现一次的元素，"
            "即「异或」规律。正确选项每个槽位都只保留两图中不同的元素；其余选项分别是并集（相同元素没消去）、"
            "交集（只留相同）或只取图一，均不符合去同存异，排除。")
    fig = duo_panel_svg([sorted(s) for s in a], [sorted(s) for s in b])
    return {"prompt": "图一与图二按「去同存异」叠加（相同元素消去、不同元素保留），问号处应得到什么图形？", "fig": fig,
            "options": opts, "answer": 0, "explanation": expl, "diff": diff, "__sub": "去同存异"}

# ---------------- 图推5：对称轴方向 ----------------
def gen_sym(rng, diff):
    # 题干：竖直对称轴图形（等腰三角形朝上，尺寸随机变化避免跨省重复）
    top = rng.choice([18, 22, 26, 30])
    half = rng.choice([30, 36, 42])
    base_y = rng.choice([92, 96, 100])
    stem = [(60, top), (60 + half, base_y), (60 - half, base_y)]
    fig = svg_wrap(poly_svg(stem))
    shapes = {
        "v": poly_svg(stem),                                                 # 竖轴
        "h": poly_svg([(22, 60), (96, 24), (96, 96)]),                       # 横轴
        "d": poly_svg([(30, 30), (90, 30), (90, 90)]),                       # 斜轴(对角)
        "n": poly_svg([(24, 24), (96, 24), (60, 60), (96, 96), (24, 96)]),   # 无轴(中心对称)
    }
    keys = ["v", "h", "d", "n"]
    rng.shuffle(keys)
    opts = [svg_wrap(shapes[k]) for k in keys]
    ans = keys.index("v")
    expl = ("【对称轴】题干等腰三角形是轴对称图形，对称轴竖直（上下方向）。逐项判断：正确选项同为竖直对称轴；"
            "其余选项对称轴分别为水平方向、倾斜方向，或只是中心对称图形没有对称轴，方向与题干不一致，排除。")
    return {"prompt": "题干图形的对称轴方向，与下列哪个图形相同？", "fig": fig,
            "options": opts, "answer": ans, "explanation": expl, "diff": diff, "__sub": "对称性"}

def gen_tuitui(rng, kind, diff):
    f = {"rotate": gen_rotate, "onestroke": gen_onestroke, "faces": gen_faces, "xor": gen_xor, "sym": gen_sym}[kind]
    for _ in range(8):
        q = f(rng, diff)
        if q:
            if kind != "sym":
                # 选项洗牌：打散正确项位置，避免答案分布偏斜
                # （rotate/xor/onestroke 解析不含「A项/B项」等字母引用，洗牌不会造成解析错位）
                perm = [0, 1, 2, 3]
                rng.shuffle(perm)
                q["options"] = [q["options"][p] for p in perm]
                q["answer"] = perm.index(q["answer"])
            return q
    return None

# ---------------- 数字推理（脚本验算） ----------------
def gen_shuzi(rng, diff):
    kind = rng.choice(["d2", "geo", "sq", "prime", "fib", "lin", "alt"])
    if kind == "d2":
        a0 = rng.randint(2, 9); d0 = rng.randint(1, 6); dd = rng.randint(1, 4)
        t = [a0]; d = d0
        for _ in range(5):
            t.append(t[-1] + d); d += dd
        desc = "做差：相邻两项之差构成公差为%d的等差数列" % dd
    elif kind == "geo":
        a0 = rng.randint(2, 5); r = rng.choice([2, 3])
        t = [a0 * (r ** i) for i in range(6)]
        desc = "后一项是前一项的%d倍（等比数列）" % r
    elif kind == "sq":
        c = rng.randint(-3, 5)
        t = [i * i + c for i in range(1, 7)]
        desc = f"各项为完全平方数{'+' + str(c) if c >= 0 else str(c)}"
    elif kind == "prime":
        primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]
        st = rng.randint(0, 4)
        t = primes[st:st + 6]
        desc = "各项为连续质数"
    elif kind == "fib":
        a, b = rng.randint(1, 5), rng.randint(2, 7)
        t = [a, b]
        for _ in range(4):
            t.append(t[-1] + t[-2])
        desc = "从第三项起，每一项等于前两项之和"
    elif kind == "lin":
        a0 = rng.randint(1, 6); k = rng.randint(2, 4); c = rng.randint(1, 6)
        t = [a0 + k * i for i in range(6)]
        desc = f"等差数列，公差为{k}"
    else:
        o1 = rng.randint(2, 6); d1 = rng.randint(1, 4)
        o2 = rng.randint(20, 40); d2 = rng.randint(2, 6)
        t = []
        for i in range(6):
            t.append(o1 + d1 * i if i % 2 == 0 else o2 + d2 * (i // 2))
        desc = "奇数项、偶数项分别构成等差数列（间隔数列）"
    correct = t[5]
    ds = []
    for d in (correct - 3, correct - 2, correct - 1, correct + 1, correct + 2, correct + 3):
        if d != correct and d not in ds and d > 0:
            ds.append(d)
        if len(ds) == 3:
            break
    opts = [str(correct)] + [str(x) for x in ds]
    rng.shuffle(opts)
    ans = opts.index(str(correct))
    shown = "、".join(str(x) for x in t[:5])
    expl = f"【数字推理】{desc}。前五项为{shown}，按此规律下一项为{correct}。其余选项不满足该规律，排除。"
    return {"prompt": f"{shown}，（　）。问号处应填：", "options": opts, "answer": ans,
            "explanation": expl, "diff": diff, "__sub": "数字推理"}

# ---------------- 数学运算（脚本验算） ----------------
def mk_math(prompt, correct, ds, expl, diff, sub):
    seen = [str(correct)]
    opts = [str(correct)]
    for d in ds:
        if str(d) not in seen:
            seen.append(str(d)); opts.append(str(d))
        if len(opts) == 4:
            break
    while len(opts) < 4:
        d = str(correct) + str(len(opts) + 1)
        if d not in seen:
            seen.append(d); opts.append(d)
    _SHUF.shuffle(opts)
    ans = opts.index(str(correct))
    return {"prompt": prompt, "options": opts, "answer": ans, "explanation": expl, "diff": diff, "__sub": sub}

def gen_math(rng, kind, diff):
    if kind == "gongcheng":
        a = rng.choice([10, 12, 15, 20]); b = rng.choice([6, 8, 10, 12])
        if a == b: return None
        t = Fraction(a * b, a + b)
        ts = f"{t.numerator}/{t.denominator}" if t.denominator != 1 else str(t.numerator)
        ds = [f"{a*b//(a+b)+1}", f"{a+b}", f"{max(a,b)-min(a,b)}"]
        p = f"一项工程，甲队单独做{a}天完成，乙队单独做{b}天完成。两队合作，多少天完成？"
        e = (f"【工程·赋值法】把工程总量赋为{a}和{b}的公倍数{a*b}，则甲效率{a*b}÷{a}={a//__gcd(a,a*b) if False else a}、乙效率{a*b}÷{b}，"
             f"合作时间＝{a*b}÷({a}+{b})={ts}天。给天数就赋总量，别列方程硬算。")
        return mk_math(p, ts, ds, e, diff, "工程问题")
    if kind == "xiangyu":
        s = rng.choice([30, 36, 45, 60]); v1 = rng.choice([4, 5, 6]); v2 = rng.choice([8, 10, 12])
        t = Fraction(s, v1 + v2)
        ts = f"{t.numerator}/{t.denominator}" if t.denominator != 1 else str(t.numerator)
        p = f"甲、乙两人相距{s}公里，同时相向出发，甲每小时走{v1}公里，乙每小时走{v2}公里，几小时后相遇？"
        ds = [s // (v2 - v1) if v2 > v1 else s, s // v2, s // v1]
        e = f"【行程·相遇】相遇时间＝路程和÷速度和＝{s}÷({v1}+{v2})={ts}小时。相遇用加，追及用减。"
        return mk_math(p, ts, ds, e, diff, "行程问题")
    if kind == "lirun":
        c = rng.choice([100, 200, 250]); zhe = rng.choice([8, 9]); zhuan = rng.choice([20, 25, 50])
        price = Fraction(c * (100 + zhuan), zhe * 10)
        r = Fraction(price, c)
        rs = f"{r.numerator}/{r.denominator}" if r.denominator != 1 else str(r.numerator)
        p = f"某商品成本{c}元，按定价打{zhe}折出售仍能盈利{zhuan}%。定价是成本的多少倍？"
        ds = [rs, "1.2", "1.6", "2"]
        e = (f"【经济利润】利润率的分母是成本。售价＝成本×(1+{zhuan}%)＝{c}×{Fraction(100+zhuan,100)}元；"
             f"打{zhe}折即售价＝定价×{Fraction(zhe*10,100)}，所以定价＝售价÷{Fraction(zhe*10,100)}，"
             f"定价÷成本＝{rs}倍。")
        return mk_math(p, rs, ds, e, diff, "经济利润")
    if kind == "rongchi":
        total = rng.choice([50, 60, 80]); A = total - rng.randint(5, 15); B = total - rng.randint(5, 15)
        both = rng.randint(5, min(A, B) - 5)
        neither = total - (A + B - both)
        if neither < 0: return None
        p = f"某班共{total}人，喜欢数学的{A}人，喜欢语文的{B}人，两科都喜欢的{both}人，两科都不喜欢的有多少人？"
        ds = [total - A - B, A + B - both, total - both]
        e = f"【容斥】至少喜欢一科＝{A}+{B}−{both}＝{A+B-both}人，都不喜欢＝{total}−{A+B-both}＝{neither}人。两集合公式：A+B−都，再用总数减它。"
        return mk_math(p, str(neither), ds, e, diff, "容斥问题")
    if kind == "nianling":
        s = rng.choice([40, 50, 60, 70, 80]); k = rng.choice([3, 5, 8, 10]); bei = rng.choice([2, 3])
        fu = Fraction(bei * (s + 2 * k), bei + 1) - k
        if fu.denominator != 1: return None
        fu = int(fu); zi = s - fu
        if zi <= 0 or fu <= zi: return None
        p = f"今年父子年龄之和为{s}岁，{k}年后父亲年龄是儿子的{bei}倍，今年父亲多少岁？"
        ds = [fu + 5, zi, s - 10]
        e = f"【年龄】{k}年后两人共{s+2*k}岁，父亲占{bei}份、儿子占1份，父亲那时{bei*(s+2*k)//(bei+1)}岁，今年{fu}岁。年龄题把选项代回去验更快。"
        return mk_math(p, str(fu), ds, e, diff, "年龄问题")
    if kind == "zuibuli":
        n = rng.choice([3, 4, 5]); m = rng.choice([8, 10, 12, 15])
        if rng.random() < 0.5:
            ans = n + 1
            p = f"抽屉里有{n}种颜色各{m}只的袜子混放在一起，黑暗中至少摸出几只，才能保证有2只袜子颜色相同？"
            ds = [n, n * 2, m]
            e = f"【最不利】想最倒霉的情况：每种颜色各摸出1只仍凑不成同色2只，共{n}只；再摸1只必然与其中某只同色，共{n+1}只。「保证」类先想最坏情况再加1。"
        else:
            ans = n * 3 + 1
            p = f"抽屉里有{n}种颜色各{m}只的袜子混放在一起，黑暗中至少摸出几只，才能保证配成同色的两双（4只同色）？"
            ds = [n + 1, n * 3, n * 2 + 1]
            e = f"【最不利】想最倒霉的情况：每种颜色各摸出3只仍凑不成同色4只，共{n}×3={n*3}只；再摸1只必然凑成同色4只，共{n*3+1}只。「保证」类先想最坏再加1。"
        return mk_math(p, str(ans), ds, e, diff, "最不利构造")
    if kind == "jige":
        x = rng.choice([5, 10, 15, 20, 25, 30])
        p = f"一个长方形的长增加{x}%，宽减少{x}%，面积比原来变化多少？"
        ans = f"减少{x*x/100:g}%"
        ds = ["不变", f"增加{x*x/100:g}%", f"减少{x}%"]
        e = f"【几何比例】面积变为(1+{x/100:g})×(1−{x/100:g})＝1−{x*x/100:g}，即减少{x*x/100:g}%。一增一减同幅度，面积必变小，减幅是幅度的平方。"
        return mk_math(p, ans, ds, e, diff, "几何问题")
    if kind == "niuchicao":
        _NIU = [
            ((10, 20, 15, 10), [25, 30, 15]),
            ((12, 20, 16, 10), [28, 18, 48, 13]),
            ((8, 20, 12, 10), [24, 14, 44, 12]),
            ((20, 10, 15, 20), [30, 20, 35, 15]),
            ((16, 12, 12, 20), [26, 16, 36, 11]),
            ((10, 15, 8, 20), [22, 12, 32, 7]),
            ((18, 12, 14, 18), [30, 18, 12, 42]),
            ((9, 16, 7, 20), [17, 9, 33, 5]),
            ((14, 12, 10, 18), [26, 14, 38]),
        ]
        (n1, t1, n2, t2), n3s = rng.choice(_NIU)
        n3 = rng.choice(n3s)
        grow = Fraction(n1 * t1 - n2 * t2, t1 - t2)
        init = n1 * t1 - grow * t1
        days = Fraction(init, n3 - grow)
        if grow <= 0 or init <= 0 or days.denominator != 1: return None
        p = f"一片牧场，{n1}头牛{t1}天吃完草，{n2}头牛{t2}天吃完。假设草每天均匀生长，{n3}头牛几天吃完？"
        ds = [int(days) + 2, int(days) - 1, int(days) + 5]
        e = (f"【牛吃草】草每天生长＝({n1}×{t1}−{n2}×{t2})÷({t1}−{t2})＝{grow}份；原有草＝{n1}×{t1}−{grow}×{t1}＝{init}份。"
             f"{n3}头牛每天净吃{n3}−{grow}={n3-grow}份，{init}÷{n3-grow}={int(days)}天。两步：先求生长速度，再求原有草量。")
        return mk_math(p, str(int(days)), ds, e, diff, "牛吃草")
    if kind == "nongdu":
        v = rng.choice([100, 200]); c1 = rng.choice([20, 30]); c2 = rng.choice([40, 50]); add = rng.choice([20, 50])
        salt = Fraction(v * c1, 100) + Fraction(add * c2, 100)
        tot = v + add
        r = Fraction(salt * 100, tot)
        rs = f"{r.numerator}/{r.denominator}%" if r.denominator != 1 else f"{r.numerator}%"
        p = f"{v}克{c1}%的盐水，加入{add}克{c2}%的盐水，混合后浓度是多少？"
        ds = [f"{c1+1}%", f"{(c1+c2)//2}%", f"{c2-2}%"]
        e = f"【浓度】盐＝{v}×{c1}%＋{add}×{c2}%＝{salt}克，总重{tot}克，浓度＝{salt}÷{tot}≈{rs}。浓度=盐÷总重，别把浓度直接相加。"
        return mk_math(p, rs, ds, e, diff, "浓度问题")
    if kind == "gailv":
        n = rng.choice([5, 6, 8]); k = rng.choice([2, 3])
        box = rng.choice(["袋", "盒", "箱"])
        from math import comb
        total = comb(n, k)
        p = f"{box}中有{n}个不同的小球，任取{k}个，恰好含有指定的某1个球的取法有多少种？"
        ans = comb(n - 1, k - 1)
        ds = [comb(n - 1, k), total, comb(n - 1, k - 2)]
        e = f"【排列组合】指定球必取，再从剩下{n-1}个里取{k-1}个：C({n-1},{k-1})={ans}种。总取法C({n},{k})={total}种作分母可求概率。"
        return mk_math(p, str(ans), ds, e, diff, "排列组合与概率")
    return None

def __gcd(a, b):
    while b:
        a, b = b, a % b
    return a

# ---------------- 科学推理（上海，脚本验算） ----------------
def gen_science(rng, kind, diff):
    if kind == "sudu":
        v = rng.choice([54, 72, 90])  # km/h
        ms = Fraction(v, 36) * 10
        t = rng.choice([3, 5, 8])
        s = ms * t
        p = f"一辆汽车以{v}千米/小时的速度匀速行驶{t}分钟，通过的路程是多少？"
        ans = f"{int(s) if s.denominator==1 else float(s)}米"
        ans = f"{int(s)}米" if s.denominator == 1 else f"{float(s):g}米"
        ds = [f"{int(v*t/6)}米", f"{int(v*t)}米", f"{int(ms)}米"]
        e = f"【速度】{v}千米/小时＝{v}÷3.6＝{float(ms):g}米/秒；{t}分钟通过{float(ms):g}×{t}×60？——注意单位：{t}分钟＝{t*60}秒，路程＝{float(ms):g}米/秒×{t*60}秒＝{float(s*60):g}米？"
        # 重新设计，避免混乱：直接用 秒
        tsec = rng.choice([30, 60])
        s2 = ms * Fraction(tsec, 60) * 60 / 60  # ms * tsec 秒
        s2 = ms * tsec / 60 * 60
        return None
    return None

def gen_science2(rng, kind, diff):
    if kind == "sudu":
        v = rng.choice([36, 54, 72])   # km/h
        ms = v / 3.6
        t = rng.choice([10, 20, 30])   # 秒
        s = ms * t
        p = f"一辆汽车以{v}千米/小时的速度匀速行驶{t}秒，通过的路程约为多少米？"
        ans = round(s)
        ds = [round(v * t), round(s / 2), round(ms)]
        e = f"【速度单位换算】{v}千米/小时＝{v}÷3.6＝{ms:g}米/秒；路程＝速度×时间＝{ms:g}×{t}≈{ans}米。先统一成米/秒再乘时间。"
        return mk_math(p, str(ans), ds, e, diff, "科学推理·运动")
    if kind == "midu":
        m = rng.choice([54, 108, 270]); V = rng.choice([20, 30, 50])
        rho = m / V
        if rho not in (0.9, 1.8, 2.7, 5.4, 2.7): pass
        p = f"某金属块质量{m}克、体积{V}立方厘米，它的密度是多少克/立方厘米？"
        ans = round(rho, 2)
        ds = [round(m * V, 2), round(V / m, 3), round(rho / 2, 2)]
        e = f"【密度】密度＝质量÷体积＝{m}÷{V}＝{ans}克/立方厘米。同种物质密度不变，与质量体积大小无关。"
        return mk_math(p, str(ans), ds, e, diff, "科学推理·密度")
    if kind == "yali":
        rho = 1000; h = rng.choice([5, 10, 20])
        p_at = rho * 10 * h / 1000  # kPa
        p = f"水池中水深{h}米处的水产生的压强是多少千帕？（g取10牛/千克，水的密度1.0×10³千克/立方米）"
        ans = round(p_at)
        ds = [round(p_at / 2), round(p_at * 2), round(h * 10)]
        e = f"【液体压强】p＝ρgh＝1.0×10³×10×{h}＝{rho*h}帕＝{ans}千帕。液体压强只看深度，与容器形状无关。"
        return mk_math(p, str(ans), ds, e, diff, "科学推理·压强")
    if kind == "oumu":
        U = rng.choice([6, 12, 24]); R = rng.choice([4, 6, 12])
        I = U / R
        P = U * I
        p = f"电阻R={R}欧两端电压为{U}伏，通过它的电流是多少安？"
        ans = round(I, 2)
        ds = [round(U * R, 2), round(R / U, 3), round(I / 2, 2)]
        e = f"【欧姆定律】I＝U÷R＝{U}÷{R}＝{ans}安。此时电功率P＝UI＝{U}×{ans}＝{round(P,2)}瓦。"
        return mk_math(p, str(ans), ds, e, diff, "科学推理·电路")
    if kind == "gonglv":
        W = rng.choice([1200, 2400, 3600]); t = rng.choice([10, 20, 60])
        P = W / t
        p = f"起重机{t}秒内把货物匀速吊起，做功{W}焦，它的功率是多少瓦？"
        ans = round(P)
        ds = [round(W * t), round(P / 2), round(W / t / 2)]
        e = f"【功率】P＝W÷t＝{W}÷{t}＝{ans}瓦。功率表示做功快慢，不是做功多少。"
        return mk_math(p, str(ans), ds, e, diff, "科学推理·功和能")
    return None
