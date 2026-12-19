# 坦克大战 · 美术与音效优化交接包

> 交付对象：负责美术 / 音效优化的搭档
> 交付形式：直接改代码（贴改动后的完整文件或 diff）
> 项目：TypeScript + Vite + Canvas 2D，零外部素材，全部程序化绘制 / 合成
> 版本基线：v1.0.0（已上线，改动前请以此为准）

---

## 0. 你要做的和不要做的

**可以改（开放区，只有 3 个文件）：**
- `src/render/theme.ts` —— 配色、字号、尺寸常量
- `src/render/renderer.ts` —— 所有画面绘制
- `src/audio/audio.ts` —— 音效与 BGM 合成

**绝对不要改（冻结区）：**
- `src/game/**`、`src/core/**`、`src/types.ts`、`src/main.ts`
- 原因：这些是玩法与状态逻辑，改了会导致判定、计分、寻路漂移，测试会挂。
- 如果你觉得必须动冻结区，先说明诉求，不要直接改。

---

## 1. 美术对接契约（不可变）

这些值被渲染和布局共同依赖，改了会导致错位，**不要动**：

| 契约 | 值 | 位置 |
|---|---|---|
| 画布逻辑尺寸 | 640 × 560 | `theme.ts`: `VIEW_W` / `VIEW_H` |
| 战场尺寸 | 逻辑 208×208，屏幕 416×416（`SCALE=2`） | `theme.ts`: `SCALE` |
| 战场偏移 | x=24, y=48 | `renderer.ts` `drawField` 内 |
| 右侧面板 | x=464, y=48, w=152, h=416 | `theme.ts`: `PANEL` |
| 计分板 y | 490 | `renderer.ts` `drawScoreboard` 内 |

**可以自由改的：**
- 所有颜色（`INK` / `PAPER` / `TANK_COLORS` 等常量），以及 renderer 内部的 `fillStyle` / `strokeStyle`
- 坦克造型（`drawTank` 圆角矩形+炮管+圆心）
- 墙体画法（`drawWalls`：砖墙四象限 bitmask、钢墙、水波贝塞尔、基地、草地）
- 道具图标（`drawPowerups`，当前是字母 S/D/G）
- 菜单页 / 面板 / 计分板的排版、字体、装饰
- 子弹、粒子（`drawField` 内的圆点）

**约束：**
- `Renderer.draw(game)`、`各 private drawXxx(...)` 的函数签名保持不变。
- 保持 `imageSmoothingEnabled = false`（像素清晰风格）。
- 不要引入图片文件 / 外部资源；当前架构是纯代码绘制。
- 顶部名字 label 的左右收边逻辑（`drawTank` 里 `lx` 的 clamp）请保留，避免越界。

---

## 2. 音效对接契约（不可变）

| 契约 | 说明 | 位置 |
|---|---|---|
| `export type SfxName` | 音效名联合类型，当前 = `'fire' \| 'hit' \| 'boom' \| 'pickup'` | `audio.ts` 顶部 |
| `play(name: SfxName): void` | 触发音效，签名不变 | `Sfx` 类 |
| `setBgm(on: boolean): void` | 开关 BGM，签名不变 | `Sfx` 类 |
| `unlock(): void` | 首次交互解锁音频，签名不变 | `Sfx` 类 |
| 音量链路 | `voice → sfxBus/bgmBus → master → compressor → destination` | `unlock()` 内 |

**当前事件 → 音效映射（在 `src/main.ts`，冻结区，不要动）：**

| 游戏事件 | 音效 |
|---|---|
| `tank:fire` | `fire` |
| `tile:hit` | `hit` |
| `tank:destroyed` | `boom` |
| `base:destroyed` | `boom` |
| `powerup:pickup` | `pickup` |

**可以改的：**
- `play()` 里每个音效的频率、波形、时长、包络（当前 `fire`=300Hz 方波 0.06s 等）
- `beep()` / `noise()` 合成方式的内部实现
- `startBgm()` 里的旋律数组、步长、音色（当前 A 小调 8 音循环，step=0.24s）
- BGM 与各总线增益（`bgmBus.gain=0.45`）

**约束：**
- 保留 `M` 静音、`[` `]` 音量、localStorage 持久化、toast 提示这些行为（写在 `bindKeys` / `toggleMute` / `setVolume` 里）。
- 保留 `bgmOn` 默认关闭（菜单不响）、`setBgm` 按阶段开关的语义。
- 音效时长别太长（当前 0.05~0.2s），战斗高频触发会叠音。

---

## 3. 三个现成优化点（建议任务，可挑）

### 任务 A · 技能音效区分（推荐优先）
**问题：** 护盾 / 双发 / 手雷三种道具现在共用 `pickup` 一个音，听不出区别。
**做法：**
1. 在 `audio.ts` 把 `SfxName` 扩展为 `'fire' | 'hit' | 'boom' | 'pickup' | 'shield' | 'doubleShot' | 'grenade'`。
2. 在 `play()` 增加三个分支，各写一段合成音（建议：shield 柔和上扬、doubleShot 快速双响、grenade 低频爆炸感）。
3. ⚠️ 注意：`pickup` 分发的调用在**冻结区** `src/main.ts`，那行现在固定传 `'pickup'`，你无法区分类型。
   - **请将需要改 `main.ts` 的诉求单独列出告诉我**，由项目实施者处理，不要自行修改冻结区。
   - 你只需在 `audio.ts` 里把三个新音效做好，并在交付说明里写明"新增了哪些 SfxName"。

### 任务 B · 道具生成/消失音效
**问题：** `powerup:spawn` / `powerup:expire` 事件已发出但没人监听。
**做法：** 同样属于冻结区接线，你只需在 `audio.ts` 提供可用音效名（如 `spawn`、`expire`），接线诉求单独列出。

### 任务 C · 道具图标视觉升级
**问题：** 道具现在是字母 S/D/G。
**做法：** 在 `drawPowerups` 里改成图形化图标（盾牌 / 双弹 / 手雷），尺寸控制在 16×16 逻辑格内。颜色继续用 `TANK_COLORS` 语义色（shield=蓝、doubleShot=绿、grenade=红）。

---

## 4. 交付格式（请严格遵守）

每个改动文件请给**完整文件内容**（不是片段），并在开头注明文件路径。多个文件用清晰分隔。

示例：
```
===== src/render/theme.ts =====
（完整内容）

===== src/audio/audio.ts =====
（完整内容）
```

另附一段「改动说明」，写清：
- 改了哪些文件
- 新增了哪些音效名 / 常量
- 有没有需要项目实施者改冻结区（如任务 A/B 的接线诉求）

---

## 5. 验收标准

交付后由项目实施者统一验证，pass 才合并：

1. `npm run typecheck` —— 0 error
2. `npm test` —— 全部通过（当前基线 8 文件 34 项）
3. `npm run build` —— 成功
4. 浏览器实机：菜单、战斗、暂停、结算、三种道具、移动端触控均正常
5. 截图人工比对，确认视觉/听觉改善符合预期

未通过会打回并附具体报错，改完再交。

---

## 6. 快速上手

```bash
cd C:\Users\王誉霖\projects\tank-arena
npm install
npm run dev        # 本地预览
npm run typecheck  # 改完自检
```

改完把完整文件内容 + 改动说明发回即可，落地与验证由项目实施者负责。
