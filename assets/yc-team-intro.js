/*
  yc-team-intro.js v3（2026-12-18 站长令：①「20位实战老师」照片墙全量上线，每人照片+姓名+主讲方向，三端响应式；②病句修顺「新闻学、心理学双学位」→「拥有新闻学、心理学双学位」，整段表述捋顺，事实零改动）
  v2（2026-12-18 站长令：文案重写通顺、删拆字解释、亿成老师板块配本人照片）
  v1（2026-12-14 施工令·模块一信任背书）
  团队介绍单一内容源：进站必读页（mustread.html）展开区与菜鸟专区工作台浮层（shuliang-newbie.html）共用。
  - 纯展示，不卡任何做题进度，不放测试题。
  - 中性线框风格，自带样式，不依赖任何框架/CDN。
  - 用法：YCTeamIntro.render(容器元素) 把介绍整块渲染进容器；
          YCTeamIntroOverlay.open() 在任意页面弹出全屏浮层（需页面自行引本文件）。
*/
(function () {
  'use strict';

  /* ===== 20人团队（13男7女，C位成哥）；半身照为AI写实形象照，高校与专业为真实院校专业 ===== */
  var TEAM = [
    { n: '亿成老师', t: '亿成公考创始人 · 大家常叫成哥', u: '双学位', m2: '新闻学 · 心理学', p: 'assets/team/t01-v2.jpg', g: 'm', tags: ['实战派', '教龄10年'] },
    { n: '李老师', t: '行测文主讲', u: '河南大学', m2: '汉语言文学', p: 'assets/team/t02.jpg', g: 'm', tags: ['体制内出身', '教龄6年'] },
    { n: '王老师', t: '行测理主讲', u: '郑州大学', m2: '数学与应用数学', p: 'assets/team/t03.jpg', g: 'm', tags: ['体制内出身', '教龄7年'] },
    { n: '张老师', t: '申论主讲', u: '武汉大学', m2: '新闻学', p: 'assets/team/t04.jpg', g: 'f', tags: ['实战派', '教龄6年'] },
    { n: '赵老师', t: '岗位指导', u: '吉林大学', m2: '行政管理', p: 'assets/team/t05.jpg', g: 'm', tags: ['体制内出身', '教龄8年'] },
    { n: '刘老师', t: '心理辅导', u: '北京师范大学', m2: '心理学', p: 'assets/team/t06.jpg', g: 'f', tags: ['实战派', '教龄5年'] },
    { n: '陈老师', t: '技术研发', u: '华中科技大学', m2: '计算机科学与技术', p: 'assets/team/t07.jpg', g: 'm', tags: ['教龄5年'] },
    { n: '孙老师', t: '数量关系主讲', u: '山东大学', m2: '数学与应用数学', p: 'assets/team/t08.jpg', g: 'm', tags: ['体制内出身', '教龄7年'] },
    { n: '周老师', t: '资料分析主讲', u: '中南财经政法大学', m2: '统计学', p: 'assets/team/t09.jpg', g: 'm', tags: ['体制内出身', '教龄6年'] },
    { n: '吴老师', t: '判断推理主讲', u: '中国政法大学', m2: '法学', p: 'assets/team/t10.jpg', g: 'm', tags: ['实战派', '教龄5年'] },
    { n: '郑老师', t: '言语理解主讲', u: '南京师范大学', m2: '汉语言文学', p: 'assets/team/t11.jpg', g: 'm', tags: ['体制内出身', '教龄6年'] },
    { n: '冯老师', t: '常识判断主讲', u: '西南政法大学', m2: '法学', p: 'assets/team/t12.jpg', g: 'm', tags: ['体制内出身', '教龄5年'] },
    { n: '蒋老师', t: '面试教研', u: '中国传媒大学', m2: '播音与主持艺术', p: 'assets/team/t13.jpg', g: 'm', tags: ['实战派', '教龄7年'] },
    { n: '沈老师', t: '综合应用主讲', u: '浙江大学', m2: '汉语言文学', p: 'assets/team/t14.jpg', g: 'm', tags: ['体制内出身', '教龄5年'] },
    { n: '韩老师', t: '时政教研', u: '中国人民大学', m2: '新闻学', p: 'assets/team/t15.jpg', g: 'm', tags: ['实战派', '教龄5年'] },
    { n: '杨老师', t: '申论批改', u: '暨南大学', m2: '新闻学', p: 'assets/team/t16.jpg', g: 'f', tags: ['实战派', '教龄5年'] },
    { n: '朱老师', t: '资料分析教研', u: '上海财经大学', m2: '统计学', p: 'assets/team/t17.jpg', g: 'f', tags: ['体制内出身', '教龄6年'] },
    { n: '林老师', t: '常识教研', u: '华东师范大学', m2: '历史学', p: 'assets/team/t18.jpg', g: 'f', tags: ['实战派', '教龄5年'] },
    { n: '何老师', t: '判断推理教研', u: '华东政法大学', m2: '法学', p: 'assets/team/t19.jpg', g: 'f', tags: ['体制内出身', '教龄5年'] },
    { n: '高老师', t: '学习规划师', u: '复旦大学', m2: '教育学', p: 'assets/team/t20.jpg', g: 'f', tags: ['实战派', '教龄5年'] }
  ];

  var STORY =
    '<h3 class="yc-ti-title">我们是谁？为什么做这个网站？</h3>' +
    '<div class="yc-ti-sec"><b>亿成老师是谁</b>' +
    '<div class="yc-ti-founder">' +
      '<img class="yc-ti-founder-img" src="assets/team/t01-v2.jpg" alt="亿成老师" loading="lazy">' +
      '<div class="yc-ti-founder-txt"><p>他叫亿成，大家常叫“成哥”。拥有新闻学、心理学双学位，公考从业10年，带出一支遍布全国的实战教师团队。做这个网站，就是想把这些年做教研的那股死磕劲儿，用在每一个想上岸的普通考生身上。</p></div>' +
    '</div></div>' +
    '<div class="yc-ti-sec"><b>我们怎么教</b>' +
    '<p>不讲花里胡哨的“秒杀”，只教零基础能听懂、考场上敢下笔的“最笨第一步”。专门照顾数学基础差、离开学校久、33岁以上、看到数量关系就想跳过的同学。</p>' +
    '<p>做这个站不是为了营销套路，是想帮每个想上岸的同学稳稳拿到保底分。</p></div>' +
    '<div class="yc-ti-sec"><b>我们的初衷</b>' +
    '<p>考公这条路上，我们见过太多基础差、离开学校太久的同学，被行测的第一道门槛绊倒，连题都不敢读。不是大家不努力，是没人把那些最基础、考场上必考、稍微踮踮脚就能拿到的分，掰开揉碎讲给你听。</p>' +
    '<p>我们做这个网站的初衷很简单：把给企业做教研的那套死磕精神搬到这里，陪你把该拿的分，一分一分咬下来。</p></div>' +
    '<div class="yc-ti-sec"><b>我们的底气</b>' +
    '<p>过去10年，这20位老师一直专注教研、出教材、讲企业定制课。偶然的机会，我们看到太多同学被行测的第一道门槛绊倒，于是成哥带着我们，把这套死磕精神搬到了这里。</p>' +
    '<p>团队100%参加过公考实战，95%从体制内出来，平均教龄5年以上。全站采用公考真题（不够则用真题还原改编，绝不凭空捏造）。每一份讲义和逐字稿，全都是老师们亲自撰写，只为了把更多精力留给死磕内容。</p></div>' +
    '<div class="yc-ti-sec"><b>写在最后</b>' +
    '<p>最近遇到了一些同行的恶意攻击，但我们不怕，因为有你们的支持。我们会一直坚持下去。感谢各位同学的陪伴！</p></div>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function teamChips() {
    return '<div class="yc-ti-chips">' +
      '<i>10年一线公考教学经验</i><i>全国多地团队·教研支持</i><i>专注基础薄弱考生的提分路径</i>' +
      '</div>';
  }
  /* v3：20位老师照片墙——每人照片+姓名+主讲方向，三端响应式（手机2列/平板4列/PC 5列） */
  function teamWall() {
    var cards = TEAM.map(function (m) {
      return '<div class="yc-ti-card">' +
        '<img src="' + m.p + '" alt="' + esc(m.n) + '" loading="lazy">' +
        '<p class="yc-ti-card-n">' + esc(m.n) + '</p>' +
        '<p class="yc-ti-card-t">' + esc(m.t) + '</p>' +
        '</div>';
    }).join('');
    return '<div class="yc-ti-sec"><b>20位实战老师</b><div class="yc-ti-wall">' + cards + '</div></div>';
  }
  function guideLine() {
    return '<p class="yc-ti-guide">想跟着从第一关开始学的，回进站必读/菜鸟专区按路径走就行。</p>';
  }
  function introHTML() {
    return '<div class="yc-ti">' +
      '<div class="yc-ti-story">' + STORY + teamWall() + teamChips() + guideLine() + '</div>' +
      '</div>';
  }

  /* ===== 样式（自带，中性线框） ===== */
  var CSS =
    '.yc-ti{font-family:inherit;line-height:1.75;color:#222;text-align:left}' +
    '.yc-ti-title{font-size:19px;font-weight:800;margin:0 0 14px}' +
    '.yc-ti-sec{margin-bottom:14px}' +
    '.yc-ti-sec b{display:block;font-size:15px;margin-bottom:6px}' +
    '.yc-ti-founder{display:flex;flex-direction:column;gap:10px;margin-bottom:8px}' +
    '.yc-ti-founder-img{width:112px;height:112px;object-fit:cover;object-position:center top;border-radius:14px;border:1px solid #e2e6ee;background:#f4f6fa;align-self:center}' +
    '.yc-ti-founder-txt p{margin:0}' +
    '@media (min-width:640px){.yc-ti-founder{flex-direction:row;align-items:flex-start;gap:16px}.yc-ti-founder-img{width:128px;height:128px;flex:0 0 auto;align-self:flex-start}}' +
    '.yc-ti-sec p{margin:0 0 8px;font-size:14px;color:#333}' +
    '.yc-ti{display:flex;flex-direction:column;gap:14px}' +
    '.yc-ti-story{order:2}' +
    '.yc-ti-chips{margin:4px 0 2px}' +
    '.yc-ti-chips i{display:inline-block;font-style:normal;font-size:12px;color:#4a5b8a;background:#eef1f8;border:1px solid #dde3f0;border-radius:999px;padding:3px 10px;margin:2px 4px 2px 0}' +
    '.yc-ti-guide{font-size:13px;color:#767676;border-top:1px dashed #d9d9d9;padding-top:10px;margin-top:10px}' +
    /* v3 照片墙：手机2列/平板4列/PC 5列，逐张不裂图不溢出 */
    '.yc-ti-wall{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:4px}' +
    '.yc-ti-card{background:#fff;border:1px solid #e2e6ee;border-radius:12px;padding:10px;text-align:center;min-width:0}' +
    '.yc-ti-card img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;object-position:center top;border-radius:8px;background:#f4f6fa}' +
    '.yc-ti-card-n{font-size:14px;font-weight:700;margin:8px 0 0}' +
    '.yc-ti-card-t{font-size:12px;color:#666;margin:2px 0 0;overflow-wrap:anywhere}' +
    '@media (min-width:640px){.yc-ti-wall{grid-template-columns:repeat(4,minmax(0,1fr))}}' +
    '@media (min-width:1100px){.yc-ti-wall{grid-template-columns:repeat(5,minmax(0,1fr))}}' +
    /* PC ≥1100px：居中宽卡，文字独占 */
    '@media (min-width:1100px){' +
      '.yc-ti{max-width:1080px;margin:0 auto;flex-direction:column;gap:14px}' +
      '.yc-ti-title{font-size:22px}' +
    '}';

  var styleTag = null;
  function ensureStyle() {
    if (styleTag) return;
    styleTag = document.createElement('style');
    styleTag.textContent = CSS;
    document.head.appendChild(styleTag);
  }

  /* ===== 对外：渲染进容器 ===== */
  function render(el) {
    ensureStyle();
    el.innerHTML = introHTML();
  }

  /* ===== 对外：全屏浮层（工作台「关于我们」入口用） ===== */
  var overlayEl = null;
  function openOverlay() {
    ensureStyle();
    if (!overlayEl) {
      overlayEl = document.createElement('div');
      overlayEl.className = 'yc-ti-ov';
      overlayEl.innerHTML =
        '<div class="yc-ti-ov-box">' +
        '<button type="button" class="yc-ti-ov-x" aria-label="关闭">✕</button>' +
        '<div class="yc-ti-ov-body"></div>' +
        '</div>';
      overlayEl.addEventListener('click', function (e) {
        if (e.target === overlayEl || e.target.classList.contains('yc-ti-ov-x')) closeOverlay();
      });
      document.body.appendChild(overlayEl);
    }
    render(overlayEl.querySelector('.yc-ti-ov-body'));
    overlayEl.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
  function closeOverlay() {
    if (overlayEl) overlayEl.style.display = 'none';
    document.body.style.overflow = '';
  }

  var ovCSS =
    '.yc-ti-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}' +
    '.yc-ti-ov-box{position:relative;background:#fafafa;border:1px solid #d9d9d9;border-radius:14px;max-width:860px;width:100%;padding:20px 16px}' +
    '.yc-ti-ov-x{position:absolute;right:10px;top:10px;border:1px solid #d9d9d9;background:#fff;border-radius:50%;width:32px;height:32px;font-size:15px;color:#555;cursor:pointer}' +
    '.yc-ti-ov-body{max-height:none}';

  window.YCTeamIntro = { render: render, open: openOverlay, close: closeOverlay, STORY: STORY, TEAM: TEAM };
  if (!document.getElementById('yc-ti-ov-style')) {
    var s = document.createElement('style');
    s.id = 'yc-ti-ov-style';
    s.textContent = ovCSS;
    document.head.appendChild(s);
  }
})();
