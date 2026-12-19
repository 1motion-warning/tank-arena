# T-016 技能系统（冲刺 / 地雷 / 炮击 / 减速）交付报告

> dsh 出码 → WorkBuddy 原样落地。日期 2026-12-19。

## 一、文件清单（dsh 清单 11 项全部落地，零偏离）

| # | 文件 | 改动 |
|---|---|---|
| 1 | `src/types.ts` | 追加 `SkillId` 联合类型 + `Mine` 接口 |
| 2 | `src/game/rules.ts` | import `SkillId`；末尾追加 SKILL_IDS / SKILLS / DASH_TIME / DASH_SPEED_MUL / MINE_TTL / MINE_RADIUS / ARTILLERY_SHOTS / SLOW_TIME / SLOW_MUL |
| 3 | `src/game/systems/skills.ts` | **新建**：`useSkill()` / `updateSkills()` |
| 4 | `src/game/world.ts` | **整文件替换**：World 加 mines / skillCd / dashTimer / slowTimer / pendingSkill；createWorld 初始化；updateWorld 消费 pendingSkill + 冲刺速度 |
| 5 | `src/game/game.ts` | import `SkillId`；`togglePause()` 后新增 `requestSkill()` |
| 6 | `src/game/systems/combat.ts` | import `SLOW_MUL`；`updateBullets` 敌弹减速缩放 |
| 7 | `src/game/systems/ai.ts` | import `SLOW_MUL`；两处 `tryMove`（updateEnemy / updateBomber）用 `dt * SLOW_MUL` |
| 8 | `src/render/theme.ts` | import `SkillId`；末尾追加 `SKILL_TILES` |
| 9 | `src/render/renderer.ts` | 5 处：import / 地雷绘制 / by=384 + drawSkills 调用 / drawSkills 方法 / 菜单行加 `1-4 SKILLS` |
| 10 | `src/main.ts` | 4 处：import / uiHitTest / 键 1-4 / pointerdown 技能格 |
| 11 | `tests/skills.test.ts` | **新建**：5 例 |

配套（dsh 允许）：`tests/manual-skills.mjs` 手测脚本；`试玩版-坦克大战.html` 重生成（含技能代码）。

## 二、3 行摘要

1. 四技能全部落地：冲刺 3 倍速 0.25s / 地雷 5s 存活 2 格半径群伤 / 炮击随机 3 敌各扣 1 血 / 减速敌移动与敌弹 4s 半速，冷却 5/8/12/15s。
2. 输入双通道：键盘 `1-4` 写 `pendingSkill` 下一帧消费；触屏点面板底部 4 个技能格触发，`uiHitTest` 守卫不误开火。
3. 面板底部 4 技能格显示冷却数字、生效变绿；地雷在战场画黑点+红圈；菜单加 `1-4 SKILLS` 提示。

## 三、三条输出（验证）

```
npm run typecheck  →  0 错
npm test           →  Test Files 11 passed (11) / Tests 57 passed (57)
npm run build       →  ✓ built in 518ms（dist/assets/index-eEcP7Sv8.js 39.58 kB）
```

## 四、手测（tests/manual-skills.mjs，9/9 PASS）

- 键盘 1 冲刺：cd=5、dashTimer>0 ✓
- 键盘 2 放雷：cd=8、mines=1 ✓；冷却中再按 2 无效（地雷数不增加）✓
- 键盘 4 减速：cd=15、slowTimer>0 ✓
- 键盘 3 炮击：cd=12、4 个 heavy 敌人中 3 个掉血 ✓
- 地雷爆炸：敌人踩上即爆、半径内击杀、地雷消失 ✓
- 面板绘制冷却数字（5/8/12/15）✓
- 触屏点技能格：`pendingSkill='dash'` → cd 生效 ✓
- 无页面报错 ✓

截图：`shot-skills-cooldown.png`（4 技能格冷却数字 + 编号）、`shot-skills-buff-mine.png`（地雷 + DASH/SLOW 生效变绿）。

## 五、未解决问题

无。dsh 清单 11 项全部原样落地，三条验证全绿，手测 9/9 通过，截图视觉正常。

备注：`试玩版-坦克大战.html` 为 T-015 遗留的未提交重生成产物，本次一并重生成（含技能代码、0 外部引用）并纳入同一提交，以清空工作区。

## 六、下一步

T-016 通过后只剩 T-018（菜单/结算页改版），然后 v1.2 收尾打 tag。T-012 仍等搭档第一张参考图。
