# T-030 战斗 2.0（血量 / 伤害 / 等级）交付报告

日期：2026-12-19 · 按 dsh 出码原样落地 · 未改清单外产品代码

## 1. 文件清单（16 项全部落地）

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | Tank +maxHp/dmg/level；Bullet +dmg? |
| 2 | src/game/rules.ts | 替换属性段：TankBaseStats / CombatStats / PLAYER_BASE / ENEMY_STATS(6 种) / tankStats / PLAYER_LEVEL_STEP / playerLevel / ARTILLERY_DMG / MINE_DMG / GRENADE_DMG；末尾保留 PLAYER_STATS 兼容别名 |
| 3 | src/game/entities.ts | 整文件替换：makeTank 带 init{level,dmg,maxHp} |
| 4 | src/game/systems/combat.ts | fire 子弹带 dmg；新增 damageTank；hitTank 改伤害模型；killTank 原样 |
| 5 | src/game/systems/skills.ts | artillery 用 ARTILLERY_DMG=30；mine 用 MINE_DMG=60 |
| 6 | src/game/systems/powerup.ts | 手雷用 GRENADE_DMG=50 + 本地 hurtEnemy（无循环依赖） |
| 7 | src/game/systems/ai.ts | 自爆兵用 damageTank(e.dmg)，不再秒杀 |
| 8 | src/game/systems/spawner.ts | tankStats(kind, world.enemyLevel) 生成敌人 |
| 9 | src/game/world.ts | tankStats 建玩家；World +enemyLevel 字段/初值 |
| 10 | src/game/game.ts | import playerLevel/tankStats；击杀后 applyPlayerLevel；loadLevel 算 enemyLevel；respawn 补满 hp |
| 11 | src/render/renderer.ts | drawTank 增加血条（血不满才画，24×3px） |
| 12 | tests/combat.test.ts | 整文件替换（护盾 dmg:999、重甲 5 发） |
| 13 | tests/game.test.ts | 击杀子弹 dmg:999 + 新增升级用例 |
| 14 | tests/enemies.test.ts | 自爆兵用例加 w.player.hp = 30 |
| 15 | tests/stats.test.ts | 新建 4 例 |
| 16 | docs/TASKS.md | T-030 标完成待复核；T-019 v1.2.0 tag 状态纠正 |

额外新增手测脚本 tests/manual-combat.mjs（不属于 dsh 清单，未改产品代码）。

## 2. 三条输出

- **typecheck**：0 错。
- **test**：**61/62**（12 文件，1 例失败，详见第 4 节）。dsh 预期 62/62 未达成。
- **build**：通过，产物 dist/assets/index-*.js 42.91 kB / gzip 15.24 kB。

## 3. 手测（tests/manual-combat.mjs，6/6 PASS）

- 血条：玩家 70/100、重甲 60/120、快速 20/40 均绘制出白底黑框比例血条 → 截图 `shot-combat-hp.png` 确认。
- 重甲 120 血：25 伤需 **5 发**击杀（与单测一致）。
- 升级：score 250 + 击杀 100 = 350 → Lv.2，maxHp 105，dmg 27，speed 71.05，fireRate 0.3465 → 截图 `shot-combat-level.png`（SCORE 00350，BEST 00350）。
- 自爆兵：30 伤打 100 血玩家 → 玩家剩 70 血存活，自爆兵死亡（不再秒杀）。
- 页面无报错。
- 注：升级截图左上角蓝色小方块是击杀随机掉落的保护盾道具（glyph「S」），非渲染 bug。

## 4. 未解决问题（需 dsh 定夺）

### 4.1 save.test.ts 1 例失败（清单外，用户决定原样保留）

完整失败输出：
```
FAIL tests/save.test.ts > best score persistence > 挂载后载入历史最高分，未破纪录不写盘、破纪录才写盘
AssertionError: expected +0 to be 100 // Object.is equality
  - Expected  100
  + Received  0
❯ tests/save.test.ts:68:21
    66|
    67|     // 单杀 100 分远低于 5000，best 不变且不写盘
    68|     expect(g.score).toBe(ENEMY_STATS.normal.score);
       |                    ^
    69|     expect(g.best).toBe(5000);
```
原因：`tests/save.test.ts:64` 与 `:76` 两发测试子弹未写 `dmg`，按 dsh 的 `hitTank` 实现 `const dmg = b.dmg ?? 1`，只有 1 点伤害，normal 50 血不死，score 保持 0。dsh 已给 game.test.ts 同类子弹补 `dmg: 999`，但清单未包含 save.test.ts。按用户决定未改测试，原样报告。

**建议修法（待 dsh 确认）**：给 save.test.ts 两发子弹补 `dmg: 999`，测试即 62/62。

### 4.2 无尽模式速度加成失效（dsh 原码连带影响）

dsh 的 spawner 补丁把 `base.speed * world.enemySpeedMul` 换成 `tankStats(kind, world.enemyLevel)`，导致 `world.enemySpeedMul` 只写不读（game.ts:104 仍在设置）。无尽模式原“每轮 +15% 速度”不再生效；等级成长 `spdGain` 取而代之。已按原样保留，请 dsh 确认是否要在 spawner 里补乘 `enemySpeedMul`。

### 4.3 面板未显示 HP / 等级

dsh 手测要求“面板/玩家血量变化”，但 T-030 清单只在 drawTank 加血条，面板与计分板均无 HP/等级行，截图只能体现血条与 SCORE。需要 dsh 补面板行才算可视化完成。

### 4.4 换关后玩家等级重置

`loadLevel()` 重建 world → 玩家回到 Lv.1/100HP，而 score 保留（如 350）。`applyPlayerLevel()` 只在击杀事件触发，换关后到下一击杀前玩家仍是 Lv.1。请 dsh 确认是否需在 loadLevel 后调用一次 applyPlayerLevel。

## 5. 结论

产品代码按 dsh 清单 16 项逐字落地、零偏离；typecheck/build 通过，手测 6/6 PASS。测试未达 62/62 的唯一原因是清单外 save.test.ts 的旧子弹缺 dmg，另有 3 项设计连带问题已在上方列出，等 dsh 回复后再动。
