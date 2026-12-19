import { describe, expect, it } from 'vitest';
import { parseLevel, validateLevel } from '../src/game/level';
import { THEME_NAMES, THEME_PALETTE } from '../src/render/theme';
import type { LevelData, ThemeId } from '../src/types';
import level01 from '../src/data/levels/level01.json';
import level02 from '../src/data/levels/level02.json';
import level03 from '../src/data/levels/level03.json';
import level04 from '../src/data/levels/level04.json';
import level05 from '../src/data/levels/level05.json';
import level06 from '../src/data/levels/level06.json';

const THEME_IDS: ThemeId[] = ['beach', 'swamp', 'volcano', 'desert', 'ruins'];
const LEVELS = [level01, level02, level03, level04, level05, level06] as unknown as LevelData[];

describe('themes (T-035)', () => {
  it('5 套调色板与名称齐全', () => {
    for (const t of THEME_IDS) {
      expect(THEME_PALETTE[t]).toBeDefined();
      expect(THEME_NAMES[t]).toBeTruthy();
    }
  });

  it('6 关都带合法 theme，且覆盖 5 种主题', () => {
    const seen = new Set<string>();
    for (const lv of LEVELS) {
      expect(validateLevel(lv)).toEqual([]);
      const p = parseLevel(lv);
      expect(THEME_IDS).toContain(p.theme);
      seen.add(p.theme);
    }
    expect(seen.size).toBe(5);
  });

  it('主题关卡确实用到新地形字符（G/M/L/=/x/R/C）', () => {
    const all = LEVELS.map(lv => lv.map.join('')).join('');
    for (const ch of ['G', 'M', 'L', '=', 'x', 'R', 'C']) {
      expect(all).toContain(ch);
    }
  });

  it('5 套主题的场地底色互不相同', () => {
    const fields = new Set(THEME_IDS.map(t => THEME_PALETTE[t].field));
    expect(fields.size).toBe(THEME_IDS.length);
  });
});
