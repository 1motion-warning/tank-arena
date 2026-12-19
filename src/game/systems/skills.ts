import type { Dir, Mine } from '../../types';
import type { World } from '../world';
import {
  ARTILLERY_DMG, ARTILLERY_SHOTS, DASH_DMG, DASH_TIME, MINE_DMG, MINE_RADIUS, MINE_TTL,
  PIERCE_DMG_MUL, PIERCE_TARGETS, SKILL_SHIELD_TIME, SLOW_AMOUNT, SLOW_MAX_AMOUNT, SLOW_TIME,
  skillCd, skillMult,
} from '../rules';
import { explode } from './fx';
import { damageTank } from './combat';
import { DIR_ANGLE } from './aim';

const DIRS: ReadonlyArray<readonly [number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];

/** 释放当前角色技能（R）：冷却中 / 玩家死亡返回 false */
export function useSkill(world: World): boolean {
  if (!world.player.alive) return false;
  if (world.skillCd > 0) return false;

  const id = world.skillId;
  const mult = skillMult(world.skillLv);
  world.skillCd = skillCd(id, world.skillLv, world.role);

  if (id === 'dash') {
    world.dashTimer = DASH_TIME * mult;
    return true;
  }
  if (id === 'shield') {
    world.player.shield = SKILL_SHIELD_TIME * mult;
    return true;
  }
  if (id === 'pierce') {
    const a = typeof world.player.aim === 'number' ? world.player.aim : DIR_ANGLE[world.player.dir];
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    const dir: Dir = Math.abs(ax) >= Math.abs(ay) ? (ax >= 0 ? 1 : 3) : (ay >= 0 ? 2 : 0);
    world.bullets.push({
      id: world.nextId++,
      x: world.player.x + 8 + ax * 10 - 2,
      y: world.player.y + 8 + ay * 10 - 2,
      dir,
      angle: a,
      speed: world.player.bulletSpeed,
      team: 'player',
      ownerId: world.player.id,
      alive: true,
      dmg: world.player.dmg * PIERCE_DMG_MUL * mult,
      pierce: Math.round(PIERCE_TARGETS * mult),
      hitIds: [],
    });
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
    for (const e of targets.slice(0, Math.round(ARTILLERY_SHOTS * mult))) {
      explode(world, e.x + 8, e.y + 8);
      damageTank(world, e, ARTILLERY_DMG * mult);
    }
    world.shake = Math.max(world.shake, 4);
    return true;
  }
  if (id === 'mine') {
    world.mines.push({
      id: world.nextId++,
      x: world.player.x,
      y: world.player.y,
      ttl: MINE_TTL,
      radius: MINE_RADIUS * mult,
      dmg: MINE_DMG * mult,
    });
    return true;
  }
  // slow
  const durMult = world.role === 'froze' ? 1.2 : 1;
  world.slowTimer = SLOW_TIME * mult * durMult;
  world.slowMul = 1 - Math.min(SLOW_MAX_AMOUNT, SLOW_AMOUNT * mult);
  return true;
}

/** 每帧：冷却 + 冲刺撞击 + 地雷 */
export function updateSkills(world: World, dt: number): void {
  if (world.skillCd > 0) world.skillCd = Math.max(0, world.skillCd - dt);
  if (world.dashTimer > 0) world.dashTimer = Math.max(0, world.dashTimer - dt);
  if (world.slowTimer > 0) world.slowTimer = Math.max(0, world.slowTimer - dt);

  // 冲刺撞击：碰到敌人造成伤害并结束冲刺
  if (world.dashTimer > 0 && world.player.alive) {
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - world.player.x) < 14 && Math.abs(e.y - world.player.y) < 14) {
        damageTank(world, e, DASH_DMG * skillMult(world.skillLv));
        world.dashTimer = 0;
        world.shake = Math.max(world.shake, 3);
        break;
      }
    }
  }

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
        if (dx * dx + dy * dy <= m.radius * m.radius) damageTank(world, e, m.dmg);
      }
    } else {
      keep.push(m);
    }
  }
  world.mines = keep;
}
