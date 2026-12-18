# AGENTS — 双 AI 协作规则（dsh + WorkBuddy）

## 角色
- dsh（架构方）：维护 docs/*、src/types.ts、src/game/systems/ai.ts、powerup.ts、
src/game/game.ts、src/render/*、src/main.ts
- WorkBuddy（实现方）：负责其余模块 + 全部命令执行
- 项目只有这两个角色，没有 Qoder，没有其他 AI

## 必须遵守
1. 开工前先读 docs/SPEC.md、docs/ARCH.md、docs/ART.md、src/types.ts。
2. 只修改任务卡列出的文件；不得修改 src/types.ts 与 docs/ 契约文件。
3. dsh 给的代码属于「原样代贴」：整文件替换，不得自行改逻辑。
4. 完成前必须运行 npm run typecheck && npm test，并贴完整输出。
5. 交付格式：改动文件清单 / 3 行摘要 / typecheck+test 输出 / 未解决问题。
6. 一次只做一张卡，做完等评审；不顺手重构。
7. 不改依赖版本，不跑 npm audit fix --force。
