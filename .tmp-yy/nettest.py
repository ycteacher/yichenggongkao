from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    pg = b.new_context(service_workers='block').new_page()
    try:
        r = pg.request.get("https://yichenggongkao-1538963435.cos.ap-beijing.myqcloud.com/assets/qbank-index.json", timeout=8000)
        print("COS:", r.status)
    except Exception as e:
        print("COS fail:", str(e)[:120])
    try:
        pg.goto("http://localhost:8977/index.html", wait_until="domcontentloaded", timeout=10000)
        pg.wait_for_timeout(4000)
        errs = pg.evaluate("window.__ycIdxState || 'unset'")
        print("idxState:", errs)
    except Exception as e:
        print("goto fail:", str(e)[:120])
    b.close()
