import type { Powerup, PowerupType, Tank } from '../../types';
import type { World } from '../world';
import {
  GRENADE_DMG, TILE, doubleShotTime, shieldPickupTime,
  TILE_BRIDGE, TILE_EMPTY, TILE_GRASS, TILE_SWAMP,
} from '../rules';
import { rectOverlap, tankHitbox } from './collision';
import { explode } from './fx';

export const POWERUP_TTL = 12;
export const DROP_CHANCE = 0.06;          // 击杀掉落率（收紧，原 0.15）
export const DROP_CHANCE_LOW_HP = 0.10;   // HP < 35% 时
export const LOW_HP_RATIO = 0.35;
export const MAX_PICKUPS = 2;             // 同屏上限
export const SHIELD_TIME = 8;
export const DOUBLE_SHOT_TIME = 15;
export const GRENADE_RADIUS = 80;
export const HEAL_AMOUNT = 30;            // 医疗包：固定 +30 HP
export const SCRAP_AMOUNT = 12;           // SCRAP 箱
export const POWER_TIME = 10;             // 火力强化
export const POWER_DMG_MUL = 1.25;
export const POWER_SPEED_MUL = 1.15;
export const RUSH_TIME = 8;               // 急速
export const RUSH_SPEED_MUL = 1.2;
export const RUSH_RATE_MUL = 1.15;

/** 掉落权重：heal 30 / scrap 18 / shield 14 / power 12 / rush 12 / doubleShot 8 / grenade 6 */
export const DROP_WEIGHTS: Array<{ type: PowerupType; weight: number }> = [
  { type: 'heal', weight: 30 },
  { type: 'scrap', weight: 18 },
  { type: 'shield', weight: 14 },
  { type: 'power', weight: 12 },
  { type: 'rush', weight: 12 },
  { type: 'doubleShot', weight: 8 },
  { type: 'grenade', weight: 6 },
];

function hurtEnemy(world: World, e: Tank, dmg: number): void {
  e.hp -= dmg;
  if (e.hp <= 0) {
    e.alive = false;
    explode(world, e.x + 8, e.y + 8);
    world.bus.emit('tank:destroyed', { id: e.id, x: e.x + 8, y: e.y + 8, team: e.team, kind: e.kind });
  } else {
    world.bus.emit('tank:hit', { id: e.id, hp: e.hp });
  }
}

function canStand(world: World, x: number, y: number): boolean {
  const tx = Math.floor((x + 8) / TILE);
  const ty = Math.floor((y + 8) / TILE);
  if (ty < 0 || ty >= world.rows || tx < 0 || tx >= world.cols) return false;
  const g = world.grid[ty][tx];
  return g === TILE_EMPTY || g === TILE_GRASS || g === TILE_SWAMP || g === TILE_BRIDGE;
}

function landingSpot(world: World, cx: number, cy: number): { x: number; y: number } {
  const tx0 = Math.max(0, Math.min(world.cols - 1, Math.floor(cx / TILE)));
  const ty0 = Math.max(0, Math.min(world.rows - 1, Math.floor(cy / TILE)));
  for (let r = 0; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = tx0 + dx;
        const ny = ty0 + dy;
        if (nx < 0 || ny < 0 || nx >= world.cols || ny >= world.rows) continue;
        if (canStand(world, nx * TILE, ny * TILE)) return { x: nx * TILE, y: ny * TILE };
      }
    }
  }
  return { x: Math.max(0, Math.min(world.cols * TILE - 16, cx - 8)), y: Math.max(0, Math.min(world.rows * TILE - 16, cy - 8)) };
}

function needsHeal(world: World): boolean {
  return [world.player, world.player2].some(pt => pt && pt.alive && pt.hp < pt.maxHp);
}

function pickType(world: World): PowerupType {
  const pool = DROP_WEIGHTS.filter(d => d.type !== 'heal' || needsHeal(world));
  const total = pool.reduce((s, d) => s + d.weight, 0);
  let roll = world.rng.next() * total;
  for (const d of pool) {
    roll -= d.weight;
    if (roll < 0) return d.type;
  }
  return pool[pool.length - 1].type;
}

/** 击杀敌人时按概率掉落（cx, cy 为敌人中心像素坐标） */
export function maybeDropPowerup(world: World, cx: number, cy: number): void {
  if (world.powerups.length >= MAX_PICKUPS) return;
  const lowHp = world.player.alive && world.player.hp / world.player.maxHp < LOW_HP_RATIO;
  if (world.rng.next() >= (lowHp ? DROP_CHANCE_LOW_HP : DROP_CHANCE)) return;

  const type = pickType(world);
  const { x, y } = landingSpot(world, cx, cy);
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
    let taker: Tank | null = null;
    if (world.player.alive && rectOverlap(box, tankHitbox(world.player))) taker = world.player;
    else if (world.player2 && world.player2.alive && rectOverlap(box, tankHitbox(world.player2))) taker = world.player2;
    if (taker) {
      applyPowerup(world, p, taker);
      world.bus.emit('powerup:pickup', { id: p.id, type: p.type });
      continue;
    }
    keep.push(p);
  }
  world.powerups = keep;
}

export function applyPowerup(world: World, p: Powerup, who: Tank = world.player): void {
  if (p.type === 'heal') {
    who.hp = Math.min(who.maxHp, who.hp + HEAL_AMOUNT);
    return;
  }
  if (p.type === 'scrap') {
    world.scrapGain += SCRAP_AMOUNT;
    return;
  }
  if (p.type === 'power') {
    world.powerTimer = POWER_TIME;     // 后拾取覆盖为满时长
    return;
  }
  if (p.type === 'rush') {
    world.rushTimer = RUSH_TIME;
    return;
  }
  if (p.type === 'shield') {
    who.shield = Math.max(who.shield, shieldPickupTime(world.shieldLv));
    return;
  }
  if (p.type === 'doubleShot') {
    world.doubleShot = doubleShotTime(world.doubleLv);
    return;
  }

  // 手雷：以拾取者为中心，GRENADE_RADIUS 内的敌人受到 GRENADE_DMG 伤害
  const cx = who.x + 8;
  const cy = who.y + 8;
  const r2 = GRENADE_RADIUS * GRENADE_RADIUS;
  for (const e of world.enemies) {
    if (!e.alive) continue;
    const dx = e.x + 8 - cx;
    const dy = e.y + 8 - cy;
    if (dx * dx + dy * dy > r2) continue;
    hurtEnemy(world, e, GRENADE_DMG);
  }
  world.shake = Math.max(world.shake, 5);
}
