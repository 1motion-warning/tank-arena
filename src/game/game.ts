import type { EnemyType, GameEvents, GameMode, Intent, LevelData, Phase, RoleId } from '../types';
import { EventBus } from '../core/eventbus';
import { parseLevel } from './level';
import { createWorld, updateWorld, type World } from './world';
import { updateParticles } from './systems/fx';
import { canPlace } from './systems/movement';
import { killTank } from './systems/combat';
import {
  ENEMY_STATS, PLAYER_LIVES, PLAYER_START, RESPAWN_SHIELD, STAGE_MAX_ENEMIES,
  STAGE_SPAWN_BASE, STAGE_SPAWN_STEP, TILE, ROLE_IDS, playerLevel, roleStats,
} from './rules';
import level01 from '../data/levels/level01.json';
import level02 from '../data/levels/level02.json';
import level03 from '../data/levels/level03.json';
import level04 from '../data/levels/level04.json';
import level05 from '../data/levels/level05.json';
import level06 from '../data/levels/level06.json';

const LEVEL_FILES = [level01, level02, level03, level04, level05, level06] as unknown as LevelData[];

const RESPAWN_DELAY = 0.8;
const RESPAWN_RETRY = 0.25;
const RESPAWN_CLEAR_AFTER = 1.5;

const ENDLESS_EXTRA_RATIO = 0.5;
const ENDLESS_SPEED_STEP = 0.15;
const ENDLESS_SPAWN_STEP = 0.15;
const ENDLESS_MIN_SPAWN = 1.0;

export class Game {
  readonly bus = new EventBus<GameEvents>();
  phase: Phase = 'menu';
  mode: GameMode = 'campaign';
  seed: number | null = null;
  dailyKey = '';
  role: RoleId = 'gale';
  roleCursor = 0;
  levelIndex = 0;
  score = 0;
  best = 0;
  lives = PLAYER_LIVES;
  won = false;
  time = 0;
  kills: Record<EnemyType, number> = { normal: 0, fast: 0, heavy: 0, turret: 0, sniper: 0, bomber: 0 };
  world: World | null = null;

  private respawnTimer = 0;
  private respawnWait = 0;

  constructor() {
    this.bus.on('tank:destroyed', (p) => {
      if (p.team === 'enemy') {
        const kind = p.kind as EnemyType;
        this.kills[kind] = (this.kills[kind] ?? 0) + 1;
        this.score += ENEMY_STATS[kind]?.score ?? 0;
        if (this.score > this.best) this.best = this.score;
        this.applyPlayerLevel();
      }
    });
  }

  get stageCount(): number { return LEVEL_FILES.length; }

  configure(opts: { mode?: GameMode; seed?: number; dailyKey?: string }): void {
    if (opts.mode) this.mode = opts.mode;
    if (opts.seed !== undefined) this.seed = opts.seed;
    if (opts.dailyKey !== undefined) this.dailyKey = opts.dailyKey;
  }

  /* ---- 角色选择窗（T-031） ---- */
  openRoleSelect(): void {
    if (this.phase === 'menu') {
      this.roleCursor = Math.max(0, ROLE_IDS.indexOf(this.role));
      this.phase = 'roleSelect';
    }
  }

  moveRoleCursor(delta: number): void {
    if (this.phase !== 'roleSelect') return;
    const n = ROLE_IDS.length;
    this.roleCursor = (this.roleCursor + delta + n) % n;
  }

  confirmRole(): void {
    if (this.phase !== 'roleSelect') return;
    this.role = ROLE_IDS[this.roleCursor];
    this.phase = 'menu';
  }

  cancelRoleSelect(): void {
    if (this.phase === 'roleSelect') this.phase = 'menu';
  }

  private worldSeed(i: number): number {
    return this.seed !== null ? this.seed + i : Date.now();
  }

  start(): void {
    this.score = 0;
    this.lives = PLAYER_LIVES;
    this.levelIndex = 0;
    this.won = false;
    this.time = 0;
    this.kills = { normal: 0, fast: 0, heavy: 0, turret: 0, sniper: 0, bomber: 0 };
    this.respawnTimer = 0;
    this.respawnWait = 0;
    this.loadLevel(0);
    this.phase = 'playing';
  }

  loadLevel(i: number): void {
    const base = LEVEL_FILES[i % LEVEL_FILES.length];
    const parsed = parseLevel(base);
    const cycle = Math.floor(i / LEVEL_FILES.length);
    const idx = i % LEVEL_FILES.length;

    if (this.mode === 'endless' && cycle > 0) {
      const extra = Math.ceil(parsed.enemyQueue.length * ENDLESS_EXTRA_RATIO * cycle);
      for (let k = 0; k < extra; k++) {
        parsed.enemyQueue.push(k % 3 === 2 ? 'heavy' : k % 2 === 0 ? 'normal' : 'fast');
      }
    }

    const world = createWorld(parsed, this.bus, this.worldSeed(i), this.role);

    // 难度曲线（T-030b）
    world.enemyLevel = 1 + Math.floor(idx / 2) + cycle;
    world.spawnInterval = Math.max(
      ENDLESS_MIN_SPAWN,
      STAGE_SPAWN_BASE - STAGE_SPAWN_STEP * idx - (this.mode === 'endless' ? ENDLESS_SPAWN_STEP * cycle : 0),
    );
    world.maxEnemies = Math.min(6, (STAGE_MAX_ENEMIES[idx] ?? 4) + (this.mode === 'endless' ? cycle : 0));
    world.enemySpeedMul = this.mode === 'endless' && cycle > 0
      ? Math.min(1.8, 1 + cycle * ENDLESS_SPEED_STEP)
      : 1;

    this.world = world;
    this.levelIndex = i;
    this.respawnTimer = 0;
    this.respawnWait = 0;

    this.applyPlayerLevel();
    world.player.hp = world.player.maxHp;
  }

  nextLevel(): void {
    if (this.mode === 'endless') {
      this.loadLevel(this.levelIndex + 1);
      this.phase = 'playing';
      return;
    }
    if (this.levelIndex + 1 >= LEVEL_FILES.length) {
      this.won = true;
      this.phase = 'gameOver';
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.phase = 'playing';
  }

  confirm(): void {
    if (this.phase === 'roleSelect') { this.confirmRole(); return; }
    if (this.phase === 'menu' || this.phase === 'gameOver') this.start();
    else if (this.phase === 'levelClear') this.nextLevel();
  }

  togglePause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
  }

  /** 技能输入（R） */
  requestSkill(): void {
    if (this.world && this.phase === 'playing') this.world.pendingSkill = true;
  }

  update(dt: number, intent: Intent): void {
    const w = this.world;
    if (!w) return;

    if (this.phase === 'playing') {
      updateWorld(w, dt, intent);
      this.time += dt;

      if (!w.player.alive && this.lives > 0) {
        if (this.respawnTimer <= 0) {
          this.lives--;
          this.respawnWait = 0;
          if (this.lives <= 0) {
            this.phase = 'gameOver';
          } else {
            this.respawnTimer = RESPAWN_DELAY;
          }
        } else {
          this.updateRespawn(dt, w);
        }
      } else if (w.baseDestroyed) {
        this.phase = 'gameOver';
      } else if (this.isLevelClear(w)) {
        this.phase = 'levelClear';
      }
    } else {
      updateParticles(w, dt);
    }
  }

  private isLevelClear(w: World): boolean {
    return w.spawnIndex >= w.level.enemyQueue.length && w.enemies.every(e => !e.alive);
  }

  private applyPlayerLevel(): void {
    const w = this.world;
    if (!w || !w.player.alive) return;
    const p = w.player;
    const lv = playerLevel(this.score);
    if (lv <= p.level) return;
    const s = roleStats(this.role, lv);
    const gain = s.maxHp - p.maxHp;
    p.level = lv;
    p.maxHp = s.maxHp;
    p.dmg = s.dmg;
    p.speed = s.speed;
    p.fireRate = s.fireRate;
    p.bulletSpeed = s.bulletSpeed;
    p.hp = Math.min(p.maxHp, p.hp + Math.max(0, gain));
  }

  private updateRespawn(dt: number, w: World): void {
    this.respawnTimer -= dt;
    if (this.respawnTimer > 0) return;

    const p = w.player;
    const x = PLAYER_START.tx * TILE;
    const y = PLAYER_START.ty * TILE;

    if (canPlace(w.grid, x, y, w.enemies)) {
      p.x = x;
      p.y = y;
      p.dir = 0;
      p.alive = true;
      p.shield = RESPAWN_SHIELD;
      p.cd = 0;
      p.hp = p.maxHp;
      this.respawnTimer = 0;
      this.respawnWait = 0;
      return;
    }

    this.respawnWait += RESPAWN_RETRY;
    if (this.respawnWait >= RESPAWN_CLEAR_AFTER - 1e-9) {
      for (const e of w.enemies) {
        if (!e.alive) continue;
        if (Math.abs(e.x - x) < 16 && Math.abs(e.y - y) < 16) killTank(w, e);
      }
      this.respawnWait = 0;
    }
    this.respawnTimer = RESPAWN_RETRY;
  }
}
