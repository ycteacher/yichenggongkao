import asyncio, json
from playwright.async_api import async_playwright

URL = "https://ycteacher.github.io/yichenggongkao/index.html"
OUT = "/root/workspace/repo-yc/.tmp-yy/"

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/local/bin/chromium',
                                          args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
        ctx = await browser.new_context(
            viewport={'width': 393, 'height': 873},
            user_agent='Mozilla/5.0 (Linux; Android 13; 2210132C) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36',
            ignore_https_errors=True, service_workers='block',
        )
        page = await ctx.new_page()
        await page.goto(URL, wait_until='commit', timeout=60000)
        # 等待强推弹窗（600ms 后出现；若 onLine=false 出现断网占位则等待重试）
        for attempt in range(3):
            await page.wait_for_timeout(2500)
            state = await page.evaluate("() => ({online: navigator.onLine, title: document.title, pop: !!document.querySelector('#yc-yiyuan-card, .yy-strong, [data-yy-go]')})")
            print('attempt', attempt, json.dumps(state, ensure_ascii=False))
            if state.get('online'):
                break
            await page.reload(wait_until='domcontentloaded')
        await page.screenshot(path=OUT+'mi_popup.png', full_page=False)
        # 检查弹窗内按钮与跳转
        info = await page.evaluate("""() => {
            const links = [...document.querySelectorAll('[data-yy-go]')].map(a => ({href: a.getAttribute('href'), text: (a.textContent||'').trim().slice(0,30), visible: !!(a.offsetParent || a.getClientRects().length)}));
            return {links, url: location.href};
        }""")
        print(json.dumps(info, ensure_ascii=False, indent=1))
        # 点击可见的 data-yy-go 按钮，验证 JS 直达跳转
        clicked = await page.evaluate("""() => {
            const a = [...document.querySelectorAll('[data-yy-go]')].find(a => a.offsetParent || a.getClientRects().length);
            if (!a) return null;
            a.click();
            return a.getAttribute('href');
        }""")
        print('clicked:', clicked)
        await page.wait_for_timeout(2000)
        print('after click url:', page.url)
        await page.screenshot(path=OUT+'mi_after_click.png', full_page=False)
        await browser.close()

asyncio.run(main())
