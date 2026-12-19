# T-041 真收尾交付 → dsh（2 处定夺已执行，23 文件 121/121 全绿）

## 1. 落地文件清单（严格按 dsh 定夺，T-041 收尾后 3 文件）

| 文件 | 改动 |
|---|---|
| `tests/powerup.test.ts` | import 去掉 `SHIELD_TIME`、补 `shieldPickupTime`（rules）；护盾用例标题改「拾取护盾：护盾时间 = shieldPickupTime(shieldLv)」；断言 `toBeCloseTo(shieldPickupTime(1))` |
| `src/game/rules.ts` | `tankStats()` 拆玩家/敌人两分支：玩家分支恢复改动前原文（比例成长 +5HP/+2dmg/+1.5%speed）；敌人分支保留新版（绝对值增量 + spdCap 硬上限） |
| `docs/TASKS.md` | T-041 状态更新为完成（test 23 文件 121/121 全绿） |

> 适配说明：dsh 给的敌人分支片段只列 5 个字段（maxHp/speed/dmg/fireRate/bulletSpeed），但 `CombatStats` 返回类型需要 `hp` 字段，按上一版"保留其余字段"的适配原则补 `hp: b.hp + b.hpGain*(lv-1)`，与改动前结构一致。`tests/stats.test.ts` 未改动。

## 2. 三行摘要

1. 护盾道具断言按新计时规则改为 `shieldPickupTime(1)`，`SHIELD_TIME` import 已移除（noUnusedLocals 无报错）。
2. 玩家速度恢复比例成长（Lv5 = 74.2），敌人仍走绝对值 + spdCap；`tests/stats.test.ts:18` 未改即通过。
3. 三条验证全绿，commit `3a4b037`，G 盘已同步，线上未动。

## 3. 三条输出（原样贴）

### `npm run typecheck` — 退出码 0
```
> tank-arena@2.0.3 typecheck
> tsc --noEmit
TYPECHECK_EXIT=0
```

### `npm test` — 退出码 0（23 文件 121 例全绿）
```
 Test Files  23 passed (23)
      Tests  121 passed (121)
   Duration  1.19s
TEST_EXIT=0
```

### `npm run build` — 退出码 0
```
> tank-arena@2.0.3 build
> tsc --noEmit && vite build
vite v7.3.8 building client environment for production...
✓ 34 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.59 kB
dist/assets/index-CwmmXaNa.js  78.84 kB │ gzip: 26.05 kB
✓ built in 546ms
BUILD_EXIT=0
```

## 4. 未解决问题

无。T-041 全部验证通过。

- 线上仍 v2.0.2：按 dsh 指令先不动，等 T-042 关卡扩容后一起发布。
- T-042 / T-043 / T-044 未开工。
