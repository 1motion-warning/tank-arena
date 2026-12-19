import { describe, expect, it } from 'vitest';
import { ENEMY_STATS, playerLevel, tankStats } from '../src/game/rules';

describe('combat 2.0 stats (T-030)', () => {
  it('玩家 Lv.1 = 100 血 / 70 速 / 25 伤', () => {
    const s = tankStats('player', 1);
    expect(s.maxHp).toBe(100);
    expect(s.speed).toBeCloseTo(70);
    expect(s.dmg).toBe(25);
    expect(s.hp).toBe(s.maxHp);
  });

  it('玩家每级 +5 HP / +2 伤害 / 速度 +1.5%', () => {
    const a = tankStats('player', 1);
    const b = tankStats('player', 5);
    expect(b.maxHp).toBe(a.maxHp + 4 * 5);
    expect(b.dmg).toBe(a.dmg + 4 * 2);
    expect(b.speed).toBeCloseTo(a.speed * (1 + 4 * 0.015));
  });

  it('敌人成长有偏好：重甲 HP 成长高、快速速度成长高', () => {
    expect(ENEMY_STATS.heavy.hpGain).toBeGreaterThan(ENEMY_STATS.fast.hpGain);
    expect(ENEMY_STATS.fast.spdGain).toBeGreaterThan(ENEMY_STATS.heavy.spdGain);
    expect(tankStats('heavy', 3).maxHp).toBe(120 + 2 * 22);
  });

  it('玩家等级由分数决定（每 300 分一级）', () => {
    expect(playerLevel(0)).toBe(1);
    expect(playerLevel(299)).toBe(1);
    expect(playerLevel(300)).toBe(2);
    expect(playerLevel(599)).toBe(2);
    expect(playerLevel(600)).toBe(3);
  });
});
