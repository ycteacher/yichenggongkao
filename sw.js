/* v524→v525：大视频改走CDN缓存（12-23站长令）——全站直连COS的.mp4引用改为www.ycgongkao.top CDN域名（videos.html/assets/sk-videos.js/henan/index.html/henan/daoxue.html 共369处），命中CDN后不再产生COS外网下行流量费；sw仅版本号+1 */
/* v523→v524：yiyuan.html 提交后三层提醒上线（12-23站长令）——①提交成功弹窗文案改为「领取成功！白天留意短信，按短信提示添加助教老师企业微信，老师给你排课，并送你一份专属于你的备考资料。」（弹窗与内嵌两条提交路径同步）；②弹窗关闭后页面顶部出现常驻提示条（白天留意短信→添加助教微信→排课+专属备考资料，本次会话内不消失）；③继续浏览约60秒后再弹一次轻量提醒（同一文案带关闭按钮，sessionStorage 会话频控最多一次）；仅 yiyuan.html 与 sw.js 版本号，0元/老师介绍/弹窗填号流程与题目数据零改动 */
/* v509→v510：申论范文742篇全量上架+全站功能页常驻左侧栏（12-22站长令）——①shenlun-fanwen.html 重写为完整列表+详情页：742篇原创范文（题干选自2008-2026年公开真题，来源真实标注），分类chips（全部/国考/省考/选调生/公安招警）+省考地区二级筛选+关键词搜索+分页加载，详情含真题题干/范文全文/立意点拨/结构批注，hash深链#fw=id；数据分片assets/fanwen-data-1~5.js按需加载并进OFFSHELL预缓存；②yc-pc-frame.js v6→v7：独立功能页≥1024px渲染常驻左侧栏（SB_DATA与index.html同源四组30项，当前页高亮，hash项跳index.html#/路由）；yc-pc-frame.css v1→v2：侧栏样式+主题跟随+全站让位（顶栏/吸顶条left:220px、正文padding-left:220px）；③13个功能页接入frame（shenlun-fanwen/words/gongwen、zhishi-moxie、suishang-listen、ai-review、interview、tuiliu-3d、mustread、ziliao-newbie、shuliang-newbie、live-zone、henan-exam-hub），全站23页引用版本同步v7/v2；手机/平板(<1024px)零改动，iframe内不注入，index.html SPA自带侧栏不重复。题目数据零改动 */
/* v506→v507：P0 改版七项上线（2026-12-22 站长拍板精简方案）——①新增 js/flags.js（全站功能开关）与 assets/yc-action.js（今日动作统一标记 ycAct/ycActDone + 内测名额真实计数 ycRegCount 读 textdb ycgk-reg-v1）；②index.html 首页打卡卡下新增「今日动作」6卡（今日模考/今日河南要情/今日通勤/今日默写/菜鸟闯关/AI批阅，真实完成状态红点/绿勾，点击带 from=home_action）与「内测名额」真实进度条（X/1000·当前注册永久免费，台账读不到整块隐藏，可关闭记当日）；③个人中心新增积分明细入口/打卡累计/内测名额三卡；④henan/index.html 河南站侧栏新增「每日省情·即将上线」空态占位（只放河南站，不放通用区）；⑤ai-review.html 记录卡新增「导出长图」（canvas手绘分享卡+长按保存弹层）与「去刷同考点」（行测→#/special，申论→shenlun.html），生成报告写 ycAct('ai')；⑥suishang-listen.html 播完弹轻量回顾层（有题答题答对+5积分，无题给「去默写」+「标记已听」，不伪造题目），听完写 ycAct('listen')；⑦kaoshi/zhishi-moxie/shuliang-newbie/ziliao-newbie 各加一行 ycAct 埋点（mock/moxie/newbie）；⑧pub 仓库（ycgongkao-pub）资料卡「领完即练」行仅对真实收录 paper_id 的11套显示。题目数据零改动；新文件进 OFFSHELL 预缓存 */
/* v505→v506：QQ群卡片全站下线+电脑版隐藏底部四Tab栏（2026-12-22 站长令）——①删除 index/materials/mtest-reg/pdf/videos 五页的 yc-group-qr.js 注入与 __YC_GQR_PAGE 变量，页内嵌群卡不再渲染；②yc-fourtab.js v2→v3：宽屏(≥768px)不注入底部「刷题/视频/错题/我的」四Tab栏，手机端保留；index/videos/template 引用参数同步 v=3。题目数据零改动 */
/* v497→v498：考场页停用实时排名（2026-12-20 站长令，开考前）——交卷后不再自动公布榜单：rankBox 隐藏、updateRank 置空，获奖名单考后由站长手动公布；kaoshi.html 同步修改。题目数据零改动 */
/* v479→v480：工具页侧栏内嵌+申论基本功填充+图形推理专项重构上线（2026-12-19 站长令）——①人物志/知识默写/申论规范词/申论范文/申论基本功/申论公文格式/申论题库/图推3D/通勤必听/AI批改记录等工具页改侧栏页内切换，左侧边栏常驻不跳新页，落地页快捷入口同步hash路由；②申论基本功重写为9模块27道自研训练题（搜索/随机训练/自评/记录回看）；③图形推理单拎一级模块（与判断推理平级，统计仍归判断推理大类），#/tuitui 闭环页四板块：规律速记/平面专项/3D强化/限时模考（10题8分钟）；判断推理12519题零图推残留，图推池2242道原样；题目数据仅改模块归属标签零改动存量 */
/* v465→v466：图推3D新增AI拆题面板（2026-12-18 站长令）——tuiliu-3d.html 右下角新增「AI拆题」：题图上传/粘贴预览+文字描述，看图走备用通道、文字走deepseek代理自动降级；平板1280/768与手机390截图核验，手机端FAB受页面原有485px布局宽影响部分出界（遗留问题非本批引入）；题目数据零改动 */
/* v491→v492：手机/平板首页顶部新增「模考大赛」横条（置顶第一位），含「进入考场」直达 kaoshi.html 与「报名」直达 mokao.html，16:50 截止倒计时，截止后报名按钮置灰（yc-mobile-ui.js v5→v8、yc-mobile-ui.css v7→v8）。题目数据零改动 */
/* v464→v465：图推3D练习台五模式上线（2026-12-18 站长令）——tuiliu-3d.html 重做：立体拼合（巴拉复刻+去付费墙全免费）、正方体折叠（11模板+折叠动画）、立体切割（截面实时计算）、三视图（含给两视图求第三视图，2027国考83题同构）、真题演练12题；3D初始化失败降级显示部件卡；题目数据零改动 */
/* v448→v449：申论综应第10批各100道上线（2026-12-18）——新增assets/shl-bank-10.js（申论100道shl-901~1000）与assets/zy-bank-10.js（综应100道zy-901~1000），shenlun.html/zongying.html接入分片引用并concat；质量门qc_check新分片dup_title全零（撞题2道已换新场景：上门对峙处置/以噪制噪处置），zy-917~918同案例共材料near_dup设计内保留；在库申论897、综应854；题目数据仅新增零改动存量 */
/* v452→v453：资料分析「粉笔模式」整题改版（2026-12-18 站长令）——①新增 assets/qk-ziliao-groups.js 材料组映射（445组/2049题，构建脚本聚合生成，题目数据零改动）；②index.html：专项练习资料分析行加整题/单题切换（默认整题），startQuizWhole 按材料组出题，renderQuiz 整题模式分屏（PC左右·材料44%独立滚动/手机上下·材料42%独立滚动），顶部计时器+题号进度，材料滚动不压题；③计时器随交卷/退出/路由切换清理 */

/* v471→v472：AI拆题两处升级（12-18站长令）——①选图/拍照/粘贴后先弹框选裁剪层：图上拖红框框住要拆的单题再送AI（一张图连拍多道题可框选其中一道），也可整张都用；②AI识别为六面体折叠题时在回复尾部输出结构化展开图数据（net坐标+faces图案符号），前端解析后出现「载入3D工作台」按钮，一键把拍照题带进正方体折叠工作台折一折。题目数据零改动 */

/* v470→v471：真题演练字母化改版（12-18站长令）——12道展开图真题题干/选项/解析改为「字母+图案名」对照（x叉·o实心圆·S单斜线·D双斜线·c叶片·v弧线·t实心三角·b黑白三角·R黑白矩形·A字母A·blank空白），展开图每格加A-F红色字母角标；「带题去研究」按钮按题型动态显示目标工作台；顶栏「亿成公考」logo改为可点返回首页（保留返回键）。net/faces/ans数据零改动 */

/* v477→v478：常识题库扩容第6批（2026-12-19 出题专家组日更）——新增常识分片 qk-changshi-11（经济常识 cs-jj-9208~9312 共105题、历史常识 cs-ls-9224~9333 共110题、地理常识 cs-dl-9217~9321 共105题，合计320题，module=changshi，官方通说口径）；qbank-index tt186→tt187（total 76230→76550、mergedTotal 76129→76449、changshi 16618→16938）；题目零改动 */
/* v469→v470：合并3D入口（12-18站长令）——电脑侧边栏与落地页、手机/平板首页统一只留「图推3D练习」一个入口，直达 tuiliu-3d.html 新版五模式练习台；原「图形3D强化练习」路由保留但不再露出（yc-mobile-ui.js v4→v5）。题目数据零改动 */
/* v468→v469：手机/平板首页新增「图推3D练习」宽卡直达 tuiliu-3d.html（12-18站长令：手机平板同步上新；yc-mobile-ui.js v3→v4）。题目数据零改动 */
/* v467→v468：图推3D三处升级（2026-12-18 站长令）——①真题演练加「带题去研究」：卡住可把当前真题展开图带进折叠工作台自己折一折找方法，研究完回演练作答；②布局铺满：主区1180→1560px、侧栏330→352px、画布加高；③AI拆题手机/平板加「拍照识图」（capture调起相机，电脑端自动隐藏）+设备建议提示。题目数据零改动 */
/* v466→v467：图推3D AI拆题看图通道切换自家代理（2026-12-18 站长令）——有图时改调 api.ycgongkao.top/api/ai/vision（智谱 GLM-4V-Flash，密钥仅存服务器），替代 pollinations 限速通道；前端新增 compressImg 压图（最长边1000px JPEG 0.8）控制请求体积；文字拆题通道不变。题目数据零改动 */
/* v515→v516：菜鸟专区v3纵向单列改版上线（第0关名词认知+为什么学卡+大卡合并+总复盘+辅助区），sw.js仅版本号+1 */
/* v514→v515：资料分析菜鸟专区挂维护页（2026-12-22晚站长令：改版期间入口锁死），sw.js仅版本号+1 */
/* v446→v447：banana横幅三处改版收尾（2026-12-18 凌晨4点站长语音令）——①修复 v446 遗留作用域bug：buildWhoBar 原声明在 if(appEntered()) 块内，主脚本为严格模式，落地页与进站必读两处调用会 ReferenceError，现提升至 SPA 外层作用域（index.html）；②手机/平板端补齐三处触发：yc-mobile-ui.js buildHome 顶部注入同款横幅（yc-mobile-ui.js v4→v5、yc-mobile-ui.css v2→v3），进站必读与落地页两处由 colMain 渲染天然覆盖移动端；③「认识一下」改红色#C0392B居中、文案重写、删「河南娃」字样（assets/yc-team-intro.js、team.html）；④修复 CACHE 常量历史污染：v443→v444 起版本注释被误拼入缓存名字符串（长达1.2万字符且大量重复），现恢复为注释并置干净缓存名 yc-static-v447；题目数据零改动 */
/* v445→v446：首页「我们是谁」横幅升级（2026-12-18 站长令）——①whoBar 新增代码自绘温馨风 banana SVG 图标（渐变果身+棕色果柄，无AI生图）；②横幅点击由 mustread.html 改为直达 team.html 团队介绍页；③team.html 大标题改为「我们不是一群冷冰冰的机器，我们是平均5年以上教龄的真实的内容、真实的实战老师」；仅 index.html（COS线上版）与 team.html，题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */
/* v436→v437：常识题库扩容第4批（2026-12-17 出题专家组日更）——新增常识分片 qk-changshi-09（经济常识 cs-jj-9001~9105 共105题、历史常识 cs-ls-9001~9110 共110题、地理常识 cs-dl-9001~9110 共110题，合计325题，module=changshi，官方通说口径）；qbank-index tt181→tt182（total 75584→75909、mergedTotal 75483→75808、changshi 15972→16297）；12-16改版后索引由 assets/index-b34.js 动态拉取 qbank-index.json（network-first），index.html 无需联动；题目零改动 */
/* v437→v438：申论综应第9批各100道上线（2026-12-17）——新增assets/shl-bank-9.js（申论100道shl-801~900）与assets/zy-bank-9.js（综应100道zy-801~900），shenlun.html/zongying.html接入分片引用并concat；质量门qc_check新分片hard项全零（撞题6道已换新主题：故宫/京剧/特高压输电/固态电池/光子芯片等）；在库申论797、综应754；题目数据仅新增零改动存量 */
/* v435→v436：申论综应第8批各100道上线（2026-12-16）——新增assets/shl-bank-8.js（申论100道shl-701~800）与assets/zy-bank-8.js（综应100道zy-701~800），shenlun.html/zongying.html接入分片引用并concat；质量门qc_check新分片hard项全零；在库申论697、综应654；题目数据仅新增零改动存量 */
/* v428→v429：申论综应第7批各100道上线（2026-12-15）——新增assets/shl-bank-7.js（申论100道shl-601~700）与assets/zy-bank-7.js（综应100道zy-601~700），shenlun.html/zongying.html接入分片引用并concat；质量门qc_check新分片hard项全零、near_dup=0，拦截6道与第5批同题名科技案例已换新主题；在库申论597、综应554；题目数据仅新增零改动存量 */
/* v426→v427：模考大赛弹窗v6上线（2026-12-15 站长令「这个弹窗一直在，现在就上」）——assets/yc-mockpop.js v5→v6：①内容改版为首届5人获奖名单（名次/尾号/分数/奖品，与mokao.html公布口径一致）+第2次模考大赛12-20（周日）17:00开考倒计时，主按钮直达mokao.html报名页走原有报名流程（开考中进kaoshi.html考场）；②频控放宽：删除sessionStorage会话记忆与24h snooze静默，除已报名(yc-mock-mine-v1有code)/答题进行中/考后外每次进站都弹，×与「先逛逛」仅关闭本次；③保留hashchange收起、埋点mock_popup_show/click与yc-mock-src=popup归因；index.html引用参数v=4→v=6；仅index.html/assets/yc-mockpop.js/sw.js，题目数据零改动 */
/* v425→v426：下线首页「安全通告」弹窗（2026-12-15 站长令「被攻击的那个弹窗不要再弹了」）——index.html 整段移除 yc-sec-notice 弹窗注入脚本（v1/v2 反黑客宣言弹层，原设计点按钮后永久关闭，但部分浏览器环境清存导致反复弹出）；sec-notice.html 完整公告页保留可手动访问；题目数据零改动 */

/* v424→v425：手机/平板刷题入口同步PC档位（2026-12-14 站长令）——yc-mobile-ui.js：刷题模块六宫格/图形推理/图形3D/专项练习改直达SPA档位视图（#/qbank、#/graph3d、#/special），先选难度档（初出茅庐/渐入佳境/登峰造极）再开练，与PC一致；mokao.html：第2场模考口径同步（12月20日17:00开考、新奖品、首届获奖公告）；index.html与assets/index-b34.js零改动；题目数据零改动 */ /* v422→v423：菜鸟专区视频学习页改版（2026-12-14六号修改令）——①视频区重做：画面撑满播放器不留黑边（object-fit:cover+16:9自适应高度），新增标准播放器控制条（明显播放/暂停按钮+可点击拖动进度条+分段节点+音量滑条/静音+倍速1.0x/1.25x/1.5x/2.0x走video.playbackRate+全屏），识别它/最笨第一步/变体长什么样三段仅作进度条分段节点与视频下方章节按钮，不替代播放按钮；②随堂题A/B/C/D改清晰大按钮，答对立绿/答错立红即时反馈，删掉未作答时灰色「请选择答案」长条（idle态整条隐藏，retry/next/wait/pass四态保留），讲义/随堂题Tab选中态高亮加强；③三栏布局调匀（平板200/1fr/240、桌面240/1fr/300），右侧解析不被截断，PC铺满、平板三栏、手机单列；④闯关门控（视频峰值≥80%+答对题）、localStorage键、积分、错题本、片段讲解机制零改动；现片源1280x720，1080P片源需重新生成，不在本轮范围 */
/* v421→v422：菜鸟专区全页字体统一（2026-12-14五号修改令）——①去掉倒计时数字/统计大数/积分/奖励分的Georgia衬线与成哥头像的楷体装饰字，全页统一系统无衬线；②清除badge/按钮/标签/卡片等处letter-spacing字距装饰；③小字统一不小于12px（tagx/勋章注/步骤注/相邻关标签/避坑注/视频角标11~11.5px→12px）；④倒计时数字与单位补tabular-nums等宽，走秒不跳动；闯关逻辑与题目数据零改动 */
/* v420→v421：菜鸟专区首页二轮修订（2026-12-14施工令）——①当前关扩为满栏大学习面板：视频/核心一步/随堂题三列实操+下方三步进度（看视频→看讲义→做对题）+通关奖励卡+本章必考题型清单+成哥提示（取当前题易错点）+相邻关卡预览，左下空白填满、左右两栏底部对齐；②7章路径PC端一行7个网格铺开不横向滚动（平板4列、手机恢复横滑）；③口径统一：头部「共保底X分」=已上架章节节数×5（与各章卡片保底分一致）；④菜鸟避坑改为第1章和差倍比相关并标注预习提示；⑤移除右栏底部孤立红色继续学习按钮（主按钮保留在Banner），状态叫法统一进行中/未解锁/规划中；闯关逻辑与题目数据零改动 */
/* v419→v420：菜鸟专区首页满版改版（2026-12-14施工令）——①shuliang-newbie.html 首页重做为通栏Banner+左主学习区+右辅助栏+底部三模块满版布局，深蓝墨+金/朱砂配色；②新增7章关卡卡片路径、当前关试看视频/讲义/随堂题三卡实操预览（预览不计进度）；③右侧保底分进度卡/菜鸟避坑/错题本/打卡动态/答疑入口；④今日保底任务/零基础承诺/通关成就；⑤倒计时改四格实时走秒；⑥PC铺满90%+、平板两栏、手机单列；闯关逻辑与题目数据零改动 */
/* v413→v414：数量菜鸟专区首页丰满度与陪伴感升级（2026-12-14施工令）——①shuliang-newbie.html仅改首页入口屏viewHome：Banner新增成哥陪跑行（微缩头像+每天只学一点点考场多拿保底分）；主体改6:4双栏（≥1280与900-1279均双列，<900单列路径在上）；路径节点当前关加▶当前学习呼吸标识、锁头下加极小灰字「学完上一关自动解锁，别急」（手机端收为图例下通栏提示）；右侧「每节怎么学」换三步法卡（看视频/做随堂题/看解析）+全局进度条（已拿下X个保底分，绿蓝渐变）；继续学习保持大蓝钮，看通关地图弱化为文字链，下方新增成哥叮嘱虚线卡；②index.html入口卡与快捷入口文案改「零基础小白必进：菜鸟专区/数学不好？优先来这里磨！跟着路径走，保证必拿分！」；闯关逻辑与题目数据零改动 */
/* v434→v435：常识题库扩容第3批（2026-12-16 出题专家组日更）——新增常识分片 qk-changshi-03（生活百科 cs-bk-9001~9140 共140题、科技数码 cs-kj-9001~9134 共134题、自然科学 cs-zr-9001~9135 共135题，合计409题，module=changshi，官方科普口径）；qbank-index tt178→tt179（total 57658→58067、mergedTotal 57644→58053、changshi 10822→11231）；12-16改版后索引由 assets/index-b34.js 动态拉取 qbank-index.json（network-first），index.html 无需联动；题目零改动 */
/* v411→v412：常识题库扩容批（2026-12-14 站长出题组命令）——新增常识分片 qk-changshi-02（健康卫生150题 cs-hl-9001~9150、安全急救150题 cs-aq-9001~9150、食品常识150题 cs-sp-9001~9150，共450题，module=changshi，官方科普口径）；qbank-index tt177→tt178（total 57208→57658，changshi 10372→10822）；index.html FALLBACK tt177→tt178；题目零改动 */
/* v410→v411：资料专区整改批（2026-12-14 站长出题组命令）——①materials.html：删除「12月押题卷」独立分区（12·6已考完），25条江苏/山东/浙江/北京冲刺卷与讲义迁入省考分区顶部「冲刺卷（江苏/山东/浙江/北京）」小节，1条12·6对答案专区残留条目删除；分区重排为 国考→省考→事业编（A-E类）→军队文职→三支一扶→央国企，导航同步；②files/下89个资料HTML页全部注入右下角「⬇ 保存资料」浮动下载按钮（fetch当前页→Blob→按标题下载，失败提示浏览器菜单保存），打开即可保存；③interview.html PC端宽屏适配：对话区/底栏/欢迎页按860-960px居中，题库选择卡三列，不再手机窄条铺满；仅materials.html/interview.html/files/*.html与sw.js版本号，题目数据零改动 */
/* v408→v409：数量菜鸟专区视觉改版+进场欢迎卡上线（2026-12-14 站长批准草图后加欢迎卡令）——①shuliang-newbie.html：横幅渐变蓝+逻辑网格暗纹+数学符号+挠头小人SVG插画、菜鸟二字金黄、倒计时橘色胶囊（窄屏收日期）、7章路径卡浅底纹+图标状态重做（绿底白勾/蓝底呼吸光晕/锁头加深+未解锁小字）+图例放大、怎么学卡浅黄虚线底、主按钮渐变加投影、左右边距16→12内容区480→540、底部Tab隐藏（我的入口移首页右上）；②新增进场欢迎卡：PC居中弹窗/手机底部抽屉，半透明遮罩背景暂停交互，首次进入自动弹出，点「我懂了，开始学习」或✕关闭后当天不再弹（localStorage ycgk-newbie-welcome-v1 按日期记忆），文案一字不改；仅 shuliang-newbie.html 与 sw.js 版本号，题目数据零改动 */
/* v396→v397：难度三档练习上线（2026-12-14站长令「不要再说简单中等困难，起个别的名字」）——①专项练习六模块每行新增难度档选择：全部/初出茅庐/渐入佳境/登峰造极，选中档位开始练习按diff过滤出题（diff:1→初出茅庐 2→渐入佳境 3/4→登峰造极），档位标签带提示；②图形3D强化练习档位同步换名（中等难度→渐入佳境/困难难度→登峰造极），过滤逻辑diff>=3归入登峰造极；③政治理论2960道补diff标注（理解类默认渐入佳境、名言哲理蕴含类登峰造极、直白识记类初出茅庐，题目ID/题干/答案零改动）；④startQuiz空档兜底：所选档位无题时提示并按全部出题；⑤脑库题图入仓ttimg-nk/（3049张webp）与93分片外链改写随本批已上线；仅index.html与sw.js与qk-zhengzhi分片 */ /* v317→v318：资产通道恢复 COS 优先（2026-12-11 站长令，学生反馈特别慢）——github.io（Fastly）国内实测 index.html 25~30s/超时，COS 0.3s；镜像已补齐至 tt170（45a1832→HEAD 共11个差异文件：index-b34/qbank-index/qbank-idmap/qk-tuitui-135/qk-naoku-31/qk-naoku-86/yc-mascot-chengcheng/yc-mobile-ui.css/yc-mobile-ui.js/index.html/sw.js，逐个匿名读取 md5 核验一致）；index/mtest-reg/_tab4test 三页 ycAsset 切回 COS 优先（ycCdnFallback 回退本站相对地址），索引双源赛跑＋双源取版本最大值（v266）保持不变防降级；sw.js 与 index.html 仍留 GitHub Pages 同源，COS 亦同步一份供直链入口；题目数据零改动 */
/* v311→v312：手机端内页UI第二轮美化·统一视觉（2026-12-11 站长令「颜色太花了，UI调整美观高大上一点」）——仅 assets/yc-mobile-ui.css 末尾追加独立@media(max-width:1023px) v2段（162行，共661行）：①页面底色暖米→冷灰蓝#F5F7FA（body.yc-ui/.page-shell/React壳.bg-#F7F4EF/顶栏）；②刷题页7张渐变横幅与JS注入卡（beta/video/fb/sprint/yiyuan/scan/dui/sk/yuce/zf/mock/duisk/countdown）统一白卡+轻阴影+绿动作；③顶栏计划/安装药丸、今日计划FAB、头像「刷」块、速算横幅、随机组卷卡红渐变收敛为墨蓝#1F2A44系；④专项徽标/每日积累卡动作红→墨蓝或绿；⑤我的页米黄底→#F5F7FA、profile蓝渐变→墨蓝证书卡、四色图标块统一浅灰+navy、小节标绿；⑥深色模式全套同步。功能零改动，题目数据/textdb接口零改动，吉祥物成成/#mokao/图形题/弹窗默认不弹/<1024px外零影响，PC端(>1023px)天然隔离 */
/* v312→v313：图形3D强化练习专项上线+3道重复题物理删除（2026-12-11 站长令）——①index.html侧栏/首页chip「图推3D」更名「图形3D强化练习」，路由由嵌入kongjian.html改为专项练习页viewGraph3D：题源=图推题库按考点__sub过滤立体类（折纸盒/三视图/截面/立体拼合/空间重构等，平面拼合等纯2D题留在普通图推），左栏难度档实时统计（中等/困难，简单0不显示），右栏题量选择复用yc-sp样式，开始后走startQuiz新filterFn参数过滤+quiz.label自定义标题；②专项练习页图形推理模块新增难度筛选行（全部/简单/中等/困难）；③物理删除3道重复题：tt-38051（qk-tuitui-135剩387）、nk-1709（qk-naoku-86剩19）、nk-0616（qk-naoku-31剩19），备份.tmp/backup_dup3_20261211/，tt-38054因index-b34.js押题卷引用5处保留、nk-0589与nk-0616为爬兽逻辑题两自洽版本保留其一；qbank-index tt169→tt170（total 55449→55446、tuitui 2245→2242、三分片count/bytes更新）、index.html FALLBACK联动tt170；题目仅删3道，其余ID/题干/答案零改动 */
/* v307→v308：手机端/平板UI重构上线（2026-12-11 站长令「直接上线」；v307已被远端db282c6总监完工批占用，本批顺延v308）——①新增 assets/yc-mobile-ui.css（499行）与 assets/yc-mobile-ui.js（413行）：样式全收@media(max-width:1023px)，色板换新（主色#1F2A44/强调#15803D/朱红仅错题关键答案，去紫去亮蓝去渐变）、新首页（打卡大卡+进度环+六模块2×3+图推/错题宽卡+四宫格+数据两卡）、底部5Tab（首页/刷题/专项/报告/我的）、低频功能21项收进我的页分组、平板≥768px模块3列四宫格4列内容900px居中、深色模式跟随；②JS仅≤1023px运行，body级覆盖层不触碰React壳，入口全走点击代理（findEntry文本匹配+viaHome跨视图），打卡写checkin-v1（UTC日期≤60条），进度环/正确率/累计读study-v1原口径；③index.html仅加2行引用（246-248行）；④已验：390/768新UI正常、1024回落PC、1280 PC零影响、打卡写入与代理跳转通过、无pageerror；题目数据零改动 */
/* v293→v294：PC首页二次整改批上线（2026-12-10 二次交工整改令）——①P0-1侧边栏8项路由复核：8项hash路由本就全部实装（首页/题库/专项/错题本/模考/速算/报告/个人中心），质检所现「只有2项能点」根因=模考弹窗+备考方向引导层叠遮挡点击，P0-4修复后即通；②P0-2图推题图形渲染：renderQuiz新增yc-q-fig渲染题干fig字段（COS题图含题干与ABCD选项图形），388道图推题全部带图；③P0-3模考大赛改内部路由#/mokao：mokao.html原页iframe内嵌（textdb报名接口零改动，12-13活动保护），左侧导航+顶部header保持；④P0-4模考弹窗yc-mockpop.js v3→v4：默认不弹，仅点模考入口（侧边栏/首页横幅）时弹，暂不参加/×后写yc-mockpop-snooze-v1 24小时不再弹，首页顶部新增模考横幅入口；⑤P0-5 LOGO修复：.yc-hd .yc-logo覆盖基类36x36红色渐变背景与固定宽高，红块不再遮挡「亿成」二字；⑥P1-6首页信息架构重做：模考横幅→Hero区（品牌标语+开始刷题/资料合集/讲堂三CTA）→今日计划卡（20题目标+进度+直达）→学习打卡卡（7天日历+连续天数）→核心入口4大卡（题库/专项/申论/模考），保留六大模块+快捷功能+右栏习惯养成/六模块正确率/每日时政，冷调蓝灰#F5F7FA品牌绿≤15%；仅index.html/sw.js/assets/yc-mockpop.js，题目数据零改动 */
/* v289→v290：PC首页v3上线（slogan「亿往无前一举成公」扶正+首屏上岸动画场景+飘浮徽章+排版优化，站长反馈改，2026-12-10） */
/* v291：PC首页v4（2026-12-10 站长令+WK方案）：①弹窗总开关 yc-home-popup-v1——喜报/安装引导/新手引导三套自动弹窗总共只弹一次，关闭或弹出后永久记住不再自动弹；首启安装提醒改非模态气泡（窄屏避让底栏），全屏安装引导保留给手动入口；②PC导航新增「装到桌面」按钮；③首屏重排：Hero压扁（插画静态化200px、撤4枚飘浮徽章、数据带并入副标一行、登录后「免费注册」变「继续学习」）→ 继续上次钩子（读本地续做记录）→ 今日必做4大入口（含最弱项引导语，≥20题才点名）→ 我的备考扁条（空态「做10道题生成备考画像」+开始摸底）→ ↓更多工具暗示 → 原8卡收敛为「更多工具」文字链接条；④新增板块深色/护眼主题适配；题目数据零改动 */ /* v287：图推全量放开（今日任务不再过滤图推题），空间构造拦截保留（2026-12-10站长指令） */
/* v277→v278：图推题库整体换库（2026-12-10 站长指令「全给我删掉，一道都不想看见」+「现在就去入库，统一全部上架」）——①下线旧图推全量：qk-tuitui-92~99（不在索引的死文件）、100~129、131共39个分片物理删除（git历史与tt_backup_replace_20261210全字段备份可恢复），在线tuitui 2281道清零（含12-06散点查重后存留的128/129分片与12-08矢量批131分片）；②新上架三批预审通过题1394道：qk-tuitui-132（12-07批321道）、133（12-08批539道）、134（12-09批534道），产线共生成1551道，机器解算闸口（gates_v3）拦截157道黑点解析失败题宁缺毋滥不入库；渲染拼版三批逐版目检通过（无空白题干/无溢出/考点分布正常）；③12-07批117道与在线旧分片129撞号（tt-34002~34144区间），整体重排至空闲号段tt-37002~37118避免学生错题本旧引用指向不同新题；④qbank-index tt159→tt160（total 55192→54305，tuitui 2281→1394）；idmap删旧tuitui映射2804条、补新1394条；index.html FALLBACK tt159→tt160；⑤qk-tuitui-material.js只读素材库不入索引不随动；闸口查重指纹后续以新库为基准自动重建 */ /* v276→v277：图推散点计数题查重下线（2026-12-10 用户指令「查重复题型重复的题全部删除」）——用户困难档随机15题大量重复（截图=元素换算2/5/8散点族），溯源=分片128/129散点计数模板367道在线题仅48种构图；按构图签名去重：48种各留1道（优先保留押题卷引用题），下线319道（分片128退220/分片129退99；难度简单77/中等136/难77/比较困难29）；status=offline业务下线不物理删除，idmap保留保收藏报错回查；qbank-index tt157→tt158（total 55511→55192，tuitui 2600→2281，qk-tuitui-128 count 593→373、qk-tuitui-129 count 339→240）；index.html FALLBACK tt156→tt158；退回备份 .tmp/backup_scatter_dedupe_20261210/；qk-kongjian-01.js无未提交改动 */
/* v275→v276：视频评价功能上线（2026-12-10 站长指令）——videos.html 播放页新增评价卡：讲解内容/讲题节奏/难度感受三维选项+选填文字反馈，真实播放时长累计满15分钟（快进跳段不计、跨次累计）方可提交，提交送20积分（与主站积分中心同库同账本，每日评价积分上限100，每视频每账号/设备限评一次，池写入fail-closed）；评价数据入池 ycgk-veval-v1（计数+最近3条文字反馈，超15万字符自动裁剪）供老师查看；B站视频按页面停留时间累计；图文课不显示评价卡；videos.html?v=20→v21（index/mtest-reg/pdf/_tab4test四处同步）；题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v269→v270：白屏二次修复+群码下线（2026-12-09 站长指令）——①白屏真因：videos.html CSP meta 的 frame-src 仅放行 player.bilibili.com，v267新增的图文课doc内嵌iframe（无论GitHub还是COS来源）一律被CSP拦截致白屏，上一轮COS补传未触及此层；②修复：frame-src 增加 self 与COS桶域名，图文课内嵌页（本站与快通道）均可渲染；③群二维码全线下线（站长指示「群码取消，挂一行公众号就行」）：yc-group-qr.js v6→v7 重写——首页悬浮小卡/个人中心横幅/错题收藏结果页卡片/专项催更卡/独立页底部卡/全屏弹层全部移除并清理旧版残留DOM，仅保留两处纯文字一行「更多资讯关注微信公众号」（个人中心面板顶部、materials/pdf/videos独立页底部），无二维码无按钮不可点，对外API保留空操作兼容；引用参数v6→v7六页同步；④videos.html 缓存参数 v18→v19（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v269→v270；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v268→v269：图文课内嵌页改走COS快车道（2026-12-09 学生白屏反馈）——①根因：常识7集/工程问题5集/判断推理课程包的 kejian/ 图文页只发布到GitHub，COS镜像404；主通道COS优先后学生端页面列表可从缓存渲染，但内嵌iframe请求新文件需直连github.io，国内不通致白屏；②修复：36个课程文件补传COS并逐个匿名读取md5核验一致（changshi 9文件/gongcheng 5页/panduan 22文件含10节MP4与PDF讲义）；③videos.html renderPlay 对 doc 条目iframe加 window.__YC_CDN 前缀（无该变量时用COS桶直链），图文课内嵌页不再依赖github.io可达性；④videos.html 缓存参数 v17→v18（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v268→v269 缓存名与版本注释变更；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v267→v268：站内强推通知「1元体验官·今晚19:00截止」上线（2026-12-09 用户「上架」指令）——①yc-notice.js v3→v4：按钮新增 u 字段，点击反馈后跳转指定页面（本批=体验官活动页 tiyan.html）；②index.html 引用参数 v3→v4；③海报 assets/notice-tyen-deadline.png 代码绘制上传 COS，通知数据写 ycgk-notice-v1；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v266→v267：数量关系·工程问题第1批五集图文课上架（2026-12-09 用户指令）——①videos.html 新增图文课条目支持：VIDEOS 条目新增 doc 字段（纯图文、无视频源时不再回退B站空iframe），renderPlay 对 doc 条目渲染加高内嵌框架（.video-box.doc-box 82vh）加载 kejian/ 同源图文页，列表卡片显示📖图标，videosOf 统计纳入 doc 条目；②新增 kejian/gongcheng-v001~v005.html 五集图文课（每集=视频方向定位+讲义+16题+逐题解析，题目为自行编写改编、不标真题；页面时长口径按用户指令统一为约1～1.5小时）；③数量关系分组新增5条目（kicker=工程问题·第1批），YCGK_NEWS 加12-09上新并按规则保留3条；④videos.html 缓存参数 v16→v17（index/mtest-reg/pdf/_tab4test 四处同步）；仅 videos.html/kejian/五页/sw.js/四处缓存参数，题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* v262→v263：SVG矢量图推600道归库上架（2026-12-08 方案三产线批）——新增 assets/qk-tuitui-131.js（600道，ID tt-70001~tt-70600，SVG矢量程序化渲染产线：骨架JSON→参数化SVG渲染→单图指标独立重算→固定版式拼接→整题终检五步全链路，零文生图AI参与；难度1/2/3=240/240/120，一组图/两组图/九宫格/分组分类各150；22个参数化考点族，骨架签名全库去重，答案分布A157/B151/C125/D167；入库前全库SVG指纹查重零撞题，抽检12道拔高题+各题型样本渲染目检通过）；qbank-index tt154→tt155（total 55215→55815，tuitui 2804→3404）；idmap补600条映射；index.html FALLBACK tt154→tt155；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* v433→v434：AI面试官interview.html三栏工作台上线（COS侧v431→v434顺延，并入COS侧v433模考卡修复批次）（2026-12-16 站长令「铺满全屏」）——首页三栏（左考区导航/中五大考区卡片+随机抽题/右成哥叮嘱+三步练法+最笨保底框架）+练习工作台三栏（考官区/打字·语音·提纲作答区/AI互动三步折叠），免责收进练习说明弹层，每考区独立练习统计；仅interview.html与sw.js版本号，题目数据零改动 */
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
/* v361→v362：AI面试官二次录音事故根治（2026-12-12 04:30站长自用再次录不上）——iOS录音是audio/mp4(m4a)，旧代码decodeAudioData+lamejs本地转mp3在iOS必崩返回空；腾讯云一句话识别原生支持m4a，改m4a直传base64跳过本地转码；云端错误回显；提示控制50秒内(60s上限)。仅interview.html/sw.js，题目数据零改动 */
/* v362→v363：AI面试官长答不限时（2026-12-12站长问「以后只能50秒以内吗」）——腾讯云一句话识别单次≤60s，改为录满40秒自动切段、后台识别、同一流无缝续录、提交按段序拼接；考生说多久都行不用卡时间。仅interview.html/sw.js，题目数据零改动 */
/* v392→v393：AI聊天+AI面试官每日5次限额+商城次数包（2026-12-13 站长令）——①ai-chat.html 每日免费5次：localStorage键ycgk-aichat-quota-v1存{date,free,extra}，模型成功返回才扣次（失败重试不扣），跨天自动重置，顶部提示条显示剩余次数，用完发送按钮禁用并引导去积分商城；②interview.html 每日免费5次批改：键ycgk-interview-quota-v1，AI批改成功返回评分卡才扣次，跨天重置，用完禁用完成作答；顺带修复initEp只认付费端点的问题，Pollinations免费通道提为第一通道、DeepSeek降为兜底；③index.html 积分商城新增「AI 对话次数包」（50分，可重复兑换），兑换成功当日AI对话次数+10（写ycgk-aichat-quota-v1的extra，当日有效），兑换成功页定制即时生效提示；仅ai-chat.html/interview.html/index.html/sw.js，题目数据零改动 */
/* v391→v392：12-13晚六项反馈修复批（2026-12-13 站长令）——①体验官计划「提交申请(+50积分到账)」点不动修复：根因=全页39处$('id')简写从未定义（$ is not defined）+rd/wr定义在同步模块闭包内体验官视图够不着（rd is not defined），主脚本开头统一定义window.$、rd/wr定义后全局暴露window.rd/window.wr，实测提交成功+50积分到账零报错；②做题星标补齐：runQuiz弹窗（整套卷子/模拟卷/随机组卷通道）此前无收藏按钮，进度行新增☆收藏/★已收藏按钮，读写yicheng-gk-fav-v1与逐题练习/React刷题同库；③萌萌AI加关闭：ai-chat.html右上角新增✕（内嵌时返回上一页、直接打开时回首页），PC漂浮球面板新增「不再显示」永久关闭（localStorage ycgk-aifloat-off-v1），AI答疑页提供恢复入口；④新增renwu.html公考人物志（18位申论面试人物素材：事迹+适用主题+运用示范，主题筛选+搜索），shenlun.html新增入口卡片；仅index.html/assets/yc-aifloat.js/ai-chat.html/shenlun.html/新增renwu.html，题目数据零改动 */
/* v400→v401：数量菜鸟专区满版骨架上线（2026-12-14 站长令「数量关系菜鸟专区做满版」）——shuliang-newbie.html 五屏重做：专区首页渐变蓝Hero+倒计时徽章+7节点横排路径+继续学习主按钮；通关地图竖线时间线+规划章灰态+锁定章toast；章页面包屑4级+节卡；学习页视频占位+三段进度条+即时练+解法卡答案朱红+错题本；我的页进度环+通关卡；三端断点768/1100（桌面1000px双列）；口播稿接口预留（shuliang-newbie-scripts-v1.json 待放入 site_data_json/newbie-shuliang/ 自动接上）；题目数据零改动，仅该独立页与sw版本注释 */
/* v401→v402：第2次模考定档12-14晚19:00+首届获奖名单公布+奖品升级带图（2026-12-14 站长令「公布一下前5名…带上图」）——新增获奖公告块yc-mo-winners（前5名脱敏手机号+成绩，后台通知索要地址邮寄）；第2次模考定档12月14日（周一）19:00-21:00，OPEN_AT/END_AT等六处日期联动；奖品升级小米平板/米家空气净化器/小米手表，代码绘制SVG三张+奖品卡带图；深色主题适配获奖公告块；仅index.html/sw.js/三个新SVG，题目数据零改动 */
/* v403→v404：模考页获奖名单补全与第2次模考改期（2026-12-14 站长令）——①板块顺序调整：奖品设置提到最前，其后为首届获奖名单（每名新增做题用时与地区两列，数据取自成绩池du字段；地区为补录展示数据），名单下方新增「已站内通知，抓紧填写收货地址」提示，第2次模考（倒计时+Hero+考试安排+报名）整体移到获奖名单之后；②第2次模考改期：12月14日19:00→12月20日（周日）17:00–19:00，OPEN_AT/END_AT、页面副标题、Hero、考试安排、报名截止16:50、首页入口卡共八处联动；仅index.html与sw.js，题目数据零改动 */
/* v404→v405：模考获奖行用时地区前置（2026-12-14 站长令「往前面放放，根本不明显」）——获奖行改为「名次 手机号 · 用时 · 地区 …… 成绩」：用时与地区紧跟手机号左对齐展示（13.5px加粗深色），成绩独占行尾，不再挤在行最右侧；仅index.html与sw.js，题目数据零改动 */
/* v405→v406：题库难度真分区+做题页档位选择（2026-12-14 站长令「每个板块全部都要分区，把难易题自己判断分成不同区域，不要瞎糊弄人」）——①难度重判：教师2273题/央国企2093题/图推383题此前全标渐入佳境一档（等于没分区），按考点逐类人工判定重标（教师：人物/速记/常识/法规=初出茅庐1116、概念/理论/管理=渐入佳境930、德育教学专题/问题解决/案例=登峰造极227；央国企：名录/时政/校招常识=初出茅庐681、科技法律政治经济=渐入佳境1179、经济管理类=登峰造极233；图推：属性位置样式基础=初出茅庐100、数量运算遍历=渐入佳境193、立体拼合=登峰造极90），仅改diff元数据，题目ID/题干/答案零改动；②qbank-index tt176→tt177，11个分片bytes同步；③题库刷题页新增难度档选择条（全部/初出茅庐/渐入佳境/登峰造极，选中后开始刷题按档过滤，空档toast兜底按全部出题），PC/平板/手机同页同步生效；仅index.html/sw.js/assets/qbank-index.json/11个分片 */
/* v443→v444：草稿纸恢复并优化+全局计时补齐（2026-12-17站长令）——yc-draft.js v5：手机端恢复草稿纸（默认收起小圆钮不挡题干）+新增打字/手写切换（按题分开保存）+兼容PC逐题练习页；yc-enhance.js v34：PC逐题练习顶栏时钟（正/倒计时可选+暂停/继续/重置+交卷退出停止报用时）+申论综应页浮动时钟（倒计时默认30/60/90/120/150分可切+交卷批阅停止报用时）+手机包做题页总用时补正倒切换与重置；shenlun/zongying脚本参数v33→v34；index.html仅抬资源版本参数V33→V34，题目数据零改动；前批：申论综应作答页改单栏文档流（12-17站长令：取消左右分栏，标题→材料→要求→稿纸→批改从上到下排列，稿纸铺满整行自动下延，无浮动无遮挡；shenlun/zongying同步，三端实测无重叠，题目数据零改动） 申论综应批改页布局修复：取消右栏作答卡sticky悬浮吸顶（滚动时浮起压住批改结果，维度条/采分点/参考答案被遮挡截断），改固定分栏正常文档流，shenlun/zongying同步，题目零改动；前批：河南专区五科目资料上架：henan/index.html接入省考9条/事业编6条/国考13条/军队文职12条/三支一扶14条真实资料（files/直链下载+在线阅读），四科备考指南内嵌（#/guide路由），央国企占位保留；v439：申论综应第9批：新增shl-bank-9（申论100道shl-801~900）+zy-bank-9（综应100道zy-801~900），质量门全过，shenlun/zongying两页接入分片引用，题目零改动；v435：常识题库扩容第3批常识题库扩容第3批：新增qk-changshi-03（生活百科140+科技数码134+自然科学135共409题，module=changshi），qbank-index tt178→tt179（total 57658→58067，changshi 10822→11231），索引由index-b34动态拉取无需改index.html，题目零改动；v434：AI面试官三栏工作台：interview.html网页版重构（首页三栏+练习工作台三栏+免责收进练习说明弹层，提交15fb1b4）+并入COS侧v433批次（首页模考卡倒计时卡死修复+报名信息更新为12月20日17:00开考，2026-12-15），清缓存让学生端刷到新版；存量题目零改动；/* v430 申论综应第6批：新增shl-bank-6（申论100道shl-501~600）+zy-bank-6（综应100道zy-501~600），质量门查重通过上线，shenlun/zongying两页接入分片引用；存量题目零改动；/* v424→v425：手机端刷题入口直达档位视图（yc-mobile-ui.js v4）+模考页第2场口径（mokao.html），2026-12-14 站长令 */
/* v447→v448：弹窗整治与浮窗下线批（2026-12-18 凌晨站长令）——①模考大赛弹窗 v6→v7：恢复会话频控，本次浏览自动弹最多一次，×/「先逛逛」/点遮罩关闭后写 sessionStorage（yc-mockpop-sess）本次浏览不再自动弹，关标签页失效下次进站照常弹一次，主动入口不受影响（assets/yc-mockpop.js，index.html 引用 v=6→v=7）；②修复「每次登录都逼改名字」：yc-account.js v22→v23，本地昵称为空时先查云端用户池，云端有昵称直接接回本地不再弹补设弹窗，云端确实没有才弹（云端读取失败本次不打扰）；index.html 引用 v=21→v=23；③PC右下角萌萌AI浮球下线：移除 index.html 的 yc-aifloat.js 引用（站长令「早已经说过了就是不改」）；④手机端左下角进群悬浮小卡下线：yc-group-qr.js v11→v12 ensureHomeCard 直接返回，页内嵌卡保留，index.html 引用 v=11→v=12；⑤右下角「今日计划」浮窗下线：index.html FAB 创建 IIFE 直接返回；仅 index.html/assets/yc-mockpop.js/assets/yc-account.js/assets/yc-group-qr.js/sw.js，题目数据零改动 */
/* v449→v450：申论综应第10批各100道上线（2026-12-18）——新增assets/shl-bank-10.js（申论100道shl-901~1000）与assets/zy-bank-10.js（综应100道zy-901~1000），shenlun.html/zongying.html接入分片引用并concat；质量门qc_check新分片dup_title全零（撞题2道已换新场景：上门对峙处置/以噪制噪处置），zy-917~918同案例共材料near_dup设计内保留；在库申论897、综应854；题目数据仅新增零改动存量 */
/* v450→v451：banana三处横幅文案重写+弹窗永久关闭+团队介绍配照片（2026-12-18 站长令）——①index.html三处横幅（buildWhoBar共用）文案重写「我们是谁｜20位实战老师，平均教龄5年以上/深耕公考教研10年，只教考场上敢下笔的真本事」，认识一下红色居中保持；②mustread.html顶部横幅升级为banana图标+新文案+红色认识一下按钮（与首页一致），并修复手机端横幅文字列零宽导致的一字一行（grid布局去除flex残留width:0）；③assets/yc-team-intro.js v2：「亿成老师是谁」删拆字解释改直叙+配本人照片t01-v2.jpg（图上文下/PC左图右文），mustread/team引用版本v4/v6；④assets/yc-mockpop.js v8：×/先逛逛/遮罩关闭一次写localStorage(yc-mockpop-closed-v1)永久不再自动弹，主按钮仅本次，主动入口不变，index引用v8；题目数据零改动 */
/* v453→v454：申论答题页左右分屏+20位老师照片墙（2026-12-18 站长令）——①shenlun.html：PC(≥1024px)作答页改左右分屏，左栏材料+要求（45%，独立滚动吸顶）、右栏稿纸作答（55%，写满在自己格内往下滚），两栏互不推挤不遮挡，批改结果通栏在下；手机/平板<1024px保持单栏文档流不变；②assets/yc-team-intro.js v3：新增「20位实战老师」照片墙（20张照片全量展示，每人照片+姓名+主讲方向，手机2列/平板4列/PC 5列，team.html与mustread.html引用版本抬至v=7），病句修顺「新闻学、心理学双学位」→「拥有新闻学、心理学双学位」，「深耕B端教研、讲高客单价的私域课」捋顺为「专注教研、讲企业定制课」，事实零改动；题目数据零改动 */
/* v454→v455：刷题页全面左右分屏+资料分析入口统一+真题公式剥离数据修复+申论批改遮挡修复（2026-12-18 站长令）——①index.html：单题模式带材料/图表的题（ziliao全部、其他模块带fig或材料型题干）复用.yc-zl-split左右分屏（PC≥1024px左材料右题目，<1024px上下堆叠）；②行测题库进资料分析默认整题模式（PC模块卡与hash入口，未选难度档时），手机/平板React刷题页注入「整题模式」按钮进SPA整题分屏（body.yc-zl-mspa受限样式副本，退出还原）；③qk-ziliao/shuliang/yanyu/changshi等分片：真题公式剥离数据修复，OCR回填空洞数字并按站内模板重排，题目ID/答案/选项零改动；④qbank-index tt184→tt185；⑤shenlun.html：申论批改结果遮挡修复——交卷批阅/AI深度批阅出结果后给.sl-practice加sl-reviewed类解除左右栏吸顶（position:static），结果面板通栏完整可见可滚动，手机/平板<1024px单栏不受影响 */
/* v455→v456：首页上下对齐整改（2026-12-18 站长令）——①落地页首屏渐变底改纯白，与下半页功能区统一无色差；②首屏内容收进与下方快捷入口同一 1200px 栏宽（padding max(24px,calc(50% - 600px))）；③首屏四张入口卡移出左栏占满整行，与下方四列网格左右边线对齐；④功能区去掉 border-top 分隔线；⑤落地页 body 白底；⑥「我们是谁」横幅落地页收进 1200px 栏宽居中，与上下内容对齐；仅 index.html/sw.js，题目数据零改动 */
/* v456→v457：河南本土特色题上线（2026-12-18 站长令）——①henan/index.html 页首第一位新增「河南本土特色题」入口卡（真实题量336道：言语117/资料93/常识71/数量55，2016-2026，注明只收考过的原题、事业编真题暂缺补充中），点击跳主站 #/qbank?henan=1；②新增 assets/yc-henan.js v1：河南真题模式组件（exam 含「河南」过滤+年份快筛+来源标签+横幅，样式自注入）；③index.html：#/qbank?henan=1 进入河南真题模式（横幅+模块卡河南题量+空池如实提示），startQuiz/startQuizWhole 加河南过滤且不回退全量池，beginQuiz 保留 henan/year 参数，题卡与解析页展示来源标签；仅动 index.html/sw.js/henan/index.html/新文件，题目数据零改动 */
/* v457→v458：河南视频区接真视频+行测题库整题模式收口（2026-12-18 站长令）——①henan/index.html 视频区接入主站真视频36支（数量关系18+资料分析18，OSS主源+COS备源双源自动切换）：国考16/省考33/事业编19个位次，点卡弹层<video>原生播放有画面有声音，详情页内嵌播放器；无真视频分类（军队文职/三支一扶/央国企）如实标「音频讲解」并加整理中提示条，不再虚构视频时长；开场音频保留作引导；②index.html：行测题库 ziliao 一律整题模式+难度档过滤（组内<3题剔除、全空不降级），河南点卡直接出题（mix四模块混合），材料面板与逐题宽图不压扁+点击放大；③qk-ziliao-05/qk-shuliang-14/qk-shuliang-15：3道题公式空洞数字写回正文（ks4-10204451、ks4-5692295、ks4-2374846，逐题核验答案吻合），题目ID/答案/选项零改动 */
/* v458→v459：四模块上架主站（2026-12-18 站长令）——①新增4个独立页：shenlun-words.html（申论规范词，125条数据 assets/data/shenlun-words.json）、suishang-listen.html（通勤必听，清单 _ss_listen/manifest_20261218.json，音频 assets/audio/ss/ 按需缓存不入预缓存）、ai-review.html（AI批改记录）、tuiliu-3d.html（图推3D练习）；②index.html 两处纯新增：侧边栏「学习工具」组成语积累后插4条 sbItem（u:直开独立页，不走路由），首页快捷入口卡「专项练习」区图形3D强化练习后插4张卡；③OFFSHELL 预缓存清单新增4页+规范词数据JSON；题目数据零改动，插入点避开顶栏同步提示与右下角浮窗改版区 */
/* v459→v460：四模块照巴拉公考重做（2026-12-18 站长令）——①shenlun-words.html 补网格总览视图（全部/已掌握/收藏Tab每页9个网格卡带星标+状态chip，点击进单卡）+完成态「这一轮学习结束了」（重新学习/进入待复习）；②suishang-listen.html 重做为电台频道横排深色封面卡+最新节目列表+底部固定播放器；③ai-review.html 重做为白底左对齐标题+胶囊分段Tab+干净卡片（功能逻辑不变）；④tuiliu-3d.html 顶栏加返回按钮；⑤team.html header加返回按钮；⑥通勤必听38条音频重合成加开头语「各位局长，今天我们来学XXX」（build_daily.py 改text拼接，edge-tts经venv调用）；题目数据零改动 */
/* v460→v461：巴拉式申论新页+首页五卡+地区筛选（2026-12-19 站长令）——①新增3个申论独立页：shenlun-fanwen.html（申论范文：白底+分类chips+范文卡骨架+空态）、shenlun-jbg.html（申论基本功：6张能力维度卡01-06+要点chips+练习整理中占位）、shenlun-gongwen.html（申论公文：分类chips筛选+8张文种卡+格式要点chips）；②index.html 侧边栏申论区重构收窄+首页照巴拉公考改造：学习计划卡重构（读ycgk.studyplan.v2/plan-v1，标签+今日进度条+继续做题/查看完整计划，无计划引导空态）、新增做题数据卡（行测study+申论yc_essay_history合并4格）、模块正确率卡（6模块真实条形图，mid橙/low红）、最近练习卡（行测last+申论记录倒序5条）、上岸寄语卡（7条每日轮换，无虚构案例）；③主列放宽 .yc-mn-in 1400→1560px、落地页功能区1200→1248px；④shenlun.html 申论页新增地区筛选chips（全部/国考/省考/江苏/山东/浙江/事业单位/省考模拟/事业单位联考，按题exam字段过滤）；⑤OFFSHELL 预缓存新增3页；题目数据零改动 */
/* v463→v464：通勤必听升级——新增申论范文赏析/申论规范词两频道，全部音频开场语改为「欢迎各位局长来到通勤必听，我是亿成公考的行测文讲师李老师」并重合成。仅此，其他不动 */
/* v462→v463：修复图推3D线上故障——COS补传assets/vendor/three.min.js（此前404致THREE未定义报「不支持3D渲染」）；tuiliu-3d.html占位模式按钮加「内容制作中」toast；3D库加载失败与WebGL不支持分开提示。仅此，其他不动 */
/* v472→v473：三工具页电脑宽屏版（2026-12-18 深夜站长令：通勤必听/AI批改记录/知识默写变电脑网页版，上课投屏展示用，模仿巴拉公考桌面布局）——①三页统一加顶部导航条（品牌+首页/通勤必听/AI批改记录/知识默写/图推3D练习+返回首页）；②suishang-listen.html 改1280px宽幅：频道卡5列网格+节目双列卡+日期徽章，频道选中态高亮；③ai-review.html 改1280px宽屏左右双栏（左输入卡5fr/右批改记录7fr），Tab改红底实心选中；④zhishi-moxie.html 改1400px整屏：知识表改3组并排大表格（提示|答案×3列组，一屏看完），卡片区min-height撑满视口，默写卡同步加宽；⑤三页均保留手机端媒体查询适配；功能逻辑与localStorage键零改动 */
/* v473→v474：网页版加宽+图推3D主界面传图入口（12-19凌晨站长令）——①suishang-listen/ai-review 1280→1560、zhishi-moxie 1400→1560、shenlun-words 960→1560（网格总览桌面4列，≤1280回3列）；②tuiliu-3d.html 顶栏模式区右侧新增「📷 上传题图」主界面按钮（电脑端可见），点击打开AI拆题面板并拉起选图，复用原有框选裁剪/AI请求/载入3D流程，逻辑零新增；功能与localStorage键零改动 */
/* v482→v483：河南专区本页刷题（2026-12-19 站长令）——henan/index.html：入口卡放宽留白、年份快选整行删除、「开始刷河南真题」改「开始刷题」大按钮且不再跳主站 #/qbank（本页覆盖层直接开刷：模块快选+Fisher-Yates真随机+点击判分+解析与来源+成绩页再来一轮）；新增 henan/hn-questions.json（336道河南真题，自题库分片原样抽取，题目数据零改动）；绿卡介绍精简去重。仅动 henan/index.html/henan/hn-questions.json/sw.js 版本号，主站 index.html 与题库分片零改动 */
/* v483→v484：注册面板新增「专属邀请码」选填输入框（2026-12-19 站长令）——yc-account.js v23→v24，index.html 引用 v=23→v=24；选填不拦注册，本地账号 inv 与注册台账 iv 各存一份，登录接回不覆盖；题目数据零改动 */
/* v486→v487：第二次模考（12·20 17:00）上线（2026-12-20 站长令）——①kaoshi.html 换第二次模考卷（130题：常识20/言语40/数量10/判断30/图推10/资料20，2024-2026真题为主，图推真题回填批次COS图，资料分析纯文字真题），开考时间 2026-12-20T17:00~19:00，标题改「第二次模考大赛（12·20）·国考标准卷」，顶部导航下新增实时倒计时条+「开始考试」大按钮（未到点提示「还没到开考时间，今天17:00准时开考，先去刷题热热身」，到点走原报名手机号进场逻辑）；②index.html 仅加一行引用 assets/yc-mockpush.js（全站高频弹窗：未报名且未点「我不想参加本次考试」者进站必弹+每3分钟可再弹，实时倒计时+立即报名跳mokao.html#baoming，yc-mock2-optout 永久关闭，已报名不弹）；③mokao.html 报名成功卡片加默认赠品文案「3天价值499元课程+备考资料包+老师专属一对一备考计划辅导」；④OFFSHELL 预缓存补 kaoshi.html/mokao.html/assets/yc-mockpush.js；题目数据零改动（整卷替换为第二次模考新卷） */
 /* v488→v489：右侧悬浮工具条上线（照巴拉公考样式，2026-12-20 站长令）——新增 assets/yc-floatbar.js（右下侧栏两按钮：放到桌面=下载桌面快捷方式ZIP弹窗、联系客服=微信二维码浮层 assets/img/kefu-qr.png 占位待站长换图）；42个主要页面挂载引用；小程序按钮按站长令整个去掉不做隐藏；仅页面尾部加一行引用+sw版本号，题目数据零改动 */
 /* v489→v490：录屏演示五功能补齐（2026-12-20）——①shenlun.html AI深度批阅改富文本渲染：逐句点评渲染为逐句卡片（✓绿/△橙/×红/○灰四档，问题句红底突出=S02逐句标红），点评与建议中关键术语（采分点/规范词/口语化/未踩点等）红色圆角圈注=S03红圈关键词，优先改进建议改默认收起折叠卡、点击带动画展开收起=S06建议卡片展开；②tuiliu-3d.html 折叠工作台新增「对面规律演示」按钮：按世界法向真实配对对面组合，依次红色高亮闪烁（1.6s/对循环），配文字提示，再点停止，切模板/切模式自动停=G05空间规律高亮；③tuiliu-3d.html 立方体待机自转：5秒无操作缓慢自转、拖动/缩放/演示即停=G06待机自转（kongjian.html 自有spin机制结构不同未动）；题目数据零改动 */
 /* v490→v491：模考横条置顶+进入考场入口+考场管理员通道（2026-12-20 站长令，17:00开考日）——①首页「模考大赛入口卡片」改为插到内容区第一个元素（原插在国考对答案上方）；②卡片右侧新增「进入考场 ›」绿色按钮直达 kaoshi.html 考场页（stopPropagation），原「一键报名 ›」保留；③报名截止（16:50）后倒计时显示「报名已截止」同时主标题改「模考大赛·今天17:00开考」、报名按钮降透明度，进入考场按钮保持可点；④kaoshi.html 加管理员通道：管理员开考前点「开始考试」直接弹进场卡不 alert，进场核验未报名走预览模式（复用 retake 通道，成绩写入 RETAKE_POOL 不进正式排名），普通未报名手机号仍被拦截，进场卡补预览说明；题目数据零改动 */
/* v499→v500：河南特色题专卷改单题模式（2026-12-20晚站长令）——zhuanjuan.html 由整组作答改为一次一题：右侧新增1-120题号导航栏（宽屏常显、窄屏走答题卡弹层），点题号直达任意题；上一题/下一题逐题切换；有材料的题材料仍在题目左侧（手机在上方可收起）；作答中仍不公布答案，交卷后出分并可逐题回看解析；localStorage键升版v2避免旧断点错位；henan/index.html 专卷卡文案同步。题目数据零改动 */
/* v498→v499：河南特色题专卷上线（2026-12-20 站长令）——henan/ 新增 zhuanjuan.html（120题整卷考试模式：全部考过的河南原题，限时120分钟右上角倒计时，资料分析整组左材料右题目，作答中不公布答案，交卷后出总分与各模块得分并可逐题回看解析，localStorage断点续做）；henan/index.html 新增「河南特色专卷」入口卡（置于河南本土特色题与河南专区之间）+河南本土特色题模块快选按钮加大加醒目。题目数据零改动 */
/* v500→v501：河南专卷数据修复（2026-12-21 站长令）——zhuanjuan.html 资料分析4段材料补回19个数值与公式（CIER/粮食/进出口/气温，均经算术与统计公报交叉验证）、7组补材料图表、Q95补选项图、Q88题干补「7×7」；hn-questions.json 删除6道无材料残题（336→330）；henan/index.html 题量文案同步。专卷与题库文件均不在 SW 拦截/预缓存清单，仅按惯例升版本号 */
/* v501→v502：图推取消分屏+全板块逐题答题卡+一键报错修复（2026-12-21 深夜站长令）——①index.html：图推专项逐题练习取消左右分屏，改大图居中、选项在图下方（对齐参考截图布局）；②全板块逐题练习（quiz.whole=false）右侧新增答题卡 yc-qnav：已答绿标即时刷新、当前题橙框，点题号返回已答题只读回看解析（picks/times/marks 改按题号索引记录，防跳题错位）；③assets/yc-qrep.js v2：类型标签默认选中首项修「提交报错按不动」，提交回告改弹窗内✅提示；index.html 引用 yc-qrep.js?v=2。题目数据零改动 */
/* v502→v503：知识默写提位（2026-12-22 凌晨站长令「放到常用的工具里面」）——①应用首页快捷功能新增「知识默写」卡（置第二位，替换与核心卡重复的「申论题库」入口，总数不变布局不乱）；②PC侧栏学习工具组内知识默写由末尾提至「常识知识」之后。仅 index.html 与 sw.js，题目数据零改动 */
/* v504→v505：河南专卷目录新增第二卷「河南100个知识点」（2026-12-22 站长令）——zhuanjuan.html HN_PAPERS 追加 hn-zj-02（100考点×300题六大板块：时政20/法律18/经济12/历史文化25/地理科技12/河南专章13，限时180分钟，每题配考点延伸材料与记忆口诀解析，localStorage按卷隔离断点续做）；该卷「下载文档（PDF）」加门槛：须在本卷答满20题方可下载，未答满点击弹温馨提示弹窗（好心口吻说明本站宗旨与答满20题规则，可一键去答题）；题目卷PDF已传COS核验。仅动 henan/zhuanjuan.html 与 sw.js 版本号，题目数据零改动 */
/* v503→v504：12-22站长整改令UI批（公式修复另批上线）——①index.html落地页「常识与工具」区补「知识默写」入口（展示所有工具）；②PC侧栏改数据驱动+动态排序：打开任何模块，所在组整组提到最前、组内当前项置顶（学参考App逻辑）；③zhishi-moxie.html：顶部导航换成主站标准全局导航（主页/AI聊天/行测学习/申论学习/职测学习/综应学习，hash直达应用内页）、新增与主站同源的左侧边栏（默写置顶，平板收窄、手机隐藏走分类胶囊）、全页字体加大（知识表17px/题目32px/反馈16px等）；④assets/yc-mobile-ui.js：手机/平板新首页补「通勤必听」「河南专区」宽卡入口（12-20站长令遗留）。题目数据零改动 */
/* v513→v514：资料分析菜鸟专区v2改版（2026-12-22 站长认可方案）——ziliao-newbie.html/js/css 三件套重构：新增7关路线条（当前关/完成数/预计用时/通关目标）、「本关只干一件事」、三步流程条（看讲义→做随堂题→通关解锁）、首次进入三步引导；通关规则对齐v3站长令：随堂题全对即通关，视频改为鼓励性小贴士不设门槛；右栏引导式解析默认折叠（公式单行不断行、关键词标签化）；通关弹窗新增本关正确率/用时/答错统计；本页隐藏右侧悬浮工具条减少分心；css/js引用版本号升v2/v4。进度键 ycgk-newbie-ziliao-progress-v1 不变，老进度无缝接续。题目数据零改动 */
/* v517→v518：菜鸟专区v3纵向单列改版上线（2026-12-22晚站长令）——ziliao-newbie.html/js/css/v2.json 双通道更新，升版本号强制刷新缓存。题目数据零改动 */
/* v518→v519：数量关系菜鸟专区新增「通关刷题」板块（2026-12-22晚站长令）——shuliang-newbie.html 页面内新增通关刷题：混合+7类题型×3档难度，10题一组即时反馈解析，答对+2积分，按题型×难度统计正确率；新题库 shuliang-drill-v1.json（756道，走COS双通道）。sw 仅版本号+1 */
/* v519→v520：图推3D新增「图推题库」模式+判断推理图文课接配套刷题（2026-12-22晚站长令）——①tuiliu-3d.html 新增第六模式「图推题库」：接入已核验的 qk-tuitui-135（371题），看图选题看解析，进度存 yc-quiz-progress-v2 与主站刷题记录同步，学习统计同步累加；②videos.html 判断推理技巧全解11条（总览+b1~b10）接 quiz：新分片 vid-kj-panduan-mix/b1~b10（各10题，从题库按块主题挑选并逐题结构核验，源题ID/题干/答案零改动）。sw 仅版本号+1 */
/* v520→v521：图推题选项去重+上一题按钮适配（12-23站长令）——①图推题（module=tuitui，选项本身是字母、选项图画在题图里）在四处渲染器不再重复渲染字母：index.html 图推限时小模考（yc-tt-opt 只留一个字母）、主站刷题 startQuiz（yc-opt 只留字母徽标）、整卷弹层 runQuiz（yc-ob-opt 只留字母徽标）、tuiliu-3d.html 图推题库模式（只留字母居中）；②图推限时小模考「‹ 上一题」按钮与「下一题」同高同款（flex:none+nowrap+同圆角内边距），不再被挤成竖条；③tuiliu-3d.html .btn 加 white-space:nowrap+flex-shrink:0 防窄屏换行。文字题选项渲染零改动。题目数据零改动 */
/* v521→v522：平板新首页修复（12-23站长令「平板找不到AI、没有首页」）——根因：12-22提交4c5e7c1d把yc-fourtab.js构建阈值设为≥768退出，平板(768-1023px)不再有.yc4-bar，而yc-mobile-ui.js的boot一直等.yc4-bar才建新首页，导致平板新首页覆盖层、底部5Tab、AI面试官宽卡全部不出现。修复：yc-fourtab.js阈值768→1024（桌面≥1024仍零注入，符合12-22站长令；平板恢复构建.yc4-bar但被yc-mobile-ui.css隐藏不可见），引用参数v=3→v=4。题目数据零改动 */
/* v522→v523：首页UI第一步小改（12-23站长令）——①PC端撤过期模考卡（addMockCard停用+quick数组撤模考条目）；②直播刷题专场入口整删（PC端addLiveZoneCard/ycLiveZoneAdmin删除+注册清理，手机端TEMP-LIVE-ZONE块删除）；③「学习计划+学习打卡」合并为「今日任务」合并卡（保留打卡周历/连续天数/领积分，有计划显今日任务、无计划显引导）；④配色统一：主色绿#15803D、强调橙#D97706，红橙/黄绿/紫/蓝绿高饱和渐变改白底细边框或纯色（0元课引流红卡豁免）；⑤按钮圆角统一12px、卡片圆角12-16px、卡片间距20→16px；⑥手机端yc-mobile-ui.js（v=12→13）/yc-mobile-ui.css（v=10→11）同步改版并升引用参数。电脑端大布局/侧边栏/顶栏/强推弹窗逻辑不动。题目数据零改动 */
/* v525→v526：手机/平板「刷新了还是老版本」根治（12-23站长令）——根因：页面导航虽是网络优先，但 fetch(req) 默认走浏览器HTTP缓存，COS/GitHub给index.html的缓存头有效期内直接回旧HTML（连带旧版引用参数→整套旧资源），学生怎么刷新都旧版。修复：导航请求改 fetch(req,{cache:'no-store'}) 强制绕过HTTP缓存，每次打开必拿最新页面；离线兜底链不变。另：手机下拉刷新无反应是因页面为全屏应用布局（内容区内部滚动，浏览器下拉刷新不触发），修复后无需手动刷新，打开即最新。题目数据零改动 */
var CACHE = 'yc-static-v526';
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
var OFFSHELL = ['./index.html', './base.js', './assets/fanwen-data-1.js', './assets/fanwen-data-2.js', './assets/fanwen-data-3.js', './assets/fanwen-data-4.js', './assets/fanwen-data-5.js', './assets/index-C2M5URtc.css', './assets/ycicon-192-a.png', './assets/yc-track.js', './assets/yc-account.js', './assets/yc-xczc.js', './assets/yc-xczc.css', './assets/yc-henan.js', './offline.html', './shenlun-words.html', './suishang-listen.html', './ai-review.html', './tuiliu-3d.html', './assets/data/shenlun-words.json', './shenlun-fanwen.html', './shenlun-jbg.html', './shenlun-gongwen.html', './zhishi-moxie.html', './kaoshi.html', './mokao.html', './assets/yc-mockpush.js', './js/flags.js', './assets/yc-action.js'];

self.addEventListener('install', function (e) {
  e.waitUntil(self.skipWaiting()); /* 12-12质检：跳过等待立即接管，用户刷新即可用新版 */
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
      fetch(req, { cache: 'no-store' }).then(function (res) {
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
