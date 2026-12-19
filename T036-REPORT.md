# T-036（主菜单 + 选关 + 排行榜 + 存档 v3）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | Phase 扩 4 态（levelSelect/board/about）；+`MenuItemId`、`MetaSave`；GameEvents 的 `level:clear`/`game:over` 改带负载 |
| 2 | src/core/save.ts | 追加 `META_KEY`/`todayKey`/`freshMeta`/`loadMeta`/`saveMeta`/`markCleared`/`submitScore`；原 loadBest/saveBest/attachBestPersistence 保留不动 |
| 3 | src/game/game.ts | 整文件替换：menuItems/nav/back/activateMenu/openLevelSelect/selectLevel/startEndless/startDaily/continueLast/startLevel/levelTheme/endRun；meta 载入与存档；level:clear/game:over 事件发射；gameOver 回主菜单 |
| 4 | src/render/theme.ts | 追加 MENU_ITEM / MENU_ROLE_BTN(新) / LEVEL_CARD / LEVEL_EXTRA_BTN / menuItemAt / levelCardAt；旧 MENU_ROLE_BTN 行删除替换 |
| 5 | src/render/renderer.ts | 5 处：theme import 补 3 常量；draw() 分发加 3 屏；drawMenu 整替换；新增 drawLevelSelect / drawBoard / drawAbout |
| 6 | src/main.ts | 4 处：import（theme 5 常量 + save 3 函数）；事件挂接（level:clear/game:over → meta）；键盘 nav 整段；pointerdown 分发整段 |
| 7 | tests/meta.test.ts | 新建 5 例：freshMeta 默认、markCleared 解锁、submitScore 榜单、前 5 降序、跨天重置 |
| 8 | tests/menu.test.ts | 新建 4 例：默认菜单、startLevel 存档、选关锁校验、gameOver 回主页 |
| 9 | tests/manual-t036.mjs | 新建手测脚本（非清单项，未改产品代码） |

## 2. 三行摘要

1. 菜单流程闭环：menu（5 项默认 CONTINUE）→ solo → levelSelect（3×2 卡 + 锁 + ENDLESS/DAILY）→ playing；board/about 只读页，gameOver 按 Enter 回主菜单。
2. 存档 v3（localStorage `tank-arena.save.v3`）落地 best/started/lastRole/lastMode/lastLevel/unlocked/cleared/board（今日榜+最高榜各前 5）；通关解锁下一关、结算入榜。
3. 三条验证全绿（18 文件 92/92），手测 6/6、五屏截图确认锁图标与榜单排版正常。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 18 passed (18)` / `Tests 92 passed (92)`（83 + 5 + 4），vitest v3.2.7，1.13s。
- **build**：通过，34 modules，`dist/assets/index-rPm7mWTE.js 63.91 kB │ gzip: 21.58 kB`，built in 571ms。

## 4. 手测（tests/manual-t036.mjs，6/6 PASS）

- 主页 5 项：CONTINUE · NO SAVE（灰）、SOLO、COOP · SOON（灰）、LEADERBOARD、ABOUT；BEST 00000。
- 选关页：6 张卡，unlocked=1 时 STAGE 01 显示 CLEARED、STAGE 02 可用、STAGE 03~06 灰底挂锁；底部 ENDLESS / DAILY。
- 榜单：TODAY / ALL TIME 两列各 5 行分数，降序显示。
- ABOUT：标题 + 正文 + ENTER/ESC BACK。
- GAME OVER 后回主菜单：CONTINUE 高亮显示 `STAGE 03`（存档生效）。
- 无页面报错。
- 截图：`shot-menu-home.png` / `shot-menu-level-select.png` / `shot-menu-board.png` / `shot-menu-about.png` / `shot-menu-after-gameover.png`，拼图 `shot-menu-all.png`。

## 5. 未解决问题

- 无测试红、无 typecheck 错、无 build 失败、无页面报错、无视觉异常。
- 备注：dsh 新 game.ts 整替换中未保留旧 `cancelRoleSelect()` 方法；main.ts 按新码改用 `game.back()` 处理 ESC，现有测试无 `cancelRoleSelect` 引用，92 例全绿，无功能回退。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：**T-038**（双货币 SCRAP 局内升级替换 score 升级 + MEDAL 局外技能升级 + 升级界面 + 存档并入 medal/skillLv），之后 T-037 同屏双人；等 dsh 出码。
