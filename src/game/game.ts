import type { EnemyType, GameEvents, GameMode, Intent, LevelData, MetaSave, Phase, RoleId, Tank, ThemeId } from '../types';
import { EventBus } from '../core/eventbus';
import { loadMeta, saveMeta, todayKey, getSkillLv, tryUpgradeSkill, getDoubleLv, tryUpgradeDouble, getShieldLv, tryUpgradeShield } from '../core/save';
import { parseLevel } from './level';
import { makeTank } from './entities';
import { createWorld, updateWorld, type World } from './world';
import { updateParticles } from './systems/fx';
import { canPlace } from './systems/movement';
import { killTank } from './systems/combat';
import {
  ENEMY_STATS, PLAYER_LIVES, RESPAWN_SHIELD, STAGE_MAX_ENEMIES,
  STAGE_SPAWN_BASE, STAGE_SPAWN_STEP, TILE, ROLE_IDS, playerLevel, roleStats,
  MEDAL_PER_KILL, MEDAL_RUN_CAP, SCRAP_PER_KILL, SCRAP_CLEAR_BONUS,
  DAILY_FIRST_BONUS, ENDLESS_5_ROUND_BONUS, MAX_TANK_LEVEL, scrapNeed,
  stageMaxEnemies, stageSpawnInterval, stageQueueLength,
  COASTAL_SUMMON_INTERVAL, RUIN_MISSILE_INTERVAL, RUIN_SLAM_INTERVAL, tankStats,
} from './rules';
import level01 from '../data/levels/level01.json';
import level02 from '../data/levels/level02.json';
import level03 from '../data/levels/level03.json';
import level04 from '../data/levels/level04.json';
import level05 from '../data/levels/level05.json';
import level06 from '../data/levels/level06.json';
import level07 from '../data/levels/level07.json';
import level08 from '../data/levels/level08.json';
import level09 from '../data/levels/level09.json';
import level10 from '../data/levels/level10.json';
import level11 from '../data/levels/level11.json';
import level12 from '../data/levels/level12.json';
import level13 from '../data/levels/level13.json';
import level14 from '../data/levels/level14.json';
import level15 from '../data/levels/level15.json';
import level16 from '../data/levels/level16.json';
import level17 from '../data/levels/level17.json';
import level18 from '../data/levels/level18.json';
import level19 from '../data/levels/level19.json';
import level20 from '../data/levels/level20.json';

const LEVEL_FILES = [
  level01, level02, level03, level04, level05, level06, level07, level08, level09, level10,
  level11, level12, level13, level14, level15, level16, level17, level18, level19, level20,
] as unknown as LevelData[];

const RESPAWN_DELAY = 0.8;
const RESPAWN_RETRY = 0.25;
const RESPAWN_CLEAR_AFTER = 1.5;

const ENDLESS_EXTRA_RATIO = 0.5;
const ENDLESS_SPEED_STEP = 0.15;
const ENDLESS_SPAWN_STEP = 0.15;
const ENDLESS_MIN_SPAWN = 1.0;

const ZERO_KILLS: Record<EnemyType, number> = { normal: 0, fast: 0, heavy: 0, turret: 0, sniper: 0, bomber: 0, coastalGun: 0, bogCroc: 0, duneWorm: 0, ruinMech: 0, magmaColossus: 0 };

export class Game {
  readonly bus = new EventBus<GameEvents>();
  phase: Phase = 'menu';
  mode: GameMode = 'campaign';
  seed: number | null = null;
  dailyKey = '';
  role: RoleId = 'gale';
  roleCursor = 0;
  menuIndex = 0;
  levelCursor = 0;
  coop = false;
  p2RespawnTimer = 0;
  upgradeCursor = 0;
  scrap = 0;
  medalsRaw = 0;
  runLevel = 1;
  lastMedalGain = 0;
  meta: MetaSave;
  levelIndex = 0;
  score = 0;
  best = 0;
  lives = PLAYER_LIVES;
  won = false;
  time = 0;
  kills: Record<EnemyType, number> = { ...ZERO_KILLS };
  world: World | null = null;

  private respawnTimer = 0;
  private respawnWait = 0;

  constructor() {
    this.meta = loadMeta();
    this.bus.on('tank:destroyed', (p) => {
      if (p.team === 'enemy') {
        const kind = p.kind as EnemyType;
        this.kills[kind] = (this.kills[kind] ?? 0) + 1;
        this.score += ENEMY_STATS[kind]?.score ?? 0;
        if (this.score > this.best) this.best = this.score;
        this.scrap += SCRAP_PER_KILL[kind] ?? 0;
        this.medalsRaw += MEDAL_PER_KILL[kind] ?? 0;
        this.spendScrap();
      } else if (this.world && this.world.player2 && p.id === this.world.player2.id) {
        this.p2RespawnTimer = 0.8;
      }
    });
  }

  get stageCount(): number { return LEVEL_FILES.length; }
  levelTheme(i: number): ThemeId { return (LEVEL_FILES[i % LEVEL_FILES.length].theme ?? 'beach') as ThemeId; }

  configure(opts: { mode?: GameMode; seed?: number; dailyKey?: string }): void {
    if (opts.mode) this.mode = opts.mode;
    if (opts.seed !== undefined) this.seed = opts.seed;
    if (opts.dailyKey !== undefined) this.dailyKey = opts.dailyKey;
  }

  /* ============ 菜单（T-036） ============ */
  menuItems(): Array<{ id: 'continue' | 'solo' | 'upgrade' | 'coop' | 'board' | 'about'; label: string; enabled: boolean }> {
    const last = this.meta.lastLevel + 1;
    return [
      { id: 'continue', label: this.meta.started ? `继续游戏  ·  第 ${String(last).padStart(2, '0')} 关` : '继续游戏  ·  无存档', enabled: this.meta.started },
      { id: 'solo', label: '单人模式  ·  选择关卡', enabled: true },
      { id: 'upgrade', label: '技能升级', enabled: true },
      { id: 'coop', label: '双人同屏  ·  2 人', enabled: true },
      { id: 'board', label: '排行榜', enabled: true },
      { id: 'about', label: '关于', enabled: true },
    ];
  }

  nav(dy: number, dx: number): void {
    if (this.phase === 'menu') {
      const n = this.menuItems().length;
      this.menuIndex = (this.menuIndex + dy + n) % n;
    } else if (this.phase === 'levelSelect') {
      let col = this.levelCursor % 4;
      let row = Math.floor(this.levelCursor / 4);
      col = Math.max(0, Math.min(3, col + dx));
      row = Math.max(0, Math.min(4, row + dy));
      this.levelCursor = row * 4 + col;
    } else if (this.phase === 'upgrade') {
      const n = ROLE_IDS.length + 2;
      this.upgradeCursor = (this.upgradeCursor + dy + n) % n;
    } else if (this.phase === 'roleSelect') {
      this.moveRoleCursor(dx + dy);
    }
  }

  back(): void {
    if (this.phase === 'roleSelect' || this.phase === 'levelSelect' || this.phase === 'upgrade'
        || this.phase === 'board' || this.phase === 'about') {
      this.phase = 'menu';
    }
  }

  activateMenu(): void {
    if (this.phase !== 'menu') return;
    const item = this.menuItems()[this.menuIndex];
    if (!item || !item.enabled) return;
    if (item.id === 'continue') this.continueLast();
    else if (item.id === 'solo') this.openLevelSelect();
    else if (item.id === 'upgrade') this.openUpgrade();
    else if (item.id === 'coop') this.startCoop();
    else if (item.id === 'board') this.phase = 'board';
    else if (item.id === 'about') this.phase = 'about';
  }

  openLevelSelect(): void {
    if (this.phase !== 'menu') return;
    this.phase = 'levelSelect';
    this.levelCursor = Math.max(0, Math.min(19, this.meta.lastLevel));
  }

  selectLevel(): void {
    if (this.phase !== 'levelSelect') return;
    if (this.levelCursor > this.meta.unlocked) return;
    this.startLevel(this.levelCursor, 'campaign');
  }

  startEndless(): void {
    this.startLevel(0, 'endless');
  }

  startDaily(): void {
    const key = todayKey();
    this.configure({ mode: 'daily', seed: Number(key) || 1, dailyKey: key });
    this.startLevel(0, 'daily');
  }

  startCoop(): void {
    this.startLevel(0, 'campaign', true);
  }

  requestSkill2(): void {
    if (this.world && this.phase === 'playing') this.world.pendingSkill2 = true;
  }

  private respawnP2(w: World): void {
    const q = w.player2;
    if (!q) return;
    const x = w.p2Start.tx * TILE;
    const y = w.p2Start.ty * TILE;
    if (!canPlace(w.grid, x, y, w.enemies)) { this.p2RespawnTimer = 0.25; return; }
    q.x = x; q.y = y; q.dir = 0; q.alive = true; q.shield = RESPAWN_SHIELD; q.cd = 0; q.hp = q.maxHp;
  }

  openUpgrade(): void {
    if (this.phase === 'menu') {
      this.upgradeCursor = 0;
      this.phase = 'upgrade';
    }
  }

  upgradeSelected(): void {
    if (this.phase !== 'upgrade') return;
    const i = this.upgradeCursor;
    if (i < ROLE_IDS.length) {
      if (tryUpgradeSkill(this.meta, ROLE_IDS[i])) saveMeta(this.meta);
    } else if (i === ROLE_IDS.length) {
      if (tryUpgradeShield(this.meta)) saveMeta(this.meta);
    } else {
      if (tryUpgradeDouble(this.meta)) saveMeta(this.meta);
    }
  }

  /** 局内货币：击杀 / 过关调用（对外暴露便于测试） */
  addScrap(n: number): void {
    this.scrap += n;
    this.spendScrap();
  }

  private spendScrap(): void {
    const w = this.world;
    while (this.runLevel < MAX_TANK_LEVEL && this.scrap >= scrapNeed(this.runLevel)) {
      this.scrap -= scrapNeed(this.runLevel);
      this.runLevel++;
      if (w) {
        if (w.player.alive) this.applyRunLevel(w.player);
        if (w.player2 && w.player2.alive) this.applyRunLevel(w.player2);
      }
    }
  }

  private applyRunLevel(p: Tank): void {
    const s = roleStats(this.role, this.runLevel);
    const gain = s.maxHp - p.maxHp;
    p.level = this.runLevel;
    p.maxHp = s.maxHp;
    p.dmg = s.dmg;
    p.speed = s.speed;
    p.fireRate = s.fireRate;
    p.bulletSpeed = s.bulletSpeed;
    p.hp = Math.min(p.maxHp, p.hp + Math.max(0, gain));
  }

  /* ============ 角色选择窗（T-031） ============ */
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

  private worldSeed(i: number): number {
    return this.seed !== null ? this.seed + i : Date.now();
  }

  /* ============ 开局 ============ */
  /** 旧入口：按当前 mode 从第 1 关开始（测试与外部调用） */
  start(): void {
    this.score = 0;
    this.lives = PLAYER_LIVES;
    this.levelIndex = 0;
    this.won = false;
    this.time = 0;
    this.kills = { ...ZERO_KILLS };
    this.scrap = 0;
    this.medalsRaw = 0;
    this.runLevel = 1;
    this.lastMedalGain = 0;
    this.p2RespawnTimer = 0;
    this.respawnTimer = 0;
    this.respawnWait = 0;
    this.loadLevel(0);
    this.phase = 'playing';
  }

  /** 从指定关卡开始（菜单流程） */
  startLevel(i: number, mode: GameMode = 'campaign', coop: boolean = false): void {
    this.mode = mode;
    if (mode !== 'daily') this.seed = null;
    this.coop = coop;
    this.start();
    if (i !== 0) this.loadLevel(i);
    this.meta.started = true;
    this.meta.lastRole = this.role;
    this.meta.lastMode = this.mode;
    this.meta.lastLevel = i;
    saveMeta(this.meta);
  }

  continueLast(): void {
    this.role = this.meta.lastRole;
    this.startLevel(this.meta.lastLevel, this.meta.lastMode);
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

    // 队列长度下限（12 + idx）
    const want = stageQueueLength(idx);
    while (parsed.enemyQueue.length < want) {
      parsed.enemyQueue.push(parsed.enemyQueue.length % 3 === 0 ? 'fast' : 'normal');
    }

    const world = createWorld(parsed, this.bus, this.worldSeed(i), this.role);

    world.enemyLevel = 1 + Math.floor(idx / 2) + cycle;
    world.spawnInterval = Math.max(
      this.mode === 'endless' ? 0.8 : 0.9,
      stageSpawnInterval(idx) - (this.mode === 'endless' ? ENDLESS_SPAWN_STEP * cycle : 0),
    );
    world.maxEnemies = Math.min(10, stageMaxEnemies(idx) + (this.mode === 'endless' ? cycle : 0));
    world.enemySpeedMul = this.mode === 'endless' && cycle > 0
      ? Math.min(1.8, 1 + cycle * ENDLESS_SPEED_STEP)
      : 1;

    if (parsed.bossKind) {
      const bx = Math.floor(world.cols / 2) * TILE;
      const by = Math.floor(world.rows / 2) * TILE;
      const stats = tankStats(parsed.bossKind, world.enemyLevel);
      const boss = makeTank(world.nextId++, 'enemy', bx, by, parsed.bossKind, stats, { level: world.enemyLevel });
      boss.hp = boss.maxHp;
      boss.aiTimer = parsed.bossKind === 'coastalGun' ? COASTAL_SUMMON_INTERVAL : 0;
      boss.timerB = RUIN_MISSILE_INTERVAL;
      boss.timerC = RUIN_SLAM_INTERVAL;
      if (parsed.bossKind === 'bogCroc') { boss.timerB = 3.0; boss.timerC = 0; }
      if (parsed.bossKind === 'duneWorm') { boss.timerB = 4.0; boss.timerC = 0; }
      if (parsed.bossKind === 'magmaColossus') { boss.armor = 200; boss.armorMax = 200; boss.timerB = 6; boss.timerC = 4; boss.aiTimer = 0; }
      world.enemies.push(boss);
      world.bossId = boss.id;
    }

    world.doubleLv = getDoubleLv(this.meta);
    world.shieldLv = getShieldLv(this.meta);

    this.world = world;
    this.levelIndex = i;
    this.respawnTimer = 0;
    this.respawnWait = 0;

    this.applyRunLevel(world.player);
    world.player.hp = world.player.maxHp;
    world.skillLv = getSkillLv(this.meta, this.role);

    if (this.coop) {
      const s2 = roleStats(this.role, this.runLevel);
      world.player2 = makeTank(world.nextId++, 'player', world.p2Start.tx * TILE, world.p2Start.ty * TILE, 'player', s2, { level: this.runLevel, role: this.role, aim: -Math.PI / 2 });
      world.player2.hp = world.player2.maxHp;
    }
  }

  nextLevel(): void {
    if (this.mode === 'endless') {
      this.loadLevel(this.levelIndex + 1);
      this.phase = 'playing';
      return;
    }
    if (this.levelIndex + 1 >= LEVEL_FILES.length) {
      this.won = true;
      this.endRun();
      return;
    }
    this.loadLevel(this.levelIndex + 1);
    this.phase = 'playing';
  }

  private clearBonus(): number {
    const idx = this.levelIndex;
    const cycle = Math.floor(idx / LEVEL_FILES.length);
    if (this.mode === 'endless') {
      return 5 * (cycle + 1) + ((idx + 1) % 5 === 0 ? ENDLESS_5_ROUND_BONUS : 0);
    }
    return 10 + 2 * (idx % LEVEL_FILES.length);
  }

  private endRun(): void {
    this.phase = 'gameOver';
    let gained = Math.min(MEDAL_RUN_CAP, this.medalsRaw);
    if (this.mode === 'daily') {
      const key = todayKey();
      if (this.meta.dailyDone !== key) {
        gained += DAILY_FIRST_BONUS;
        this.meta.dailyDone = key;
      }
    }
    this.meta.medal += gained;
    this.lastMedalGain = gained;
    saveMeta(this.meta);
    this.bus.emit('game:over', { score: this.score, mode: this.mode, level: this.levelIndex });
  }

  confirm(): void {
    if (this.phase === 'menu') { this.activateMenu(); return; }
    if (this.phase === 'levelSelect') { this.selectLevel(); return; }
    if (this.phase === 'upgrade') { this.upgradeSelected(); return; }
    if (this.phase === 'board' || this.phase === 'about') { this.phase = 'menu'; return; }
    if (this.phase === 'roleSelect') { this.confirmRole(); return; }
    if (this.phase === 'gameOver') { this.phase = 'menu'; this.menuIndex = 0; return; }
    if (this.phase === 'levelClear') { this.nextLevel(); return; }
  }

  togglePause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
  }

  requestSkill(): void {
    if (this.world && this.phase === 'playing') this.world.pendingSkill = true;
  }

  update(dt: number, intent: Intent, intent2?: Intent | null): void {
    const w = this.world;
    if (!w) return;

    if (this.phase === 'playing') {
      updateWorld(w, dt, intent, intent2 ?? null);
      if (w.scrapGain > 0) {
        const gain = w.scrapGain;
        w.scrapGain = 0;
        this.addScrap(gain);
      }
      this.time += dt;

      if (w.player2 && !w.player2.alive) {
        this.p2RespawnTimer -= dt;
        if (this.p2RespawnTimer <= 0) this.respawnP2(w);
      }

      if (!w.player.alive && this.lives > 0) {
        if (this.respawnTimer <= 0) {
          this.lives--;
          this.respawnWait = 0;
          if (this.lives <= 0) {
            this.endRun();
          } else {
            this.respawnTimer = RESPAWN_DELAY;
          }
        } else {
          this.updateRespawn(dt, w);
        }
      } else if (w.baseDestroyed) {
        this.endRun();
      } else if (this.isLevelClear(w)) {
        this.phase = 'levelClear';
        this.addScrap(SCRAP_CLEAR_BONUS);
        this.medalsRaw += this.clearBonus();
        this.bus.emit('level:clear', { level: this.levelIndex });
      }
    } else {
      updateParticles(w, dt);
    }
  }

  private isLevelClear(w: World): boolean {
    return w.spawnIndex >= w.level.enemyQueue.length && w.enemies.every(e => !e.alive);
  }

  private updateRespawn(dt: number, w: World): void {
    this.respawnTimer -= dt;
    if (this.respawnTimer > 0) return;

    const p = w.player;
    const x = w.playerStart.tx * TILE;
    const y = w.playerStart.ty * TILE;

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
