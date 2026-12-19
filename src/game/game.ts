import type { EnemyType, GameEvents, Intent, LevelData, Phase } from '../types';
import { EventBus } from '../core/eventbus';
import { parseLevel } from './level';
import { createWorld, updateWorld, type World } from './world';
import { updateParticles } from './systems/fx';
import { canPlace } from './systems/movement';
import { killTank } from './systems/combat';
import { ENEMY_STATS, PLAYER_LIVES, PLAYER_START, RESPAWN_SHIELD, TILE } from './rules';
import level01 from '../data/levels/level01.json';
import level02 from '../data/levels/level02.json';
import level03 from '../data/levels/level03.json';
import level04 from '../data/levels/level04.json';
import level05 from '../data/levels/level05.json';
import level06 from '../data/levels/level06.json';

// 保留 T-013 的 6 关注册（dsh 原码为 3 关，若原样替换会丢失关卡 4-6）
const LEVEL_FILES = [level01, level02, level03, level04, level05, level06] as unknown as LevelData[];

const RESPAWN_DELAY = 0.8;       // 死亡后延迟复活（秒）
const RESPAWN_RETRY = 0.25;      // 出生点被占时的重试间隔
const RESPAWN_CLEAR_AFTER = 1.5; // 累计等待这么久仍被占 → 清掉占位敌人

export class Game {
  readonly bus = new EventBus<GameEvents>();
  phase: Phase = 'menu';
  levelIndex = 0;
  score = 0;
  best = 0;
  lives = PLAYER_LIVES;
  won = false;
  time = 0;
  kills: Record<EnemyType, number> = { normal: 0, fast: 0, heavy: 0 };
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
      }
    });
  }

  start(): void {
    this.score = 0;
    this.lives = PLAYER_LIVES;
    this.levelIndex = 0;
    this.won = false;
    this.time = 0;
    this.kills = { normal: 0, fast: 0, heavy: 0 };
    this.respawnTimer = 0;
    this.respawnWait = 0;
    this.loadLevel(0);
    this.phase = 'playing';
  }

  loadLevel(i: number): void {
    const data = LEVEL_FILES[i % LEVEL_FILES.length];
    this.world = createWorld(parseLevel(data), this.bus);
    this.levelIndex = i;
    this.respawnTimer = 0;
    this.respawnWait = 0;
  }

  nextLevel(): void {
    if (this.levelIndex + 1 >= LEVEL_FILES.length) {
      this.won = true;
      this.phase = 'gameOver';
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.phase = 'playing';
  }

  confirm(): void {
    if (this.phase === 'menu' || this.phase === 'gameOver') this.start();
    else if (this.phase === 'levelClear') this.nextLevel();
  }

  togglePause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
  }

  update(dt: number, intent: Intent): void {
    const w = this.world;
    if (!w) return;

    if (this.phase === 'playing') {
      updateWorld(w, dt, intent);
      this.time += dt;

      if (!w.player.alive && this.lives > 0) {
        if (this.respawnTimer <= 0) {
          // 刚被击毁：扣命并进入延迟复活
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

  /** 延迟复活：出生点被占则重试；累计超时后清掉占位敌人再复活 */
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
