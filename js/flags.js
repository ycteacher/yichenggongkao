/* 亿成公考 · 功能开关 v1（2026-12-22 P0 改版）
   统一 feature flag：改 false 即整块下线，无需回滚代码；各页按 window.YC_FLAGS 判断 */
window.YC_FLAGS = {
  homeActions: true,   /* 首页「今日动作卡」6张（今日模考/河南要情/通勤/默写/菜鸟闯关/AI批阅） */
  regProgress: true,   /* 首页+个人中心「内测名额」真实进度条（textdb 注册台账 ycgk-reg-v1） */
  meExtras: true,      /* 个人中心：内测名额卡/积分明细入口/打卡累计卡 */
  henanDaily: true,    /* 河南站「每日省情」入口+空态占位（内容 P1 再填） */
  aiReviewShare: true, /* AI批改记录：导出长图 + 去刷同考点 */
  listenQuiz: true     /* 通勤必听：播完回顾层（有题答题/无题去默写+标记已听） */
};
