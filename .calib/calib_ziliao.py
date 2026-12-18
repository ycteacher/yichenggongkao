# -*- coding: utf-8 -*-
"""资料分析板块校准——按规格锚点：初出茅庐=单一数据直接查找/一步计算；渐入佳境=多步常规或1个陷阱；登峰造极=综合判断/长链条隐蔽陷阱。"""
import json, glob, re, collections

def parse_arr(txt):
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
            if depth == 0: return json.loads(txt[i:j+1])
    return None

SUB_BASE = {'简单计算': 80, '比重': 66, '倍数': 66, '基期与现期': 60, '增长率与增长量': 62, '增长量': 62, '其他': 55}

EASY = [
    (r'直接 (读|得|可|查)|即为|就是|一步 (计算|得出|求出)|直接代入', 14, '一步计算直接得出'),
    (r'比重[=＝]|增长率[=＝]|增长量[=＝]', 10, '单公式直接套用'),
]
HARD = [
    (r'(下列|以下).{0,8}(正确|错误|可以推出|能推出|说法)', 18, '综合判断题'),
    (r'陷阱|易错|注意.{0,4}(单位|时间)|当期.{0,4}(混淆|区分)|累计.{0,4}(与|和).{0,4}当期', 14, '隐蔽陷阱'),
    (r'第一步.{1,40}第二步|先.{1,20}再.{1,20}最后', 10, '多步计算链条'),
    (r'基期.{1,20}(计算|求).{1,20}(再|然后)|先求.{1,20}再求', 8, '两步以上联动'),
]

def judge(q):
    sub = q.get('__sub', '') or ''
    prompt = q.get('prompt', '') or ''
    expl = q.get('explanation', '') or ''
    base = SUB_BASE.get(sub, 58)
    adj = 0; ez = []; hd = []
    for pat, w, tag in EASY:
        if re.search(pat, expl): adj += w; ez.append(tag)
    for pat, w, tag in HARD:
        if re.search(pat, prompt + ' ' + expl): adj -= w; hd.append(tag)
    el = len(expl)
    if el < 55 and not hd: adj += 10; ez.append('解析极简一步')
    elif el > 260: adj -= 6; hd.append('解析多步展开')
    est = max(5, min(95, base + adj))
    if est >= 75: new = 1
    elif est >= 65: new = 2
    else: new = 3
    if ez and not hd and abs(est - 62) > 10: conf = '高'
    elif hd and not ez: conf = '高' if est < 40 else '中'
    elif ez and hd: conf = '低'
    elif not ez and not hd: conf = '低'
    else: conf = '中'
    if est in (74, 75, 76) and new != 1: new = 1
    if est in (64, 65, 66) and new == 3 and conf != '高': new = 2
    return new, conf, '；'.join((ez + hd)[:2]) or '信号不足', est

def main():
    files = [f for f in sorted(glob.glob('assets/qk-ziliao-*.js')) if 'groups' not in f]
    allq = []
    for f in files:
        arr = parse_arr(open(f, encoding='utf-8').read()) or []
        allq.extend([q for q in arr if isinstance(q, dict)])
    res = []
    for q in allq:
        new, conf, reason, est = judge(q)
        cur = q.get('diff', 0)
        if cur == 0: action = 'KEEP'; conf = '低'
        elif new != cur and conf in ('高', '中'): action = 'UPDATE'
        elif new != cur: action = 'REVIEW_KEEP'
        else: action = 'KEEP'
        res.append({'id': q['id'], 'cur': cur, 'new': new, 'action': action, 'conf': conf, 'est': est, 'reason': reason})
    return allq, res

if __name__ == '__main__':
    allq, res = main()
    acts = collections.Counter(r['action'] for r in res)
    before = collections.Counter(q.get('diff', 0) for q in allq)
    after = collections.Counter()
    for r in res: after[r['new'] if r['action'] == 'UPDATE' else r['cur']] += 1
    print("资料分析总题数:", len(res), dict(acts))
    print("分布: 初出茅庐 %d→%d  渐入佳境 %d→%d  登峰造极 %d→%d" % (before[1], after[1], before[2], after[2], before[3], after[3]))
    random = __import__('random'); random.seed(5)
    by_id = {q['id']: q for q in allq}
    for r in random.sample([r for r in res if r['action'] == 'UPDATE'], min(5, acts['UPDATE'])):
        q = by_id[r['id']]
        print(f"[{r['id']}] {q.get('__sub','')} {r['cur']}→{r['new']} est={r['est']} conf={r['conf']} | {q['prompt'][:45]}")
