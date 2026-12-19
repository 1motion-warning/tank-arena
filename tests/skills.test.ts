import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { useSkill, updateSkills } from '../src/game/systems/skills';
import { ENEMY_STATS, MINE_RADIUS, SKILLS } from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
}

describe('skills (T-016)', () => {
  it('冷却：用过一次进入冷却，冷却中再按无效', () => {
    const w = makeWorld();
    expect(useSkill(w, 'dash')).toBe(true);
    expect(w.skillCd.dash).toBe(SKILLS.dash.cd);
    expect(useSkill(w, 'dash')).toBe(false);

    updateSkills(w, SKILLS.dash.cd + 0.1);
    expect(w.skillCd.dash).toBe(0);
    expect(useSkill(w, 'dash')).toBe(true);
  });

  it('冲刺：设置 dashTimer', () => {
    const w = makeWorld();
    useSkill(w, 'dash');
    expect(w.dashTimer).toBeGreaterThan(0);
  });

  it('地雷：敌人踩到即爆，半径内击杀、半径外存活', () => {
    const w = makeWorld();
    w.player.x = 6 * 16;
    w.player.y = 6 * 16;
    useSkill(w, 'mine');
    expect(w.mines).toHaveLength(1);
    const m = w.mines[0];

    const near = makeTank(910, 'enemy', m.x, m.y, 'normal', ENEMY_STATS.normal);
    const far = makeTank(911, 'enemy', m.x + MINE_RADIUS + 40, m.y, 'fast', ENEMY_STATS.fast);
    w.enemies.push(near, far);

    updateSkills(w, 1 / 60);

    expect(near.alive).toBe(false);
    expect(far.alive).toBe(true);
    expect(w.mines).toHaveLength(0);
  });

  it('炮击：随机 3 个敌人各扣 1 血', () => {
    const w = makeWorld();
    const es = [
      makeTank(920, 'enemy', 0, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(921, 'enemy', 16, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(922, 'enemy', 32, 0, 'heavy', ENEMY_STATS.heavy),
      makeTank(923, 'enemy', 48, 0, 'heavy', ENEMY_STATS.heavy),
    ];
    w.enemies.push(...es);

    useSkill(w, 'artillery');

    expect(es.filter(e => e.hp < ENEMY_STATS.heavy.hp)).toHaveLength(3);
  });

  it('减速：设置 slowTimer', () => {
    const w = makeWorld();
    useSkill(w, 'slow');
    expect(w.slowTimer).toBeGreaterThan(0);
  });
});
