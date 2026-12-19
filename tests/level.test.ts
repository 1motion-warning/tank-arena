import { describe, expect, it } from 'vitest';
import { parseLevel, validateLevel } from '../src/game/level';
import { buildFlowField } from '../src/game/systems/ai';
import { BASE_TILE, SPAWN_POINTS } from '../src/game/rules';
import type { LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';
import level02 from '../src/data/levels/level02.json';
import level03 from '../src/data/levels/level03.json';
import level04 from '../src/data/levels/level04.json';
import level05 from '../src/data/levels/level05.json';
import level06 from '../src/data/levels/level06.json';

const ALL_LEVELS = [level01, level02, level03, level04, level05, level06] as unknown as LevelData[];

describe('level', () => {
  it('六关都能通过校验', () => {
    for (const lv of ALL_LEVELS) {
      expect(validateLevel(lv)).toEqual([]);
      expect(() => parseLevel(lv)).not.toThrow();
    }
  });

  it('非法地图会报错', () => {
    const bad = { ...(level01 as unknown as LevelData), map: ['...'] };
    expect(validateLevel(bad).length).toBeGreaterThan(0);
    expect(() => parseLevel(bad)).toThrow();
  });

  it('每关敌人出生点都能连通到基地（可通关）', () => {
    for (const lv of ALL_LEVELS) {
      const parsed = parseLevel(lv);
      const field = buildFlowField(parsed.grid, BASE_TILE.tx, BASE_TILE.ty);
      for (const [sx, sy] of SPAWN_POINTS) {
        expect(field.dist[sy][sx], `${lv.id} 出生点(${sx},${sy})不可达基地`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('关卡 4-6 敌人数量递增且合法', () => {
    const counts = [level04, level05, level06].map(lv => (lv as unknown as LevelData).enemyQueue.length);
    expect(counts[0]).toBeLessThan(counts[1]);
    expect(counts[1]).toBeLessThan(counts[2]);
    for (const lv of [level04, level05, level06] as unknown as LevelData[]) {
      expect(lv.enemyQueue.every(e => e === 'normal' || e === 'fast' || e === 'heavy')).toBe(true);
    }
  });
});
