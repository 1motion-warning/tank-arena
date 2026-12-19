import { describe, expect, it } from 'vitest';
import { ROLES, ROLE_IDS, SKILLS, roleStats, skillCd, tankStats } from '../src/game/rules';

describe('roles (T-031)', () => {
  it('6 个角色，各绑定不同技能', () => {
    expect(ROLE_IDS).toHaveLength(6);
    for (const id of ROLE_IDS) expect(ROLES[id].skill in SKILLS).toBe(true);
    expect(new Set(ROLE_IDS.map(id => ROLES[id].skill)).size).toBe(6);
  });

  it('冷却统一 −1s：4 / 11 / 9 / 11 / 7 / 14', () => {
    expect(SKILLS.dash.cd).toBe(4);
    expect(SKILLS.shield.cd).toBe(11);
    expect(SKILLS.pierce.cd).toBe(9);
    expect(SKILLS.artillery.cd).toBe(11);
    expect(SKILLS.mine.cd).toBe(7);
    expect(SKILLS.slow.cd).toBe(14);
  });

  it('被动生效：gale 速度 +10% / bastion +20 HP / zeus +15% 伤害 / eye +25% 弹速', () => {
    const base = tankStats('player', 1);
    expect(roleStats('gale', 1).speed).toBeCloseTo(base.speed * 1.10);
    expect(roleStats('bastion', 1).maxHp).toBe(base.maxHp + 20);
    expect(roleStats('zeus', 1).dmg).toBeCloseTo(base.dmg * 1.15);
    expect(roleStats('eye', 1).bulletSpeed).toBeCloseTo(base.bulletSpeed * 1.25);
  });

  it('sapper 冷却 −15%，其他角色不变', () => {
    expect(skillCd('mine', 1, 'sapper')).toBeCloseTo(SKILLS.mine.cd * 0.85);
    expect(skillCd('mine', 1, 'gale')).toBeCloseTo(SKILLS.mine.cd);
  });
});
