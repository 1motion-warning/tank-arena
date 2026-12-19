import type { Dir, Intent, Tank } from '../../types';
import type { World } from '../world';
import { canSee } from './visibility';

export const DIR_ANGLE: Record<Dir, number> = {
  0: -Math.PI / 2,
  1: 0,
  2: Math.PI / 2,
  3: Math.PI,
};

/** 最短路径限速转向 */
export function turnToward(cur: number, target: number, maxStep: number): number {
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return cur + Math.sign(diff) * maxStep;
}

/** 自动瞄准：最近的存活敌人；没有返回 null */
export function autoAim(world: World, t: Tank): number | null {
  let best: Tank | null = null;
  let bestD = Infinity;
  for (const e of world.enemies) {
    if (!e.alive) continue;
    if (!canSee(world, t, e)) continue;   // 草丛里看不见，不自动瞄
    const dx = e.x - t.x;
    const dy = e.y - t.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = e; }
  }
  if (!best) return null;
  return Math.atan2(best.y + 8 - (t.y + 8), best.x + 8 - (t.x + 8));
}

/** 瞄准目标角：鼠标指针 > 自动瞄准 > 移动方向 */
export function aimTargetAngle(world: World, t: Tank, intent: Intent): number | null {
  if (intent.pointer) {
    return Math.atan2(intent.pointer.y - (t.y + 8), intent.pointer.x - (t.x + 8));
  }
  const auto = autoAim(world, t);
  if (auto !== null) return auto;
  if (intent.moveDir !== null) return DIR_ANGLE[intent.moveDir];
  return null;
}
