# T-018 菜单 / 结算页改版（纸面卡片风格）交付报告

> dsh 出码 → WorkBuddy 原样落地。日期 2026-12-19。纯渲染改动，不改任何逻辑。

## 一、文件清单

| 文件 | 改动 |
|---|---|
| `src/render/renderer.ts` | rules import 加 `SKILL_IDS, SKILLS`；整方法替换 `drawMenu`、`drawOverlay` |

配套（dsh 允许）：`tests/manual-ui.mjs` 手测截图脚本。

**未改其他文件**：dsh 清单第 2 条严格遵循。

## 二、3 行摘要

1. 菜单页重构为海报式两栏：顶栏小字+分隔线、52px 大标题、开始框、左 CONTROLS 右 SKILLS（含 4 技能名+冷却秒数）、底部 BEST+v1.2 版本。
2. 结算/暂停/过关遮罩改为居中白纸卡片（420×320 黑框）：标题+分隔线+STAGE/SCORE/KILLS(六类)/TIME/BEST 五行数据+底部提示。
3. 触屏提示文案全部切 `TAP TO …`（TAP TO START/RESUME/FOR NEXT STAGE/RESTART），桌面保持 `PRESS …`；endless 时 STAGE 行显示 `WAVE n`。

## 三、三条输出（验证）

```
npm run typecheck  →  0 错
npm test           →  Test Files 11 passed (11) / Tests 57 passed (57)
npm run build       →  ✓ built in 503ms（dist/assets/index-C0xkrf-m.js 41.38 kB）
```

## 四、5 张截图

| 截图 | 内容 |
|---|---|
| `shot-menu-campaign.png` | 菜单（campaign）：完整两栏布局，无重叠超框 |
| `shot-menu-daily.png` | 菜单 daily：`DAILY CHALLENGE  20261219` 徽标正常 |
| `shot-paused.png` | PAUSED 卡片：五行数据 + `PRESS P TO RESUME` |
| `shot-stage-clear.png` | STAGE CLEAR 卡片：KILLS 六类 `N1 F2 H3 T4 S5 B6` |
| `shot-game-over.png` | GAME OVER 卡片（endless）：STAGE 行 `WAVE 7`、KILLS `N7 F8 H9 T1 S2 B3` |

## 五、手测（tests/manual-ui.mjs，11/11 PASS）

桌面 `PRESS ENTER TO START` / SKILLS 列 / daily 徽标 / `PRESS P TO RESUME` / STAGE CLEAR 标题 / KILLS 六类 / GAME OVER 标题 / endless `WAVE 7` / 触屏 `TAP TO START` / 触屏 `TAP TO RESUME` / 无报错。

## 六、未解决问题

无。截图未发现字号偏小或行距挤；菜单/卡片坐标是 dsh 硬编码的，参考图到位后在 T-012 用 STYLE 数字微调（dsh 已说明必要时把字号也收进 STYLE）。
