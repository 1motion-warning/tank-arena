# Tank Arena v2.1.0

线上试玩：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX

白纸黑框风格的 2D 坦克大战：保护基地，消灭全部敌人。纯 Canvas 2D，无运行时依赖，支持键盘与触屏，含同屏双人模式。网页端为唯一对外发布形态；`dist/` 仅作本地备份，不对外打 zip / 单文件试玩版，不出 Release。

## 运行

```bash
npm i
npm run dev      # 本地开发（默认 http://localhost:5173）
npm run typecheck && npm test && npm run build   # 三条验证：27 文件 140/140
npm run build:standalone  # 生成单文件试玩版（仅本地备份，不对外发布）
```

构建产物在 `dist/`（本地备份，不对外发布）。

## 操作

### 单人

| 动作 | 键盘 | 触屏 |
|---|---|---|
| 移动 | WASD / 方向键 | 左下虚拟摇杆 |
| 炮口 | 随移动方向 | 随摇杆方向 |
| 开火 | 空格 | 右下 FIRE 按钮（长按连发） |
| 技能（R 槽） | R | 可点技能槽 |
| 角色选择 | C | 角色选择窗按钮 |
| 确认 / 返回 | Enter / Esc | 点画布 |
| 暂停 / 继续 | P | 暂停按钮 |
| 静音 | M | — |
| 音量 - / + | [ / ] | — |

### 同屏双人（COOP）

| 动作 | P1 | P2 |
|---|---|---|
| 移动 | WASD | 方向键 |
| 开火 | Space | Enter |
| 技能 | R | Shift |
| 炮口 | 随移动方向 | 随方向键方向 |

两人共用角色与技能等级，冷却各自独立；P2 被击毁不扣命，0.8s 后在出生点带护盾重生。P1 生命与基地仍是失败条件。

### 移动端

左下虚拟摇杆 + 右下 FIRE 按钮 + 可点技能槽 / 暂停按钮，长按连发。移动端不支持双人。

## 功能

- **战斗 2.1**：HP / 伤害 / 等级，6 种敌人 + 5 个 BOSS，敌人成长按定位分化（HP / 速度 / 伤害 / 射速各自增益，速度带硬上限），炮口随移动方向、角度直飞子弹，延迟复活与抢位重试
- **角色与技能**：6 角色（GALE / BASTION / THE EYE / ZEUS / SAPPER / FROZE）各带一个 R 技能；局外 1–8 级；BASTION 护盾为 HP 护盾、THE EYE 穿透成长（2→5 目标 / 30%→70%）
- **5 个 BOSS**：COASTAL GUN（扇形三连发 + 召唤）、RUIN MECH（导弹预警 + 砸地 + 过热）、BOG CROC（潜行 + 冲刺）、DUNE WORM（钻地 + 8 向震地波）、MAGMA COLOSSUS（熔岩护甲 + 陨石雨 + 喷火）；BOSS 血条 + 预警圈，击杀奖励 SCRAP 30 / MEDAL 10
- **战役 20 关**：5 章 × 4 关（BEACH / SWAMP / DESERT / RUINS / VOLCANO）；普通关 21×15，BOSS 关 27×19 大地图 + 镜头跟随；选关 4×5 带锁 / CLEARED，解锁上限 19
- **道具**：SHIELD 无敌 2.0s、DOUBLE 双发 7→12s（MEDAL 升级）；新增 MED-KIT +30HP / SCRAP 箱 +12 / POWER 10s / RUSH 8s；掉率 6%（残血 10%）、同屏 2 个、存留 12s
- **玩法模式**：CAMPAIGN（选关带锁 / CLEARED）、ENDLESS（轮次递增，按 20 关循环）、DAILY（每日固定种子）
- **经济成长**：局内 SCRAP 自动升级（30+15(L−1)，上限 20），局外 MEDAL 结算入账（单局封顶 199、每日首通 +50），UPGRADE 升级界面 8 行（6 角色 + SHIELD + DOUBLE）
- **菜单与存档**：CONTINUE / SOLO / UPGRADE / COOP / LEADERBOARD / ABOUT；今日榜与历史最高榜各前 5；存档 v3（新增 shieldLv / doubleLv）
- **双人**：同屏 COOP，双技能槽、P2 无敌重生、敌弹与自爆兵对两人同时生效
- **移动端**：虚拟摇杆、FIRE、技能槽与暂停按钮，长按连发

完整变更见 `docs/CHANGELOG.md`。

## 目录结构

```
tank-arena/
├── index.html / vite.config.ts / package.json
├── build-standalone.mjs          # 单文件试玩版生成脚本
├── src/
│   ├── main.ts / types.ts        # 入口与全局类型契约
│   ├── core/                     # input / loop / eventbus / rng / save
│   ├── game/
│   │   ├── game.ts / world.ts / rules.ts / level.ts / entities.ts
│   │   ├── systems/              # ai / movement / collision / combat / spawner
│   │   │                         # aim / skills / visibility / terrain / fx / powerup
│   │   └── data/levels/          # level01~06.json（21×15 + theme）
│   ├── render/                   # renderer.ts / theme.ts
│   ├── audio/                    # audio.ts
│   └── ui/                       # 触屏 UI
├── tests/                        # Vitest + 手测脚本 manual-*.mjs
├── docs/                         # CHANGELOG / TASKS / DESIGN-v2 / ART / SPEC / ARCH
└── dist/                         # 构建产物
```

## 已知限制

- BOSS 碰撞盒仍 16×16（视觉 ×1.8 放大），判定与外观不完全一致
- 双人仅同屏，不支持在线联机；移动端不支持双人
- 双人模式下敌人主要瞄准 P1（P2 仍会被子弹 / 自爆命中）
- ABOUT 页文案为占位，待补
- 无尽（ENDLESS）按 20 关循环
- 线上未更新（需明确指令后发布）

## 文档

- `docs/CHANGELOG.md` — v2.0.0 完整变更
- `docs/DESIGN-v2.md` — v2 玩法与数值设计
- `docs/TASKS.md` — 任务看板
- `docs/ART.md` — 视觉规范
- `docs/SPEC.md` / `docs/ARCH.md` — 玩法与架构

## License

MIT（代码）。美术全部为 Canvas 程序化绘制，无外部素材。
