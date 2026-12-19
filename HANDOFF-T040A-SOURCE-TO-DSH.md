# T-040a 回贴原文（只贴，不改）

> 以下 4 段均从当前工作区文件逐字提取，未做任何修改。
> 两处命名差异供对齐：类型名实际为 `PowerupType`（非 `PowerupKind`）；`World` 接口实际位于 `src/game/world.ts`（不在 `types.ts`）。

## 1. src/game/systems/powerup.ts（全文，79 行）

```ts
import type { Powerup, PowerupType } from '../../types';
import type { World } from '../world';
import { FIELD_H, FIELD_W, GRENADE_DMG } from '../rules';
import { rectOverlap, tankHitbox } from './collision';
import { explode } from './fx';

export const POWERUP_TTL = 12;
export const DROP_CHANCE = 0.15;
export const SHIELD_TIME = 8;
export const DOUBLE_SHOT_TIME = 15;
export const GRENADE_RADIUS = 80;   // 5 格（逻辑像素）

const TYPES: PowerupType[] = ['shield', 'doubleShot', 'grenade'];

function hurtEnemy(world: World, e: import('../../types').Tank, dmg: number): void {
  e.hp -= dmg;
  if (e.hp <= 0) {
    e.alive = false;
    explode(world, e.x + 8, e.y + 8);
    world.bus.emit('tank:destroyed', { id: e.id, x: e.x + 8, y: e.y + 8, team: e.team, kind: e.kind });
  } else {
    world.bus.emit('tank:hit', { id: e.id, hp: e.hp });
  }
}

/** 击杀敌人时按概率掉落（cx, cy 为敌人中心像素坐标） */
export function maybeDropPowerup(world: World, cx: number, cy: number): void {
  if (world.rng.next() >= DROP_CHANCE) return;
  const type = TYPES[world.rng.int(0, TYPES.length - 1)];
  const x = Math.max(0, Math.min(FIELD_W - 16, cx - 8));
  const y = Math.max(0, Math.min(FIELD_H - 16, cy - 8));
  const id = world.nextId++;
  world.powerups.push({ id, type, x, y, ttl: POWERUP_TTL });
  world.bus.emit('powerup:spawn', { id, type });
}

export function updatePowerups(world: World, dt: number): void {
  if (world.powerups.length === 0) return;
  const keep: Powerup[] = [];
  for (const p of world.powerups) {
    p.ttl -= dt;
    if (p.ttl <= 0) {
      world.bus.emit('powerup:expire', { id: p.id });
      continue;
    }
    const box = { x: p.x, y: p.y, w: 16, h: 16 };
    if (world.player.alive && rectOverlap(box, tankHitbox(world.player))) {
      applyPowerup(world, p);
      world.bus.emit('powerup:pickup', { id: p.id, type: p.type });
      continue;
    }
    keep.push(p);
  }
  world.powerups = keep;
}

export function applyPowerup(world: World, p: Powerup): void {
  if (p.type === 'shield') {
    world.player.shield = SHIELD_TIME;
    return;
  }
  if (p.type === 'doubleShot') {
    world.doubleShot = DOUBLE_SHOT_TIME;
    return;
  }

  // 手雷（T-024）：以玩家为中心，GRENADE_RADIUS 内的敌人受到 GRENADE_DMG 伤害
  const cx = world.player.x + 8;
  const cy = world.player.y + 8;
  const r2 = GRENADE_RADIUS * GRENADE_RADIUS;
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const dx = e.x + 8 - cx;
    const dy = e.y + 8 - cy;
    if (dx * dx + dy * dy > r2) continue;
    hurtEnemy(world, e, GRENADE_DMG);
  }
  world.shake = Math.max(world.shake, 5);
}
```

## 2. src/types.ts 的 Powerup 定义 + World 中相关字段

### 2a. src/types.ts 第 1–10 行（含 `PowerupType`）

```ts
export type Dir = 0 | 1 | 2 | 3;
export type Team = 'player' | 'enemy';
export type EnemyType = 'normal' | 'fast' | 'heavy' | 'turret' | 'sniper' | 'bomber';
export type PowerupType = 'shield' | 'doubleShot' | 'grenade';
export type SkillId = 'dash' | 'shield' | 'pierce' | 'artillery' | 'mine' | 'slow';
export type RoleId = 'gale' | 'bastion' | 'eye' | 'zeus' | 'sapper' | 'froze';
export type Phase = 'menu' | 'roleSelect' | 'levelSelect' | 'upgrade' | 'board' | 'about' | 'playing' | 'paused' | 'levelClear' | 'gameOver';
export type GameMode = 'campaign' | 'endless' | 'daily';
export type ThemeId = 'beach' | 'swamp' | 'volcano' | 'desert' | 'ruins';
export type MenuItemId = 'continue' | 'solo' | 'upgrade' | 'coop' | 'board' | 'about';
```

### 2b. src/types.ts 第 74–80 行（`Powerup` 定义）

```ts
export interface Powerup {
  id: number;
  type: PowerupType;
  x: number;
  y: number;
  ttl: number;
}
```

### 2c. src/game/world.ts 第 18–56 行（`World` 接口全文，含 `powerups` / `doubleShot` 字段）

```ts
export interface World {
  level: ParsedLevel;
  grid: number[][];
  brickMask: number[][];
  theme: ThemeId;
  crateHp: number[][];
  bushIds: number[][];
  lavaCd: number;
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  powerups: Powerup[];
  particles: Particle[];
  mines: Mine[];
  spawnIndex: number;
  spawnTimer: number;
  shake: number;
  baseDestroyed: boolean;
  doubleShot: number;
  enemySpeedMul: number;
  spawnInterval: number;
  maxEnemies: number;
  enemyLevel: number;
  role: RoleId;
  skillId: SkillId;
  skillLv: number;
  skillCd: number;
  dashTimer: number;
  slowTimer: number;
  slowMul: number;
  pendingSkill: boolean;
  player2: Tank | null;
  skillCd2: number;
  dashTimer2: number;
  pendingSkill2: boolean;
  nextId: number;
  rng: Rng;
  bus: EventBus<GameEvents>;
}
```

## 3. src/render/renderer.ts 第 709–732 行（`drawPowerups` 方法全文，含现有 shield / doubleShot / grenade 图标画法）

```ts
  private drawPowerups(ctx: CanvasRenderingContext2D, w: World): void {
    const S = SCALE;
    for (const p of w.powerups) {
      if (p.ttl < 3 && Math.floor(p.ttl * 8) % 2 === 0) continue;
      const color = p.type === 'shield' ? TANK_COLORS.fast
        : p.type === 'doubleShot' ? TANK_COLORS.player
        : TANK_COLORS.normal;
      const glyph = p.type === 'shield' ? 'S' : p.type === 'doubleShot' ? 'D' : 'G';
      const x = p.x * S;
      const y = p.y * S;
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = STYLE.outline;
      roundRectPath(ctx, x, y, 16 * S, 16 * S, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = WHITE;
      ctx.font = `700 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, x + 8 * S, y + 8 * S + 1);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
```

## 4. 掉落触发点

**结论：`src/game/systems/combat.ts` 的 `killTank()` 末尾第 184 行调用 `maybeDropPowerup(world, t.x + 8, t.y + 8)`；不是 spawner.ts，也不是 bus 回调。**
`maybeDropPowerup` 定义在 `src/game/systems/powerup.ts` 第 27–35 行（见第 1 段）。

### 4a. src/game/systems/combat.ts 第 9 行（import）

```ts
import { maybeDropPowerup } from './powerup';
```

### 4b. src/game/systems/combat.ts 第 178–185 行（`killTank` 全文）

```ts
export function killTank(world: World, t: Tank): void {
  if (!t.alive) return;
  t.alive = false;
  explode(world, t.x + 8, t.y + 8);
  world.shake = Math.max(world.shake, 4);
  world.bus.emit('tank:destroyed', { id: t.id, x: t.x + 8, y: t.y + 8, team: t.team, kind: t.kind });
  if (t.team === 'enemy') maybeDropPowerup(world, t.x + 8, t.y + 8);
}
```

### 4c. `killTank` 的调用方（供定位，非掉落点）

- `src/game/systems/combat.ts:140`（子弹命中）
- `src/game/systems/ai.ts:294`（自爆兵）
- `src/game/game.ts:452`（调试/关卡逻辑）
