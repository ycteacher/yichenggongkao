# 资料分析菜鸟专区 · 集成记录（2026-12-16）

## 一、新建文件清单（本任务白名单）

| 文件 | 说明 |
|---|---|
| `ziliao-newbie.html` | 专区主页面（清新风：米白/浅薄荷绿/浅天蓝） |
| `css/ziliao-newbie.css` | 独立样式，全部类名带 `.zl-newbie-` 前缀 |
| `js/ziliao-newbie.js` | 独立脚本，挂载 `window.YCGK_ZILIAO_NEWBIE` |
| `site_data_json/newbie-ziliao/ziliao-newbie-v1.json` | 7关×3层数据（保底14题+延伸7题+瞭望7节只读） |
| `site_data_json/newbie-ziliao/ziliao-newbie-scripts-v1.json` | 21节三段式口播稿（识别它→最笨第一步→变体长什么样） |
| `assets/newbie-ziliao/icon.svg` | 专区占位图标（纯代码绘制） |
| `docs/newbie-ziliao-integration.md` | 本文档 |

## 二、首页插入位置（最小增量插入）

- **插入点**：完整版首页（COS 侧 `index.html`，仓库 main 的 index.html 为跳转页不随动——沿用 2026-12-15 既有约定）「快捷入口」网格 `lfSec('做题与申论', [...])` 数组中，`零基础小白必进：菜鸟专区`（`./shuliang-newbie.html`）条目的紧后面，插入一行：
  `{ ic: '📊', t: '资料分析 · 菜鸟专区', s: '零基础小白必进 · 找对、列对、算前两位', u: './ziliao-newbie.html' },`
- **未重排**：其余 19 个快捷入口条目、`addNewbieCard()` 通栏横幅（yc-newbie-card）、模考卡、对答案卡等全部原样保留，卡片与横幅并存。
- **变更记录**：插入前先读取线上最新完整版 index.html（md5 803ad75bc8e4f8ec08da8b98b48ad2f4）为基底，仅追加 1 行，无其他改动。

## 三、隔离约定落实

- 进度 key：`ycgk-newbie-ziliao-progress-v1`（独立，不混用数量专区 `ycgk-newbie-progress-v1` 与全站数据）
- 错题 source 标签：`newbie-ziliao`（错题 ID 前缀 `zlnewbie-`）
- CSS 前缀：`.zl-newbie-`（页面根类 `zl-newbie-page`，全部选择器带前缀）
- JS 命名空间：`window.YCGK_ZILIAO_NEWBIE`（只读探测：version / progressKey / data / scripts）
- 积分：仅调用站内既有 `addPoints(n, reason, detail)` 逻辑（本地键 `yicheng-gk-points-v1` 与全站一致），未改积分/商城任何代码
- 未触碰：`shuliang-newbie.html`、`interview.html`、`mokao.html`、`scan.html`、`assets/index-b34.js`、题目数据分片

## 四、功能要点

- 7关：找数防坑 → 速算底座 → 基期与现期 → 增长率 → 增长量 → 比重 → 平均数与倍数·综合取舍
- 每关三层：保底层（必学，通关条件，≥2 道随堂题）/ 延伸层（选学，不卡通关）/ 瞭望层（只读，考场上何时跳）
- 通关双条件：视频峰值进度 ≥80%（Math.max 记峰值，回拖不清零）+ 保底随堂题全对
- 答错：即时红绿反馈 → 弹三步解析（①识别关键词·四要素高亮 ②第一步写什么 ③完整解法，默认展第一步，可一键全开）→ 自动跳 `firstStepTs` 片段播放、到 `endTs` 强制暂停并提示「解析结束，返回做题」→ 可重做不惩罚不重置
- 材料题：「材料局部 + 问题」两段式展示
- 通关 +5 积分；接口不可用时降级提示但不阻塞

## 五、三端实测记录（真实浏览器，Playwright + Chromium）

| 端 | 视口 | 动线 | 结果 |
|---|---|---|---|
| 桌面 PC | 1280×800 | 首页快捷入口点「资料分析·菜鸟专区」→ 进专区 → 第1关保底：答错→解析弹出+片段播放+强制暂停→重做→两题全对→视频看到80%→通关→+5积分→地图第1关打勾→锁定关 toast「先通关上一关的保底层」 | 全部通过，无横向溢出 |
| 平板 | 800×1000 | 同上动线（<900px 单列布局，抽屉解析） | 全部通过，无横向溢出 |
| 手机 | 390×844 | 同上动线（单列+底部固定主按钮，按钮≥44px） | 全部通过，无横向溢出 |

- 刷新后 `ycgk-newbie-ziliao-progress-v1` 进度保留 ✓
- 控制台无冲突报错（仅浏览器默认 favicon 404，非资源错误）✓
- 实测中发现并修复 1 个真 bug：关卡排序权重表 `{baodi:0,...}` 被 `||9` 兜底把 0 当假值，导致保底层排到最后、进度写错节；已改为 `hasOwnProperty` 判断并复测通过。

## 六、发布核验

- 仓库：新文件提交推送 main（见提交记录）
- COS 镜像：本批 9 个文件全量同步（HTML 带 CacheControl max-age=300），含完整版 index.html（最小插入）与 sw.js（v432→v433）
- 核验：COS 拉回 md5 与本地一致；线上首页快捷入口可见新卡片并可跳转
