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

export const PLAYER_STATS = { speed: 60, fireRate: 0.35, bulletSpeed: 190, maxBullets: 1, hp: 1 } as const;

export const ENEMY_STATS: Record<EnemyType, { speed: number; fireRate: number; bulletSpeed: number; hp: number; score: number }> = {
  normal: { speed: 45, fireRate: 1.1, bulletSpeed: 150, hp: 1, score: 100 },
  fast:   { speed: 78, fireRate: 1.3, bulletSpeed: 170, hp: 1, score: 200 },
  heavy:  { speed: 34, fireRate: 1.5, bulletSpeed: 130, hp: 3, score: 300 },
  turret: { speed: 0,  fireRate: 1.4, bulletSpeed: 150, hp: 5, score: 300 },
  sniper: { speed: 28, fireRate: 2.2, bulletSpeed: 380, hp: 1, score: 250 },
  bomber: { speed: 95, fireRate: 99,  bulletSpeed: 0,   hp: 1, score: 200 },
};

export const MAX_ENEMIES_ON_SCREEN = 4;
export const SPAWN_INTERVAL = 2.0;
export const PLAYER_LIVES = 3;
export const RESPAWN_SHIELD = 2;
export const SPAWN_POINTS: ReadonlyArray<readonly [number, number]> = [[0, 0], [6, 0], [12, 0]];
export const BASE_TILE = { tx: 6, ty: 12 } as const;
export const PLAYER_START = { tx: 4, ty: 12 } as const;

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
