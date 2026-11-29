from playwright.sync_api import sync_playwright
BASE = "http://localhost:8977/"
OUT = "/root/workspace/repo-yc/.tmp-yy/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, service_workers='block')
    pg = ctx.new_page()
    pg.goto(BASE+"index.html")
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));sessionStorage.setItem('ycgk.yiyuan.mute','1');}catch(e){}")
    pg.reload(); pg.wait_for_timeout(2000)
    # 关掉备考方向弹窗
    for txt in ["暂不设置，先逛逛"]:
        try:
            el = pg.get_by_text(txt, exact=True)
            if el.count(): el.first.click(); pg.wait_for_timeout(800)
        except Exception as e: pass
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT+"s1_home_card.png")
    # 老用户强推弹窗
    pg.evaluate("try{sessionStorage.removeItem('ycgk.yiyuan.mute');}catch(e){}")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=OUT+"s2_strong_popup.png")
    ctx.close()
    # 报名页
    ctx3 = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, service_workers='block')
    pg3 = ctx3.new_page()
    pg3.goto(BASE+"yiyuan.html")
    pg3.wait_for_timeout(1500)
    pg3.screenshot(path=OUT+"s4_yiyuan_top.png")
    pg3.evaluate("window.scrollTo(0,1200)")
    pg3.wait_for_timeout(600)
    pg3.screenshot(path=OUT+"s5_yiyuan_sticky.png")
    ctx3.close()
    b.close()
print("done")
