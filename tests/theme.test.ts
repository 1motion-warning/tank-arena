import { describe, expect, it } from 'vitest';
import { parseLevel, validateLevel } from '../src/game/level';
import { THEME_NAMES, THEME_PALETTE } from '../src/render/theme';
import type { LevelData, ThemeId } from '../src/types';

const THEME_IDS: ThemeId[] = ['beach', 'swamp', 'volcano', 'desert', 'ruins'];
const modules = import.meta.glob('../src/data/levels/level*.json', { eager: true }) as Record<string, { default: LevelData }>;
const LEVELS = Object.keys(modules).sort().map(k => modules[k].default);

describe('themes (T-035 / T-042)', () => {
  it('5 套调色板与名称齐全', () => {
    for (const t of THEME_IDS) {
      expect(THEME_PALETTE[t]).toBeDefined();
      expect(THEME_NAMES[t]).toBeTruthy();
    }
  });

  it('20 关都带合法 theme，且覆盖 5 种主题', () => {
    expect(LEVELS).toHaveLength(20);
    const seen = new Set<string>();
    for (const lv of LEVELS) {
      expect(validateLevel(lv)).toEqual([]);
      seen.add(parseLevel(lv).theme);
    }
    expect(seen.size).toBe(5);
  });

  it('主题关卡确实用到新地形字符（G/M/L/=/x/R/C）', () => {
    const all = LEVELS.map(lv => lv.map.join('')).join('');
    for (const ch of ['G', 'M', 'L', '=', 'x', 'R', 'C']) expect(all).toContain(ch);
  });

  it('5 套主题的场地底色互不相同', () => {
    const fields = new Set(THEME_IDS.map(t => THEME_PALETTE[t].field));
    expect(fields.size).toBe(THEME_IDS.length);
  });
});
