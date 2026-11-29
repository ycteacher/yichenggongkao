# -*- coding: utf-8 -*-
"""场景B改进版：加载后注入账号（模拟已注册用户），验证不弹注册面板、正常进做题"""
import time
from playwright.sync_api import sync_playwright

EXE = "/root/.cache/ms-playwright/chromium_headless_shell-1181/chrome-linux/headless_shell"
BASE = "http://localhost:8765/mtest-reg.html"
SHOTS = "/root/workspace/repo-yc/.tmp"

def close_overlays(page):
    page.evaluate("""() => { const m=document.getElementById('ycNoticeMask'); if(m) m.remove(); }""")
    for bid in ["ycWlOk", "ycWlLater"]:
        try:
            el = page.query_selector("#" + bid)
            if el and el.is_visible(): el.click(); time.sleep(0.3)
        except Exception: pass
    try:
        later = page.query_selector("#fLater")
        if later and later.is_visible(): later.click(); time.sleep(0.3)
    except Exception: pass

def click_module(page, name="常识判断"):
    return page.evaluate("""(name) => {
      const els = Array.from(document.querySelectorAll('div,button,a,li,span'));
      for (const el of els) {
        if (el.children.length > 3) continue;
        const t = (el.innerText || '').trim();
        if (t.startsWith(name) && el.getClientRects().length > 0) {
          const r = el.getBoundingClientRect();
          if (r.width > 40 && r.height > 30) { el.click(); return true; }
        }
      }
      return false;
    }""", name)

def quiz_view_open(page):
    return page.evaluate("""() => {
      const sels=['[data-testid="quiz-exit"]','[data-testid="pick-exit"]','[data-testid="essay-exit"]','[data-testid="mixpick-exit"]','[data-testid="topic-exit"]'];
      for (const s of sels) { const el=document.querySelector(s); if (el && el.getClientRects().length>0) return true; }
      return false;
    }""")

def reg_panel(page):
    return page.evaluate("""() => {
      const c = document.getElementById('yc-acc-card');
      return !!(c && c.getClientRects().length > 0);
    }""")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE)
    ctx = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
    page = ctx.new_page()
    page.goto(BASE, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(3500)
    close_overlays(page)
    # 模拟已注册用户：直接写入账号（沙箱会清 init_script 注入的数据，故加载后写入并立即验证）
    page.evaluate("""() => {
      localStorage.setItem('yicheng-gk-account-v1', JSON.stringify({tail:'1234', ph:'13800001234', ts: 1700000000000, nick:'测试'}));
    }""")
    is_reg = page.evaluate("() => window.YCGuestCap.isReg()")
    clicked = click_module(page)
    page.wait_for_timeout(2500)
    b_panel, b_quiz = reg_panel(page), quiz_view_open(page)
    page.screenshot(path=f"{SHOTS}/reg_module2.png")
    print(f"[{'PASS' if (is_reg and clicked and b_quiz and not b_panel) else 'FAIL'}] B 已注册点模块卡: isReg={is_reg} 点击={clicked} 注册面板={b_panel} 做题视图打开={b_quiz}")
    ctx.close(); browser.close()
