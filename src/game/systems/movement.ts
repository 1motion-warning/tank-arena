import type { Dir, Tank } from '../../types';
import {
  DIRS, SNAP, TANK_SIZE,
  TILE_BASE, TILE_BRICK, TILE_STEEL, TILE_WATER, TILE,
  TILE_LAVA, TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE,
} from '../rules';

export function tileBlocks(t: number): boolean {
  return (
    t === TILE_BRICK || t === TILE_STEEL || t === TILE_WATER || t === TILE_BASE ||
    t === TILE_LAVA || t === TILE_BRIDGE_BROKEN || t === TILE_ROCK || t === TILE_CRATE
  );
}

export function blockedByTile(grid: number[][], x: number, y: number): boolean {
  const x0 = Math.floor(x / TILE), x1 = Math.floor((x + TANK_SIZE - 1) / TILE);
  const y0 = Math.floor(y / TILE), y1 = Math.floor((y + TANK_SIZE - 1) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (tx < 0 || ty < 0 || ty >= grid.length || tx >= grid[0].length) return true;
      if (tileBlocks(grid[ty][tx])) return true;
    }
  }
  return false;
}

export function canPlace(grid: number[][], x: number, y: number, others: Tank[]): boolean {
  if (x < 0 || y < 0 || x > grid[0].length * TILE - TANK_SIZE || y > grid.length * TILE - TANK_SIZE) return false;
  if (blockedByTile(grid, x, y)) return false;
  for (const o of others) {
    if (!o.alive) continue;
    if (Math.abs(o.x - x) < 15 && Math.abs(o.y - y) < 15) return false;
  }
  return true;
}

/** 转向时贴齐格线，这是能钻窄通道的关键 */
export function tryMove(grid: number[][], t: Tank, dir: Dir, dt: number, others: Tank[]): void {
  if (t.dir !== dir) {
    const useX = dir === 0 || dir === 2;
    const v = useX ? t.x : t.y;
    const limit = useX ? grid[0].length * TILE - TANK_SIZE : grid.length * TILE - TANK_SIZE;
    const cands = Array.from(new Set([
      Math.round(v / SNAP) * SNAP,
      Math.floor(v / SNAP) * SNAP,
      Math.ceil(v / SNAP) * SNAP,
    ]));
    let ok = false;
    for (const n0 of cands) {
      const n = Math.max(0, Math.min(limit, n0));
      const x = useX ? n : t.x;
      const y = useX ? t.y : n;
      if (canPlace(grid, x, y, others)) { t.dir = dir; t.x = x; t.y = y; ok = true; break; }
    }
    if (!ok) return;
  }
  const [dx, dy] = DIRS[t.dir];
  const nx = Math.max(0, Math.min(grid[0].length * TILE - TANK_SIZE, t.x + dx * t.speed * dt));
  const ny = Math.max(0, Math.min(grid.length * TILE - TANK_SIZE, t.y + dy * t.speed * dt));
  if (canPlace(grid, nx, ny, others)) { t.x = nx; t.y = ny; }
}
