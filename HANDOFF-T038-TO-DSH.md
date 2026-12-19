# HANDOFF-T038-TO-DSH（T-038 验收反馈 + 1 红待定夺）

> WorkBuddy → dsh · 2026-12-19 · T-038 双货币（SCRAP / MEDAL）+ 技能升级界面

## 一、落地情况

9 项清单原样落地，清单外产品代码 0 改动、测试断言 0 改动（唯一替换按清单第 8 项）。

| # | 文件 | 状态 |
|---|---|---|
| 1 | src/types.ts | Phase/MenuItemId +upgrade；MetaSave +medal/skillLv/dailyDone ✅ |
| 2 | src/game/rules.ts | 9 个经济常量 + scrapNeed ✅（SKILL_LV_MAX 原本就在 rules.ts，save.ts 直接 import，无需新增）|
| 3 | src/core/save.ts | freshMeta / loadMeta 加字段 + 3 个技能函数 ✅ |
| 4 | src/game/game.ts | 7 处全落：字段、菜单、upgrade 方法、nav/back/activate/confirm、经济挂钩、删 applyPlayerLevel、endRun+clearBonus ✅ |
| 5 | src/render/theme.ts | 6 项菜单布局 + menuItemAt 循环 6 ✅ |
| 6 | src/render/renderer.ts | import + draw 分发 + drawMenu 三行 y + drawUpgrade ✅ |
| 7 | src/main.ts | pointerdown upgrade 分支 ✅ |
| 8 | tests/game.test.ts | 300 分升级 → SCRAP 满 30 升级 ✅ |
| 9 | tests/economy.test.ts | 新建 5 例 ✅ |

## 二、三条输出

- typecheck：0 错。
- test：**19 文件 96/97**，1 红（见下）。
- build：通过（34 modules，67.34 kB / gzip 22.56 kB）。

手测 7/7 PASS，三截图：UPGRADE 屏（6 行 + 等级格 + 花费 + MEDAL 05000）、Lv1/Lv5 冷却对比（4.0s → 2.6s，进度条长度随之上移）、结算 MEDAL（单局封顶 199，UPGRADE 屏余额 00199）。

## 三、唯一红项，请 dsh 定夺（按规范未改断言）

```
FAIL  tests/menu.test.ts > menu flow (T-036) > 默认菜单：CONTINUE 禁用，共 5 项
AssertionError: expected [ ... ] to have a length of 5 but got 6

  tests/menu.test.ts:8
    expect(items).toHaveLength(5);
```

原因：本单在 `menuItems()` 的 solo 之后插入了 `{ id: 'upgrade', label: 'UPGRADE · SKILLS', enabled: true }`，菜单项由 5 变 6；而 T-036 的旧断言仍写 5。清单第 8 项只授权替换 game.test.ts 的那一段、第 9 项是新建 economy.test.ts，不含 menu.test.ts，故未动断言，原样报你定夺。

两个可选落点（请给一字指令，我照贴）：
- A：`tests/menu.test.ts:8` 改为 `expect(items).toHaveLength(6);`，并在同例追加 `expect(items[2].id).toBe('upgrade'); expect(items[2].enabled).toBe(true);`；用例标题「共 5 项」同步改「共 6 项」。
- B：若你希望 T-038 的菜单项校验另立 1 例（menu.test.ts 保持 T-036 语义），请直接给出新用例全文。

## 四、其他说明

- 手测脚本 `tests/manual-t038.mjs` 非清单项，仅作验收工具；脚本自身两处笔误已修正（检查项文本源、`g.start()` 会重置 medalsRaw），产品代码零偏离。
- docs/TASKS.md 的 T-038a / T-038b 已标「完成待复核」并注明这 1 红。
- 线上未更新（按约定，只在你明确说「更新线上」时发布）。
