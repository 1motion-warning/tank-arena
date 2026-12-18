import type { Dir, Tank } from '../../types';
import { BASE_TILE, DIRS, FIELD_H, FIELD_W, TILE } from '../rules';
import type { World } from '../world';
import { canPlace, tryMove } from './movement';
import { fire } from './combat';

export function chooseDir(world: World, t: Tank): Dir {
  const goBase = world.rng.next() < 0.6;
  const tx = goBase ? BASE_TILE.tx * TILE : world.player.x;
  const ty = goBase ? BASE_TILE.ty * TILE : world.player.y;
  const dx = tx - t.x;
  const dy = ty - t.y;
  let first: Dir;
  let second: Dir;
  if (Math.abs(dx) > Math.abs(dy)) {
    first = dx > 0 ? 1 : 3;
    second = dy > 0 ? 2 : 0;
  } else {
    first = dy > 0 ? 2 : 0;
    second = dx > 0 ? 1 : 3;
  }
  const cands: Dir[] = [first, second, 0, 1, 2, 3];
  for (const d of cands) if (canStep(world, t, d)) return d;
  return t.dir;
}

function canStep(world: World, t: Tank, d: Dir): boolean {
  const others = world.enemies.filter(o => o !== t && o.alive);
  if (world.player.alive) others.push(world.player);
  const nx = Math.max(0, Math.min(FIELD_W - 16, t.x + DIRS[d][0] * 6));
  const ny = Math.max(0, Math.min(FIELD_H - 16, t.y + DIRS[d][1] * 6));
  return canPlace(world.grid, nx, ny, others);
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
  if (e.cd <= 0 && world.rng.next() < 0.03) fire(world, e);
}
