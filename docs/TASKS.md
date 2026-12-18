# Tank Arena — 最终任务看板

> 任务编号采用 T-001 ~ T-010，与 WorkBuddy 上下文对齐。旧编号 T-101~T-109 作废。

| 编号 | 任务 | 负责 | 状态 | 验收 |
|---|---|---|---|---|
| T-001 | Vite + TS 工程基线验证 | WorkBuddy | ✅ 完成 | typecheck 0 错 / 6 测试绿 / dev 200 |
| T-002 | 测试补强：钢墙不可破、基地被毁→GAME OVER、击杀计分、护盾免伤 | dsh 出码 → WorkBuddy 代贴 | 待开工 | 新增用例全绿 |
| T-003 | 敌人流场寻路（替换 ai.ts 贪心）+ ai.test.ts | dsh 出码 → WorkBuddy 代贴 | 待开工 | 绕 L 形砖墙到基地；墙破后重算 |
| T-004 | 3 关数据 + 关卡校验器 | WorkBuddy | ✅ 完成 | 校验通过、可通关 |
| T-005 | 菜单 / 暂停 / 结算 / 最高分存档 | WorkBuddy | 待开工 | 刷新后最高分仍在 |
| T-006 | 美术重做：白底海报风（theme/renderer/game/index.html/ART.md） | dsh 出码 → WorkBuddy 代贴 | 🔄 进行中 | 视觉与参考图一致；build 通过 |
| T-007 | 道具系统（护盾/双发/手雷） | dsh 出码 → WorkBuddy 代贴 | 待开工 | 3 种道具生效 + HUD 提示 |
| T-008 | 移动端虚拟摇杆 | dsh | 待开工 | 手机可玩 |
| T-009 | 音频完善（BGM + 静音/音量） | WorkBuddy | 待开工 | 可静音、不爆音 |
| T-010 | 发布（GitHub Pages / itch.io + README） | WorkBuddy | 待开工 | 有公开链接 |

## 文件所有权

- **dsh（架构方）**：`docs/*`、`src/types.ts`、`src/game/systems/ai.ts`、`powerup.ts`、`src/game/game.ts`、`src/render/*`、`src/main.ts`
- **WorkBuddy（实现方）**：`src/game/systems/{spawner,fx}.ts`、`src/game/level.ts`、`src/data/levels/*`、`src/ui/*`、`src/core/save.ts`、`src/audio/audio.ts`、`src/game/rules.ts`（仅数值）、`tests/*`（ai.test.ts 除外）
