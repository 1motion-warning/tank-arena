# T-042 交付 → dsh（20 关 5 章落地，1 处旧断言红待定夺）

## 1. 落地文件清单（严格按 dsh T-042 代码包，未改清单外产品代码）

| 文件 | 改动 |
|---|---|
| `src/types.ts` | LevelData +`boss?: boolean` |
| `src/game/rules.ts` | +`CAMPAIGN_LEVELS = 20` |
| `src/core/save.ts` | import 补 `CAMPAIGN_LEVELS`；`markCleared` 解锁上限 5 → `CAMPAIGN_LEVELS-1`（19） |
| `src/game/game.ts` | LEVEL_FILES 20 个 import（level01..20）；`openLevelSelect` 上限 19；`nav` levelSelect 分支改 4 列 × 5 行 |
| `src/render/theme.ts` | `LEVEL_CARD` / `LEVEL_EXTRA_BTN` 新几何；`levelCardAt` 循环 20（4 列） |
| `src/render/renderer.ts` | `drawLevelSelect` 整方法替换（20 卡 + CH1–CH5 章节标签 + 挂锁/CLEARED） |
| `src/data/levels/level01..20.json` | 20 个关卡（level01 map 保持原样，仅 name/queue 按原文更新；第 4/8/12/16/20 关 `boss: true` 竞技场） |
| `tests/theme.test.ts` | 整文件替换（dsh 原文，20 关 + 地形字符） |
| `tests/campaign.test.ts` | 新建 3 例（战役 20 关 / 解锁上限 19 / 4 列光标） |
| `tests/manual-t042.mjs` | 新建手测脚本（3 张截图） |

> 适配说明：`level01.json` 的 `map` 15 行与 dsh 原文逐行一致（旧测试依赖），保持不动；仅 `name`（中文→BEACH 01）与 `enemyQueue`（10→12）按原文更新。20 关 JSON 均校验 15 行 × 21 列、boss 在 4/8/12/16/20、queue 12→31 递增。

## 2. 三行摘要

1. 战役扩到 20 关 / 5 章 × 4 关，选关页 20 卡 + CH 章节标签 + 挂锁/CLEARED 全部按原文落地。
2. 解锁上限 5→19、光标 4×5 网格、`levelCardAt` 命中 20 卡，手测运行时零报错。
3. 三条验证：typecheck 0 错、build 成功、test 24 文件 124 例 123 通过 / 1 处旧断言红（meta.test.ts:24 写死旧上限），按约定未改。

## 3. 三条输出（原样贴）

### `npm run typecheck` — 退出码 0
```
> tank-arena@2.0.3 typecheck
> tsc --noEmit
TYPECHECK_EXIT=0
```

### `npm test` — 退出码 1（24 文件 124 例，123 通过 / 1 失败）
```
 ❯ tests/meta.test.ts (5 tests | 1 failed)
   × meta save v3 (T-036) > markCleared：通关解锁下一关，重复不重复记录
     → expected 6 to be 5 // Object.is equality

 FAIL  tests/meta.test.ts > meta save v3 (T-036) > markCleared：通关解锁下一关，重复不重复记录
AssertionError: expected 6 to be 5 // Object.is equality
- Expected  5
+ Received  6
 ❯ tests/meta.test.ts:24:24
     22|     expect(m.cleared).toEqual([0]);
     23|     markCleared(m, 5);
     24|     expect(m.unlocked).toBe(5);
       |                        ^

 Test Files  1 failed | 23 passed (24)
      Tests  1 failed | 123 passed (124)
```

### `npm run build` — 退出码 0
```
> tank-arena@2.0.3 build
> tsc --noEmit && vite build
vite v7.3.8 building client environment for production...
✓ 48 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.60 kB
dist/assets/index-DLw6cG2Q.js  88.40 kB │ gzip: 27.39 kB
✓ built in 571ms
BUILD_EXIT=0
```

## 4. 手测截图（3 张，文件卡片）

- `shot-t042-select-20.png`：20 卡 5 行 × 4 列（STAGE 01–20）+ CH1–CH5 章节标签；unlocked=4 时前 5 关可选、STAGE 06–20 挂锁；前 4 关 CLEARED；ENDLESS/DAILY 在底部。
- `shot-t042-ch1-stage4.png`：STAGE 04 粗框选中（CH1 行 / NORMANDY BEACH），前 3 关 CLEARED，全解锁。
- `shot-t042-ch5-stage20.png`：STAGE 20 粗框选中（CH5 行 / VOLCANO），前 19 关 CLEARED。

运行时断言：`stageCount=20`、`hitCard20=19`/`hitCard1=0`/`hitOutside=-1`、`ch1.theme=beach`、`ch5.theme=volcano`、`errors=[]`。

## 5. 未解决（待 dsh 定夺）

1. **1 处旧断言红**（清单外，dsh 只授权替换 theme.test.ts + 新建 campaign.test.ts，未授权改 meta.test.ts）：
   - `tests/meta.test.ts:24`：`markCleared(m, 5)` 后期望 `unlocked=5`（旧上限 5 写死），新规则上限 19 下正确值为 6。请确认是否替换该断言为 `toBe(6)`，或采用不写死上限的写法。
2. **线上仍 v2.0.2**：按 dsh 指令先不动，等 T-042 通过 + T-043/T-044 完成后统一 v2.1.0 发布。
3. T-043 / T-044 未开工（BOSS 实体与 27×19 大地图待 T-043/T-044 落地；本单第 4/8/12/16/20 关仅 `boss: true` 竞技场占位）。
