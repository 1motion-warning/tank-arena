# T-033a 收尾（dsh 测试坐标修正）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 只换墙布局与观察点，未改断言、未动其他文件

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | tests/ai.test.ts | 「L 形砖墙迫使绕行」整块替换：观察点保持 `dist[5][6]`；横墙 y=8,x=4..14；竖墙 x=14,y=3..8；断言保持 `> openDist` 且 `> 0`（12→18） |
| 2 | tests/ai.test.ts | 「贴基地砖墙时保持面向砖墙」整块替换：改用 `BASE_TILE` 相对坐标，基地周围 5 块砖 `(bx±1,by)/(bx±1,by-1)/(bx,by-1)`；敌人站正上方 2 格 `(bx,(by-2))`；断言保持 `chooseDir(w,e)===2` |
| 3 | docs/TASKS.md | T-033a 状态由「完成待复核」改为「完成」，补记 73/73 全绿与 commit |

提交：`5ebcbf6 test(ai): migrate wall layouts to 21x15 map`（2 files changed, 14 insertions(+), 6 deletions(-)）。

## 2. 三行摘要

1. 两处旧几何测试按 dsh 新坐标整块替换，断言与测试名原样保留，产品代码零改动。
2. 三条验证命令全绿：typecheck 0 错、14 文件 73/73 全绿、build 通过（32 modules，51.76 kB / gzip 17.82 kB）。
3. T-033a 正式结项，TASKS.md 标记完成；同步 G 盘完成，线上未更新。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 14 passed (14)` / `Tests 73 passed (73)`，vitest v3.2.7，1.01s。
- **build**：通过（`tsc --noEmit && vite build`），32 modules transformed，`dist/assets/index-N6Eq3AUS.js 51.76 kB │ gzip: 17.82 kB`，built in 558ms。

## 4. 未解决问题

- 无。T-033a 两处红已消除，14 文件 73/73 全绿，T-033a 结项。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：**T-033b**（新 tile BUSH/SWAMP/LAVA/BRIDGE/BRIDGE_BROKEN/ROCK/CRATE + 草丛可见性 + 小眼睛 + `LevelData.theme`），等 dsh 出码。
