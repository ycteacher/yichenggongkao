/* yc-floatbar.js v3: 右侧悬浮工具条（照巴拉公考样式）
   三个按钮：记忆游戏（直达 youxi.html）、放到桌面（下载桌面快捷方式ZIP弹窗）、联系客服（微信二维码浮层）。
   手机端按钮缩小贴边、弹窗近全屏；不遮挡顶栏同步芯片与底部Tab。
   v3: 被内嵌（iframe）时不注入——外层壳页面（SPA内嵌视图/数据后台等）自带同一条，
       电脑宽屏下内外各渲染一条形成叠影；内嵌场景一律由外层壳负责展示。 */
(function(){
  if (window.__ycFloatBar) return; window.__ycFloatBar = 1;
  if (document.getElementById('ycFloatBar')) return;
  try { if (window.self !== window.top) return; } catch(e) { return; }

  var ZIP_URL = 'https://ycgongkao.top/assets/yc-desktop-shortcut.zip';
  var QR_URL = './assets/img/kefu-qr.png';

  var css = document.createElement('style');
  css.textContent =
    '#ycFloatBar{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:900;display:flex;flex-direction:column;gap:10px;font-family:inherit}' +
    '#ycFloatBar .ycfb-btn{width:58px;height:58px;background:#fff;border:1px solid #EEEBE4;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.10);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;padding:0;transition:transform .15s,box-shadow .15s;font-family:inherit}' +
    '#ycFloatBar .ycfb-btn:hover{transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.16)}' +
    '#ycFloatBar .ycfb-btn:active{transform:scale(.94)}' +
    '#ycFloatBar .ycfb-btn svg{width:22px;height:22px;stroke:#374151}' +
    '#ycFloatBar .ycfb-btn span{font-size:11px;color:#4B5563;font-weight:600;line-height:1;white-space:nowrap}' +
    '.ycfb-mask{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}' +
    '.ycfb-box{background:#fff;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.3);width:min(440px,calc(100vw - 32px));max-height:88vh;overflow-y:auto;padding:24px 22px;position:relative;box-sizing:border-box}' +
    '.ycfb-x{position:absolute;top:10px;right:14px;background:none;border:none;font-size:20px;color:#9CA3AF;cursor:pointer;line-height:1;padding:4px}' +
    '.ycfb-t{font-size:18px;font-weight:800;color:#111827;margin:0 26px 6px 0}' +
    '.ycfb-s{font-size:13px;color:#6B7280;margin:0 0 14px}' +
    '.ycfb-steps{margin:0;padding:0;list-style:none;counter-reset:ycfbstep}' +
    '.ycfb-steps li{counter-increment:ycfbstep;font-size:13.5px;color:#374151;line-height:1.7;padding-left:26px;position:relative;margin-bottom:9px}' +
    '.ycfb-steps li::before{content:counter(ycfbstep);position:absolute;left:0;top:2px;width:18px;height:18px;line-height:18px;text-align:center;background:#EFF6FF;color:#2563EB;font-size:11px;font-weight:800;border-radius:50%}' +
    '.ycfb-note{font-size:12px;color:#9CA3AF;line-height:1.6;margin:12px 0 14px}' +
    '.ycfb-dl{display:block;width:100%;box-sizing:border-box;text-align:center;background:#2563EB;color:#fff;border:none;border-radius:10px;padding:13px 8px;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;font-family:inherit}' +
    '.ycfb-dl:hover{background:#1D4ED8}' +
    '.ycfb-qr{display:block;width:min(240px,64vw);margin:6px auto 12px;border:1px solid #EEEBE4;border-radius:12px}' +
    '.ycfb-qr-cap{text-align:center;font-size:13px;color:#6B7280;margin:0 0 6px}' +
    '@media (max-width:640px){' +
      '#ycFloatBar{right:5px;top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:none;z-index:1340;gap:8px}' +
      '#ycFloatBar .ycfb-btn{width:46px;height:46px;border-radius:12px}' +
      '#ycFloatBar .ycfb-btn svg{width:18px;height:18px}' +
      '#ycFloatBar .ycfb-btn span{font-size:10px}' +
      '.ycfb-box{width:calc(100vw - 20px);max-height:90vh;padding:20px 16px}' +
    '}' +
    '@media (min-width:641px) and (max-width:1024px){#ycFloatBar{right:8px}}';
  document.head.appendChild(css);

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }

  function openModal(inner){
    closeModal();
    var m = document.createElement('div');
    m.className = 'ycfb-mask';
    m.id = 'ycfbModal';
    m.innerHTML = '<div class="ycfb-box" role="dialog" aria-modal="true">' +
      '<button class="ycfb-x" aria-label="关闭">✕</button>' + inner + '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', function(e){ if (e.target === m) closeModal(); });
    m.querySelector('.ycfb-x').addEventListener('click', closeModal);
    return m;
  }
  function closeModal(){
    var old = document.getElementById('ycfbModal');
    if (old) old.parentNode.removeChild(old);
  }
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeModal(); });

  var ICON_GAME = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9h4M8 7v4"/><path d="M15.5 9.5h.01M17.5 11.5h.01"/><path d="M7 5h10a5 5 0 0 1 5 5v4a4 4 0 0 1-7 2.6L14 15h-4l-1 1.6A4 4 0 0 1 2 14v-4a5 5 0 0 1 5-5z"/></svg>';
  var ICON_DESKTOP = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 16.5v4"/></svg>';
  var ICON_KEFU = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 16 0"/><rect x="2.5" y="12" width="4" height="6.5" rx="2"/><rect x="17.5" y="12" width="4" height="6.5" rx="2"/><path d="M19.5 18.5c0 2-2.2 3-5.5 3"/></svg>';

  var bar = document.createElement('div');
  bar.id = 'ycFloatBar';
  bar.innerHTML =
    '<button class="ycfb-btn" id="ycfbGame" type="button" aria-label="记忆游戏">' + ICON_GAME + '<span>记忆游戏</span></button>' +
    '<button class="ycfb-btn" id="ycfbDesktop" type="button" aria-label="放到桌面">' + ICON_DESKTOP + '<span>放到桌面</span></button>' +
    '<button class="ycfb-btn" id="ycfbKefu" type="button" aria-label="联系客服">' + ICON_KEFU + '<span>联系客服</span></button>';

  function mount(){
    if (!document.getElementById('ycFloatBar')) document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  bar.addEventListener('click', function(e){
    var t = e.target.closest('.ycfb-btn');
    if (!t) return;
    if (t.id === 'ycfbGame') {
      location.href = './youxi.html';
    } else if (t.id === 'ycfbDesktop') {
      openModal(
        '<h3 class="ycfb-t">把亿成公考放到桌面</h3>' +
        '<p class="ycfb-s">下次从桌面打开，学习更方便。</p>' +
        '<ol class="ycfb-steps">' +
        '<li>点击下方按钮，下载「亿成公考桌面快捷方式.zip」。</li>' +
        '<li>找到下载的压缩包，右键选择「全部解压缩」。</li>' +
        '<li>打开解压后的文件夹，将「亿成公考」快捷方式拖到桌面。</li>' +
        '<li>双击桌面上的快捷方式，即可打开亿成公考。</li>' +
        '</ol>' +
        '<p class="ycfb-note">请先解压，再将里面的快捷方式放到桌面，无需修改文件名。</p>' +
        '<a class="ycfb-dl" href="' + esc(ZIP_URL) + '" download>下载桌面快捷方式（ZIP）</a>'
      );
    } else if (t.id === 'ycfbKefu') {
      openModal(
        '<img class="ycfb-qr" src="' + esc(QR_URL) + '" alt="客服微信二维码">' +
        '<p class="ycfb-qr-cap">微信扫码联系客服</p>'
      );
    }
  });
})();
