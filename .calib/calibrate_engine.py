# -*- coding: utf-8 -*-
"""难度校准引擎——按站长「难度校准员」规格执行。
三档: 1=初出茅庐(≥75%) 2=渐入佳境(65-74%) 3=登峰造极(<65%)
只输出判定,不改文件;落库由调用方执行。
"""
import json, re

# ---------- 分板块锚点基线（预估正确率基线） ----------
SUB_BASELINE = {
    # 判断推理·类比推理
    '类比推理': 75,
    # 判断推理·定义判断
    '定义判断': 68,
    # 判断推理·逻辑判断
    '逻辑判断': 62,
    # 图形推理
    '图形推理': 58,
    '平面规律': 58,
    '立体图形': 50,
}

# 简单信号（提升正确率估计）
EASY_PAT = [
    (r'别称|同义|全同|同一事物的不同|简称', 18, '全同/别称关系直接'),
    (r'画圈图|秒杀', 15, '一步图解'),
    (r'三段论：所有M是P', 12, '基础三段论'),
    (r'构成要件为：①.*④', 8, '要件清晰直接匹配'),
    (r'矛盾命题|必有一真一假', 6, '单一矛盾关系'),
]
# 难信号（降低正确率估计）
HARD_PAT = [
    (r'一拖五|拖五|根据以下.*回答.{0,4}[2-9]题', 22, '一拖多综合'),
    (r'多重条件|嵌套|层层|连环', 15, '多重嵌套'),
    (r'非常规|创新|规律新|选不同组', 14, '非常规命题'),
    (r'陷阱|隐蔽|易混|干扰项与正确|数值接近', 12, '强干扰/陷阱'),
    (r'综合判断|交叉辨析', 12, '综合判断'),
    (r'需要?结合|联动|两个公式|分类分步', 8, '两步以上联动'),
    (r'逆命题|否定前件|无效推理', 6, '推理式辨析'),
]

def judge(q):
    """返回 (建议档位1/2/3, 置信度, 理由, 预估正确率)"""
    sub = q.get('__sub', '') or ''
    prompt = q.get('prompt', '') or ''
    expl = q.get('explanation', '') or ''
    opts = q.get('options', []) or []
    cur = q.get('diff', 0)

    text_all = prompt + ' ' + expl
    # 基线
    base = None
    for k, v in SUB_BASELINE.items():
        if k in sub:
            base = v
            break
    if base is None:
        base = 60  # 判断推理默认

    adj = 0
    reasons_easy, reasons_hard = [], []
    for pat, w, tag in EASY_PAT:
        if re.search(pat, text_all):
            adj += w; reasons_easy.append(tag)
    for pat, w, tag in HARD_PAT:
        if re.search(pat, text_all):
            adj -= w; reasons_hard.append(tag)

    # 解析长度信号（解析极短且无难词 → 简单；解析长且含多步 → 难）
    el = len(expl)
    if el < 55 and not reasons_hard:
        adj += 10; reasons_easy.append('解析极简一步得出')
    elif el > 220:
        adj -= 6; reasons_hard.append('解析多步展开')

    # 选项数量异常（>4 选项通常综合题）
    if len(opts) > 4:
        adj -= 8; reasons_hard.append('选项超常')

    est = max(5, min(95, base + adj))

    # 映射三档
    if est >= 75: new = 1
    elif est >= 65: new = 2
    else: new = 3

    # 置信度：信号一致且明确→高；基本一致→中；冲突→低
    if reasons_easy and not reasons_hard and abs(est - 60) > 12:
        conf = '高'
    elif reasons_hard and not reasons_easy:
        conf = '高' if est < 40 else '中'
    elif reasons_easy and reasons_hard:
        conf = '低'
    elif not reasons_easy and not reasons_hard:
        conf = '低'  # 无文本信号，无法可靠判定难度，保持原档待复核
    else:
        conf = '中'

    # 边界从宽/从严：45或75边界模糊时初出茅庐从宽、登峰造极从严
    if est in (74, 75, 76) and new != 1:
        new = 1 if est >= 74 else new
    if est in (64, 65, 66) and new == 3 and conf != '高':
        new = 2  # 登峰造极从严

    reason = '；'.join((reasons_easy + reasons_hard)[:2]) or '按子题型基线判定'
    return new, conf, reason, est

def run(questions):
    results = []
    for q in questions:
        new, conf, reason, est = judge(q)
        cur = q.get('diff', 0)
        if cur == 0:
            action = 'KEEP'; conf = '低'
        elif new != cur and conf in ('高', '中'):
            action = 'UPDATE'
        elif new != cur and conf == '低':
            action = 'REVIEW_KEEP'
        else:
            action = 'KEEP'
        results.append({
            'id': q.get('id'), 'module': q.get('module'),
            'sub': q.get('__sub', ''), 'cur': cur, 'new': new,
            'action': action, 'conf': conf, 'est': est, 'reason': reason,
        })
    return results

if __name__ == '__main__':
    import sys, glob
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
    files = sys.argv[1:] or sorted(glob.glob('assets/qk-panduan-*.js')) + sorted(glob.glob('assets/qk-tuitui-*.js'))
    allq = []
    for f in files:
        arr = parse_arr(open(f, encoding='utf-8').read()) or []
        allq.extend([q for q in arr if isinstance(q, dict)])
    res = run(allq)
    from collections import Counter
    acts = Counter(r['action'] for r in res)
    print(json.dumps({'total': len(res), 'actions': dict(acts)}, ensure_ascii=False))
    # 抽样
    import random
    random.seed(7)
    for r in random.sample([r for r in res if r['action']=='UPDATE'], min(5, acts.get('UPDATE',0))):
        print(r)
