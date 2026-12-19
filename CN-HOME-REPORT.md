# 主页面中文化报告（2026-12-19）

## 改动范围（仅主页，其他界面不动）
- `src/game/game.ts` — `menuItems()` 六项 label 改中文：继续游戏（无存档 / 第 NN 关）、单人模式·选择关卡、技能升级、双人同屏·2 人、排行榜、关于。
- `src/render/renderer.ts` — `drawMenu()` 标题「坦克大战」+ 副标题「2D 坦克大战 · Canvas 版」、角色行「角色 疾风·天王星 R 冲刺」、底部提示「↑↓ 选择 · Enter 确认 · C 换角色 · Esc 返回」、「最高分 00000」；新增主页专用中文映射 `MENU_ROLE_CN` / `MENU_SKILL_CN`（六个角色与六个技能名），不修改 rules.ts 的共享定义。
- `tests/manual-v200.mjs` — 第 02 项冒烟检查改为中文文本（其余 12 项不变）。
- `tests/manual-live-preview.mjs` — 修等待条件 `!!window.__game` 消除偶发竞态；重新生成两张预览截图。

测试断言未改：不改 `tests/menu.test.ts` 等任何断言。

## 验证
- typecheck 0 错；test 20 文件 102/102 全绿；build 通过（34 modules，70.03 kB / gzip 23.57 kB）。
- 13 项冒烟复跑 **13/13 PASS**（含中文主页检查项）。
- `shot-live-home.png`：6 项中文菜单、继续游戏灰、标题与提示中文、无乱码/重叠/溢出。
- `shot-live-mobile.png`：摇杆 + FIRE + 技能槽正常。

## 交付物同步
- 重建单文件试玩版 `单文件试玩版-坦克大战.html`（含中文首页）。
- 重建 `tank-arena-v2.0.0.zip`：62,360 B，SHA256 `2A50653D6A8D31E13256112A8A28C479D8D4919A3ACC2F45D9B398EA9AC0A3FE`（旧版 F0238D… 已作废，包内 dist 与单文件均为中文首页）。

## 未解决
- 线上仍未发布：GitHub 出口代理 502 硬阻塞，见 `HANDOFF-LIVE-V200-TO-DSH.md`。
- 本地 tag `v2.0.0` 仍指向 524ef3b（发布提交）；本次中文化为发布后改动，未移动 tag、未 push。
