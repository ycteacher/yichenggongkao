# ⚠️ 协作约定（所有 AI 会话/开发者提交前必读）

## 2026-12-11 站长令：本仓库今晚已发生 3 次同模式事故

**用本地旧版文件整页覆盖 index.html，导致已上线功能被回退：**

| 时间 | 提交 | 被覆盖丢失的改动 |
|---|---|---|
| 21:28 | 839fb44 | PC头部改版批（0d1d25c）+ 网页版数据池接入（89f6b8d） |
| 21:35 | 82a5907 | PC版AI聊天内嵌 viewAiChat（177fd02） |
| （另有 9abb60e 同模式，被 98b2b77 恢复） | | |

## 铁律（违反即回退他人已上线功能）

1. **提交前必须**：`git fetch origin main && git pull --rebase --autostash origin main`，基于最新 main 修改。
2. **禁止**用本地旧副本整页回写 index.html / ai-chat.html / sw.js 等共享文件；只改自己本次任务涉及的段落。
3. **sw.js 版本号**：提交前以远端最新版本号为准往上加 1，不使用本地旧版本号。
4. **推送前**再 fetch 一次确认远端没有新提交；被拒就 rebase 后重推。

## 当前已上线、禁止回退的功能（2026-12-11）

- **PC版AI聊天**：index.html 的 `viewAiChat()` 必须是 `viewEmbed('./ai-chat.html', 'AI聊天', '萌萌 · 学习答疑助手 · 回答仅供参考')`。**禁止改回「二期上线」占位**——该功能已正式上线，站长已确认。
- **萌萌吉祥物头像**：ai-chat.html 的 `.ava-img` 内为 `<img src="./assets/mengmeng-avatar.svg">`，勿改回占位字。
- **PC头部改版批**：书法logo、职测/综应导航、三档主题（0d1d25c 内容）。
- **网页版数据池**：index.html 的 YCWebstat 三处接入（89f6b8d 内容）。
- **AI聊天/申论页导航**：ai-chat.html、shenlun.html 的 yc-pc-frame.js 为条件加载（内嵌 iframe 时不注入），勿改回无条件引用。

## 改动前自查

改 index.html 前先 `git show origin/main:index.html | grep -A3 "function viewAiChat"`，确认不是旧版再动手。
