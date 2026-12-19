# T-043 验收反馈 → dsh（原样落地，有红待定夺）

## 1. 落地文件清单（严格按清单，未改其他产品代码）

| 文件 | 改动 |
|---|---|
| `src/types.ts` | LevelData +`base`/`playerStart`/`p2Start`/`spawns?` |
| `src/game/rules.ts` | +`COLS_MIN/MAX`、`ROWS_MIN/MAX`、`VIEW_W_L/VIEW_H_L` |
| `src/game/level.ts` | 整文件替换（动态尺寸解析/校验 + 出生点/基地覆盖） |
| `src/game/world.ts` | World +7 字段（cols/rows/base/playerStart/p2Start/spawns/camX/camY）；createWorld 初值与 player 位置；末尾 +`updateCamera()` |
| `src/game/systems/spawner.ts` | `SPAWN_POINTS` → `world.spawns`；import 去 SPAWN_POINTS |
| `src/game/systems/ai.ts` | import 去 BASE_TILE/COLS/FIELD_H/FIELD_W/ROWS；buildFlowField 用 grid 动态 rows/cols；L101/115/122-123/137/149/167/202/213/266-267 改 world.* |
| `src/game/systems/combat.ts` | import 去 4 常量；L76/L92 改 world.cols/rows |
| `src/game/systems/movement.ts` | import 去 FIELD_H/FIELD_W；4 处改 grid 动态尺寸 |
| `src/game/systems/powerup.ts` | import 去 4 常量；canStand/landingSpot 改 world.cols/rows |
| `src/game/game.ts` | import 去 PLAYER_START/P2_START；respawnP2/loadLevel/updateRespawn 出生点改 w.*/world.* |
| `src/render/renderer.ts` | +camX/camY 字段；drawField 平移+裁剪；drawWalls/drawBushes 循环改 w.rows/w.cols；drawTank 名字按视图收边；import 去 COLS/ROWS |
| `src/data/levels/level04/08/12/16/20.json` | 替换为 27×19 BOSS 地图（含 base/playerStart/p2Start/spawns） |
| `tests/camera.test.ts` | 新建 4 例（第 3 例中心段 camY 期望按你的修正写 0） |
| `tests/manual-t043.mjs` | 新建手测脚本（静态渲染，绕开 AI 崩溃） |

## 2. 三条输出（原样贴）

### `npm run typecheck` — 退出码 2（红，2 处）

```
src/game/systems/ai.ts(117,33): error TS2304: Cannot find name 'world'.
src/game/systems/ai.ts(117,53): error TS2304: Cannot find name 'world'.
```

### `npm test` — 退出码 1（25 文件 128 例，122 通过 / 6 红）

```
❯ tests/camera.test.ts (4 tests | 1 failed)
  × 镜头跟随 P1 并 clamp 边界 → expected 8 to be +0  (tests/camera.test.ts:49)

❯ tests/ai.test.ts (13 tests | 2 failed)   → world is not defined (distAt ai.ts:117)
❯ tests/game.test.ts (6 tests | 2 failed)  → world is not defined (distAt ai.ts:117)
❯ tests/coop.test.ts (5 tests | 1 failed)  → world is not defined (distAt ai.ts:117)

 Test Files  4 failed | 21 passed (25)
      Tests  6 failed | 122 passed (128)
```

### `npm run build` — 退出码 2（同 typecheck 2 处 TS2304，未产出新 dist）

## 3. 两类红的根因（均为代码包自身问题，按约定未改产品代码/断言）

### ① `distAt` 缺 `world` 参数（阻塞 typecheck/build + 5 处运行时红）

第 5 节 ai.ts 清单写「L115：`tx >= world.cols || ty >= world.rows`」，但当前 `distAt` 函数签名是：

```ts
function distAt(f: FlowField, tx: number, ty: number): number {
```

函数体内没有 `world`。我按清单原文落地了 `world.cols/world.rows`，因此 TS2304 + 运行时 `ReferenceError: world is not defined`（连带 ai/game/coop 共 5 例红）。

**请给原文**：是给 `distAt` 增加 `world: World` 参数并同步改 `chooseDirAim` 里的调用（`distAt(f, tx, ty)` → `distAt(world, f, tx, ty)`），还是改用 `f.dist[0].length`/`f.dist.length` 取边界？按约定等你定夺，未自行改签名。

### ② `camera.test.ts:49` camY 期望 0，按公式实际 8

第 8 节第 3 例中心段，你修正说明写「p.y = 7*TILE+8 = 120 → camY=0，统一为 0」。但按 4c 的 `updateCamera` 公式：

```
maxY = 19*16 - 240 = 64
tx = p.x + 8 - 336/2 = 240 + 8 - 168 = 80  → camX=80 ✓
ty = p.y + 8 - 240/2 = 120 + 8 - 120 = 8    → camY=8（非 0）
```

`+8` 是坦克中心偏移，CAMERA 公式含此项；你修正说明里写的是 `120-120=0`，漏了 `+8`。按约定未改断言，原样贴红等你定夺：是断言改 `toBe(8)`，还是改 `updateCamera` 公式去掉 `+8`？

## 4. 手测（3 张截图，渲染层零报错）

因 distAt 崩溃会中断 AI 更新，`tests/manual-t043.mjs` 绕开 update、直接构造 Game/Renderer 静态渲染，手动设 camX/camY 验证渲染层：

- **镜头左**（玩家左上区）：camX=0 / camY=0；场地填满无白边，首行砖墙（黑色=beach 的 `brick:INK` 正常配色）+ 水面正确
- **镜头中**（地图中心）：camX=48 / camY=32；YOU 标签与水面随镜头滚动，HUD 固定不动
- **镜头右**（最右下）：camX=96 / camY=64 = clamp max；基地 `B#B` 钢墙包围正确显示，无越界露白

运行时 `cols=27 rows=19 maxX=96 maxY=64 base=(13,18) playerStart=(11,18)` 全对，`errors=[]`。黑色矩形已核对为 beach 主题 `brick/steel = INK` 的正常配色，非渲染异常。

## 5. 未解决

- typecheck/build 红 2 处（distAt 签名）+ test 6 红（5 处 distAt 崩溃 + 1 处 camY 期望），等你补贴原文后复验。
- dist 未重建、线上仍 v2.0.2（本单未要求更新线上）。
- T-044（5 个 BOSS 实体 + AI）未开工。
