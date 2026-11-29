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
    # 沿冒泡路径逐层记录 defaultPrevented 何时变 true；并临时 hook preventDefault
    pg.evaluate("""
      window.__log = [];
      var a = document.querySelector('#yc-yy-strong a');
      // 从 a 往上逐层加冒泡监听
      var el = a;
      while (el && el !== document.documentElement) {
        (function(el){
          el.addEventListener('click', function(e){
            window.__log.push('bubble@' + (el.tagName) + (el.id?'#'+el.id:'') + ' prevented=' + e.defaultPrevented);
          });
        })(el);
        el = el.parentElement;
      }
      // hook Event.prototype.preventDefault 记录调用栈
      var pd = Event.prototype.preventDefault;
      Event.prototype.preventDefault = function(){
        try { window.__log.push('preventDefault called by: ' + (new Error().stack || '').split('\\n').slice(1,4).join(' <- ').slice(0,300)); } catch(e){}
        return pd.apply(this, arguments);
      };
    """)
    pg.click("#yc-yy-strong a", timeout=4000)
    pg.wait_for_timeout(2500)
    for x in pg.evaluate("window.__log || ['GONE']"): print(x[:400])
    b.close()
