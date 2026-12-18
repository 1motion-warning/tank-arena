import { describe, expect, it } from 'vitest';
import { parseLevel, validateLevel } from '../src/game/level';
import type { LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';
import level02 from '../src/data/levels/level02.json';
import level03 from '../src/data/levels/level03.json';

describe('level', () => {
  it('三关都能通过校验', () => {
    for (const lv of [level01, level02, level03] as unknown as LevelData[]) {
      expect(validateLevel(lv)).toEqual([]);
      expect(() => parseLevel(lv)).not.toThrow();
    }
  });

  it('非法地图会报错', () => {
    const bad = { ...(level01 as unknown as LevelData), map: ['...'] };
    expect(validateLevel(bad).length).toBeGreaterThan(0);
    expect(() => parseLevel(bad)).toThrow();
  });
});
