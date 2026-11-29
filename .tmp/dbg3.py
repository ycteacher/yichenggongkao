# -*- coding: utf-8 -*-
import time
from playwright.sync_api import sync_playwright

EXE = "/root/.cache/ms-playwright/chromium_headless_shell-1181/chrome-linux/headless_shell"
BASE = "http://localhost:8765/mtest-reg.html"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=EXE)
    ctx = browser.new_context(viewport={"width":390,"height":844}, ignore_https_errors=True)
    # 在页面脚本运行前包装 ycOpenAccount，记录所有调用
    ctx.add_init_script("""
      window.__calls = [];
      Object.defineProperty(window, '__origOpenAcc', {set: function(v){ this._oa = v; }, get: function(){ return this._oa; }});
      window.addEventListener('DOMContentLoaded', function(){
        if (typeof window.ycOpenAccount === 'function') {
          const orig = window.ycOpenAccount;
          window.ycOpenAccount = function(...a){ window.__calls.push('openAccount:' + (a[0]||'')); return orig.apply(this, a); };
        }
      });
    """)
    page = ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
    page.on("pageerror", lambda e: logs.append(f"[PAGEERROR] {e}"))
    page.goto(BASE + "?reg=1", wait_until="domcontentloaded", timeout=30000)
    for i in range(12):
        page.wait_for_timeout(500)
        snap = page.evaluate("""() => ({
          cap_qz: window.YCGuestCap ? window.YCGuestCap.caps.qz : null,
          panel: (() => { const c=document.getElementById('yc-acc-card'); return c&&c.getClientRects().length>0 ? (c.querySelector('h3')||{}).textContent : null; })(),
          calls: window.__calls,
        })""")
        print(f"t+{(i+1)*0.5:.1f}s", snap)
        if snap["panel"]: break
    print("---- console errors ----")
    for l in logs:
        if "error" in l.lower() and "CORS" not in l and "ERR_" not in l: print(l)
    page.screenshot(path="/root/workspace/repo-yc/.tmp/reg_direct2.png")
    ctx.close(); browser.close()
