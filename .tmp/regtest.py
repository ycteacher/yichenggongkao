# -*- coding: utf-8 -*-
"""index.html 强制注册 v2 本地验证：访客弹注册面板 / 已注册正常刷题 / ?reg=1 直达注册"""
import sys, time
from playwright.sync_api import sync_playwright

EXE = "/root/.cache/ms-playwright/chromium_headless_shell-1181/chrome-linux/headless_shell"
BASE = "http://localhost:8765/mtest-reg.html"
SHOTS = "/root/workspace/repo-yc/.tmp"

def close_overlays(page):
    # 群码公告遮罩：直接移除（不点按钮，避免写云端计数）
    page.evaluate("""() => { const m=document.getElementById('ycNoticeMask'); if(m) m.remove(); }""")
    # 欢迎弹层
    for bid in ["ycWlOk", "ycWlLater"]:
        try:
            el = page.query_selector("#" + bid)
            if el and el.is_visible():
                el.click(); time.sleep(0.4)
        except Exception: pass
    # 备考方向弹层：点「暂不设置，先逛逛」
    try:
        later = page.query_selector("#fLater")
        if later and later.is_visible():
            later.click(); time.sleep(0.4)
    except Exception: pass

def click_module(page, name="常识判断"):
    js = """(name) => {
      const els = Array.from(document.querySelectorAll('div,button,a,li,span'));
      for (const el of els) {
        if (el.children.length > 3) continue;
        const t = (el.innerText || '').trim();
        if (t.startsWith(name) && el.getClientRects().length > 0) {
          const r = el.getBoundingClientRect();
          if (r.width > 40 && r.height > 30) { el.click(); return t.slice(0, 20); }
        }
      }
      return null;
    }"""
    return page.evaluate(js, name)

def quiz_view_open(page):
    return page.evaluate("""() => {
      const sels=['[data-testid="quiz-exit"]','[data-testid="pick-exit"]','[data-testid="essay-exit"]','[data-testid="mixpick-exit"]','[data-testid="topic-exit"]'];
      for (const s of sels) { const el=document.querySelector(s); if (el && el.getClientRects().length>0) return true; }
      return false;
    }""")

def reg_panel(page):
    return page.evaluate("""() => {
      const c = document.getElementById('yc-acc-card');
      if (!c || c.getClientRects().length === 0) return null;
      const h = c.querySelector('h3');
      return h ? h.textContent.trim() : '(no h3)';
    }""")

def lock_visible(page):
    return page.evaluate("""() => {
      const t = document.getElementById('yc-guestcap-tt');
      if (!t) return false;
      const m = t.closest('div');
      return !!m && m.getClientRects().length > 0 && getComputedStyle(m).display !== 'none';
    }""")

def run():
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=EXE)

        # ---- 场景A：访客点模块卡 → 弹注册面板，不进做题 ----
        ctx = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
        page = ctx.new_page()
        page.goto(BASE, wait_until="domcontentloaded", timeout=30000)
        page.wait_for_timeout(3500)
        close_overlays(page)
        clicked = click_module(page)
        page.wait_for_timeout(2500)
        a_panel, a_quiz, a_lock = reg_panel(page), quiz_view_open(page), lock_visible(page)
        page.screenshot(path=f"{SHOTS}/guest_module.png")
        results.append(("A 访客点模块卡", f"点击={clicked} 注册面板={a_panel} 做题视图打开={a_quiz} 锁屏可见={a_lock}",
                         bool(clicked) and a_panel and "注册" in a_panel and not a_quiz))
        ctx.close()

        # ---- 场景B：已注册 → 正常进做题，无弹层 ----
        ctx2 = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
        ctx2.add_init_script("""() => {
          localStorage.setItem('yicheng-gk-account-v1', JSON.stringify({tail:'1234', ph:'13800001234', ts: Date.now(), nick:'测试'}));
        }""")
        page2 = ctx2.new_page()
        page2.goto(BASE, wait_until="domcontentloaded", timeout=30000)
        page2.wait_for_timeout(3500)
        close_overlays(page2)
        clicked2 = click_module(page2)
        page2.wait_for_timeout(2500)
        b_panel, b_quiz = reg_panel(page2), quiz_view_open(page2)
        page2.screenshot(path=f"{SHOTS}/reg_module.png")
        results.append(("B 已注册点模块卡", f"点击={clicked2} 注册面板={b_panel} 做题视图打开={b_quiz}",
                         bool(clicked2) and b_quiz and not b_panel))
        ctx2.close()

        # ---- 场景C：?reg=1 直达注册面板 ----
        ctx3 = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
        page3 = ctx3.new_page()
        page3.goto(BASE + "?reg=1", wait_until="domcontentloaded", timeout=30000)
        for _ in range(24):
            page3.wait_for_timeout(300)
            if reg_panel(page3): break
        c_panel = reg_panel(page3)
        page3.screenshot(path=f"{SHOTS}/reg_direct.png")
        results.append(("C ?reg=1 直达注册", f"注册面板={c_panel}", bool(c_panel) and "注册" in c_panel))
        ctx3.close()
        browser.close()

    print("\n===== 结果 =====")
    ok_all = True
    for name, detail, ok in results:
        ok_all = ok_all and ok
        print(f"[{'PASS' if ok else 'FAIL'}] {name}: {detail}")
    sys.exit(0 if ok_all else 1)

run()
