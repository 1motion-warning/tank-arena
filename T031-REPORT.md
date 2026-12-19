# T-031（6 角色 + R 技能 + 角色选择窗 + 冷却环）+ T-030b（难度曲线）交付报告

日期：2026-12-19 · 按 dsh 出码原样落地 · 未改清单外产品代码

## 1. 改动文件清单（14 项 + 单文件重建）

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | 整文件替换：+RoleId；SkillId 扩 6 个；Phase +roleSelect；Tank +role；Mine +radius/dmg；Bullet +pierce/hitIds |
| 2 | src/game/rules.ts | 整文件替换：ROLES(6)/ROLE_IDS/SKILLS(CD 4·11·9·11·7·14+glyph)/SKILL_LV_MAX/skillMult/skillCd/roleStats；技能常量 DASH_DMG/SKILL_SHIELD_TIME/PIERCE_*/SLOW_AMOUNT/SLOW_MAX_AMOUNT；难度 STAGE_MAX_ENEMIES·STAGE_SPAWN_BASE·STAGE_SPAWN_STEP |
| 3 | src/game/entities.ts | 整文件替换：makeTank init 加 `role?`，返回 Tank 带 role |
| 4 | src/game/systems/skills.ts | 整文件替换：useSkill(world) 单槽 + 6 技能（DASH/SHIELD/PIERCE/ARTILLERY/MINE/SLOW）+ 百分比成长 + 冲刺撞击 + 地雷半径伤害 |
| 5 | src/game/systems/combat.ts | 2 处：import 删 SLOW_MUL；减速用 world.slowMul；hitTank 整函数替换支持 pierce 穿透 + hitIds 去重 |
| 6 | src/game/systems/ai.ts | import 删 SLOW_MUL；两处 tryMove 改 `dt * world.slowMul` |
| 7 | src/game/systems/spawner.ts | `MAX_ENEMIES_ON_SCREEN` → `world.maxEnemies` |
| 8 | src/game/world.ts | 整文件替换：World 改单槽字段（role/skillId/skillLv/skillCd:number/slowMul/pendingSkill:boolean/maxEnemies）；createWorld 第4参 role + roleStats 建玩家 |
| 9 | src/game/game.ts | 整文件替换：+role/roleCursor；角色选择窗 4 方法；requestSkill() 无参；loadLevel 落 T-030b 难度曲线（enemyLevel/spawnInterval/maxEnemies/enemySpeedMul）；confirm 分发 roleSelect |
| 10 | src/render/theme.ts | SKILL_TILES(4格) → SKILL_TILE(单槽) + ROLE_CARD + MENU_ROLE_BTN + roleIndexAt |
| 11 | src/render/renderer.ts | 6 处：import；draw roleSelect 分发；drawMenu 整替换（角色行列/双列 CONTROLS·ROLE/v2.0）；新增 drawRoleSelect（3×2 卡）；drawSkills 整替换（单槽+冷却条）；drawPanel CONTROLS 6 行 |
| 12 | src/main.ts | 4 处：import；uiHitTest 单槽；键位 R/C/ESC/←→；pointerdown 整段（菜单角色行 + 角色卡点击） |
| 13 | tests/skills.test.ts | 整文件替换 5→8 例（6 技能 + 成长公式） |
| 14 | tests/roles.test.ts | 新建 4 例（6 角色/CD 统一 −1s/被动/sapper 冷却） |
| — | 试玩版-坦克大战.html | 基于修复后 dist 重建（48709 字节，双击即玩） |

额外新增手测脚本 tests/manual-t031.mjs（不属于 dsh 清单，未改产品代码）。

## 2. 三行摘要

1. 6 角色（GALE/BASTION/THE EYE/ZEUS/SAPPER/FROZE）各绑定一个 R 键主动技能，冷却统一 −1s（4/11/9/11/7/14），技能效果随等级 ×1.2/级、冷却 ×0.9/级，sapper 冷却 −15%。
2. 新增角色选择窗（菜单按 C → 3×2 卡片、←→ 移动、Enter 确认、ESC 返回）+ 战斗内单技能槽（字形/名称/倒计时/冷却进度条）+ 移动端角色行与技能格点击。
3. T-030b 难度曲线落地：关卡敌等级/同屏上限/刷怪间隔按 STAGE_MAX_ENEMIES 与 STAGE_SPAWN_* 逐关递增，无尽叠加轮次加成并有上限。

## 3. 三条输出

- **typecheck**：0 错。
- **test**：**13 文件 69/69 全绿**（62 − 5 + 8 + 4，与 dsh 预期完全一致；vitest 3.2.7，1.02s）。
- **build**：通过，31 modules，dist/assets/index-DkX-UPdf.js 48.05 kB / gzip 16.98 kB。

## 4. 手测（tests/manual-t031.mjs，7/7 PASS，三张截图）

- 菜单按 C → 进入 roleSelect，6 张卡文本 GALE/BASTION/THE EYE/ZEUS/SAPPER/FROZE 齐全，选中卡高亮 + CURRENT 标记 → `shot-role-select.png`。
- 选 GALE 开局按 R → `skillId=dash`、进入冷却 3.98s、dashTimer 生效；技能槽渲染 `D DASH 4.0s` + 绿色激活态 → `shot-dash-cooldown.png`。
- 选 THE EYE 发穿透弹 → pierce=3、dmg=37.5（高于普通 25），连续命中两辆 NORMAL（50→12.5，pierce 3→1，子弹仍存活）→ `shot-pierce-hit.png`。
- 控制台无页面报错。
- 手测脚本自身一处正则笔误（`\\d` 应为 `\d`）已修正后 7/7，非产品代码问题。

## 5. 未解决问题

- **本单无遗留缺陷**，69/69 全绿、手测 7/7，产品代码按 dsh 清单逐字落地，零偏离。
- 下一单：**T-032**（炮塔 360°：炮塔独立角度 + 转速上限 + 射速下调 + 移动端模拟摇杆），等 dsh 出码。
- 已确认但排期 T-038 的三项：金币击杀当场入账、技能等级上限 5 级花费 50/100/150/200、难度曲线表——难度曲线表已由 T-030b 落地，其余待 T-038。
- **线上未更新**：按约定只在用户明确说"更新线上"时发布，本次未发布。
