import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { useSkill, updateSkills } from '../src/game/systems/skills';
import { ENEMY_STATS, SKILLS, skillCd, skillMult, TILE } from '../src/game/rules';
import type { GameEvents, LevelData, RoleId } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(role: RoleId = 'gale'): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1, role);
}

describe('skills (T-031)', () => {
  it('冷却：用过一次进入冷却，冷却中再按无效', () => {
    const w = makeWorld('gale');
    expect(useSkill(w)).toBe(true);
    expect(w.skillCd).toBeGreaterThan(0);
    expect(useSkill(w)).toBe(false);
    updateSkills(w, SKILLS.dash.cd + 0.1);
    expect(w.skillCd).toBe(0);
    expect(useSkill(w)).toBe(true);
  });

  it('冲刺：dashTimer 生效，撞击敌人造成伤害并结束冲刺', () => {
    const w = makeWorld('gale');
    expect(useSkill(w)).toBe(true);
    expect(w.dashTimer).toBeGreaterThan(0);

    const e = makeTank(910, 'enemy', w.player.x, w.player.y, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    const hp0 = e.hp;
    updateSkills(w, 1 / 60);
    expect(e.hp).toBeLessThan(hp0);
    expect(w.dashTimer).toBe(0);
  });

  it('护盾：设置玩家 shieldHp / shieldT（HP 护盾）', () => {
    const w = makeWorld('bastion');
    useSkill(w);
    expect(w.player.shieldHp ?? 0).toBeGreaterThan(0);
    expect(w.player.shieldT ?? 0).toBeGreaterThan(0);
    expect(w.player.shield).toBe(0);
  });

  it('穿透弹：发射 pierce>0 的子弹，伤害为普通弹的 30%（Lv1）', () => {
    const w = makeWorld('eye');
    useSkill(w);
    const b = w.bullets[w.bullets.length - 1];
    expect(b).toBeDefined();
    expect(b.pierce).toBeGreaterThan(0);
    expect(b.dmg ?? 0).toBeCloseTo(w.player.dmg * 0.3, 5);
  });

  it('炮击：随机 3 个敌人各掉血', () => {
    const w = makeWorld('zeus');
    const es = [
      makeTank(920, 'enemy', 0, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(921, 'enemy', 16, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(922, 'enemy', 32, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(923, 'enemy', 48, 0, 'heavy', ENEMY_STATS.heavy),
    ];
    w.enemies.push(...es);
    useSkill(w);
    expect(es.filter(e => e.hp < ENEMY_STATS.heavy.hp)).toHaveLength(3);
  });

  it('地雷：踩到爆炸，半径内击杀、半径外存活', () => {
    const w = makeWorld('sapper');
    w.player.x = 6 * TILE;
    w.player.y = 6 * TILE;
    useSkill(w);
    expect(w.mines).toHaveLength(1);
    const m = w.mines[0];

    const near = makeTank(930, 'enemy', m.x, m.y, 'normal', ENEMY_STATS.normal);
    const far = makeTank(931, 'enemy', m.x + m.radius + 40, m.y, 'fast', ENEMY_STATS.fast);
    w.enemies.push(near, far);

    updateSkills(w, 1 / 60);

    expect(near.alive).toBe(false);
    expect(far.alive).toBe(true);
    expect(w.mines).toHaveLength(0);
  });

  it('减速：slowTimer / slowMul 生效', () => {
    const w = makeWorld('froze');
    useSkill(w);
    expect(w.slowTimer).toBeGreaterThan(0);
    expect(w.slowMul).toBeLessThan(1);
  });

  it('百分比成长公式：skillMult / skillCd', () => {
    expect(skillMult(1)).toBe(1);
    expect(skillMult(5)).toBeCloseTo(1.8);
    expect(skillCd('dash', 1, 'gale')).toBeCloseTo(4);
    expect(skillCd('dash', 5, 'gale')).toBeCloseTo(4 * Math.pow(0.9, 4));
    expect(skillCd('mine', 1, 'sapper')).toBeCloseTo(7 * 0.85);
  });
});
