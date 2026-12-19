# T-019 / T-014 交付回报（dsh 出码 → WorkBuddy 落地）

日期：2026-12-19

## 文件清单
### T-019（v1.1.1 收尾）
- `tank-arena-itch-v1.1.1.zip` —— 重打（结构同 v1.0.0：根目录 index.html + assets/）
- `git tag v1.1.1` —— 已创建（指向 ec4d397）
- `docs/TASKS.md` —— T-019 标 v1.1.1 完成

### T-014（无尽 + 每日挑战，dsh 原码逐字照抄）
- `src/types.ts` —— Phase 下加 `GameMode` 类型
- `src/game/world.ts` —— 3 处补丁（import SPAWN_INTERVAL / World 接口加 enemySpeedMul+spawnInterval / createWorld 返回加初值）
- `src/game/systems/spawner.ts` —— 整文件替换（spawnEnemy 用 enemySpeedMul 缩放速度、updateSpawner 用 world.spawnInterval）
- `src/game/game.ts` —— 整文件替换（6 关注册、mode/seed/dailyKey、configure/worldSeed、endless 循环与加难）
- `src/main.ts` —— 插 URL 解析段（toSeed/todayKey，识别 ?mode / ?seed）
- `src/render/renderer.ts` —— 4 处补丁（菜单 drawMenu(game) + 模式行、header stage、scoreboard STAGE 行）
- `tests/mode.test.ts` —— 新建（4 例）
- `tests/manual-modes.mjs` —— 本轮新增手测脚本（真实 main.ts + 三种 URL + 截图 + 断言）
- `docs/TASKS.md` —— T-014 标完成待复核

落地前核对：SPAWN_INTERVAL 已导出、parseLevel 的 enemyQueue 是可变副本（push 安全）、TankStats 四字段与 dsh 构造的 stats 一致、6 个 level json import 名 level01..06 匹配、Game 类型已 import、bus.on 返回退订函数。

## 3 行摘要
1. T-019 v1.1.1 收尾完成：重打 itch zip（内容与 dist 校验一致）、git tag v1.1.1 已打、看板标记完成。
2. T-014 三模式落地：campaign（原版 6 关通关即结束）/ endless（越过末关继续循环，每轮敌人队列 +50%、速度 +15%、刷怪间隔 -0.15s 下限 1s）/ daily（?mode=daily 自动取当天日期、?seed=xxx 自定义，同种子同随机序列）。
3. 全部按 dsh 原码落地，零偏离、零测试改动；47/47 绿，build 通过；三模式手测 PASS。

## 三条输出
```
typecheck → 0 错（tsc --noEmit）
test      → 9 文件 47/47 ✓（原 8 文件 43 + mode.test.ts 4）
build     → 通过（30 模块，34.92 kB / gzip 12.84 kB）
```

## 手测：三模式（tests/manual-modes.mjs，用真实 main.ts 读 URL）
```
默认无参数      → mode=campaign seed=null
?mode=daily     → mode=daily seed=20261219 dailyKey=20261219（今天日期，correct）
?seed=20261219  → mode=daily seed=20261219 dailyKey=20261219
?mode=endless   → mode=endless；loadLevel(6) 后 level=6 speedMul=1.15 spawn=1.85s
结论：PASS —— 三模式行为符合预期
```
截图：
- `shot-daily-menu.png`：菜单显示 `DAILY CHALLENGE 20261219`，PRESS ENTER TO START 正常。
- `shot-endless-wave7.png`：顶部 `ENDLESS WAVE 07`，右下计分板 `WAVE 7`，ENEMY LEFT 15（加难生效），战场正常非白屏。

## 未解决问题
无。

## 提交
- T-019：`chore(release): v1.1.1 itch zip + TASKS board update`（ec4d397）+ tag v1.1.1
- T-014：`feat(mode): endless mode + daily seeded challenge`（dsh 指定 message）
- 单文件试玩版已重新生成（支持 URL 参数），G 盘已同步校验。
- 线上链接未动（等用户说「更新线上」再发布覆盖）。

## v1.2 进度
T-014 ✓ 完成。剩余：T-027 移动端暂停键/HUD → T-015 新敌人 → T-016 技能系统 → T-018 菜单/结算改版 → T-012 等参考图。
