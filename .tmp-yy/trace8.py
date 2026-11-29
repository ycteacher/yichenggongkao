from playwright.sync_api import sync_playwright
BASE = "https://ycteacher.github.io/yichenggongkao/"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/local/bin/chromium')
    ctx = b.new_context(viewport={'width':390,'height':844}, ignore_https_errors=True)
    pg = ctx.new_page()
    # 尽早 hook addEventListener
    pg.add_init_script("""
      window.__listeners = [];
      var orig = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function(type, fn, opts){
        try {
          if (type === 'click' || type === 'touchstart' || type === 'touchend') {
            window.__listeners.push({
              t: type,
              capture: !!(opts === true || (opts && opts.capture)),
              on: this === document ? 'document' : this === document.body ? 'body' : (this.tagName || String(this)).toString().slice(0,20) + (this.id ? '#'+this.id : ''),
              src: (fn && fn.toString ? fn.toString() : '').slice(0, 120)
            });
          }
        } catch(e){}
        return orig.apply(this, arguments);
      };
    """)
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
    ls = pg.evaluate("window.__listeners")
    # 只看 document/body/html 级别的
    for x in ls:
        if x['on'] in ('document','body','HTML','#container') or 'DIV' not in x['on']:
            print(x['t'], x['capture'], x['on'], '::', x['src'][:100])
    b.close()
