import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';

describe('modes (T-014)', () => {
  it('campaign: 最后一关通关后 won = true', () => {
    const g = new Game();
    g.start();
    g.loadLevel(g.stageCount - 1);
    g.nextLevel();
    expect(g.won).toBe(true);
    expect(g.phase).toBe('gameOver');
  });

  it('endless: 越过最后一关继续循环，并按轮次加难', () => {
    const g = new Game();
    g.configure({ mode: 'endless' });
    g.start();
    const baseLen = g.world!.level.enemyQueue.length;

    g.loadLevel(g.stageCount);
    expect(g.levelIndex).toBe(g.stageCount);
    expect(g.world!.level.enemyQueue.length).toBeGreaterThan(baseLen);
    expect(g.world!.enemySpeedMul).toBeGreaterThan(1);

    g.nextLevel();
    expect(g.phase).toBe('playing');
    expect(g.won).toBe(false);
  });

  it('daily: 相同 seed 产生相同的随机序列', () => {
    const a = new Game();
    a.configure({ mode: 'daily', seed: 20261219, dailyKey: '20261219' });
    a.start();
    const b = new Game();
    b.configure({ mode: 'daily', seed: 20261219, dailyKey: '20261219' });
    b.start();

    const seqA = [a.world!.rng.next(), a.world!.rng.next(), a.world!.rng.next()];
    const seqB = [b.world!.rng.next(), b.world!.rng.next(), b.world!.rng.next()];
    expect(seqA).toEqual(seqB);
  });

  it('daily: 不同 seed 序列不同', () => {
    const a = new Game();
    a.configure({ mode: 'daily', seed: 111 });
    a.start();
    const b = new Game();
    b.configure({ mode: 'daily', seed: 222 });
    b.start();
    expect(a.world!.rng.next()).not.toBe(b.world!.rng.next());
  });
});
