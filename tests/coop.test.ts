import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { useSkill } from '../src/game/systems/skills';
import { hitTank } from '../src/game/systems/combat';
import { ENEMY_STATS, P2_START, TILE } from '../src/game/rules';
import type { Bullet } from '../src/types';

const idle = { moveDir: null, fire: false } as const;

describe('coop (T-037)', () => {
  it('startCoop：创建 P2 并位于 P2_START', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    expect(g.coop).toBe(true);
    expect(w.player2).not.toBeNull();
    expect(w.player2!.alive).toBe(true);
    expect(w.player2!.x).toBe(P2_START.tx * TILE);
    expect(w.player2!.y).toBe(P2_START.ty * TILE);
  });

  it('P2 独立移动与开火', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    const x0 = w.player2!.x;
    g.update(1 / 60, idle, { moveDir: 1, fire: true });
    expect(w.player2!.x).toBeGreaterThan(x0);
    expect(w.bullets.some(b => b.ownerId === w.player2!.id)).toBe(true);
  });

  it('敌方子弹可以击中 P2', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    const q = w.player2!;
    const hp0 = q.hp;
    const b: Bullet = { id: 900, x: q.x + 4, y: q.y + 4, dir: 0, speed: 0, team: 'enemy', ownerId: 77, alive: true, dmg: 20 };
    expect(hitTank(w, b)).toBe(true);
    expect(q.hp).toBe(hp0 - 20);
  });

  it('P2 被击毁不扣命，延迟后带护盾重生', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    const lives0 = g.lives;
    w.player2!.alive = false;
    for (let i = 0; i < 90; i++) g.update(1 / 60, idle, idle);
    expect(g.lives).toBe(lives0);
    expect(w.player2!.alive).toBe(true);
    expect(w.player2!.shield).toBeGreaterThan(0);
  });

  it('P2 技能用独立冷却槽 skillCd2', () => {
    const g = new Game();
    g.startCoop();
    const w = g.world!;
    expect(useSkill(w, w.player2!, 2)).toBe(true);
    expect(w.skillCd2).toBeGreaterThan(0);
    expect(w.skillCd).toBe(0);
  });
});
