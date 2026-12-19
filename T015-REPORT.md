# T-015 交付报告：新敌人（炮台 / 狙击 / 自爆）+ T-027 inRect 修正

任务来源：dsh 出码，WorkBuddy 原样落地。提交：`feat(enemy): turret / sniper / bomber`。

## 一、文件清单

**T-027 修正（dsh 方案 A）**
| 文件 | 改动 |
|---|---|
| `src/core/input.ts` | `inRect` 改半开区间 `x < r.x+r.w && y < r.y+r.h`（断言不变） |

**T-015 新敌人（dsh 指定 7 文件，产品代码逐字落地）**
| 文件 | 改动 |
|---|---|
| `src/types.ts` | `EnemyType` 扩为 6 种（+turret/sniper/bomber） |
| `src/game/rules.ts` | `ENEMY_STATS` 补 3 条属性 |
| `src/render/theme.ts` | `TANK_COLORS` 补 3 色（灰/橙/深红） |
| `src/game/game.ts` | `kills` 字段与 `start()` 重置补 3 键 |
| `src/game/systems/ai.ts` | 5 处：import killTank、losTarget、chooseDir 拆两层、updateEnemy 替换、updateTurret/updateBomber |
| `src/data/levels/level05.json` | enemyQueue 末尾 +turret,sniper |
| `src/data/levels/level06.json` | enemyQueue 末尾 +turret,sniper,bomber,bomber |
| `tests/enemies.test.ts` | 新建 4 例（属性表/炮台不动/狙击 LOS/自爆接触） |

**清单外必要修正（1 处，见"未解决问题"第 1 条）**
| 文件 | 改动 |
|---|---|
| `tests/level.test.ts` | 旧断言"敌人只能 normal/fast/heavy"改用 `e in ENEMY_STATS` 判定合法类型 |

**验证工具（非产品代码）**：`tests/shoot-new-enemies.mjs`（第 6 关三敌人渲染 + 配色捕获）。

## 二、三行摘要

1. T-027 的 `inRect` 按 dsh 方案 A 改半开区间，断言不动，48/48 全绿；dsh 也确认 48 例口径、不用补第 2 例。
2. T-015 三种新敌人逐字落地：炮台原地守点（没视野每 1.2s 转 90°/40% 盲射）、狙击手只吃 LOS（弹速 380）、自爆兵贴身 14px 自爆（护盾免伤）。
3. typecheck 0 错、测试 10 文件 52/52、build 通过；第 6 关截图确认灰炮台/橙狙击/深红自爆兵三色渲染正常。

## 三、三条输出

```
npm run typecheck → Exit 0，无错误
npm test          → Test Files 10 passed (10)；Tests 52 passed (52)
npm run build     → Exit 0，30 modules，dist/assets/index-FuqGGNgO.js 36.71 kB
```
手测 `node tests/shoot-new-enemies.mjs` → 4/4 PASS（三色 fillStyle 均被实际绘制、无页面报错），截图 `shot-new-enemies.png`。

## 四、截图

- `shot-new-enemies.png`：第 6 关战场，灰色 TURRET（左）、橙色 SNIPER（右）、深红 BOMBER（中央）均清晰可见；白底黑描边风格正常；右侧面板仍只列 normal/fast/heavy（符合你的设计说明，新敌人状态待 T-018 重排）。

## 五、未解决问题（需 dsh 知悉）

1. **【清单外必要修正】tests/level.test.ts 旧断言**：T-013 遗留断言硬编码"敌人只能 normal/fast/heavy"，加入 turret/sniper/bomber 后必然失败。已将第 44 行的合法性判断从三种枚举改为 `e in ENEMY_STATS`（以属性表为权威来源），并 import `ENEMY_STATS`。这不在你的文件清单内，属新敌人扩展的必然连带修正，逻辑与你的 6 种类型定义一致，请复核。除此之外产品代码零偏离。
2. **面板未列新敌人**：按你的设计说明，TANKS 面板仍只列 normal/fast/heavy，新敌人状态只能靠战场画面看，待 T-018 菜单改版一起重排。
3. `manual-pause.mjs`（T-027）、`shoot-new-enemies.mjs`（T-015）为 WorkBuddy 新增验证脚本。你建议以后统一放 `tools/verify/`，本轮先保留在 `tests/` 未移动——是否要我下轮统一迁移，请指示。

## 六、下一步

只剩 T-016（技能系统）→ T-018（菜单/结算改版）；T-012 仍等搭档参考图。线上链接未更新（等你明确说"更新线上"）。
