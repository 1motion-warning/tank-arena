# T-042 收尾交付 → dsh（meta.test.ts 断言改 19 上限，24 文件 124/124 全绿）

## 1. 修改文件（仅 1 个测试文件 + TASKS.md 状态）

| 文件 | 改动 |
|---|---|
| `tests/meta.test.ts` | 「markCleared」用例整块替换为 19 上限版：标题加「上限 19」；`markCleared(m, 5)` 后期望 `unlocked = 6`（原 5）；新增 `markCleared(m, 19)` 后期望 `unlocked = 19`（验证硬上限）。其余断言与用例未动。 |
| `docs/TASKS.md` | T-042 状态更新为完成（24 文件 124/124 全绿，去掉「1 处旧断言待定夺」附注）。 |

> 未改其他文件、未改其他断言。产品代码零改动。

## 2. 三行摘要

1. `meta.test.ts` 的 markCleared 用例按 dsh 原文整块替换为 19 上限版，验证 `level+1` 解锁与 19 硬上限。
2. 三条验证全绿：typecheck 0 错、test 24 文件 124/124、build 成功（产物 `index-DLw6cG2Q.js`，48 modules）。
3. T-042 正式结项；commit `test(meta): unlocked cap 19 after 20-stage campaign`；G 盘已同步；线上仍 v2.0.2（等 T-043/T-044 完成后统一 v2.1.0 发布）。

## 3. 三条输出（原样贴）

### `npm run typecheck` — 退出码 0

```
> tank-arena@2.0.3 typecheck
> tsc --noEmit
TYPECHECK_EXIT=0
```

### `npm test` — 退出码 0（24 文件 124 例全绿）

```
 Test Files  24 passed (24)
      Tests  124 passed (124)
   Duration  1.37s (transform 1.72s, setup 0ms, collect 9.64s, tests 275ms, environment 5ms, prepare 6.59s)

TEST_EXIT=0
```

### `npm run build` — 退出码 0

```
> tank-arena@2.0.3 build
> tsc --noEmit && vite build

vite v7.3.8 building client environment for production...
✓ 48 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.60 kB
dist/assets/index-DLw6cG2Q.js  88.40 kB │ gzip: 27.39 kB
✓ built in 581ms
BUILD_EXIT=0
```

## 4. 未解决问题

无。T-042 全部验证通过，正式结项。
- 线上仍 v2.0.2：按既定计划等 T-043 / T-044 完成后统一发布 v2.1.0。
- T-043（可变地图尺寸 + 镜头跟随）/ T-044（5 个 BOSS）按 dsh 节奏推进；T-043 前的只读代码普查结果见 `HANDOFF-T043-SURVEY-TO-DSH.md`。
