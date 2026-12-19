import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { hitTank } from '../src/game/systems/combat';
import type { Bullet } from '../src/types';

describe('v2.1 enemy AP bullet', () => {
  it('敌方穿甲弹无视 HP 护盾（直接扣本体）', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const p = w.player;
    p.hp = 100;
    p.shieldHp = 30;
    p.shieldT = 2;
    p.shieldMax = 30;

    const b: Bullet = {
      id: 900, x: p.x + 4, y: p.y + 4, dir: 0, speed: 0,
      team: 'enemy', ownerId: 77, alive: true, dmg: 10, pierce: 1, hitIds: [],
    };
    expect(hitTank(w, b)).toBe(true);
    expect(p.hp).toBe(90);
    expect(p.shieldHp).toBe(30);
    expect(b.alive).toBe(true);
  });

  it('敌方穿甲弹穿过第一名玩家后命中第二名（COOP）', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    const p1 = w.player;
    const p2 = w.player2!;
    p1.x = 100; p1.y = 200; p1.hp = 100; p1.shieldHp = 30; p1.shieldT = 2;
    p2.x = 100; p2.y = 200; p2.hp = 100;

    const b: Bullet = {
      id: 901, x: 104, y: 204, dir: 0, speed: 0,
      team: 'enemy', ownerId: 77, alive: true, dmg: 10, pierce: 1, hitIds: [],
    };
    expect(hitTank(w, b)).toBe(true);
    expect(p1.hp).toBe(90);
    expect(p1.shieldHp).toBe(30);
    expect(b.alive).toBe(true);

    expect(hitTank(w, b)).toBe(true);
    expect(p2.hp).toBe(90);
    expect(b.alive).toBe(false);
  });
});
