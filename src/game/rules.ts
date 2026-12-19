import type { BossKind, Dir, EnemyType, RoleId, SkillId } from '../types';

export const TILE = 16;
export const COLS = 21;
export const ROWS = 15;
export const FIELD_W = COLS * TILE;   // 336 逻辑 → 672 屏幕
export const FIELD_H = ROWS * TILE;   // 240 逻辑 → 480 屏幕
export const COLS_MIN = 21;
export const COLS_MAX = 31;
export const ROWS_MIN = 15;
export const ROWS_MAX = 21;
export const VIEW_W_L = COLS * TILE;   // 336 逻辑（视口 = 672 屏幕）
export const VIEW_H_L = ROWS * TILE;   // 240 逻辑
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
export const TILE_SWAMP = 6;          // 沼泽（减速 40%）
export const TILE_LAVA = 7;           // 岩浆（阻挡 + 相邻受伤）
export const TILE_BRIDGE = 8;         // 桥（可通行）
export const TILE_BRIDGE_BROKEN = 9;  // 断桥（阻挡）
export const TILE_ROCK = 10;          // 岩石（阻挡，不可破）
export const TILE_CRATE = 11;         // 木箱/集装箱（阻挡，可破 60 HP）

/* ================= 战斗 2.0 ================= */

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
  spdCap?: number;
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
  normal: { hp: 50, speed: 45, dmg: 10, fireRate: 1.10, bulletSpeed: 150, hpGain: 12, spdGain: 2, dmgGain: 2, rateGain: 0.01, score: 100 },
  fast:   { hp: 40, speed: 80, dmg: 8,  fireRate: 1.25, bulletSpeed: 170, hpGain: 6, spdGain: 6, dmgGain: 3, rateGain: 0.01, score: 200 },
  heavy:  { hp: 120, speed: 32, dmg: 8, fireRate: 1.50, bulletSpeed: 130, hpGain: 22, spdGain: 0, dmgGain: 3, rateGain: 0.01, score: 300 },
  turret: { hp: 150, speed: 0,  dmg: 18, fireRate: 1.80, bulletSpeed: 140, hpGain: 14, spdGain: 0, dmgGain: 3, rateGain: 0, score: 300 },
  sniper: { hp: 40, speed: 20, dmg: 30, fireRate: 2.6, bulletSpeed: 380, hpGain: 5, spdGain: 2, dmgGain: 3, rateGain: 0.02, spdCap: 40, score: 250 },
  bomber: { hp: 30, speed: 95, dmg: 30, fireRate: 99,   bulletSpeed: 0,   hpGain: 5, spdGain: 4, dmgGain: 4, rateGain: 0, score: 200 },
  coastalGun: { hp: 600, speed: 0, dmg: 14, fireRate: 2.4, bulletSpeed: 150, hpGain: 0, spdGain: 0, dmgGain: 0, rateGain: 0, score: 1000 },
  bogCroc: { hp: 450, speed: 55, dmg: 25, fireRate: 0, bulletSpeed: 0, hpGain: 0, spdGain: 0, dmgGain: 0, rateGain: 0, score: 1000 },
  duneWorm: { hp: 500, speed: 45, dmg: 30, fireRate: 0, bulletSpeed: 120, hpGain: 0, spdGain: 0, dmgGain: 0, rateGain: 0, score: 1000 },
  ruinMech: { hp: 800, speed: 30, dmg: 20, fireRate: 5, bulletSpeed: 0, hpGain: 0, spdGain: 0, dmgGain: 0, rateGain: 0, score: 1000 },
  magmaColossus: { hp: 700, speed: 35, dmg: 25, fireRate: 4, bulletSpeed: 0, hpGain: 0, spdGain: 0, dmgGain: 0, rateGain: 0, score: 1000 },
};

export function tankStats(kind: 'player' | EnemyType, level: number): CombatStats {
  const lv = Math.max(1, Math.floor(level));
  if (kind === 'player') {
    // 玩家：比例成长（每级 +5 HP / +2 伤害 / 速度 ×(1+0.015×(lv−1))）
    const base = PLAYER_BASE;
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
  // 敌人：绝对值增量 + spdCap 硬上限
  const b = ENEMY_STATS[kind];
  return {
    hp: b.hp + b.hpGain * (lv - 1),
    maxHp: b.hp + b.hpGain * (lv - 1),
    speed: Math.min(b.spdCap ?? Infinity, b.speed + b.spdGain * (lv - 1)),
    dmg: b.dmg + b.dmgGain * (lv - 1),
    fireRate: b.fireRate * Math.max(0.55, 1 - (lv - 1) * b.rateGain),
    bulletSpeed: b.bulletSpeed,
  };
}

export const PLAYER_LEVEL_STEP = 300;
export function playerLevel(score: number): number {
  return 1 + Math.floor(Math.max(0, score) / PLAYER_LEVEL_STEP);
}

/** @deprecated 用 tankStats('player', level) */
export const PLAYER_STATS = {
  speed: PLAYER_BASE.speed,
  hp: PLAYER_BASE.hp,
  fireRate: PLAYER_BASE.fireRate,
  bulletSpeed: PLAYER_BASE.bulletSpeed,
} as const;

/* ================= 道具 ================= */

export const POWERUP_TTL = 12;
export const DROP_CHANCE = 0.15;
export const SHIELD_TIME = 8;
export const DOUBLE_SHOT_TIME = 15;
export const GRENADE_RADIUS = 80;
export const GRENADE_DMG = 50;

/* ================= 技能（T-031：角色绑定 + 百分比成长） ================= */

export const SKILL_LV_MAX = 8;

export const SKILLS: Record<SkillId, { cd: number; name: string; glyph: string }> = {
  dash:      { cd: 4,  name: 'DASH',      glyph: 'D' },
  shield:    { cd: 11, name: 'SHIELD',    glyph: 'S' },
  pierce:    { cd: 9,  name: 'PIERCE',    glyph: 'P' },
  artillery: { cd: 11, name: 'ARTILLERY', glyph: 'A' },
  mine:      { cd: 7,  name: 'MINE',      glyph: 'M' },
  slow:      { cd: 14, name: 'SLOW',      glyph: 'F' },
};

export interface RoleDef {
  name: string;
  alias: string;
  skill: SkillId;
  color: string;
  passive: string;
}

export const ROLES: Record<RoleId, RoleDef> = {
  gale:    { name: 'GALE',    alias: 'URANUS',     skill: 'dash',      color: '#3f9a58', passive: '+10% SPEED' },
  bastion: { name: 'BASTION', alias: 'POLYPHEMUS', skill: 'shield',    color: '#2f6fd0', passive: '+20 MAX HP' },
  eye:     { name: 'THE EYE', alias: 'LYNCEUS',    skill: 'pierce',    color: '#e08a2f', passive: '+25% BULLET SPEED' },
  zeus:    { name: 'ZEUS',    alias: '',           skill: 'artillery', color: '#8a4fd0', passive: '+15% DAMAGE' },
  sapper:  { name: 'SAPPER',  alias: 'HERACLES',   skill: 'mine',      color: '#b0302a', passive: '-15% SKILL CD' },
  froze:   { name: 'FROZE',   alias: 'KHIONE',     skill: 'slow',      color: '#2fa39a', passive: '+20% SKILL TIME' },
};

export const ROLE_IDS: RoleId[] = ['gale', 'bastion', 'eye', 'zeus', 'sapper', 'froze'];

/** 技能等级倍率：每级 ×1.2（5 级 ×1.8） */
export function skillMult(lv: number): number {
  const l = Math.max(1, Math.min(SKILL_LV_MAX, Math.floor(lv)));
  return 1 + 0.2 * (l - 1);
}

/** 技能冷却：基础 × 0.9^(lv-1) × 角色冷却被动 */
export function skillCd(skill: SkillId, lv: number, role: RoleId): number {
  const l = Math.max(1, Math.min(SKILL_LV_MAX, Math.floor(lv)));
  const base = SKILLS[skill].cd;
  const roleMult = role === 'sapper' ? 0.85 : 1;
  return base * Math.pow(0.9, l - 1) * roleMult;
}

/** 角色被动应用到玩家属性 */
export function roleStats(role: RoleId, level: number): CombatStats {
  const s = tankStats('player', level);
  if (role === 'gale') s.speed *= 1.10;
  else if (role === 'bastion') { s.maxHp += 20; s.hp = s.maxHp; }
  else if (role === 'eye') s.bulletSpeed *= 1.25;
  else if (role === 'zeus') s.dmg *= 1.15;
  return s;
}

/** 技能效果常量（Lv1 基础值，实际乘以 skillMult(lv)） */
export const DASH_TIME = 0.25;
export const DASH_SPEED_MUL = 3;
export const DASH_DMG = 20;
export const SKILL_SHIELD_TIME = 4;
export const PIERCE_TARGETS = 3;
export const PIERCE_DMG_MUL = 1.5;
export const ARTILLERY_SHOTS = 3;
export const ARTILLERY_DMG = 30;
export const MINE_TTL = 5;
export const MINE_RADIUS = 32;
export const MINE_DMG = 60;
export const SLOW_TIME = 4;
export const SLOW_AMOUNT = 0.5;
export const SLOW_MAX_AMOUNT = 0.75;

/* ================= 关卡 / 难度 ================= */

export const CAMPAIGN_LEVELS = 20;
export const MAX_ENEMIES_ON_SCREEN = 4;
export const SPAWN_INTERVAL = 2.0;
export const PLAYER_LIVES = 3;
export const RESPAWN_SHIELD = 2;
export const SPAWN_POINTS: ReadonlyArray<readonly [number, number]> = [[0, 0], [10, 0], [20, 0]];
export const BASE_TILE = { tx: 10, ty: 14 } as const;
export const PLAYER_START = { tx: 8, ty: 14 } as const;
export const P2_START = { tx: 12, ty: 14 } as const;

export const STAGE_MAX_ENEMIES = [3, 3, 4, 4, 4, 5];
export const STAGE_SPAWN_BASE = 2.2;
export const STAGE_SPAWN_STEP = 0.1;

export const AIM_TURN_RATE = 5;        // 玩家炮塔转速（rad/s）
export const TURRET_TURN_RATE = 1.2;   // 敌方炮台转速（rad/s）
export const TURRET_AIM_TOL = 0.15;    // 炮台开火容差（rad）

/* ================= 地形（T-033b） ================= */
export const CRATE_HP = 60;
export const SWAMP_MUL = 0.6;
export const LAVA_DMG = 20;
export const LAVA_CD = 1.0;
export const BUSH_EYE_RANGE = 2;      // 小眼睛提示距离（格）

/* ================= 经济（T-038） ================= */
export const SKILL_UPGRADE_COST = [360, 900, 2100, 4500, 7200, 11500, 18000]; // Lv1→2 … Lv7→8
export const MAX_TANK_LEVEL = 20;
export function scrapNeed(level: number): number { return 30 + 15 * (level - 1); }

export const SCRAP_PER_KILL: Record<EnemyType, number> = {
  normal: 4, fast: 6, heavy: 10, turret: 10, sniper: 8, bomber: 6,
  coastalGun: 30, bogCroc: 30, duneWorm: 30, ruinMech: 30, magmaColossus: 30,
};
export const MEDAL_PER_KILL: Record<EnemyType, number> = {
  normal: 1, fast: 2, heavy: 3, turret: 3, sniper: 3, bomber: 2,
  coastalGun: 10, bogCroc: 10, duneWorm: 10, ruinMech: 10, magmaColossus: 10,
};
export const SCRAP_CLEAR_BONUS = 20;
export const MEDAL_RUN_CAP = 199;
export const DAILY_FIRST_BONUS = 50;
export const ENDLESS_5_ROUND_BONUS = 30;

/* ================= v2.1 战斗数值 ================= */
export const PIERCE_PLAYER_LV_MAX = 8;
export function playerPierceMul(skillLv: number): number {
  const l = Math.max(1, Math.min(PIERCE_PLAYER_LV_MAX, skillLv));
  return 0.3 + (0.4 * (l - 1)) / (PIERCE_PLAYER_LV_MAX - 1);
}
export function playerPierceTargets(skillLv: number): number {
  const l = Math.max(1, Math.min(PIERCE_PLAYER_LV_MAX, skillLv));
  return 2 + Math.floor((l - 1) / 2);
}

export const SNIPER_LV_MAX = 10;
export const SNIPER_SPEED_CAP = 40;
export function sniperPierceMul(enemyLevel: number): number {
  const l = Math.max(1, Math.min(SNIPER_LV_MAX, enemyLevel));
  return 0.3 + (0.4 * (l - 1)) / (SNIPER_LV_MAX - 1);
}

export const SKILL_SHIELD_HP = 30;
export function skillShieldHp(lv: number): number {
  const l = Math.max(1, Math.min(SKILL_LV_MAX, lv));
  return Math.round(SKILL_SHIELD_HP * (1 + 0.2 * (l - 1)));
}
export function skillShieldDur(lv: number): number {
  const l = Math.max(1, Math.min(SKILL_LV_MAX, lv));
  return 1 + (l - 1) / (SKILL_LV_MAX - 1);
}

export const DOUBLE_LV_MAX = 5;
export const DOUBLE_UPGRADE_COST = [150, 300, 600, 1200];
export function doubleShotTime(lv: number): number {
  const l = Math.max(1, Math.min(DOUBLE_LV_MAX, lv));
  return 7 + 1.25 * (l - 1);
}

export function stageMaxEnemies(idx: number): number { return Math.min(10, 4 + Math.floor(idx / 2)); }
export function stageSpawnInterval(idx: number): number { return Math.max(0.9, 2.0 - 0.06 * idx); }
export function stageQueueLength(idx: number): number { return 12 + idx; }

export const SHIELD_LV_MAX = 5;
export const SHIELD_UPGRADE_COST = [150, 300, 600, 1200]; // Lv1→2 … Lv4→5
export function shieldPickupTime(lv: number): number {
  const l = Math.max(1, Math.min(SHIELD_LV_MAX, lv));
  return 1 + 0.25 * (l - 1);   // 1.0 / 1.25 / 1.5 / 1.75 / 2.0 s
}

/* ================= BOSS（T-044） ================= */
export const BOSS_KINDS: BossKind[] = ['coastalGun', 'bogCroc', 'duneWorm', 'ruinMech', 'magmaColossus'];
export const BOSS_NAMES: Record<BossKind, string> = {
  coastalGun: 'COASTAL GUN',
  bogCroc: 'BOG CROC',
  duneWorm: 'DUNE WORM',
  ruinMech: 'RUIN MECH',
  magmaColossus: 'MAGMA COLOSSUS',
};
export const BOSS_FAN_SHOTS = 3;
export const BOSS_FAN_DEG = 20;
export const BOSS_WARN_TIME = 1.0;
export const COASTAL_SUMMON_INTERVAL = 8;
export const COASTAL_SUMMON_COUNT = 2;
export const RUIN_MISSILE_INTERVAL = 5;
export const RUIN_MISSILE_COUNT = 3;
export const RUIN_MISSILE_RADIUS = 24;
export const RUIN_MISSILE_DMG = 18;
export const RUIN_SLAM_INTERVAL = 4;
export const RUIN_SLAM_RADIUS = 48;
export const RUIN_SLAM_WARN = 1.2;
export const RUIN_SLAM_DMG = 25;
export const RUIN_OVERHEAT_RATIO = 0.5;
