import type { Tank } from '../../types';
import type { World } from '../world';
import { BUSH_EYE_RANGE, TILE, TILE_GRASS } from '../rules';

/** 草丛连通块编号（0 = 非草丛）；在 createWorld 时算一次 */
export function buildBushIds(grid: number[][]): number[][] {
  const ids: number[][] = Array.from({ length: grid.length }, () => Array<number>(grid[0].length).fill(0));
  let next = 1;
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[0].length; x++) {
      if (grid[y][x] !== TILE_GRASS || ids[y][x] !== 0) continue;
      const stack: Array<[number, number]> = [[x, y]];
      ids[y][x] = next;
      while (stack.length > 0) {
        const [cx, cy] = stack.pop() as [number, number];
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]] as const) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || ny >= grid.length || nx >= grid[0].length) continue;
          if (ids[ny][nx] !== 0 || grid[ny][nx] !== TILE_GRASS) continue;
          ids[ny][nx] = next;
          stack.push([nx, ny]);
        }
      }
      next++;
    }
  }
  return ids;
}

export function bushClusterAt(world: World, t: Tank): number {
  const tx = Math.floor((t.x + 8) / TILE);
  const ty = Math.floor((t.y + 8) / TILE);
  if (ty < 0 || ty >= world.bushIds.length || tx < 0 || tx >= world.bushIds[0].length) return 0;
  return world.bushIds[ty][tx];
}

/** 规则：目标在草丛里、观察者不在同一片草丛 → 目标隐身 */
export function isHiddenFrom(world: World, observer: Tank, target: Tank): boolean {
  const tc = bushClusterAt(world, target);
  if (tc <= 0) return false;
  return bushClusterAt(world, observer) !== tc;
}

export function canSee(world: World, observer: Tank, target: Tank): boolean {
  return !isHiddenFrom(world, observer, target);
}

/** 隐藏目标是否在观察者 2 格内（画小眼睛） */
export function nearHidden(world: World, observer: Tank, target: Tank): boolean {
  if (!isHiddenFrom(world, observer, target)) return false;
  const ox = Math.floor((observer.x + 8) / TILE);
  const oy = Math.floor((observer.y + 8) / TILE);
  const tx = Math.floor((target.x + 8) / TILE);
  const ty = Math.floor((target.y + 8) / TILE);
  return Math.abs(ox - tx) + Math.abs(oy - ty) <= BUSH_EYE_RANGE;
}
