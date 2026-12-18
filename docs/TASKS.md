# Tank Arena — 任务卡

> 每张卡是一个独立交付单元。AI 只改「只允许改」列出的文件；跨模块需求提给调度人。
> 团队调整：Qoder 已移除。现由 **WorkBuddy（表现层 / 工程 / 关卡 UI）+ dsh（逻辑 / 测试 / AI / 道具）** 两人全权负责。

| 编号 | 任务 | 负责 | 只允许改 | 验收标准 | 状态 |
|---|---|---|---|---|---|
| T-001 | 迁移到 Vite + TS 工程（拆模块，types.ts 冻结） | WorkBuddy | 工程配置、src/* 文件拆分 | `npm run dev` 可跑，`tsc --noEmit` 通过 | ✅ 已完成 |
| T-002 | 碰撞与砖墙象限单元测试 | dsh | tests/collision.test.ts、level.test.ts | 覆盖：贴格、四象限破坏、钢墙、基地 | 待开始 |
| T-003 | 敌人 AI 升级：流场寻路 + 3 种类型 | dsh | src/game/systems/ai.ts、src/data/enemies.json | 敌人不再卡墙；能绕路攻基地 | 待开始 |
| T-004 | 3 关数据 + 关卡校验器 | WorkBuddy | src/data/levels/*、src/game/systems/level.ts | 3 关可通关，非法关卡报错 | ✅ 已完成 |
| T-005 | 菜单 / 暂停 / 结算 / 最高分存档 | WorkBuddy | src/ui/*、src/core/save.ts | 刷新页面后最高分还在 | 待开始 |
| T-006 | 换 Kenney 素材 + 高 DPI 缩放 + 音频 | WorkBuddy | src/render/*、src/audio/* | 整数倍缩放清晰，无拉伸模糊 | 待开始 |
| T-007 | 道具系统（护盾/双发/手雷） | dsh | src/game/systems/powerup.ts | 3 种道具可拾取且效果生效 | 待开始 |

## 任务卡模板（复制后填写即可）

```text
你是《Tank Arena》项目的实现工程师。
先读：docs/SPEC.md §3、docs/ARCH.md、src/types.ts。
任务：T-003 ×××（写目标）
只允许修改：src/game/systems/ai.ts、src/data/enemies.json
约束：TypeScript 严格模式；不引入新依赖；不改 types.ts。
验收：1) … 2) … 3) npm run typecheck && npm test 全绿
完成后输出：改动文件清单 + 3 行摘要 + 未解决问题。
```

## 推进顺序（Qoder 移除后重排）

| 阶段 | 内容 | 负责 |
|---|---|---|
| P0 | 本地跑原型确认能玩 → 迁移 Vite + TS | WorkBuddy ✅ |
| P1 | 3 关数据 + 关卡校验器 | WorkBuddy ✅ |
| P2 | 碰撞测试 + 敌人 AI 寻路 | dsh |
| P3 | 菜单 / 暂停 / 结算 / 存档 | WorkBuddy |
| P4 | 试玩第 1 版完整流程，记录 10 条「不舒服」 | 双方 |
| P5 | Kenney 素材 + 缩放 + 音频 | WorkBuddy |
| P6 | 道具系统（护盾 / 双发 / 手雷） | dsh |
| P7 | 修 bug + 跑 SPEC §6 验收清单 | 双方 |
| P8 | 部署 GitHub Pages / itch.io + README + 发布 | 双方 |
