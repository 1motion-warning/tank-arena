import type { Tank } from '../../types';
import type { World } from '../world';
import { LAVA_CD, LAVA_DMG, SWAMP_MUL, TILE, TILE_LAVA, TILE_SWAMP } from '../rules';
import { damageTank } from './combat';

function tileOfTank(t: Tank): [number, number] {
  return [Math.floor((t.x + 8) / TILE), Math.floor((t.y + 8) / TILE)];
}

/** 地形移速倍率：沼泽 ×0.6，其余 1 */
export function terrainSpeedMul(world: World, t: Tank): number {
  const [tx, ty] = tileOfTank(t);
  if (ty < 0 || ty >= world.grid.length || tx < 0 || tx >= world.grid[0].length) return 1;
  return world.grid[ty][tx] === TILE_SWAMP ? SWAMP_MUL : 1;
}

function nearLava(world: World, t: Tank): boolean {
  const [tx, ty] = tileOfTank(t);
  for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (ny < 0 || ny >= world.grid.length || nx < 0 || nx >= world.grid[0].length) continue;
    if (world.grid[ny][nx] === TILE_LAVA) return true;
  }
  return false;
}

/** 岩浆：玩家与岩浆相邻时每隔 LAVA_CD 秒受 LAVA_DMG 伤害 */
export function updateTerrain(world: World, dt: number): void {
  if (world.lavaCd > 0) world.lavaCd = Math.max(0, world.lavaCd - dt);
  if (world.lavaCd > 0) return;
  if (!world.player.alive) return;
  if (nearLava(world, world.player)) {
    damageTank(world, world.player, LAVA_DMG);
    world.lavaCd = LAVA_CD;
  }
}
