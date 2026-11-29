from playwright.sync_api import sync_playwright
BASE = "https://ycteacher.github.io/yichenggongkao/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    ctx = b.new_context(viewport={'width':390,'height':844}, ignore_https_errors=True)
    pg = ctx.new_page()
    pg.goto(BASE+"index.html", wait_until="domcontentloaded", timeout=30000)
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));}catch(e){}")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    # 关掉可能挡住的其他弹层
    for txt in ["暂不设置，先逛逛","我知道了，马上进群","我知道了"]:
        try:
            el = pg.get_by_text(txt, exact=True)
            if el.count(): el.first.click(); pg.wait_for_timeout(600)
        except Exception: pass
    pg.wait_for_timeout(1500)
    strong = pg.evaluate("!!document.getElementById('yc-yy-strong')")
    print("strong popup:", strong)
    if strong:
        # 检查遮挡元素
        info = pg.evaluate("""
        (function(){
          var a = document.querySelector('#yc-yy-strong a');
          if(!a) return 'no-a';
          var r = a.getBoundingClientRect();
          var cx = r.left + r.width/2, cy = r.top + r.height/2;
          var top = document.elementFromPoint(cx, cy);
          return JSON.stringify({rect:{x:r.x,y:r.y,w:r.width,h:r.height}, topEl: top ? (top.tagName + '|' + (top.id||'') + '|' + (top.className||'').toString().slice(0,40)) : 'null', isAorChild: top === a || a.contains(top)});
        })()
        """)
        print("hit test:", info)
        # 实际点击
        try:
            pg.click("#yc-yy-strong a", timeout=3000)
            pg.wait_for_timeout(2500)
            print("after click url:", pg.url)
        except Exception as e:
            print("click fail:", str(e)[:150])
    b.close()
