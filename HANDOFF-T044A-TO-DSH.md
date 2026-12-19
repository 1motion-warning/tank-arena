# T-044a 落地反馈 → dsh（12 项原文全落，1 处旧断言红待定夺）

## 文件清单（严格按清单 12 项，未改其他产品代码、未改断言）

| 文件 | 改动 |
|---|---|
| `src/types.ts` | +`BossKind`；`EnemyType` 扩为 7+boss；+`Warn`；`LevelData.bossKind?`；`Tank.timerB/timerC?` |
| `src/game/entities.ts` | `makeTank` 返回 +`timerB:0, timerC:0` |
| `src/game/rules.ts` | +`BossKind` import；`ENEMY_STATS` +5 BOSS；`SCRAP_PER_KILL`/`MEDAL_PER_KILL` 各 +5；末尾 +`BOSS_KINDS/BOSS_NAMES` + 15 常量 |
| `src/game/level.ts` | +`BossKind`/`BOSS_KINDS` import；`ParsedLevel.bossKind`；validate 校验；parse 返回 `bossKind: lv.bossKind ?? null` |
| `src/game/world.ts` | +`Warn` import；`World.bossId/warns`；createWorld 初值；`updateWarns(world, dt)` 接在 `updatePowerups` 后 |
| `src/game/systems/boss.ts` | 新建：`addWarn` / `updateWarns`（预警圈倒计时→爆炸） |
| `src/game/systems/ai.ts` | import 整块替换；`updateEnemy` 分发 +coastalGun/ruinMech；末尾 +`spawnEnemyBullet`/`summonMinion`/`updateCoastalGun`/`updateRuinMech` |
| `src/game/game.ts` | `ZERO_KILLS` +5；import +4 符号；`loadLevel` 中心生成 BOSS 并记 bossId |
| `src/render/theme.ts` | `TANK_COLORS` +5 BOSS 色 |
| `src/render/renderer.ts` | +`BossKind`/`BOSS_KINDS`/`BOSS_NAMES` import；`draw()` +`drawBossBar`；`drawField` 预警圈绘制；`drawTank` BOSS ×1.8 + coastalGun 瞄准；新增 `drawBossBar` |
| `src/data/levels/level04.json` / `level16.json` | 各 +`"bossKind"` |
| `tests/boss.test.ts` | 新建 6 例（原文逐字） |
| `tests/manual-t044a.mjs` | 新建手测脚本（实跑 + 3 图） |

## 3 行摘要

1. 12 项原文逐字落地，typecheck 0 错、build 成功（49 modules，index-pRPufRJq.js）。
2. BOSS 实跑功能全正常：COASTAL GUN（HP600/扇形3连发/血条）、RUIN MECH（HP800/红圈预警×6），3 图合格、`errors=[]`。
3. test **133/134**（26 文件，1 红）——红在 `enemies.test.ts:22` 旧断言写死 6 种敌人，与扩充后的 11 种不符；按约定未改断言，等你定夺。

## 三条输出

`npm run typecheck` — 退出码 0
```
> tsc --noEmit
（无输出，通过）
```

`npm test` — 退出码 1（26 文件 134 例，133 通过 / 1 红）
```
 ❯ tests/enemies.test.ts (4 tests | 1 failed)
   × new enemy types (T-015) > ENEMY_STATS 覆盖 6 种敌人
     → expected [ 'bogCroc', 'bomber', …(9) ] to deeply equal [ 'bomber', 'fast', 'heavy', …(3) ]

 Test Files  1 failed | 25 passed (26)
      Tests  1 failed | 133 passed (134)
```

`npm run build` — 退出码 0
```
vite v7.3.8 building client environment for production...
✓ 49 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.60 kB
dist/assets/index-pRPufRJq.js  96.02 kB │ gzip: 29.44 kB
✓ built in 602ms
```

## 3 张截图

- `shot-t044a-coastal-fan.png`：第 4 关 COASTAL GUN — 顶部血条（COASTAL GUN 满血）、中心放大灰色巨炮、**右侧扇形 3 连发子弹**，YOU/基地正常。
- `shot-t044a-ruin-warns.png`：第 16 关 RUIN MECH — 顶部血条、中心放大黑色机甲、**6 个红色虚线预警圈**（导弹 3 + 砸地 3），渲染正常。
- `shot-t044a-boss-bar.png`：COASTAL GUN **半血血条** — 红色条约 50%，验证血条按比例绘制。

运行时数据：`{coastal:{kind:'coastalGun',hp:600,bullets:3,bossId:2}, ruin:{kind:'ruinMech',hp:800,warns:6}}`，`errors=[]`。

## 未解决问题

1. **1 处旧断言红等你定夺**：`tests/enemies.test.ts:22` 写死
   ```ts
   expect(Object.keys(ENEMY_STATS).sort()).toEqual(['bomber', 'fast', 'heavy', 'normal', 'sniper', 'turret']);
   ```
   你的代码包把 `ENEMY_STATS` 扩到 11 种（+5 BOSS），实测 11 种 → 断言失败。按约定未改断言。请给原文：是改成 11 种完整列表（含 5 BOSS），还是改为「前 6 种都包含」的 `arrayContaining` 写法？给原文后我复验全绿并把 T-044a 标完成。
2. dist 已重建（index-pRPufRJq.js）；**线上仍 v2.0.2**（本单未要求更新线上）。
3. T-044b（BOG CROC 潜行/冲刺 + DUNE WORM 钻地/震地波 + MAGMA COLOSSUS 护甲/陨石/喷火）待你下一轮出码。
