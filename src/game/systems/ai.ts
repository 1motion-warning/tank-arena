import type { Dir, Tank } from '../../types';
import {
  BASE_TILE, COLS, DIRS, FIELD_H, FIELD_W, ROWS, TILE,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_GRASS, TILE_STEEL, TILE_WATER,
} from '../rules';
import type { World } from '../world';
import { canPlace, tryMove } from './movement';
import { fire } from './combat';

/** 流场：每格到目标（基地相邻格）的最小代价，不可达为 -1。 */
export interface FlowField {
  dist: number[][];
}

const COST_OPEN = 1;
const COST_BRICK = 5; // 砖墙可打掉，但代价高 → 优先绕行

function passCost(t: number): number {
  if (t === TILE_EMPTY || t === TILE_GRASS) return COST_OPEN;
  if (t === TILE_BRICK) return COST_BRICK;
  // 钢墙 / 水 / 基地：硬阻挡
  if (t === TILE_STEEL || t === TILE_WATER || t === TILE_BASE) return -1;
  return COST_OPEN;
}

/**
 * 以 (targetTx, targetTy) 四邻的可通行格为目标源点，反向 Dijkstra 生成流场。
 * 钢墙与水不可穿越；砖墙代价高，敌人优先绕行，无路可绕时才指向砖墙。
 */
export function buildFlowField(
  grid: number[][], targetTx: number, targetTy: number,
): FlowField {
  const dist: number[][] = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(-1));

  // 源点：目标四邻中可通行的格（基地本身不可进入）
  const sources: Array<[number, number]> = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as Array<[number, number]>)
    .map(([dx, dy]) => [targetTx + dx, targetTy + dy] as [number, number])
    .filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && passCost(grid[y][x]) >= 0);
  for (const [x, y] of sources) dist[y][x] = 0;

  const visited = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  for (;;) {
    let bx = -1;
    let by = -1;
    let bd = Infinity;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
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
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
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
  aimByTank: Map<number, boolean>;
}

const caches = new WeakMap<World, FlowCache>();

function getCache(world: World): FlowCache {
  let c = caches.get(world);
  if (!c) {
    c = { base: null, player: null, playerKey: '', aimByTank: new Map() };
    caches.set(world, c);
    // 墙被打掉 → 流场失效，下次查询重算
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

/** 取（带缓存的）流场：aimBase=true 指向基地，否则指向玩家当前格。 */
export function getFlowField(world: World, aimBase: boolean): FlowField {
  const c = getCache(world);
  if (aimBase) {
    if (!c.base) c.base = buildFlowField(world.grid, BASE_TILE.tx, BASE_TILE.ty);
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
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return -1;
  return f.dist[ty][tx];
}

function canStep(world: World, t: Tank, d: Dir): boolean {
  const others = world.enemies.filter(o => o !== t && o.alive);
  if (world.player.alive) others.push(world.player);
  const nx = Math.max(0, Math.min(FIELD_W - 16, t.x + DIRS[d][0] * 6));
  const ny = Math.max(0, Math.min(FIELD_H - 16, t.y + DIRS[d][1] * 6));
  return canPlace(world.grid, nx, ny, others);
}

/** 沿流场梯度下降选方向；更近但被砖挡 → 面向砖墙（配合 brickAhead 持续开火）。 */
export function chooseDir(world: World, t: Tank): Dir {
  const c = getCache(world);
  let aim = c.aimByTank.get(t.id);
  if (aim === undefined || !world.player.alive) {
    const next = !world.player.alive || world.rng.next() < 0.6;
    c.aimByTank.set(t.id, next);
    aim = next;
  }
  const f = getFlowField(world, aim);
  const [tx, ty] = tileOf(t);
  const cur = distAt(f, tx, ty);

  // 已到目标邻格：面向基地（若旁边就是基地），否则保持
  if (cur === 0) {
    for (let i = 0; i < 4; i++) {
      const d = i as Dir;
      const nx = tx + DIRS[d][0];
      const ny = ty + DIRS[d][1];
      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && world.grid[ny][nx] === TILE_BASE) return d;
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

  if (bestVal < cur) return bestDir;       // 有更近且能走的方向
  if (blockDir !== null) return blockDir;  // 更近但被砖挡 → 面向它开火
  for (let i = 0; i < 4; i++) {
    const d = i as Dir;
    if (canStep(world, t, d)) return d;
  }
  return t.dir;
}

/** 正前方一格是否为砖墙（撞墙时主动打掉）。 */
function brickAhead(world: World, t: Tank): boolean {
  const [dx, dy] = DIRS[t.dir];
  const tx = Math.floor((t.x + 8 + dx * 10) / TILE);
  const ty = Math.floor((t.y + 8 + dy * 10) / TILE);
  return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && world.grid[ty][tx] === TILE_BRICK;
}

export function updateEnemy(world: World, e: Tank, dt: number): void {
  e.aiTimer -= dt;
  if (e.aiTimer <= 0) {
    e.aiTimer = 0.4 + world.rng.next() * 0.6;
    e.dir = chooseDir(world, e);
  }
  const others = world.enemies.filter(o => o !== e && o.alive);
  if (world.player.alive) others.push(world.player);
  tryMove(world.grid, e, e.dir, dt, others);
  // 撞砖墙必打，其余保持低概率随机开火
  if (e.cd <= 0 && (brickAhead(world, e) || world.rng.next() < 0.03)) fire(world, e);
}
