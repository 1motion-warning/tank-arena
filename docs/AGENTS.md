# 通用规则

所有 AI（WorkBuddy / dsh）必须遵守：

1. 先读 `docs/SPEC.md`、`docs/ARCH.md`、`src/types.ts` 再动手。
2. 只改任务卡列出的文件；跨模块需求提给调度人。
3. 严禁改 `src/types.ts`、`docs/` 下的契约文件（由架构负责人维护）。
4. 不新增依赖，不写未在契约里的全局状态。
5. 每次提交必须跑 `npm run typecheck` 和 `npm test`，贴出结果。
6. 交付格式：改动文件清单 / 3 行摘要 / 未解决问题。
7. 不要「顺手重构」别人模块的代码。
