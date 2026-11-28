# -*- coding: utf-8 -*-
"""组装12月省考专区八省题库：生成+手写合并，逐题校验，输出 assets/sk-<code>.js

【运行方式】PYTHONHASHSEED=0 python3 tools/gen_sk_banks.py
  （生成器内部有 set 迭代，不固定哈希种子会导致每次运行结果不同）

【图形题红线】本脚本一旦重新运行，全部图形推理题都会重新生成（RNG 流变化），
  上线前必须对新图推逐题 375px 移动端截图目检，严禁只跑脚本校验直接上线！
  2026-11-29 上线的 832 题版本采用「外科注入」：保留已目检的生成题原样，仅追加手写题，
  与本脚本重新生成的结果不同，属预期。"""
import random, json, sys, io
sys.path.insert(0, '/root/workspace/repo-yc/tools')
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
from skgen_core import gen_shuzi, gen_math, gen_science2, gen_tuitui
from skgen_written import W
try:
    from skgen_written2 import W2
    for _c, _qs in W2.items():
        W.setdefault(_c, []).extend(_qs)
except ImportError:
    pass
try:
    from skgen_written3 import W3
    for _c, _qs in W3.items():
        W.setdefault(_c, []).extend(_qs)
except ImportError:
    pass

rng = random.Random(20261206)

PROV = {
    "js": {"name": "江苏", "zhao": "招8149人", "date": "12月6日笔试", "feat": "公认高难度赛区：数字推理是保留特色题型，图形推理灵活多变，题量大、节奏快。"},
    "sh": {"name": "上海", "zhao": "招2066人", "date": "12月6日笔试", "feat": "题型自成一体：科学推理考物理、综合分析含不定项设计、文言文阅读，知识面要求极广。"},
    "bj": {"name": "北京", "zhao": "招3054人", "date": "12月6日笔试", "feat": "行测135题，常识板块25题占比高；申论聚焦超大城市治理，材料「京味儿」浓。"},
    "zj": {"name": "浙江", "zhao": "招4511人", "date": "12月6日笔试", "feat": "数量关系难度突出，整体偏「理科脑」，数字推理与数学运算是拉开分差的关键。"},
    "sd": {"name": "山东", "zhao": "招7398人", "date": "12月6日笔试", "feat": "申论分类分级（市级A类/县级B类/乡镇C类），行测数学运算与判断推理比重大。"},
    "gd": {"name": "广东", "zhao": "招10293人", "date": "12月6日笔试", "feat": "分县级卷和乡镇卷，题量适中、风格稳定；省情常识与数学运算是基本盘。"},
    "tj": {"name": "天津", "zhao": "招1515人", "date": "12月6日笔试", "feat": "题量相对友好、招录小而精，竞争比常年不低；数字推理与言语是提分点。"},
    "sc": {"name": "四川", "zhao": "招1.08万人", "date": "12月5-6日笔试", "feat": "四级联考+政法系统+选调多线并行，岗位覆盖面广；省情常识与判断推理是重点。"},
}

SEEN_FIGS = set()
SEEN_PROMPTS = set()

# 按行测考卷板块归组：__sub → (板块名, 板块排序)
_TUITUI_SUBS = {"旋转", "一笔画", "数面", "去同存异", "对称性"}
_MATH_SUBS = {"工程问题", "行程问题", "经济利润", "容斥问题", "年龄问题", "几何问题",
              "排列组合与概率", "最不利构造", "浓度问题", "牛吃草"}

def section_of(sub):
    if sub == "数字推理":
        return ("数量关系 · 数字推理", 30)
    if sub in _MATH_SUBS:
        return ("数量关系 · 数学运算", 31)
    if sub.startswith("科学推理"):
        return ("数理能力 · 科学推理", 40)
    if sub in _TUITUI_SUBS:
        return ("判断推理 · 图形推理", 50)
    if sub == "类比推理":
        return ("判断推理 · 类比推理", 51)
    if sub == "判断推理":
        return ("判断推理 · 逻辑判断", 52)
    if sub == "文言文阅读":
        return ("言语理解与表达 · 文言文", 11)
    if sub == "言语理解":
        return ("言语理解与表达", 10)
    if sub == "综合分析":
        return ("资料分析 · 综合分析", 61)
    if sub == "资料分析":
        return ("资料分析", 60)
    if sub == "常识判断":
        return ("常识判断", 0)
    return (sub, 90)

def take(gen, n, **kw):
    out = []
    tries = 0
    while len(out) < n and tries < 4000:
        tries += 1
        q = gen(rng, **kw)
        if q:
            if q.get("fig"):
                fk = q["fig"] + str(q["options"][0])
                if fk in SEEN_FIGS:
                    continue
            pk = q["prompt"][:20] + str(q["options"][0])
            if pk in SEEN_PROMPTS:
                continue
            if q.get("fig"):
                SEEN_FIGS.add(fk)
            SEEN_PROMPTS.add(pk)
            out.append(q)
    if len(out) < n:
        print(f"  [warn] {kw.get('kind', gen.__name__)} 只生成 {len(out)}/{n}")
    return out

MATH_KINDS = ["gongcheng", "xiangyu", "lirun", "rongchi", "nianling",
              "zuibuli", "jige", "niuchicao", "nongdu", "gailv"]
TUITUI_KINDS = ["rotate", "xor", "onestroke", "faces", "sym"]

def take_math(n_per, diff):
    """每种数学题型取 n_per 道（同知识点≤3道红线），diff 可为整数或列表"""
    out = []
    for k in MATH_KINDS:
        ds = diff if isinstance(diff, list) else [diff] * n_per
        for i in range(n_per):
            out += take(gen_math, 1, kind=k, diff=ds[i % len(ds)])
    return out

def take_tuitui(n_per, diff):
    out = []
    for k in TUITUI_KINDS:
        for _ in range(n_per):
            out += take(gen_tuitui, 1, kind=k, diff=diff)
    return out

def build():
    banks = {}
    # ---- 江苏：数字推理+图推特色，数学全题型 ----
    qs = []
    qs += take(gen_shuzi, 3, diff=2)
    qs += take_math(3, [1, 2, 3])
    qs += take_tuitui(1, 2) + take(gen_tuitui, 1, kind="rotate", diff=3)
    qs += W["js"]
    banks["js"] = qs
    # ---- 上海：科学推理特色 ----
    qs = []
    for k in ["sudu", "midu", "yali", "oumu", "gonglv"]:
        qs += take(gen_science2, 3, kind=k, diff=[1, 2, 3])
    qs += take(gen_shuzi, 3, diff=2)
    qs += take_math(1, 2)
    qs += W["sh"]
    banks["sh"] = qs
    # ---- 北京：常识言语大省，数学全题型 ----
    qs = []
    qs += take_math(3, [1, 2, 2])
    qs += take_tuitui(1, 2)
    qs += W["bj"]
    banks["bj"] = qs
    # ---- 浙江：数量难度突出 ----
    qs = []
    qs += take(gen_shuzi, 3, diff=3)
    qs += take_math(3, [2, 3, 3])
    qs += take_tuitui(1, 3)
    qs += W["zj"]
    banks["zj"] = qs
    # ---- 山东：数学运算与判断比重大 ----
    qs = []
    qs += take_math(3, [1, 2, 2])
    qs += W["sd"]
    banks["sd"] = qs
    # ---- 广东：数学运算是基本盘 ----
    qs = []
    qs += take_math(3, [1, 2, 2])
    qs += take_tuitui(1, 2)
    qs += W["gd"]
    banks["gd"] = qs
    # ---- 天津：数字推理+言语提分点 ----
    qs = []
    qs += take(gen_shuzi, 3, diff=2)
    qs += take_math(3, [1, 2, 2])
    qs += take_tuitui(1, 2)
    qs += W["tj"]
    banks["tj"] = qs
    # ---- 四川：判断推理重点 ----
    qs = []
    qs += take_math(3, [1, 2, 2])
    qs += W["sc"]
    banks["sc"] = qs
    return banks

def verify(code, qs):
    errs = []
    seen_prompt = set()
    for i, q in enumerate(qs):
        if len(q.get("options", [])) != 4:
            errs.append(f"{code}#{i} 选项数{len(q.get('options', []))}")
            continue
        if len(set(q["options"])) != 4:
            errs.append(f"{code}#{i} 选项重复")
        if not (isinstance(q.get("answer"), int) and 0 <= q["answer"] <= 3):
            errs.append(f"{code}#{i} 答案越界")
        if len(q.get("explanation", "")) < 15:
            errs.append(f"{code}#{i} 解析过短")
        if not q.get("prompt"):
            errs.append(f"{code}#{i} 题干为空")
        key = q["prompt"][:20] + (q.get("fig", "") or "") + str(q["options"][0])
        if key in seen_prompt:
            errs.append(f"{code}#{i} 题干重复: {key[:30]}")
        seen_prompt.add(key)
        for bad in ("押题", "命中率", "保过", "上岸", "灵光"):
            if bad in q["prompt"] + q["explanation"]:
                errs.append(f"{code}#{i} 违禁词: {bad}")
    return errs

def main():
    banks = build()
    total = 0
    for code, qs in banks.items():
        errs = verify(code, qs)
        if errs:
            print(f"[FAIL] {code}: " + "; ".join(errs[:5]))
            sys.exit(1)
        # 按考卷板块归组（板块按行测卷面顺序排列，板块内保持出题顺序）
        buckets = {}
        for q in qs:
            sub = q.get("__sub") or q.get("sub") or "其他"
            gname, gorder = section_of(sub)
            buckets.setdefault((gorder, gname), []).append(q)
        ordered = sorted(buckets.items(), key=lambda kv: kv[0][0])
        groups = [{"name": name, "items": items} for (_, name), items in ordered]
        data = {"name": PROV[code]["name"], "zhao": PROV[code]["zhao"], "date": PROV[code]["date"],
                "feat": PROV[code]["feat"], "groups": groups}
        js = "window.SK_BANKS=window.SK_BANKS||{};window.SK_BANKS['" + code + "']=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";"
        path = f"/root/workspace/repo-yc/assets/sk-{code}.js"
        open(path, "w", encoding="utf-8").write(js)
        total += len(qs)
        print(f"OK {code} {PROV[code]['name']}: {len(qs)}题 -> assets/sk-{code}.js ({len(js)//1024}KB)")
    print(f"TOTAL {total}题")

if __name__ == "__main__":
    main()
