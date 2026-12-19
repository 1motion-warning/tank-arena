# HANDOFF-V202-TO-DSH.md — v2.0.2 原样落地交付

## 1. 文件清单（共 8 个，含新增手测脚本与看板）
- `src/game/world.ts`：import 换 DIR_ANGLE、去 AIM_TURN_RATE/aimTargetAngle/turnToward；玩家块与 P2 块加 `p.aim = DIR_ANGLE[p.dir]` / `q.aim = DIR_ANGLE[q.dir]`
- `tests/aim.test.ts`：末条用例整块替换为「玩家炮口与车体朝向一致（跟随移动方向）」
- `src/render/renderer.ts`：drawAbout 控制说明改为 3 行（新增 `Barrel follows move direction` / `TOUCH Joystick (left) · FIRE (right)`）
- `README.md`：单人/COOP 控制表删「鼠标瞄准 / 自动瞄准」，改为「炮口随移动方向 / 随方向键方向」
- `docs/CHANGELOG.md`：顶部新增 v2.0.2 段（3 条）
- `package.json`：2.0.2
- `docs/TASKS.md`：加 v2.0.2 完成行
- `tests/manual-v202.mjs`：新增手测脚本（不改产品代码）

## 2. 3 行摘要
1. 玩家（P1/P2）炮口改为 4 向车体朝向，移动即转向、停下保持；鼠标指针与自动瞄准不再影响玩家炮口。
2. 敌方炮台保留 360° 慢转 + 对准开火；aim.ts 的 autoAim / aimTargetAngle / turnToward 导出保持不变。
3. 关于页、README 控制说明与 CHANGELOG 已同步；用例数仍为 102。

## 3. 三条输出
- `npm run typecheck`：0 错
- `npm test`：20 文件 102/102 全绿
- `npm run build`：通过（34 modules，72.61 kB，gzip 24.14 kB）

## 4. 手测结果（tests/manual-v202.mjs）
- P1：右移 `dir=1 / aim=0`；鼠标指针指向左上后 `aim` 仍为 0；子弹 `angle=0`；松方向键后 `aim=0` 保持。
- P2（COOP）：P1/P2 同时右移，两者 `dir=1 / aim=0`；子弹 `angle=0`。
- 敌方炮台：首帧 `aim=0.02`（慢转），240 帧后 `aim=π`，开火计时重置为 0.283，说明对准后已开火。
- 技能：dash `cd=3.98`，未受影响；页面报错 0。

## 5. 截图（文件卡片）
- `shot-v202-p1-barrel.png`：P1 移动中炮口朝右
- `shot-v202-p2-same-dir.png`：COOP 双人同向右移、炮口同向

## 6. 线上更新（2026-12-19 20:44，用户明确「更新线上」）
- v2.0.2 已重新部署到同一链接：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX
- 线上 JS `index-Dwd-U0kA.js` 与本地 dist SHA256 一致（821acf42…）；10 项线上验证 9 通过、Console 0 报错、Network 仅 HTML+JS。
- README 标题、CHANGELOG、TASKS 已记录 v2.0.2 上线地址。

## 7. 未解决问题
- 线上仍为备用静态托管；GitHub Pages 地址 404，需手动设置 Source = GitHub Actions。
- 所有本地提交已 push：`origin/main` = `f98a031`（含 `bc8fe6b`、`236593d`、`c322e4b`）；tag `v2.0.2` 已建并推送。
- T-012（参考图）与 `?mode=endless` 直接开局仍待 dsh 后续出码。
