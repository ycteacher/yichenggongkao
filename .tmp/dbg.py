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
    page.goto(BASE + "?reg=1", wait_until="domcontentloaded", timeout=30000)
    page.wait_for_timeout(6000)
    state = page.evaluate("""() => ({
        guestcap: typeof window.YCGuestCap !== 'undefined',
        isReg: window.YCGuestCap ? window.YCGuestCap.isReg() : null,
        openAcc: typeof window.ycOpenAccount,
        accCard: !!document.getElementById('yc-acc-card'),
        accOverlay: (() => { const o=document.querySelector('.yc-acc-ov,#yc-acc-ov'); return o?getComputedStyle(o).display:null; })(),
        watchAnswersRan: typeof window.watchAnswers,
    })""")
    print("STATE:", state)
    print("---- console ----")
    for l in logs[-30:]: print(l)
    # 手动调用 ycOpenAccount('reg') 看面板能否打开
    page.evaluate("() => { try { window.ycOpenAccount('reg'); } catch(e) { console.log('CALL ERR', e); } }")
    page.wait_for_timeout(1000)
    print("after manual call:", page.evaluate("""() => { const c=document.getElementById('yc-acc-card'); return c? {vis: c.getClientRects().length>0, h3: c.querySelector('h3')?.textContent} : null; }"""))
    ctx.close(); browser.close()
