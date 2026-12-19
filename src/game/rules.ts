import type { Dir, EnemyType, SkillId } from '../types';

export const TILE = 16;
export const COLS = 13;
export const ROWS = 13;
export const FIELD_W = COLS * TILE;   // 208
export const FIELD_H = ROWS * TILE;   // 208
export const VIEW_W = 320;
export const VIEW_H = 240;

export const TANK_SIZE = 16;
export const BULLET_SIZE = 4;
export const SNAP = 8;

export const DIRS: ReadonlyArray<readonly [number, number]> = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export const DIR_UP: Dir = 0;

export const TILE_EMPTY = 0;
export const TILE_BRICK = 1;
export const TILE_STEEL = 2;
export const TILE_WATER = 3;
export const TILE_GRASS = 4;
export const TILE_BASE = 5;

export const MAX_ENEMIES_ON_SCREEN = 4;
export const SPAWN_INTERVAL = 2.0;
export const PLAYER_LIVES = 3;
export const RESPAWN_SHIELD = 2;
export const SPAWN_POINTS: ReadonlyArray<readonly [number, number]> = [[0, 0], [6, 0], [12, 0]];
export const BASE_TILE = { tx: 6, ty: 12 } as const;
export const PLAYER_START = { tx: 4, ty: 12 } as const;

// ---- 战斗 2.0：基础属性 + 每级成长 ----
export interface TankBaseStats {
  hp: number;
  speed: number;
  dmg: number;
  fireRate: number;
  bulletSpeed: number;
  hpGain: number;
  spdGain: number;
  dmgGain: number;
  rateGain: number;
  score: number;
}

export interface CombatStats {
  hp: number;
  maxHp: number;
  speed: number;
  dmg: number;
  fireRate: number;
  bulletSpeed: number;
}

export const PLAYER_BASE: TankBaseStats = {
  hp: 100, speed: 70, dmg: 25, fireRate: 0.35, bulletSpeed: 190,
  hpGain: 5, spdGain: 0.015, dmgGain: 2, rateGain: 0.01, score: 0,
};

export const ENEMY_STATS: Record<EnemyType, TankBaseStats> = {
  normal: { hp: 50, speed: 45, dmg: 10, fireRate: 1.10, bulletSpeed: 150, hpGain: 5, spdGain: 0.01, dmgGain: 1.5, rateGain: 0.005, score: 100 },
  fast:   { hp: 40, speed: 80, dmg: 8,  fireRate: 1.25, bulletSpeed: 170, hpGain: 3, spdGain: 0.03, dmgGain: 1,   rateGain: 0.01,  score: 200 },
  heavy:  { hp: 120, speed: 32, dmg: 8, fireRate: 1.50, bulletSpeed: 130, hpGain: 10, spdGain: 0.005, dmgGain: 1, rateGain: 0.005, score: 300 },
  turret: { hp: 150, speed: 0,  dmg: 18, fireRate: 1.40, bulletSpeed: 150, hpGain: 12, spdGain: 0,   dmgGain: 2,   rateGain: 0.01,  score: 300 },
  sniper: { hp: 40, speed: 28, dmg: 30, fireRate: 2.20, bulletSpeed: 380, hpGain: 2, spdGain: 0.01, dmgGain: 4,   rateGain: 0.005, score: 250 },
  bomber: { hp: 30, speed: 95, dmg: 30, fireRate: 99,   bulletSpeed: 0,   hpGain: 4, spdGain: 0.02, dmgGain: 3,   rateGain: 0,     score: 200 },
};

/** 按等级计算属性：HP 线性、速度百分比、伤害线性、射速递减（下限 55%） */
export function tankStats(kind: 'player' | EnemyType, level: number): CombatStats {
  const base = kind === 'player' ? PLAYER_BASE : ENEMY_STATS[kind];
  const lv = Math.max(1, Math.floor(level));
  const hp = base.hp + (lv - 1) * base.hpGain;
  return {
    hp,
    maxHp: hp,
    speed: base.speed * (1 + (lv - 1) * base.spdGain),
    dmg: base.dmg + (lv - 1) * base.dmgGain,
    fireRate: base.fireRate * Math.max(0.55, 1 - (lv - 1) * base.rateGain),
    bulletSpeed: base.bulletSpeed,
  };
}

/** 玩家等级：每 300 分升 1 级 */
export const PLAYER_LEVEL_STEP = 300;
export function playerLevel(score: number): number {
  return 1 + Math.floor(Math.max(0, score) / PLAYER_LEVEL_STEP);
}

// 技能/爆炸伤害
export const ARTILLERY_DMG = 30;
export const MINE_DMG = 60;
export const GRENADE_DMG = 50;

// ===== T-016 技能系统 =====
export const SKILL_IDS: SkillId[] = ['dash', 'mine', 'artillery', 'slow'];

export const SKILLS: Record<SkillId, { cd: number; name: string }> = {
  dash:      { cd: 5,  name: 'DASH' },
  mine:      { cd: 8,  name: 'MINE' },
  artillery: { cd: 12, name: 'ARTILLERY' },
  slow:      { cd: 15, name: 'SLOW' },
};

export const DASH_TIME = 0.25;
export const DASH_SPEED_MUL = 3;
export const MINE_TTL = 5;
export const MINE_RADIUS = 32;     // 2 格
export const ARTILLERY_SHOTS = 3;
export const SLOW_TIME = 4;
export const SLOW_MUL = 0.5;

/** @deprecated 用 tankStats('player', level) */
export const PLAYER_STATS = {
  speed: PLAYER_BASE.speed,
  hp: PLAYER_BASE.hp,
  fireRate: PLAYER_BASE.fireRate,
  bulletSpeed: PLAYER_BASE.bulletSpeed,
} as const;
