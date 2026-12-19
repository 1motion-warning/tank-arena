import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { makeTank } from '../src/game/entities';
import { hitTile, hitTank } from '../src/game/systems/combat';
import { BASE_TILE, ENEMY_STATS, PLAYER_START, RESPAWN_SHIELD, TILE } from '../src/game/rules';
import type { Bullet } from '../src/types';

const idle = { moveDir: null, fire: false } as const;

describe('game flow', () => {
  it('击杀敌人计分并计数', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const e = makeTank(501, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);

    const b: Bullet = { id: 900, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    expect(hitTank(w, b)).toBe(true);

    expect(e.alive).toBe(false);
    expect(g.score).toBe(ENEMY_STATS.normal.score);
    expect(g.kills.normal).toBe(1);
  });

  it('分数满 300 玩家升到 2 级（最大 HP +5）', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    g.score = 250;

    const e = makeTank(502, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    const b: Bullet = { id: 901, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    hitTank(w, b);

    expect(g.score).toBe(350);
    expect(w.player.level).toBe(2);
    expect(w.player.maxHp).toBe(105);
  });

  it('基地被毁 → 下一次 update 进入 gameOver', () => {
    const g = new Game();
    g.start();
    const w = g.world!;

    const b: Bullet = {
      id: 901,
      x: BASE_TILE.tx * TILE + 6,
      y: BASE_TILE.ty * TILE + 4,
      dir: 2,
      speed: 0,
      team: 'enemy',
      ownerId: 77,
      alive: true,
    };
    expect(hitTile(w, b)).toBe(true);
    expect(w.baseDestroyed).toBe(true);

    g.update(1 / 60, idle);
    expect(g.phase).toBe('gameOver');
  });

  it('玩家被击毁 → 扣命，延迟 0.8s 后带护盾重生', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const before = g.lives;

    w.player.alive = false;
    g.update(1 / 60, idle);

    expect(g.lives).toBe(before - 1);
    expect(w.player.alive).toBe(false);

    // 护盾会随帧衰减：逐帧检测复活瞬间，验证护盾初值为满值
    // （dsh 原码断言跑满 60 帧后 shield===2，实际复活后已衰减到 1.8）
    let shieldAtRespawn = -1;
    for (let i = 0; i < 60; i++) {
      g.update(1 / 60, idle);
      if (w.player.alive && shieldAtRespawn < 0) shieldAtRespawn = w.player.shield;
    }

    expect(w.player.alive).toBe(true);
    expect(shieldAtRespawn).toBe(RESPAWN_SHIELD);
    expect(w.player.x).toBe(PLAYER_START.tx * TILE);
    expect(w.player.y).toBe(PLAYER_START.ty * TILE);
  });

  it('出生点被敌占：等满超时后清掉占位敌人再复活', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const sx = PLAYER_START.tx * TILE;
    const sy = PLAYER_START.ty * TILE;
    const e = makeTank(901, 'enemy', sx, sy, 'normal', ENEMY_STATS.normal);
    e.speed = 0;
    e.aiTimer = 999;
    e.cd = 999;
    w.enemies.push(e);

    w.player.alive = false;
    g.update(1 / 60, idle);

    for (let i = 0; i < 240; i++) g.update(1 / 60, idle);

    expect(e.alive).toBe(false);
    expect(w.player.alive).toBe(true);
    expect(w.player.x).toBe(sx);
    expect(w.player.y).toBe(sy);
  });

  it('三条命耗尽 → gameOver', () => {
    const g = new Game();
    g.start();
    const w = g.world!;

    g.lives = 1;
    w.player.alive = false;
    g.update(1 / 60, idle);

    expect(g.phase).toBe('gameOver');
    expect(g.lives).toBe(0);
  });
});
