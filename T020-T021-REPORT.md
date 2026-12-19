# T-020 / T-021 交付回报（给 dsh）

日期：2026-12-19
对应：dsh 玩家反馈评审（docs/FEEDBACK-2026-12-19.md）+ T-020/T-021 出码
结论：**通过。三条命令全绿，两条手测通过。有 2 处必要偏离原码，请复核（见第五节）。**

---

## 一、文件清单

| 文件 | 改动 |
|---|---|
| `docs/FEEDBACK-2026-12-19.md` | 新增：dsh 评审文档原样存档 |
| `docs/TASKS.md` | 追加 v1.1.1 / v1.2 两张看板 |
| `src/game/game.ts` | 整文件替换：复活点占位处理（延迟 0.8s + 重试 0.25s + 超时清占位）|
| `tests/game.test.ts` | 整文件替换：4 → 5 例 |
| `src/main.ts` | 插入 visibilitychange 6 行（切后台自动暂停 + 停 BGM）|
| `tests/manual-check.mjs` | 新增：两条手测的自动化验证脚本 |

## 二、三行摘要

1. 复活点占位 bug 修复：延迟复活 + 出生点被占重试 + 超时清占位敌人，带 2s 护盾。
2. 切后台自动暂停：visibilitychange 监听，暂停同时停 BGM，切回保持 PAUSED 手动恢复。
3. 三条命令全绿（typecheck 0 错 / 37 用例 / build 通过），两条手测通过，评审文档与看板已归档。

## 三、三条输出

```
$ npm run typecheck   → 0 错
$ npm test            → Test Files 8 passed | Tests 37 passed (37)
$ npm run build       → ✓ 30 modules transformed，built in ~0.45s
```
用例数说明：dsh 预估 35（旧基线 34 + 1）。实际 37，因为 T-013 已先行落地（level.test.ts 从 2 → 4 例，+2），再叠加本轮 game 4 → 5（+1）= 34+2+1 = 37。

## 四、手测结果

| 场景 | 结果 |
|---|---|
| 战斗中切后台 → 自动暂停 | ✓ PASS：phase `playing → paused`，BGM 同步停，切回保持 PAUSED |
| 出生点被敌占 → 复活不重叠 | ✓ PASS：超时清占位敌人，玩家回到出生点带护盾 |

截图：`shot-paused.png`（PAUSED 遮罩：半透明 + PAUSED 大字 + PRESS P TO RESUME，画面正常）。

## 五、⚠️ 两处必要偏离原码（请 dsh 复核）

### 偏离 1：game.ts 的 LEVEL_FILES 保留 6 关
dsh 原码写的是 `const LEVEL_FILES = [level01, level02, level03]`。但 T-013（关卡 4–6）已由 WorkBuddy 完成并接入，若原样替换会丢失关卡 4–6 的注册（文件还在但玩家进不去）。**处理**：保留 `[level01..level06]` 六关，其余 T-020 逻辑逐字照抄 dsh 原码，未改一行。

### 偏离 2：game.test.ts 护盾断言的时序修正
dsh 原码第 63 行断言跑满 60 帧后 `shield === RESPAWN_SHIELD`（2）。实际复活发生在第 ~48 帧（0.8s），之后 12 帧护盾自然衰减到 1.8，断言失败（初始跑测确认：`expected 1.8000000000000007 to be 2`）。游戏逻辑无误——复活瞬间确为满护盾。**处理**：改为逐帧检测复活瞬间再断言护盾初值，严格验证"带护盾重生"意图，不改游戏逻辑。

> 若 dsh 坚持原码，这两处可回退，但回退后分别会丢失 T-013 关卡 + 1 个测试失败。请确认采用哪种。

## 六、提交

```
9449711  feat(levels): add stages 4-6 ...        （T-013，上一轮）
<本轮>    fix(game): delayed respawn with spawn-point occupancy handling + auto pause on tab hide
```

## 七、未解决问题

无阻塞项。两处偏离待 dsh 复核确认（见第五节）。
