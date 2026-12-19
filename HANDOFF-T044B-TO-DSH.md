# T-044b 落地反馈 → dsh（8 项原文全落，v2.1 功能全部完成）

## 文件清单（严格按清单，未改其他产品代码、未改断言外内容）

| 文件 | 改动 |
|---|---|
| `tests/enemies.test.ts` | T-044a 收尾：断言 + 标题按 dsh 原文改为 11 种（6 敌人 + 5 BOSS） |
| `src/types.ts` | Tank +`hidden`/`armor`/`armorMax?` |
| `src/game/entities.ts` | `makeTank` 默认值 +`hidden:false, armor:0, armorMax:0` |
| `src/game/systems/combat.ts` | `damageTank` `t.hp -= rest` 前插熔岩护甲减半结算；`hitTank` 玩家子弹跳过条件 +`e.hidden` |
| `src/game/systems/ai.ts` | `updateEnemy` +3 行分发；末尾 +`dirToPlayer`/`contactDamage`/`moveBoss`/`updateBogCroc`/`updateDuneWorm`/`updateMagmaColossus` |
| `src/game/game.ts` | `loadLevel` BOSS 生成后按 kind 补 timerB/timerC/armor 初值 |
| `src/render/renderer.ts` | `drawField` 敌人循环 +`if(e.hidden) continue`；循环后加隐身涟漪绘制；`drawBossBar` 加护甲条 |
| `src/data/levels/level08/12/20.json` | 各 +`"bossKind"`（bogCroc/duneWorm/magmaColossus） |
| `tests/boss2.test.ts` | 新建 6 例（原文逐字） |
| `tests/manual-t044b.mjs` | 新建手测脚本（实跑 + 3 图） |

## 3 行摘要

1. T-044a 收尾的旧断言按你原文改完，T-044b 8 项逐字落地，三条验证全绿：typecheck 0 错、build 成功（index-Dn0SDdfm.js）、test **27 文件 140/140**（134+6）。
2. 3 个 BOSS 实跑功能全正常：CROC 潜行隐身只剩涟漪、WORM 钻出 8 向波+AOE30、COLOSSUS 护甲减半+5 陨石圈+5 喷火弹+停顿1.5s；`errors=[]`。
3. v2.1 功能（T-041~T-044b）全部完成，TASKS.md 已标 T-044 完成；线上仍 v2.0.2，等你收尾指令再发 v2.1.0。

## 三条输出

`npm run typecheck` — 退出码 0
```
> tsc --noEmit
（无输出，通过）
```

`npm test` — 退出码 0（27 文件 140/140 全绿）
```
 Test Files  27 passed (27)
      Tests  140 passed (140)
   Duration  1.51s
```

`npm run build` — 退出码 0
```
vite v7.3.8 building client environment for production...
✓ 49 modules transformed.
dist/index.html                 1.02 kB │ gzip:  0.59 kB
dist/assets/index-Dn0SDdfm.js  98.65 kB │ gzip: 30.14 kB
✓ built in 594ms
```

## 3 张截图

- `shot-t044b-croc-hidden.png`：第 8 关 BOG CROC — 顶部血条、**中心无坦克本体只剩椭圆涟漪**（潜行隐身）。
- `shot-t044b-worm-shock.png`：第 12 关 DUNE WORM — 顶部血条、中心放大沙虫、**8 向震地波呈放射状散开**，玩家 HP 70/100（吃了 30 AOE）。
- `shot-t044b-colossus-armor.png`：第 20 关 MAGMA COLOSSUS — 顶部血条内**约 50% 灰色护甲条**、中心放大红色巨兽、**4 个红色虚线陨石预警圈** + 扇形喷火弹。

运行时数据：`{croc:{hp:450,hidden:true}, worm:{hp:500,shockwaves:8,playerDmg:30}, colossus:{hp:700,armor:100/200,warns:5,flames:5,pause:1.5}}`，`errors=[]`。

## 未解决问题

- 无。T-044b 全绿，v2.1 功能全部完成。
- dist 已重建（index-Dn0SDdfm.js）；**线上仍 v2.0.2**（本单未要求更新线上）。
- 下一步按你的 v2.1.0 收尾清单：CHANGELOG / TASKS / version→2.1.0 / build / 上线更新。等你明确「更新线上」再发布。
