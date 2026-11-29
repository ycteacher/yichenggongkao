from playwright.sync_api import sync_playwright
BASE = "https://ycteacher.github.io/yichenggongkao/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    ctx = b.new_context(viewport={'width':390,'height':844}, ignore_https_errors=True)
    pg = ctx.new_page()
    pg.goto(BASE+"index.html", wait_until="domcontentloaded", timeout=30000)
    pg.evaluate("try{localStorage.setItem('ycgk.yiyuan.v1', JSON.stringify({f:Date.now(),n:1}));}catch(e){}")
    pg.reload(wait_until="domcontentloaded"); pg.wait_for_timeout(4000)
    for txt in ["暂不设置，先逛逛","我知道了，马上进群","我知道了"]:
        try:
            el = pg.get_by_text(txt, exact=True)
            if el.count(): el.first.click(); pg.wait_for_timeout(600)
        except Exception: pass
    pg.wait_for_timeout(1000)
    info = pg.evaluate("""
    (function(){
      var a = document.querySelector('#yc-yy-strong a');
      var r = a.getBoundingClientRect();
      var cx = r.left + r.width/2, cy = r.top + r.height/2;
      var stack = document.elementsFromPoint(cx, cy).slice(0,5).map(function(el){
        return el.tagName + '|id=' + (el.id||'') + '|cls=' + String(el.className||'').slice(0,30) + '|src=' + ((el.src||'').slice(-60)) + '|z=' + getComputedStyle(el).zIndex + '|pos=' + getComputedStyle(el).position;
      });
      return stack;
    })()
    """)
    for x in info: print(x)
    b.close()
