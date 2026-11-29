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
    # 在捕获阶段记录事件路径，找出在哪一层断掉
    pg.evaluate("""
      window.__path = [];
      document.addEventListener('click', function(e){
        window.__path.push('DOC-CAP target=' + e.target.tagName + '#' + (e.target.id||''));
      }, true);
      document.body.addEventListener('click', function(e){
        window.__path.push('BODY-CAP target=' + e.target.tagName);
      }, true);
      var a = document.querySelector('#yc-yy-strong a');
      a.addEventListener('click', function(){ window.__path.push('A-REACHED'); });
      // 检查 a 是否真的在 DOM 里且可见
      var r = a.getBoundingClientRect();
      window.__path.push('a rect=' + JSON.stringify({x:r.x,y:r.y,w:r.width,h:r.height,disp:getComputedStyle(a).display}));
      window.__path.push('a inDoc=' + document.contains(a) + ' strongInDoc=' + document.contains(document.getElementById('yc-yy-strong')));
    """)
    pg.click("#yc-yy-strong a", timeout=4000)
    pg.wait_for_timeout(2500)
    for x in pg.evaluate("window.__path"): print(x)
    print("url:", pg.url)
    b.close()
