# -*- coding: utf-8 -*-
"""常识判断板块校准——锚点：初出茅庐=课本级常识一眼可辨（经典定义/著名出处）；渐入佳境=需记忆辨析或易混点单层；登峰造极=易混点密集/精确数字年份记忆/情境反推。"""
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

SUB_BASE = {'人文历史': 58, '法律': 55, '法律常识': 55, '科技': 58, '科技常识': 58,
            '政治理论': 60, '时政': 55, '经济常识': 55, '地理国情': 55, '公文写作': 60,
            '党史党建': 55, '道德素养': 70, '计算机基础': 65, '常识判断': 55, '其他': 55, '': 55}

EASY = [
    (r'常识|基本概念|众所周知|课本|经典', 10, '课本级常识'),
    (r'指的是|即|就是|定义为', 6, '定义直接给'),
]
HARD = [
    (r'易混|混淆|容易误选|易误选|干扰项|陷阱|易错|易混淆', 8, '易混点/陷阱'),
    (r'注意区分|辨析|区别于', 6, '需辨析'),
    (r'第一次|第二次|第三届|第几|最早|最晚|首次', 5, '精确记忆点'),
]

def judge(q):
    sub = q.get('__sub', '') or ''
    prompt = q.get('prompt', '') or ''
    expl = q.get('explanation', '') or ''
    base = SUB_BASE.get(sub, 55)
    adj = 0; ez = []; hd = []
    for pat, w, tag in EASY:
        if re.search(pat, expl): adj += w; ez.append(tag)
    for pat, w, tag in HARD:
        if re.search(pat, expl): adj -= w; hd.append(tag)
    el = len(expl)
    if el < 45 and not hd: adj += 8; ez.append('解析极简一句')
    elif el > 300: adj -= 6; hd.append('解析长而绕')
    # 题干问精确年份/数字/第几次 → 记忆负担
    if re.search(r'哪一年|多少年|第几次|几部|几项', prompt): adj -= 6; hd.append('精确数字记忆')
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
    files = [f for f in sorted(glob.glob('assets/qk-changshi-*.js')) if 'groups' not in f]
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
        # 易题信号齐全且无难题信号的1档题保持原档（初出茅庐从宽）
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
    print("常识判断总题数:", len(res), dict(acts))
    print("分布: 初出茅庐 %d→%d  渐入佳境 %d→%d  登峰造极 %d→%d" % (before[1], after[1], before[2], after[2], before[3], after[3]))
    dirs = collections.Counter((r['cur'], r['new']) for r in res if r['action'] == 'UPDATE')
    print('UPDATE方向分布:', dict(dirs))
    random = __import__('random'); random.seed(5)
    by_id = {q['id']: q for q in allq}
    for r in random.sample([r for r in res if r['action'] == 'UPDATE'], min(6, acts['UPDATE'])):
        q = by_id[r['id']]
        print(f"[{r['id']}] {q.get('__sub','')} {r['cur']}→{r['new']} est={r['est']} conf={r['conf']} | {q['prompt'][:40]}")
