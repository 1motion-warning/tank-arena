# Tank Arena — 架构说明（ARCH）

## 1. 技术栈
TypeScript（strict）+ Vite + Canvas 2D + Vitest。无运行时依赖。

## 2. 目录与文件所有权
- `src/types.ts`            契约，**冻结，只有架构负责人可改**
- `src/core/`               eventbus / rng / loop / input —— 基础层
- `src/game/rules.ts`       数值常量（调平衡只改这里）
- `src/game/level.ts`       关卡解析 + 校验
- `src/game/entities.ts`    Tank 工厂
- `src/game/world.ts`       世界状态 + updateWorld（调度各 system）
- `src/game/game.ts`        关卡流程 / 状态机（menu→playing→levelClear/gameOver）
- `src/game/systems/`       movement / collision / combat / ai / spawner / fx
- `src/render/renderer.ts`  Canvas 绘制（只读 World，不改状态）
- `src/audio/audio.ts`      WebAudio 程序化音效
- `src/data/levels/*.json`  关卡数据（13×13）
- `tests/`                  单测

## 3. 数据流
输入(Input) → Intent → Game.update → updateWorld(各 system) →
EventBus 事件 → Renderer / Sfx 订阅
逻辑层不引用 DOM；渲染层不修改状态。

## 4. 关键算法
- 固定步长 1/60（loop.ts），逻辑可复现、可测试
- 转向贴格：`tryMove` 把垂直轴吸附到 8 的倍数（窄通道通过的关键）
- 砖墙：每格 4 象限 bitmask（bit0 TL, bit1 TR, bit2 BL, bit3 BR）；
  横向子弹清一列，纵向子弹清一行
- 碰撞：坦克判定盒 12×12（内缩 2px）；子弹按 ≤4px 步进防穿模
- AI：每 0.4~1s 思考一次，60% 冲基地 / 40% 追玩家，被挡则换向
  （T-003 将升级为 BFS 流场寻路）

## 5. 事件表
tank:fire / tile:hit / tank:hit / tank:destroyed / base:destroyed
（渲染与音效只订阅这些事件，不直接读系统内部）

## 6. 渲染
逻辑分辨率 320×240；战场 208×208；整数倍 CSS 放大 + image-rendering:pixelated。
图层顺序：tiles → tanks → bullets → particles → HUD → overlay。
草(G) 计划在 T-006 移到坦克层之上。

## 7. 命令
npm install
npm run dev        # 本地开发
npm run typecheck  # tsc --noEmit
npm test           # vitest run
npm run build      # 生产构建

## 8. 扩展点（对应任务卡）
- T-003：ai.ts 换成流场寻路（BFS 距离图，砖墙破坏后重算）
- T-004：关卡编辑器/关卡校验增强
- T-005：菜单/暂停/最高分 localStorage
- T-006：Kenney CC0 素材替换 + 高 DPI + 音频
- T-007：powerup 系统（护盾/双发/手雷）

## 9. AI 协作规则
1. 先读 SPEC.md、ARCH.md、src/types.ts。
2. 只改任务卡列出的文件；不碰 types.ts 与其他人的目录。
3. 每次交付跑 `npm run typecheck && npm test` 并贴结果。
4. 改完即说明：改了什么 / 为什么 / 未解决问题。
