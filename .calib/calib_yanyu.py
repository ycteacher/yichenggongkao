# -*- coding: utf-8 -*-
"""言语理解板块校准——锚点：初出茅庐=常见搭配一眼可辨/文段单一转折结论直白；渐入佳境=近义辨析需比较/双重转折或干扰项明显；登峰造极=生僻词辨析/多重转折嵌套/排序链条长/易错陷阱密集。"""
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

SUB_BASE = {'选词填空': 62, '逻辑填空': 58, '成语辨析': 52, '实词辨析': 60, '双空辨析': 50,
            '三空辨析': 42, '片段阅读': 62, '主旨概括': 62, '意图判断': 58, '态度观点': 60,
            '词句理解': 60, '标题填入': 62, '细节理解': 55, '语句排序': 45, '语句表达': 55,
            '语句衔接': 56, '语句填空': 56, '接语选择': 58, '言语理解': 58, '语音字形': 72,
            '主旨概括 ': 62, '': 58}

EASY = [
    (r'固定搭配|常见搭配|习惯搭配|常规搭配', 10, '固定搭配直接套'),
    (r'秒杀|一眼|显然|直接排除', 12, '信号词一眼可辨'),
    (r'首句|尾句.{0,8}(因此|所以|可见|即)', 8, '结论句位置直白'),
]
HARD = [
    (r'易误选|易错|迷惑|干扰项|陷阱|混淆', 8, '干扰项/陷阱'),
    (r'生僻|较少见|不常见', 8, '生僻词'),
    (r'双重否定|多重否定|否定之否定', 8, '多重否定'),
    (r'第一步.{1,40}第二步|先.{1,15}再.{1,15}最后|逻辑链条', 8, '结构链条长'),
]

def count_zhuanzhe(prompt):
    return len(re.findall(r'但是|然而|却|不过|其实|实际上|反而', prompt))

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
    zz = count_zhuanzhe(prompt)
    if zz >= 3: adj -= 12; hd.append('多重转折嵌套')
    elif zz == 2: adj -= 7; hd.append('双重转折')
    el = len(expl)
    if el < 50 and not hd: adj += 8; ez.append('解析极简')
    elif el > 300: adj -= 6; hd.append('解析长而绕')
    # 三空/多空题天然更难
    blanks = prompt.count('____')
    if blanks >= 3: adj -= 10; hd.append('三空以上')
    elif blanks == 2 and sub in ('选词填空', '逻辑填空'): adj -= 5; hd.append('双空')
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
    files = [f for f in sorted(glob.glob('assets/qk-yanyu-*.js')) if 'groups' not in f]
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
        # 初出茅庐从宽：1档题只有高置信度才允许升档
        if cur == 1 and action == 'UPDATE' and conf != '高':
            action = 'REVIEW_KEEP'
        # 登峰造极从严：升入3档只认高置信度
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
    print("言语理解总题数:", len(res), dict(acts))
    print("分布: 初出茅庐 %d→%d  渐入佳境 %d→%d  登峰造极 %d→%d" % (before[1], after[1], before[2], after[2], before[3], after[3]))
    dirs = collections.Counter((r['cur'], r['new']) for r in res if r['action'] == 'UPDATE')
    print('UPDATE方向分布:', dict(dirs))
    random = __import__('random'); random.seed(3)
    by_id = {q['id']: q for q in allq}
    for r in random.sample([r for r in res if r['action'] == 'UPDATE'], min(6, acts['UPDATE'])):
        q = by_id[r['id']]
        print(f"[{r['id']}] {q.get('__sub','')} {r['cur']}→{r['new']} est={r['est']} conf={r['conf']} | {q['prompt'][:40]}")
