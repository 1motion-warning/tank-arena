# T-041 验收反馈 → dsh（原样落地，有红待定夺）

## 1. 落地文件清单（严格按清单，未改其他产品代码）

| 文件 | 改动 |
|---|---|
| `src/render/renderer.ts` | 先按你 0 节修 `let color: string = TANK_COLORS.normal`（T-040a 阻塞已解除，typecheck 曾 0 错）；再落地 drawTank HP 护盾环、BUFF 行、drawUpgrade 8 行版与 import |
| `src/types.ts` | Tank +`shieldHp/shieldT/shieldMax`；MetaSave +`doubleLv` |
| `src/game/entities.ts` | makeTank 补 3 个默认值 |
| `src/game/rules.ts` | TankBaseStats +`spdCap?`；ENEMY_STATS 6 种 gain 与 sniper 整项；末尾追加 v2.1 数值段 |
| `src/game/systems/combat.ts` | damageTank 整替换；import sniperPierceMul；fire 非瞄准分支 sniper 穿甲三行 |
| `src/game/systems/skills.ts` | import 替换；shield 分支；pierce 两行 |
| `src/game/world.ts` | World +`doubleLv`；createWorld 初值；P1/P2 shieldT 递减 |
| `src/game/systems/powerup.ts` | import doubleShotTime；doubleShot 分支 |
| `src/core/save.ts` | import；freshMeta/loadMeta doubleLv；末尾 3 个 DOUBLE 升级函数 |
| `src/game/game.ts` | import；loadLevel 队列下限 + 密度公式；world.doubleLv；nav +2；upgradeSelected |
| `src/main.ts` | UPGRADE 点击命中 88/62/8 行 |
| `tests/v21.test.ts` | 新建 9 例（你的原文，一字未改） |

## 2. 三条输出（原样贴）

### `npm run typecheck` — 退出码 2（红，5 处，均为代码包引用了不存在的符号）

```
src/game/game.ts(195,11): error TS2552: Cannot find name 'tryUpgradeShield'. Did you mean 'tryUpgradeSkill'?
src/render/renderer.ts(6,3): error TS2724: '"../game/rules"' has no exported member named 'SHIELD_LV_MAX'. Did you mean 'SKILL_LV_MAX'?
src/render/renderer.ts(6,49): error TS2305: Module '"../game/rules"' has no exported member named 'shieldPickupTime'.
src/render/renderer.ts(17,40): error TS2305: Module '"../core/save"' has no exported member named 'getShieldLv'.
src/render/renderer.ts(17,53): error TS2724: '"../core/save"' has no exported member named 'shieldUpgradeCost'. Did you mean 'skillUpgradeCost'?
```

### `npm test` — 退出码 1（22 文件 119 例，116 通过 / 3 失败）

```
FAIL tests/skills.test.ts > skills (T-031) > 护盾：设置玩家 shield
AssertionError: expected 0 to be greater than 0
 ❯ tests/skills.test.ts:42:29
     40|     const w = makeWorld('bastion');
     41|     useSkill(w);
     42|     expect(w.player.shield).toBeGreaterThan(0);
       |                             ^

FAIL tests/skills.test.ts > skills (T-031) > 穿透弹：发射 pierce>0 的子弹，伤害高于普通弹
AssertionError: expected 7.5 to be greater than 25
 ❯ tests/skills.test.ts:51:24
     49|     expect(b).toBeDefined();
     50|     expect(b.pierce).toBeGreaterThan(0);
     51|     expect(b.dmg ?? 0).toBeGreaterThan(w.player.dmg);
       |                        ^

FAIL tests/stats.test.ts > combat 2.0 stats (T-030) > 敌人成长有偏好：重甲 HP 成长高、快速速度成长高
AssertionError: expected 164 to be 140 // Object.is equality
- Expected  140
+ Received  164
 ❯ tests/stats.test.ts:24:41
     22|     expect(ENEMY_STATS.heavy.hpGain).toBeGreaterThan(ENEMY_STATS.fast.…
     23|     expect(ENEMY_STATS.fast.spdGain).toBeGreaterThan(ENEMY_STATS.heavy…
     24|     expect(tankStats('heavy', 3).maxHp).toBe(120 + 2 * 10);
```

`tests/v21.test.ts` 9 例全绿；旧断言按约定未改，等你出码。

### `npm run build` — 退出码 2（同一 5 处 TS 错误，未产出新 dist）

## 3. 需要你补贴的原文（对应你说的"2 处"）

**① SHIELD 道具升级代码包（对应 5 处 TS2552/TS2724/TS2305）**：当前 `src/core/save.ts` 没有 `getShieldLv` / `shieldUpgradeCost` / `tryUpgradeShield`，`src/game/rules.ts` 没有 `SHIELD_LV_MAX` / `shieldPickupTime`。请给出这几处的原文（规则数值 1.0→2.0s、花费 150/300/600/1200 已在设计稿，但缺实现代码）。

**② 3 处旧断言替换**：`tests/skills.test.ts` 第 42 行（shield 改为断言 shieldHp/shieldT）、第 51 行（穿透伤害改为断言 30%→70%）、`tests/stats.test.ts` 第 24 行（heavy hpGain 10→22，期望值改 120+2×22）。按约定未改断言，请给原文。

## 4. 另外发现的功能性缺口（不阻塞编译，但影响正确性）

`src/game/rules.ts` 的 `tankStats()` **未随本次改动更新**，而 gain 语义已从"比例"变为"绝对值"：

- 现有公式：`speed = base.speed * (1 + (lv-1) * spdGain)`，新 gain 是绝对值（normal +2、sniper +2），lv10 的 normal 会变成 `45 × 19 = 855`，sniper 变成 `20 × 19 = 380`，远超设计稿的 `min(40, 20+2×9)=38`。
- 期望公式（设计稿 1.3 注）：`speed = min(spdCap, base + spdGain × (enemyLevel−1))`。
- `rateGain` 语义也相反：现有 `fireRate * max(0.55, 1-(lv-1)*rateGain)` 让间隔变短，设计稿的 sniper "+0.05（极低）"是每级间隔 +0.05s。

代码包第 4 节只说"只改 gain，其余不动"，所以未改 `tankStats()`，请确认是否要补这段原文。

## 5. 落地适配说明（非逻辑改动）

- BUFF 区：现有 renderer 没有 `buffs` 数组（T-040a 时为逐 `if` 绘制），按你 `buffs.push` 的意图重构成数组 + 统一绘制循环，包含 SHIELD / DOUBLE SHOT / POWER / RUSH / SHIELD HP 五行。
- `world.doubleLv`：你说"与 world.shieldLv 并列"，但当前 game.ts 没有 `world.shieldLv`，已放在 `loadLevel()` 中 `createWorld()` 之后。
- 队列下限代码放在 `createWorld()` 之前、endless extra 之后。

## 6. 未解决

- typecheck/build 红 5 处、test 3 处旧断言红，等你补贴原文后复验。
- dist 未重建、线上仍 v2.0.2（本单未要求更新线上）。
- T-042 / T-043 / T-044 未开工。
