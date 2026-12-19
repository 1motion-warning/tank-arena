import type { Bullet, GameEvents, Intent, Mine, Particle, Powerup, SkillId, Tank } from '../types';
import { EventBus } from '../core/eventbus';
import { Rng } from '../core/rng';
import type { ParsedLevel } from './level';
import { makeTank } from './entities';
import { DASH_SPEED_MUL, PLAYER_START, SPAWN_INTERVAL, TILE, tankStats } from './rules';
import { tryMove } from './systems/movement';
import { fire, updateBullets } from './systems/combat';
import { updateEnemy } from './systems/ai';
import { updateSpawner } from './systems/spawner';
import { updateParticles } from './systems/fx';
import { updatePowerups } from './systems/powerup';
import { updateSkills, useSkill } from './systems/skills';

export interface World {
  level: ParsedLevel;
  grid: number[][];
  brickMask: number[][];
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  powerups: Powerup[];
  particles: Particle[];
  mines: Mine[];
  spawnIndex: number;
  spawnTimer: number;
  shake: number;
  baseDestroyed: boolean;
  doubleShot: number;
  enemySpeedMul: number;
  enemyLevel: number;
  spawnInterval: number;
  skillCd: Record<SkillId, number>;
  dashTimer: number;
  slowTimer: number;
  pendingSkill: SkillId | null;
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
    player: makeTank(1, 'player', PLAYER_START.tx * TILE, PLAYER_START.ty * TILE, 'player', tankStats('player', 1)),
    enemies: [],
    bullets: [],
    powerups: [],
    particles: [],
    mines: [],
    spawnIndex: 0,
    spawnTimer: 0.5,
    shake: 0,
    baseDestroyed: false,
    doubleShot: 0,
    enemySpeedMul: 1,
    enemyLevel: 1,
    spawnInterval: SPAWN_INTERVAL,
    skillCd: { dash: 0, mine: 0, artillery: 0, slow: 0 },
    dashTimer: 0,
    slowTimer: 0,
    pendingSkill: null,
    nextId: 2,
    rng: new Rng(seed),
    bus,
  };
}

export function updateWorld(world: World, dt: number, intent: Intent): void {
  if (world.pendingSkill !== null) {
    useSkill(world, world.pendingSkill);
    world.pendingSkill = null;
  }

  const p = world.player;
  if (p.alive) {
    p.cd -= dt;
    if (p.shield > 0) p.shield -= dt;
    if (intent.moveDir !== null) {
      const baseSpeed = p.speed;
      if (world.dashTimer > 0) p.speed = baseSpeed * DASH_SPEED_MUL;
      tryMove(world.grid, p, intent.moveDir, dt, world.enemies);
      p.speed = baseSpeed;
    }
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
  updateSkills(world, dt);
  updateParticles(world, dt);
  world.shake *= 0.88;
}
