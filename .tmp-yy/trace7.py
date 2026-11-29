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
    pg.evaluate("var m=document.getElementById('ycNoticeMask'); if(m) m.remove();")
    # 点击瞬间抓取命中元素
    pg.evaluate("""
      window.__hit = null;
      document.addEventListener('mousedown', function(e){
        var els = document.elementsFromPoint(e.clientX, e.clientY).slice(0,4).map(function(x){
          return x.tagName + '#'+(x.id||'') + '|z=' + getComputedStyle(x).zIndex;
        });
        window.__hit = els;
      }, true);
    """)
    try:
        pg.click("#yc-yy-strong a", timeout=4000)
    except Exception as e:
        print("click err:", str(e)[:100])
    pg.wait_for_timeout(1500)
    print("hit:", pg.evaluate("window.__hit"))
    print("url:", pg.url)
    b.close()
