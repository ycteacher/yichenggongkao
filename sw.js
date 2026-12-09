/* v269→v270：白屏二次修复+群码下线（2026-12-09 站长指令）——①白屏真因：videos.html CSP meta 的 frame-src 仅放行 player.bilibili.com，v267新增的图文课doc内嵌iframe（无论GitHub还是COS来源）一律被CSP拦截致白屏，上一轮COS补传未触及此层；②修复：frame-src 增加 self 与COS桶域名，图文课内嵌页（本站与快通道）均可渲染；③群二维码全线下线（站长指示「群码取消，挂一行公众号就行」）：yc-group-qr.js v6→v7 重写——首页悬浮小卡/个人中心横幅/错题收藏结果页卡片/专项催更卡/独立页底部卡/全屏弹层全部移除并清理旧版残留DOM，仅保留两处纯文字一行「更多资讯关注微信公众号」（个人中心面板顶部、materials/pdf/videos独立页底部），无二维码无按钮不可点，对外API保留空操作兼容；引用参数v6→v7六页同步；④videos.html 缓存参数 v18→v19（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v269→v270；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v268→v269：图文课内嵌页改走COS快车道（2026-12-09 学生白屏反馈）——①根因：常识7集/工程问题5集/判断推理课程包的 kejian/ 图文页只发布到GitHub，COS镜像404；主通道COS优先后学生端页面列表可从缓存渲染，但内嵌iframe请求新文件需直连github.io，国内不通致白屏；②修复：36个课程文件补传COS并逐个匿名读取md5核验一致（changshi 9文件/gongcheng 5页/panduan 22文件含10节MP4与PDF讲义）；③videos.html renderPlay 对 doc 条目iframe加 window.__YC_CDN 前缀（无该变量时用COS桶直链），图文课内嵌页不再依赖github.io可达性；④videos.html 缓存参数 v17→v18（index/mtest-reg/pdf/_tab4test 四处同步）、sw.js v268→v269 缓存名与版本注释变更；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v267→v268：站内强推通知「1元体验官·今晚19:00截止」上线（2026-12-09 用户「上架」指令）——①yc-notice.js v3→v4：按钮新增 u 字段，点击反馈后跳转指定页面（本批=体验官活动页 tiyan.html）；②index.html 引用参数 v3→v4；③海报 assets/notice-tyen-deadline.png 代码绘制上传 COS，通知数据写 ycgk-notice-v1；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v266→v267：数量关系·工程问题第1批五集图文课上架（2026-12-09 用户指令）——①videos.html 新增图文课条目支持：VIDEOS 条目新增 doc 字段（纯图文、无视频源时不再回退B站空iframe），renderPlay 对 doc 条目渲染加高内嵌框架（.video-box.doc-box 82vh）加载 kejian/ 同源图文页，列表卡片显示📖图标，videosOf 统计纳入 doc 条目；②新增 kejian/gongcheng-v001~v005.html 五集图文课（每集=视频方向定位+讲义+16题+逐题解析，题目为自行编写改编、不标真题；页面时长口径按用户指令统一为约1～1.5小时）；③数量关系分组新增5条目（kicker=工程问题·第1批），YCGK_NEWS 加12-09上新并按规则保留3条；④videos.html 缓存参数 v16→v17（index/mtest-reg/pdf/_tab4test 四处同步）；仅 videos.html/kejian/五页/sw.js/四处缓存参数，题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* v262→v263：SVG矢量图推600道归库上架（2026-12-08 方案三产线批）——新增 assets/qk-tuitui-131.js（600道，ID tt-70001~tt-70600，SVG矢量程序化渲染产线：骨架JSON→参数化SVG渲染→单图指标独立重算→固定版式拼接→整题终检五步全链路，零文生图AI参与；难度1/2/3=240/240/120，一组图/两组图/九宫格/分组分类各150；22个参数化考点族，骨架签名全库去重，答案分布A157/B151/C125/D167；入库前全库SVG指纹查重零撞题，抽检12道拔高题+各题型样本渲染目检通过）；qbank-index tt154→tt155（total 55215→55815，tuitui 2804→3404）；idmap补600条映射；index.html FALLBACK tt154→tt155；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */
/* 亿成公考 · Service Worker
   1) 视频播放辅助：部分云存储默认域名给视频加"强制下载"响应头，
      这里在浏览器端转发视频请求，去掉该响应头后再交给播放器。
   2) 本站静态资源离线缓存：题库、脚本、样式首次加载后存到本地，
      二次打开不再等国外服务器，秒开；断网也能看已缓存的题。 */
var VIDEO_HOST = 'yicheng-video.oss-cn-beijing.aliyuncs.com';
var CACHE = 'yc-static-v272'; /* v271→v272：图形推理+空间构造维护上闸（2026-12-09 用户指令）——①index.html 恢复入口捕获拦截：点击图推/空间构造任一入口（模块卡片 module-tuitui/module-kongjian、专项练习列表项、判断推理子标签/每日计划任务等文本含「图形推理」或「空间构造」按钮）弹 toast「图形推理模块系统维护正在升级，敬请期待」，空间构造3D工具本次一并上闸；②白名单放行：测试号 18521094888 / 19128852034 及管理员账号（本地账号锚点识别）正常访问；③index-b34.js __ycTtGate 恢复真实拦截（tuitui/kongjian/判断推理·图形推理，白名单同步双号）、index.html 今日任务恢复图形题过滤（管理员放行）；④模块与题库数据零改动不下线；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v270→v271：名册停更根因修复（2026-12-09 站长指令「直接修复」）——yc-account.js v18 cloudPut online 线 GET 拼 URL 改表单 POST（无尾斜杠 /update）：共享池超 3.2 万字符后 GET 被服务器掐断，12-05 02:33 起注册台账、12-05 19:36 起注册建档写入全失败（活跃计数恰好压线仍成功，故「名册冻结、活跃在动」）；同时补 r.ok 检查；index/mtest-reg/_tab4test 引用参数 v17/v16→v18；台账 dev 副本多出 2 条待合并；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v262→v264：删除总任务批600道+图形模块全量放开（2026-12-07 22:53 用户指令「凌晨做的600道全部删除干净，后面做的题目统一上架，先把权限打开」）——①物理删除 assets/qk-tuitui-130.js（总任务批600道 tt-60002~tt-60601，删前全字段备份 .tmp/backup_del130_20261207/）；qbank-index tt155 total 55815→55215、tuitui 3404→2804；idmap 删除600条 tt-60xxx 映射（tt-70xxx SVG矢量批600条完好）；②图形模块全量放开：index-b34.js __ycTtGate 恒放行（模块卡片/专项练习/继续上次练习三处调用点全部解锁）、index.html 移除内嵌点击拦截脚本与今日任务图形题过滤；图形推理/空间构造/今日任务混排全部恢复访问；③SVG矢量批600道（qk-tuitui-131，tt-70001~tt-70600）保持在线，SW v263→v264；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v261→v262：图形模块上闸加固（2026-12-07 用户指令「上闸」）——①index-b34.js 恢复 __ycTtGate 真实拦截（tuitui/kongjian/判断推理·图形推理全拦截，管理员白名单保留），此前恒放行仅靠 index.html 入口拦截存在绕过面；②mergeAll 恢复 tuitui diff>=3 不入主练习池排除；③index.html 恢复今日任务图形题过滤；④FALLBACK tt153→tt154 对齐线上索引（9ce3ff1 漏同步）；题目数据零改动，600道总任务批保留库内待重做 */ /* v260→v261：图形推理模块临时关闭（2026-12-07 用户指令）——①index.html 新增内嵌拦截脚本：点击图推任一入口（专项刷题模块卡片 module-tuitui、专项练习列表项 topic-item-pd-tx、判断推理子标签/每日计划任务等文本含「图形推理」按钮）捕获阶段拦截并弹 toast「图形推理模块系统维护正在升级，敬请期待」；②模块与题库数据零改动不下线，空间构造3D工具(module-kongjian)保留可正常访问；③仅 index.html 与 sw.js，题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v259→v260：图形推理模块解锁+600道新题上架（2026-12-07 总任务批）——①新增 assets/qk-tuitui-130.js（600道，ID tt-60002起独立号段，2026-12-07 总任务产线：生成794→机器闸口通过741（93.3%），按4题型×3难度各60/60/30选题600，难度1/2/3=240/240/120，答案分布153/154/151/142最大差值12；题型含一组图（线数量/对称性/位置平移/黑白运算/元素遍历/数量规律/部分数/旋转/面数量/数量+位置/元素换算/笔画数）、两组图-数量/旋转、九宫格-数量/双规律、分组分类-属性，全部3:2画布纸墨教研风）；②升级闸口解锁：index-b34.js __ycTtGate恒放行、mergeAll移除tuitui diff>=3排除、index.html今日任务移除图形题过滤，图形推理/空间构造模块全量恢复访问；③qbank-index tt152→tt153（total 54615→55215，tuitui 2204→2804）；idmap补600条映射；index.html FALLBACK tt153；④入库前质检：SVG指纹全库查重零撞题、逐考点机器解算唯一解、渲染拼版目检通过（九宫格-数量首版元素出格已重写网格化布点修复）；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v258→v259：COS镜像对齐恢复双源赛跑（2026-12-06深夜）——新密钥同步补传42个差异文件并逐个匿名读取md5核验一致（镜像已至HEAD 65752ec/tt152），ycIdxUrls恢复COS双源赛跑；版本不一致静默记账行为保持v258不变；题目数据零改动 */ /* v257→v258：学生端卡顿/乱跳首批修复（2026-12-06 深夜用户反馈，直播前上线）——①索引赛跑移除COS源：COS镜像滞后（tt147）且响应快（0.3s vs github.io 5-25s/超时），旧版本号抢先返回触发版本replace，学生端tt147/tt151来回跳；②版本不一致由当场location.replace改为静默记账下次打开生效，消除使用中页面突然重载；③实测根因：github.io（Fastly）国内访问极不稳定（4次测试2次超时、成功也要12s+），COS 0.3s——镜像同步拿到新密钥后恢复双源赛跑并评估切回COS优先；题目数据零改动 */ /* v256→v257：撤下首页两个弹窗与体验官活动卡（2026-12-06 用户指令）——①删除「100名真实体验官」活动弹窗（tyenMask整块）与首页体验官活动卡（addTyenCard），活动页tiyan.html保留、已报名学员数据与12-17抽奖不受影响；②删除「关于近期网络攻击的情况说明」安全公告弹窗（secMask整块），sec-notice.html完整公告页保留可直访；③「下次再说」防遮挡逻辑ids数组同步移除已删弹窗引用；题目数据零改动 */ /* v254→v256：图推新批543道归库上架（2026-12-06 用户「上架」指令执行）——新增 assets/qk-tuitui-129.js（543道，ID tt-33602~tt-34144，2026-12-06 12:00 V2产线批次：生成600→机器闸口通过543（90.5%），难度简单243/中等188/难82/比较困难30，243道简单题标__pool=basic下沉基础池，其余300道入主池；考点含数量规律/数量+位置/线数量/元素换算/面数量/黑白运算/元素遍历/对称性/位置平移/旋转/部分数/笔画数/三重复合；28道轴对称题题干留空为标准格式）；归库前全检：数据校验零错误、全库内容查重零撞题、26版渲染拼版逐版目检通过（无出框/无崩图/选项互异）；新批原沿用已上线tt-33002~33601号段，已按reid_map整体重排至tt-33602起避免撞号；qbank-index tt149→tt150（total 54072→54615，tuitui 1661→2204）；idmap补543条映射；index.html FALLBACK tt149→tt150；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v252→v253：图推题库清仓上线（2026-12-06 用户终审批复执行）——按终版删除清单4380道逐ID移出在线分片（auto_delete 4375+V2孪生二选一剔除5道：tt-33136/33182/33143/33514/33552，保留tt-33099/33106/33129/33486/33516；active幽灵tt-20261123-002已在原清单内），被删题全字段备份tt_backup_exec_20261206；offline 1068道原样保留（含分片126的94道tt-20261123幽灵，溯源=11-23旧产线生成、11-27 e5ab654随分片92-99入库、12-02 24ceec0并入126，早于V2闸口故从未过闸）；qbank-index tt148→tt149（total 58452→54072，tuitui 6041→1661，其中在线active 593）；idmap删除被删题映射4259条、补shard127存活题26条、清遗留映射1066条；index.html FALLBACK tt149；闸口1查重阈值2px→6px（gates_v2.cjs，全库只读重扫：涉存活题整题级撞组27组已上报待用户定夺，未扩删）；全量交叉校验17项通过；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v251→v252：做题页计时器三项改动（2026-12-06 站长指令）——①取消语音播报：开考播报/剩10分钟/剩3分钟全部静音，index.html ycSpeak 与 assets/index-b34.js YcVoiceTTS/YcVoicePlay 均改空操作，assets/voice/ 录音文件保留不删；②计时文本加「剩 」前缀（倒计时模式），正/倒计时状态一目了然；③正/倒计时切换改分段控件（倒计时/正计时两个按钮，选中蓝底白字），默认倒计时，学生点按即切换并记忆偏好 ycgk.timer.pref；仅 index.html 与 assets/index-b34.js，题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* v247→v248：积分负数紧急修复（2026-12-06 学员反馈积分变负几万，根因=12-05同步v2的基线缺陷）——①pull后推送基线一律对齐本次读到的云端快照：旧逻辑在有未推送变更时基线不动，导致每轮90秒自动拉取都把「云端-旧基线」差值重复叠加，积分无限漂移（模拟复现：基线100/云端90时每轮-10，一夜可扣至负19万，与学员截图-196629吻合）；②合并时余额负值归零自愈：兑换前有余额校验正常使用不会为负，负值=漂移损坏，合并归零并随下次推送写回云端，受影响学员打开应用约90秒内自动恢复为0；③首推且基线为空时先以云端快照为基线重算增量，修复换设备登录本地全量被当增量叠加致积分翻倍；④合并时保留今日打卡标记todayDate/todayEarned（取日期较新者）：旧逻辑重建对象丢字段致每轮同步后每日打卡重复触发（每90秒多+2）；CDP实测：漂移停止（90/90/90稳定）、负分自愈（-196629→0并推回云端）、多设备回归（A加50推送云端150不翻倍、B拉取150稳定不漂移）；仅index.html，题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批 */ /* v245→v246：全站语音提示更换为亿成老师本人录音（2026-12-06 用户录音交付）——①新增 assets/voice/yc-kai.mp3（开考播报11.6s）、yc-10min.mp3（剩10分钟预警6.9s）、yc-3min.mp3（剩3分钟预警6.9s），用户三段MP3原声，md5 c6a4f554/65f9fc9d/a0823b8d；②index.html runQuiz 与 assets/index-b34.js qp组件共6处播报点全部改为优先播放录音（本站相对路径 github.io 优先→COS回退→浏览器TTS三级兜底，onerror逐级降级，播放前cancel残留TTS），文案与原TTS逐字一致，v243预留替换点已兑现；③题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批 */ /* v244→v245：资产通道切换+投放脚本即时生效（2026-12-06 用户现场核验与拍板）——①资产加载改为 github.io（本站）优先、COS 降级为回退（ycAsset 返回本站相对路径，新增 ycCdnFallback 走 COS；主JS/CSS/yc-notify/base.js/yc-enhance/yc-draft/题库分片/idmap/索引/学习码表全部本站优先，失败回退 COS），原因：COS 密钥失效后镜像停在 12-05 16:56，学生端长期收不到新版本；②yc-group-qr.js 改网络优先（NETFIRST_PAT），做题页「这题有问题？进群直接问」横幅删除（6f1d1fc 已删代码）即刻到达学生端，不再吃旧缓存；③index.html/mtest-reg.html/_tab4test.html/assets/index-b34.js/assets/yc-access.js 五处同步；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批 */ /* v243→v244：现场核验整改批上线（2026-12-06 用户现场核验清单）——①计时全域接入：React主运行器专项刷题/整套卷子/随机组卷统一入口组件接入计时模块（此前仅原生runQuiz路径有计时），支持正/倒计时自主切换（偏好记忆 ycgk.timer.pref，默认倒计时），50秒/题统一核算，选定模式后开考语音播报「欢迎参加本次练习，现在准备开始作答，3、2、1，请作答」，倒计时剩10分钟播「你的考试时间还有10分钟，请抓紧作答」、剩2-3分钟播「你的时间已经不多了，请把握答题节奏」（各只报一次，speechSynthesis zh-CN，卸载即停播）；⏱显示于进度行，剩60秒内变红，时间到提示「时间到，建议交卷」不强制交卷；②一键报错链路实测核验：textdb.dev 正常入库（池91条，学生报错实时到达），端到端写入/回读/清理全通过，无需改动；③首页营销卡配色修复：1元课/体验官卡副标题与登录态双重发灰根因消除（副标题#FFEFDF+文字阴影、价格徽章深底金字、登录态opacity .92），卡片位置保持后置；④主页响应式适配：≥768px容器760px、≥1024px容器1000px，覆盖tailwind max-w-3xl；报错自动截图与存量解析批量改写维持暂缓；题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v242→v243：P1新一批修复上线（2026-12-06 用户清单，沙箱CDP实测后统一发布）——①P1-2速算手写板增强：手写板上方常驻提示「草稿练习区，务必写最终答案否则AI无法判分」（注入层，index.html）；落笔期间锁定页面其他按钮提笔恢复；手掌防误触（已有笔迹未提笔时忽略第二触点，防压边多余笔迹）；AI判错解析核查=bundle自带「查看标准列式」折叠区（标准列式参考+逐条问题+识别文字对照），无需另做；②P1-4套卷计时器v2：正/倒计时自由切换（进度行切换按钮，偏好记忆 ycgk.timer.pref，全部分区套卷通用）；语音提示（speechSynthesis zh-CN，替换点已留）：开考播报「欢迎参加本次模考…3、2、1请作答」，倒计时剩10分钟预警「你的考试时间还有10分钟请抓紧作答」（只报一次），交卷即停播；③P1-3 3D空间构造语音讲解：折叠演示卡与三视图卡各加「🔊 语音讲解」按钮，播报翻转观察做题思路（对面口诀/三视图方向口诀）；选项保留原题页面核查=现状已满足（选项在题卡内，3D模型装入上方工具）无需改动；④P1-9资料专区改版（materials.html）：条目改九宫格卡片（3列网格，<380px降2列）、分区折叠（默认仅押题卷展开，导航锚点自动展开目标区）、押题/冲刺/预测类标题标红、删除32处「更新 2026-12-01」固定日期文字；⑤P1-6报错增强：报错条目自动带题型cat字段（模块名/标题/路径三级识别），yc-enhance.js v30→v31（11个独立页+index/mtest-reg加载参数同步）；截图自动附带评估中（报错池为textdb纯文本通道20万字符总上限，塞图会挤爆池子；html2canvas体积+CSP不划算，待有图片后端再上）；⑥P1-7事业编专项计时核查：事业编全部套卷走同一startPaper→runQuiz框架，正/倒切换+语音+前置播报自动覆盖，未发现独立旧弹窗；⑦P1-10解析规范评估中（存量题库批量改写需分批，本轮不动题目数据）；题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v241→v242：图推V2候选题归库上线（2026-12-06，三审流水线=Work Buddy复检+豆包终审全部通过，用户确认归库）——新增 assets/qk-tuitui-128.js（598道，ID tt-33002~tt-33601，V2产线首跑600生成→598通过、2丢弃；难度分布简单268/中等210/难90/比较困难30；268道简单题标__pool=basic下沉基础池，其余入主池；考点含数量规律/对称性/位置平移/旋转/黑白运算/元素遍历/三重复合等，代码出图，其中38道对称性题为题干无图选项即图形的标准格式）；qbank-index tt144→tt145（total 57854→58452，tuitui 5443→6041）；index.html FALLBACK tt144→tt145；前端零改动，存量题目零改动 */  /* v240→v241：P0/P1/P2修复批（2026-12-06 用户指令按优先级执行，沙箱CDP实测后统一上线）——①P0-1调研弹窗「下次再说」修复：刷题进行中(quiz-exit/pick/essay/mixpick/topic-exit/option-0任一存在)不弹延迟60秒重试，系统弹窗(安全公告/体验官/喜报/版本公告/模考层)可见时延迟30秒重试，弹层z-index提至2147483647，关闭按钮addEventListener加固（index/mtest-reg两处）；同步弹窗补右上角✕关闭（openModal重渲染后补挂，两处）；②P1-4套卷倒计时：模考卷(startPaper)按建议时长(题数×1.2分钟)倒数，⏱显示于进度行，最后1分钟变红，到点提示「建议交卷」不强制，交卷即停；③P1-7计时统一：runQuiz记录用时，判分结果页显示「用时X分Y秒」，模考记录新增secs字段；④P1-6全页面统一一键报错：yc-enhance.js v30新增lite模式（无#root独立页面固定右下角报错入口，走同一报错池带页面标题），materials/kongjian/duisheng/duianswer/shenlun/videos/notices/gaopin/yuce/sprint/shengkao 11页接入，主站加载参数V→30；⑤P1-8做题页返回按钮核查：quiz-exit「← 退出」已存在且返回正常，无需改动；⑥P1-2速算AI判错复测通过（按钮无遮挡、空提交有校验提示）；⑦P1-3 3D查看模型核查：kongjian.html已具备题目级模型/拖动旋转/折叠动画/新手导览/配套选项五项，无需改动；⑧P2-2底栏热区放大：tabbar按钮padding 4/2→8/6加负margin保持视觉位置（index/mtest-reg/_tab4test三处）；⑨P1-5刷题页进群提示下线（yc-group-qr.js S3仅removeHomeCard）；题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批发布 */ /* v239→v240：图推题库存量清理上线（2026-12-06 用户全量执行指令，验收=图推专项校验专家）——物理删除648道（删前全字段备份）、778道status=offline下架待修、460道移入qk-tuitui-material素材库（不入索引前端不加载）、4665道回写四档难度并按45%配比将1553道简单题下沉basic池；index-b34.js 主加载过滤offline与basic；qbank-index tt143→tt144（total 57854，tuitui 5443）；index.html FALLBACK tt144；qk-tuitui-102/125按线上HEAD清理（另一会话未提交修复已备份沙箱） */ /* v238→v239：待开发清单七项统一发布（2026-12-06 用户指令按优先级执行，沙箱自测+浏览器实测后统一上线）——①首页横向筛选标签优化：移动端更新/目录/积分标签提前显示（order -30/-20/-10），溢出时右缘渐隐提示可滚（index.html CSS+scroll监听）；②营销弱化+全板块登录管控：营销卡视觉降权（登录态opacity .55+saturate .55），游客点击全部功能模块/速算/视频tab/底栏统一拦截并打开登录注册面板（document捕获阶段，账号模块未就绪放行防锁死）；③速算差异化交互：手机默认选项/平板默认手写/PC默认文字输入，手动切换记忆 ycgk.speed.mode.pref（autoClicking 防程序点击误存）；④速算AI判错排查：全链路实测无静默失败路径（try/catch/finally+8s/18s超时必然settle），学生「无响应」结论为多层弹窗遮挡或旧缓存；⑤拍题讲解三项修复（scan.html）：AI错误提示不再透出上游技术细节（503/过载/限流统一「讲解服务这会儿有点忙」，兜底去JSON与星号噪声、截断40字）、0尺寸裁剪画布兜底（选框未初始化时退回整图+callAI图片处理try/catch回退纯文字，修复按钮卡死60秒假「网络不通畅」）、讲解结果写入拍题历史失效修复（histUpdateAi 对象引用错位，改按时间戳回写）；⑥3D空间构造工具补新手导览（kongjian.html）：首次访问600ms自动弹出三步教程（拖一拖/点一点/折一折，含对面口诀），顶栏「📖 教程」随时重看，localStorage yc_kj_guide_v1 记忆已读；⑦PWA安装差异化（install.html）：新增智能安装区——安卓Chrome系 beforeinstallprompt 拦截后一键安装（userChoice accepted 写 ycgk.installDone.v1）、iOS Safari 分享→添加到主屏幕三步图文引导、华为/鸿蒙 ∷→添加至桌面引导（PWA站点会建快应用快捷方式属正常）、standalone模式识别已安装只显示「已装好」、文案区分PWA桌面快捷方式与商店APP、PC端不加智能区保持原三卡片；题目数据零改动；qk-kongjian-01/qk-tuitui-102/103/108/125/qbank-index/mtest-reg 为其他会话未提交改动不随本批发布 */ /* v237→v238：图推题库批量生产首轮入库（2026-12-06）——新增 assets/qk-tuitui-127.js（189道新图推题，ID tt-31002~tt-32551，九类考点：数量规律/面数量/线数量/部分数/对称性/位置平移/旋转/黑白运算/元素遍历，代码出图，强制校验过滤11道跨批重复，合格率94.5%）；qbank-index tt142→tt143（total 58773→58962，tuitui 6362→6551）；index.html FALLBACK tt142→tt143；前端零改动 */ /* v236→v237：版本更新公告弹窗上线（2026-12-06 用户批准方案+4条硬约束）——新增 assets/yc-verann.js（云端 ycgk-verann-v1 单一数据源：ver/title/feats/off，公告内容与版本号走云端配置改公告不发版，时效性文案只写云端不写死代码；首页打开拉取配置总预算1.5s，超时/失败本次静默不弹严禁阻塞渲染；延迟约2.5s弹出，与 yc-notice 强推错峰等其关闭再弹最多12s；本地 yc-ver-ack-v1 存已确认版本号字符串，版本不等才弹，点确定或点遮罩写入ack该版本永不再弹；?goto=深链进入不弹不写ack下次正常访问再弹；答题/模考视图（YCNotify.inExamView/body.yc4-nobar/quiz-exit/option-0/ycOb*）一律不弹不写ack；弹窗期间body锁滚动、不autofocus、z-index 2147483900高于底栏与强推通知、底部避让safe-area-inset-bottom）；index.html 注入引用；题目数据零改动 */ /* v235→v236：四Tab底栏改版上线（2026-12-05 用户评审通过后整机自测7项全过）——新增 assets/yc-fourtab.css/js（方案B：换底栏+「我的」覆盖层+视频页挂底栏），index.html/videos.html/src/template.html 注入引用；顺带修复 index.html 国考冲刺banner过期提前return跳过?goto=深链的老bug（12-01起sprint.html错题本/卷子直达入口失效）、videos.html CSP缺style-src 'self'致新底栏不显示、我的页箭头SVG尺寸失控；自测覆盖：iPhone安全区命中、同步四态镜像、全部深链跳转与选中态、答题视图底栏隐藏/恢复、banner过期后功能与深链可用、破图兜底、空数据无写死演示内容；题目数据零改动 */ /* v234→v235：图推P0修复上线（2026-12-05 用户批准「两项都批准，立即修复」）——qk-tuitui-126.js 壳代码补 '(function(){' 开包装（原缺 IIFE 开头致整片语法错误，756题自12-02起线上不可加载），题目数据零改动，修复后756题全部加载、answer/选项/解析零异常；qbank-index tt141→tt142（qk-tuitui-126 bytes 2781406→2781418），index.html FALLBACK tt140→tt142；同批核验 tt-30081~30100 共20题「选项为文字串」标记为误报：分类题文字选项为标准公考格式、功能元素箭头指向题文字选项与题干自洽，30处箭头位置逐题目检与解析一致，无需重制；qk-tuitui-125 bytes 无变化 */ /* v231→v232：报错池回查修复批·言语12道（2026-12-05 用户指令「对照报错池必须改」）——①「服务空白」族8道（yy-16590/14507/14543/14691/15126/15584/15665/17632，qk-yanyu-02）答案与解析自相矛盾：解析自述「填补」配「空白」、「补齐」配「短板」，题空后接「服务空白」却全选「补齐」，统一改答案为「填补」项并重写解析（yy-14691题干「服务空白真正__到基层」动宾不搭，改「只有真正__服务空白」）；②主体错位3处：yy-19168「民警让企业感受红利」→「税务干部」（对齐yy-18342）、yy-18654「执法人员让经济肌体充满活力」→「改革」（对齐yy-18927）、yy-18516/yy-19152「设计师加快新旧动能转换」→「当地企业」（对齐yy-18261）；③yy-20441病句题双正确项风险：D「这篇文章的语言平易近人」改「通过这次学习，使我明白了很多道理」（滥用介词缺主语），答案2→1（B），解析重写；④报错池68条题目问题去重60条全量回查：A组25条已处理项核实落地OK、5类12道即上述修复，B组25条全部落地OK；勘误：上一提交（a99b0a7）信息中「报错池60条回查一致」表述有误，实际A组发现上述5类问题，本批修复；qbank-index tt136→tt137（qk-yanyu-02/03/04 bytes更新），index.html FALLBACK联动 */ /* v229→v230：预测卷题库补齐与坏题修复（2026-12-05 用户指令「全面检查题目」）——①qk-yuce-01.js 补入23道此前缺图暂缓的题（sd 61-70、zj 75、bj 77/78/80-83/85-90，图形从PDF源重提取，bj-77面数图、bj-85黑白叠加图为补绘），题数744→767，六卷满编（jsa122/jsb135/jsc130/sd120/zj125/bj135）；②修复sd-062坏题：原图B/C/D三选项均可一笔画且与解析不符，按解析重绘四图（A田字4奇点/B日字2奇点=答案/C三分离正方形/D日字加对角线），解析同步改写；③题数标签757→767（index.html、shengkao.html）；④全卷767题扫描：字段完整性、答案范围、解析非空、真重复（题干+选项+答案全同）均零问题，jsb/jsc资料分析共享材料通用题干为已知非重复；qk-yuce-01不在qbank-index分片索引内，无需升tt；sw.js仅版本注释变更 */ /* v228→v229：12·6省考对答案专区上线（2026-12-05 用户指令）——新增 duisheng.html（八省市分省对答案页，四川12·5/其余12·6，分省分区展示、空省显示「回忆整理中」）与 assets/dui-sheng2027.js（分省数据骨架，更新流程=抓取回忆版→整理成结构→覆盖文件→升?v=）；index.html 新增「12·6省考对答案」入口卡片（紧随国考对答案卡，青绿渐变）；shengkao.html 页顶加「考完对答案」入口条；sw.js 仅版本注释变更 */ /* v227→v228：视频迁移到COS（2026-12-05）——仓库134个MP4（约2.3G）与94张封面JPG全部上传至腾讯云COS（yichenggongkao-1538963435.cos.ap-beijing.myqcloud.com），videos.html 336处与 assets/sk-videos.js 85处视频引用由本地 media/ 及 github.io 绝对地址改为 COS 直链；videos.html 缓存参数 v15→v16（index/mtest-reg/pdf/08-main-ui.jsfrag 四处）、sk-videos.js v7→v8（shengkao.html）联动；为后续从仓库摘除 media/ 目录、给 GitHub Pages 仓库瘦身做准备；sw.js 仅版本注释变更 */ /* v226→v227：体验官活动规则补充（2026-12-05 用户指令）——活动声明新增「活动成行条件」：报名满30人方可举行，截至12-09 19:00（上架第7天）未满30人活动取消，已报名同学完成7天打卡+每天提交体验报告者第8天（12-17 19:00）照常参与抽奖；tiyan.html 仅此改动 */ /* v225→v226：反馈修复批（2026-12-04 晚场）——①立体几何 kj-202/kj-203 模板偏简单替换为 4×4 堆积 diff4 新题（俯视图/左视图，答案独立复核），qbank-index tt135→tt136（qk-kongjian-01 bytes更新）；②主刷题页加「‹ 上一题」按钮（index-b34.js）；③yc-account.js v16 Cookie 兜底（防浏览器清 localStorage 致反复登录/积分清零），加载参数 v15→v16（index/mtest-reg 两处同步），index.html FALLBACK tt135→tt136 */ /* v224→v225：题目核验专项·cs-bank-3首批修复（2026-12-04 晚间连续执行）——cs-bank-3.js 四处：cs-6261题干漏「男」字（1992年陈跃玲才是我国首位奥运田径金牌得主，解析自写「男运动员」，题干补「男」后答案刘翔成立）；cs-6379「世界著名的'风城'」与cs-6125「风城=芝加哥」同库矛盾，题干改为「因常年大风而被称为'风城'的新西兰首都是」（答案惠灵顿不变）；cs-6386「最大的咸水湖群所在的大洲」表述混乱且与cs-5777重复，题干改为「世界最大的咸水湖'里海'主要位于哪个大洲」（答案亚洲不变）；cs-6239题干语病「被称为'柴可夫斯基'的音乐家来自」改「音乐家柴可夫斯基来自」；本批cs-5255~cs-6407共1143题其余零问题；qbank-index tt134→tt135（cs-bank-3 bytes更新），index.html FALLBACK联动 */ /* v223→v224：题目核验专项·cs-bank-2第六批修复（2026-12-04 晚间连续执行）——cs-bank-2.js 两处：cs-4574行政许可法第12条第1项「直接关系人身健康、生命财产安全等特定活动按法定条件批准」属普通许可（一般许可），原答案「特别许可」错误，答案3→1、解析重写引法条；cs-4616解析错别字「被害人说认」改「被害人指认」；cs-4921解析笔误「应在一个内订立」补「月」字；cs-5034题干残留编辑备注「我国首个深海空间站？此题不严谨，改为：」清理；第七、八、九批cs-4624~cs-5073共434题除上述外零问题；qbank-index tt133→tt134（cs-bank-2 bytes更新），index.html FALLBACK联动 */; /* v222→v223：题目核验专项·cs-bank-2第五批修复（2026-12-04 晚间连续执行）——cs-bank-2.js 一道：cs-4574行政许可法第12条第1项「直接关系人身健康、生命财产安全等特定活动按法定条件批准」属普通许可（一般许可），原答案「特别许可」错误（特别许可即特许，适用于有限自然资源开发利用等市场准入），答案改「一般许可」，解析重写并引法条；另cs-4616解析错别字「被害人说认」改「被害人指认」；第五批cs-4324~cs-4623共300题除上述外零问题；qbank-index tt132→tt133（cs-bank-2 bytes更新），index.html FALLBACK联动 */; /* v221→v222：题目核验专项·cs-bank-2首批修复（2026-12-04 晚间连续执行）——cs-bank-2.js 两道：cs-3831「税收的责任主体不包括」答案键错标「纳税人」（解析明确纳税人属责任主体、消费者不是），答案改「消费者」，解析不变；cs-3869与cs-3941「犯罪故意的种类不包括」选项「明知」与「犯罪动机」均非故意种类（明知是故意要件非种类），「明知」均改「犯罪过失」，答案与解析不变；cs-4096「协商一致可以？」选项「解除劳动合同」与「变更劳动合同」均为法定情形（劳动合同法第35、36条），「变更劳动合同」改「随意变更劳动合同」，答案不变；cs-4227「确认违法但不撤销的情形不包括」答案键错标「行政行为轻微违法但对原告权利不产生实际影响」（与程序轻微违法选项实质同义），答案改「实施主体不具有行政主体资格」（该情形属确认无效），解析不变；cs-4317「民诉证据种类不包括」选项「微信聊天记录」与解析矛盾（聊天记录属电子数据系法定证据），选项改「新闻报道」，解析同步改写；本批cs-3723~cs-4323共600题其余零问题；qbank-index tt131→tt132（cs-bank-2 bytes更新），index.html FALLBACK联动；题目核验专项第十六至十八批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 两道：cs-3611「盗窃罪与抢劫罪的区别不包括」答案键错标「是否使用暴力或胁迫」（该点恰为两罪核心区别，与解析矛盾），答案改「是否非法占有」，解析不变；cs-3599「盗窃罪的加重情节不包括」选项中多次盗窃、携带凶器盗窃同为入罪情形而非加重情节（三选项均可选），题干改「盗窃罪的入罪情形不包括」，答案改「数额巨大」，解析重写；第十六批cs-3174~cs-3323共150题、第十七批cs-3324~cs-3473共150题均零问题；qbank-index tt130→tt131（cs-bank-1 bytes更新），index.html FALLBACK联动：题目核验专项第十五批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 两道：cs-3105「合同解除的情形不包括」答案键错标「迟延履行主要债务经催告仍未履行」（该情形属民法典第563条法定解除情形，与解析矛盾），答案改「一方经营状况恶化」，解析重写；cs-3101题干「合同成立的要件」与解析「合同生效的一般要件」概念错位，题干改「合同生效的一般要件不包括」，答案与解析不变；qbank-index tt129→tt130（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v218→v219：题目核验专项第十四批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 一道：cs-2950「犯罪停止形态的种类不包括」原答案「犯罪既遂」与通说矛盾（停止形态含完成形态既遂与未完成形态预备/未遂/中止，解析自相矛盾），答案项改「犯罪动机」，解析重写；qbank-index tt128→tt129（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v217→v218：题目核验专项第十三批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 一道：cs-2810「共同侵权的构成条件不包括」原答案「具有因果关系」违反侵权法基本原理（任何侵权责任均须因果关系），选项改「具有共同的经济利益」，解析重写；qbank-index tt127→tt128（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v216→v217：题目核验专项第十二批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 两道：cs-2583「食品安全法适用范围不包括」答案「食用农产品的市场销售」错误（食品安全法第2条明确食用农产品的市场销售应当遵守本法），选项改「食用农产品的种植养殖环节」（该环节适用农产品质量安全法），解析重写；cs-2685「法律原则的种类不包括」原四选项按通说分类全为种类且解析自相矛盾，答案项改「道德原则」，解析重写；qbank-index tt126→tt127（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v215→v216：题目核验专项第十一批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 四道：cs-2438选项「继承费用和债务」捆绑半对半错（税收征管法第45条税收优先于无担保债权，债务不得优先于税款），改「继承费用」为答案项、原「继承费用」位改「丧葬费用」，解析重写；cs-2487题干「人格权的行使限制是？」歧义（限制实为禁止行为），改「人格权不得？」，答案不变、解析补民法典第992条；cs-2507「行政处罚的设定权不包括」答案「国务院部门规章」与行政处罚法第13条矛盾（部门规章可设警告、通报批评或一定数额罚款，解析自列），选项改「乡镇人民政府的规范性文件」，解析重写；cs-2535「录用程序不包括政审」与cs-1886同款坏题（考察政审属录用程序），选项改「公证」，解析重写；qbank-index tt125→tt126（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v214→v215：题目核验专项第十批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 三道：cs-2273「四个自信」题干「居于根本地位」非标准表述（标准：道路是实现途径、理论是行动指南、制度是根本保障、文化是精神力量），改问「属于实现途径的是」，答案道路自信不变、解析重写；cs-2293「五位一体」题干「居于基础地位」与通行表述冲突（社会建设是条件、生态文明是基础），改问「居于条件地位的是」，答案社会建设不变、解析重写；cs-2294「居于条件地位」应为「基础地位」，改问「居于基础地位的是」，答案生态文明建设不变、解析重写；qbank-index tt124→tt125（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v213→v214：题目核验专项第九批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 六道：cs-2121四大名砚题原四选项全在名砚之列（澄泥砚改贺兰砚）；cs-2149降水节气误含小满（选项与解析删小满）；cs-2204「个人魅力」答案与解析自相矛盾（改血缘关系）；cs-2210「事后控制」与反馈控制同义易歧义（改目标管理）；cs-2212「正文」是格式要素答案与解析矛盾（改拟稿人）；cs-2215「加急」是规范紧急程度答案标错（改急件为干扰项，答案紧急，解析引《党政机关公文处理工作条例》特急/加急两级）；qbank-index tt123→tt124（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v212→v213：题目核验专项第八批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 三道：cs-1946解析「uRLLD」更正为「uRLLC」（5G三大应用场景标准缩写）；cs-2038题干「神舟十七号」改为「神舟十六号」（景海鹏为十六号指令长，十七号指令长为汤洪波），答案与解析不变；cs-2049「天算一号星载智能计算机」经检索查无实据（仅有天算星座/三体计算星座），整题改写为「银河系列」超算题（1983年银河一号，答案：超级计算机）；qbank-index tt122→tt123（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v211→v212：题目核验专项第七批修复（2026-12-04 晚间连续执行）——cs-bank-1.js 四道：cs-1781「火山之国」答案由日本改为印度尼西亚（印尼活火山数量居世界首位）并重写解析；cs-1801死缓25年题补「被限制减刑的」限定（刑法第78条，普通死缓不适用25年）并重写解析；cs-1886「录用程序不包括」选项「政审（政治考察）」与解析自相矛盾（考察政审属录用程序），改选项为「公证」；cs-1889题干「伊斯兰教创立」改为「穆罕默德迁往麦地那（伊斯兰教历元年）」（622年为教历元年非创立年），答案622不变；qbank-index tt121→tt122（cs-bank-1 bytes更新），index.html FALLBACK联动 */; /* v210→v211：题目核验专项第五批修复（2026-12-04 晚间连续执行）——cs-1527解析把9月3日误作「日本签署投降书的日子」（实际1945年9月2日签署），解析重写，答案（9月3日）不变；qbank-index tt120→tt121，index.html FALLBACK联动 */ /* v209→v210：题目核验专项第四批修复（2026-12-04 晚间连续执行）——cs-1328题干拼接不通（「唯一内流大运河与世界文化遗产兼具」），改写为「我国古代开凿的、2014年列入《世界遗产名录》的运河是」，答案（京杭大运河）与解析不变；qbank-index tt119→tt120，index.html FALLBACK联动 */ /* v208→v209：cs-1255解析同步删「大型」二字与题干一致（2026-12-04），其余零改动；qbank-index tt118→tt119，index.html FALLBACK联动 */ /* v207→v208：题目核验专项第三批修复（2026-12-04）——cs-bank-1.js 两道：cs-1170解析「不得延长」改为「经本院院长批准可延长一个月」（民诉法简易程序审限3个月、可延1个月，答案不变），cs-1255题干删「大型」二字消除歧义（安庆内军械所为第一个近代军事工业，答案不变）；qbank-index tt117→tt118（含cs-bank-1 bytes修正），index.html FALLBACK联动 */ /* v206→v207：题目核验专项首批修复分片缓存参数二次升级（2026-12-04）——cs-bank-1.js 三道修复（cs-3278/cs-2521/cs-2110）与926f684露营题修复同处tt116窗口，为避免窗口期学生缓存旧分片，tt116→tt117（index.html FALLBACK联动） */ /* v205→v206：资料分析题干泄漏答案修复（2026-12-04 报错池+体验官问卷双暴露 zl-11081）——题干已给「露营人次同比增长33.6%」却问增长率，答案直接可见；改问法为基期量计算（2020年露营人次≈916÷1.336≈685.6万），选项重设为230.4（增长量混淆）/608.7（错乘1−增长率）/685.6（正确）/916.0（抄现期），answer=2，解析重写；题干材料零改动；qbank-index tt115→tt116（含qk-ziliao-02 bytes更新），index.html FALLBACK联动 */ /* v204→v205：全库答案键-解析矛盾扫描修复25道（2026-12-04 学生两次截图暴露 cs-7314、zl-544）——全库66339题逐对象解析一致性扫描，206道疑似逐题人工分拣，确认25道答案键与解析矛盾：数量关系15道比例题答案键为解析倒数（sl-754/755/756/757/759/762/766/768/770/771/775/778/779/780/781，正确答案均在选项index 1，已独立重算验证）、zl-534（28.7%→25.6%）、cs-1530（抗战胜利→中央人民政府成立）、cs-2296（国家主席→全国人大主席团）、cs-5462（九十八天→九十天）、cs-7314（三水铝石→一水硬铝石）、jd-gf-019（2005年→2001年）、jd-zz-057（发展才是硬道理→解放思想实事求是）、zz-30834（能源消耗→科技创新）、zz-30892（外事工作→群众工作）、zz-31093（党员老龄化→脱离群众），全部只改answer字段；qbank-index tt114→tt115（index.html FALLBACK联动） */ /* v203→v204：资料分析答案键批量修复（2026-12-04 学生截图暴露 zl-544）——qk-ziliao-01.js 中19道题答案键错标第0项与解析矛盾：两年期增长13道（zl-540/544/560/563/567/574/587/720/722/725/726/738/743，其中720~743为隔年增长）、年均增长4道（zl-766/776/777/797）、隔年增长2道（zl-734/753），全部按解析重算值改指正确选项；zl-743解析浮点尾巴23.799999999999997%修为23.8%；题干/选项/解析数值零改动；qbank-index tt113→tt114（index.html FALLBACK联动）；全量复验131道可重算题答案键异常=0 */ /* v202→v203：问卷反馈三项修复（2026-12-04 用户拍板）——①省考整套卷第1-20套去重替换：index-b34.js 中 gk-sk 20卷实测391组重复，替换580处（言语339/判断150/推理24/资料38/数量16/常识13），全部同diff保留首现、余量题替换，自检20套重复组=0且与全部104卷零冲突；②语句衔接38道解析错配重写：qk-yanyu-04.js 中 yy-n0xxxx 解析与答案错配全部重写，prompt/options/answer零改动，qbank-index tt112→tt113（题库分片缓存参数联动，index.html FALLBACK tt111→tt113同步）；③报错抓取表格修复：yc-enhance.js quizPrompt v4 检测 .md-tbl 按行重建「|」结构（含表头分隔行，上限300字），修复报错池快照把表格题干拆散失真，yc-enhance.js v28→v29（index.html 加载参数联动） */ /* v201→v202：三大活动再次重开（2026-12-04 15:13 用户指令）——revert ee12beb 封存：转发送好课/1元3天技巧课/100名体验官入口与活动页全部恢复，维护罩撤除，学生可正常访问 */ /* v199→v200：十二月专区整改（2026-12-04 用户指令）——①押题卷置顶：川沪粤津16份冲刺卷＋六套原创预测卷入口移至专区置顶第一个板块，页顶加「押题卷在这里」提示条；②视频全部同步：新增落地页「12月省考视频课·全部同步」板块，跨省精讲课19节（精讲长课9＋高频题型全盘点10）直接展示，八省分模块视频65节折叠展示，sk-videos.js v6→v7 */  /* v197→v199：三大活动临时重开（2026-12-04 02:45 用户指令）——撤销 v198 封存：转发送好课/1元3天技巧课/100名体验官入口与活动页全部恢复，学生可正常访问；早晨7点将再次封存（恢复 v198 内容） */ /* v196→v197：安全公告上线（2026-12-03）——服务器遭攻击事件向全体学生说明：①新增 sec-notice.html 完整公告页（处置四项/三张云平台告警截图/40秒回应视频/态度声明）；②index.html 新增精简安全公告弹窗（深蓝黑+警报红风格，24小时一次+会话内不重复，按钮跳完整公告，埋点 sec_pop_view/sec_pop_open） */ /* v195→v196：埋点事件池二次断流修复（2026-12-03）——①yc-track.js v9：textdb.online 写入有20万字符上限（探针实测：200,002字符返回HTTP 200但body={"status":0,"error":"内容最多20万字符"}），v8只看HTTP状态码把超限写入误判成功，事件池回补后涨到200,010字符压线，online侧静默停更（12-02 23:17后零进数据，dev侧不受限继续收数）；现改解析响应体status===1才算成功；②POOL_CAP 3000→2000（约133KB，留足余量）；③全站9页引用?v=8→v9 | v194→v195：拍题讲解彻底重做（2026-12-02）——①修复致命bug：AI接口配置文件只存COS（密钥不进仓库），github.io通道fetch本站404后按原写法返回null不触发COS备用分支，致主通道学生点提交永远提示「讲解服务还没接好」——改为404/断网均回退COS，提交时配置未到手现场补拉一次；②整段移除Tesseract本地识别（中文印刷题识别差、jsdelivr词库十几MB国内常加载失败，乱码填框毁信任），流程改为拍题→框题→提交AI直接看图认题讲解，识别文字框改为可选补充；③讲题请求超时120s→60s、网络错误改中文提示并引导重试、HTTP非200抛出真实错误；sw.js仅版本注释变更，scan.html为网络优先即时生效 | v193→v194：学生反馈7项修复（2026-12-03）——①答题卡跳题：点格子跳题后收起答题卡面板（index-b34.js）；②模考点省考卷跳回主页：openCard 弹层切换改 replaceState 清历史标记，修复异步 history.back() 把新弹层顶掉（index.html）；③答题中跳回主页：4页 autoReload 增加答题视图保护，模考弹层(ycOb*)一并罩住；④资料下载404：materials.html 10个讲义文件名模块1~5改模块一~五（40处），32个COS链接全部核验200；⑤收藏夹按模块分组+单题/整组重练（index-b34.js）；⑥作答痕迹：切题/重进恢复已选与对错显示（index-b34.js）；⑦qbank-index v tt105→tt106（index-b34.js 缓存参数联动） | v192→v193：体验官活动新增「我的抽奖权重」实时看板（2026-12-02）——tiyan.html 报名成功后显示当前预估权重（基础1+每日达标天数+全勤+3，最高13）、达标进度条、今日是否已交；问卷详细描述新增至少20字硬校验（凑字数/过短如「卡顿」不予提交、不计权重），问卷说明/权重规则卡/活动声明同步改写；提交成功后看板即时刷新 | v191→v192：体验官活动时间规则修正（2026-12-02）——报名截止12-09 19:00不变；打卡期改为每人自报名成功起连续7天（最晚一批12-10~12-16）；问卷截止与抽奖统一12-17 19:00（TASK_END）；活动页规则/步骤/声明同步改写 | v190→v191：埋点/心跳断流修复（2026-12-02）——①yc-track.js v8：事件池 online 写入由 GET 拼 URL 改表单 POST（事件池涨到18KB后URL编码超平台上限被连接重置，双写全败致事件全压学生本地、1元课漏斗与性能样本断流）；②index/mtest-reg/videos 的实时在线心跳与统计写入改 online+dev 双写（原 videos 心跳只写 dev，dev 整体失效即全断；index/mtest-reg 剩余4处 GET-URL 写入同步改表单 POST）；③全站9页 yc-track.js 引用统一 v8；学生端本地积压事件将随缓存轮换陆续补报 | v189→v190：体验官报名表新增「付款手机号」必填项（第8天抽奖发奖依据，11位校验，写 ycgk-tyen-v1 pay 字段，已提交页显示登记付款尾号）；驾驶舱报名明细新增付款号码列（默认打码，点击显示完整） | v186→v188：100名真实体验官活动上线（2026-12-02）——①新增活动页 tiyan.html：奖品实拍图、人人保底加赠（3D模型工具/申论人工批改10次/2小时电话视频问诊/秒题蒙题独家技巧电子版）、1元课报名动线（活动页→1元专区拍课→截图→回活动页勾选已购买+上传订单截图）、权重制抽奖规则（基础1+全勤≤7+报告全交+3+优质反馈+2，最高13倍）；报名表须登录、勾选已购买、必传订单截图（canvas压缩后写 ycgk-tyen-img-<锚点>，报名记录写 ycgk-tyen-v1 双源池 fail-closed），活动窗口 12-02 12:00 至 12-09 19:00；②index.html 新增活动弹窗（活动期每次打开弹一次，「不再提醒」永久关闭，6小时兜底频控）与首页体验官活动卡（1元课卡下方，活动期外自动隐藏）；埋点 ty_pop_view/ty_pop_go/ty_pop_later/ty_home_card/ty_page_view/ty_go_buy/ty_reg_ok/ty_reg_err | v185→v186：拍题讲解正式点亮（Agnes agnes-3.0-flash，免费接口）——讲题提示词改为「过程在前、答案在后」格式：实测原格式模型会先抢答导致答案行与解题过程不一致（行程题三连错），改为答案后置后同一题目三连对，且不再输出犹豫/自我纠错内容 | v184→v185：拍题讲解接入准备——scan.html 的 AI 接口配置增加 COS 回退加载（GitHub Pages 通道本地无配置文件时自动改读 COS，双通道均可点亮）；接口配置文件本身只存 COS、不进代码仓库 | v183→v184：全库题目去重与内容修正（2026-12-02）——①预测卷A/B卷撞题清理：江苏A卷13道图推题与B卷完全重复，删除A卷重复题（其中1道A/B答案冲突，经目检渲染与规律验证保留B卷正确版）；②图推旧分片镜像清理：旧分片82-99与新分片100-125存在6076个同id镜像题，独有756题并入新分片qk-tuitui-126，索引/idmap/scan-index同步摘除旧分片引用，学生端题库下载省约8MB；③内容修正2处：yy-14706言语题解析结句与答案矛盾（答案为「填补」解析却写「故选D」）改为支持「填补」的正确解析，cs-6740常识题题干模板拼接不通改为通顺表述（答案与解析不变） | v182→v183：注册失败紧急修复+账号面板改进——①cloudGet 区分「键不存在」与「网络故障」：未注册手机号查云端绑定两条线路均返回空内容，v14 误判为网络故障致 12-01 18:02 起新用户注册全部失败（重试3次后报「网络不稳定」），现改为任一线路 HTTP 成功且返回空即视为未注册正常放行，真网络故障仍 fail-closed 重试3次报错；②账号面板（已注册）补「退出登录」入口，与同步面板同款逻辑，两处都有退出；③登录/注册页签对调：登录在前、注册在后，默认聚焦登录框；④首访强制公告弹窗下架（用户明确要求），注册引导走顶栏入口；缓存参数 yc-account.js?v=14→v15（index/mtest-reg 两处同步） | v181→v182：双云端镜像分叉修复（2026-12-01，修「报错池停在49条/看板数据停在11-30」）——①yc-enhance.js v25 报错池改双源合并上报（并集去重，保留已处理版本）；②yc-track.js v7 事件池 flush 改双源等齐合并再写回；③index/mtest-reg 遥测 get() 改双源并发取 ts 较新者；④err-view.html 读侧双源合并+按时间倒序 | v180→v181：无感自动升级（用户确认）——①install 即 skipWaiting，新版本装好自动激活，不再等待学生点更新条；②页面导航改「网络优先+1.8s超时回退缓存」：有网每次打开即最新页面，网络慢/断网用缓存秒开兜底，离线兜底链保留；③index/mtest-reg 增加 controllerchange 自动刷新（页面在前台时延后到切后台再刷，不打断答题；sessionStorage 10秒防循环）| v179→v180：空间构造三视图族修复——①三道三视图题(kj-201/202/203)每题4个选项中3个图形完全相同(含正确答案)，选相同图形会因位置不同被判错，已全部去重为4个互异图形(满格3×3/缺不同位置格)，规律与判分逻辑不变；②kj-202答案键错误(指向8格选项，主视图实为满格3×3)修正为满格选项A；③kj-203题干图与体素数据不一致，从_voxels重绘等距图；④三题题干viewBox 240x200→240x220修复底部10px裁剪(kj-203重绘后viewBox自适应)；qbank-index tt104→tt105 | v178→v179：跨设备同步全面检修（P0+P1+P2）——①登录接回后界面不刷新：bootPull/pullNow 合并云端数据后若发生变化自动刷新页面（30秒防抖）；②网络抖动防裂号：yc-account.js v14 ensureCode 改 fail-closed（连不上账号服务时不再生成新学习码，重试3次后提示稍后再试），boot 自愈切码；③省考专区/预测卷页补齐同步引擎（shengkao.html、yuce.html 嵌入与 index 相同的云同步层，skzone/yuce 两键 deepMax 合并）；④mtest-reg.html 同步键补齐至10键（含 yc-quiz-resume-v1/yc-paper-resume-v1）、账号脚本引用 v10→v14；缓存参数 yc-account.js?v=14（index/mtest-reg 两处同步） | v177→v178：图推「平移」族233题出框修复——图形沿移动方向移出120×120画框被裁剪、正确答案看不见（学生报错tt-24595暴露）；全部居中平移回框内，规律与答案序号不变；qbank-index tt103→tt104；12月8省考试专区江苏分栏上线——A/B/C三类全真预测卷精讲21节（js3s-a/b/c-full+m1~m6，1280×720 H.264，封面帧21张，片头片尾不上架）与21份配套讲义试卷PDF（每套总合集+5模块讲义+试卷，解析含于总合集）上架；videos.html江苏分栏21条（与远端江苏难题30题2条合并共23条）、YCGK_NEWS加12-01上新、声明条改其余四省制作中；sk-videos.js江苏填入21条按刷题模块名分组；缓存参数sk-videos.js?v=5→v6、videos.html?v=14→v15（index/pdf/mtest-reg/08-main-ui.jsfrag四处同步） | v175→v176：新增「图形推理·空间构造」专项模块（kongjian.html 3D工具+题库9题，qbank-index tt102→tt103） */
/* v265→v266：问卷分诊4项P1修复批（2026-12-08）——①资产通道切回COS优先（镜像已补齐至HEAD v265/tt156，14文件md5核验一致；github.io国内不稳定，COS 0.3s秒回），版本记账改双源取最大值防降级，FALLBACK对齐tt156；②安卓退出登录补清Cookie兜底副本ycgk.acc.v1与yicheng-gk-user-v1（yc-account.js v16→v17），四Tab我的页新增「退出登录/切换账号」入口；③积分明细正负分色附明细、商城列表改外层弹窗统一滚动（安卓嵌套滚动内层滚不动）；④逐题作答记录yc-quiz-progress-v2纳入跨设备同步（done映射按题并集c/w/t取最大，上限4000题防快照膨胀）；仅index.html/mtest-reg.html/assets/yc-account.js/assets/yc-fourtab.js/sw.js，题目数据零改动；qk-kongjian-01.js为另一会话未提交改动不随本批 */ /* v253→v254：惊喜弹窗+0元课登记页上线（2026-12-06 站长指令）——①index.html 新增惊喜弹窗：仅注册学员（yicheng-gk-account-v1 有 tail）可见，完整手机号或尾号命中1元课付费名单（ycgk-paid-v1）自动跳过；文案=系统随机抽取近期活跃学员，0元上原价199元《3天刷题技巧课》（12月7日周一晚19:00开课连上3天/六大模块153个秒题技巧/独家蒙题技巧/课后按考试类型一对一整理针对性资料），底部注明手机号仅用于收开课短信、短信内告知添加老师企业微信安排课程和资料；点「需要」记 ycgk.gift.v1 并跳 gift.html 登记，点「不需要」记录后永不再弹，✕关闭24小时后再试；答题视图不弹；启动后延迟4秒错峰；②新增 gift.html 登记页：手机号(11位校验)/考试类型/地区(31省份)/预计考试时间/考试底子/年龄/是否上过亿成老师的课含微信小程序(必选)全必填，提交写 ycgk-gift-v1 池（seen/yes/no/sub 四类事件），成功页展示等短信→加老师企业微信→安排课程资料三步；③统计口径：触发=seen、需要=yes、不需要=no、填完=sub，随时可拉池子出报表；题目数据零改动；qk-kongjian-01.js 为另一会话未提交改动不随本批发布 */ /* 主文件：stale-while-revalidate；题库索引/idmap：network-first（防老题复活，失败回退缓存） */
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
    e.respondWith(
      caches.open(CACHE).then(function (c) {
        var netP = fetch(req).then(function (res) {
          if (res && res.ok) {
            c.put(req, res.clone()); trimCache();
            return res;
          }
          return null;
        }).catch(function () { return null; });
        var tP = new Promise(function (r) { setTimeout(function () { r(null); }, 1800); });
        return Promise.race([netP, tP]).then(function (fast) {
          if (fast) return fast; /* 网络及时返回：本次打开即最新版 */
          return c.match(req).then(function (hit) {
            if (hit) return hit; /* 超时：缓存秒开兜底，网络结果后台继续写入供下次使用 */
            return netP.then(function (res) {
              /* P1-3：兜底链 网络失败 → 预缓存index → 预缓存offline.html → 内联离线提示页，任何情况不再白屏 */
              return res || caches.match('./index.html').then(function (h2) {
              return h2 || caches.match('./offline.html').then(function (h3) {
                return h3 || new Response(
                '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>亿成公考 · 离线</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#FAF8F2;font-family:-apple-system,sans-serif"><div style="text-align:center;padding:24px"><div style="font-size:40px">📡</div><div style="font-size:16px;color:#4A463F;margin:12px 0 6px">当前无网络连接</div><div style="font-size:13px;color:#8A857C">网络恢复后刷新即可继续刷题</div></div></body></html>',
                { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
              });
            });
          });
        });
        });
      })
    );
    return;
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
