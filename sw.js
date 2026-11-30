/* 亿成公考 · Service Worker
   1) 视频播放辅助：部分云存储默认域名给视频加"强制下载"响应头，
      这里在浏览器端转发视频请求，去掉该响应头后再交给播放器。
   2) 本站静态资源离线缓存：题库、脚本、样式首次加载后存到本地，
      二次打开不再等国外服务器，秒开；断网也能看已缓存的题。 */
var VIDEO_HOST = 'yicheng-video.oss-cn-beijing.aliyuncs.com';
var CACHE = 'yc-static-v176'; /* v175→v176：新增「图形推理·空间构造」专项模块——主页模块列表政治理论后新增红色标记专项卡（标题红字+「专项」徽标），点进模块即刷空间构造专项题库（qk-kongjian-01：六面体折叠6题+三视图3题，全库查重0、答案经独立折叠复核）；模块内嵌免费3D演示工具入口，新页面kongjian.html：CSS 3D展开图折叠动画（展开/折叠/自动旋转/手指拖动旋转）、点击任意面高亮对面（与题库折叠算法逐题核对一致）、三视图3D体素查看器、练习区逐题作答与解析；qbank-index tt102→tt103（登记kongjian模块9题），index.html FALLBACK同步tt103；缓存版本升级强制刷新 */ /* v171→v172：资料领取专区板块排序调整——materials.html 国考板块移到最后，新顺序：省考→事业编→军队文职→三支一扶→央国企→国考，顶部吸顶导航条顺序同步，72条资料与25个子分组原样保留；缓存版本升级强制刷新 */ /* v170→v171：手机端彻底停用草稿纸——yc-draft.js v4：触屏且屏幕短边<600px判定为手机，脚本入口直接退出（不建草稿面板、不建小圆钮），平板（触屏短边≥600px）保持默认展开、电脑端保持默认收起成小圆钮；index.html缓存参数V26→V27强制刷新 |/* v169→v170：1元课报名页试看视频补装统计——yiyuan.html新增yy_video_play（点开，每次会话计1次）与yy_video_done（看完）事件进事件池；驾驶舱漏斗卡新增「视频点开/看完视频」两卡 | v168→v169：资料领取专区分类整理——六大板块新增25个子分组，72条资料按类型归位重排，顶部吸顶分类导航条 */ /* v168→v169：资料领取专区分类整理——materials.html 六大板块（国考/省考/事业编/军队文职/三支一扶/央国企）内部新增子分组（押题卷/整套卷/冲刺与考点手册/考情与冲刺规划/行测考点与提分/申论与写作/专项题集/面试/备考指南/公共科目/专业科目/分岗备考要点等25个），条目按类型归位重排（教师编·央国企核心考点速记从国考板块移入央国企板块），72条资料一条不少；顶部新增吸顶分类导航条（六板块锚点直达）；缓存版本升级强制刷新 | v167→v168：1元课统计上报管道修复——yc-track.js v6：flush读取改双源（textdb.online+textdb.dev任一可用即写）、超时2.5s→8s、新增每3分钟定时重发+visibilitychange回前台补发+pagehide补发，积压事件陆续补报；index/duianswer/mtest-reg/scan/shengkao/yiyuan/zhuanfa七页引用?v=6 | v166→v167：12月8省考试专区江苏首条视频上架——江苏难题30题逐题精讲（图形推理15题＋数量关系几何15题，jsnt30）进12月专区：videos.html专区新增「12月8省·江苏」条目（挂配套讲义PDF）、声明条更新为已上架广东25段/上海6模块/北京12节/江苏1条；assets/sk-videos.js江苏按刷题模块名填入（数量关系+判断推理各1条，同源同标题），sk-videos.js缓存参数v4→v5；videos.html缓存参数v13→v14（index/mtest-reg/pdf/08-main-ui.jsfrag四处同步） | v164→v165：定向收货信息表单——yc-account.js v13：站内消息新增 form:'addr' 类型，命中学生打开应用自动弹「收货信息」表单（收货人/手机号预填/收货地址，校验后写 ycgk-addr-v1 云池，fail-closed 防覆盖），提交成功才标记已读+本机完成标记，本会话只自动弹一次；index.html 引用 yc-account.js?v=12→v13；缓存版本升级强制刷新 | v163→v164：喜报弹窗改版——申论大作文条目置顶（押题卷三原题命题「执法的力度与温度」35分，真题执法类大作文立意同向命中）、「恭喜」按钮改单字「赞」 | v162→v163：草稿纸v3真实落地（v161仅升参数漏改yc-draft.js文件，电脑端卡住写不了字+长按弹蓝框根治）+首页2027国考喜报弹窗（六条命中含言语理解刚柔并济，只弹一次，YCTrack统计）+缓存参数V25→V26 | v161→v162：12月8省考试专区北京分栏上线——videos.html新增「北京一/北京二」两套全卷精讲12节（bjq-s1-01~06=第一套完整版+五模块、bjq-s2-01~06=第二套冲刺强化版，1280×720 H.264逐段核验，封面帧12张，片头片尾不上架），14份配套讲义PDF上架（每套完整版+总合集+5模块讲义，files/京考行测全真预测卷_完整版.pdf等），每节desc含逐字稿要点+亿成老师主讲+口径声明；YCGK_NEWS加11-30上新；声明条摘除北京「制作中」；assets/sk-videos.js北京按刷题模块名填入12条（政治理论4/言语2/数量2/判断2/资料2，与视频页同源同标题），sk-videos.js缓存参数v3→v4；videos.html缓存参数v12→v13三处同步 | v160→v161：草稿纸修复——yc-draft.js v3：平板/手机草稿纸写字时弹系统剪切粘贴框根治（草稿纸禁长按菜单与文字选择、展开期间整页临时禁选、手掌防误触），缓存参数V24→V25 | v159→v160：刷题进度跨设备同步——续刷记录（模块练习yc-quiz-resume-v1/整套卷子yc-paper-resume-v1）纳入学习码云同步，合并按记录时间新者胜，换设备也能从「继续上次练习」接上没做完的题 | v158→v159：积分误报修复与定向致歉——问卷页/同步导入/云合并加分路径补刷新积分校验点（此前问卷+200分被误判为篡改积分，弹严重警告并上报），定向补偿名单（同步码精确匹配、一次性发放+300），预警池两条+200记录标记误报 | v157→v158：省考专区上海分栏视频补接线——assets/sk-videos.js上海填入6段六大模块视频（shq-01~06：常识判断/言语理解与表达/数量关系/数理能力·科学推理/判断推理/资料分析，与videos.html专区同源同标题，直链走github.io media/shq-01~06.mp4），此前视频只挂在视频页、专区上海分栏视频清单为空显示「整理中」；sk-videos.js缓存参数v2→v3 | v156→v157：省考专区资料按省归位——MATS全部41条加prov标签（common/js/sh/bj/zj/sd/gd/tj/sc），页尾资料领取列表按省分组展示（八省通用/江苏/上海/北京/浙江/山东/广东/天津/四川，每组带份数），省份板块新增「📦 本省资料领取」区块（本省专属+八省通用，与页尾同池同卡片），卡片渲染抽共享函数经window.SK_MAT跨IIFE暴露，事件监听挂document捕获使省份板块动态资料卡同样响应；缓存版本升级强制刷新 | v155→v156：修复省考专区省份板块空白——PLANS映射误放在资料领取IIFE内，renderProv作用域访问不到抛ReferenceError致内容区不渲染，移入主脚本IIFE（ORDER之后）；缓存版本升级强制刷新已缓存的坏版本 | v154→v155：12月省考倒计时7天分省学习计划上架——新增9份计划页（共性节奏框架八省通用＋江苏/上海/北京/浙江/山东/广东/天津/四川各省倒计时7天计划，Day1–7按天排的动作清单：时段/做法/指向资料/达标标准四列表格，指向资料列做成站内分册链接，页头SK-2027-01~09链接12月省考专区），shengkao.html资料领取区MATS数组32→41条（hot标记）＋省份板块新增「倒计时7天计划」入口卡（PLANS映射+renderProv注入），materials.html省考板块新增共性节奏框架条目 | v153→v154：12月省考专区资料领取区扩容——新增八省备考参考资料24份（江苏/上海/北京/浙江/山东/广东/天津/四川 × 各3份：省情常识速记手册/特色题型精讲/高频考点专项题集，独立单页HTML，共314个题块与例题），全量质检：结构0错误、完整内容键跨文件查重0重复、投流违禁词0命中；shengkao.html资料领取区MATS数组8→32条 |  /* v152→v153：12月省考专区新增「资料领取」——shengkao.html 页尾新增资料领取区（8份资料：上海六大模块讲义PDF/广东全卷精讲分段讲义PDF/江苏难题30题讲义PDF/省考备考一本通/常识考点分省速查/行测分模块提分手册/申论分题型写作模板/申论热点素材与规范表述），每份「预览」（内嵌预览层，与资料页同款）+「一键保存」（download 直下，微信/苹果拦截弹分步引导），保存/打开统计与资料页同池 ycgk-mat-v1；5份缺失资料补同步COS（files/12月8省考试专区_全卷精讲分段讲义.pdf、江苏省考难题30题·配套讲义.pdf、省考备考一本通.html、省考常识考点分省速查.html、省考申论分题型写作模板.html） | v151→v152：12月8省考试专区上海分栏上线——新增「上海 · 六大模块」6段（shq-01~06：常识判断/言语理解与表达/数量关系/数理能力·科学推理/判断推理/资料分析，各20母题，1920×1080逐段ffprobe核验，无需转码），封面帧6张，配套讲义PDF（23页，files/上海市考高频考点母题精讲·6模块讲义.pdf）挂全部6节，声明条摘除上海「制作中」并补上海资料包完整版下载入口，其余六省制作中保持不动；YCGK_NEWS加11-30上新；videos.html缓存参数v11→v12四处同步 | v150→v151：12月省考专区纠错重发——撤销误部署（ff03755曾误删北京类比组、广东/天津题量缩水），重建八省题库后重新合并：八省1597题（js230/sh215/bj185/zj224/sd158/gd215/tj200/sc170），较原版新增765题（js+99/sh+115/bj+85/zj+124/sd+58/gd+115/tj+99/sc+70）；完整内容键全量校验：跨省/省内查重0、违禁词0、解析格式0错误，答案分布≤38%；题库缓存参数v7→v8 | /* v149→v150：12月省考专区八省补题上架——八省新增592题（js+74/sh+101/bj+79/zj+72/sd+62/gd+70/tj+72/sc+62，含各省省情常识、图推SVG新组、科学推理等），全量校验0错误（查重/禁词/解析一致性/格式），答案分布均衡化；北京删除「判断推理·类比推理」组（feat口径修正）；题库缓存参数v6→v7 | v148→v149：注册/登录面板拆双页签——登录只填注册过的手机号即可接回账号（昵称不用再填），未注册号码自动切回注册视图并预填手机号，yc-account.js v11→v12 引用?v=11→?v=12 | v147→v148：强制注册口径统一+群码小卡收窄——公告强推与注册面板删除「暂不注册」类按钮（刷题已强制注册，弹窗不再提供绕过入口，点遮罩仍可关闭），注册输入框加必填星号（手机号×2、昵称），yc-account.js v10→v11 引用?v=10→?v=11；首页群码悬浮小卡移到左下角并缩小（216px→118px、二维码56→38px、去长文案仅留小码+进群按钮），自动弹窗维持停用，yc-group-qr.js v4→v5 三页引用?v=4→?v=5 | v146→v147：刷题强制注册——未注册不能刷题：yc-guestcap.js v1→v2（刷题额度30→0，未注册点刷题直接弹注册面板/温和提示，不再黑屏锁屏说狠话），index.html套卷/今日任务入口runQuiz加注册闸门+做题视图MutationObserver立即退出并弹注册面板（2秒节流），新增?reg=1/#reg直达注册面板，shengkao.html分模块一键刷题加注册闸门（注册按钮跳index.html?reg=1，含脚本未就绪内联兜底），三页引用?v=1→?v=2 | v145→v146：省考专区接入12月8省考试专区视频——assets/sk-videos.js广东填入25段全卷精讲（政治理论2/常识1/言语3/数量3/判断9/资料5/申论2，与videos.html专区同源同标题，直链走github.io media/gdq-01~25.mp4）；shengkao.html视频区支持展示暂无题库模块的视频（政治理论/申论），sk-videos.js缓存参数v1→v2 | v144→v145：12月8省考试专区上线——videos.html新增专区分组（12月6日八省同日笔试：四川/广东/上海/江苏/北京/山东/浙江/天津），首期上架广东卷全卷精讲25段（第01段_开篇_政治理论→第25段_申论思路_结尾总结，gdq-01~25，H.264逐段核验+封面帧25张），每节desc含该段讲义要点+亿成老师主讲+口径声明，配套讲义PDF（files/12月8省考试专区_全卷精讲分段讲义.pdf）挂全部25节，包内分段讲义页部署files/并从专区顶部声明条链接；YCGK_NEWS加11-29上新；videos.html缓存参数v10→v11三处同步 | v143→v144：省考专区改版——八省分区：每省考情速览（按2027各省大纲/题型更新）＋视频专区（新增assets/sk-videos.js，分省分模块，视频今晚起陆续上架）＋分模块一键刷题（单一难度、即点即答、模块进度独立显示）；顺带修复选A不计进度不回显的老缺陷；题库数据不变，进度键沿用ycgk.skzone.v3不丢进度 | v142→v143：zl-666比重题答案键修复（25000/100000=25.0%应为选项D，原answer与解析矛盾），tt100→tt101 | v141→v142：1元课弹窗按钮真机点不动根治——内嵌环境链接代理在捕获阶段拦<a>并阻断传播致冒泡监听失效，按钮改div+touchend点按判定/click双通道JS直达（强推卡/软卡/报名页外链同改），防滚动误触 | v140→v141：1元课弹窗加转化统计——首页弹窗曝光/点报名/关闭/静音、报名页访问（区分弹窗进入/直接进）、报名外链点击，全部进事件池；数据驾驶舱新增「1元课弹窗转化」漏斗卡 | v139→v140：tt-21926一笔画双解修复，两分片同步，qbank-index tt99→tt100 | v138→v139：1元课报名页停用自动福利弹窗——从首页弹窗进来的用户直接看内容，页面本身有报名按钮，不再二次弹窗打扰 | v137→v138：修复1元课弹窗按钮点不动——内嵌环境全局链接代理拦截<a>默认跳转，改为JS直达location.href（强推卡+引导卡）；首页内测横幅文案精简为「11月30日23:59:59前注册的用户永久免费」+实时通知 | v136→v137：首页最顶部新增1元课常驻报名卡（addYiyuanCard，红金渐变横幅：¥1限时+3天行测技巧课+老师亲自讲卖点+省考倒计时+立即报名按钮，点击进yiyuan.html，置于内测横幅之上常驻显示） | v135→v136：内测群二维码弹窗停用——站长指示打开应用不再自动弹群码（打开/第2次打开/交卷出分/打卡完成/注册完成/下次打开第一时间提醒全部停），yc-group-qr.js v3→v4（autoPopup直接跳过，仅保留右下角常驻小卡、各页面内嵌入口卡与手动点开全屏），四页引用?v=4 | v134→v135：1元课弹层升级——老用户刷题期间每3分钟重弹强推卡（此前仅打开时弹一次）；强推卡新增「本次刷题不再提醒」入口，点击写sessionStorage（ycgk.yiyuan.mute），本次会话停弹，重开应用恢复 | v133→v134：首页1元课报名页弹层——老用户每次打开应用即弹全屏强推卡（红金渐变、倒计时、1元CTA，可关闭），新用户（无标记）首次访问停留150秒后弹底部引导卡；localStorage键ycgk.yiyuan.v1（f=首访时间/n=引导已弹）；报名页yiyuan.html入库并同步COS | v132→v133：三门新课30节视频上架——videos.html新增两个分组（12月五大自主命题省考·精讲长课9节/12月五省市自主命题·高频题型全盘点10节）＋政治理论分组新增11节（近两年高频考点全盘点11类分讲），共30节（wdsz-jc-01~09/wdsz-gp-01~10/zzll-gp-01~11，H.264+AAC逐段核验，1920x1080封面帧30张），视频走GitHub Pages media/目录，oss字段填ycteacher.github.io绝对直链；每节desc含讲义要点＋口径声明（只讲考点规律与方法，不押题不保过）；YCGK_NEWS加11-29上新；videos.html缓存参数v9→v10（index.html/08-main-ui.jsfrag/pdf.html三处同步） |  v132→v133：省考专区扩容——八省562→832题（每省100题、江苏131、天津101，第三批手写题270题注入）；修复W2批次解析字母错位146处（选项洗牌重映射缺陷，含「B、C、D三项」整串重映射）；修复4道坏题（都江堰：李冰答案错、西湖：杭州答案错、三星堆：广汉两选项可答、天津港两选项可答）；进度键ycgk.skzone.v2→v3（插题致索引错位，旧进度清零） | v130→v131：省考专区体验修复——去同存异题干与选项面板重绘（完整网格边框、图一图二标注、问号独立，修复嵌套SVG导致的边框错乱）；题号跨组错位修复（此前第二板块起判分与进度记录错位，进度键升v2）；图形选项两列排版、题干图居中；电脑端≥768px字号与留白适配；题库按行测考卷板块重新归组（常识/言语/数量关系/判断推理/资料分析） | v129→v130：新增「12月省考专区」——首页对答案卡片旁新增红色入口卡片（addSkCard），新页面shengkao.html+八省数据文件assets/sk-{js,sh,bj,zj,sd,gd,tj,sc}.js（共113题：各省特色题型专项，数字推理/数学运算/科学推理脚本验算，图形推理按出题器SVG规范分难度生成，点选作答+进度本地记忆） | v128→v129：新增「2027国考对答案」专区——首页拍题讲解上方新增金色入口卡片（addDuiCard），新页面duianswer.html+数据文件assets/dui-2027.js（网友回忆版题干/选项/参考答案/解析，页面标注智能抓取仅供参考以官方为准），数据考后抓取更新 | v127→v128：云池写回 fail-closed 根治——全部共享数据池（注册台账/用户信息池/报错池/问卷池/统计池/实时池/视频池/资料统计/通知反馈/兑换订单/送积分回执/心跳分片）读失败或读到异常内容时禁止整池写回，防云存储抽风清空数据（11-28 注册台账被清事故根治）；yc-account.js v9→v10（另：明文留底回填改为成功才记标记，失败自动重试）；yc-track.js v3→v4；yc-enhance.js v23→v24；yc-notice.js v2→v3 | v126→v127：账号体系改造 v2——①真退出：同步弹窗退出登录改为清除本机登录态（yicheng-gk-account-v1/yicheng-gk-sync-v1/yicheng-gk-mig-v1/ycgk-bk2/ycgk.user.bump.pv/qz/vid），再次进入变访客，同手机号重登进度接回；②访客三档限制：新增 yc-guestcap.js v1（刷题累计30道/领资料3份/看视频1分钟软锁，materials.html/videos.html 接入，index.html 刷题轮询+MutationObserver 接入）；③同步码/识别码/邀请码 2026-11-30 23:59:59（北京时间）自动下架：yc-account.js v8→v9、yc-invite.js v4→v5、index.html 同步弹窗/邀请分享/横幅倒计时同步改，历史数据一律保留不删除；④注册提示文案统一催注册口径+名额紧迫提示（仅文案，无真实收费逻辑） | v125→v126：医疗编2000题占位数据全量替换为真实题库（生化124→取100/病理212→取200/解剖300/公卫+5/法规+2，全池题干前20字去重剔除6条跨文件重复；__sub映射为前端6子类：解剖300/病理与药理623/诊断150/临床常见病730/公卫99/法规98，补module:yiliao字段；答案分布0:516/1:506/2:471/3:507，难度1:826/2:1013/3:161）；qbank-index tt98→tt99 | v124→v125：医疗编扩容2000题——新增qk-yiliao-02~05四分片（解剖生理300/药理250/护理238/内科236/儿科158/诊断151/外科124/免疫128/中医100/公卫96/法规78/生化20/病理20/妇产81/心理20），人卫版教材口径、四选项互斥、题干前20字全库去重、解析逐题可读；qbank-index tt97→tt98(total=64831,merged=58745)；顺带登记v124已提交未建索引的qk-tuitui-82~91十片 | /* v123→v124：领资料接住钩子——materials.html 保存成功后弹底部提示条（资料已保存+答对每题+1积分可兑换礼品+马上去刷题/装到桌面双按钮，sessionStorage每次打开只弹一次，延迟700ms不挡下载）；顶部新增可关闭横幅（题库5.7万题免费刷答对涨积分，关闭永久记住）；转化统计池 ycgk-mat-hook-v1（shown/goQuiz/goInstall+按天，20秒节流，与ycgk-mat-v1分池）；复用既有积分规则不新增自动送分 */  /* v122→v123：学生档案迁入站长后台——dashboard.html 新增「学生档案」页签：注册台账（注册用户总数/今日注册，以注册台账为准，手机号脱敏）+用户列表（搜索/展开个人数据）+定向推送，随看板每30秒刷新；实时看板核心指标新增「注册用户」卡（注册台账口径+今日增量）；驾驶舱学生档案板块移除（保留送积分/明文留底/活跃学生榜），总览大数「注册用户总数」改按注册台账计，「学习码档案」单列；口径说明补注册用户条目 */ /* v121→v122：报错中心闭环——48条积压报错逐条核实处理（6题答案错误、10题选项错乱、3题题干主语错乱已修，其余核对无误），报错池每条加处理状态与说明，驾驶舱报错列表显示已处理徽章与处理说明、待处理计数只算未处理；qbank-index tt96→tt97 */ /* v120→v121：数据后台统一入口——dashboard.html 改版为「数据后台」：顶部新增主导航页签（实时看板/数据驾驶舱），驾驶舱整页内嵌（iframe 懒加载，不再跳转）；整体视觉按黑色专业风重装（深色底+光晕、毛玻璃吸顶栏、渐变卡片与选中态、品牌红标、自定义滚动条）；新增 dashboard.webmanifest 与 iOS 全屏 meta，支持添加到主屏幕独立打开； */ /* v119→v120：视频观看分析上线——①修复退出统计盲区（原口径只记30秒以上的退出，开头秒退全漏记，门槛降为5秒并新增<30s档）；②新增个人观看明细池（谁看了哪个视频、看了多久、看到百分之几，注册用户可对昵称，上限500台设备）；③数据驾驶舱新增「视频观察」板块：视频留存明细（人数/完播率/人均时长/退出分布）+看名单查到人+每日观看 */ /* v117→v118：删除「其他设备有新的刷题进度」提示条——云端进度本就后台自动合并，提示条只起提醒刷新作用，却会因多设备互拉/时序问题反复弹出打扰学生；同步数据不受影响 */ /* v117→v118：断点续刷补全——首页「继续上次练习」支持整套卷子存档（24h内、已答≥1题时显示「整套卷子第X题」，点击转写quiz-resume并按原卷paperId打开，从上次题位续刷）；qbank-index tt95→tt96 */ /* v116→v117：速算页适配——精简使用说明与手写提示文案，「写完了·对答案」点击后自动滚动到标准列式；问卷改版（3题改多选+新增备考画像4题+进度条）；申论批改修复（精确命中即满分+补24处同义词表）；qbank-index tt94→tt95 */ /* v115→v116：通知栏修复——textdb.online对无数据key返回200空体致通知不弹，cloudGet空响应改为继续尝试下一源+单源6秒超时；通知数据补写textdb.online双源 */ /* v111→v112：后台功能升级——①dash手动送积分卡重做：手机号/学习码自动识别，实时档案匹配(无档案红字提示可强制赠送)，confirm二次确认，默认消息一字不改写入reason与msg；②学生端送积分匹配升级：手机号精确匹配优先于学习码，尾号+昵称兜底，学习账号卡显示脱敏手机号，同步弹窗移除学习码入口(注册手机号=同步凭证)；③dash总览大数3卡(注册用户/同步账号/兑换订单)+活跃学生榜Top10(云端答题总数)；④dash订单列表异常标记：flagged置顶+黄色异常待核标签+一键标记/取消；⑤一键报错预检卡：拉取报错记录按idmap只读校验(题号在库/题干前15字比对/图片HEAD抽检)，紧急报错顶部红幅计数；⑥每日登录上报ycReportLogin(累计/连续登录+云端答题总数，fail-open)；⑦一键报错严重度分级sev(白屏/打不开/闪退/兑换/支付→urgent) */ /* v110→v111：异常订单冻结+定向申诉通知——云端两条异常订单(RDMWZAZUOV940/RDMWYC8AV2533)标记frozen待申诉，dash订单卡红色冻结标签；定向弹窗仅按本地兑换记录oid精确匹配触发(不误伤普通学生)，每次打开应用弹1次，文案为站长定稿口径；点申诉按钮存预填并跳问卷，一键报错/问卷自动带tag=appeal与订单号，dash意见列表申诉置顶橙色标签；通用刷分警告文案同步改为「异常积分获取/依法追究责任并移交相关平台处理」口径；qbank-index tt93→tt94登记qk-tuitui-125(100题,零撞号) */ /* v109→v110：刷分警告文案升级——标题改「严重警告」，正文列明《治安管理处罚法》第四十九条与《刑法》第二百六十六条诈骗罪、依法报警处理、证据固定上传、订单不发货/积分清零/账号封禁 */ /* v108→v109：刷积分持续警告——积分账本加本地校验键，余额与校验不符(疑似篡改)时每次打开应用立即弹警告弹窗且每45秒重弹，弹窗文案告知已记录上报、刷分订单不发货；首次上报学习码/尾号/昵称/余额到云端台账；恢复正常后警告自动停止 */ /* v107→v108：积分体系收紧——商城档位调整(新增专属备考计划表200分/一对一咨询600→300/实物全线提价：真题卷1500、书籍5000、加湿器12000、电饭煲25000、平板80000、手机200000)；刷题/答对加分加每日100分上限；邀请好友10→50/人；实物兑换需已注册手机号；兑换订单随带积分流水快照(余额/当日得/近30条流水)，后台订单可展开查积分来源 */ /* v106→v107：一键报错带编号——做题页计数器挂当前题全局编号(data-qid)，报错确认弹窗与提交成功提示均显示编号（如 cs-155），上报数据新增 id 字段；学生零填写零上传 */ /* v105→v106：拍题讲解改版——删除「在题库里找原题」，主按钮改为「提交·AI讲解这道题」，点提交直接由大模型判答案、写解题过程；AI接口未配置时按钮给出明确提示 */ /* v104→v105：题库去重——跨模块撞题清理464题(常识183/判断207/政治49/其他25)，索引tt92→tt93(total=57043)；图推按图形指纹核验零重复 */ /* v103→v104：视频页一键刷题改本页作答——点按钮不再跳主站，题目在视频页内展开（面板/进度条/解析/上下题导航），无配套文档的视频不显示按钮；补回误删的 bankInfo()，做题进度与主站同一份记录 */ /* v102→v103：拍题匹配剥离选项字母标记(A./A、/(A)等)+首页拍题卡移至首屏「继续上次练习」之后 */ /* v101→v102：做题页选项点击修复——移除「仅点ABCD徽标可选」守卫，恢复整行选项可点（此前点选项文字无反应），草稿纸浮层事件隔离不受影响 */ /* v100→v101：拍题OCR增强——灰度+对比度拉伸预处理、低置信度自动放大二遍重试、裁剪输出提至2000px */ /* v99→v100：注册并发修复——注册台账与用户信息池整池写回改为写后回读验证+抖动重试(最多3次)，防两设备同时注册互相挤掉记录 */ /* v98→v99：拍题讲解修复——拍照后可拖动选框裁剪再识别、移除AI配置弹窗与外部AI字眼(讲题接口改站点侧集中配置,未接好前按钮隐藏)、新增拍题记录(仅存本机localStorage) */ /* v95→v96：首页横幅改为同步码取消倒计时(11-29 23:59:59)+注册提醒文案 */ /* v92→v93：教师编/央国企模块上架（10分片+44套卷+考点页） */ /* v91→v92：送积分尾号+昵称双字段匹配、注册昵称必填 */ /* v166→v167：12月8省考试专区江苏首条视频上架——江苏难题30题逐题精讲（图形推理15题＋数量关系几何15题，jsnt30）进12月专区：videos.html专区新增「12月8省·江苏」条目（挂配套讲义PDF）、声明条更新为已上架广东25段/上海6模块/北京12节/江苏1条；assets/sk-videos.js江苏按刷题模块名填入（数量关系+判断推理各1条，同源同标题），sk-videos.js缓存参数v4→v5；videos.html缓存参数v13→v14（index/mtest-reg/pdf/08-main-ui.jsfrag四处同步） | v164→v165：定向收货信息表单——yc-account.js v13：站内消息新增 form:'addr' 类型，命中学生打开应用自动弹「收货信息」表单（收货人/手机号预填/收货地址，校验后写 ycgk-addr-v1 云池，fail-closed 防覆盖），提交成功才标记已读+本机完成标记，本会话只自动弹一次；index.html 引用 yc-account.js?v=12→v13；缓存版本升级强制刷新 | v163→v164：喜报弹窗改版——申论大作文条目置顶（押题卷三原题命题「执法的力度与温度」35分，真题执法类大作文立意同向命中）、「恭喜」按钮改单字「赞」 | v162→v163：草稿纸v3真实落地（v161仅升参数漏改yc-draft.js文件，电脑端卡住写不了字+长按弹蓝框根治）+首页2027国考喜报弹窗（六条命中含言语理解刚柔并济，只弹一次，YCTrack统计）+缓存参数V25→V26 | v161→v162：12月8省考试专区北京分栏上线——videos.html新增「北京一/北京二」两套全卷精讲12节（bjq-s1-01~06=第一套完整版+五模块、bjq-s2-01~06=第二套冲刺强化版，1280×720 H.264逐段核验，封面帧12张，片头片尾不上架），14份配套讲义PDF上架（每套完整版+总合集+5模块讲义，files/京考行测全真预测卷_完整版.pdf等），每节desc含逐字稿要点+亿成老师主讲+口径声明；YCGK_NEWS加11-30上新；声明条摘除北京「制作中」；assets/sk-videos.js北京按刷题模块名填入12条（政治理论4/言语2/数量2/判断2/资料2，与视频页同源同标题），sk-videos.js缓存参数v3→v4；videos.html缓存参数v12→v13三处同步 | v160→v161：草稿纸修复——yc-draft.js v3：平板/手机草稿纸写字时弹系统剪切粘贴框根治（草稿纸禁长按菜单与文字选择、展开期间整页临时禁选、手掌防误触），缓存参数V24→V25 | v159→v160：刷题进度跨设备同步——续刷记录（模块练习yc-quiz-resume-v1/整套卷子yc-paper-resume-v1）纳入学习码云同步，合并按记录时间新者胜，换设备也能从「继续上次练习」接上没做完的题 | v158→v159：积分误报修复与定向致歉——问卷页/同步导入/云合并加分路径补刷新积分校验点（此前问卷+200分被误判为篡改积分，弹严重警告并上报），定向补偿名单（同步码精确匹配、一次性发放+300），预警池两条+200记录标记误报 | v157→v158：省考专区上海分栏视频补接线——assets/sk-videos.js上海填入6段六大模块视频（shq-01~06：常识判断/言语理解与表达/数量关系/数理能力·科学推理/判断推理/资料分析，与videos.html专区同源同标题，直链走github.io media/shq-01~06.mp4），此前视频只挂在视频页、专区上海分栏视频清单为空显示「整理中」；sk-videos.js缓存参数v2→v3 | v156→v157：省考专区资料按省归位——MATS全部41条加prov标签（common/js/sh/bj/zj/sd/gd/tj/sc），页尾资料领取列表按省分组展示（八省通用/江苏/上海/北京/浙江/山东/广东/天津/四川，每组带份数），省份板块新增「📦 本省资料领取」区块（本省专属+八省通用，与页尾同池同卡片），卡片渲染抽共享函数经window.SK_MAT跨IIFE暴露，事件监听挂document捕获使省份板块动态资料卡同样响应；缓存版本升级强制刷新 | v155→v156：修复省考专区省份板块空白——PLANS映射误放在资料领取IIFE内，renderProv作用域访问不到抛ReferenceError致内容区不渲染，移入主脚本IIFE（ORDER之后）；缓存版本升级强制刷新已缓存的坏版本 | v154→v155：12月省考倒计时7天分省学习计划上架——新增9份计划页（共性节奏框架八省通用＋江苏/上海/北京/浙江/山东/广东/天津/四川各省倒计时7天计划，Day1–7按天排的动作清单：时段/做法/指向资料/达标标准四列表格，指向资料列做成站内分册链接，页头SK-2027-01~09链接12月省考专区），shengkao.html资料领取区MATS数组32→41条（hot标记）＋省份板块新增「倒计时7天计划」入口卡（PLANS映射+renderProv注入），materials.html省考板块新增共性节奏框架条目 | v153→v154：12月省考专区资料领取区扩容——新增八省备考参考资料24份（江苏/上海/北京/浙江/山东/广东/天津/四川 × 各3份：省情常识速记手册/特色题型精讲/高频考点专项题集，独立单页HTML，共314个题块与例题），全量质检：结构0错误、完整内容键跨文件查重0重复、投流违禁词0命中；shengkao.html资料领取区MATS数组8→32条 |  /* v152→v153：12月省考专区新增「资料领取」——shengkao.html 页尾新增资料领取区（8份资料：上海六大模块讲义PDF/广东全卷精讲分段讲义PDF/江苏难题30题讲义PDF/省考备考一本通/常识考点分省速查/行测分模块提分手册/申论分题型写作模板/申论热点素材与规范表述），每份「预览」（内嵌预览层，与资料页同款）+「一键保存」（download 直下，微信/苹果拦截弹分步引导），保存/打开统计与资料页同池 ycgk-mat-v1；5份缺失资料补同步COS（files/12月8省考试专区_全卷精讲分段讲义.pdf、江苏省考难题30题·配套讲义.pdf、省考备考一本通.html、省考常识考点分省速查.html、省考申论分题型写作模板.html） | v151→v152：12月8省考试专区上海分栏上线——新增「上海 · 六大模块」6段（shq-01~06：常识判断/言语理解与表达/数量关系/数理能力·科学推理/判断推理/资料分析，各20母题，1920×1080逐段ffprobe核验，无需转码），封面帧6张，配套讲义PDF（23页，files/上海市考高频考点母题精讲·6模块讲义.pdf）挂全部6节，声明条摘除上海「制作中」并补上海资料包完整版下载入口，其余六省制作中保持不动；YCGK_NEWS加11-30上新；videos.html缓存参数v11→v12四处同步 | v150→v151：12月省考专区纠错重发——撤销误部署（ff03755曾误删北京类比组、广东/天津题量缩水），重建八省题库后重新合并：八省1597题（js230/sh215/bj185/zj224/sd158/gd215/tj200/sc170），较原版新增765题（js+99/sh+115/bj+85/zj+124/sd+58/gd+115/tj+99/sc+70）；完整内容键全量校验：跨省/省内查重0、违禁词0、解析格式0错误，答案分布≤38%；题库缓存参数v7→v8 | /* v149→v150：12月省考专区八省补题上架——八省新增592题（js+74/sh+101/bj+79/zj+72/sd+62/gd+70/tj+72/sc+62，含各省省情常识、图推SVG新组、科学推理等），全量校验0错误（查重/禁词/解析一致性/格式），答案分布均衡化；北京删除「判断推理·类比推理」组（feat口径修正）；题库缓存参数v6→v7 | v148→v149：注册/登录面板拆双页签——登录只填注册过的手机号即可接回账号（昵称不用再填），未注册号码自动切回注册视图并预填手机号，yc-account.js v11→v12 引用?v=11→?v=12 | v147→v148：强制注册口径统一+群码小卡收窄——公告强推与注册面板删除「暂不注册」类按钮（刷题已强制注册，弹窗不再提供绕过入口，点遮罩仍可关闭），注册输入框加必填星号（手机号×2、昵称），yc-account.js v10→v11 引用?v=10→?v=11；首页群码悬浮小卡移到左下角并缩小（216px→118px、二维码56→38px、去长文案仅留小码+进群按钮），自动弹窗维持停用，yc-group-qr.js v4→v5 三页引用?v=4→?v=5 | v146→v147：刷题强制注册——未注册不能刷题：yc-guestcap.js v1→v2（刷题额度30→0，未注册点刷题直接弹注册面板/温和提示，不再黑屏锁屏说狠话），index.html套卷/今日任务入口runQuiz加注册闸门+做题视图MutationObserver立即退出并弹注册面板（2秒节流），新增?reg=1/#reg直达注册面板，shengkao.html分模块一键刷题加注册闸门（注册按钮跳index.html?reg=1，含脚本未就绪内联兜底），三页引用?v=1→?v=2 | v145→v146：省考专区接入12月8省考试专区视频——assets/sk-videos.js广东填入25段全卷精讲（政治理论2/常识1/言语3/数量3/判断9/资料5/申论2，与videos.html专区同源同标题，直链走github.io media/gdq-01~25.mp4）；shengkao.html视频区支持展示暂无题库模块的视频（政治理论/申论），sk-videos.js缓存参数v1→v2 | v144→v145：12月8省考试专区上线——videos.html新增专区分组（12月6日八省同日笔试：四川/广东/上海/江苏/北京/山东/浙江/天津），首期上架广东卷全卷精讲25段（第01段_开篇_政治理论→第25段_申论思路_结尾总结，gdq-01~25，H.264逐段核验+封面帧25张），每节desc含该段讲义要点+亿成老师主讲+口径声明，配套讲义PDF（files/12月8省考试专区_全卷精讲分段讲义.pdf）挂全部25节，包内分段讲义页部署files/并从专区顶部声明条链接；YCGK_NEWS加11-29上新；videos.html缓存参数v10→v11三处同步 | v143→v144：省考专区改版——八省分区：每省考情速览（按2027各省大纲/题型更新）＋视频专区（新增assets/sk-videos.js，分省分模块，视频今晚起陆续上架）＋分模块一键刷题（单一难度、即点即答、模块进度独立显示）；顺带修复选A不计进度不回显的老缺陷；题库数据不变，进度键沿用ycgk.skzone.v3不丢进度 | v142→v143：zl-666比重题答案键修复（25000/100000=25.0%应为选项D，原answer与解析矛盾），tt100→tt101 | v141→v142：1元课弹窗按钮真机点不动根治——内嵌环境链接代理在捕获阶段拦<a>并阻断传播致冒泡监听失效，按钮改div+touchend点按判定/click双通道JS直达（强推卡/软卡/报名页外链同改），防滚动误触 | v140→v141：1元课弹窗加转化统计——首页弹窗曝光/点报名/关闭/静音、报名页访问（区分弹窗进入/直接进）、报名外链点击，全部进事件池；数据驾驶舱新增「1元课弹窗转化」漏斗卡 | v139→v140：tt-21926一笔画双解修复，两分片同步，qbank-index tt99→tt100 | v138→v139：1元课报名页停用自动福利弹窗——从首页弹窗进来的用户直接看内容，页面本身有报名按钮，不再二次弹窗打扰 | v137→v138：修复1元课弹窗按钮点不动——内嵌环境全局链接代理拦截<a>默认跳转，改为JS直达location.href（强推卡+引导卡）；首页内测横幅文案精简为「11月30日23:59:59前注册的用户永久免费」+实时通知 | v136→v137：首页最顶部新增1元课常驻报名卡（addYiyuanCard，红金渐变横幅：¥1限时+3天行测技巧课+老师亲自讲卖点+省考倒计时+立即报名按钮，点击进yiyuan.html，置于内测横幅之上常驻显示） | v135→v136：内测群二维码弹窗停用——站长指示打开应用不再自动弹群码（打开/第2次打开/交卷出分/打卡完成/注册完成/下次打开第一时间提醒全部停），yc-group-qr.js v3→v4（autoPopup直接跳过，仅保留右下角常驻小卡、各页面内嵌入口卡与手动点开全屏），四页引用?v=4 | v134→v135：1元课弹层升级——老用户刷题期间每3分钟重弹强推卡（此前仅打开时弹一次）；强推卡新增「本次刷题不再提醒」入口，点击写sessionStorage（ycgk.yiyuan.mute），本次会话停弹，重开应用恢复 | v133→v134：首页1元课报名页弹层——老用户每次打开应用即弹全屏强推卡（红金渐变、倒计时、1元CTA，可关闭），新用户（无标记）首次访问停留150秒后弹底部引导卡；localStorage键ycgk.yiyuan.v1（f=首访时间/n=引导已弹）；报名页yiyuan.html入库并同步COS | v132→v133：三门新课30节视频上架——videos.html新增两个分组（12月五大自主命题省考·精讲长课9节/12月五省市自主命题·高频题型全盘点10节）＋政治理论分组新增11节（近两年高频考点全盘点11类分讲），共30节（wdsz-jc-01~09/wdsz-gp-01~10/zzll-gp-01~11，H.264+AAC逐段核验，1920x1080封面帧30张），视频走GitHub Pages media/目录，oss字段填ycteacher.github.io绝对直链；每节desc含讲义要点＋口径声明（只讲考点规律与方法，不押题不保过）；YCGK_NEWS加11-29上新；videos.html缓存参数v9→v10（index.html/08-main-ui.jsfrag/pdf.html三处同步） |  v132→v133：省考专区扩容——八省562→832题（每省100题、江苏131、天津101，第三批手写题270题注入）；修复W2批次解析字母错位146处（选项洗牌重映射缺陷，含「B、C、D三项」整串重映射）；修复4道坏题（都江堰：李冰答案错、西湖：杭州答案错、三星堆：广汉两选项可答、天津港两选项可答）；进度键ycgk.skzone.v2→v3（插题致索引错位，旧进度清零） | v130→v131：省考专区体验修复——去同存异题干与选项面板重绘（完整网格边框、图一图二标注、问号独立，修复嵌套SVG导致的边框错乱）；题号跨组错位修复（此前第二板块起判分与进度记录错位，进度键升v2）；图形选项两列排版、题干图居中；电脑端≥768px字号与留白适配；题库按行测考卷板块重新归组（常识/言语/数量关系/判断推理/资料分析） | v129→v130：新增「12月省考专区」——首页对答案卡片旁新增红色入口卡片（addSkCard），新页面shengkao.html+八省数据文件assets/sk-{js,sh,bj,zj,sd,gd,tj,sc}.js（共113题：各省特色题型专项，数字推理/数学运算/科学推理脚本验算，图形推理按出题器SVG规范分难度生成，点选作答+进度本地记忆） | v128→v129：新增「2027国考对答案」专区——首页拍题讲解上方新增金色入口卡片（addDuiCard），新页面duianswer.html+数据文件assets/dui-2027.js（网友回忆版题干/选项/参考答案/解析，页面标注智能抓取仅供参考以官方为准），数据考后抓取更新 | v127→v128：云池写回 fail-closed 根治——全部共享数据池（注册台账/用户信息池/报错池/问卷池/统计池/实时池/视频池/资料统计/通知反馈/兑换订单/送积分回执/心跳分片）读失败或读到异常内容时禁止整池写回，防云存储抽风清空数据（11-28 注册台账被清事故根治）；yc-account.js v9→v10（另：明文留底回填改为成功才记标记，失败自动重试）；yc-track.js v3→v4；yc-enhance.js v23→v24；yc-notice.js v2→v3 | v126→v127：账号体系改造 v2——①真退出：同步弹窗退出登录改为清除本机登录态（yicheng-gk-account-v1/yicheng-gk-sync-v1/yicheng-gk-mig-v1/ycgk-bk2/ycgk.user.bump.pv/qz/vid），再次进入变访客，同手机号重登进度接回；②访客三档限制：新增 yc-guestcap.js v1（刷题累计30道/领资料3份/看视频1分钟软锁，materials.html/videos.html 接入，index.html 刷题轮询+MutationObserver 接入）；③同步码/识别码/邀请码 2026-11-30 23:59:59（北京时间）自动下架：yc-account.js v8→v9、yc-invite.js v4→v5、index.html 同步弹窗/邀请分享/横幅倒计时同步改，历史数据一律保留不删除；④注册提示文案统一催注册口径+名额紧迫提示（仅文案，无真实收费逻辑） | v125→v126：医疗编2000题占位数据全量替换为真实题库（生化124→取100/病理212→取200/解剖300/公卫+5/法规+2，全池题干前20字去重剔除6条跨文件重复；__sub映射为前端6子类：解剖300/病理与药理623/诊断150/临床常见病730/公卫99/法规98，补module:yiliao字段；答案分布0:516/1:506/2:471/3:507，难度1:826/2:1013/3:161）；qbank-index tt98→tt99 | v124→v125：医疗编扩容2000题——新增qk-yiliao-02~05四分片（解剖生理300/药理250/护理238/内科236/儿科158/诊断151/外科124/免疫128/中医100/公卫96/法规78/生化20/病理20/妇产81/心理20），人卫版教材口径、四选项互斥、题干前20字全库去重、解析逐题可读；qbank-index tt97→tt98(total=64831,merged=58745)；顺带登记v124已提交未建索引的qk-tuitui-82~91十片 | /* v123→v124：领资料接住钩子——materials.html 保存成功后弹底部提示条（资料已保存+答对每题+1积分可兑换礼品+马上去刷题/装到桌面双按钮，sessionStorage每次打开只弹一次，延迟700ms不挡下载）；顶部新增可关闭横幅（题库5.7万题免费刷答对涨积分，关闭永久记住）；转化统计池 ycgk-mat-hook-v1（shown/goQuiz/goInstall+按天，20秒节流，与ycgk-mat-v1分池）；复用既有积分规则不新增自动送分 */  /* v122→v123：学生档案迁入站长后台——dashboard.html 新增「学生档案」页签：注册台账（注册用户总数/今日注册，以注册台账为准，手机号脱敏）+用户列表（搜索/展开个人数据）+定向推送，随看板每30秒刷新；实时看板核心指标新增「注册用户」卡（注册台账口径+今日增量）；驾驶舱学生档案板块移除（保留送积分/明文留底/活跃学生榜），总览大数「注册用户总数」改按注册台账计，「学习码档案」单列；口径说明补注册用户条目 */ /* v121→v122：报错中心闭环——48条积压报错逐条核实处理（6题答案错误、10题选项错乱、3题题干主语错乱已修，其余核对无误），报错池每条加处理状态与说明，驾驶舱报错列表显示已处理徽章与处理说明、待处理计数只算未处理；qbank-index tt96→tt97 */ /* v120→v121：数据后台统一入口——dashboard.html 改版为「数据后台」：顶部新增主导航页签（实时看板/数据驾驶舱），驾驶舱整页内嵌（iframe 懒加载，不再跳转）；整体视觉按黑色专业风重装（深色底+光晕、毛玻璃吸顶栏、渐变卡片与选中态、品牌红标、自定义滚动条）；新增 dashboard.webmanifest 与 iOS 全屏 meta，支持添加到主屏幕独立打开； */ /* v119→v120：视频观看分析上线——①修复退出统计盲区（原口径只记30秒以上的退出，开头秒退全漏记，门槛降为5秒并新增<30s档）；②新增个人观看明细池（谁看了哪个视频、看了多久、看到百分之几，注册用户可对昵称，上限500台设备）；③数据驾驶舱新增「视频观察」板块：视频留存明细（人数/完播率/人均时长/退出分布）+看名单查到人+每日观看 */ /* v117→v118：删除「其他设备有新的刷题进度」提示条——云端进度本就后台自动合并，提示条只起提醒刷新作用，却会因多设备互拉/时序问题反复弹出打扰学生；同步数据不受影响 */ /* v117→v118：断点续刷补全——首页「继续上次练习」支持整套卷子存档（24h内、已答≥1题时显示「整套卷子第X题」，点击转写quiz-resume并按原卷paperId打开，从上次题位续刷）；qbank-index tt95→tt96 */ /* v116→v117：速算页适配——精简使用说明与手写提示文案，「写完了·对答案」点击后自动滚动到标准列式；问卷改版（3题改多选+新增备考画像4题+进度条）；申论批改修复（精确命中即满分+补24处同义词表）；qbank-index tt94→tt95 */ /* v115→v116：通知栏修复——textdb.online对无数据key返回200空体致通知不弹，cloudGet空响应改为继续尝试下一源+单源6秒超时；通知数据补写textdb.online双源 */ /* v111→v112：后台功能升级——①dash手动送积分卡重做：手机号/学习码自动识别，实时档案匹配(无档案红字提示可强制赠送)，confirm二次确认，默认消息一字不改写入reason与msg；②学生端送积分匹配升级：手机号精确匹配优先于学习码，尾号+昵称兜底，学习账号卡显示脱敏手机号，同步弹窗移除学习码入口(注册手机号=同步凭证)；③dash总览大数3卡(注册用户/同步账号/兑换订单)+活跃学生榜Top10(云端答题总数)；④dash订单列表异常标记：flagged置顶+黄色异常待核标签+一键标记/取消；⑤一键报错预检卡：拉取报错记录按idmap只读校验(题号在库/题干前15字比对/图片HEAD抽检)，紧急报错顶部红幅计数；⑥每日登录上报ycReportLogin(累计/连续登录+云端答题总数，fail-open)；⑦一键报错严重度分级sev(白屏/打不开/闪退/兑换/支付→urgent) */ /* v110→v111：异常订单冻结+定向申诉通知——云端两条异常订单(RDMWZAZUOV940/RDMWYC8AV2533)标记frozen待申诉，dash订单卡红色冻结标签；定向弹窗仅按本地兑换记录oid精确匹配触发(不误伤普通学生)，每次打开应用弹1次，文案为站长定稿口径；点申诉按钮存预填并跳问卷，一键报错/问卷自动带tag=appeal与订单号，dash意见列表申诉置顶橙色标签；通用刷分警告文案同步改为「异常积分获取/依法追究责任并移交相关平台处理」口径；qbank-index tt93→tt94登记qk-tuitui-125(100题,零撞号) */ /* v109→v110：刷分警告文案升级——标题改「严重警告」，正文列明《治安管理处罚法》第四十九条与《刑法》第二百六十六条诈骗罪、依法报警处理、证据固定上传、订单不发货/积分清零/账号封禁 */ /* v108→v109：刷积分持续警告——积分账本加本地校验键，余额与校验不符(疑似篡改)时每次打开应用立即弹警告弹窗且每45秒重弹，弹窗文案告知已记录上报、刷分订单不发货；首次上报学习码/尾号/昵称/余额到云端台账；恢复正常后警告自动停止 */ /* v107→v108：积分体系收紧——商城档位调整(新增专属备考计划表200分/一对一咨询600→300/实物全线提价：真题卷1500、书籍5000、加湿器12000、电饭煲25000、平板80000、手机200000)；刷题/答对加分加每日100分上限；邀请好友10→50/人；实物兑换需已注册手机号；兑换订单随带积分流水快照(余额/当日得/近30条流水)，后台订单可展开查积分来源 */ /* v106→v107：一键报错带编号——做题页计数器挂当前题全局编号(data-qid)，报错确认弹窗与提交成功提示均显示编号（如 cs-155），上报数据新增 id 字段；学生零填写零上传 */ /* v105→v106：拍题讲解改版——删除「在题库里找原题」，主按钮改为「提交·AI讲解这道题」，点提交直接由大模型判答案、写解题过程；AI接口未配置时按钮给出明确提示 */ /* v104→v105：题库去重——跨模块撞题清理464题(常识183/判断207/政治49/其他25)，索引tt92→tt93(total=57043)；图推按图形指纹核验零重复 */ /* v103→v104：视频页一键刷题改本页作答——点按钮不再跳主站，题目在视频页内展开（面板/进度条/解析/上下题导航），无配套文档的视频不显示按钮；补回误删的 bankInfo()，做题进度与主站同一份记录 */ /* v102→v103：拍题匹配剥离选项字母标记(A./A、/(A)等)+首页拍题卡移至首屏「继续上次练习」之后 */ /* v101→v102：做题页选项点击修复——移除「仅点ABCD徽标可选」守卫，恢复整行选项可点（此前点选项文字无反应），草稿纸浮层事件隔离不受影响 */ /* v100→v101：拍题OCR增强——灰度+对比度拉伸预处理、低置信度自动放大二遍重试、裁剪输出提至2000px */ /* v99→v100：注册并发修复——注册台账与用户信息池整池写回改为写后回读验证+抖动重试(最多3次)，防两设备同时注册互相挤掉记录 */ /* v98→v99：拍题讲解修复——拍照后可拖动选框裁剪再识别、移除AI配置弹窗与外部AI字眼(讲题接口改站点侧集中配置,未接好前按钮隐藏)、新增拍题记录(仅存本机localStorage) */ /* v95→v96：首页横幅改为同步码取消倒计时(11-29 23:59:59)+注册提醒文案 */ /* v92→v93：教师编/央国企模块上架（10分片+44套卷+考点页） */ /* v91→v92：送积分尾号+昵称双字段匹配、注册昵称必填 */
var CACHE_MAX = 400; /* 缓存条目上限，防止无限膨胀 */
/* 主文件：stale-while-revalidate；题库索引/idmap：network-first（防老题复活，失败回退缓存） */
var SWR_PAT = /(index-b34|yc-enhance)\.js$/;
var NETFIRST_PAT = /(qbank-index\.json|qbank-idmap\.json|group_qr_config\.json)$/;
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
  /* P1-3：预缓存离线壳（不自动 skipWaiting —— B6：新版本先进入 waiting，由页面底部更新浮条引导用户点击后生效） */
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

  /* 页面导航：缓存优先秒开（老学生不再每次等国外服务器），有网时后台更新，下次打开即最新；
     断网时用缓存兜底。用户点⟳一键更新会清缓存强制拉最新。
     N5/N7 修复：资料文件（.pdf 等）导航不走 SW，交给浏览器原生下载/预览——
     此前网络慢或失败时会被兜底成 index.html，学生点「保存/打开」拿到的是网页而不是资料。 */
  if (req.mode === 'navigate') {
    if (/\.[a-z0-9]+$/i.test(url.pathname) && !/\.html?$/i.test(url.pathname)) return;
    e.respondWith(
      caches.open(CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && res.ok) {
              c.put(req, res.clone()); trimCache();
            }
            return res;
          }).catch(function () { return null; });
          if (hit) return hit;
          return net.then(function (res) {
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
