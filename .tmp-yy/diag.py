from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, service_workers='block')
    pg = ctx.new_page()
    pg.goto("http://localhost:8977/index.html")
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));sessionStorage.setItem('ycgk.yiyuan.mute','1');}catch(e){}")
    pg.reload(); pg.wait_for_timeout(3000)
    print("onLine:", pg.evaluate("navigator.onLine"))
    print("idxState:", pg.evaluate("window.__ycIdxState || 'unset'"))
    print("failblock:", pg.evaluate("!!document.getElementById('yc-bank-fail')"))
    print("card:", pg.evaluate("!!document.getElementById('yc-yiyuan-card')"))
    b.close()
