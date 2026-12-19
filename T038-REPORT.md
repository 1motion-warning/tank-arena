# T-038（局内 SCRAP + 局外 MEDAL + 技能升级界面）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | Phase +'upgrade'；MenuItemId +'upgrade'；MetaSave +medal / skillLv / dailyDone |
| 2 | src/game/rules.ts | +SKILL_UPGRADE_COST / MAX_TANK_LEVEL / scrapNeed / SCRAP_PER_KILL / MEDAL_PER_KILL / SCRAP_CLEAR_BONUS / MEDAL_RUN_CAP / DAILY_FIRST_BONUS / ENDLESS_5_ROUND_BONUS |
| 3 | src/core/save.ts | import rules 两常量；freshMeta 加 3 字段；loadMeta 解析新字段；末尾 +getSkillLv / skillUpgradeCost / tryUpgradeSkill |
| 4 | src/game/game.ts | 7 处：import / 字段 / menuItems+upgrade / openUpgrade+upgradeSelected+addScrap+spendScrap+applyRunLevel / nav / back+activateMenu+confirm / 经济挂钩（击杀+过关 SCRAP/MEDAL、删 applyPlayerLevel、endRun 替换+clearBonus） |
| 5 | src/render/theme.ts | MENU_ITEM 6 项布局（y0 224 h38 gap6）、MENU_ROLE_BTN(270,498,420,30)、menuItemAt 循环 6 |
| 6 | src/render/renderer.ts | import save 两函数；draw 分发 +upgrade；drawMenu 底部三行 y 坐标；新增 drawUpgrade（drawAbout 之后） |
| 7 | src/main.ts | pointerdown 加 upgrade 分支（点行即升级，点空白返回） |
| 8 | tests/game.test.ts | 「分数满 300 玩家升到 2 级」→「SCRAP 满 30 升到 2 级」 |
| 9 | tests/economy.test.ts | 新建 5 例：freshMeta 默认 / 技能升级花费链 / 击杀双货币 / 单局 MEDAL 封顶 / 每日首通 +50 |
| 10 | tests/manual-t038.mjs | 新建手测脚本（非清单项，未改产品代码） |

## 2. 三行摘要

1. 局内 SCRAP 取代 score 升级：击杀得 4/6/10/10/8/6、过关 +20，`scrapNeed(L)=30+15(L−1)` 自动升级到 20 级，满 30 即 HP +5；score 只服务排行榜与结算。
2. 局外 MEDAL 落存档：击杀得 1/2/3/3/3/2、过关按 10+2×序号（endless 5×(轮次+1)+每 5 轮 +30）、单局封顶 199、每日首通额外 +50；技能 1–5 级花费 360/900/2100/4500，开局 `world.skillLv` 取自存档。
3. 新增 UPGRADE 界面（6 角色 × 5 级格 + 花费 + MEDAL 余额），菜单由 5 项扩至 6 项；三条验证 typecheck 0 错、build 通过、test **96/97**（1 红见 §5），手测 7/7 PASS、三张截图正常。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 1 failed | 18 passed (19)` / `Tests 1 failed | 96 passed (97)`——唯一失败为 `tests/menu.test.ts` 旧断言「共 5 项」vs 新菜单 6 项；按规范未改测试断言，原样报告等 dsh 定夺。
- **build**：通过，34 modules，`dist/assets/index-CtU62yhU.js 67.34 kB │ gzip: 22.56 kB`，built in 550ms。

## 4. 手测（tests/manual-t038.mjs，7/7 PASS）

- 主页 6 项：CONTINUE / SOLO / UPGRADE · SKILLS / COOP · SOON（灰）/ LEADERBOARD / ABOUT。
- UPGRADE 屏：6 行角色、5 格等级、360 花费、MEDAL 05000；选中行高亮。
- 冷却对比：同一技能格剩余 2.2s，Lv1 上限 4.0s（进度条短）vs Lv5 上限 2.6s（进度条长）。
- 结算 MEDAL：单局 500 → 封顶 +199；结算后 UPGRADE 屏余额 00199。
- 无页面报错。
- 截图：`shot-upgrade.png` / `shot-cd-compare.png`（Lv1 vs Lv5 拼图）/ `shot-medal-result.png`（结算 + 余额拼图）；中间产物 `shot-cd-lv1.png`、`shot-cd-lv5.png`、`shot-gameover-medal.png`、`shot-medal-bank.png`。

## 5. 未解决问题

- **1 个测试红（需 dsh 定夺）**：`tests/menu.test.ts:8` 旧断言 `expect(items).toHaveLength(5)`，dsh 本单在 menuItems() 插入 `upgrade` 后实际为 6 项。清单第 8 项只授权替换 game.test.ts 的一段、第 9 项新建 economy.test.ts，未包含 menu.test.ts；按「不改测试断言」规范原样保留，等 dsh 给出新断言后再落。其余 96 例全绿。
- 手测脚本自身两处笔误（检查项文本源、`g.start()` 重置 medalsRaw）已修正后 7/7 PASS，产品代码零偏离。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：**T-037** 同屏双人（P2 实体 + 第二套输入 + 双人关卡流程），T-038 红项解决后进入 v2.0 收尾打包。
