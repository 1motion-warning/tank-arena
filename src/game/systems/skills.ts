import type { Dir, Mine, Tank } from '../../types';
import type { World } from '../world';
import {
  ARTILLERY_DMG, ARTILLERY_SHOTS, DASH_DMG, DASH_TIME, MINE_DMG, MINE_RADIUS, MINE_TTL,
  SLOW_AMOUNT, SLOW_MAX_AMOUNT, SLOW_TIME,
  skillCd, skillMult, skillShieldHp, skillShieldDur, playerPierceMul, playerPierceTargets,
} from '../rules';
import { explode } from './fx';
import { damageTank } from './combat';
import { DIR_ANGLE } from './aim';

/** 释放当前角色技能：who 默认 P1；slot=2 用 P2 的冷却槽 */
export function useSkill(world: World, who: Tank = world.player, slot: 1 | 2 = 1): boolean {
  if (!who.alive) return false;
  const cdNow = slot === 2 ? world.skillCd2 : world.skillCd;
  if (cdNow > 0) return false;

  const id = world.skillId;
  const mult = skillMult(world.skillLv);
  const cd = skillCd(id, world.skillLv, world.role);
  if (slot === 2) world.skillCd2 = cd;
  else world.skillCd = cd;

  if (id === 'dash') {
    if (slot === 2) world.dashTimer2 = DASH_TIME * mult;
    else world.dashTimer = DASH_TIME * mult;
    return true;
  }
  if (id === 'shield') {
    who.shieldHp = skillShieldHp(world.skillLv);
    who.shieldMax = skillShieldHp(world.skillLv);
    who.shieldT = skillShieldDur(world.skillLv);
    return true;
  }
  if (id === 'pierce') {
    const a = typeof who.aim === 'number' ? who.aim : DIR_ANGLE[who.dir];
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    const dir = (Math.abs(ax) >= Math.abs(ay) ? (ax >= 0 ? 1 : 3) : (ay >= 0 ? 2 : 0)) as Dir;
    world.bullets.push({
      id: world.nextId++,
      x: who.x + 8 + ax * 10 - 2,
      y: who.y + 8 + ay * 10 - 2,
      dir,
      angle: a,
      speed: who.bulletSpeed,
      team: 'player',
      ownerId: who.id,
      alive: true,
      dmg: who.dmg * playerPierceMul(world.skillLv),
      pierce: playerPierceTargets(world.skillLv),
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
      x: who.x,
      y: who.y,
      ttl: MINE_TTL,
      radius: MINE_RADIUS * mult,
      dmg: MINE_DMG * mult,
    });
    return true;
  }
  const durMult = world.role === 'froze' ? 1.2 : 1;
  world.slowTimer = SLOW_TIME * mult * durMult;
  world.slowMul = 1 - Math.min(SLOW_MAX_AMOUNT, SLOW_AMOUNT * mult);
  return true;
}

export function updateSkills(world: World, dt: number): void {
  if (world.skillCd > 0) world.skillCd = Math.max(0, world.skillCd - dt);
  if (world.skillCd2 > 0) world.skillCd2 = Math.max(0, world.skillCd2 - dt);
  if (world.dashTimer > 0) world.dashTimer = Math.max(0, world.dashTimer - dt);
  if (world.dashTimer2 > 0) world.dashTimer2 = Math.max(0, world.dashTimer2 - dt);
  if (world.slowTimer > 0) world.slowTimer = Math.max(0, world.slowTimer - dt);

  const dashHit = (who: Tank | null, slot: 1 | 2): void => {
    if (!who || !who.alive) return;
    const timer = slot === 1 ? world.dashTimer : world.dashTimer2;
    if (timer <= 0) return;
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - who.x) < 14 && Math.abs(e.y - who.y) < 14) {
        damageTank(world, e, DASH_DMG * skillMult(world.skillLv));
        if (slot === 1) world.dashTimer = 0;
        else world.dashTimer2 = 0;
        world.shake = Math.max(world.shake, 3);
        break;
      }
    }
  };
  dashHit(world.player, 1);
  dashHit(world.player2, 2);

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
