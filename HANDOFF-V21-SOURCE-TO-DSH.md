# v2.1 前置回贴：5 段现有代码原文（只贴，不改）

> 以下均从当前工作区逐字提取，未做任何修改。当前工作区含 T-040a 已落地代码（未影响下列段落逻辑）。

## 1. src/game/systems/combat.ts 第 142–150 行（`damageTank` 全文，HP 护盾插入点）

```ts
export function damageTank(world: World, t: Tank, dmg: number): void {
  if (!t.alive) return;
  t.hp -= dmg;
  if (t.hp <= 0) {
    killTank(world, t);
  } else {
    world.bus.emit('tank:hit', { id: t.id, hp: t.hp });
  }
}
```

## 2. src/types.ts 第 36–57 行（`Tank` 接口全文，加 shieldHp / shieldT）

```ts
export interface Tank {
  id: number;
  team: Team;
  kind: 'player' | EnemyType;
  role?: RoleId;
  x: number;
  y: number;
  dir: Dir;
  speed: number;
  hp: number;
  maxHp: number;
  dmg: number;
  level: number;
  cd: number;
  alive: boolean;
  fireRate: number;
  bulletSpeed: number;
  maxBullets: number;
  shield: number;
  aiTimer: number;
  aim?: number;
}
```

## 3. src/render/renderer.ts 第 963–1006 行（`drawTank` 内 血条 / 护盾环 / 名字 三段，连续原文）

```ts
    /* ---- 血条（保留原有：血不满才画、车体下方） ---- */
    if (t.hp < t.maxHp) {
      const hpW = 24;
      const hpH = 3;
      const hpX = cx - hpW / 2;
      const hpY = cy + half + 3;
      const ratio = Math.max(0, Math.min(1, t.hp / Math.max(1, t.maxHp)));
      ctx.fillStyle = WHITE;
      ctx.fillRect(hpX, hpY, hpW, hpH);
      ctx.fillStyle = t.team === 'player' ? TANK_COLORS.player : body;
      ctx.fillRect(hpX, hpY, hpW * ratio, hpH);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.strokeRect(hpX, hpY, hpW, hpH);
      ctx.lineWidth = STYLE.outline;
    }

    /* ---- 护盾环（保留原有虚线样式） ---- */
    if (t.shield > 0) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, half + STYLE.nameGap, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = STYLE.outline;
    }

    /* ---- 头顶名字（保留原有左右收边 + 顶部放不下时改到下方） ---- */
    const label = nameOverride ?? (t.team === 'player' ? 'YOU' : t.kind.toUpperCase());
    ctx.fillStyle = INK;
    ctx.font = `600 ${STYLE.nameFont}px ${FONT}`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(label).width;
    const lx = Math.max(tw / 2 + 3, Math.min(FIELD_SX - tw / 2 - 3, cx));
    const ly = cy - half - STYLE.nameGap;
    if (ly - STYLE.nameFont < 2) {
      ctx.textBaseline = 'top';
      ctx.fillText(label, lx, cy + half + 4);
    } else {
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, lx, ly);
    }
```

## 4. src/game/systems/skills.ts 第 12–32 行（`useSkill` 头部 + shield 分支）

```ts
/** 释放当前角色技能：who 默认 P1；slot=2 用 P2 的冷却槽 */
export function useSkill(world: World, who: Tank = world.player, slot: 1 | 2 = 1): boolean {
  if (!who.alive) return false;
  const cdNow = slot === 2 ? world.skillCd2 : world.skillCd;
  if (cdNow > 0) return false;

  const id = world.skillId;
  const mult = skillMult(world.skillLv);
  const cd = skillCd(id, world.skillLv, world.role);
  if (slot === 2) world.skillCd2 = cd;
  else world.skillCd = cd;

  if (id === 'dash') {
    if (slot === 2) world.dashTimer2 = DASH_TIME * mult;
    else world.dashTimer = DASH_TIME * mult;
    return true;
  }
  if (id === 'shield') {
    who.shield = SKILL_SHIELD_TIME * mult;
    return true;
  }
```

## 5. 6 个 level0X.json 的 `enemyQueue`（按文件顺序，数组原样）

### src/data/levels/level01.json

```json
["normal", "normal", "fast", "normal", "normal", "fast", "normal", "normal", "fast", "normal"]
```
### src/data/levels/level02.json

```json
["normal", "fast", "normal", "heavy", "normal", "fast", "normal", "normal", "heavy", "fast", "normal", "normal"]
```
### src/data/levels/level03.json

```json
["normal", "fast", "heavy", "normal", "fast", "normal", "heavy", "fast", "normal", "heavy", "fast", "normal", "heavy", "fast"]
```
### src/data/levels/level04.json

```json
["fast", "normal", "fast", "heavy", "normal", "fast", "normal", "heavy", "fast", "normal", "fast", "heavy"]
```
### src/data/levels/level05.json

```json
["fast", "fast", "heavy", "normal", "fast", "heavy", "fast", "normal", "heavy", "fast", "fast", "heavy", "normal", "fast", "heavy", "turret", "sniper"]
```
### src/data/levels/level06.json

```json
["heavy", "fast", "heavy", "fast", "normal", "heavy", "fast", "heavy", "fast", "heavy", "normal", "fast", "heavy", "fast", "heavy", "fast", "turret", "sniper", "bomber", "bomber"]
```

## 备注（未解决问题，供 dsh 出包时一并处理）

- T-040a 的 `src/render/renderer.ts:719-724` 仍有 6 处 TS2322（`let color = TANK_COLORS.normal` 被推断为字面量类型），typecheck/build 红、dist 未重建。按约定未改出码，已在 `HANDOFF-T040A-TO-DSH.md` 原样报告；本轮 v2.1 归档也未改产品代码。
- 本轮只归档 `docs/DESIGN-v2.1.md` + 追加 TASKS 任务行 + 回贴原文，未实现 T-041。
