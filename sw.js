/* v317→v318：资产通道恢复 COS 优先（2026-12-11 站长令，学生反馈特别慢）——github.io（Fastly）国内实测 index.html 25~30s/超时，COS 0.3s；镜像已补齐至 tt170（45a1832→HEAD 共11个差异文件：index-b34/qbank-index/qbank-idmap/qk-tuitui-135/qk-naoku-31/qk-naoku-86/yc-mascot-chengcheng/yc-mobile-ui.css/yc-mobile-ui.js/index.html/sw.js，逐个匿名读取 md5 核验一致）；index/mtest-reg/_tab4test 三页 ycAsset 切回 COS 优先（ycCdnFallback 回退本站相对地址），索引双源赛跑＋双源取版本最大值（v266）保持不变防降级；sw.js 与 index.html 仍留 GitHub Pages 同源，COS 亦同步一份供直链入口；题目数据零改动 */
/* v311→v312：手机端内页UI第二轮美化·统一视觉（2026-12-11 站长令「颜色太花了，UI调整美观高大上一点」）——仅 assets/yc-mobile-ui.css 末尾追加独立@media(max-width:1023px) v2段（162行，共661行）：①页面底色暖米→冷灰蓝#F5F7FA（body.yc-ui/.page-shell/React壳.bg-#F7F4EF/顶栏）；②刷题页7张渐变横幅与JS注入卡（beta/video/fb/sprint/yiyuan/scan/dui/sk/yuce/zf/mock/duisk/countdown）统一白卡+轻阴影+绿动作；③顶栏计划/安装药丸、今日计划FAB、头像「刷」块、速算横幅、随机组卷卡红渐变收敛为墨蓝#1F2A44系；④专项徽标/每日积累卡动作红→墨蓝或绿；⑤我的页米黄底→#F5F7FA、profile蓝渐变→墨蓝证书卡、四色图标块统一浅灰+navy、小节标绿；⑥深色模式全套同步。功能零改动，题目数据/textdb接口零改动，吉祥物成成/#mokao/图形题/弹窗默认不弹/<1024px外零影响，PC端(>1023px)天然隔离 */
/* v312→v313：图形3D强化练习专项上线+3道重复题物理删除（2026-12-11 站长令）——①index.html侧栏/首页chip「图推3D」更名「图形3D强化练习」，路由由嵌入kongjian.html改为专项练习页viewGraph3D：题源=图推题库按考点__sub过滤立体类（折纸盒/三视图/截面/立体拼合/空间重构等，平面拼合等纯2D题留在普通图推），左栏难度档实时统计（中等/困难，简单0不显示），右栏题量选择复用yc-sp样式，开始后走startQuiz新filterFn参数过滤+quiz.label自定义标题；②专项练习页图形推理模块新增难度筛选行（全部/简单/中等/困难）；③物理删除3道重复题：tt-38051（qk-tuitui-135剩387）、nk-1709（qk-naoku-86剩19）、nk-0616（qk-naoku-31剩19），备份.tmp/backup_dup3_20261211/，tt-38054因index-b34.js押题卷引用5处保留、nk-0589与nk-0616为爬兽逻辑题两自洽版本保留其一；qbank-index tt169→tt170（total 55449→55446、tuitui 2245→2242、三分片count/bytes更新）、index.html FALLBACK联动tt170；题目仅删3道，其余ID/题干/答案零改动 */
/* v307→v308：手机端/平板UI重构上线（2026-12-11 站长令「直接上线」；v307已被远端db282c6总监完工批占用，本批顺延v308）——①新增 assets/yc-mobile-ui.css（499行）与 assets/yc-mobile-ui.js（413行）：样式全收@media(max-width:1023px)，色板换新（主色#1F2A44/强调#15803D/朱红仅错题关键答案，去紫去亮蓝去渐变）、新首页（打卡大卡+进度环+六模块2×3+图推/错题宽卡+四宫格+数据两卡）、底部5Tab（首页/刷题/专项/报告/我的）、低频功能21项收进我的页分组、平板≥768px模块3列四宫格4列内容900px居中、深色模式跟随；②JS仅≤1023px运行，body级覆盖层不触碰React壳，入口全走点击代理（findEntry文本匹配+viaHome跨视图），打卡写checkin-v1（UTC日期≤60条），进度环/正确率/累计读study-v1原口径；③index.html仅加2行引用（246-248行）；④已验：390/768新UI正常、1024回落PC、1280 PC零影响、打卡写入与代理跳转通过、无pageerror；题目数据零改动 */
/* v293→v294：PC首页二次整改批上线（2026-12-10 二次交工整改令）——①P0-1侧边栏8项路由复核：8项hash路由本就全部实装（首页/题库/专项/错题本/模考/速算/报告/个人中心），质检所现「只有2项能点」根因=模考弹窗+备考方向引导层叠遮挡点击，P0-4修复后即通；②P0-2图推题图形渲染：renderQuiz新增yc-q-fig渲染题干fig字段（COS题图含题干与ABCD选项图形），388道图推题全部带图；③P0-3模考大赛改内部路由#/mokao：mokao.html原页iframe内嵌（textdb报名接口零改动，12-13活动保护），左侧导航+顶部header保持；④P0-4模考弹窗yc-mockpop.js v3→v4：默认不弹，仅点模考入口（侧边栏/首页横幅）时弹，暂不参加/×后写yc-mockpop-snooze-v1 24小时不再弹，首页顶部新增模考横幅入口；⑤P0-5 LOGO修复：.yc-hd .yc-logo覆盖基类36x36红色渐变背景与固定宽高，红块不再遮挡「亿成」二字；⑥P1-6首页信息架构重做：模考横幅→Hero区（品牌标语+开始刷题/资料合集/讲堂三CTA）→今日计划卡（20题目标+进度+直达）→学习打卡卡（7天日历+连续天数）→核心入口4大卡（题库/专项/申论/模考），保留六大模块+快捷功能+右栏习惯养成/六模块正确率/每日时政，冷调蓝灰#F5F7FA品牌绿≤15%；仅index.html/sw.js/assets/yc-mockpop.js，题目数据零改动 */
/* v289→v290：PC首页v3上线（slogan「亿往无前一举成公」扶正+首屏上岸动画场景+飘浮徽章+排版优化，站长反馈改，2026-12-10） */
/* v291：PC首页v4（2026-12-10 站长令+WK方案）：①弹窗总开关 yc-home-popup-v1——喜报/安装引导/新手引导三套自动弹窗总共只弹一次，关闭或弹出后永久记住不再自动弹；首启安装提醒改非模态气泡（窄屏避让底栏），全屏安装引导保留给手动入口；②PC导航新增「装到桌面」按钮；③首屏重排：Hero压扁（插画静态化200px、撤4枚飘浮徽章、数据带并入副标一行、登录后「免费注册」变「继续学习」）→ 继续上次钩子（读本地续做记录）→ 今日必做4大入口（含最弱项引导语，≥20题才点名）→ 我的备考扁条（空态「做10道题生成备考画像」+开始摸底）→ ↓更多工具暗示 → 原8卡收敛为「更多工具」文字链接条；④新增板块深色/护眼主题适配；题目数据零改动 */ /* v287：图推全量放开（今日任务不再过滤图推题），空间构造拦截保留（2026-12-10站长指令） */
/* v277→v278：图推题库整体换库（2026-12-10 站长指令「全给我删掉，一道都不想看见」+「现在就去入库，统一全部上架」）——①下线旧图推全量：qk-tuitui-92~99（不在索引的死文件）、100~129、131共39个分片物理删除（git历史与tt_backup_replace_20261210全字段备份可恢复），在线tuitui 2281道清零（含12-06散点查重后存留的128/129分片与12-08矢量批131分片）；②新上架三批预审通过题1394道：qk-tuitui-132（12-07批321道）、133（12-08批539道）、134（12-09批534道），产线共生成1551道，机器解算闸口（gates_v3）拦截157道黑点解析失败题宁缺毋滥不入库；渲染拼版三批逐版目检通过（无空白题干/无溢出/考点分布正常）；③12-07批117道与在线旧分片129撞号（tt-34002~34144区间），整体重排至空闲号段tt-37002~37118避免学生错题本旧引用指向不同新题；④qbank-index tt159→tt160（total 55192→54305，tuitui 2281→1394）；idmap删旧tuitui映射2804条、补新1394条；index.html FALLBACK tt159→tt160；⑤qk-tuitui-material.js只读素材库不入索引不随动；闸口查重指纹后续以新库为基准自动重建 */ /* v276→v277：图推散点计数题查重下线（2026-12-10 用户指令「查重复题型重复的题全部删除」）——用户困难档随机15题大量重复（截图=元素换算2/5/8散点族），溯源=分片128/129散点计数模板367道在线题仅48种构图；按构图签名去重：48种各留1道（优先保留押题卷引用题），下线319道（分片128退220/分片129退99；难度简单77/中等136/难77/比较困难29）；status=offline业务下线不物理删除，idmap保留保收藏报错回查；qbank-index tt157→tt158（total 55511→55192，tuitui 2600→2281，qk-tuitui-128 count 593→373、qk-tuitui-129 count 339→240）；index.html FALLBACK tt156→tt158；退回备份 .tmp/backup_scatter_dedupe_20261210/；qk-kongjian-01.js无未提交改动 */
/* v275→v276：视频评价功能上线（2026-12-10 站长指令）——videos.html 播放页新增评价卡：讲解内容/讲题节奏/难度感受三维选项+选填文字反馈，真实播放时长累计满15分钟（快进跳段不计、跨次累计）方可提交，提交送20积分（与主站积分中心同库同账本，每日评价积分上限100，每视频每账号/设备限评一次，池写入fail-closed）；评价数据入池 ycgk-veval-v1（计数+最近3条文字反馈，超15万字符自动裁剪）供老师查看；B站视频按页面停留时间累计；图文课不显示评价卡；videos.html?v=20→v21（index/mtest-reg/pdf/_tab4test四处同步）；题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v269→v270：白屏二次修复+群码下线（2026-12-09 站长指令）——①白屏真因：videos.html CSP meta 的 frame-src 仅放行 player.bilibili.com，v267新增的图文课doc内嵌iframe（无论GitHub还是COS来源）一律被CSP拦截致白屏，上一轮COS补传未触及此层；②修复：frame-src 增加 self 与COS桶域名，图文课内嵌页（本站与快通道）均可渲染；③群二维码全线下线（站长指示「群码取消，挂一行公众号就行」）：yc-group-qr.js v6→v7 重写——首页悬浮小卡/个人中心横幅/错题收藏结果页卡片/专项催更卡/独立页底部卡/全屏弹层全部移除并清理旧版残留DOM，仅保留两处纯文字一行「更多资讯关注微信公众号」（个人中心面板顶部、materials/pdf/videos独立页底部），无二维码无按钮不可点，对外API保留空操作兼容；引用参数v6→v7六页同步；④videos.html 缓存参数 v18→v19（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v269→v270；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v268→v269：图文课内嵌页改走COS快车道（2026-12-09 学生白屏反馈）——①根因：常识7集/工程问题5集/判断推理课程包的 kejian/ 图文页只发布到GitHub，COS镜像404；主通道COS优先后学生端页面列表可从缓存渲染，但内嵌iframe请求新文件需直连github.io，国内不通致白屏；②修复：36个课程文件补传COS并逐个匿名读取md5核验一致（changshi 9文件/gongcheng 5页/panduan 22文件含10节MP4与PDF讲义）；③videos.html renderPlay 对 doc 条目iframe加 window.__YC_CDN 前缀（无该变量时用COS桶直链），图文课内嵌页不再依赖github.io可达性；④videos.html 缓存参数 v17→v18（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v268→v269 缓存名与版本注释变更；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v267→v268：站内强推通知「1元体验官·今晚19:00截止」上线（2026-12-09 用户「上架」指令）——①yc-notice.js v3→v4：按钮新增 u 字段，点击反馈后跳转指定页面（本批=体验官活动页 tiyan.html）；②index.html 引用参数 v3→v4；③海报 assets/notice-tyen-deadline.png 代码绘制上传 COS，通知数据写 ycgk-notice-v1；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v266→v267：数量关系·工程问题第1批五集图文课上架（2026-12-09 用户指令）——①videos.html 新增图文课条目支持：VIDEOS 条目新增 doc 字段（纯图文、无视频源时不再回退B站空iframe），renderPlay 对 doc 条目渲染加高内嵌框架（.video-box.doc-box 82vh）加载 kejian/ 同源图文页，列表卡片显示📖图标，videosOf 统计纳入 doc 条目；②新增 kejian/gongcheng-v001~v005.html 五集图文课（每集=视频方向定位+讲义+16题+逐题解析，题目为自行编写改编、不标真题；页面时长口径按用户指令统一为约1～1.5小时）；③数量关系分组新增5条目（kicker=工程问题·第1批），YCGK_NEWS 加12-09上新并按规则保留3条；④videos.html 缓存参数 v16→v17（index/mtest-reg/pdf/_tab4test 四处同步）；仅 videos.html/kejian/五页/sw.js/四处缓存参数，题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* v262→v263：SVG矢量图推600道归库上架（2026-12-08 方案三产线批）——新增 assets/qk-tuitui-131.js（600道，ID tt-70001~tt-70600，SVG矢量程序化渲染产线：骨架JSON→参数化SVG渲染→单图指标独立重算→固定版式拼接→整题终检五步全链路，零文生图AI参与；难度1/2/3=240/240/120，一组图/两组图/九宫格/分组分类各150；22个参数化考点族，骨架签名全库去重，答案分布A157/B151/C125/D167；入库前全库SVG指纹查重零撞题，抽检12道拔高题+各题型样本渲染目检通过）；qbank-index tt154→tt155（total 55215→55815，tuitui 2804→3404）；idmap补600条映射；index.html FALLBACK tt154→tt155；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* 亿成公考 · Service Worker
   1) 视频播放辅助：部分云存储默认域名给视频加"强制下载"响应头，
      这里在浏览器端转发视频请求，去掉该响应头后再交给播放器。
   2) 本站静态资源离线缓存：题库、脚本、样式首次加载后存到本地，
      二次打开不再等国外服务器，秒开；断网也能看已缓存的题。 */
var VIDEO_HOST = 'yicheng-video.oss-cn-beijing.aliyuncs.com';
/* v291→v292：PC全域宽屏化+功能上架（2026-12-10 综合定稿令）——①index.html PC专属SPA v5：Header(Logo+全局搜索+积分/打卡/头像)+Sidebar 220(八视图)+Main两栏(70/30)，hash路由 #/home #/qbank #/special #/wrong #/mokao #/calc #/report #/me，模考大赛整页跳mokao.html不纳入SPA；②答题引擎全重写：题库分片按需加载、逐题判分、study-v1老字段记账（moduleProgress/totalAnswered/totalCorrect/todayAnswered/todayCorrect/wrongQuestions，不写streakDays）、30天去重(ycgk-pc-dedup-v1)、游客超限拦截(YCGuestCap.showLock)、错题本(ycgk-wrong-mastered沿用yicheng-gk-wrong-mastered-v1)、速算训练自包含(ycgk-pc-calc-v1)、考试日期独立键ycgk.examdate.v1；③首页弹窗默认态改不弹（yc-home-popup-v1仅显式allow才弹，总开关保留）；④13个功能页PC宽屏适配（assets/yc-pc-frame.css/js，≥1024px容器1160px+PC导航+隐藏手机返回箭头，<1024px零改动）；⑤学习驾驶舱纯CSS自绘（conic-gradient环形图），零外链依赖；题目数据零改动，模考textdb接口零改动 */
/* v292→v293：PC首页交工整改（2026-12-10 整改令）——①修复P0主区/右栏布局：has-side类加在.yc-mn-in上但选择器写成.yc-mn.has-side .yc-mn-in致栅格恒为1fr 0 0，右栏塌成0宽内容溢出成竖排文字条；选择器改.yc-mn-in.has-side，右栏300px（min-width 260px）；②习惯养成面板横排重做：环形图conic-gradient居中标注正确率，数据2×3网格（累计做题/连续打卡/正确率/总答对/总错题/今日做题），全部文字横排；③模块口径统一六模块（常识/言语/判断/数量/资料/政治理论），图形推理归判断推理专项不单列，首页六大模块repeat(3,1fr)两行、题库刷题页与续刷推荐同步SIX；④顶部横幅改浅灰底#F5F7FA+左绿边条，继续做题按钮改白底绿边描边款，品牌绿占比≤15%；⑤快捷功能6→13个（历年真题/错题重练/专项突破/模考排行/学习报告/积分商城/课程下载/考试详情/拍照讲解/速算训练/每日打卡/备考资料/考后对答案），图标+一句话说明，hover上浮+阴影，圆角14px间距16px边框#E8ECF2；⑥≥1024px零竖排文字（writing-mode全查无），<1024px手机版零改动；仅index.html与sw.js，题目数据零改动 */
/* v299→v300：P0回访态并存修复（2026-12-11 质检回访态整改令）——①根因核实：applyLandingState虽读K_ENTERED，但viewHome()无条件渲染落地页hero（slogan+开始学习），已进入应用刷新后侧栏与落地页hero并存；②落地页/应用态单一真源：viewHome()渲染落地页hero改为仅!appEntered()时执行，K_ENTERED(ycgk.pc-entered-v1)=='1'时落地页DOM一律不渲染；③刷新回访由启动render()统一读K_ENTERED决定渲染哪一态，不依赖点击事件的临时DOM操作；仅index.html与sw.js，题目数据零改动 */
/* v300→v301：跳转体验补充批（2026-12-11 跳转体验补充令，基于BALA两张截图）——①落地页按钮组改三个：开始学习（主按钮渐变高亮）/资料合集/进站必读，点任一按钮直达对应功能页无中间层，删「直接刷题」按钮；②新增 mustread.html 进站必读页（三步上手/学习路径/常见问题/实用入口，素材自研，logo/吉祥物/slogan沿用自有资产）；③侧栏改BALA式分组带组标题：题库练习（专项练习/行测题库/错题本）+学习工具（模考大赛/速算训练/学习报告/图推3D/拍题讲解/视频课/资料合集/考试通告）+首页与个人中心独立项，独立功能页直达不绕路由；④专项练习页重做两栏：左模块列表（每模块标题旁显示已刷/题库量）+右题量选择器（10/20/30/自定义±1–200）+蓝色开始练习按钮，一点直达逐题作答无中间确认页，弱项优先智能选题保留收进右栏底部；⑤跳转原则：落地页按钮/侧栏项/开始练习全部一次到位，K_ENTERED单一真源不变；仅index.html/sw.js/mustread.html，题目数据零改动 */
var CACHE = 'yc-static-v352 /* v351→v352：苹果录不上音二次修复——用户手势内预申请麦克风权限(id d861e5e)，播报后自动开麦可成功；权限被拒点麦克风=重试而非提交 */ /* 
var SWR_PAT = /(index-b34|yc-enhance)\.js$/;
var NETFIRST_PAT = /(qbank-index\.json|qbank-idmap\.json|group_qr_config\.json|yc-group-qr\.js)$/;
var dbg = { fetches: 0, lastError: null, lastStatus: null, log: [] };
function dlog(m){ dbg.log.push((dbg.fetches) + ' ' + m); if (dbg.log.length > 12) dbg.log.shift(); }

self.addEventListener('message', function (e) {
  if (e.data === 'debug' && e.source) {
    e.source.postMessage(JSON.stringify(dbg));
  }
  /* B6：新版本 waiting 中，用户点击更新浮条后才正式激活（不自动抢前台） */
  if (e.data && e.data.type === 'yc-skip-waiting') {
    self.skipWaiting();
  }
  /* 一键更新时通知清空静态缓存，保证下次拿到最新资源 */
  if (e.data && e.data.type === 'yc-clear-cache') {
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k === CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () {
      if (e.ports && e.ports[0]) { try { e.ports[0].postMessage({ done: true }); } catch (err) {} }
    });
  }
});

/* P1-3 离线壳：install 预缓存最小离线资源（首页HTML＋base.js＋样式＋图标，约0.5MB），
   断网首开也能渲染出页面与失败提示，不再白屏；逐项容错，任一失败不阻塞安装。 */
var OFFSHELL = ['./index.html', './base.js', './assets/index-C2M5URtc.css', './assets/ycicon-192-a.png', './assets/yc-track.js', './assets/yc-account.js', './offline.html'];

self.addEventListener('install', function (e) {
  /* v181：无感自动升级——新版本装好立即激活，不再进入 waiting 等学生点更新条；
     页面前台打断由页面端 controllerchange 延后刷新兜底（切后台再刷） */
  self.skipWaiting();
  /* P1-3：预缓存离线壳，逐项容错，任一失败不阻塞安装 */
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(OFFSHELL.map(function (u) {
        return fetch(new Request(u, { cache: 'no-store' })).then(function (r) {
          if (r && r.ok) return c.put(u, r);
        }).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k.indexOf('yc-') === 0; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function trimCache() {
  caches.open(CACHE).then(function (c) {
    c.keys().then(function (keys) {
      if (keys.length > CACHE_MAX) {
        Promise.all(keys.slice(0, keys.length - CACHE_MAX).map(function (r) { return c.delete(r); }));
      }
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request, url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (req.method !== 'GET') return;

  /* ===== 视频代理（原有逻辑，不缓存视频） ===== */
  if (url.hostname === VIDEO_HOST) {
    if (url.pathname === '/__dbg') {
      e.respondWith(new Response(JSON.stringify(dbg), { headers: { 'Content-Type': 'application/json' } }));
      return;
    }
    var range = req.headers.get('range');
    var init = { method: 'GET' };
    if (range) init.headers = { 'Range': range };
    dlog('req mode=' + req.mode + ' dest=' + req.destination + ' range=' + range);
    if (url.pathname === '/test-small.mp4') {
      e.respondWith(
        fetch(url.href, init).then(function (resp) {
          return resp.arrayBuffer().then(function (buf) {
            var h = new Headers();
            ['content-type', 'content-length', 'accept-ranges'].forEach(function (k) {
              var v = resp.headers.get(k);
              if (v) h.set(k, v);
            });
            dlog('test buffered resp ' + resp.status + ' bytes=' + buf.byteLength);
            return new Response(buf, { status: 200, headers: h });
          });
        })
      );
      return;
    }
    e.respondWith(
      fetch(url.href, init).then(function (resp) {
        dbg.fetches++;
        dbg.lastStatus = resp.status;
        dlog('resp ' + resp.status + ' ct=' + resp.headers.get('content-type') +
          ' cl=' + resp.headers.get('content-length') +
          ' cr=' + resp.headers.get('content-range'));
        var h = new Headers();
        ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'].forEach(function (k) {
          var v = resp.headers.get(k);
          if (v) h.set(k, v);
        });
        var status = resp.status;
        if (status === 206 && range === 'bytes=0-') { status = 200; h.delete('content-range'); }
        return new Response(resp.body, { status: status, statusText: resp.statusText, headers: h });
      }).catch(function (err) {
        dbg.lastError = String(err && err.message || err);
        return new Response('', { status: 504, statusText: 'video fetch failed' });
      })
    );
    return;
  }

  /* ===== 本站资源缓存 ===== */
  if (url.origin !== location.origin) return;

  /* 页面导航：v181 改「网络优先 + 1.8s 超时回退缓存」——有网每次打开即最新页面（上架即生效，
     代替学生手动刷新）；网络慢或断网时用缓存秒开兜底，体验不劣化。
     断网兜底链保留：预缓存index → 预缓存offline.html → 内联离线提示页，任何情况不再白屏。
     N5/N7 修复保留：资料文件（.pdf 等）导航不走 SW，交给浏览器原生下载/预览。 */
  if (req.mode === 'navigate') {
    if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return;
    /* 12-12质检整改：网络优先、绝不复用缓存——站长每次改动用户必须立刻看到新版；
       仅网络彻底失败才走 index/offline 预缓存兜底（防白屏），不回退旧页面 */
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          caches.open(CACHE).then(function (c) { c.put(req, res.clone()); trimCache(); });
          return res;
        }
        return caches.match('./index.html').then(function (h) {
          return h || caches.match('./offline.html').then(function (h2) {
            return h2 || new Response(
              '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>亿成公考 · 离线</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#FAF8F2;font-family:-apple-system,sans-serif"><div style="text-align:center;padding:24px"><div style="font-size:40px">📡</div><div style="font-size:16px;color:#4A463F;margin:12px 0 6px">当前无网络连接</div><div style="font-size:13px;color:#8A857C">网络恢复后刷新即可继续刷题</div></div></body></html>',
              { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
            );
          });
        });
      }).catch(function () {
        return caches.match('./index.html').then(function (h) {
          return h || caches.match('./offline.html').then(function (h2) {
            return h2 || new Response('offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
          });
        });
      })
    );
  }

/* 题库索引/idmap：network-first（网络优先，失败回退缓存）——保证删题后学生不再刷到老题 */
  if (NETFIRST_PAT.test(url.pathname)) {
    e.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          caches.open(CACHE).then(function (c) {
            c.put(req, res.clone());
            trimCache();
          });
        }
        return res;
      }).catch(function () {
        return caches.open(CACHE).then(function (c) {
          return c.match(req, { ignoreSearch: true }).then(function (hit) { return hit || Response.error(); });
        });
      })
    );
    return;
  }

  /* 主文件：stale-while-revalidate（命中缓存秒回，有网时后台更新） */
  if (SWR_PAT.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && res.ok) {
              c.put(req, res.clone());
              trimCache();
            }
            return res;
          }).catch(function () { return hit || Response.error(); });
          return hit || net;
        });
      })
    );
    return;
  }

  /* 静态资源（题库/脚本/样式/图片/字体）：缓存优先，命中即秒回 */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var p = url.pathname;
          if (p.indexOf('/assets/') !== -1 || /\.(js|css|png|jpg|jpeg|webp|gif|svg|woff2?|ttf|json|webmanifest)$/.test(p)) {
            caches.open(CACHE).then(function (c) { c.put(req, res.clone()); trimCache(); });
          }
        }
        return res;
      }).catch(function () { return Response.error(); });
    })
  );
});

/* ===== 更新推送（Web Push） ===== */
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  var title = d.title || '亿成公考 · 更新通知';
  var opts = {
    body: d.body || '',
    icon: './assets/ycicon-192-a.png',
    badge: './assets/ycicon-192-a.png',
    tag: 'yc-update',
    renotify: true,
    data: { url: d.url || 'https://ycteacher.github.io/yichenggongkao/' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || 'https://ycteacher.github.io/yichenggongkao/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url.indexOf('yichenggongkao') !== -1) { return c.focus(); }
      }
      return self.clients.openWindow(url);
    })
  );
});
