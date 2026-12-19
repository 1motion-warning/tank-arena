import type { Dir, EnemyType, Tank } from '../../types';
import {
  BOSS_FAN_DEG, BOSS_FAN_SHOTS, BOSS_WARN_TIME,
  COASTAL_SUMMON_COUNT, COASTAL_SUMMON_INTERVAL, DIRS,
  RUIN_MISSILE_COUNT, RUIN_MISSILE_DMG, RUIN_MISSILE_INTERVAL, RUIN_MISSILE_RADIUS,
  RUIN_OVERHEAT_RATIO, RUIN_SLAM_DMG, RUIN_SLAM_INTERVAL, RUIN_SLAM_RADIUS, RUIN_SLAM_WARN,
  TILE, TURRET_AIM_TOL, TURRET_TURN_RATE, tankStats,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_GRASS, TILE_STEEL, TILE_WATER,
  TILE_SWAMP, TILE_BRIDGE, TILE_LAVA, TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE,
} from '../rules';
import type { World } from '../world';
import { makeTank } from '../entities';
import { canPlace, tryMove } from './movement';
import { damageTank, fire, killTank } from './combat';
import { turnToward } from './aim';
import { canSee } from './visibility';
import { terrainSpeedMul } from './terrain';
import { addWarn } from './boss';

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
  if (e.kind === 'coastalGun') { updateCoastalGun(world, e, dt); return; }
  if (e.kind === 'ruinMech') { updateRuinMech(world, e, dt); return; }
  if (e.kind === 'bogCroc') { updateBogCroc(world, e, dt); return; }
  if (e.kind === 'duneWorm') { updateDuneWorm(world, e, dt); return; }
  if (e.kind === 'magmaColossus') { updateMagmaColossus(world, e, dt); return; }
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

function spawnEnemyBullet(world: World, e: Tank, angle: number, speed: number, dmg: number): void {
  world.bullets.push({
    id: world.nextId++,
    x: e.x + 8 + Math.cos(angle) * 14 - 2,
    y: e.y + 8 + Math.sin(angle) * 14 - 2,
    dir: 0,
    angle,
    speed,
    team: 'enemy',
    ownerId: e.id,
    alive: true,
    dmg,
  });
}

function summonMinion(world: World, kind: EnemyType): void {
  const spawn = world.spawns[world.rng.int(0, world.spawns.length - 1)];
  const x = spawn[0] * TILE;
  const y = spawn[1] * TILE;
  const others = world.enemies.filter(o => o.alive);
  if (world.player.alive) others.push(world.player);
  if (!canPlace(world.grid, x, y, others)) return;
  const stats = tankStats(kind, world.enemyLevel);
  world.enemies.push(makeTank(world.nextId++, 'enemy', x, y, kind, stats, { level: world.enemyLevel }));
}

/** COASTAL GUN：固定巨炮，炮塔慢转 + 扇形 3 连发 + 每 8s 召 2 个 FAST */
function updateCoastalGun(world: World, e: Tank, dt: number): void {
  const tx = world.player.alive ? world.player.x + 8 : world.base.tx * TILE + 8;
  const ty = world.player.alive ? world.player.y + 8 : world.base.ty * TILE + 8;
  const want = Math.atan2(ty - (e.y + 8), tx - (e.x + 8));
  e.aim = turnToward(e.aim ?? want, want, 1.0 * dt);

  if (e.cd <= 0) {
    e.cd = e.fireRate;
    const step = (BOSS_FAN_DEG * Math.PI) / 180;
    const half = (BOSS_FAN_SHOTS - 1) / 2;
    for (let i = 0; i < BOSS_FAN_SHOTS; i++) {
      const a = (e.aim ?? 0) + (i - half) * step;
      spawnEnemyBullet(world, e, a, e.bulletSpeed, e.dmg);
    }
    world.bus.emit('tank:fire', { id: e.id });
    world.shake = Math.max(world.shake, 2);
  }

  e.aiTimer -= dt;
  if (e.aiTimer <= 0) {
    e.aiTimer = COASTAL_SUMMON_INTERVAL;
    for (let k = 0; k < COASTAL_SUMMON_COUNT; k++) summonMinion(world, 'fast');
  }
}

/** RUIN MECH：缓慢追击；导弹齐射（预警圈）+ 砸地；HP<50% 过热（更慢更脆） */
function updateRuinMech(world: World, e: Tank, dt: number): void {
  const overheat = e.hp <= e.maxHp * RUIN_OVERHEAT_RATIO;
  const speedMul = overheat ? 0.5 : 1;
  const cdMul = overheat ? 0.7 : 1;

  e.aiTimer -= dt;
  if (e.aiTimer <= 0) {
    e.aiTimer = 0.5;
    e.dir = chooseDirAim(world, e, !world.player.alive);
  }
  const others = world.enemies.filter(o => o !== e && o.alive);
  if (world.player.alive) others.push(world.player);
  tryMove(world.grid, e, e.dir, dt * speedMul * terrainSpeedMul(world, e), others);

  const p = world.player;
  e.timerB = (e.timerB ?? RUIN_MISSILE_INTERVAL) - dt;
  e.timerC = (e.timerC ?? RUIN_SLAM_INTERVAL) - dt;

  if (e.timerB <= 0) {
    e.timerB = RUIN_MISSILE_INTERVAL * cdMul;
    const px = p.alive ? p.x + 8 : e.x + 8;
    const py = p.alive ? p.y + 8 : e.y + 8;
    for (let k = 0; k < RUIN_MISSILE_COUNT; k++) {
      const a = world.rng.next() * Math.PI * 2;
      const dist = 24 + world.rng.next() * 64;
      const wx = Math.max(8, Math.min(world.cols * TILE - 8, px + Math.cos(a) * dist));
      const wy = Math.max(8, Math.min(world.rows * TILE - 8, py + Math.sin(a) * dist));
      addWarn(world, wx, wy, RUIN_MISSILE_RADIUS, BOSS_WARN_TIME, RUIN_MISSILE_DMG);
    }
  }
  if (e.timerC <= 0) {
    e.timerC = RUIN_SLAM_INTERVAL * cdMul;
    addWarn(world, e.x + 8, e.y + 8, RUIN_SLAM_RADIUS, RUIN_SLAM_WARN, RUIN_SLAM_DMG);
  }
}

function dirToPlayer(world: World, e: Tank): Dir {
  const dx = world.player.x - e.x;
  const dy = world.player.y - e.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 1 : 3;
  return dy >= 0 ? 2 : 0;
}

function contactDamage(world: World, e: Tank, r: number, dmg: number): void {
  if (e.cd > 0) return;
  for (const pt of [world.player, world.player2]) {
    if (!pt || !pt.alive) continue;
    const dx = pt.x - e.x;
    const dy = pt.y - e.y;
    if (dx * dx + dy * dy <= r * r) {
      damageTank(world, pt, dmg);
      e.cd = 0.6;
      break;
    }
  }
}

function moveBoss(world: World, e: Tank, dt: number, mul: number): void {
  const others = world.enemies.filter(o => o !== e && o.alive);
  if (world.player.alive) others.push(world.player);
  tryMove(world.grid, e, e.dir, dt * mul * terrainSpeedMul(world, e), others);
}

/** BOG CROC：露面 3s → 潜行 2.5s（hidden 无敌）→ 冲刺 0.8s（×3 速撞人 25） */
function updateBogCroc(world: World, e: Tank, dt: number): void {
  const exposed = 3.0;
  const hiddenT = 2.5;
  const dashT = 0.8;

  let phase = e.timerC ?? 0;   // 0 露面 / 1 潜行 / 2 冲刺
  let t = e.timerB ?? exposed;

  if (phase !== 2) e.dir = chooseDirAim(world, e, !world.player.alive);

  if (phase === 0) {
    e.hidden = false;
    moveBoss(world, e, dt, 1);
    contactDamage(world, e, 14, e.dmg);
    t -= dt;
    if (t <= 0) { phase = 1; t = hiddenT; e.hidden = true; }
  } else if (phase === 1) {
    e.hidden = true;
    moveBoss(world, e, dt, 1.2);
    t -= dt;
    if (t <= 0) { phase = 2; t = dashT; e.hidden = false; e.dir = dirToPlayer(world, e); }
  } else {
    e.hidden = false;
    moveBoss(world, e, dt, 3);
    contactDamage(world, e, 14, e.dmg);
    t -= dt;
    if (t <= 0) { phase = 0; t = exposed; }
  }

  e.timerB = t;
  e.timerC = phase;
}

/** DUNE WORM：钻地 4s（hidden 移动）→ 钻出 AOE 30 + 8 向震地波 → 露头 2s（可打） */
function updateDuneWorm(world: World, e: Tank, dt: number): void {
  const buriedT = 4.0;
  const exposedT = 2.0;

  let phase = e.timerC ?? 0;   // 0 钻地 / 1 露头
  let t = e.timerB ?? buriedT;

  if (phase === 0) {
    e.hidden = true;
    e.dir = chooseDirAim(world, e, !world.player.alive);
    moveBoss(world, e, dt, 1);
    t -= dt;
    if (t <= 0) {
      phase = 1;
      t = exposedT;
      e.hidden = false;
      world.shake = Math.max(world.shake, 5);
      for (const pt of [world.player, world.player2]) {
        if (!pt || !pt.alive) continue;
        const dx = pt.x - e.x;
        const dy = pt.y - e.y;
        if (dx * dx + dy * dy <= 24 * 24) damageTank(world, pt, e.dmg);
      }
      for (let i = 0; i < 8; i++) {
        spawnEnemyBullet(world, e, (Math.PI / 4) * i, 120, 12);
      }
    }
  } else {
    e.hidden = false;
    contactDamage(world, e, 14, e.dmg);
    t -= dt;
    if (t <= 0) { phase = 0; t = buriedT; e.hidden = true; }
  }

  e.timerB = t;
  e.timerC = phase;
}

/** MAGMA COLOSSUS：陨石雨 6s / 扇形喷火 4s（之后停顿 1.5s）；护甲在 damageTank 里处理 */
function updateMagmaColossus(world: World, e: Tank, dt: number): void {
  if ((e.aiTimer ?? 0) > 0) {
    e.aiTimer = (e.aiTimer ?? 0) - dt;
    return;
  }

  e.dir = chooseDirAim(world, e, !world.player.alive);
  moveBoss(world, e, dt, 1);

  const p = world.player;
  const px = p.alive ? p.x + 8 : e.x + 8;
  const py = p.alive ? p.y + 8 : e.y + 8;
  const aimToPlayer = Math.atan2(py - (e.y + 8), px - (e.x + 8));

  e.timerB = (e.timerB ?? 6) - dt;
  e.timerC = (e.timerC ?? 4) - dt;

  if (e.timerB <= 0) {
    e.timerB = 6;
    for (let k = 0; k < 5; k++) {
      const a = world.rng.next() * Math.PI * 2;
      const dist = 16 + world.rng.next() * 72;
      const wx = Math.max(8, Math.min(world.cols * TILE - 8, px + Math.cos(a) * dist));
      const wy = Math.max(8, Math.min(world.rows * TILE - 8, py + Math.sin(a) * dist));
      addWarn(world, wx, wy, 16, BOSS_WARN_TIME, 20);
    }
  }

  if (e.timerC <= 0) {
    e.timerC = 4;
    for (let i = -2; i <= 2; i++) {
      spawnEnemyBullet(world, e, aimToPlayer + i * ((20 * Math.PI) / 180), 90, 12);
    }
    world.shake = Math.max(world.shake, 3);
    e.aiTimer = 1.5;
  }
}
