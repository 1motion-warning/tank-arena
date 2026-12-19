# T-032（炮塔 360° + 移动端模拟摇杆）交付报告

日期：2026-12-19 · 按 dsh 出码原样落地 · 未改清单外产品代码

## 1. 改动文件清单（12 项 + 单文件重建）

| # | 文件 | 改动 |
|---|---|---|
| 1 | src/types.ts | 3 处：Tank +`aim?`；Bullet +`angle?`；Intent +`pointer?` |
| 2 | src/game/rules.ts | 2 处：turret 射速 1.40→1.80、弹速 150→140；末尾加 AIM_TURN_RATE=5 / TURRET_TURN_RATE=1.2 / TURRET_AIM_TOL=0.15 |
| 3 | src/game/systems/aim.ts | 新建：DIR_ANGLE / turnToward（最短路径限速转向）/ autoAim（最近敌人）/ aimTargetAngle（鼠标 > 自动瞄准 > 移动方向） |
| 4 | src/game/systems/combat.ts | 3 处：import +Dir；fire 整函数（玩家/炮台按 aim 发射，带 angle，主轴定 dir）；updateBullets 用 angle 的 cos/sin 直飞；hitTile 砖块按 angle 主轴判象限 |
| 5 | src/game/systems/ai.ts | 2 处：import +TURRET_AIM_TOL/TURRET_TURN_RATE + turnToward；updateTurret 整函数（原地缓转玩家/基地，±0.15 rad 容差才开火） |
| 6 | src/game/systems/skills.ts | 2 处：import +Dir + DIR_ANGLE；pierce 分支按 player.aim 发射并带 angle |
| 7 | src/game/entities.ts | 2 处：makeTank init +`aim?`；返回 Tank 带 aim |
| 8 | src/game/world.ts | 3 处：import +AIM_TURN_RATE + aim/turnToward；createWorld 玩家 aim 初值 −π/2；updateWorld 玩家块 shield 之后按 aimTargetAngle 限速转炮塔 |
| 9 | src/core/input.ts | 整文件替换：+touchUi 状态；鼠标移动记录 pointer；左半屏摇杆（anchor/knob 偏移）、右半屏 FIRE；blur/leave 清理；intent 带 pointer |
| 10 | src/render/theme.ts | 末尾加 JOY（左下摇杆 cx96/cy416/r48）+ FIRE_BTN（右下 cx392/cy420/r30） |
| 11 | src/render/renderer.ts | 4 处：import +FIRE_BTN/JOY + touchUi；draw 中 playing+coarse 调 drawTouchUi；drawTank 炮管按 aim 旋转（aimed 分支）；新增 drawTouchUi（半透明摇杆底座+帽 + FIRE 圆钮） |
| 12 | tests/aim.test.ts | 新建 4 例：turnToward 最短路径限速 / autoAim 最近敌人 / 玩家按 aim 斜向发射 / updateWorld 限速转炮塔 |
| — | 试玩版-坦克大战.html | 基于本轮 dist 重建（51482 字节，双击即玩） |

额外新增手测脚本 tests/manual-t032.mjs（不属于 dsh 清单，未改产品代码）。

## 2. 三行摘要

1. 玩家与炮台敌人获得独立炮管角度 `aim`：玩家 5 rad/s 限速转向（鼠标指针 > 自动瞄准最近敌人 > 移动方向），子弹带 `angle` 直飞、砖墙按主轴判象限，穿透弹同样按 aim 发射。
2. 敌方炮台 TURRET 改为原地缓慢转向玩家/基地（1.2 rad/s），对准 ±0.15 rad 才开火，射速 1.40→1.80、弹速 150→140，压制力下调。
3. 移动端新增左下半透明虚拟摇杆（拖动时底座跟随触点、帽偏移）与右下 FIRE 按钮，touchUi 状态供渲染层绘制，按住 FIRE 连发。

## 3. 三条输出

- **typecheck**：0 错。
- **test**：**14 文件 73/73 全绿**（69 + 4，与 dsh 预期完全一致；vitest 3.2.7，1.03s）。
- **build**：通过，32 modules，dist/assets/index-DJIXkmnH.js 50.82 kB / gzip 17.78 kB。

## 4. 手测（tests/manual-t032.mjs，5/5 PASS，三张截图）

- 鼠标瞄准：指针置于玩家右侧，炮塔从 −π/2 限速转到 0.000（水平朝右），炮管斜向角度渲染正常 → `shot-mouse-aim.png`。
- 炮台慢转：TURRET 初始 aim=0，20 帧后仅转到 0.400 rad（限速 1.2 rad/s，未瞬转到位），炮管斜向可见 → `shot-turret-slow.png`。
- 手机摇杆 + FIRE：模拟 coarse pointer，左下出现半透明摇杆底座与偏移摇杆帽、右下 FIRE 圆钮（按下态），面板显示 PAUSE 与技能槽，FIRE 文本上屏，不遮挡关键信息 → `shot-touch-joystick.png`。
- 无页面报错。

## 5. 未解决问题

- **本单无遗留缺陷**，73/73 全绿、手测 5/5，产品代码按 dsh 清单逐字落地，零偏离。
- 下一单：**T-033**（地图 2.0：960×640 / 21×15 / 镜头跟随 / 新 tile / 草丛），等 dsh 出码。
- 排期 T-038 的三项（金币击杀当场入账、技能等级上限花费、难度曲线表）不受本单影响；难度曲线表已由 T-030b 落地。
- **线上未更新**：按约定只在用户明确说"更新线上"时发布，本次未发布。
