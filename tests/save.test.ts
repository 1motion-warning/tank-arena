import { afterEach, describe, expect, it, vi } from 'vitest';
import { attachBestPersistence, BEST_STORAGE_KEY, loadBest, saveBest } from '../src/core/save';
import { Game } from '../src/game/game';
import { makeTank } from '../src/game/entities';
import { hitTank } from '../src/game/systems/combat';
import { ENEMY_STATS } from '../src/game/rules';
import type { Bullet } from '../src/types';

function fakeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => { map.delete(k); },
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('best score persistence', () => {
  it('无 localStorage 时安全降级为 0，写入不抛错', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadBest()).toBe(0);
    expect(() => saveBest(999)).not.toThrow();
  });

  it('保存与读取往返，且只存非负整数', () => {
    const s = fakeStorage();
    vi.stubGlobal('localStorage', s);
    saveBest(1234);
    expect(loadBest()).toBe(1234);
    expect(s.getItem(BEST_STORAGE_KEY)).toBe('1234');
    saveBest(-50);
    expect(loadBest()).toBe(0);
    saveBest(88.9);
    expect(loadBest()).toBe(88);
  });

  it('损坏数据按 0 处理', () => {
    const s = fakeStorage();
    vi.stubGlobal('localStorage', s);
    s.setItem(BEST_STORAGE_KEY, 'not-a-number');
    expect(loadBest()).toBe(0);
  });

  it('挂载后载入历史最高分，未破纪录不写盘、破纪录才写盘', () => {
    const s = fakeStorage();
    vi.stubGlobal('localStorage', s);
    s.setItem(BEST_STORAGE_KEY, '5000');

    const g = new Game();
    attachBestPersistence(g);
    expect(g.best).toBe(5000); // 载入历史最高分

    g.start();
    const w = g.world!;
    const e = makeTank(601, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    const bullet: Bullet = { id: 901, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    expect(hitTank(w, bullet)).toBe(true);

    // 单杀 100 分远低于 5000，best 不变且不写盘
    expect(g.score).toBe(ENEMY_STATS.normal.score);
    expect(g.best).toBe(5000);
    expect(s.getItem(BEST_STORAGE_KEY)).toBe('5000');

    // 手动把分数抬过纪录，再击杀一辆 → 破纪录写盘
    g.score = 4999;
    const e2 = makeTank(602, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e2);
    const bullet2: Bullet = { id: 902, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    expect(hitTank(w, bullet2)).toBe(true);
    expect(g.best).toBe(5099);
    expect(s.getItem(BEST_STORAGE_KEY)).toBe('5099');
  });
});
