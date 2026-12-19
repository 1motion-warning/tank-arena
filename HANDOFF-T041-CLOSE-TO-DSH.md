# T-041 收尾交付 → dsh（A+B+C+D 原样落地，2 处清单外旧断言红待定夺）

## 1. 落地文件清单（严格按 A/B/C/D 原文，未改清单外产品代码）

### A 段 · SHIELD 道具升级补丁（解 5 处 TS 错）
| 文件 | 改动 |
|---|---|
| `src/types.ts` | MetaSave +`shieldLv: number` |
| `src/game/rules.ts` | 追加 `SHIELD_LV_MAX=5` / `SHIELD_UPGRADE_COST=[150,300,600,1200]` / `shieldPickupTime()`（1.0→2.0s） |
| `src/core/save.ts` | import 补 `SHIELD_LV_MAX,SHIELD_UPGRADE_COST`；freshMeta +`shieldLv:1`；loadMeta 解析；末尾 3 个函数 `getShieldLv/shieldUpgradeCost/tryUpgradeShield` |
| `src/game/world.ts` | World +`shieldLv`；createWorld +`shieldLv:1` |
| `src/game/game.ts` | import 补 `getShieldLv,tryUpgradeShield`；loadLevel 中 `world.shieldLv = getShieldLv(this.meta)` |
| `src/game/systems/powerup.ts` | import 补 `shieldPickupTime`；shield 分支改用 `shieldPickupTime(world.shieldLv)` |

### B 段 · tankStats 成长修正
| 文件 | 改动 |
|---|---|
| `src/game/rules.ts` | `ENEMY_STATS.sniper.rateGain` 0.05→0.02；`tankStats()` 5 个计算式替换（speed 绝对值+spdCap、dmg 绝对值、hp 绝对值、rateGain 比例式不变） |
| `docs/DESIGN-v2.1.md` | 追加 rateGain 语义注 |

### C 段 · 3 处旧断言替换
| 文件 | 改动 |
|---|---|
| `tests/skills.test.ts` | 护盾条（shieldHp/shieldT）、穿透弹条（30% Lv1）按原文替换 |
| `tests/stats.test.ts` | 第 24 行 heavy 期望 `120 + 2 * 22` |

### D 段 · hitTank 替换 + 新测试
| 文件 | 改动 |
|---|---|
| `src/game/systems/combat.ts` | `hitTank()` 整函数按原文替换（敌方穿甲弹无视 HP 护盾、pierce 语义同玩家、无敌盾免疫） |
| `tests/v21-hit.test.ts` | 新建 2 例（敌方穿甲弹扣本体 / COOP 穿两人） |

### 手测脚本
| 文件 | 改动 |
|---|---|
| `tests/manual-t041.mjs` | 新建，3 张截图 + 运行时断言 |

> 适配说明：B 段原文签名 `tankStats(kind: EnemyType, ...): TankBaseStats` 与现有结构（`'player'` 分支 + `CombatStats` 6 字段返回）不同，按 dsh 注"只换这 5 个计算式、若现有返回还带别的字段保留"适配——保留 `hp` 字段与 `'player'` 分支，仅替换计算式。

## 2. 三行摘要

1. A 段补齐 5 处缺失符号，typecheck 由 5 红转 0 错，build 产出新 dist。
2. B 段速度改绝对值+硬上限、穿甲/护盾/密度数值按设计稿生效，运行时手测零报错。
3. test 23 文件 121 例中 119 通过、2 处**清单外旧断言**红（powerup SHIELD_TIME、stats 玩家速度），按约定未改、原样报告。

## 3. 三条输出（原样贴）

### `npm run typecheck` — 退出码 0
```
> tank-arena@2.0.3 typecheck
> tsc --noEmit

TYPECHECK_EXIT=0
```

### `npm test` — 退出码 1（23 文件 121 例，119 通过 / 2 失败）
```
 ❯ tests/stats.test.ts (4 tests | 1 failed)
   × combat 2.0 stats (T-030) > 玩家每级 +5 HP / +2 伤害 / 速度 +1.5%
     → expected 70.06 to be close to 74.2, received difference is 4.140000000000001, but expected 0.005
 ❯ tests/powerup.test.ts (6 tests | 1 failed)
   × powerup pickup > 拾取护盾：护盾时间置为 SHIELD_TIME，道具移除并广播 pickup
     → expected 1 to be 8 // Object.is equality

 FAIL  tests/powerup.test.ts > powerup pickup > 拾取护盾：护盾时间置为 SHIELD_TIME，道具移除并广播 pickup
AssertionError: expected 1 to be 8 // Object.is equality
 ❯ tests/powerup.test.ts:54:29
     52|     updatePowerups(w, 1 / 60);
     53|
     54|     expect(w.player.shield).toBe(SHIELD_TIME);
       |                             ^

 FAIL  tests/stats.test.ts > combat 2.0 stats (T-030) > 玩家每级 +5 HP / +2 伤害 / 速度 +1.5%
AssertionError: expected 70.06 to be close to 74.2, received difference is 4.140000000000001, but expected 0.005
 ❯ tests/stats.test.ts:18:21
     16|     expect(b.maxHp).toBe(a.maxHp + 4 * 5);
     17|     expect(b.dmg).toBe(a.dmg + 4 * 2);
     18|     expect(b.speed).toBeCloseTo(a.speed * (1 + 4 * 0.015));
       |                     ^

 Test Files  2 failed | 21 passed (23)
      Tests  2 failed | 119 passed (121)
```

### `npm run build` — 退出码 0
```
> tank-arena@2.0.3 build
> tsc --noEmit && vite build
vite v7.3.8 building client environment for production...
✓ 34 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.59 kB
dist/assets/index-D1IB4Vyu.js  78.66 kB │ gzip: 26.02 kB
✓ built in 624ms
BUILD_EXIT=0
```

## 4. 手测截图（3 张，文件卡片）

- `shot-t041-hp-shield.png`：BASTION 按 R → 蓝色实线护盾环；BUFF 五行 SHIELD 1.0s·30HP / DOUBLE SHOT / POWER / RUSH。
- `shot-t041-sniper-ap.png`：SNIPER 敌人在场；穿甲弹命中后玩家 HP 100→90、`shieldHp` 30 不变；运行时 sniper 血 40/速 20/射速 2.6。
- `shot-t041-upgrade-8.png`：UPGRADE 8 行（6 角色 + SHIELD + DOUBLE），选中 SHIELD 行；SHIELD 1.00s→1.25s、DOUBLE 7.00s→8.25s。

运行时断言输出：`shieldHp=30/shieldT=1/shieldInvincible=0`、`hpAfter=90/shAfter=30/hit=true`、`rows=8/shieldCost=150/doubleCost=150`、`errors=[]`。

## 5. 未解决（待 dsh 定夺）

1. **2 处清单外旧断言红**（C 段只授权 3 处替换，这 2 处不在清单内，按约定"先贴失败输出、不改断言"）：
   - `tests/powerup.test.ts:54`：期望 `SHIELD_TIME=8`，但 A-6 把护盾道具时间改为 `shieldPickupTime(world.shieldLv)`（Lv1=1.0s），收到 1。请确认是否替换该断言为 `shieldPickupTime(1)`。
   - `tests/stats.test.ts:18`：期望玩家速度 `70×(1+4×0.015)=74.2`，但 B 段 speed 改绝对值后 `70+0.015×4=70.06`。请确认是否替换该断言（如按绝对值公式）。
2. **线上仍 v2.0.2**：dist 已重建，但本单未要求更新线上，未发布。
3. T-042 / T-043 / T-044 未开工。
