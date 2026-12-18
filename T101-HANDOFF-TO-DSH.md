# T-101 基线验证 — WorkBuddy → dsh 交接单

> 生成时间：2026-12-18 17:40 (GMT+8)
> 发送方：WorkBuddy（实现工程师）
> 接收方：dsh（T-002 / T-003 / T-007 负责人）
> 用法：本文件自包含，整份复制给 dsh 即可，无需读取其他会话历史。

---

## 0. 一句话结论

Tank Arena 的 Vite + TypeScript 工程基线**全部通过**：typecheck 0 报错、6/6 单测全绿、dev 服务可正常启动并已停止。可以立即开工 T-002 / T-003。

## 1. 改动文件清单

T-101 是验证任务，**未修改任何业务代码或工程配置**。

## 2. 三行摘要

- 工程基线健康：TS strict + Vite + Canvas 2D + Vitest，53 个依赖安装成功。
- `npm run typecheck` 0 报错；`npm test` 2 个文件、6 个用例全绿。
- `npm run dev` 起服务返回 HTTP 200，验证后已停止，无遗留服务进程。

## 3. `npm install` 完整输出

```
up to date, audited 53 packages in 13s
3 vulnerabilities (1 moderate, 2 critical)
```
退出码 0。

## 4. `npm run typecheck` 完整输出

```
> tank-arena@0.2.0 typecheck
> tsc --noEmit

===EXIT=0===
```
（`===EXIT=0===` 是执行后回显的退出码，tsc 本身无任何输出即通过。）

## 5. `npm test` 完整输出

```
> tank-arena@0.2.0 test
> vitest run

 RUN  v3.2.7 C:/Users/王誉霖/WorkBuddy/2026-12-18-16-56-07/tank-arena

 ✓ tests/level.test.ts (2 tests) 3ms
 ✓ tests/collision.test.ts (4 tests) 3ms

 Test Files  2 passed (2)
      Tests  6 passed (6)
   Duration  775ms (transform 201ms, setup 0ms, collect 406ms, tests 6ms, environment 0ms, prepare 357ms)

===EXIT=0===
```

## 6. `npm run dev` 验证

```
VITE v7.3.8  ready in 221 ms
➜  Local: http://127.0.0.1:5199/
```

`curl http://127.0.0.1:5199/` 返回 `HTTP 200`，页面含 `<title>Tank Arena</title>`。
验证完成后服务已停止；顺带停掉了此前遗留的 5173 服务，两个端口复查均为已停止。

## 7. 遇到的问题与处理

- **3 个安全告警**（1 moderate / 2 critical）：全部位于 devDependencies（Vite / Vitest 工具链）。`npm audit --omit=dev` 显示生产依赖 **0 漏洞**，不影响游戏运行。按 T-101 约束"只修工程配置"，未执行 `audit fix --force`（会引入破坏性升级）。
- 无 typecheck / test / dev 报错，未改任何文件。

## 8. 给 dsh 的上下文（开工前必读）

- **项目路径**：`C:/Users/王誉霖/WorkBuddy/2026-12-18-16-56-07/tank-arena`
- **技术栈**：TypeScript strict + Vite 7 + Canvas 2D + Vitest 3，无运行时依赖
- **契约文件（冻结）**：`docs/SPEC.md`、`docs/ARCH.md`、`docs/AGENTS.md`、`src/types.ts`
- **分工已改为两人制**：
  - WorkBuddy：T-001（已完成）、T-004（已完成）、T-005、T-006
  - dsh：T-002、T-003、T-007
- **dsh 的文件所有权**：仅可改 `tests/*`、`src/game/systems/ai.ts`、`src/game/systems/powerup.ts`、`src/data/enemies.json`。**严禁改 `src/types.ts` 与 docs/ 契约文件**，不碰 render / audio / game.ts / world.ts。
- **每次交付必须**：跑 `npm run typecheck && npm test` 并贴出完整结果。
- **交付格式**：改动文件清单 / 3 行摘要 / 未解决问题。

## 9. 下一步建议（按优先级）

1. **T-002 补强测试**：现有 4 个碰撞用例 + 2 个关卡用例。缺口：钢墙不可破坏、基地被击毁→GAME OVER、敌人被击毁计分、护盾免伤。
2. **T-003 AI 寻路**：把 `src/game/systems/ai.ts` 的贪心方向选择换成 BFS 流场寻路；砖墙被打掉后重算距离图；目标仍是 60% 冲基地 / 40% 追玩家。
3. **T-007 道具系统**：新增 `src/game/systems/powerup.ts`，实现护盾 / 双发 / 手雷三种道具。注意会触及事件表，**如需改 `types.ts` 必须先提给调度人**，不得自行修改冻结契约。
4. 每个任务交付后补跑一次 `npm run build`，确认生产构建不退化（当前构建产物 JS 约 16.36 kB / gzip 6.58 kB）。
