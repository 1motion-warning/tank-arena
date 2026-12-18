import type { Powerup, PowerupType } from '../../types';
import type { World } from '../world';
import { FIELD_H, FIELD_W } from '../rules';
import { rectOverlap, tankHitbox } from './collision';
import { explode } from './fx';

export const POWERUP_TTL = 12;
export const DROP_CHANCE = 0.15;
export const SHIELD_TIME = 8;
export const DOUBLE_SHOT_TIME = 15;

const TYPES: PowerupType[] = ['shield', 'doubleShot', 'grenade'];

/** 击杀敌人时按概率掉落（cx, cy 为敌人中心像素坐标） */
export function maybeDropPowerup(world: World, cx: number, cy: number): void {
  if (world.rng.next() >= DROP_CHANCE) return;
  const type = TYPES[world.rng.int(0, TYPES.length - 1)];
  const x = Math.max(0, Math.min(FIELD_W - 16, cx - 8));
  const y = Math.max(0, Math.min(FIELD_H - 16, cy - 8));
  const id = world.nextId++;
  world.powerups.push({ id, type, x, y, ttl: POWERUP_TTL });
  world.bus.emit('powerup:spawn', { id, type });
}

export function updatePowerups(world: World, dt: number): void {
  if (world.powerups.length === 0) return;
  const keep: Powerup[] = [];
  for (const p of world.powerups) {
    p.ttl -= dt;
    if (p.ttl <= 0) {
      world.bus.emit('powerup:expire', { id: p.id });
      continue;
    }
    const box = { x: p.x, y: p.y, w: 16, h: 16 };
    if (world.player.alive && rectOverlap(box, tankHitbox(world.player))) {
      applyPowerup(world, p);
      world.bus.emit('powerup:pickup', { id: p.id, type: p.type });
      continue;
    }
    keep.push(p);
  }
  world.powerups = keep;
}

export function applyPowerup(world: World, p: Powerup): void {
  if (p.type === 'shield') {
    world.player.shield = SHIELD_TIME;
    return;
  }
  if (p.type === 'doubleShot') {
    world.doubleShot = DOUBLE_SHOT_TIME;
    return;
  }
  // grenade：清屏；不调用 killTank，避免与 combat 循环依赖，也不二次掉落
  for (const e of world.enemies) {
    if (!e.alive) continue;
    e.alive = false;
    explode(world, e.x + 8, e.y + 8);
    world.bus.emit('tank:destroyed', { id: e.id, x: e.x + 8, y: e.y + 8, team: e.team, kind: e.kind });
  }
  world.shake = Math.max(world.shake, 5);
}
