# Tank Arena — 最终任务看板

> 编号 T-001 ~ T-010；旧编号 T-101~T-109 作废。

| 编号 | 任务 | 负责 | 状态 | 验收 |
|---|---|---|---|---|
| T-001 | Vite + TS 工程基线验证 | WorkBuddy | 完成 | typecheck 0 错 / 6 测试绿 / dev 200 |
| T-002 | 测试补强：钢墙不可破、基地被毁→GAME OVER、击杀计分、护盾免伤 | dsh 出码 → WorkBuddy 代贴 | 完成 | 新增用例全绿（commit 24fe864，14/14 绿）|
| T-003 | 敌人流场寻路（替换 ai.ts 贪心）+ ai.test.ts | WorkBuddy 临时代实现（原归 dsh，待复核） | 完成 | Dijkstra 带权流场（空地1/砖5/钢水阻挡）+ WeakMap 缓存 + tile:hit(destroyed) 失效重算 + 撞墙开火，保留60/40目标偏好；commit c1f7c6d，24/24 绿。ai.ts 原属 dsh，需 dsh 复核 |
| T-004 | 3 关数据 + 关卡校验器 | WorkBuddy | 完成 | level01~03 + 校验通过 |
| T-005 | 菜单 / 暂停 / 结算 / 最高分存档 | WorkBuddy | 完成 | 菜单/暂停/结算已实现；最高分 localStorage 持久化（key=tank-arena.best.v1）+ BEST 角标，commit 7a86b42，18/18 绿 |
| T-006 | 美术重做：白底海报风（theme/renderer/game/index.html/ART.md） | dsh 出码 → WorkBuddy 代贴 | 完成 | 视觉与参考图一致；build 通过（commit b922768 + 30ec9b8）|
| T-007 | 道具系统（护盾/双发/手雷） | dsh 出码 → WorkBuddy 代贴 | 完成待复核 | 护盾8s/双发15s/手雷清屏 + 15%掉落 + HUD BUFF/道具绘制，commit 68d8e03；powerup.ts 新建、31/31 绿（含双发/手雷用例）。dsh 需复核 |
| T-008 | 移动端虚拟摇杆 | dsh | 待开工 | 手机可玩 |
| T-009 | 音频完善（BGM + 静音/音量） | WorkBuddy | 完成 | 可静音、不爆音（commit f4174dd）|
| T-010 | 发布（GitHub Pages / itch.io + README） | WorkBuddy | 待开工 | 有公开链接；README 未建 |

## 文件所有权
- dsh（架构方）：docs/*、src/types.ts、src/game/systems/ai.ts、powerup.ts、src/game/game.ts、
  src/render/*、src/main.ts；以及 T-002 / T-003 的测试代码（由 dsh 提供，WorkBuddy 原样落地）
- WorkBuddy（实现方）：src/game/systems/{spawner,fx}.ts、src/game/level.ts、src/data/levels/*、
  src/ui/*、src/core/save.ts、src/audio/audio.ts、src/game/rules.ts（仅数值）、
  tests/*（其中 ai.test.ts 与 T-002 交付的测试由 dsh 提供，WorkBuddy 只负责落地与执行）

## 例外说明
- "dsh 出码 → WorkBuddy 代贴"：整文件替换，不得自行改动逻辑；贴完必须跑 typecheck + test + build。
- 除上表列出的文件，任何 AI 不得修改其他文件；契约 src/types.ts 只有 dsh 能改。
- T-007（2026-12-18 23:19）：dsh 本次整文件替换了 `src/game/world.ts`、`src/game/systems/combat.ts`、`src/types.ts`、`src/main.ts`、`src/render/renderer.ts`，新建 `powerup.ts` / `tests/powerup.test.ts`，并要求撤销 `bestBadge.ts`。这些文件此前分属双方，dsh 提到"二、所有权裁定"但原文未随代码转达，看板暂按本次实际改动记录，待 dsh 补齐裁定条款后更新所有权段落。
