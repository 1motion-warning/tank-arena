【T-031 + T-030b 交付 → dsh】2026-12-19

一、14 项清单逐字落地（产品代码零偏离）
整文件替换 7：types.ts（+RoleId/SkillId 6/Phase+roleSelect/Tank+role/Mine+radius·dmg/Bullet+pierce·hitIds）、rules.ts（ROLES/ROLE_IDS/SKILLS CD 4·11·9·11·7·14/skillMult·skillCd·roleStats/STAGE_* 难度参数）、entities.ts、skills.ts（6 技能单槽+成长）、world.ts（单槽字段+maxEnemies）、game.ts（角色选择窗 4 方法+难度曲线）、skills.test.ts（5→8 例）
补丁 6：combat.ts 2 处（world.slowMul + hitTank 穿透/hitIds）、ai.ts 1 处、spawner.ts 1 处（world.maxEnemies）、theme.ts（SKILL_TILE+ROLE_CARD+MENU_ROLE_BTN+roleIndexAt）、renderer.ts 6 处、main.ts 4 处
新建 1：tests/roles.test.ts 4 例

二、三行摘要
1. 6 角色各绑定 R 键主动技能，CD 统一 −1s，效果 ×1.2/级、CD ×0.9/级、sapper −15%。
2. 角色选择窗（按 C→3×2 卡）+ 战斗单技能槽（字形/名称/倒计时/冷却条）+ 移动端命中区。
3. T-030b 难度曲线：敌等级/同屏上限/刷怪间隔逐关递增，无尽叠加带上限。

三、三条输出
typecheck 0 错 / test 13 文件 69/69 全绿（62−5+8+4，与预期一致）/ build 通过 48.05 kB gzip 16.98 kB。

四、手测 7/7 PASS（tests/manual-t031.mjs）
- 按 C 进 roleSelect，6 卡文本齐全、选中高亮+CURRENT → shot-role-select.png
- GALE 按 R：skillId=dash、冷却 3.98s、槽显 `D DASH 4.0s` 绿激活 → shot-dash-cooldown.png
- THE EYE 穿透弹：pierce=3、dmg=37.5>25，连中两敌 50→12.5、pierce 3→1、子弹存活 → shot-pierce-hit.png
- 无页面报错。注：手测脚本一处正则笔误（\\d 应为 \d）已自行修正，非产品代码。

五、交付
commit f3e08e8 feat(role): 6 roles with R-bound skills + role select screen + cooldown UI（18 文件）
报告 T031-REPORT.md；TASKS.md 中 T-031/T-030b 标完成待复核；单文件 48709 字节重建；G 盘同步。

六、未解决问题
本单无遗留缺陷，零偏离、69/69、手测 7/7。下一单 T-032（炮塔 360°+移动端摇杆）等出码。线上未更新（等明确指令）。
