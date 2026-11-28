# -*- coding: utf-8 -*-
"""合并子Agent手写题：校验→选项洗牌（解析字母重映射）→生成 tools/skgen_written2.py"""
import json, os, random, re, sys, io

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
SRC = "/root/workspace/.tmp/skexpansion"
CODES = ["js", "sh", "bj", "zj", "sd", "gd", "tj", "sc"]
PROV = {"js": "江苏", "sh": "上海", "bj": "北京", "zj": "浙江", "sd": "山东",
        "gd": "广东", "tj": "天津", "sc": "四川"}
SUBS = {"常识判断", "言语理解", "类比推理", "判断推理", "资料分析", "文言文阅读", "综合分析"}
BAD = ("押题", "命中率", "保过", "上岸", "灵光")
rng = random.Random(20261206)

def remap_letters(expl, perm):
    # 原字母 i(A=0..D=3) 洗牌后的新位置 = perm.index(i)
    # 「A、B、C项」等字母串整体重映射，避免只改最后一个字母
    table = {chr(65 + i): chr(65 + perm.index(i)) for i in range(4)}
    return re.sub(r'[A-D](?:[、,][A-D])*(?:[三四两])?项',
                  lambda m: ''.join(table.get(ch, ch) for ch in m.group(0)),
                  expl)

def check(code, q, idx):
    errs = []
    if q.get("sub") not in SUBS:
        errs.append(f"{idx} sub非法:{q.get('sub')}")
    if len(q.get("options", [])) != 4:
        errs.append(f"{idx} 选项数{len(q.get('options', []))}")
        return errs
    if len(set(q["options"])) != 4:
        errs.append(f"{idx} 选项重复")
    if q.get("answer") != 0:
        errs.append(f"{idx} answer!=0")
    if len(q.get("explanation", "")) < 40:
        errs.append(f"{idx} 解析过短")
    if not q.get("prompt"):
        errs.append(f"{idx} 题干为空")
    text = q.get("prompt", "") + q.get("explanation", "")
    for bad in BAD:
        if bad in text:
            errs.append(f"{idx} 违禁词:{bad}")
    return errs

def main():
    all_w = {}
    total = 0
    fail = False
    for code in CODES:
        path = os.path.join(SRC, f"written_{code}.json")
        if not os.path.exists(path):
            print(f"[MISS] {code}: {path} 不存在")
            fail = True
            continue
        qs = json.load(open(path, encoding="utf-8"))
        errs = []
        seen = set()
        out = []
        for i, q in enumerate(qs):
            errs += check(code, q, i)
            key = q["prompt"]
            if key in seen:
                errs.append(f"{i} 题干重复")
            seen.add(key)
            # 洗牌
            perm = list(range(4))
            rng.shuffle(perm)
            new_opts = [q["options"][perm.index(j)] for j in range(4)]
            # perm[i]=原索引i的新位置 → new_opts[pos] = old_opts[orig]
            inv = [0] * 4
            for pos, orig in enumerate(perm):
                inv[orig] = pos
            new_opts = [None] * 4
            for pos, orig in enumerate(perm):
                new_opts[pos] = q["options"][orig]
            new_answer = inv[0]
            expl = remap_letters(q["explanation"], perm)
            out.append({"sub": q["sub"], "prompt": q["prompt"], "options": new_opts,
                        "answer": new_answer, "explanation": expl})
        if errs:
            print(f"[FAIL] {code}: " + "; ".join(errs[:8]))
            fail = True
            continue
        all_w[code] = out
        total += len(out)
        from collections import Counter
        subs = Counter(q["sub"] for q in out)
        print(f"OK {code} {PROV[code]}: {len(out)}题 " + " ".join(f"{k}x{v}" for k, v in subs.items()))
    if fail:
        print("存在缺失或错误，未写出 skgen_written2.py")
        sys.exit(1)
    # 写 skgen_written2.py
    lines = ["# -*- coding: utf-8 -*-", '"""12月省考专区扩容手写题（由 merge_written.py 生成，选项已洗牌）"""', "", "W2 = {}"]
    for code in CODES:
        if code in all_w:
            lines.append(f'W2["{code}"] = ' + json.dumps(all_w[code], ensure_ascii=False, indent=1))
    open("/root/workspace/repo-yc/tools/skgen_written2.py", "w", encoding="utf-8").write("\n".join(lines) + "\n")
    print(f"TOTAL {total}题 -> tools/skgen_written2.py")

if __name__ == "__main__":
    main()
