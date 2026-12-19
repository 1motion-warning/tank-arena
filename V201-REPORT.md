# v2.0.1 落地报告（技能 8 级 + 玩家六角色造型）

## 改动文件
- `src/game/rules.ts`：`SKILL_LV_MAX` 5→8；`SKILL_UPGRADE_COST` → `[360,900,2100,4500,7200,11500,18000]`
- `src/render/theme.ts`：import 补 `RoleId`；追加 `ROLE_ACCENT`（六角色炮塔中心点缀色）
- `src/render/renderer.ts`：import `ROLE_ACCENT` / `SKILL_LV_MAX`；`drawUpgrade` 三处 5→`SKILL_LV_MAX`、等级格 8 个间距 20；`drawTank` 整方法替换（玩家六角色造型，敌人保持统一）
- `tests/economy.test.ts`：技能升级用例换成 8 级 7 档版
- `docs/CHANGELOG.md`：顶部新增 v2.0.1 段
- `docs/TASKS.md`：新增 v2.0.1 完成行
- `tests/manual-v201.mjs`：新建手测脚本
- 另（dsh 文档任务，已单独提交 `0c8477b`）：新建 `docs/ART-ROLES.md`，`docs/ART.md` 末尾加索引行

## 3 行摘要
1. 技能等级上限 5→8，7 档花费与 UPGRADE 屏等级格同步；Lv8 显示 MAX。
2. 玩家六角色坦克按 `t.role` 分支绘制：梭形/八边重甲/单眼/闪电/工程车/六边雪花，炮塔中心用 `ROLE_ACCENT` 点缀；敌人造型未改。
3. 三条验证全绿，7 张截图正常；另附 1 张回归截图确认敌人、护盾环、血条、名字、炮塔瞄准未受影响。

## 三条输出
- typecheck：0 错
- test：20 文件 102/102 全绿
- build：通过，34 modules，73.03 kB / gzip 24.27 kB

## 截图
- `shot-role-gale.png` / `shot-role-bastion.png` / `shot-role-eye.png` / `shot-role-zeus.png` / `shot-role-sapper.png` / `shot-role-froze.png`
- `shot-role-lineup.png`：六角色放大对照
- `shot-upgrade-lv8.png`：GALE Lv7 显示 18000，其余 Lv8 MAX，MEDAL 05000
- `shot-v201-regression.png`：敌人 3 辆、玩家半血 50/100、护盾 2s、aim=0.7，无报错

## drawTank diff（按 dsh 要求贴回，未自行删改）
现有版本有、v2.0.1 新版缺失的视觉元素，已全部保留：
1. 血条「血不满才画」、位于车体下方、24×3、无白底墨框 —— 新版改为活着就画、车体上方 32×4 带框；本版保留原有。
2. 护盾环为虚线 `setLineDash([3,3])`、半径 `half + STYLE.nameGap`、墨黑 —— 新版实线 `TANK_COLORS.fast`、半径 `half+5`；本版保留虚线。
3. 头顶名字左右收边 clamp + 顶部空间不足改画下方 —— 新版无 clamp/fallback；本版保留。另新版 `ctx.font = STYLE.nameFont` 赋数字（非法 CSS font），本版保留现有 `600 ${STYLE.nameFont}px ${FONT}`。
4. 敌人车身圆角为 `STYLE.bodyRadius`(5) —— 新版写死 4；本版保留 5，确保敌人造型完全不变。
5. 受击闪白 / LV 文本：现有 `drawTank` 中没有，无需保留。

## 未解决
- 线上未更新（GitHub 出口代理 502，未 push）。
- `package.json` version 仍 2.0.0、`tank-arena-v2.0.0.zip` 未重打（dsh 清单未要求 v2.0.1 打包）。
- 参考图尚未到；收到后按 `docs/ART-ROLES.md` 逐项核对 T-012 收口。
