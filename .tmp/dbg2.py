# -*- coding: utf-8 -*-
import time
from playwright.sync_api import sync_playwright

EXE = "/root/.cache/ms-playwright/chromium_headless_shell-1181/chrome-linux/headless_shell"
BASE = "http://localhost:8765/mtest-reg.html"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE)
    ctx = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: logs.append(f"[PAGEERROR] {e}"))
    page.goto(BASE, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(3500)
    page.evaluate("""() => { const m=document.getElementById('ycNoticeMask'); if(m) m.remove(); }""")
    # 插桩：包装 ycOpenAccount 记录调用
    page.evaluate("""() => {
      window.__calls = [];
      const orig = window.ycOpenAccount;
      window.ycOpenAccount = function(...a){ window.__calls.push('openAccount:' + (a[0]||'')); return orig.apply(this, a); };
      if (window.YCGuestCap && window.YCGuestCap.showLock) {
        const origLock = window.YCGuestCap.showLock;
        window.YCGuestCap.showLock = function(...a){ window.__calls.push('showLock:' + a[0]); return origLock.apply(this, a); };
      }
    }""")
    st = page.evaluate("""() => ({
      guestcap: typeof window.YCGuestCap,
      cap_qz: window.YCGuestCap ? window.YCGuestCap.caps.qz : null,
      over: window.YCGuestCap ? window.YCGuestCap.over('qz') : null,
      left: window.YCGuestCap ? window.YCGuestCap.left('qz') : null,
    })""")
    print("before click:", st)
    clicked = page.evaluate("""() => {
      const els = Array.from(document.querySelectorAll('div,button,a,li,span'));
      for (const el of els) {
        if (el.children.length > 3) continue;
        const t = (el.innerText || '').trim();
        if (t.startsWith('常识判断') && el.getClientRects().length > 0) {
          const r = el.getBoundingClientRect();
          if (r.width > 40 && r.height > 30) { el.click(); return t.slice(0, 30); }
        }
      }
      return null;
    }""")
    print("clicked:", clicked)
    for i in range(10):
        page.wait_for_timeout(500)
        snap = page.evaluate("""() => ({
          quiz: (() => { const sels=['[data-testid="quiz-exit"]','[data-testid="pick-exit"]','[data-testid="essay-exit"]','[data-testid="mixpick-exit"]','[data-testid="topic-exit"]']; for (const s of sels){ const el=document.querySelector(s); if(el&&el.getClientRects().length>0) return true; } return false; })(),
          panel: (() => { const c=document.getElementById('yc-acc-card'); return c&&c.getClientRects().length>0 ? (c.querySelector('h3')||{}).textContent : null; })(),
          calls: window.__calls,
        })""")
        print(f"t+{(i+1)*0.5:.1f}s", snap)
        if snap["panel"]: break
    print("---- console tail ----")
    for l in logs[-15:]: print(l)
    ctx.close(); browser.close()
