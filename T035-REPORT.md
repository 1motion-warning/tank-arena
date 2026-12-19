# T-035（5 套主题配色 + 主题关卡）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/render/theme.ts | import 加 ThemeId；追加 ThemePalette 接口、THEME_PALETTE（beach/swamp/volcano/desert/ruins 5 套配色）、THEME_NAMES（5 套关卡名） |
| 2 | src/render/renderer.ts | 5 处：theme import 补 THEME_PALETTE/THEME_NAMES；drawHeader stage 段带主题名；drawField 整替换（主题场地底色 `pal.field` + 补回地雷绘制 + 主题无关的原逻辑）；drawWalls 整替换（13 种 tile 改用 pal.* 主题色）；drawBushes fillStyle → `THEME_PALETTE[w.theme].bush` |
| 3 | src/data/levels/level01.json | 只加 `"theme": "beach"`，map 不动 |
| 4 | src/data/levels/level02.json | +`"theme": "swamp"`，map 换沼泽主题（MM 沼泽 / WW 水 / == 桥 / x 断桥 / GG 草丛 / R 岩石） |
| 5 | src/data/levels/level03.json | +`"theme": "desert"`，map 换沙漠主题（RR 岩石 / MMM 流沙 / CC 木箱） |
| 6 | src/data/levels/level04.json | +`"theme": "ruins"`，map 换废墟主题（CC 集装箱 / WW 水 / == 桥 / x 断桥 / RR 岩石） |
| 7 | src/data/levels/level05.json | +`"theme": "volcano"`，map 换火山主题（LLL 岩浆 / RR 岩石 / CC 木箱 / SS 钢） |
| 8 | src/data/levels/level06.json | +`"theme": "volcano"`，map 换火山主题（RR 岩石 / LL 岩浆 / CC 木箱 / GG 草丛） |
| 9 | tests/theme.test.ts | 新建 4 例：5 套调色板/名称齐全、6 关合法主题且覆盖 5 种、主题关卡用到 G/M/L/=/x/R/C 全字符、5 套场地底色互不相同 |
| 10 | tests/manual-t035.mjs | 新建手测脚本（逐关加载截图 + stage 行校验 + 地雷回归，不属于 dsh 清单，未改产品代码） |

id / name / enemyQueue 全部保留，仅加 theme 与替换 map。

## 2. 三行摘要

1. 5 套主题调色板与关卡名落地，renderer 战场底色/地形色/草丛色/stage 行全部主题化。
2. 6 关加 theme 并换成主题地图，覆盖 beach/swamp/desert/ruins/volcano（volcano 两关），用到全部新地形字符；dsh 已把上一单补回的地雷绘制并入新 drawField（drawPowerups 之后、drawBushes 之前），本单落地后地雷可见。
3. 三条验证全绿（16 文件 83/83），手测 5/5、6 关截图 + 拼图确认主题差异与地雷可见。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 16 passed (16)` / `Tests 83 passed (83)`（79 + 4），vitest v3.2.7，1.08s。
- **build**：通过，34 modules，`dist/assets/index-DgCYmYjF.js 56.58 kB │ gzip: 19.39 kB`，built in 527ms。

## 4. 手测（tests/manual-t035.mjs，5/5 PASS）

- 6 关主题依次 beach → swamp → desert → ruins → volcano → volcano，5 套场地底色互不相同。
- stage 行分别显示 `SEASON 01 · NORMANDY BEACH/SWAMP/DESERT VALLEY/RUINS TOWN/VOLCANO · STAGE 0n`。
- 主题地形渲染：L2 沼泽+水+桥+断桥+草丛+岩石、L3 沙漠岩石+流沙+木箱、L4 废墟集装箱+水+断桥+岩石、L5/L6 火山岩浆+岩石+木箱+草丛。
- 地雷绘制回归：L1 战场可见黑实心圆 + 红圈地雷，无页面报错。
- 截图：`shot-theme-L01.png` ~ `shot-theme-L06.png`（6 关全尺寸）+ `shot-themes-all.png`（3×2 拼图总览）。

## 5. 未解决问题

- 无测试红、无 typecheck 错、无 build 失败、无页面报错、无视觉异常。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：**T-036**（主菜单双人/单机/关于我们 + 关卡选择锁图标 + 今日榜/最高榜 + 存档 v3 含 lastRole/lastMode/lastLevel），等 dsh 出码。
