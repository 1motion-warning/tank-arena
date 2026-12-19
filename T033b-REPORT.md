# T-033b（新地形 tile + 草丛可见性 + 小眼睛 + theme 字段）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单（13 项，零偏离）

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | +`ThemeId`（beach/swamp/volcano/desert/ruins）；`LevelData` +`theme?: ThemeId` |
| 2 | src/game/rules.ts | +`TILE_SWAMP=6`/`TILE_LAVA=7`/`TILE_BRIDGE=8`/`TILE_BRIDGE_BROKEN=9`/`TILE_ROCK=10`/`TILE_CRATE=11`；+`CRATE_HP=60`/`SWAMP_MUL=0.6`/`LAVA_DMG=20`/`LAVA_CD=1.0`/`BUSH_EYE_RANGE=2` |
| 3 | src/game/level.ts | 整文件替换：新字符解析（M/L/=/x/R/C）、`ParsedLevel` +theme/crateHp、validateLevel 校验主题与出生点、parseLevel 默认 theme='beach' |
| 4 | src/game/systems/visibility.ts | 新建：buildBushIds（草丛连通块编号）、bushClusterAt、isHiddenFrom、canSee、nearHidden |
| 5 | src/game/systems/terrain.ts | 新建：terrainSpeedMul（沼泽×0.6）、nearLava、updateTerrain（相邻岩浆 20 伤 / 1s CD） |
| 6 | src/game/systems/movement.ts | tileBlocks 补 4 个阻挡 tile（LAVA/BRIDGE_BROKEN/ROCK/CRATE）+ import |
| 7 | src/game/systems/combat.ts | hitTile 整函数替换：木箱扣 HP（60）可破、岩石不可破 + import |
| 8 | src/game/systems/aim.ts | autoAim 跳过隐身敌人（canSee）+ import |
| 9 | src/game/systems/ai.ts | 5 处：import canSee/terrainSpeedMul + 新 tile；passCost 整函数；pickAim 加 canSee；losTarget 玩家分支加视野；updateEnemy+updateBomber 的 tryMove 乘 terrainSpeedMul |
| 10 | src/game/world.ts | 4 处：import ThemeId/visibility/terrain；World +theme/crateHp/bushIds/lavaCd；createWorld 初值；updateWorld 玩家移速乘地形 + updateTerrain |
| 11 | src/render/renderer.ts | 3 处：import 新 tile + visibility；drawField 整替换（隐身过滤 + 小眼睛）；drawWalls 整替换（7 种新地形绘制）+ 新增 drawBushes |
| 12 | tests/terrain.test.ts | 新建 6 例：草丛隐身/同片可见、小眼睛 2 格、沼泽×0.6、岩浆周期伤害、木箱 60 血两发破/岩石不可破、通行性 |
| 13 | tests/manual-t033b.mjs | 新建手测脚本（不属于 dsh 清单，未改产品代码） |

## 2. 三行摘要

1. 7 种新 tile 落地：BUSH 复用 G + SWAMP(M)/LAVA(L)/BRIDGE(=)/BRIDGE_BROKEN(x)/ROCK(R)/CRATE(C)，含 parsing、碰撞、寻路代价、渲染。
2. 草丛连通块隐身（不同块看不见、同块可见、自动瞄准跳过隐身敌人）+ 2 格内小眼睛提示；沼泽减速、岩浆周期伤害、木箱 60HP 两发破。
3. 三条验证全绿（15 文件 79/79），三张截图手测 8/8 PASS；TASKS.md 标完成待复核，G 盘已同步。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 15 passed (15)` / `Tests 79 passed (79)`（73 + 6），vitest v3.2.7，1.13s。
- **build**：通过（`tsc --noEmit && vite build`），34 modules transformed，`dist/assets/index-_W3EBFgb.js 55.01 kB │ gzip: 18.76 kB`，built in 544ms。

## 4. 手测（tests/manual-t033b.mjs，8/8 PASS，运行时注入地形不碰源文件）

- 草丛隐身 + 小眼睛：远处隐藏敌人 `isHiddenFrom=true`/`canSee=false`/不画小眼睛；同片草丛可见；玩家 2 格内（草丛外）隐藏敌人仍隐身且出现白色小眼睛 → `shot-terrain-bush-eye.png`。
- 沼泽 + 岩浆：站沼泽 `terrainSpeedMul=0.6`、其他地形 `=1`；玩家与岩浆相邻掉 20 血（100→80），1s CD 内第二次不掉 → `shot-terrain-swamp-lava.png`。
- 木箱/岩石/桥/断桥：木箱两发 30 伤害破碎（60→30→0，grid 置 TILE_EMPTY）、岩石 999 伤害打不动、桥可过断桥阻挡 → `shot-terrain-crate.png`（完整）/ `shot-terrain-crate-broken.png`（破碎后）。
- 无页面报错。

## 5. 已解决：地雷绘制补回（用户 2026-12-19 确认）

**地雷绘制已补回：** 按交接单第④节给出的原 12 行代码，已在 `renderer.ts` 的 `drawField()` 中 `drawBushes(ctx, w)` 之后、小眼睛循环之前补回 `for (const m of w.mines)` 地雷绘制循环（黑色实心圆 + 红环）。地雷技能（SAPPER 的 MINE，T-016 引入）恢复可见。补回后重新验证：typecheck 0 错、test 15 文件 79/79 全绿、build 通过。此为清单外修正，经用户明确确认后落地。

**其他：**
- 无测试红、无 typecheck 错、无 build 失败。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：**T-035**（5 套主题配色 + 用新 tile 设计沼泽/火山/沙漠/废墟关卡 + 桥/断桥/箱子布置），等 dsh 出码。
