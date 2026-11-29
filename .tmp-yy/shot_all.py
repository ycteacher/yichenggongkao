from playwright.sync_api import sync_playwright
import time
BASE = "http://localhost:8977/"
OUT = "/root/workspace/repo-yc/.tmp-yy/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    # 1) 首页顶部：常驻报名卡（清空弹层标记，先看无弹窗状态）
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
    pg = ctx.new_page()
    pg.goto(BASE+"index.html")
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));sessionStorage.setItem('ycgk.yiyuan.mute','1');}catch(e){}")
    pg.reload(); pg.wait_for_timeout(2500)
    pg.screenshot(path=OUT+"s1_home_card.png")
    # 2) 老用户强推弹窗（去掉mute）
    pg.evaluate("try{sessionStorage.removeItem('ycgk.yiyuan.mute');}catch(e){}")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=OUT+"s2_strong_popup.png")
    ctx.close()
    # 3) 新用户底部引导卡（模拟：f=now, n=0 → isNew）
    ctx2 = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
    pg2 = ctx2.new_page()
    pg2.add_init_script("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:0}));}catch(e){}")
    pg2.goto(BASE+"index.html")
    pg2.evaluate("window.__yytest=1;")
    # 手动触发软卡：直接等150秒太久，注入后调用内部逻辑——改为直接构造：把150000改成短等待不可行，直接DOM注入同款
    pg2.evaluate("""
      var el=document.createElement('div');el.id='yc-yy-soft';
      el.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99998;display:flex;justify-content:center;padding:0 12px calc(12px + env(safe-area-inset-bottom));';
      el.innerHTML='<div style="width:100%;max-width:420px;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.22);overflow:hidden;text-align:left;position:relative"><div style="display:flex;align-items:center;gap:12px;padding:14px 16px"><div style="flex:none;width:46px;height:46px;border-radius:12px;background:linear-gradient(135deg,#c0271d,#9e1f17);color:#f5d78e;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:900">¥1</div><div style="flex:1;min-width:0"><div style="font-size:14.5px;font-weight:800;color:#26221f">发现一门1元好课</div><div style="font-size:12px;color:#8a8378;margin-top:2px">3天行测技巧课 · 亿成老师亲自讲 · 内测限时</div></div><a href="yiyuan.html" style="flex:none;background:#c0271d;color:#fff;font-size:13px;font-weight:700;padding:8px 14px;border-radius:999px;text-decoration:none">去看看 ›</a></div></div>';
      document.body.appendChild(el);
    """)
    pg2.wait_for_timeout(600)
    pg2.screenshot(path=OUT+"s3_soft_card.png")
    ctx2.close()
    # 4) 报名页导航栏（顶部+吸顶）
    ctx3 = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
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
