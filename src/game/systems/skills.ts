import type { Mine, SkillId } from '../../types';
import type { World } from '../world';
import {
  ARTILLERY_SHOTS, DASH_TIME, MINE_RADIUS, MINE_TTL, SKILLS, SKILL_IDS, SLOW_TIME,
} from '../rules';
import { explode } from './fx';
import { killTank } from './combat';

/** 释放技能：冷却中 / 玩家死亡则返回 false */
export function useSkill(world: World, id: SkillId): boolean {
  if (!world.player.alive) return false;
  if (world.skillCd[id] > 0) return false;

  world.skillCd[id] = SKILLS[id].cd;

  if (id === 'dash') {
    world.dashTimer = DASH_TIME;
    return true;
  }
  if (id === 'mine') {
    world.mines.push({ id: world.nextId++, x: world.player.x, y: world.player.y, ttl: MINE_TTL });
    return true;
  }
  if (id === 'artillery') {
    const targets = world.enemies.filter(e => e.alive);
    for (let i = targets.length - 1; i > 0; i--) {
      const j = world.rng.int(0, i);
      const tmp = targets[i];
      targets[i] = targets[j];
      targets[j] = tmp;
    }
    for (const e of targets.slice(0, ARTILLERY_SHOTS)) {
      e.hp -= 1;
      explode(world, e.x + 8, e.y + 8);
      if (e.hp <= 0) killTank(world, e);
      else world.bus.emit('tank:hit', { id: e.id, hp: e.hp });
    }
    world.shake = Math.max(world.shake, 4);
    return true;
  }
  // slow
  world.slowTimer = SLOW_TIME;
  return true;
}

/** 每帧：冷却递减 + 地雷计时与触发 */
export function updateSkills(world: World, dt: number): void {
  for (const id of SKILL_IDS) {
    if (world.skillCd[id] > 0) world.skillCd[id] = Math.max(0, world.skillCd[id] - dt);
  }
  if (world.dashTimer > 0) world.dashTimer = Math.max(0, world.dashTimer - dt);
  if (world.slowTimer > 0) world.slowTimer = Math.max(0, world.slowTimer - dt);

  if (world.mines.length === 0) return;
  const keep: Mine[] = [];
  for (const m of world.mines) {
    m.ttl -= dt;
    let boom = m.ttl <= 0;
    if (!boom) {
      for (const e of world.enemies) {
        if (!e.alive) continue;
        if (Math.abs(e.x - m.x) < 14 && Math.abs(e.y - m.y) < 14) { boom = true; break; }
      }
    }
    if (boom) {
      explode(world, m.x + 8, m.y + 8);
      world.shake = Math.max(world.shake, 4);
      for (const e of world.enemies) {
        if (!e.alive) continue;
        const dx = e.x - m.x;
        const dy = e.y - m.y;
        if (dx * dx + dy * dy <= MINE_RADIUS * MINE_RADIUS) killTank(world, e);
      }
    } else {
      keep.push(m);
    }
  }
  world.mines = keep;
}
