export type Dir = 0 | 1 | 2 | 3;
export type Team = 'player' | 'enemy';
export type BossKind = 'coastalGun' | 'bogCroc' | 'duneWorm' | 'ruinMech' | 'magmaColossus';
export type EnemyType = 'normal' | 'fast' | 'heavy' | 'turret' | 'sniper' | 'bomber' | BossKind;
export type PowerupType = 'shield' | 'doubleShot' | 'grenade' | 'heal' | 'scrap' | 'power' | 'rush';
export type SkillId = 'dash' | 'shield' | 'pierce' | 'artillery' | 'mine' | 'slow';
export type RoleId = 'gale' | 'bastion' | 'eye' | 'zeus' | 'sapper' | 'froze';
export type Phase = 'menu' | 'roleSelect' | 'levelSelect' | 'upgrade' | 'board' | 'about' | 'playing' | 'paused' | 'levelClear' | 'gameOver';
export type GameMode = 'campaign' | 'endless' | 'daily';
export type ThemeId = 'beach' | 'swamp' | 'volcano' | 'desert' | 'ruins';
export type MenuItemId = 'continue' | 'solo' | 'upgrade' | 'coop' | 'board' | 'about';

export interface MetaSave {
  version: 3;
  best: number;
  started: boolean;
  lastRole: RoleId;
  lastMode: GameMode;
  lastLevel: number;
  unlocked: number;
  cleared: number[];
  board: { today: { date: string; scores: number[] }; allTime: number[] };
  medal: number;
  skillLv: Record<RoleId, number>;
  dailyDone: string;
  doubleLv: number;
  shieldLv: number;
}

export interface Warn { id: number; x: number; y: number; r: number; t: number; max: number; dmg: number; }

export interface Mine {
  id: number;
  x: number;
  y: number;
  ttl: number;
  radius: number;
  dmg: number;
}

export interface Tank {
  id: number;
  team: Team;
  kind: 'player' | EnemyType;
  role?: RoleId;
  x: number;
  y: number;
  dir: Dir;
  speed: number;
  hp: number;
  maxHp: number;
  dmg: number;
  level: number;
  cd: number;
  alive: boolean;
  fireRate: number;
  bulletSpeed: number;
  maxBullets: number;
  shield: number;
  shieldHp?: number;
  shieldT?: number;
  shieldMax?: number;
  aiTimer: number;
  aim?: number;
  timerB?: number;
  timerC?: number;
  hidden?: boolean;
  armor?: number;
  armorMax?: number;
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
  pierce?: number;
  hitIds?: number[];
  angle?: number;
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
  pointer?: { x: number; y: number } | null;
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
  'level:clear': { level: number };
  'game:over': { score: number; mode: GameMode; level: number };
};

export interface LevelData {
  id: string;
  name: string;
  theme?: ThemeId;
  map: string[];
  enemyQueue: EnemyType[];
  boss?: boolean;
  bossKind?: BossKind;
  base?: { tx: number; ty: number };
  playerStart?: { tx: number; ty: number };
  p2Start?: { tx: number; ty: number };
  spawns?: Array<[number, number]>;
}
