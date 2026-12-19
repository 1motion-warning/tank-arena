# T-033a（960×640 布局 + 21×15 战场 + 6 图迁移 + HUD 重排）交付报告

日期：2026-12-19 · 按 dsh 出码原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单（13 项 + 单文件重建）

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/game/rules.ts | COLS 13→21 / ROWS 13→15 / FIELD_W·H 注释更新；SPAWN_POINTS → [[0,0],[10,0],[20,0]]；BASE_TILE (6,12)→(10,14)；PLAYER_START (4,12)→(8,14) |
| 2 | src/render/theme.ts | VIEW_W 640→960 / VIEW_H 560→640；PANEL (712,48,224,480)；+SCORE_Y 560；JOY (110,448)；FIRE_BTN (612,456)；ROLE_CARD (194,104,180×184)；MENU_ROLE_BTN (330,336,300,40) |
| 3 | index.html | canvas width 640→960、height 560→640 |
| 4 | src/data/levels/level01.json | 只替换 map 为 21×15；id/name/enemyQueue 保留 |
| 5 | src/data/levels/level02.json | 同上 |
| 6 | src/data/levels/level03.json | 同上 |
| 7 | src/data/levels/level04.json | 同上 |
| 8 | src/data/levels/level05.json | 同上（新图去 W/G 专用字符，仅 B/S/#/. ——按 dsh 原码） |
| 9 | src/data/levels/level06.json | 同上 |
| 10 | src/render/renderer.ts | theme import +SCORE_Y；整方法替换 drawMenu / drawRoleSelect / drawScoreboard / drawOverlay（全部重定位到 960×640） |
| 11 | tests/collision.test.ts | 贴格用例 t.x 4→8（新图该格是砖） |
| 12 | tests/combat.test.ts | 基地用例 bulletAtTile(6,12)→(BASE_TILE.tx,BASE_TILE.ty)；import +BASE_TILE |
| 13 | tests/game.test.ts | 基地子弹 x/y 改 BASE_TILE.tx/ty；import +BASE_TILE |
| — | 试玩版-坦克大战.html | 基于本轮 dist 重建（52418 字节，双击即玩） |

额外新增手测脚本 tests/manual-t033a.mjs（不属于 dsh 清单，未改产品代码）。

六张地图校验：全部 15 行 × 21 列；基地 (10,14)=`#`；出生点 (0,0)(10,0)(20,0) 与玩家起点 (8,14) 均为空地 `.`。

## 2. 三行摘要

1. 画布 960×640、战场逻辑 336×240（21×15 格，屏幕放大 2×=672×480），右侧 TANKS 面板移至 (712,48,224,480)，底部计分板 SCORE_Y=560。
2. 基地迁至 (10,14) 底部中央并由砖墙包住，玩家起点 (8,14)，三出生点 (0,0)(10,0)(20,0)；6 张关卡 map 全部迁移为 21×15，id/name/enemyQueue 保留。
3. 菜单/角色选择/计分板/结算卡片四个绘制方法重定位到 960×640 居中；移动端摇杆与 FIRE 按钮坐标同步调整。

## 3. 三条输出

- **typecheck**：0 错。
- **test**：**71/73（2 红，tests/ai.test.ts）**。dsh 预期 73 全绿未达成，详见第 5 节；按 dsh 明确指令"有红先别改测试断言"未改测试。
- **build**：通过（单独补跑，因 `&&` 链被 test 红中断），32 modules，dist/assets/index-N6Eq3AUS.js 51.76 kB / gzip 17.82 kB。

## 4. 手测（tests/manual-t033a.mjs，8/8 PASS，四张截图）

- 战斗：画布 960×640、网格 21×15、基地 (10,14)、玩家 (8,14)，三敌正常渲染，计分板 STAGE 1/6 上屏 → `shot-map-battle.png`。
- 菜单：标题/开始框/双列 CONTROLS·ROLE/BEST/v2.0 居中无重叠 → `shot-map-menu.png`。
- 角色选择：6 张 3×2 卡居中、内容完整、GALE 高亮+CURRENT → `shot-map-role-select.png`。
- 结算：GAME OVER 卡片居中、STAGE 01/6、SCORE 01234、KILLS N3 F2 H0 T0 S0 B0、TIME、BEST、提示齐全 → `shot-map-gameover.png`。
- 无页面报错。

## 5. 未解决问题（需 dsh 定夺）

**test 2 红，均在 tests/ai.test.ts，非清单内 3 处坐标适配，属旧地图几何布局依赖：**

1. `L 形砖墙迫使绕行：距离变大但仍可达`（ai.test.ts:59）
   `expected 12 to be greater than 12`。测试用 `open.dist[5][6]`、横墙 `y=6,x=4..8`、竖墙 `x=8,y=6..11`——一整套围绕**旧基地 (6,12)** 设计的几何布局。基地已符号化为 `BASE_TILE(10,14)`，但这组墙/观察点仍是旧坐标，新图下不构成绕行。
2. `贴基地砖墙时保持面向砖墙（不跑开）`（ai.test.ts:114）
   `expected 1 to be 2`。砖墙 `[[5,12],[7,12],[6,11]]` + 敌人 `(6,10)` 同为旧基地布局，新图下位置错位，chooseDir 返回 1 而非 2。

这两处把墙行号 `6` 改成 `BASE_TILE.tx`(10) 在语义上是错的（墙不该放到基地列），需整体平移布局，超出"硬编码 6/12 坐标符号化"范围。按 dsh 指令**未改测试断言**，原样报告，请 dsh 给出新坐标/新布局。

- 下一单：**T-033b**（新 tile BUSH/SWAMP/LAVA/BRIDGE/BRIDGE_BROKEN/ROCK/CRATE + 草丛可见性 + 小眼睛 + LevelData.theme），等 dsh 出码。
- **线上未更新**：按约定只在用户明确说"更新线上"时发布，本次未发布。
