export type Dir = 0 | 1 | 2 | 3;            // 上 右 下 左
export type Team = 'player' | 'enemy';
export type EnemyType = 'normal' | 'fast' | 'heavy';
export type Phase = 'menu' | 'playing' | 'paused' | 'levelClear' | 'gameOver';

export interface Tank {
  id: number;
  team: Team;
  kind: 'player' | EnemyType;
  x: number; y: number;      // 左上角像素坐标
  dir: Dir;
  speed: number;             // px/秒
  hp: number;
  cd: number;                // 开火冷却剩余秒
  alive: boolean;
  fireRate: number;          // 开火间隔秒
  bulletSpeed: number;
  maxBullets: number;
  shield: number;            // 护盾剩余秒
  aiTimer: number;
}

export interface Bullet {
  id: number;
  x: number; y: number;
  dir: Dir;
  speed: number;
  team: Team;
  ownerId: number;
  alive: boolean;
}

export interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; color: string;
}

export interface Intent {
  moveDir: Dir | null;
  fire: boolean;
}

/** 事件表：所有跨模块通信都走它 */
export type GameEvents = {
  'tank:fire': { id: number };
  'tile:hit': { tx: number; ty: number; destroyed: boolean };
  'tank:hit': { id: number; hp: number };
  'tank:destroyed': { id: number; x: number; y: number; team: Team; kind: Tank['kind'] };
  'base:destroyed': { x: number; y: number };
  'level:clear': Record<string, never>;
  'game:over': Record<string, never>;
};

export interface LevelData {
  id: string;
  name: string;
  map: string[];             // 13 行 × 13 字符
  enemyQueue: EnemyType[];
}
