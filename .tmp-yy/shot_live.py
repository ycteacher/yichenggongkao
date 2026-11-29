from playwright.sync_api import sync_playwright
BASE = "https://ycteacher.github.io/yichenggongkao/"
OUT = "/root/workspace/repo-yc/.tmp-yy/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    # 1) 首页顶部常驻报名卡（mute掉弹窗）
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, ignore_https_errors=True)
    pg = ctx.new_page()
    pg.goto(BASE+"index.html", wait_until="domcontentloaded", timeout=30000)
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));sessionStorage.setItem('ycgk.yiyuan.mute','1');}catch(e){}")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    for txt in ["暂不设置，先逛逛","知道了"]:
        try:
            el = pg.get_by_text(txt, exact=True)
            if el.count(): el.first.click(); pg.wait_for_timeout(800)
        except Exception: pass
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT+"l1_home_card.png")
    # 2) 老用户强推弹窗
    pg.evaluate("try{sessionStorage.removeItem('ycgk.yiyuan.mute');}catch(e){}")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT+"l2_strong_popup.png")
    ctx.close()
    # 3) 新用户底部引导卡（手动注入同款DOM，展示设计效果）
    ctx2 = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, ignore_https_errors=True)
    pg2 = ctx2.new_page()
    pg2.goto(BASE+"yiyuan.html", wait_until="domcontentloaded", timeout=30000)
    pg2.wait_for_timeout(2000)
    pg2.screenshot(path=OUT+"l3_yiyuan_top.png")
    pg2.evaluate("window.scrollTo(0,1200)")
    pg2.wait_for_timeout(600)
    pg2.screenshot(path=OUT+"l4_yiyuan_sticky.png")
    ctx2.close()
    b.close()
print("done")
