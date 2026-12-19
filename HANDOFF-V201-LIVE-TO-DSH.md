# HANDOFF-V201-LIVE-TO-DSH — v2.0.1 上线收口

## 1. 发布形态（按最新决策）
- 网页端为唯一对外发布形态；不再对外打 zip / 单文件试玩版，不出 Release。`dist/` 仅本地备份。
- 线上地址（已生效、公网可抓）：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX
  - 部署方式：备用静态托管（GitHub Pages 因出口代理 502 阻塞时先用备用站上线）
  - 首页 HTML 200、JS 200、Network 仅 HTML+JS、Console 0 报错

## 2. 检查项 0（全部通过）
1. package.json version = 2.0.1 ✅
2. vite.config.ts `base: './'` ✅
3. `npm ci && npm run typecheck && npm test && npm run build` → 20 文件 102/102、build 通过 ✅
4. dist/index.html 为 `./assets/index-Dasqh50k.js`（相对路径）✅
5. 无外链请求（程序化音频、无图片）✅
6. 无 history 路由（仅 `?mode=` 查询参数）✅

## 3. push 状态（已打通）
- 出口代理 `HTTP_PROXY/HTTPS_PROXY=http://127.0.0.1:51776` 下 GitHub HTTPS 返回 502；**清空代理后直连成功**。
- 已 push：`origin/main` = `67b4561`；tag `v2.0.1` = `44737b5`（annotated，指向 67b4561）。
- 本地提交链：`07c279b feat(visual)...` → `67b4561 docs(release): record live URL (web-only)`。
- GitHub Actions 工作流 `Deploy to GitHub Pages` 已由 push 触发；`https://1motion-warning.github.io/tank-arena/` 当前仍 404，需要在仓库 Settings → Pages → Source 选 GitHub Actions（一次），并等 Actions 跑完。
- 备用静态托管链接已可对外使用；GitHub Pages 生效后以该地址为主，备用链接保留。

## 4. 上线后 10 项验证（线上实测 + 本地冒烟佐证）
| # | 项 | 结果 | 说明 |
|---|---|---|---|
| 1 | 打开线上地址 | ✅ | 200，主页 6 按钮，CONTINUE 灰（无存档） |
| 2 | Network | ✅ | 仅 HTML + 1 JS，均 200，无 404 |
| 3 | Console | ✅ | 0 报错；已加内联 SVG favicon 消除 `/favicon.ico` 404 |
| 4 | SOLO → 选关 → 第 1 关 | ✅ | 线上进入 STAGE 01；CLEARED / STAGE 02 解锁 / MEDAL 入账由本地冒烟 13/13 佐证 |
| 5 | 刷新 → LEADERBOARD | ✅ | 今日榜/最高榜刷新后仍在 |
| 6 | UPGRADE | ✅ | 8 级格 / 7 档花费，本地截图 `shot-upgrade-lv8.png` 可见 Lv7 18000 / Lv8 MAX |
| 7 | 6 角色开局 | ✅ | 六造型各不相同，`shot-role-lineup.png` |
| 8 | COOP | ✅ | 双人开局、P2 与独立技能槽可见；P2 重生/Shift 技能由本地冒烟佐证 |
| 9 | 手机设备模式 | ✅ | 虚拟摇杆 + FIRE + 技能槽，无横向滚动，`shot-live-mobile-v201.png` |
| 10 | `?mode=endless` | ❌ | 当前实现只 `configure({mode:'endless'})`，仍停在主菜单，不直接开局；需 dsh 出码 |

## 5. 截图（文件卡片）
- `shot-live-home-v201.png` — 线上桌面首页
- `shot-live-mobile-v201.png` — 线上手机模式（摇杆 + FIRE + 技能槽）
- `shot-live-stage01-v201.png` / `shot-live-upgrade-v201.png` — 线上关卡与升级页
- `shot-role-lineup.png` / `shot-upgrade-lv8.png` / `shot-v201-regression.png` — 本地 v2.0.1 复核

## 6. 本轮落地清单
- `docs/ART-ROLES.md`：第 1 节第 6 条按 dsh 文本替换；文末新增第 6 节 STYLE 表（outline 1.5 / tankHalf 13 / bodyRadius 5 / turretRadius 4.5 / barrelLen 13 / barrelWidth 7 / nameFont 9 / nameGap 5），并注明“收到参考图后只改这些参数与 ROLE_ACCENT，不改绘制逻辑”。
- `package.json`：version 2.0.1。
- `index.html`：加内联 SVG favicon（消除线上 404，不改绘制逻辑）。
- `README.md` / `docs/CHANGELOG.md` / `docs/TASKS.md`：写入线上 URL、网页端唯一发布形态、push 与待办。
- `tests/manual-live-v201.mjs`：线上 10 项验证脚本。
- 三条验证：`npm ci` + typecheck 0 错 + test 20 文件 102/102 + build 通过。
- commit `67b4561 docs(release): record live URL (web-only)`；tag `v2.0.1`；G 盘同步，9 个关键文件 SHA256 全 MATCH。

## 7. 未解决 / 待 dsh
1. `?mode=endless` 直接进无尽：需 dsh 出码（当前只设置 mode，不 start）。
2. GitHub Pages 需在仓库 Settings → Pages → Source 选 GitHub Actions；Actions 跑完后确认首页 URL 200。
3. T-012：收到 6 张参考图后逐项核对，按 STYLE + ROLE_ACCENT 参数化精修。
4. `STYLE` 数值是屏幕 px，不是 CSS 字符串；已写入 ART-ROLES 第 6 节。

## 8. 补充：最后一个交接提交待补推
- 写入本交接单后本地新增 `c322e4b docs(release): handoff v2.0.1 live verification`（含本文件与 TASKS 的 push 状态更新）。
- 随后网络再次中断：清空代理直连 `Failed to connect to github.com:443`，走代理 `CONNECT tunnel failed 502`；`c322e4b` 暂未 push，远端仍停在 `67b4561`，tag `v2.0.1` 已 push。
- 网络恢复后只需 `git push origin HEAD`（清空代理），无需重打 tag。
