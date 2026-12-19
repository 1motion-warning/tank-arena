import type { Bullet, GameEvents, Intent, Mine, Particle, Powerup, RoleId, SkillId, Tank, ThemeId, Warn } from '../types';
import { EventBus } from '../core/eventbus';
import { Rng } from '../core/rng';
import type { ParsedLevel } from './level';
import { makeTank } from './entities';
import { DIR_ANGLE } from './systems/aim';
import { DASH_SPEED_MUL, MAX_ENEMIES_ON_SCREEN, ROLES, SPAWN_INTERVAL, TILE, VIEW_W_L, VIEW_H_L, roleStats } from './rules';
import { tryMove } from './systems/movement';
import { fire, updateBullets } from './systems/combat';
import { updateEnemy } from './systems/ai';
import { updateSpawner } from './systems/spawner';
import { updateParticles } from './systems/fx';
import { updatePowerups, RUSH_SPEED_MUL } from './systems/powerup';
import { updateWarns } from './systems/boss';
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
  cols: number;
  rows: number;
  base: { tx: number; ty: number };
  playerStart: { tx: number; ty: number };
  p2Start: { tx: number; ty: number };
  spawns: Array<[number, number]>;
  camX: number;
  camY: number;
  bossId: number | null;
  warns: Warn[];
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
  doubleLv: number;
  shieldLv: number;
  scrapGain: number;
  powerTimer: number;
  rushTimer: number;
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
    cols: level.cols,
    rows: level.rows,
    base: level.base,
    playerStart: level.playerStart,
    p2Start: level.p2Start,
    spawns: level.spawns,
    camX: 0,
    camY: 0,
    bossId: null,
    warns: [],
    lavaCd: 0,
    player: makeTank(1, 'player', level.playerStart.tx * TILE, level.playerStart.ty * TILE, 'player', s, { level: 1, role, aim: -Math.PI / 2 }),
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
    doubleLv: 1,
    shieldLv: 1,
    scrapGain: 0,
    powerTimer: 0,
    rushTimer: 0,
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
    if ((p.shieldT ?? 0) > 0) {
      p.shieldT = Math.max(0, (p.shieldT ?? 0) - dt);
      if (p.shieldT === 0) { p.shieldHp = 0; p.shieldMax = 0; }
    }

    if (intent.moveDir !== null) {
      const baseSpeed = p.speed;
      const mul = terrainSpeedMul(world, p) * (world.dashTimer > 0 ? DASH_SPEED_MUL : 1) * (world.rushTimer > 0 ? RUSH_SPEED_MUL : 1);
      p.speed = baseSpeed * mul;
      const others = world.enemies.slice();
      if (world.player2 && world.player2.alive) others.push(world.player2);
      tryMove(world.grid, p, intent.moveDir, dt, others);
      p.speed = baseSpeed;
    }
    p.aim = DIR_ANGLE[p.dir];      // 炮口 = 车体朝向
    if (intent.fire) fire(world, p);
  }

  const q = world.player2;
  if (q && q.alive && intent2) {
    q.cd -= dt;
    if (q.shield > 0) q.shield -= dt;
    if ((q.shieldT ?? 0) > 0) {
      q.shieldT = Math.max(0, (q.shieldT ?? 0) - dt);
      if (q.shieldT === 0) { q.shieldHp = 0; q.shieldMax = 0; }
    }

    if (intent2.moveDir !== null) {
      const baseSpeed = q.speed;
      const mul = terrainSpeedMul(world, q) * (world.dashTimer2 > 0 ? DASH_SPEED_MUL : 1) * (world.rushTimer > 0 ? RUSH_SPEED_MUL : 1);
      q.speed = baseSpeed * mul;
      const others = world.enemies.slice();
      if (world.player.alive) others.push(world.player);
      tryMove(world.grid, q, intent2.moveDir, dt, others);
      q.speed = baseSpeed;
    }
    q.aim = DIR_ANGLE[q.dir];      // P2 炮口 = 车体朝向
    if (intent2.fire) fire(world, q);
  }

  if (world.doubleShot > 0) world.doubleShot -= dt;
  if (world.powerTimer > 0) world.powerTimer = Math.max(0, world.powerTimer - dt);
  if (world.rushTimer > 0) world.rushTimer = Math.max(0, world.rushTimer - dt);

  for (const e of world.enemies) {
    if (!e.alive) continue;
    e.cd -= dt;
    updateEnemy(world, e, dt);
  }

  updateBullets(world, dt);
  updateSpawner(world, dt);
  updatePowerups(world, dt);
  updateWarns(world, dt);
  updateSkills(world, dt);
  updateTerrain(world, dt);
  updateParticles(world, dt);
  world.shake *= 0.88;
  updateCamera(world);
}

function updateCamera(world: World): void {
  const maxX = Math.max(0, world.cols * TILE - VIEW_W_L);
  const maxY = Math.max(0, world.rows * TILE - VIEW_H_L);
  const p = world.player;
  const tx = p.alive ? p.x + 8 - VIEW_W_L / 2 : world.camX;
  const ty = p.alive ? p.y + 8 - VIEW_H_L / 2 : world.camY;
  world.camX = Math.max(0, Math.min(maxX, tx));
  world.camY = Math.max(0, Math.min(maxY, ty));
}
