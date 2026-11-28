# -*- coding: utf-8 -*-
"""组装12月省考专区八省题库：生成+手写合并，逐题校验，输出 assets/sk-<code>.js"""
import random, json, sys, io
sys.path.insert(0, '/root/workspace/repo-yc/tools')
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
from skgen_core import gen_shuzi, gen_math, gen_science2, gen_tuitui
from skgen_written import W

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

def take(gen, n, **kw):
    out = []
    tries = 0
    while len(out) < n and tries < 400:
        tries += 1
        q = gen(rng, **kw)
        if q:
            if q.get("fig"):
                fk = q["fig"] + str(q["options"][0])
                if fk in SEEN_FIGS:
                    continue
                SEEN_FIGS.add(fk)
            out.append(q)
    if len(out) < n:
        print(f"  [warn] 只生成 {len(out)}/{n}")
    return out

def build():
    banks = {}
    # ---- 江苏 ----
    qs = []
    qs += take(gen_shuzi, 6, diff=2)
    qs += take(gen_tuitui, 2, kind="rotate", diff=2)
    qs += take(gen_tuitui, 2, kind="xor", diff=2)
    qs += take(gen_tuitui, 1, kind="onestroke", diff=3)
    qs += take(gen_tuitui, 1, kind="faces", diff=2)
    qs += take(gen_math, 1, kind="gongcheng", diff=2)
    qs += take(gen_math, 1, kind="xiangyu", diff=2)
    qs += take(gen_math, 1, kind="lirun", diff=3)
    qs += take(gen_math, 1, kind="rongchi", diff=2)
    qs += W["js"]
    banks["js"] = qs
    # ---- 上海 ----
    qs = []
    for k in ["sudu", "midu", "yali", "oumu", "gonglv"]:
        qs += take(gen_science2, 1, kind=k, diff=2)
    qs += take(gen_shuzi, 3, diff=2)
    qs += take(gen_math, 1, kind="nongdu", diff=2)
    qs += take(gen_math, 1, kind="gailv", diff=2)
    qs += take(gen_math, 1, kind="lirun", diff=3)
    qs += W["sh"]
    banks["sh"] = qs
    # ---- 北京 ----
    qs = []
    qs += take(gen_math, 1, kind="gongcheng", diff=2)
    qs += take(gen_math, 1, kind="xiangyu", diff=2)
    qs += take(gen_math, 1, kind="nianling", diff=2)
    qs += take(gen_math, 1, kind="rongchi", diff=2)
    qs += take(gen_tuitui, 1, kind="sym", diff=1)
    qs += take(gen_tuitui, 1, kind="onestroke", diff=2)
    qs += take(gen_tuitui, 1, kind="faces", diff=2)
    qs += W["bj"]
    banks["bj"] = qs
    # ---- 浙江 ----
    qs = []
    qs += take(gen_shuzi, 4, diff=3)
    for k in ["niuchicao", "zuibuli", "gailv", "jige", "nongdu", "nianling"]:
        qs += take(gen_math, 1, kind=k, diff=3)
    qs += take(gen_tuitui, 2, kind="rotate", diff=3)
    qs += take(gen_tuitui, 1, kind="xor", diff=3)
    qs += take(gen_tuitui, 1, kind="sym", diff=2)
    qs += W["zj"]
    banks["zj"] = qs
    # ---- 山东 ----
    qs = []
    for k in ["gongcheng", "xiangyu", "lirun", "rongchi", "nianling"]:
        qs += take(gen_math, 1, kind=k, diff=2)
    qs += W["sd"]
    banks["sd"] = qs
    # ---- 广东 ----
    qs = []
    for k in ["gongcheng", "xiangyu", "lirun", "nongdu", "zuibuli"]:
        qs += take(gen_math, 1, kind=k, diff=2)
    qs += take(gen_tuitui, 1, kind="rotate", diff=2)
    qs += take(gen_tuitui, 1, kind="onestroke", diff=2)
    qs += take(gen_tuitui, 1, kind="xor", diff=2)
    qs += W["gd"]
    banks["gd"] = qs
    # ---- 天津 ----
    qs = []
    qs += take(gen_shuzi, 4, diff=2)
    for k in ["gongcheng", "xiangyu", "nianling", "rongchi"]:
        qs += take(gen_math, 1, kind=k, diff=2)
    qs += take(gen_tuitui, 1, kind="rotate", diff=2)
    qs += take(gen_tuitui, 1, kind="faces", diff=2)
    qs += take(gen_tuitui, 1, kind="sym", diff=1)
    qs += W["tj"]
    banks["tj"] = qs
    # ---- 四川 ----
    qs = []
    for k in ["gongcheng", "xiangyu", "rongchi", "lirun"]:
        qs += take(gen_math, 1, kind=k, diff=2)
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
        key = q["prompt"][:15] + (q.get("fig", "") or "") + str(q["options"][0])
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
        # 分组
        groups = {}
        order = []
        for q in qs:
            g = q.get("__sub", "其他")
            if g not in groups:
                groups[g] = []
                order.append(g)
            item = {"prompt": q["prompt"], "options": q["options"], "answer": q["answer"],
                    "explanation": q["explanation"], "diff": q.get("diff", 2)}
            if q.get("fig"):
                item["fig"] = q["fig"]
            groups[g].append(item)
        data = {"name": PROV[code]["name"], "zhao": PROV[code]["zhao"], "date": PROV[code]["date"],
                "feat": PROV[code]["feat"],
                "groups": [{"name": g, "items": groups[g]} for g in order]}
        js = "window.SK_BANKS=window.SK_BANKS||{};window.SK_BANKS['" + code + "']=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";"
        path = f"/root/workspace/repo-yc/assets/sk-{code}.js"
        open(path, "w", encoding="utf-8").write(js)
        total += len(qs)
        print(f"OK {code} {PROV[code]['name']}: {len(qs)}题 -> assets/sk-{code}.js ({len(js)//1024}KB)")
    print(f"TOTAL {total}题")

if __name__ == "__main__":
    main()
