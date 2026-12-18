import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { makeTank } from '../src/game/entities';
import { hitTile, hitTank } from '../src/game/systems/combat';
import { ENEMY_STATS, RESPAWN_SHIELD, TILE } from '../src/game/rules';
import type { Bullet } from '../src/types';

const idle = { moveDir: null, fire: false } as const;

describe('game flow', () => {
  it('击杀敌人计分并计数', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const e = makeTank(501, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);

    const b: Bullet = { id: 900, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true };
    expect(hitTank(w, b)).toBe(true);

    expect(e.alive).toBe(false);
    expect(g.score).toBe(ENEMY_STATS.normal.score);
    expect(g.kills.normal).toBe(1);
  });

  it('基地被毁 → 下一次 update 进入 gameOver', () => {
    const g = new Game();
    g.start();
    const w = g.world!;

    const b: Bullet = {
      id: 901,
      x: 6 * TILE + 6,
      y: 12 * TILE + 4,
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

  it('玩家被击毁 → 扣命并带护盾重生', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const before = g.lives;

    w.player.alive = false;
    g.update(1 / 60, idle);

    expect(g.lives).toBe(before - 1);
    expect(w.player.alive).toBe(true);
    expect(w.player.shield).toBe(RESPAWN_SHIELD);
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
