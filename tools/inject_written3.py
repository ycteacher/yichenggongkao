# -*- coding: utf-8 -*-
"""外科注入：保留线上已目检的生成题（含全部图推）原样，把第三批手写题 W3 追加进八省题库。
不运行 gen_sk_banks.py（那会重新生成图推、触发重检红线）。

W2 修正逻辑（v2）：按题干精确匹配 W2 原始源题（answer=0、正确项在第一位），
校验线上选项集合与源选项集合一致后重建映射：
  - 答案 = 源正确项（源 options[src.answer]）在线上选项中的位置；
  - 解析 = 源解析按「源字母 -> 线上字母」整串重映射。
不依赖选项顺序，源文件事后被改过也能正确对齐。"""
import json, re, sys, io, os, glob

sys.path.insert(0, '/root/workspace/repo-yc/tools')
from skgen_written3 import W3
from gen_sk_banks import section_of  # 导入时 gen_sk_banks 会把 stdout 包装为 utf-8

CODES = ["js", "sh", "bj", "zj", "sd", "gd", "tj", "sc"]
BAD = ("押题", "命中率", "保过", "上岸", "灵光")
W2_SRC_DIR = "/root/workspace/.tmp/skexpansion"  # W2 原始源（answer=0，正确项在第一位）

def load_w2_sources():
    src = {}
    for path in sorted(glob.glob(os.path.join(W2_SRC_DIR, "written_*.json"))):
        for q in json.load(open(path, encoding="utf-8")):
            src[q["prompt"]] = q
    return src

def remap_letters(expl, table):
    # 「A、B、C三项」等字母串整体重映射
    return re.sub(r'[A-D](?:[、,][A-D])*(?:[三四两])?项',
                  lambda m: ''.join(table.get(ch, ch) for ch in m.group(0)),
                  expl)

def load_bank(code):
    txt = open(f"/root/workspace/repo-yc/assets/sk-{code}.js", encoding="utf-8").read()
    return json.loads(txt[txt.index('={"') + 1:].rstrip(';'))

def main():
    total = 0
    w2src = load_w2_sources()
    patched = ans_fixed = 0
    mismatches = []
    for code in CODES:
        data = load_bank(code)
        items = []
        for g in data["groups"]:
            items += g["items"]
        n_old = len(items)
        # ① 原地修正 W2 题（题干精确匹配 + 选项集合校验）
        for q in items:
            src = w2src.get(q["prompt"])
            if src is None:
                continue
            if sorted(src["options"]) != sorted(q["options"]):
                mismatches.append(f"{code}:{q['prompt'][:18]} 选项集合不一致，跳过")
                continue
            # 源选项 i 在线上选项中的位置
            pos = [q["options"].index(o) for o in src["options"]]
            new_answer = pos[src["answer"]]
            if q["answer"] != new_answer:
                q["answer"] = new_answer
                ans_fixed += 1
            table = {chr(65 + i): chr(65 + pos[i]) for i in range(4)}
            new_expl = remap_letters(src["explanation"], table)
            if q["explanation"] != new_expl:
                q["explanation"] = new_expl
                patched += 1
        # 与库内既有题查重（与 skzone_check 同口径：题干前15字+fig+首选项）
        seen = set()
        for q in items:
            seen.add(q["prompt"][:15] + (q.get("fig") or "") + str(q["options"][0]))
        errs = []
        for i, q in enumerate(W3[code]):
            key = q["prompt"][:15] + (q.get("fig") or "") + str(q["options"][0])
            if key in seen:
                errs.append(f"{i} 与库内重复")
            seen.add(key)
            if len(q["options"]) != 4 or len(set(q["options"])) != 4:
                errs.append(f"{i} 选项异常")
            if not (isinstance(q["answer"], int) and 0 <= q["answer"] <= 3):
                errs.append(f"{i} 答案越界")
            if len(q.get("explanation", "")) < 15:
                errs.append(f"{i} 解析过短")
            for bad in BAD:
                if bad in q["prompt"] + q["explanation"]:
                    errs.append(f"{i} 违禁词")
        if errs:
            print(f"[FAIL] {code}: " + "; ".join(errs[:8]))
            sys.exit(1)
        items += W3[code]
        # 重新按板块归组（板块按行测卷面顺序，板块内保持原顺序，新题追加在对应板块末尾）
        buckets = {}
        for q in items:
            sub = q.get("__sub") or q.get("sub") or "其他"
            gname, gorder = section_of(sub)
            buckets.setdefault((gorder, gname), []).append(q)
        ordered = sorted(buckets.items(), key=lambda kv: kv[0][0])
        data["groups"] = [{"name": name, "items": its} for (_, name), its in ordered]
        js = ("window.SK_BANKS=window.SK_BANKS||{};window.SK_BANKS['" + code + "']=" +
              json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";")
        open(f"/root/workspace/repo-yc/assets/sk-{code}.js", "w", encoding="utf-8").write(js)
        total += len(W3[code])
        print(f"OK {code}: {n_old} -> {len(items)}题 (+{len(W3[code])})")
    print(f"TOTAL 注入 {total}题，W2解析修正 {patched}题，答案修正 {ans_fixed}题")
    if mismatches:
        print(f"[WARN] 选项集合不一致跳过 {len(mismatches)} 题：")
        for m in mismatches:
            print("  -", m)

if __name__ == "__main__":
    main()
