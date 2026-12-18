# -*- coding: utf-8 -*-
"""数量关系板块校准——锚点：初出茅庐=单一公式直接套用1-2步；渐入佳境=分类分步/2公式联动/1隐含条件；登峰造极=多过程叠加/极值构造/不定方程/链条超3步。"""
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

SUB_BASE = {'鸡兔同笼': 74, '年龄问题': 70, '勾股定理': 68, '工程问题': 62, '浓度问题': 62,
            '行程问题': 58, '行程问题·流水': 56, '牛吃草问题': 55, '容斥原理·补集': 52,
            '排列组合概率': 48, '其他': 58}

EASY = [
    (r'秒杀', 12, '秒杀法一步得出'),
    (r'直接 (代入|套用|列式)|一步 (求|得|解)|公式[：=＝]', 12, '单公式直接套用'),
    (r'鸡兔同笼|假设法.{0,6}(即可|一步)', 8, '经典模型直接套'),
]
HARD = [
    (r'不定方程|整数解|最大值|最小值|极值|最值', 12, '极值/不定方程'),
    (r'分类讨论|分情况|情况讨论|第一种情况', 10, '分类分步'),
    (r'构造|设计方案|方案比较|统筹', 10, '构造/非常规路径'),
    (r'隐含|隐藏条件|暗含', 8, '隐含条件'),
    (r'第一步.{1,40}第二步.{1,40}(第三步|最后)|设.{1,15}则.{1,30}解得.{1,30}再', 8, '计算链条长'),
    (r'往返|折返|第二次|两次|再次|返回|掉头|多次', 6, '多过程叠加'),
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
    if el < 60 and not hd: adj += 10; ez.append('解析极简一步')
    elif el > 280: adj -= 6; hd.append('解析多步展开')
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
    files = sorted(glob.glob('assets/qk-shuliang-*.js'))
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
        # 初出茅庐从宽：1档题只有高置信度才允许升档，弱证据一律保持原档待复核
        if cur == 1 and action == 'UPDATE' and conf != '高':
            action = 'REVIEW_KEEP'
        # 登峰造极从严：升入3档同样只认高置信度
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
    print("数量关系总题数:", len(res), dict(acts))
    print("分布: 初出茅庐 %d→%d  渐入佳境 %d→%d  登峰造极 %d→%d" % (before[1], after[1], before[2], after[2], before[3], after[3]))
    random = __import__('random'); random.seed(9)
    by_id = {q['id']: q for q in allq}
    for r in random.sample([r for r in res if r['action'] == 'UPDATE'], min(5, acts['UPDATE'])):
        q = by_id[r['id']]
        print(f"[{r['id']}] {q.get('__sub','')} {r['cur']}→{r['new']} est={r['est']} conf={r['conf']} | {q['prompt'][:45]}")
