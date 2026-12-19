import type { Bullet, GameEvents, Intent, Mine, Particle, Powerup, RoleId, SkillId, Tank, ThemeId } from '../types';
import { EventBus } from '../core/eventbus';
import { Rng } from '../core/rng';
import type { ParsedLevel } from './level';
import { makeTank } from './entities';
import {
  AIM_TURN_RATE, DASH_SPEED_MUL, MAX_ENEMIES_ON_SCREEN, PLAYER_START, ROLES, SPAWN_INTERVAL, TILE, roleStats,
} from './rules';
import { aimTargetAngle, turnToward } from './systems/aim';
import { tryMove } from './systems/movement';
import { fire, updateBullets } from './systems/combat';
import { updateEnemy } from './systems/ai';
import { updateSpawner } from './systems/spawner';
import { updateParticles } from './systems/fx';
import { updatePowerups } from './systems/powerup';
import { updateSkills, useSkill } from './systems/skills';
import { buildBushIds } from './systems/visibility';
import { terrainSpeedMul, updateTerrain } from './systems/terrain';

export interface World {
  level: ParsedLevel;
  grid: number[][];
  brickMask: number[][];
  theme: ThemeId;
  crateHp: number[][];
  bushIds: number[][];
  lavaCd: number;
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
  spawnInterval: number;
  maxEnemies: number;
  enemyLevel: number;
  role: RoleId;
  skillId: SkillId;
  skillLv: number;
  skillCd: number;
  dashTimer: number;
  slowTimer: number;
  slowMul: number;
  pendingSkill: boolean;
  player2: Tank | null;
  skillCd2: number;
  dashTimer2: number;
  pendingSkill2: boolean;
  nextId: number;
  rng: Rng;
  bus: EventBus<GameEvents>;
}

export function createWorld(
  level: ParsedLevel,
  bus: EventBus<GameEvents>,
  seed: number = Date.now(),
  role: RoleId = 'gale',
): World {
  const s = roleStats(role, 1);
  return {
    level,
    grid: level.grid.map(row => row.slice()),
    brickMask: level.brickMask.map(row => row.slice()),
    theme: level.theme,
    crateHp: level.crateHp.map(r => r.slice()),
    bushIds: buildBushIds(level.grid),
    lavaCd: 0,
    player: makeTank(1, 'player', PLAYER_START.tx * TILE, PLAYER_START.ty * TILE, 'player', s, { level: 1, role, aim: -Math.PI / 2 }),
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
    spawnInterval: SPAWN_INTERVAL,
    maxEnemies: MAX_ENEMIES_ON_SCREEN,
    enemyLevel: 1,
    role,
    skillId: ROLES[role].skill,
    skillLv: 1,
    skillCd: 0,
    dashTimer: 0,
    slowTimer: 0,
    slowMul: 1,
    pendingSkill: false,
    player2: null,
    skillCd2: 0,
    dashTimer2: 0,
    pendingSkill2: false,
    nextId: 2,
    rng: new Rng(seed),
    bus,
  };
}

export function updateWorld(world: World, dt: number, intent: Intent, intent2?: Intent | null): void {
  if (world.pendingSkill) {
    useSkill(world, world.player, 1);
    world.pendingSkill = false;
  }
  if (world.pendingSkill2 && world.player2) {
    useSkill(world, world.player2, 2);
    world.pendingSkill2 = false;
  }

  const p = world.player;
  if (p.alive) {
    p.cd -= dt;
    if (p.shield > 0) p.shield -= dt;

    const aimTarget = aimTargetAngle(world, p, intent);
    if (aimTarget !== null) p.aim = turnToward(p.aim ?? aimTarget, aimTarget, AIM_TURN_RATE * dt);

    if (intent.moveDir !== null) {
      const baseSpeed = p.speed;
      const mul = terrainSpeedMul(world, p) * (world.dashTimer > 0 ? DASH_SPEED_MUL : 1);
      p.speed = baseSpeed * mul;
      const others = world.enemies.slice();
      if (world.player2 && world.player2.alive) others.push(world.player2);
      tryMove(world.grid, p, intent.moveDir, dt, others);
      p.speed = baseSpeed;
    }
    if (intent.fire) fire(world, p);
  }

  const q = world.player2;
  if (q && q.alive && intent2) {
    q.cd -= dt;
    if (q.shield > 0) q.shield -= dt;

    const aimTarget2 = aimTargetAngle(world, q, intent2);
    if (aimTarget2 !== null) q.aim = turnToward(q.aim ?? aimTarget2, aimTarget2, AIM_TURN_RATE * dt);

    if (intent2.moveDir !== null) {
      const baseSpeed = q.speed;
      const mul = terrainSpeedMul(world, q) * (world.dashTimer2 > 0 ? DASH_SPEED_MUL : 1);
      q.speed = baseSpeed * mul;
      const others = world.enemies.slice();
      if (world.player.alive) others.push(world.player);
      tryMove(world.grid, q, intent2.moveDir, dt, others);
      q.speed = baseSpeed;
    }
    if (intent2.fire) fire(world, q);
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
  updateTerrain(world, dt);
  updateParticles(world, dt);
  world.shake *= 0.88;
}
