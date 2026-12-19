import type { Bullet, Dir, Tank } from '../../types';
import {
  BULLET_SIZE, DIRS, TILE,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_STEEL, TILE_CRATE, TILE_ROCK, sniperPierceMul,
} from '../rules';
import type { World } from '../world';
import { bulletBox, rectOverlap, tankHitbox } from './collision';
import { explode, spawnDust } from './fx';
import { maybeDropPowerup } from './powerup';
import { POWER_DMG_MUL, POWER_SPEED_MUL, RUSH_RATE_MUL } from './powerup';

export function fire(world: World, t: Tank): void {
  if (t.cd > 0 || !t.alive) return;
  let mine = 0;
  for (const b of world.bullets) if (b.ownerId === t.id) mine++;
  const cap = t.team === 'player' && world.doubleShot > 0 ? 2 : t.maxBullets;
  if (mine >= cap) return;

  const isPlayer = t.team === 'player';
  const dmgMul = isPlayer && world.powerTimer > 0 ? POWER_DMG_MUL : 1;
  const spdMul = isPlayer && world.powerTimer > 0 ? POWER_SPEED_MUL : 1;
  const rateMul = isPlayer && world.rushTimer > 0 ? RUSH_RATE_MUL : 1;

  t.cd = t.fireRate / rateMul;

  const aimed = typeof t.aim === 'number' && (t.team === 'player' || t.kind === 'turret');
  if (aimed) {
    const a = t.aim as number;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    const dir: Dir = Math.abs(ax) >= Math.abs(ay) ? (ax >= 0 ? 1 : 3) : (ay >= 0 ? 2 : 0);
    world.bullets.push({
      id: world.nextId++,
      x: t.x + 8 + ax * 10 - 2,
      y: t.y + 8 + ay * 10 - 2,
      dir,
      angle: a,
      speed: t.bulletSpeed * spdMul,
      team: t.team,
      ownerId: t.id,
      alive: true,
      dmg: t.dmg * dmgMul,
    });
  } else {
    const [dx, dy] = DIRS[t.dir];
    world.bullets.push({
      id: world.nextId++,
      x: t.x + 8 + dx * 10 - 2,
      y: t.y + 8 + dy * 10 - 2,
      dir: t.dir,
      speed: t.bulletSpeed * spdMul,
      team: t.team,
      ownerId: t.id,
      alive: true,
      dmg: t.kind === 'sniper' ? t.dmg * sniperPierceMul(t.level) : t.dmg * dmgMul,
      pierce: t.kind === 'sniper' ? 1 : undefined,
      hitIds: t.kind === 'sniper' ? [] : undefined,
    });
  }

  world.bus.emit('tank:fire', { id: t.id });
  if (t.team === 'player') world.shake = Math.max(world.shake, 1.2);
}

export function updateBullets(world: World, dt: number): void {
  for (const b of world.bullets) {
    if (!b.alive) continue;
    const sx = b.angle !== undefined ? Math.cos(b.angle) : DIRS[b.dir][0];
    const sy = b.angle !== undefined ? Math.sin(b.angle) : DIRS[b.dir][1];
    const dist = b.speed * dt * (b.team === 'enemy' && world.slowTimer > 0 ? world.slowMul : 1);
    const steps = Math.max(1, Math.ceil(dist / 4));
    for (let i = 0; i < steps; i++) {
      if (!b.alive) break;
      b.x += (sx * dist) / steps;
      b.y += (sy * dist) / steps;
      if (b.x < 0 || b.y < 0 || b.x > world.cols * TILE - BULLET_SIZE || b.y > world.rows * TILE - BULLET_SIZE) {
        b.alive = false;
        break;
      }
      if (hitTile(world, b)) break;
      if (hitTank(world, b)) break;
    }
  }
  world.bullets = world.bullets.filter(b => b.alive);
}

export function hitTile(world: World, b: Bullet): boolean {
  const cx = b.x + BULLET_SIZE / 2;
  const cy = b.y + BULLET_SIZE / 2;
  const tx = Math.floor(cx / TILE);
  const ty = Math.floor(cy / TILE);
  if (tx < 0 || ty < 0 || tx >= world.cols || ty >= world.rows) return false;
  const g = world.grid[ty][tx];

  if (g === TILE_BRICK) {
    const qx = cx % TILE < TILE / 2 ? 0 : 1;
    const qy = cy % TILE < TILE / 2 ? 0 : 1;
    const horizontal = b.angle !== undefined
      ? Math.abs(Math.cos(b.angle)) >= Math.abs(Math.sin(b.angle))
      : (b.dir === 1 || b.dir === 3);
    const clearMask = horizontal
      ? (qx === 0 ? 0b0101 : 0b1010)
      : (qy === 0 ? 0b0011 : 0b1100);
    world.brickMask[ty][tx] &= ~clearMask;
    b.alive = false;
    spawnDust(world, cx, cy);
    const destroyed = world.brickMask[ty][tx] === 0;
    if (destroyed) world.grid[ty][tx] = TILE_EMPTY;
    world.bus.emit('tile:hit', { tx, ty, destroyed });
    return true;
  }
  if (g === TILE_CRATE) {
    world.crateHp[ty][tx] -= (b.dmg ?? 1);
    b.alive = false;
    spawnDust(world, cx, cy);
    const destroyed = world.crateHp[ty][tx] <= 0;
    if (destroyed) world.grid[ty][tx] = TILE_EMPTY;
    world.bus.emit('tile:hit', { tx, ty, destroyed });
    return true;
  }
  if (g === TILE_ROCK) {
    b.alive = false;
    spawnDust(world, cx, cy);
    world.bus.emit('tile:hit', { tx, ty, destroyed: false });
    return true;
  }
  if (g === TILE_STEEL) {
    b.alive = false;
    spawnDust(world, cx, cy);
    world.bus.emit('tile:hit', { tx, ty, destroyed: false });
    return true;
  }
  if (g === TILE_BASE) {
    b.alive = false;
    world.baseDestroyed = true;
    explode(world, tx * TILE + 8, ty * TILE + 8);
    world.shake = 6;
    world.bus.emit('base:destroyed', { x: tx * TILE + 8, y: ty * TILE + 8 });
    return true;
  }
  return false;
}

export function damageTank(world: World, t: Tank, dmg: number, pierce = false): void {
  if (!t.alive) return;

  // 无敌（复活盾 / 道具 SHIELD）：免疫一切
  if (t.shield > 0) return;

  let rest = dmg;

  // BASTION 技能护盾：先扣护盾；穿透弹无视护盾
  if (!pierce && (t.shieldHp ?? 0) > 0) {
    const absorb = Math.min(t.shieldHp ?? 0, rest);
    t.shieldHp = (t.shieldHp ?? 0) - absorb;
    rest -= absorb;
    if ((t.shieldHp ?? 0) <= 0) {
      t.shieldHp = 0;
      t.shieldT = 0;
      t.shieldMax = 0;
    }
    if (rest <= 0) {
      world.bus.emit('tank:hit', { id: t.id, hp: t.hp });
      return;
    }
  }

  // 熔岩护甲（MAGMA COLOSSUS）：存在时伤害减半，护甲同步消耗
  if ((t.armor ?? 0) > 0) {
    const reduced = rest * 0.5;
    t.armor = Math.max(0, (t.armor ?? 0) - reduced);
    rest = reduced;
  }

  t.hp -= rest;
  if (t.hp <= 0) {
    killTank(world, t);
  } else {
    world.bus.emit('tank:hit', { id: t.id, hp: t.hp });
  }
}

export function hitTank(world: World, b: Bullet): boolean {
  const dmg = b.dmg ?? 1;

  if (b.team === 'player') {
    for (const e of world.enemies) {
      if (!e.alive || e.shield > 0 || e.hidden) continue;
      if (b.hitIds && b.hitIds.includes(e.id)) continue;
      if (rectOverlap(bulletBox(b), tankHitbox(e))) {
        const isPierce = (b.pierce ?? 0) > 0;
        damageTank(world, e, dmg, isPierce);
        if (isPierce) {
          b.pierce = (b.pierce ?? 0) - 1;
          if (!b.hitIds) b.hitIds = [];
          b.hitIds.push(e.id);
          return true;
        }
        b.alive = false;
        return true;
      }
    }
  } else {
    for (const pt of [world.player, world.player2]) {
      if (!pt || !pt.alive || pt.shield > 0) continue;
      if (b.hitIds && b.hitIds.includes(pt.id)) continue;
      if (rectOverlap(bulletBox(b), tankHitbox(pt))) {
        const ap = b.hitIds !== undefined || (b.pierce ?? 0) > 0;
        if ((b.pierce ?? 0) > 0) {
          damageTank(world, pt, dmg, true);
          b.pierce = (b.pierce ?? 0) - 1;
          if (!b.hitIds) b.hitIds = [];
          b.hitIds.push(pt.id);
          return true;
        }
        b.alive = false;
        damageTank(world, pt, dmg, ap);
        return true;
      }
    }
  }
  return false;
}

export function killTank(world: World, t: Tank): void {
  if (!t.alive) return;
  t.alive = false;
  explode(world, t.x + 8, t.y + 8);
  world.shake = Math.max(world.shake, 4);
  world.bus.emit('tank:destroyed', { id: t.id, x: t.x + 8, y: t.y + 8, team: t.team, kind: t.kind });
  if (t.team === 'enemy') maybeDropPowerup(world, t.x + 8, t.y + 8);
}
