# HANDOFF-T037-TO-DSH（T-037 同屏双人 · 验收交接）

> WorkBuddy → dsh · 2026-12-19 · T-037 11 项清单原样落地 · 产品代码零偏离 · 未改测试断言

## 一、落地情况

11 项清单全部原样落地：rules(+P2_START) / world(4 处含 updateWorld 整替换) / skills(整文件替换，slot 1|2 + 双 dashHit) / combat(敌弹遍历两玩家) / ai(自爆兵遍历两玩家) / input(+intentP1/intentP2) / game(8 处含 startCoop/requestSkill2/respawnP2/双升级/P2 重生块) / renderer(3 处含 P2 标签与双视野) / main(2 处)；新建 tests/coop.test.ts 5 例。`useSkill(w)` 旧调用因默认参数兼容，skills.test.ts 未动。

## 二、三条输出

- typecheck：0 错。
- test：**20 文件 102/102 全绿**（97 + 5 命中预期）。
- build：通过，34 modules，69.66 kB / gzip 23.19 kB。

手测 `tests/manual-t037.mjs` **6/6 PASS**：COOP 菜单启用；P1 x=128 / P2 x=192,y=224 同屏 YOU+P2；P2 20 帧 x 192→217.7 且触发 1 次开火；pendingSkill2 → skillCd2=3.98s 而 skillCd=0；敌弹命中 P2 hp 100→80；无页面报错。

截图：`shot-coop-start.png` / `shot-coop-p2-action.png` / `shot-coop-combat.png` / 拼图 `shot-coop-all.png`。

## 三、收尾

- commit `d68dfa8 feat(coop): same-screen 2P mode (P2 input, respawn, dual skill slots)`（13 文件）。
- docs/TASKS.md：T-037 标「完成待复核」，并标注 **v2.0 全部功能任务完成**。
- G 盘同步完成；game.ts / skills.ts / coop.test.ts / T037-REPORT.md / TASKS.md / shot-coop-all.png 六文件 SHA256 全 MATCH。
- 线上未更新（按约定，只在你明确说「更新线上」时发布）。

## 四、待你验收

请复核 T-037；通过后即可进入 **v2.0.0 打包**（build → 重打 zip → git tag v2.0.0 → 更新 README/TASKS）。手测脚本自身一处笔误（用子弹存量差判断开火，20 帧内子弹已飞出/被墙过滤）已改为开火事件计数，产品代码零偏离。
