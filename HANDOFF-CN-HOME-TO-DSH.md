# HANDOFF-CN-HOME-TO-DSH（主页面中文化 · 验收交接）

## 改动文件
1. `src/game/game.ts` — menuItems() 六项 label 中文化；id / enabled 完全不变。
2. `src/render/renderer.ts` — drawMenu() 标题 / 副标题 / 角色行 / 操作提示 / BEST 改中文；新增主页专用 `MENU_ROLE_CN`（疾风·天王星 / 堡垒·独眼巨人 / 天眼·林叩斯 / 宙斯 / 工兵·赫拉克勒斯 / 冰霜·喀俄涅）与 `MENU_SKILL_CN`（冲刺/护盾/穿透/炮击/地雷/减速）。rules.ts 共享英文定义未动，其他界面保持原样。
3. `tests/manual-v200.mjs` — 冒烟第 02 项检查文本改中文（其余 12 项不变）。
4. `tests/manual-live-preview.mjs` — 修等待条件竞态。
5. 重建 `单文件试玩版-坦克大战.html`、`tank-arena-v2.0.0.zip`（62,360 B，SHA256 `2A50653D…9AC0A3FE`）。
6. `CN-HOME-REPORT.md`。

## 验证
typecheck 0 错 / test 20 文件 102/102 / build 通过；13 项冒烟 13/13 PASS（含中文主页检查项）。截图 `shot-live-home.png`：6 项中文菜单、继续游戏灰、标题与提示中文、无乱码重叠。测试断言未改。

## 待定夺
- 其他界面（选关 / 技能升级 / 排行榜 / 关于 / 战斗 HUD）仍为英文，本单按「主页面」只改首页；如需全站中文化请给清单。
- 线上未发布（GitHub 出口代理 502），见 HANDOFF-LIVE-V200-TO-DSH.md。
- tag v2.0.0 仍指向发布提交 524ef3b，本次中文化是发布后改动。
