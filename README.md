# Tank Arena v2.0.1

线上试玩：https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX

白纸黑框风格的 2D 坦克大战：保护基地，消灭全部敌人。纯 Canvas 2D，无运行时依赖，支持键盘与触屏，含同屏双人模式。网页端为唯一对外发布形态；`dist/` 仅作本地备份，不对外打 zip / 单文件试玩版，不出 Release。

## 运行

```bash
npm i
npm run dev      # 本地开发（默认 http://localhost:5173）
npm run typecheck && npm test && npm run build   # 三条验证：20 文件 102/102
npm run build:standalone  # 生成单文件试玩版（仅本地备份，不对外发布）
```

构建产物在 `dist/`（本地备份，不对外发布）。

## 操作

### 单人

| 动作 | 键盘 | 触屏 |
|---|---|---|
| 移动 | WASD / 方向键 | 左下虚拟摇杆 |
| 瞄准 | 鼠标（5 rad/s 限速转动） | 摇杆方向 |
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
| 瞄准 | 鼠标 | 自动瞄准 |

两人共用角色与技能等级，冷却各自独立；P2 被击毁不扣命，0.8s 后在出生点带护盾重生。P1 生命与基地仍是失败条件。

### 移动端

左下虚拟摇杆 + 右下 FIRE 按钮 + 可点技能槽 / 暂停按钮，长按连发。移动端不支持双人。

## 功能

- **战斗 2.0**：HP / 伤害 / 等级，6 种敌人，360° 炮塔瞄准与角度直飞子弹，延迟复活与抢位重试
- **角色与技能**：6 角色（GALE / BASTION / THE EYE / ZEUS / SAPPER / FROZE）各带一个 R 技能；局外 1–5 级，花费 360 / 900 / 2100 / 4500 MEDAL
- **地图 2.0**：960×640 画布、21×15 战场、7 种新地形（草丛隐身、沼泽减速、岩浆伤害、桥 / 断桥、岩石、木箱）、5 套主题配色的 6 关地图
- **玩法模式**：CAMPAIGN（选关带锁 / CLEARED）、ENDLESS（轮次递增）、DAILY（每日固定种子）
- **经济成长**：局内 SCRAP 自动升级（30+15(L−1)，上限 20），局外 MEDAL 结算入账（单局封顶 199、每日首通 +50），UPGRADE 升级界面
- **菜单与存档**：CONTINUE / SOLO / UPGRADE / COOP / LEADERBOARD / ABOUT；今日榜与历史最高榜各前 5；存档 v3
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

- 双人仅同屏，不支持在线联机；移动端不支持双人
- 双人模式下敌人主要瞄准 P1（P2 仍会被子弹 / 自爆命中）
- ABOUT 页文案为占位，待补
- 遗留：`playerLevel(score)` 旧函数保留未用（v2.1 清理）；`best` 存在旧 key 与 v3 双写
- 线上未更新（需明确指令后发布）

## 文档

- `docs/CHANGELOG.md` — v2.0.0 完整变更
- `docs/DESIGN-v2.md` — v2 玩法与数值设计
- `docs/TASKS.md` — 任务看板
- `docs/ART.md` — 视觉规范
- `docs/SPEC.md` / `docs/ARCH.md` — 玩法与架构

## License

MIT（代码）。美术全部为 Canvas 程序化绘制，无外部素材。
