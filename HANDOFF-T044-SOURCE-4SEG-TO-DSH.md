# T-044 出码前置：4 段现有代码原文（只贴不改）→ dsh

> 按 dsh 指令回贴，未作任何改动。行号基于当前 main（commit c4c8592）。

## 1. `src/game/systems/ai.ts` 全文

```ts
import type { Dir, Tank } from '../../types';
import {
  DIRS, TILE, TURRET_AIM_TOL, TURRET_TURN_RATE,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_GRASS, TILE_STEEL, TILE_WATER,
  TILE_SWAMP, TILE_BRIDGE, TILE_LAVA, TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE,
} from '../rules';
import type { World } from '../world';
import { canPlace, tryMove } from './movement';
import { damageTank, fire, killTank } from './combat';
import { turnToward } from './aim';
import { canSee } from './visibility';
import { terrainSpeedMul } from './terrain';

/** 流场：每格到目标（基地相邻格 / 玩家所在格）的最小代价，不可达为 -1。 */
export interface FlowField {
  dist: number[][];
}

const COST_OPEN = 1;
const COST_BRICK = 5;
export const AIM_PLAYER_RADIUS = 5;

function passCost(t: number): number {
  if (t === TILE_EMPTY || t === TILE_GRASS) return COST_OPEN;
  if (t === TILE_SWAMP || t === TILE_BRIDGE) return COST_OPEN;
  if (t === TILE_BRICK || t === TILE_CRATE) return COST_BRICK;
  return -1; // STEEL / WATER / BASE / LAVA / BRIDGE_BROKEN / ROCK
}

export function buildFlowField(grid: number[][], targetTx: number, targetTy: number): FlowField {
  const rows = grid.length;
  const cols = grid[0].length;
  const dist: number[][] = Array.from({ length: rows }, () => Array<number>(cols).fill(-1));

  const sources: Array<[number, number]> = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as Array<[number, number]>)
    .map(([dx, dy]) => [targetTx + dx, targetTy + dy] as [number, number])
    .filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && passCost(grid[y][x]) >= 0);
  for (const [x, y] of sources) dist[y][x] = 0;

  const visited = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  for (;;) {
    let bx = -1;
    let by = -1;
    let bd = Infinity;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!visited[y][x] && dist[y][x] >= 0 && dist[y][x] < bd) {
          bd = dist[y][x];
          bx = x;
          by = y;
        }
      }
    }
    if (bx < 0) break;
    visited[by][bx] = true;
    for (let d = 0; d < 4; d++) {
      const nx = bx + DIRS[d][0];
      const ny = by + DIRS[d][1];
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (visited[ny][nx]) continue;
      const c = passCost(grid[ny][nx]);
      if (c < 0) continue;
      const nd = bd + c;
      if (dist[ny][nx] < 0 || nd < dist[ny][nx]) dist[ny][nx] = nd;
    }
  }
  return { dist };
}

interface FlowCache {
  base: FlowField | null;
  player: FlowField | null;
  playerKey: string;
}

const caches = new WeakMap<World, FlowCache>();

function getCache(world: World): FlowCache {
  let c = caches.get(world);
  if (!c) {
    c = { base: null, player: null, playerKey: '' };
    caches.set(world, c);
    world.bus.on('tile:hit', (p) => {
      if (p.destroyed) {
        const cur = caches.get(world);
        if (cur) {
          cur.base = null;
          cur.player = null;
        }
      }
    });
  }
  return c;
}

function tileOf(t: Tank): [number, number] {
  return [Math.floor((t.x + 8) / TILE), Math.floor((t.y + 8) / TILE)];
}

export function getFlowField(world: World, aimBase: boolean): FlowField {
  const c = getCache(world);
  if (aimBase) {
    if (!c.base) c.base = buildFlowField(world.grid, world.base.tx, world.base.ty);
    return c.base;
  }
  const [px, py] = tileOf(world.player);
  const key = `${px},${py}`;
  if (c.playerKey !== key) {
    c.player = null;
    c.playerKey = key;
  }
  if (!c.player) c.player = buildFlowField(world.grid, px, py);
  return c.player;
}

function distAt(f: FlowField, tx: number, ty: number): number {
  const rows = f.dist.length;
  const cols = rows > 0 ? f.dist[0].length : 0;
  if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return -1;
  return f.dist[ty][tx];
}

function canStep(world: World, t: Tank, d: Dir): boolean {
  const others = world.enemies.filter(o => o !== t && o.alive);
  if (world.player.alive) others.push(world.player);
  const nx = Math.max(0, Math.min(world.cols * TILE - 16, t.x + DIRS[d][0] * 6));
  const ny = Math.max(0, Math.min(world.rows * TILE - 16, t.y + DIRS[d][1] * 6));
  return canPlace(world.grid, nx, ny, others);
}

/**
 * 目标动态加权（T-023）：返回 true = 冲基地，false = 追玩家。
 * 每次思考重算，不再一次性锁定；5 格内必追玩家。
 */
export function pickAim(world: World, t: Tank): boolean {
  if (!world.player.alive) return true;
  if (!canSee(world, t, world.player)) return true;   // ← 新增：看不见就冲基地
  const [px, py] = tileOf(world.player);
  const [tx, ty] = tileOf(t);
  const dPlayer = Math.abs(px - tx) + Math.abs(py - ty);
  const dBase = Math.abs(world.base.tx - tx) + Math.abs(world.base.ty - ty);
  if (dPlayer <= AIM_PLAYER_RADIUS) return false;
  const pPlayer = dPlayer < dBase ? 0.6 : 0.25;
  return world.rng.next() >= pPlayer;
}

/** 有直线视野的目标：先玩家后基地 */
function losTarget(world: World, e: Tank): Dir | null {
  if (world.player.alive && canSee(world, e, world.player)) {
    const d = losDirTo(world, e, world.player.x, world.player.y);
    if (d !== null) return d;
  }
  return losDirTo(world, e, world.base.tx * TILE, world.base.ty * TILE);
}

/** 沿流场梯度下降选方向；更近但被砖挡 → 面向砖墙（配合 brickAhead 持续开火）。 */
export function chooseDir(world: World, t: Tank): Dir {
  return chooseDirAim(world, t, pickAim(world, t));
}

function chooseDirAim(world: World, t: Tank, aimBase: boolean): Dir {
  const f = getFlowField(world, aimBase);
  const [tx, ty] = tileOf(t);
  const cur = distAt(f, tx, ty);

  if (cur === 0) {
    for (let i = 0; i < 4; i++) {
      const d = i as Dir;
      const nx = tx + DIRS[d][0];
      const ny = ty + DIRS[d][1];
      if (nx >= 0 && ny >= 0 && nx < world.cols && ny < world.rows && world.grid[ny][nx] === TILE_BASE) return d;
    }
    return t.dir;
  }

  let bestDir: Dir = t.dir;
  let bestVal = cur < 0 ? Infinity : cur;
  let blockDir: Dir | null = null;
  let blockVal = Infinity;

  for (let i = 0; i < 4; i++) {
    const d = i as Dir;
    const v = distAt(f, tx + DIRS[d][0], ty + DIRS[d][1]);
    if (v < 0) continue;
    if (canStep(world, t, d)) {
      if (v < bestVal) { bestVal = v; bestDir = d; }
    } else if (v < blockVal && v < cur) {
      blockVal = v;
      blockDir = d;
    }
  }

  if (bestVal < cur) return bestDir;
  if (blockDir !== null) return blockDir;
  for (let i = 0; i < 4; i++) {
    const d = i as Dir;
    if (canStep(world, t, d)) return d;
  }
  return t.dir;
}

function brickAhead(world: World, t: Tank): boolean {
  const [dx, dy] = DIRS[t.dir];
  const tx = Math.floor((t.x + 8 + dx * 10) / TILE);
  const ty = Math.floor((t.y + 8 + dy * 10) / TILE);
  return tx >= 0 && ty >= 0 && tx < world.cols && ty < world.rows && world.grid[ty][tx] === TILE_BRICK;
}

function clearLine(world: World, cx: number, cy: number, tx: number, ty: number, dir: Dir): boolean {
  let x = Math.floor(cx / TILE);
  let y = Math.floor(cy / TILE);
  const toTx = Math.floor(tx / TILE);
  const toTy = Math.floor(ty / TILE);
  for (let i = 0; i < 32; i++) {
    x += DIRS[dir][0];
    y += DIRS[dir][1];
    if (x < 0 || y < 0 || x >= world.cols || y >= world.rows) return false;
    if (x === toTx && y === toTy) return true;
    const g = world.grid[y][x];
    if (g === TILE_BRICK || g === TILE_STEEL || g === TILE_WATER || g === TILE_BASE) return false;
  }
  return false;
}

/** 直线视野（T-022）：同排/同列且无遮挡时返回朝向，否则 null。 */
export function losDirTo(world: World, from: Tank, toX: number, toY: number): Dir | null {
  const cx = from.x + 8;
  const cy = from.y + 8;
  const tx = toX + 8;
  const ty = toY + 8;

  if (Math.abs(cx - tx) < 8) {
    const dir: Dir = ty > cy ? 2 : 0;
    if (clearLine(world, cx, cy, tx, ty, dir)) return dir;
  }
  if (Math.abs(cy - ty) < 8) {
    const dir: Dir = tx > cx ? 1 : 3;
    if (clearLine(world, cx, cy, tx, ty, dir)) return dir;
  }
  return null;
}

export function updateEnemy(world: World, e: Tank, dt: number): void {
  if (e.kind === 'turret') { updateTurret(world, e, dt); return; }
  if (e.kind === 'bomber') { updateBomber(world, e, dt); return; }

  e.aiTimer -= dt;
  if (e.aiTimer <= 0) {
    e.aiTimer = 0.4 + world.rng.next() * 0.6;
    e.dir = chooseDir(world, e);
  }
  const others = world.enemies.filter(o => o !== e && o.alive);
  if (world.player.alive) others.push(world.player);
  tryMove(world.grid, e, e.dir, (world.slowTimer > 0 ? dt * world.slowMul : dt) * terrainSpeedMul(world, e), others);

  // 开火：视野内 → 转向必开火；狙击手只吃视野；其余保留撞砖 + 3% 随机
  if (e.cd <= 0) {
    const d = losTarget(world, e);
    if (d !== null) {
      e.dir = d;
      fire(world, e);
    } else if (e.kind !== 'sniper' && (brickAhead(world, e) || world.rng.next() < 0.03)) {
      fire(world, e);
    }
  }
}

/** 炮台（T-032）：原地不动，炮塔缓慢转向玩家/基地，对准才开火 */
function updateTurret(world: World, e: Tank, dt: number): void {
  const tx = world.player.alive ? world.player.x + 8 : world.base.tx * TILE + 8;
  const ty = world.player.alive ? world.player.y + 8 : world.base.ty * TILE + 8;
  const want = Math.atan2(ty - (e.y + 8), tx - (e.x + 8));
  e.aim = turnToward(e.aim ?? want, want, TURRET_TURN_RATE * dt);

  if (e.cd <= 0) {
    let diff = want - e.aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < TURRET_AIM_TOL) fire(world, e);
  }
}

/** 自爆兵：直扑玩家；接触（<14px）即自爆并击杀玩家（护盾免伤） */
function updateBomber(world: World, e: Tank, dt: number): void {
  e.aiTimer -= dt;
  if (e.aiTimer <= 0) {
    e.aiTimer = 0.3;
    e.dir = chooseDirAim(world, e, !world.player.alive);
  }
  const others = world.enemies.filter(o => o !== e && o.alive);
  if (world.player.alive) others.push(world.player);
  tryMove(world.grid, e, e.dir, (world.slowTimer > 0 ? dt * world.slowMul : dt) * terrainSpeedMul(world, e), others);

  for (const pt of [world.player, world.player2]) {
    if (!pt || !pt.alive) continue;
    if (Math.abs(pt.x - e.x) < 14 && Math.abs(pt.y - e.y) < 14) {
      const dmg = e.dmg;
      killTank(world, e);
      if (pt.shield <= 0) damageTank(world, pt, dmg);
      break;
    }
  }
}
```

## 2. `src/game/game.ts` — `loadLevel()`（L309–356）

```ts
  loadLevel(i: number): void {
    const base = LEVEL_FILES[i % LEVEL_FILES.length];
    const parsed = parseLevel(base);
    const cycle = Math.floor(i / LEVEL_FILES.length);
    const idx = i % LEVEL_FILES.length;

    if (this.mode === 'endless' && cycle > 0) {
      const extra = Math.ceil(parsed.enemyQueue.length * ENDLESS_EXTRA_RATIO * cycle);
      for (let k = 0; k < extra; k++) {
        parsed.enemyQueue.push(k % 3 === 2 ? 'heavy' : k % 2 === 0 ? 'normal' : 'fast');
      }
    }

    // 队列长度下限（12 + idx）
    const want = stageQueueLength(idx);
    while (parsed.enemyQueue.length < want) {
      parsed.enemyQueue.push(parsed.enemyQueue.length % 3 === 0 ? 'fast' : 'normal');
    }

    const world = createWorld(parsed, this.bus, this.worldSeed(i), this.role);

    world.enemyLevel = 1 + Math.floor(idx / 2) + cycle;
    world.spawnInterval = Math.max(
      this.mode === 'endless' ? 0.8 : 0.9,
      stageSpawnInterval(idx) - (this.mode === 'endless' ? ENDLESS_SPAWN_STEP * cycle : 0),
    );
    world.maxEnemies = Math.min(10, stageMaxEnemies(idx) + (this.mode === 'endless' ? cycle : 0));
    world.enemySpeedMul = this.mode === 'endless' && cycle > 0
      ? Math.min(1.8, 1 + cycle * ENDLESS_SPEED_STEP)
      : 1;
    world.doubleLv = getDoubleLv(this.meta);
    world.shieldLv = getShieldLv(this.meta);

    this.world = world;
    this.levelIndex = i;
    this.respawnTimer = 0;
    this.respawnWait = 0;

    this.applyRunLevel(world.player);
    world.player.hp = world.player.maxHp;
    world.skillLv = getSkillLv(this.meta, this.role);

    if (this.coop) {
      const s2 = roleStats(this.role, this.runLevel);
      world.player2 = makeTank(world.nextId++, 'player', world.p2Start.tx * TILE, world.p2Start.ty * TILE, 'player', s2, { level: this.runLevel, role: this.role, aim: -Math.PI / 2 });
      world.player2.hp = world.player2.maxHp;
    }
  }
```

## 3. `src/game/game.ts` — `isLevelClear()`（L460–462）

```ts
  private isLevelClear(w: World): boolean {
    return w.spawnIndex >= w.level.enemyQueue.length && w.enemies.every(e => !e.alive);
  }
```

## 4. `src/render/renderer.ts` — `drawPanel` 前 40 行（L1086–1125）

```ts
  private drawPanel(game: Game, w: World): void {
    const ctx = this.ctx;
    const { x, y, w: pw, h: ph } = PANEL;

    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.panelBorder;
    ctx.strokeRect(x, y, pw, ph);

    ctx.fillStyle = INK;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 14px ${FONT}`;
    ctx.fillText('TANKS', x + 10, y + 10);

    ctx.fillStyle = INK_SOFT;
    ctx.font = `400 8px ${FONT}`;
    ctx.fillText('win = last tank standing', x + 10, y + 30);

    const divider = (dy: number): void => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, dy);
      ctx.lineTo(x + pw, dy);
      ctx.stroke();
    };

    divider(y + 44);

    ctx.textBaseline = 'middle';
    let rowY = y + 60;
    for (const k of KIND_LIST) {
      const alive = w.enemies.filter(e => e.alive && e.kind === k).length;
      const total = w.level.enemyQueue.filter(q => q === k).length;

      ctx.fillStyle = TANK_COLORS[k];
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.fillRect(x + 10, rowY - 6, 12, 12);
      ctx.strokeRect(x + 10, rowY - 6, 12, 12);
```

## 5. `src/render/renderer.ts` — `drawTank` 开头 30 行（L838–867）

```ts
  private drawTank(ctx: CanvasRenderingContext2D, t: Tank, nameOverride?: string): void {
    const S = SCALE;
    const cx = (t.x + 8) * S;
    const cy = (t.y + 8) * S;
    const half = STYLE.tankHalf;
    const body = TANK_COLORS[t.kind] ?? TANK_COLORS.player;
    const role: RoleId = t.role ?? 'gale';
    const accent = t.team === 'player' ? ROLE_ACCENT[role] : body;
    const DIR4: ReadonlyArray<readonly [number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const [dx, dy] = DIR4[t.dir];

    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = STYLE.outline;

    /* ---- 炮管 ---- */
    const bl = STYLE.barrelLen
      + (t.kind === 'turret' ? 6 : t.kind === 'sniper' ? 4 : 0)
      + (t.team === 'player' ? (role === 'eye' ? 4 : role === 'zeus' ? 2 : role === 'sapper' ? -2 : 0) : 0);
    const bw = Math.max(3, STYLE.barrelWidth
      + (t.kind === 'heavy' ? 2 : t.kind === 'fast' || t.kind === 'sniper' ? -1 : 0)
      + (t.team === 'player' ? (role === 'bastion' || role === 'zeus' ? 2 : role === 'gale' || role === 'eye' || role === 'froze' ? -1 : 0) : 0));
    ctx.fillStyle = body;
    const aimed = typeof t.aim === 'number' && (t.team === 'player' || t.kind === 'turret');
    if (aimed) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t.aim as number);
      roundRectPath(ctx, 0, -bw / 2, bl + 2, bw, 2);
      ctx.fill();
```
