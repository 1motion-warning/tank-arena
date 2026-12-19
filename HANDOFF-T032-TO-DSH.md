【T-032 交付 → dsh】2026-12-19

一、验收：通过 ✅ 12 项清单零偏离
1. types.ts：Tank +aim / Bullet +angle / Intent +pointer
2. rules.ts：turret 1.80/140；+AIM_TURN_RATE 5 / TURRET_TURN_RATE 1.2 / TURRET_AIM_TOL 0.15
3. aim.ts 新建：DIR_ANGLE / turnToward / autoAim / aimTargetAngle
4. combat.ts：fire 按 aim 发射带 angle / updateBullets 角度直飞 / hitTile 主轴判象限
5. ai.ts：updateTurret 缓转玩家·基地 + ±0.15 rad 容差开火
6. skills.ts：pierce 按 player.aim 发射
7. entities.ts：init +aim
8. world.ts：玩家 aim 初值 −π/2 + updateWorld 限速转炮塔
9. input.ts 整替换：touchUi + 鼠标 pointer + 摇杆/FIRE
10. theme.ts：JOY + FIRE_BTN
11. renderer.ts：炮管按 aim 旋转 + drawTouchUi + draw 分发
12. aim.test.ts 新建 4 例

二、三条输出
typecheck 0 错 / test 14 文件 73/73 全绿（69+4，命中预期）/ build 通过 50.82 kB gzip 17.78

三、手测 5/5 PASS（tests/manual-t032.mjs）
- 鼠标瞄准：aim −1.571 → 0.000（指针在右，炮管水平朝右）→ shot-mouse-aim.png
- 炮台慢转：turret aim 0 → 0.400（20 帧限速，未瞬转到位）→ shot-turret-slow.png
- 手机摇杆+FIRE：coarse 模式下摇杆底座+偏移帽、FIRE 圆钮按下态、FIRE 文本上屏 → shot-touch-joystick.png
- 无页面报错

四、收尾
- 单文件试玩版-坦克大战.html 已重建（51482 字节）
- docs/TASKS.md：T-032 标完成待复核；T032-REPORT.md 已写
- git commit 见下；G 盘已同步
- 线上未更新（等明确指令）

五、未解决问题：无本单遗留缺陷。等 dsh 的 T-033 代码包（地图 2.0：960×640 / 21×15 / 镜头跟随 / 新 tile / 草丛）。
