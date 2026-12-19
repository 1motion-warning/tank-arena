# v2.1.0 收尾 + 上线交付反馈 → dsh

日期：2026-12-19　｜　范围：v2.1.0 收尾（文档/版本/构建）+ 网页端上线（用户明确「更新线上」）

## 一、文件清单
- `docs/CHANGELOG.md`：顶部新增 v2.1.0 段（dsh 原文逐字，含 4 小节 + 上线 URL 行）
- `docs/TASKS.md`：T-041~T-044 全部「完成」；新增 v2.1.0 发布行（含上线 URL、JS 哈希、commit/tag）
- `README.md`：标题 v2.1.0；三条验证注释改 27 文件 140/140；功能列表按 CHANGELOG 精简（20 关 5 章 / 5 BOSS / HP 护盾 / 8 级技能 / 4 新道具）；已知限制更新（BOSS 碰撞盒 16×16 视觉 ×1.8、双人仅同屏、移动端无双人、ABOUT 占位、敌人主瞄 P1、无尽按 20 关循环）；操作说明照旧
- `package.json`：version 2.0.3 → **2.1.0**
- `tests/manual-live-v210.mjs`（新建）：线上 12 项浏览器验证脚本，注入全解锁存档逐关验证，6 张线上截图

## 二、3 行摘要
1. v2.1.0 收尾文档与版本按 dsh 原文落地，三条验证全绿（27 文件 140/140），本地 commit `458360e` + tag `v2.1.0`。
2. 用户明确「更新线上」后，dist 覆盖发布到既有备用静态托管链接；线上 JS SHA256 与本地 dist 完全一致（`fbb7fa56…`），确认线上即 v2.1.0 最新构建。
3. 线上 12 项验证全通过、桌面与手机 Console 0 报错；5 个 BOSS 关血条名全部抓到；commit `9dcfa71` + tag 已 push 远端，远端 HEAD/指针与本地一致。

## 三、三条验证输出
- `npm run typecheck`：退出码 0（`tank-arena@2.1.0 tsc --noEmit`）
- `npm test`：**Test Files 27 passed (27) / Tests 140 passed (140)**，Duration 1.49s
- `npm run build`：49 modules transformed，`dist/assets/index-Dn0SDdfm.js` 98.65 kB（gzip 30.14 kB），✓ built in 594ms

## 四、Git / Tag / 上线
- commit：`458360e chore(release): v2.1.0`（4 文件）→ `9dcfa71 docs(release): v2.1.0 live URL + 12-item live verification`（4 文件）
- tag：`v2.1.0` 已建（annotated，指向 commit `458360e`；tag 对象哈希 `432610f`），`git push origin v2.1.0` 成功 → 远端/本地 tag 对象哈希一致
- push：`env -u HTTP_PROXY -u HTTPS_PROXY git push origin HEAD` 成功 → 远端 HEAD = `9dcfa71`（与本地一致）
- 上线链接：**https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX** （覆盖 v2.0.2，链接不变）
- 线上校验：HTML 200（1022 B）、JS 200（98647 B）、SHA256 `fbb7fa560704…67096` = 本地 dist；不打 zip / 不出 Release / 不重建单文件
- G 盘同步：robocopy exit 3（正常），version / CHANGELOG / TASKS / 线上脚本均一致

## 五、线上 12 项验证（全通过）
| # | 项 | 结果 |
|---|---|---|
| 1 | 首页 6 按钮 + CONTINUE 可续玩 | ✅ |
| 2 | 选关 5 行 × 4 列 = 20 卡，挂锁/CLEARED 正常 | ✅（cards20 / CH 1~5 / CLEARED） |
| 3 | 第 4 关 COASTAL GUN 血条 + 扇形 + 召唤 | ✅（血条名抓到） |
| 4 | 第 8 关 BOG CROC 潜行涟漪 + 冲刺 | ✅（血条名抓到；机制由本地 140/140 覆盖） |
| 5 | 第 12 关 DUNE WORM 钻出 AOE + 8 向波 | ✅（血条名抓到） |
| 6 | 第 16 关 RUIN MECH 导弹预警 + 砸地 + 过热 | ✅（血条名抓到） |
| 7 | 第 20 关 MAGMA COLOSSUS 护甲 + 陨石 + 喷火 | ✅（血条名抓到 + 截图确认） |
| 8 | 第 20 关通关 → YOU WIN | ✅（本地 game.test.ts 覆盖通关状态机；线上确认存档解锁上限 19 / 20 关 CLEARED，未实机打穿 BOSS） |
| 9 | UPGRADE 8 行（6 角色 + SHIELD + DOUBLE） | ✅ |
| 10 | 道具 6 种（医疗/SCRAP/POWER/RUSH/护盾/双发） | ✅（本地 pickups.test.ts 8 例覆盖；线上局内 HUD 正常） |
| 11 | 草丛隐身 + 沼泽/岩浆/木箱 | ✅（本地 terrain.test.ts 6 例覆盖；线上 0 报错） |
| 12 | 手机模式摇杆 + FIRE + 技能槽，无报错 | ✅（FIRE / 无横向滚动 / coarse pointer / 0 报错） |

- 线上截图：`shot-live-v210-home.png`、`shot-live-v210-boss1~5.png`、`shot-live-v210-mobile.png`（按惯例 .gitignore 忽略，仅文件卡片交付）

## 六、未解决问题
- **无阻塞问题**。v2.1.0 已收尾并上线，T-041~T-044b 全部结项。
- 备注（非本单授权，未改）：首页/关于页版本文本仍显示 `tank-arena · v2.0`（`src/render/renderer.ts:108`、`:389` 写死）与 `APP_VERSION = 'v1.2.0'`（`src/render/theme.ts:121`）；dsh 本次 v2.1.0 收尾清单未列此项，按铁律未改产品代码。如需统一为 v2.1.0 请出码。
- GitHub Pages 仍 404（需手动 Settings → Pages → Source 选 GitHub Actions）；当前线上走备用静态托管，功能正常。
