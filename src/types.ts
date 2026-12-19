export type Dir = 0 | 1 | 2 | 3;
export type Team = 'player' | 'enemy';
export type EnemyType = 'normal' | 'fast' | 'heavy' | 'turret' | 'sniper' | 'bomber';
export type PowerupType = 'shield' | 'doubleShot' | 'grenade';
export type Phase = 'menu' | 'playing' | 'paused' | 'levelClear' | 'gameOver';
export type GameMode = 'campaign' | 'endless' | 'daily';
export type SkillId = 'dash' | 'mine' | 'artillery' | 'slow';

export interface Mine {
  id: number;
  x: number;
  y: number;
  ttl: number;
}

export interface Tank {
  id: number;
  team: Team;
  kind: 'player' | EnemyType;
  x: number;
  y: number;
  dir: Dir;
  speed: number;
  hp: number;
  maxHp: number;     // 最大生命
  dmg: number;       // 每发子弹伤害
  level: number;     // 等级
  cd: number;
  alive: boolean;
  fireRate: number;
  bulletSpeed: number;
  maxBullets: number;
  shield: number;
  aiTimer: number;
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  dir: Dir;
  speed: number;
  team: Team;
  ownerId: number;
  alive: boolean;
  dmg?: number;
}

export interface Powerup {
  id: number;
  type: PowerupType;
  x: number;
  y: number;
  ttl: number;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string;
}

export interface Intent {
  moveDir: Dir | null;
  fire: boolean;
}

export type GameEvents = {
  'tank:fire': { id: number };
  'tile:hit': { tx: number; ty: number; destroyed: boolean };
  'tank:hit': { id: number; hp: number };
  'tank:destroyed': { id: number; x: number; y: number; team: Team; kind: Tank['kind'] };
  'base:destroyed': { x: number; y: number };
  'powerup:spawn': { id: number; type: PowerupType };
  'powerup:pickup': { id: number; type: PowerupType };
  'powerup:expire': { id: number };
  'level:clear': Record<string, never>;
  'game:over': Record<string, never>;
};

export interface LevelData {
  id: string;
  name: string;
  map: string[];
  enemyQueue: EnemyType[];
}
