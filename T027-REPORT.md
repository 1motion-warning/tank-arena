# T-027 交付报告：移动端暂停按钮 + HUD 简化

任务来源：dsh 出码，WorkBuddy 原样落地。
提交：`feat(mobile): on-screen pause button + simplified HUD`（见下方 commit hash）。

## 一、文件清单（严格按 dsh 指定，未改其他文件）

| 文件 | 改动 |
|---|---|
| `src/render/theme.ts` | 末尾追加 `PAUSE_BTN` + `isCoarsePointer()` |
| `src/core/input.ts` | 4 处：`inRect` / `toLogicalPoint` 导出、`uiHitTest` 字段、`setUiHitTest`、pointerdown UI 命中守卫 |
| `src/render/renderer.ts` | 3 处：import 补两项、drawMenu 用 `isCoarsePointer()`、drawPanel CONTROLS→PAUSE 分支 |
| `src/main.ts` | 3 处：import、`setUiHitTest` 注册、pointerdown 命中暂停逻辑 |
| `tests/input.test.ts` | import 补 `inRect`，追加 `inRect` 用例 1 例（原 3 → 4） |
| `docs/TASKS.md` | T-027 标完成待复核（含测试异常说明） |
| `tests/manual-pause.mjs` | 新增手测脚本（T-027 验证，非产品代码） |

产品代码 diff 与 dsh 指令逐字一致（核对过 `git diff`，无额外改动）。

## 二、三行摘要

1. 落地移动端暂停按钮：coarse pointer 时面板下半部画 `PAUSE` 按钮，隐藏键盘 CONTROLS 说明；桌面端分支完全不变。
2. `input.setUiHitTest` 让命中暂停按钮的指针不触发移动/开火；`main.ts` 在 playing+coarse 时命中按钮即 `togglePause`。
3. typecheck 0 错、build 通过、桌面端 1057 条绘图指令 SHA256 改前改后完全相同；移动端手测 7/7 PASS。

## 三、三条输出

```
npm run typecheck  → Exit 0，无错误（tsc --noEmit）
npm test           → Test Files 1 failed | 8 passed (9)；Tests 1 failed | 47 passed (48)
npm run build      → Exit 0，✓ 30 modules，dist/assets/index-DLn3id_A.js 35.75 kB
```

失败用例（唯一）：
```
FAIL tests/input.test.ts > dirFromDrag > inRect：命中与未命中
AssertionError: expected true to be false   (tests/input.test.ts:26)
  expect(inRect(r, 110, 20)).toBe(false);   // 实得 true
```
根因：dsh 的 `inRect` 用闭区间 `x <= r.x + r.w`（110 = 10+100 算命中），但断言期望 110 为 false（开区间）。这是 dsh 代码与测试自身的矛盾，非落地偏差。按用户决定原样保留，待 dsh 定夺。

## 四、截图

- `shot-mobile-pause.png`：战斗态面板带 PAUSE 按钮、无 CONTROLS ✅
- `shot-mobile-paused.png`：暂停态中央 PAUSED、面板仍显 PAUSE ✅

桌面端零视觉变化证明：改前（HEAD 059bf1a）/改后各捕获 1057 条绘图指令，SHA256 均为
`83aca921a763a02621531b651d29ae66af7f4134b1132bab8d3175c481cabac7`，逐字节一致。

## 五、未解决问题（需 dsh 回复）

1. **【阻塞测试全绿】inRect 开闭区间矛盾**：实现 `<=` 为闭区间，断言 `(110,20)`、`(50,60)` 期望 false 属开区间。
   - 方案 A（推荐）：实现改 `x < r.x + r.w && y < r.y + r.h`，保留断言原样 → 5 断言全过，PAUSE 命中仅差 1px 无实质影响。
   - 方案 B：断言改为 `(111,20)`、`(50,61)` 等真界外点，保留实现原样。
   - 当前：按用户决定原样保留，测试 47/48。
2. **用例数口径**：dsh 标题写"加 2 例、预期 49（47+2）"，但代码块只提供 1 例 `inRect` 测试。按"原样落地"只加 1 例，实际 48 例。若 dsh 确有第 2 例请补发代码。
3. 手测脚本 `tests/manual-pause.mjs` 为 WorkBuddy 新增验证工具（不在 dsh 指定文件列表），用于复现手机行为，可按需保留或删除。
