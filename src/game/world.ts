import type { Bullet, GameEvents, Intent, Particle, Powerup, Tank } from '../types';
import { EventBus } from '../core/eventbus';
import { Rng } from '../core/rng';
import type { ParsedLevel } from './level';
import { makeTank } from './entities';
import { PLAYER_START, PLAYER_STATS, SPAWN_INTERVAL, TILE } from './rules';
import { tryMove } from './systems/movement';
import { fire, updateBullets } from './systems/combat';
import { updateEnemy } from './systems/ai';
import { updateSpawner } from './systems/spawner';
import { updateParticles } from './systems/fx';
import { updatePowerups } from './systems/powerup';

export interface World {
  level: ParsedLevel;
  grid: number[][];
  brickMask: number[][];
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  powerups: Powerup[];
  particles: Particle[];
  spawnIndex: number;
  spawnTimer: number;
  shake: number;
  baseDestroyed: boolean;
  doubleShot: number;
  enemySpeedMul: number;   // 敌人速度倍率（无尽递增）
  spawnInterval: number;   // 刷怪间隔（秒）
  nextId: number;
  rng: Rng;
  bus: EventBus<GameEvents>;
}

export function createWorld(
  level: ParsedLevel,
  bus: EventBus<GameEvents>,
  seed: number = Date.now(),
): World {
  return {
    level,
    grid: level.grid.map(row => row.slice()),
    brickMask: level.brickMask.map(row => row.slice()),
    player: makeTank(1, 'player', PLAYER_START.tx * TILE, PLAYER_START.ty * TILE, 'player', PLAYER_STATS),
    enemies: [],
    bullets: [],
    powerups: [],
    particles: [],
    spawnIndex: 0,
    spawnTimer: 0.5,
    shake: 0,
    baseDestroyed: false,
    doubleShot: 0,
    enemySpeedMul: 1,
    spawnInterval: SPAWN_INTERVAL,
    nextId: 2,
    rng: new Rng(seed),
    bus,
  };
}

export function updateWorld(world: World, dt: number, intent: Intent): void {
  const p = world.player;
  if (p.alive) {
    p.cd -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (intent.moveDir !== null) tryMove(world.grid, p, intent.moveDir, dt, world.enemies);
    if (intent.fire) fire(world, p);
  }

  if (world.doubleShot > 0) world.doubleShot -= dt;

  for (const e of world.enemies) {
    if (!e.alive) continue;
    e.cd -= dt;
    updateEnemy(world, e, dt);
  }

  updateBullets(world, dt);
  updateSpawner(world, dt);
  updatePowerups(world, dt);
  updateParticles(world, dt);
  world.shake *= 0.88;
}
