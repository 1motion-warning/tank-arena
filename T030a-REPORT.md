# T-030a 修复补丁交付报告

日期：2026-12-19 · 按 dsh T-030a 清单逐字落地 · 未改清单外产品代码

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | tests/save.test.ts | 两处测试子弹（id 901 / 902）补 `dmg: 999` |
| 2 | src/game/systems/spawner.ts | spawnEnemy 内 `stats.speed *= world.enemySpeedMul;`（新增 1 行） |
| 3 | src/game/game.ts | loadLevel 末尾补 `this.applyPlayerLevel(); world.player.hp = world.player.maxHp;`；无尽倍率行（原 103–106）确认仍在、未改 |
| 4 | src/render/renderer.ts | drawScoreboard 右侧改为 `const pl = game.world?.player` 分支，新增 HP 行（y−20）与 LV·LIVES 行（y）；STAGE/BEST 两行未动 |
| 5 | docs/DESIGN-v2.md | 新建，原样存 dsh 汇总版设计决议（8 节） |
| 6 | docs/TASKS.md | T-030 标完成；追加 v2.0 看板（T-030b / T-031~T-038b / T-037）与三项定夺记录 |
| 7 | tests/manual-t030a.mjs | 新增手测脚本（不属于 dsh 清单，未改产品代码） |
| 8 | 试玩版-坦克大战.html | 基于修复后 dist 重建（双击即玩单文件） |

## 2. 三行摘要

1. 无尽模式 `enemySpeedMul` 恢复生效：第 2 轮倍率 1.15，spawner 实测敌人速度 45.45 → 52.2675（= 基准 × 1.15）。
2. 计分板右侧新增 `HP 105/105` 与 `LV 2  ·  LIVES x3` 两行，位于面板下沿之下、STAGE/BEST 之上，截图确认无重叠。
3. 换关后等级与血量保留：`score=350 → Lv.2 / maxHp 105`，受伤至 30 HP 后 loadLevel(1) 仍为 Lv.2 且回满 105 HP。

## 3. 三条输出

- **typecheck**：0 错。
- **test**：**12 文件 62/62 全绿**（vitest 3.2.7，973ms）。
- **build**：通过，31 modules，dist/assets/index-Bktydteg.js 43.15 kB / gzip 15.31 kB。

## 4. 手测（tests/manual-t030a.mjs，8/8 PASS）

| 检查项 | 结果 |
|---|---|
| 无尽第 1 轮倍率 = 1 | ✓ |
| 无尽第 2 轮倍率 = 1.15 | ✓ |
| spawner 敌人速度 = 基准 × 1.15（45.45 → 52.2675） | ✓ |
| 350 分升 Lv.2 / maxHp 105 | ✓ |
| 换关等级保留且回满血（30 → 105） | ✓ |
| 计分板显示 `HP 105/105` | ✓ |
| 计分板显示 `LV 2  ·  LIVES x3` | ✓ |
| 无页面报错 | ✓ |

截图：`shot-scoreboard-hp-lv.png`（计分板整体，640×560 画布；右下 HP / LV 两行与 STAGE 2/6、BEST 00350 分层清晰）。

## 5. 未解决问题

- **本单无遗留缺陷**。T-030 验收列出的 3 项定夺（速度倍率 / HP·LV 面板 / 换关等级）已全部落地，save.test.ts 两发子弹补 dmg 后 62/62。
- 待 dsh 下一单：**T-031**（6 角色 + R 技能 + 角色选择窗 + 冷却环 + T-030b 难度参数），等代码包。
- 已确认但排期在 T-038 的三项：金币击杀当场入账（死亡不丢）、技能等级上限 5 级 / 花费 50/100/150/200 / 约 450 金每战役局、难度曲线表（关 1–2 同屏 3、关 3 出炮台/狙击、关 4 出自爆）。T-030b 随 T-031 排期。
- **线上未更新**：按约定只在用户明确说“更新线上”时发布，本次未发布。
