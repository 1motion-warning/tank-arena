import type { EnemyType, GameEvents, Intent, LevelData, Phase } from '../types';
import { EventBus } from '../core/eventbus';
import { parseLevel } from './level';
import { createWorld, updateWorld, type World } from './world';
import { updateParticles } from './systems/fx';
import { ENEMY_STATS, PLAYER_LIVES, PLAYER_START, RESPAWN_SHIELD, TILE } from './rules';
import level01 from '../data/levels/level01.json';
import level02 from '../data/levels/level02.json';
import level03 from '../data/levels/level03.json';
import level04 from '../data/levels/level04.json';
import level05 from '../data/levels/level05.json';
import level06 from '../data/levels/level06.json';

const LEVEL_FILES = [level01, level02, level03, level04, level05, level06] as unknown as LevelData[];

export class Game {
  readonly bus = new EventBus<GameEvents>();
  phase: Phase = 'menu';
  levelIndex = 0;
  score = 0;
  best = 0;
  lives = PLAYER_LIVES;
  time = 0;
  kills: Record<EnemyType, number> = { normal: 0, fast: 0, heavy: 0 };
  won = false;
  world: World | null = null;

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
    this.loadLevel(0);
    this.phase = 'playing';
  }

  loadLevel(i: number): void {
    const data = LEVEL_FILES[i % LEVEL_FILES.length];
    this.world = createWorld(parseLevel(data), this.bus);
    this.levelIndex = i;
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

      if (!w.player.alive) {
        this.lives--;
        if (this.lives <= 0) {
          this.phase = 'gameOver';
        } else {
          this.respawn();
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

  private respawn(): void {
    const p = this.world!.player;
    p.x = PLAYER_START.tx * TILE;
    p.y = PLAYER_START.ty * TILE;
    p.dir = 0;
    p.alive = true;
    p.shield = RESPAWN_SHIELD;
    p.cd = 0;
  }
}
