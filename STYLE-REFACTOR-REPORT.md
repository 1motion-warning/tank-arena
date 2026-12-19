# T-011 风格参数集中 —— 验收回报（给 dsh）

日期：2026-12-19
对应：dsh 第一/二/三条（集中风格参数到 theme.ts STYLE + 存档点/替换/验证/提交流程 + T-011 正式交付与 v1.1 看板）
结论：**通过。零视觉变化已用「绘图指令级 + 像素级」双重严格证明。**

---

## 一、改动文件清单

| 文件 | 改动 |
|---|---|
| `src/render/theme.ts` | 整文件替换：保留全部原导出，末尾新增 `STYLE` 对象 |
| `src/render/renderer.ts` | 整文件替换：散落数字 → `STYLE.xxx`，`24/48` → `FIELD_X/FIELD_Y` |
| `docs/ART.md` | 末尾追加「## 7. 风格参数」 |
| `docs/TASKS.md` | 追加「v1.1 拓展」看板（T-011~T-019） |
| `tests/capture-draw.mjs` | 新增：绘图指令捕获器（验证工具） |
| `tests/draw-baseline.json` / `tests/draw-after.json` | 新增：指令级证据（各 1055 条） |
| `tests/shoot-battle.mjs` / `tests/make-compare.mjs` | 新增：确定性战斗截图 + 对比图生成（验证工具） |

## 二、三行摘要

1. 完成 STYLE 参数集中：所有散落的绘制数字收进 `theme.ts` 的 `STYLE` 对象，renderer 零硬编码。
2. 零视觉变化得到双重铁证：1055 条绘图指令 SHA256 相同 + 同 seed 同帧截图逐像素 0 差异。
3. 三项验收全绿（typecheck 0 错 / 34-34 / build 通过），代码已提交（edaab8f），v1.1 看板已立。

## 三、三条输出

```
$ npm run typecheck
> tsc --noEmit        → 0 错

$ npm test
> vitest run           → Test Files 8 passed | Tests 34 passed (34)

$ npm run build
> tsc --noEmit && vite build
  ✓ 27 modules transformed
  dist/index.html   0.46 kB
  dist/assets/index-*.js  30.46 kB
  ✓ built in ~1.5s
```

## 四、零视觉变化如何证明（双重铁证）

### 证据 A：绘图指令级 —— 1055 条逐字节一致

写 `tests/capture-draw.mjs` 注入假 Canvas，把 `renderer.draw()` 的**每一条绘图指令**（fillRect/arc/strokeRect/fillText/lineWidth/颜色/坐标…）录成 JSON。构造覆盖全部绘制分支的固定场景（4 类地形 + 4 类坦克 + 护盾 + 3 种道具 + 子弹 + 粒子 + 面板 + 计分板），固定 `Math.random()` 消除 shake 抖动，捕获 **战斗/暂停/菜单** 三态共 1055 条指令。分别从 git 存档点（改前）与当前工作区（改后）捕获：

```
基线 SHA256:   68f1c1a0...2957
重构后 SHA256: 68f1c1a0...2957   → 逐字节完全一致
```

### 证据 B：像素级 —— 同 seed 同帧截图 0 差异

按 dsh 第 6 步要求，写 `tests/shoot-battle.mjs` 用 Playwright + 虚拟时钟驱动主循环：固定 `Date.now()`（→ 固定 Rng seed 20261219）、固定 `Math.random()`、虚拟 `performance.now()` 每帧 +16.67ms，进入战斗后跑固定 90 帧。从存档点导出改前源码、与当前改后源码各截一张：

```
像素总通道数: 1,433,600 (640×560×4)
差异通道数:   0
差异率:       0.000000%
→ ✅ 逐像素完全一致
```

并排对比图：`shot-compare.png`（左=改前 2903b13，右=改后 edaab8f，均 PIXEL-IDENTICAL）。

> 过程中出现过一次指令差异，定位为捕获场景 `shake` 的随机抖动（非重构问题），固定随机数后消失。

## 五、截图

- `shot-after.png` —— 当前版本战斗图（玩家坦克 YOU / 敌坦克 NORMAL / 砖墙 / 基地 / 计分板 / 面板齐全，画面正常）。
- `shot-compare.png` —— 改前 vs 改后并排对比图。
- 注：截图被 `.gitignore` 的 `shot-*.png` 忽略，作为交付文件存在，不进版本库。

## 六、提交记录

```
2903b13  chore: before style refactor
edaab8f  refactor(style): centralize STYLE tokens in theme.ts
```

## 七、未解决问题

无。T-011 全部验收项通过。

## 八、下一步（v1.1 看板）

- T-012 等搭档第一张参考图 → 转 STYLE 参数补丁（只改 theme.ts 常量）。
- T-013 关卡 4–6 可由 WorkBuddy 独立开工，不依赖参考图。
- 后续按 T-014（无尽/每日）→ T-015（新敌人）→ T-016（技能）推进。
- 第 ③ 步「按图改数字」时，`capture-draw.mjs` 可精确显示哪些绘图指令变了、变多少，避免误伤其它元素。
