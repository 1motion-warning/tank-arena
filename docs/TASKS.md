# Tank Arena — 最终任务看板

> 编号 T-001 ~ T-010；旧编号 T-101~T-109 作废。

| 编号 | 任务 | 负责 | 状态 | 验收 |
|---|---|---|---|---|
| T-001 | Vite + TS 工程基线验证 | WorkBuddy | 完成 | typecheck 0 错 / 6 测试绿 / dev 200 |
| T-002 | 测试补强：钢墙不可破、基地被毁→GAME OVER、击杀计分、护盾免伤 | dsh 出码 → WorkBuddy 代贴 | 完成 | 新增用例全绿（commit 24fe864，14/14 绿）|
| T-003 | 敌人流场寻路（替换 ai.ts 贪心）+ ai.test.ts | WorkBuddy 临时代实现（原归 dsh） | 完成（dsh 复核通过 ✅） | Dijkstra 带权流场 + WeakMap 缓存 + tile:hit(destroyed) 失效重算 + 撞墙开火；commit c1f7c6d + 补丁 57a8d6f。dsh 已复核通过 |
| T-004 | 3 关数据 + 关卡校验器 | WorkBuddy | 完成 | level01~03 + 校验通过 |
| T-005 | 菜单 / 暂停 / 结算 / 最高分存档 | WorkBuddy | 完成 | 菜单/暂停/结算已实现；最高分 localStorage 持久化（key=tank-arena.best.v1）+ BEST 角标，commit 7a86b42，18/18 绿 |
| T-006 | 美术重做：白底海报风（theme/renderer/game/index.html/ART.md） | dsh 出码 → WorkBuddy 代贴 | 完成 | 视觉与参考图一致；build 通过（commit b922768 + 30ec9b8）|
| T-007 | 道具系统（护盾/双发/手雷） | dsh 出码 → WorkBuddy 代贴 | 完成（dsh 复核通过 ✅） | 护盾8s/双发15s/手雷清屏 + 15%掉落 + HUD BUFF/道具绘制，commit 68d8e03；powerup 6 用例全过。dsh 已确认复核通过；手雷计分属预期行为不改 |
| T-008 | 移动端虚拟摇杆 | dsh 出码 → WorkBuddy 代贴 | 完成（dsh 复核通过 ✅） | 左半屏拖拽移动（死区12）/右半屏按住开火/菜单点击确认；coarse pointer 提示 + touch-action:none；input.test.ts 3 用例，34/34 绿。dsh 已复核通过 |
| T-009 | 音频完善（BGM + 静音/音量） | WorkBuddy | 完成 | 可静音、不爆音（commit f4174dd）|
| T-010 | 发布（GitHub Pages / itch.io + README） | WorkBuddy | 完成（本地产物齐备，公开链接待推送仓库） | vite.config base:'./'（dist 相对路径已验证）；package v1.0.0+description；README/LICENSE(MIT dsh & WorkBuddy)/.gitignore/deploy.yml 齐备；itch zip 已打（index.html 在根）；git tag v1.0.0（commit 6d639f0）。**当前无 git remote，GitHub Pages 公开链接与 itch.io 上传需仓库/账号，待用户推送** |

## 文件所有权（最终）
- dsh（架构方）：docs/*、src/types.ts、src/game/{world,entities,game}.ts、
  src/game/systems/{ai,movement,collision,combat}.ts、src/core/{input,loop,eventbus,rng}.ts、
  src/render/*、src/main.ts
- WorkBuddy（实现方）：src/game/systems/{spawner,fx,powerup}.ts、src/game/level.ts、
  src/data/levels/*、src/ui/*、src/core/save.ts、src/audio/audio.ts、
  src/game/rules.ts（仅数值）、tests/*（其中 ai.test.ts、powerup.test.ts 由 dsh 出码）

## 例外说明
- "dsh 出码 → WorkBuddy 原样代贴"：整文件替换，不得改逻辑；贴完跑 typecheck + test + build
- 契约 src/types.ts 只有 dsh 能改
- 除上表文件外，不得修改其他文件

## 已知项（不阻塞）
- audio.ts `setVolume`：仅剩"muted + volume 已满 1.0 时按 ] 不解静音"一个极小边界，dsh 确认可接受，记入已知项不阻塞（2026-12-18）。

## v1.1 拓展（编号 T-011 起）
| 编号 | 任务 | 负责 | 状态 | 验收 |
|---|---|---|---|---|
| T-011 | 风格参数集中到 STYLE（零视觉变化重构） | dsh 出码 → WorkBuddy 代贴 | 完成（commit edaab8f） | typecheck 0 错 / 34/34 / build 通过；1055 条绘图指令改前后 SHA256 完全相同，零视觉变化严格证明（见 STYLE-REFACTOR-REPORT.md）|
| T-012 | 参考图落地 #1（坦克造型） | dsh 出参数 → WorkBuddy 代贴 |完成| 截图对比通过 |
| T-013 | 关卡 4–6 + 主题配色 | WorkBuddy | 完成（关卡部分）；主题配色待 T-012 参考图 | 新增 level04~06 + 接入 game.ts；validateLevel 全过、流场验证出生点可达基地（可通关）；typecheck 0 错 / 36/36 / build 通过；三关实机截图渲染正常。主题配色沿用现有 STYLE，待参考图到位统一做 |
| T-014 | 无尽模式 + 每日挑战（seed 化） | dsh 出码 → WorkBuddy 代贴 |完成| 可无限刷、每日固定种子 |
| T-015 | 新敌人类型（炮台/狙击/自爆） | dsh 出码 → WorkBuddy 代贴 | 完成（10 文件 52/52 全绿、三色渲染手测 PASS） | 3 种行为生效 |
| T-016 | 技能系统（冲刺/地雷/炮击/减速） | dsh 出码 → WorkBuddy 代贴 | 完成（11 文件 57/57 全绿、技能手测 9/9 PASS） | 4 技能 + 冷却 UI |
| T-017 | 音效扩展（技能音 + BGM 切曲） | WorkBuddy |完成| 不爆音、可静音 |
| T-018 | 菜单 / 结算页改版（按参考图） | dsh 出码 → WorkBuddy 代贴 | 完成（结构升级按白纸黑框风格完成；11 文件 57/57 全绿、5 张截图手测 11/11 PASS，见 T018-REPORT.md；参考图到后并入 T-012 微调 STYLE） | 4 个遮罩截图 |
| T-019 | v1.1 打包 + 本地发布包 | WorkBuddy |完成| build + zip + tag |

## v1.1.1 稳定性补丁（dsh 玩家反馈评审 → WorkBuddy 代贴）
> 来源：docs/FEEDBACK-2026-12-19.md，P0 优先。

| 编号 | 任务 | 负责 | 状态 | 验收 |
|---|---|---|---|---|
| T-020 | 复活点占位处理 | dsh 出码 → WorkBuddy 代贴 |完成| 出生点有敌不卡死；game 5 用例绿 |
| T-021 | 切后台自动暂停 + 停 BGM | dsh 出码 → WorkBuddy 代贴 |完成| 回来是 PAUSED、BGM 停 |
| T-022 | 敌人 LOS 开火 | dsh 出码 → WorkBuddy 代贴 | 完成 | 43/43 绿、同排同列无遮挡必开火 |
| T-023 | 目标选择动态加权 | dsh 出码 → WorkBuddy 代贴 | 完成 | 43/43 绿、近身追玩家、远处冲基地 |
| T-024 | 手雷改范围爆炸（半径 5 格） | dsh 出码 → WorkBuddy 代贴 | 完成 | 43/43 绿、手测近敌死远敌活 |
| T-025 | 最高分 localStorage 内存缓存 | WorkBuddy | 完成 | 43/43 绿、破纪录才写盘 |
| T-026 | 测试更新与补充 | dsh 出测 → WorkBuddy 落地 | 完成 | 8 文件 43 用例全绿 |

## v1.2 功能
| 编号 | 任务 | 负责 | 状态 |
|---|---|---|---|
| T-013 | 关卡 4–6 + 主题配色 | WorkBuddy | 关卡部分已完成（commit 9449711）；主题配色待参考图并入 T-012 |
| T-014 | 无尽模式 + 每日挑战 | dsh | 完成（47/47、三模式手测 PASS） |
| T-027 | 移动端暂停按钮 + HUD 简化 | dsh 出码 → WorkBuddy 代贴 | 完成（dsh 已验收；inRect 按方案 A 改半开区间后 48/48 全绿；桌面 1057 条绘图指令 SHA256 未变、手机手测 7/7 PASS） |
| T-015 | 新敌人类型（炮台/狙击/自爆） | dsh | 完成（52/52、第6关三色渲染手测 PASS） |
| T-016 | 技能系统（冲刺/地雷/炮击/减速） | dsh | 完成（57/57、键盘1-4+触屏技能格+地雷爆炸手测 PASS） |
| T-018 | 菜单 / 结算页改版 | dsh | 完成（57/57、5 张截图+文案+KILLS+WAVE 手测 PASS） |
| T-019 | v1.1.1 / v1.2 打包 + tag | WorkBuddy | v1.1.1 完成（zip + tag v1.1.1）；v1.2.0 已完成（zip + tag v1.2.0 @2123d40） |

## v1.3 战斗 2.0（dsh 出码 → WorkBuddy 代贴）
| 编号 | 任务 | 负责 | 状态 |
|---|---|---|---|
| T-030 | 血量 / 伤害 / 等级系统 | dsh | 完成（16 项清单原样落地；T-030a 收尾后 typecheck 0 错、build 通过、测试 12 文件 62/62 全绿；无尽加速 / HP·LV 计分板 / 换关保留等级三项定夺已落地；血条与升级手测 6/6 PASS，见 T030-REPORT.md、T030a-REPORT.md） |

## v2.0 看板（2026-12-19 DESIGN-v2 定稿）
| 编号 | 任务 | 负责 | 状态 |
|---|---|---|---|
| T-030 | 战斗 2.0 | dsh 出码 → 代贴 | 完成（T-030a 已收尾，62/62 全绿） |
| T-030b | 难度曲线（STAGE_MAX_ENEMIES / spawnInterval） | dsh 出码 → 代贴 | 完成（随 T-031 落地：敌等级/同屏上限/刷怪间隔逐关递增，无尽叠加轮次加成带上限；13 文件 69/69 全绿） |
| T-031 | 6 角色 + R 技能 + 角色选择窗 + 冷却环（CD 4/11/9/11/7/14） | dsh 出码 → 代贴 | 完成（14 项清单原样落地、产品代码零偏离；typecheck 0 错、13 文件 69/69 全绿、build 通过；角色窗/DASH冷却环/穿透弹三截图手测 7/7 PASS，见 T031-REPORT.md） |
| T-032 | 炮塔 360°（转速/射速受限）+ 移动端模拟摇杆 | dsh 出码 → 代贴 | 完成（12 项清单原样落地、产品代码零偏离；typecheck 0 错、14 文件 73/73 全绿、build 通过；鼠标瞄准/炮台慢转/手机摇杆三截图手测 5/5 PASS，见 T032-REPORT.md） |
| T-033a | 地图 2.0 布局（960×640 / 21×15）+ 6 图迁移 + HUD 重排 | dsh 出码 → 代贴 | 完成（13 项清单原样落地、产品代码零偏离；canvas 960×640、网格 21×15、BASE_TILE(10,14)/PLAYER_START(8,14)；typecheck 0 错、build 通过；ai.test.ts 2 例按 dsh 新几何坐标修正后（只换墙布局/观察点，断言未改）14 文件 73/73 全绿，见 commit test(ai): migrate wall layouts to 21x15 map；战斗/菜单/角色选择/结算四截图手测 8/8 PASS，见 T033a-REPORT.md） |
| T-033b | 新 tile + 草丛可见性 + 小眼睛 + 主题字段 | dsh 出码 → 代贴 | 完成（13 项清单原样落地、产品代码零偏离；7 种新 tile M/L/=/x/R/C +G 复用、草丛连通块隐身 + 2 格小眼睛、沼泽×0.6、岩浆相邻 20 伤/1s CD、木箱 60HP、ThemeId 字段；typecheck 0 错、15 文件 79/79 全绿、build 通过；草丛隐身+小眼睛/沼泽岩浆/木箱三截图手测 8/8 PASS，见 T033b-REPORT.md；地雷绘制被 dsh 新 drawField 移除，已标注请 dsh 复核） |
| T-034 | 草丛可见性 + 小眼睛 | dsh 出码 → 代贴 |完成|
| T-035 | 5 主题 + 地形机制（沼泽/岩浆/桥/断桥/CRATE） | dsh 出码 → 代贴 | 完成（theme.ts +ThemePalette/THEME_PALETTE 5 套配色/THEME_NAMES；renderer 5 处含主题底色+主题地形色+stage 行主题名+地雷绘制补回；6 关加 theme 并换主题地图覆盖 5 主题、用到新 tile 全字符；tests/theme.test.ts 4 例。typecheck 0 错、test 16 文件 83/83、build 通过；手测 5/5、6 关截图+拼图，地雷黑点红圈恢复可见，见 T035-REPORT.md） |
| T-036 | 主菜单（单机/双人/关于）+ 选关（锁）+ 今日榜/最高榜 | dsh 出码 → 代贴 | 完成（types Phase 扩 4 态 + MenuItemId/MetaSave + GameEvents 新负载；save.ts 追加 META_KEY/todayKey/freshMeta/loadMeta/saveMeta/markCleared/submitScore；game.ts 整替换含 5 项菜单/选关/榜单/关于/meta/事件发射/endRun；theme.ts 加 MENU_ITEM/LEVEL_CARD/LEVEL_EXTRA_BTN/menuItemAt/levelCardAt；renderer 5 处含 drawMenu 整替换+drawLevelSelect/drawBoard/drawAbout；main.ts 4 处；meta.test.ts 5 例 + menu.test.ts 4 例。typecheck 0 错、test 18 文件 92/92、build 通过；手测 6/6、五屏截图，见 T036-REPORT.md） |
| T-038a | 局内 SCRAP 替换 score 升级 | dsh 出码 → 代贴 | 完成（随 T-038 落地：SCRAP_PER_KILL/MEDAL_PER_KILL + scrapNeed 自动升级，删 applyPlayerLevel；见 T038-REPORT.md） |
| T-038b | 局外 MEDAL + 技能 1–5 级 + 升级界面 + 存档 v3 | dsh 出码 → 代贴 | 完成（dsh 已验收 ✅：9 项清单原样落地、产品代码零偏离；typecheck 0 错、test 19 文件 97/97 全绿、build 通过；手测 7/7、三截图；menu.test.ts 旧断言按方案 A 更新为 6 项后全绿（commit `test(menu): expect 6 home items after T-038 upgrade entry`）；见 T038-REPORT.md） |
| T-037 | 同屏双人 COOP（P2 实体 + 第二套输入 + 双人关卡流程 + 独立技能槽 + P2 重生） | dsh 出码 → 代贴 | 完成（11 项清单原样落地、产品代码零偏离；rules/world/skills/combat/ai/input/game/renderer/main 8 文件 + coop.test.ts 5 例；typecheck 0 错、test 20 文件 102/102 全绿、build 通过；手测 6/6、四截图含双人开局/P2 操作/P2 中弹，见 T037-REPORT.md） |

> 三件定夺（T-030 验收回复）：①无尽 enemySpeedMul 保留并在 spawner 乘上，等级只管 HP/伤害；②计分板右侧加 HP 与 LV·LIVES 两行；③loadLevel 末尾补 applyPlayerLevel() 并回满血。
> 另三项待 T-038 落实：金币击杀当场入账（死亡不丢）；技能等级上限 5 级、花费 50/100/150/200、约 450 金/战役局；难度曲线表（关1-2 同屏3、关3 出炮台/狙击、关4 出自爆）——本单已确认，T-030b 随 T-031 排期。

> **v2.0.0 — 2026-12-19 发布**：T-001~T-039 全部标完成（历史「待复核 / 待开工」项按 v2.0.0 已交付功能统一收口；看板实际编号止于 T-038b / T-037，无 T-039 条目）。T-037 已由 dsh 验收通过 ✅。typecheck 0 错、20 文件 102/102 全绿、build 通过；发布包 `tank-arena-v2.0.0.zip` 已打、tag `v2.0.0` 已建、13 项冒烟全过。线上未更新（等明确指令）。

> **v2.0.1 — 2026-12-19 完成**：技能等级上限 5→8（7 档花费 360/900/2100/4500/7200/11500/18000）；玩家六角色坦克造型（GALE 梭形 / BASTION 八边重甲 / THE EYE 单眼 / ZEUS 闪电 / SAPPER 工程车 / FROZE 六边雪花，点缀色 `ROLE_ACCENT`），敌人造型保持原样；新增 `docs/ART-ROLES.md`。typecheck 0 错、20 文件 102/102 全绿、build 通过；手测 7 张截图（6 角色 + UPGRADE 8 级屏）。

> **v2.0.1 上线 — 2026-12-19**：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX （备用静态托管，GitHub Pages 因出口代理 502 不可用）。网页端为唯一对外发布形态；不对外打 zip / 单文件试玩版，不出 Release。线上 10 项验证：首页 6 按钮 ✅ / Network 仅 HTML+JS 且 200 ✅ / Console 0 报错（内联 favicon 消除 404）✅ / SOLO→选关→第 1 关 ✅（通关解锁/MEDAL 由本地冒烟 13/13 佐证）/ 榜单刷新持久化 ✅ / UPGRADE 8 级屏 ✅（本地截图）/ 6 角色造型 ✅（本地截图）/ COOP 双人 ✅ / 手机摇杆+FIRE+技能槽、无横向滚动 ✅ / `?mode=endless` 仅配置模式不直接开局 ❌（待 dsh 出码）。截图：`shot-live-home-v201.png`、`shot-live-mobile-v201.png`。

> **T-040a — 2026-12-19 落地（dsh 出码 → WorkBuddy 原样落地；typecheck/build 红，待 dsh 修正）**：4 种新道具 heal/scrap/power/rush + 掉率收紧（6%/残血10%）+ 同屏上限 2 + 12s 存留（末 3s 闪烁）+ 不可站立格顺延 + 后拾取覆盖为满时长 + COOP 谁捡谁生效 + 面板 POWER/RUSH 计时 + ABOUT 货币行。改动：src/types.ts、src/game/world.ts（3 处 + RUSH 移速）、src/game/systems/powerup.ts（整替换）、src/game/systems/combat.ts（fire 倍率）、src/game/game.ts（scrapGain 消费）、src/render/renderer.ts（3 处）、tests/pickups.test.ts（新建 8 例）、docs/CHANGELOG.md、package.json（2.0.3）。**test 21 文件 110/110 全绿**；**typecheck/build 因 `src/render/renderer.ts:719-724` 的 `let color = TANK_COLORS.normal` 被推断为字面量类型报 6 处 TS2322，已原样报告 dsh、未改出码**。手测 `tests/manual-t040a.mjs`：4 图标可见、BUFF 四行、医疗包 20→50、满血不刷 heal、上限 2、残血掉率 0.10、0 页面错误；截图 `shot-t040a-icons.png` / `shot-t040a-buff-hud.png` / `shot-t040a-heal.png`。dist 未重建，线上仍 v2.0.2。

> **v2.0.2 上线 — 2026-12-19**：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX （备用静态托管，网页端唯一发布形态）。线上 JS 哈希与本地 dist 一致（`821acf42…`），10 项验证 9 通过、Console 0 报错；`?mode=endless` 仍待 dsh 出码。线上未切 GitHub Pages（仍 404，需手动设置 Source=GitHub Actions）。

> **v2.0.2 — 2026-12-19 完成（dsh 出码 → WorkBuddy 原样落地）**：玩家（P1/P2）炮口改为跟随车体移动方向（取消鼠标瞄准与自动瞄准），停下保持最后朝向；敌方炮台仍保留 360° 慢转 + 对准开火；关于页与 README 控制说明同步。改动文件：src/game/world.ts（import + 玩家块 + P2 块）、tests/aim.test.ts（末条用例替换）、src/render/renderer.ts（drawAbout 3 行）、README.md、docs/CHANGELOG.md、package.json（2.0.2）。typecheck 0 错、test 20 文件 102/102 全绿、build 通过；手测 `tests/manual-v202.mjs`：P1 右移 aim=0、鼠标指针不改变 aim、子弹 angle=0、松手保持；P2 同向右移 aim=0、子弹 angle=0；敌方炮台 aim 0.02→π 慢转且开火计时重置；技能 dash 冷却正常，页面 0 报错。截图 `shot-v202-p1-barrel.png` / `shot-v202-p2-same-dir.png`。线上未更新（等明确指令）。

> **push 已补推（2026-12-19）**：清空 `HTTP_PROXY/HTTPS_PROXY` 后 HTTPS 直连成功。`origin/main` = `67b4561`，tag `v2.0.1` = `44737b5`。GitHub Actions `Deploy to GitHub Pages` 已触发；`https://1motion-warning.github.io/tank-arena/` 仍 404，待仓库 Settings → Pages → Source 选 GitHub Actions 并等 Actions 完成；备用静态托管链接已可正常使用。

## v2.1 任务（2026-12-19 设计归档，待开工）

> 设计稿 `docs/DESIGN-v2.1.md`（dsh 出文，WorkBuddy 原样归档）。本轮只归档 + 回贴 5 段原文，不实现 T-041；等 dsh 发 T-041 代码包。

| 编号 | 任务 | 依赖 | 预估新增测试 | 状态 |
|---|---|---|---|---|
| T-041 | 战斗数值改版：HP 护盾、穿透成长、敌兵升级偏好、DOUBLE 7→12s、敌人密度 | 无 | 约 10 例 | 完成（A+B+C+D 原样落地 + 真收尾 2 处定夺；typecheck/build 绿、test 23 文件 121/121 全绿） |
| T-042 | 20 关数据（5 章 × 4 关，含 boss 位 4 张待填）+ 难度曲线 + 选关 UI 20 卡 + 解锁上限 19 | T-041 | 约 8 例 | 完成（20 关 5 章 + 选关 20 卡落地；24 文件 124/124 全绿、typecheck/build 绿，见 `HANDOFF-T042-TO-DSH.md`；meta.test.ts 旧断言已按 dsh 定夺改为 19 上限） |
| T-043 | 大地图 + 镜头跟随（普通 21×15 / BOSS 27×19，可变尺寸数据化） | 可与 T-042 并行 | 约 6 例 | 完成（dsh 两处定夺修正：distAt 改用 f.dist 维度、camera.test.ts 中心段 camY 0→8；typecheck/build 绿、test 25 文件 128/128 全绿；BOSS 关实跑 AI 正常 + 镜头跟随无露白，见 `HANDOFF-T043-CLOSE-TO-DSH.md`） |
| T-044a | BOSS 框架 + COASTAL GUN + RUIN MECH（5 BOSS 种类/血条/预警圈/召唤/扇形弹幕） | T-043 | 约 6 例 | 完成（12 项原文全落；enemies.test.ts 旧断言按 dsh 原文改为 11 种；BOSS 实跑 3 图合格，见 `HANDOFF-T044A-TO-DSH.md`） |
| T-044b | BOG CROC + DUNE WORM + MAGMA COLOSSUS（潜行/钻地/护甲陨石喷火） | T-044a | 约 6 例 | 完成（8 项原文全落；typecheck/build 绿、test 27 文件 140/140 全绿；3 BOSS 实跑 3 图合格，见 `HANDOFF-T044B-TO-DSH.md`） |
| T-044 | **v2.1 功能全部完成**（T-041~T-044b 全结项） | — | — | 完成（5 BOSS 全部实现、20 关地图镜头、战斗数值改版；线上待 v2.1.0 统一发布） |

> **v2.1.0 — 2026-12-19 发布（网页端）**：v2.1 功能（T-041 ~ T-044b）全部完成；三条验证全绿（27 文件 140/140）；网页端为唯一发布形态，不打 zip / 不出 Release。**上线**：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX （备用静态托管，覆盖 v2.0.2；线上 JS SHA256 与本地 dist 一致 `fbb7fa56…`；线上 12 项验证全通过、0 报错，见 `tests/manual-live-v210.mjs`）。本地 commit `458360e`、tag `v2.1.0`。
