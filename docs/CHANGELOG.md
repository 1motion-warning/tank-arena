# Changelog

## v2.1.0 — 2026-12-19
### 战斗数值
- 敌人成长按定位分化（HP / 速度 / 伤害 / 射速各自增益，速度带硬上限）
- 穿透成长：THE EYE 技能 1–8 级 → 穿透伤害 30%→70%、穿透目标 2→5
- SNIPER 重做：HP 40、移速 20（+2/级，硬上限 40）、射速 2.6s、穿甲弹（贯穿 + 无视护盾）
- 敌人密度上调：同屏 min(10, 4+floor(idx/2))、刷怪间隔 2.0→0.9s、队列 12+idx
- 熔岩护甲（MAGMA COLOSSUS）：存在时减伤 50% 并消耗护甲
### 护盾与道具
- BASTION 技能护盾改为 HP 护盾：HP 30→72（随技能 1–8 级）、时长 1→2s、≤冷却 5/8；穿透弹无视护盾
- 道具 SHIELD：无敌 1.0→2.0s（5 级 MEDAL 升级，150/300/600/1200）
- 道具 DOUBLE：15s → 7.0→12.0s（5 级 MEDAL 升级，150/300/600/1200）
- 新道具：MED-KIT +30HP / SCRAP 箱 +12 / POWER 10s（伤害+25% 弹速+15%）/ RUSH 8s（移速+20% 射速+15%）
- 掉率 6%（残血 10%）、同屏 2 个、存留 12s；同种增益后拾取覆盖；UPGRADE 屏 8 行
### 地图与 BOSS
- 战役 6 → 20 关：5 章 × 4 关（BEACH / SWAMP / DESERT / RUINS / VOLCANO）
- 普通关 21×15 不变；BOSS 关 27×19 大地图 + 镜头跟随
- 5 个 BOSS：COASTAL GUN（扇形三连发+召唤）/ RUIN MECH（导弹预警+砸地+过热）/
BOG CROC（潜行+冲刺）/ DUNE WORM（钻地+8 向震地波）/ MAGMA COLOSSUS（护甲+陨石雨+喷火）
- BOSS 血条 + 预警圈；击杀 BOSS 奖励 SCRAP 30 / MEDAL 10
### 其他
- 炮口跟随移动方向（取消鼠标瞄准 / 自动瞄准）
- 存档 v3：新增 shieldLv / doubleLv；解锁上限 19
- 上线: 2026-12-19 · https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX

## v2.0.3 — 2026-12-19
- 局内新道具 4 种：MED-KIT +30 HP（固定）· SCRAP 箱 +12 · POWER 10s（伤害+25%/弹速+15%）· RUSH 8s（移速+20%/射速+15%）
- 掉率收紧：击杀 6%（残血 10%），同屏最多 2 个，存留 12s；落点不可站立时顺延最近空地
- 增益后拾取覆盖为满时长；COOP 谁捡谁生效
- 面板 BUFF 显示 POWER / RUSH 计时；ABOUT 增加 SCRAP/MEDAL 说明

## v2.0.2 — 2026-12-19
- 玩家（P1/P2）炮口改为跟随车体移动方向（取消鼠标瞄准与自动瞄准），操作更顺手
- 敌方炮台仍保留 360° 慢转 + 对准开火
- 关于页与 README 控制说明同步
- 上线: 2026-12-19 · https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX

## v2.0.1 — 2026-12-19
- 技能等级上限 5 → 8（花费 360 / 900 / 2100 / 4500 / 7200 / 11500 / 18000）
- 玩家六角色坦克造型区分：GALE 梭形速度线 / BASTION 宽体重甲铆钉 / THE EYE 单眼炮塔 / ZEUS 闪电线圈 / SAPPER 工程车 X + 货箱 / FROZE 六边形雪花；炮塔中心角色点缀色（ROLE_ACCENT）
- 敌人造型保持原样（同轮廓、颜色区分）
- 上线: 2026-12-19 · https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX
- 网页端为唯一对外发布形态；不对外打 zip / 单文件试玩版，不出 Release，`dist/` 仅本地备份

## v2.0.0 — 2026-12-19

### 战斗 2.0
- HP / 伤害 / 等级系统；玩家与 6 种敌人（normal / fast / heavy / turret / sniper / bomber）
- 360° 炮塔瞄准（玩家 5 rad/s 限速、敌方炮台 1.2 rad/s 慢转 + 对准才开火），子弹支持角度直飞
- 玩家死亡延迟复活（0.8s / 抢位 0.25s 重试 / 1.5s 清场）

### 角色与技能
- 6 角色：GALE / BASTION / THE EYE / ZEUS / SAPPER / FROZE，各绑定一个 R 键技能
- 角色选择窗（C），单技能槽 + 冷却进度条
- 局外技能 1–5 级（花费 360 / 900 / 2100 / 4500 MEDAL）

### 地图 2.0
- 画布 960×640、战场 21×15、右侧面板 + 底部计分板
- 7 种新地形：草丛（隐身+小眼睛提示）、沼泽（×0.6）、岩浆（触碰 20 伤 / 1s CD）、桥、断桥、岩石、木箱（60 HP）
- 5 套主题配色：NORMANDY BEACH / SWAMP / DESERT VALLEY / RUINS TOWN / VOLCANO，6 关主题地图

### 玩法模式
- CAMPAIGN（6 关，选关带锁 / CLEARED）、ENDLESS（轮次递增）、DAILY（每日固定种子）
- 难度曲线：STAGE_MAX_ENEMIES / SPAWN_BASE / enemyLevel 随关递增

### 经济与成长
- 局内 SCRAP：击杀 4/6/10/10/8/6，过关 +20，30+15(L−1) 自动升级（上限 20 级）
- 局外 MEDAL：击杀 1/2/3/3/3/2，过关 10+2×序号，单局封顶 199，每日首通 +50，无尽每 5 轮 +30
- 技能升级界面（UPGRADE）

### 菜单与存档
- 主菜单：CONTINUE / SOLO / UPGRADE / COOP / LEADERBOARD / ABOUT
- 选关（挂锁 / 通关标记）、今日榜与历史最高榜（各前 5）
- 存档 v3：best / lastRole / lastMode / lastLevel / unlocked / cleared / board / medal / skillLv / dailyDone

### 双人
- 同屏双人 COOP：P1 WASD+Space+R+鼠标，P2 方向键+Enter+Shift，P2 不扣命延迟重生，技能独立冷却

### 移动端
- 左下虚拟摇杆 + 右下 FIRE 按钮 + 可点技能槽 / 暂停按钮；长按连发

### 修复
- 草丛/地形下 AI 目标选择与可见性一致；残影粒子、冲刺撞击、地雷绘制回归
