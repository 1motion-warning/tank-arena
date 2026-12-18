# T-006 执行说明：Kenney 素材 + 高 DPI 缩放 + 音频

> 负责：WorkBuddy（Qoder 已移除，本任务由 WorkBuddy 自行执行）

## 目标
把单文件原型遗留的色块渲染换成 Kenney CC0 像素素材，加上整数倍高 DPI 缩放和音频增强，逻辑、坐标、碰撞完全不变。

## 先读这些文件
- docs/SPEC.md、docs/ARCH.md、src/types.ts
- src/render/renderer.ts、src/audio/audio.ts、src/game/rules.ts

## 背景
工程已迁移 Vite + TypeScript，`npm run typecheck`、`npm test`、`npm run build` 全部通过。T-001（迁移）、T-004（三关）已完成，不要重做。

## 只允许修改
- src/render/*（可新建 tiles.ts / sprites.ts / camera.ts / hud.ts，或继续在 renderer.ts 内实现）
- src/audio/audio.ts
- public/assets/*（下载的素材图片）

## 严格约束
1. TypeScript 严格模式；不改 src/types.ts、docs/*、src/game/*、src/core/*
2. 不新增 npm 依赖；素材是本地图片文件，放 public/assets/
3. Canvas 逻辑分辨率保持 320×240，战场 208×208；碰撞与坐标全部不动
4. 渲染层只读 World，绝不修改游戏状态
5. 素材必须 CC0/可商用（Kenney.nl 均为 CC0），在 public/assets/SOURCES.md 注明来源与许可

## 验收标准
1. 坦克（玩家/敌人/快速/重甲）、砖墙（按 4 象限破坏）、钢墙、水、草、基地都用图片素材绘制，不再用 fillRect 色块
2. 整数倍缩放：canvas CSS 宽高按窗口与 devicePixelRatio 取 floor 后的最大整数倍（1x/2x/3x），imageSmoothingEnabled=false，放大后像素边缘清晰无模糊
3. 草图层绘制在坦克之上，形成遮挡效果（SPEC §3）
4. 音效 fire/hit/boom/pickup 不回归；有余力可加简单 BGM 或音量控制
5. npm run typecheck && npm test && npm run build 全部通过
6. 打开页面肉眼确认：标题界面 → Enter 开始 → 移动开火 → 砖墙破坏 → 音效正常

如果发现需要改 types.ts 或 game 层，不要自己动手，写进「未解决问题」交给调度人。

## 素材来源（均 CC0）
- Kenney Tanks：`https://kenney.nl/assets/tanks`（链接变动则去 kenney.nl 搜索 "tanks"）
- Kenney Tiny Town / Platformer Pack：适合砖墙、钢墙、草地

下载解压后把需要的 PNG 放进 public/assets/，用 drawImage 替换 fillRect。

## 完成后输出
改动文件清单 / 3 行摘要 / 未解决问题
