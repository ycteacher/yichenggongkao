# -*- coding: utf-8 -*-
"""政治理论板块校准——锚点：初出茅庐=党章/教材固定表述直接记忆；渐入佳境=限定词辨析或单层情景化；登峰造极=限定词替换陷阱/多层情景嵌套/易混表述密集。"""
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

SUB_BASE = {'马原': 55, '毛思想': 60, '中特': 60, '习思想': 58, '党史': 58,
            '党章党规': 60, '年度时政': 55, '四中全会·十五五': 55, '': 58}

EASY = [
    (r'党章总纲明确|党章明确|固定表述|标准表述|原文表述', 10, '固定表述直接记'),
    (r'精髓|最高理想|最终目标|根本宗旨|核心要义', 6, '高频考点原句'),
]
HARD = [
    (r'易错|易混|混淆|干扰项|陷阱|易误选', 8, '易混点/陷阱'),
    (r'不是|而非|而非是|区别于|注意区分', 6, '限定词辨析'),
    (r'第一步.{1,40}第二步|层层|递进', 6, '多层嵌套'),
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
        if re.search(pat, expl): adj -= w; hd.append(tag)
    # 情景化命题：名言/古语/诗词/事例引入
    quotes = len(re.findall(r'["「『][^"」』]{2,}["」』]', prompt))
    if quotes >= 2: adj -= 8; hd.append('多层情景嵌套')
    elif quotes == 1 and re.search(r'说明|体现|表明|蕴含', prompt): adj -= 5; hd.append('情景化命题')
    el = len(expl)
    if el < 50 and not hd: adj += 8; ez.append('解析极简一句')
    elif el > 300: adj -= 6; hd.append('解析长而绕')
    est = max(5, min(95, base + adj))
    if est >= 75: new = 1
    elif est >= 65: new = 2
    else: new = 3
    if ez and not hd and abs(est - 58) > 10: conf = '高'
    elif hd and not ez: conf = '高' if est < 38 else '中'
    elif ez and hd: conf = '低'
    elif not ez and not hd: conf = '低'
    else: conf = '中'
    if est in (74, 75, 76) and new != 1: new = 1
    if est in (64, 65, 66) and new == 3 and conf != '高': new = 2
    return new, conf, '；'.join((ez + hd)[:2]) or '信号不足', est, bool(ez), bool(hd)

def main():
    files = [f for f in sorted(glob.glob('assets/qk-zhengzhi-*.js')) if 'groups' not in f]
    allq = []
    for f in files:
        arr = parse_arr(open(f, encoding='utf-8').read()) or []
        allq.extend([q for q in arr if isinstance(q, dict)])
    res = []
    for q in allq:
        new, conf, reason, est, has_ez, has_hd = judge(q)
        cur = q.get('diff', 0)
        if cur == 0: action = 'KEEP'; conf = '低'
        elif new != cur and conf in ('高', '中'): action = 'UPDATE'
        elif new != cur: action = 'REVIEW_KEEP'
        else: action = 'KEEP'
        if cur == 1 and action == 'UPDATE' and conf != '高':
            action = 'REVIEW_KEEP'
        if cur == 1 and action == 'UPDATE' and has_ez and not has_hd:
            action = 'KEEP'
        if action == 'UPDATE' and new == 3 and conf != '高':
            action = 'REVIEW_KEEP'
        res.append({'id': q['id'], 'cur': cur, 'new': new, 'action': action, 'conf': conf, 'est': est, 'reason': reason})
    return allq, res

if __name__ == '__main__':
    allq, res = main()
    acts = collections.Counter(r['action'] for r in res)
    before = collections.Counter(q.get('diff', 0) for q in allq)
    after = collections.Counter()
    for r in res: after[r['new'] if r['action'] == 'UPDATE' else r['cur']] += 1
    print("政治理论总题数:", len(res), dict(acts))
    print("分布: 初出茅庐 %d→%d  渐入佳境 %d→%d  登峰造极 %d→%d" % (before[1], after[1], before[2], after[2], before[3], after[3]))
    dirs = collections.Counter((r['cur'], r['new']) for r in res if r['action'] == 'UPDATE')
    print('UPDATE方向分布:', dict(dirs))
    random = __import__('random'); random.seed(8)
    by_id = {q['id']: q for q in allq}
    for r in random.sample([r for r in res if r['action'] == 'UPDATE'], min(6, acts['UPDATE'])):
        q = by_id[r['id']]
        print(f"[{r['id']}] {q.get('__sub','')} {r['cur']}→{r['new']} est={r['est']} conf={r['conf']} | {q['prompt'][:40]}")
