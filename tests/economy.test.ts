import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { freshMeta, getSkillLv, skillUpgradeCost, tryUpgradeSkill } from '../src/core/save';
import { makeTank } from '../src/game/entities';
import { hitTank } from '../src/game/systems/combat';
import {
  DAILY_FIRST_BONUS, ENEMY_STATS, MEDAL_PER_KILL, MEDAL_RUN_CAP, SCRAP_PER_KILL,
} from '../src/game/rules';
import type { Bullet } from '../src/types';

const idle = { moveDir: null, fire: false } as const;

describe('economy (T-038)', () => {
  it('freshMeta：medal 0，6 个技能都是 1 级', () => {
    const m = freshMeta();
    expect(m.medal).toBe(0);
    for (const r of ['gale', 'bastion', 'eye', 'zeus', 'sapper', 'froze'] as const) {
      expect(getSkillLv(m, r)).toBe(1);
    }
  });

  it('技能升级：8 级满级，7 档花费依次扣除', () => {
    const m = freshMeta();
    expect(tryUpgradeSkill(m, 'gale')).toBe(false);
    const costs = [360, 900, 2100, 4500, 7200, 11500, 18000];
    m.medal = costs.reduce((a, b) => a + b, 0);
    for (let lv = 1; lv <= 7; lv++) {
      expect(skillUpgradeCost(m, 'gale')).toBe(costs[lv - 1]);
      expect(tryUpgradeSkill(m, 'gale')).toBe(true);
      expect(getSkillLv(m, 'gale')).toBe(lv + 1);
    }
    expect(getSkillLv(m, 'gale')).toBe(8);
    expect(skillUpgradeCost(m, 'gale')).toBe(0);
    expect(tryUpgradeSkill(m, 'gale')).toBe(false);
    expect(m.medal).toBe(0);
  });

  it('击杀得 SCRAP / MEDAL；SCRAP 满 30 升级', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const before = w.player.maxHp;

    const e = makeTank(950, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    const b: Bullet = { id: 900, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    hitTank(w, b);

    expect(g.scrap).toBe(SCRAP_PER_KILL.normal);
    expect(g.medalsRaw).toBe(MEDAL_PER_KILL.normal);

    g.addScrap(30 - g.scrap);
    expect(g.runLevel).toBe(2);
    expect(w.player.maxHp).toBe(before + 5);
  });

  it('单局勋章封顶 199', () => {
    const g = new Game();
    g.start();
    g.medalsRaw = 500;
    g.lives = 1;
    g.world!.player.alive = false;
    g.update(1 / 60, idle);

    expect(g.phase).toBe('gameOver');
    expect(g.meta.medal).toBe(MEDAL_RUN_CAP);
  });

  it('每日挑战首通 +50，当天不重复', () => {
    const g = new Game();
    g.mode = 'daily';
    g.start();
    g.medalsRaw = 10;
    g.lives = 1;
    g.world!.player.alive = false;
    g.update(1 / 60, idle);
    expect(g.meta.medal).toBe(10 + DAILY_FIRST_BONUS);

    const g2 = new Game();
    g2.meta = g.meta;
    g2.mode = 'daily';
    g2.start();
    g2.medalsRaw = 10;
    g2.lives = 1;
    g2.world!.player.alive = false;
    g2.update(1 / 60, idle);
    expect(g2.meta.medal).toBe(20 + DAILY_FIRST_BONUS);
  });
});
