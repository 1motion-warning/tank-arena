# T-037（同屏双人 COOP）交付报告

日期：2026-12-19 · dsh 出码 → WorkBuddy 原样落地 · 未改清单外产品代码 · 未改测试断言

## 1. 改动文件清单

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/game/rules.ts | +`P2_START = { tx: 12, ty: 14 }` |
| 2 | src/game/world.ts | 4 处：World 加 player2/skillCd2/dashTimer2/pendingSkill2；createWorld 初值；updateWorld 整替换（第 4 参 intent2，双技能槽、双移动/开火、互避碰撞）|
| 3 | src/game/systems/skills.ts | 整文件替换：`useSkill(world, who, slot)` 双槽位；updateSkills 双 skillCd/dashTimer + dashHit(P1/P2)；地雷逻辑保留 |
| 4 | src/game/systems/combat.ts | hitTank 敌方分支遍历 `[player, player2]` |
| 5 | src/game/systems/ai.ts | updateBomber 末段接触判定遍历两名玩家 |
| 6 | src/core/input.ts | +`intentP1`（WASD/Space/鼠标）、`intentP2`（方向键/Enter，自动瞄准）|
| 7 | src/game/game.ts | 8 处：import makeTank/P2_START；coop/p2RespawnTimer 字段；bus 的 P2 destroyed 分支；COOP 菜单启用；activateMenu；startCoop/requestSkill2/respawnP2；startLevel(第三参 coop)+start 重置+loadLevel 建 P2；spendScrap 双升级；update 第三参 + P2 重生块 |
| 8 | src/render/renderer.ts | drawTank 名字覆盖；drawField 敌人对任一玩家可见 + 绘制 P2；小眼睛两玩家 |
| 9 | src/main.ts | 主循环双 intent（coop 时 intentP1/intentP2）；keydown shift → requestSkill2 |
| 10 | tests/coop.test.ts | 新建 5 例：startCoop 坐标 / P2 独立移动开火 / 敌弹击中 P2 / P2 不扣命带盾重生 / skillCd2 独立槽 |
| 11 | tests/manual-t037.mjs | 新建手测脚本（非清单项，未改产品代码）|

## 2. 三行摘要

1. 主菜单 COOP 从 SOON 变为可点，选择后 `startCoop()` 直接开局：P1 用 WASD / Space / R / 鼠标瞄准，P2 用方向键 / Enter / Shift（自动瞄准），共用角色与技能等级、冷却各算各的（`skillCd`/`skillCd2`）。
2. P2 被击毁不扣命、不触发 gameOver，0.8s 后在 `P2_START(12,14)` 带 2s 护盾重生（出生点被占则 0.25s 重试）；敌方子弹与自爆兵判定同时作用于两名玩家；P1 死亡与基地被毁仍是失败条件。
3. 三条验证全绿（typecheck 0 错、test 20 文件 102/102、build 通过），手测 6/6、四张截图确认双人开局与 P2 独立操作正常；单人模式行为不变。

## 3. 三条输出

- **typecheck**：0 错（`tsc --noEmit`）。
- **test**：`Test Files 20 passed (20)` / `Tests 102 passed (102)`（97 + 5），vitest v3.2.7，1.23s。
- **build**：通过，34 modules，`dist/assets/index-CsFCzsF-.js 69.66 kB │ gzip: 23.19 kB`，built in 548ms。

## 4. 手测（tests/manual-t037.mjs，6/6 PASS）

- 主页 6 项中 COOP 显示 `COOP · 2 PLAYERS` 且 enabled=true。
- 双人开局：P1 x=128（`PLAYER_START 8×16`）、P2 x=192 / y=224（`P2_START 12×16, 14×16`），同屏分别标 YOU / P2。
- P2 独立移动 + 开火：20 帧内 x 192→217.7，产生 1 次 P2 开火事件；P1 坐标不变。
- P2 独立技能：pendingSkill2 触发后 skillCd2=3.98s，skillCd 保持 0。
- 敌弹命中 P2：hp 100→80，判定生效。
- 无页面报错。
- 截图：`shot-coop-start.png` / `shot-coop-p2-action.png` / `shot-coop-combat.png`，拼图 `shot-coop-all.png`（含 `shot-coop-menu.png`）。

## 5. 未解决问题

- 无测试红、无 typecheck 错、无 build 失败、无页面报错、无视觉异常。
- 手测脚本自身一处笔误（用子弹存量差判断开火，20 帧内子弹已飞出/被墙过滤）改为开火事件计数后 6/6 PASS，产品代码零偏离。
- **线上未更新**：按约定只在用户明确说「更新线上」时发布，本次未发布。
- 下一单：T-037 经 dsh 验收通过后进入 **v2.0.0 发布打包**（npm run build → 重打 zip → git tag v2.0.0 → 更新 README/TASKS）。v2.1 候选：双人 PvP、关卡编辑器、更多技能、在线联机。
