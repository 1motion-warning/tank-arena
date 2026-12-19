import type { Warn } from '../../types';
import type { World } from '../world';
import { damageTank } from './combat';
import { explode } from './fx';

export function addWarn(world: World, x: number, y: number, r: number, t: number, dmg: number): void {
  world.warns.push({ id: world.nextId++, x, y, r, t, max: t, dmg });
}

/** 预警圈倒计时 → 爆炸，对圈内玩家造成伤害 */
export function updateWarns(world: World, dt: number): void {
  if (world.warns.length === 0) return;
  const keep: Warn[] = [];
  for (const wn of world.warns) {
    wn.t -= dt;
    if (wn.t > 0) { keep.push(wn); continue; }
    explode(world, wn.x, wn.y);
    world.shake = Math.max(world.shake, 3);
    for (const pt of [world.player, world.player2]) {
      if (!pt || !pt.alive) continue;
      const dx = pt.x + 8 - wn.x;
      const dy = pt.y + 8 - wn.y;
      if (dx * dx + dy * dy <= wn.r * wn.r) damageTank(world, pt, wn.dmg);
    }
  }
  world.warns = keep;
}
