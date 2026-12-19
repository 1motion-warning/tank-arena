import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { freshMeta, markCleared } from '../src/core/save';

describe('campaign v2.1 (T-042)', () => {
  it('战役 20 关', () => {
    const g = new Game();
    expect(g.stageCount).toBe(20);
  });

  it('通关解锁上限 19', () => {
    const m = freshMeta();
    for (let i = 0; i < 20; i++) markCleared(m, i);
    expect(m.unlocked).toBe(19);
    expect(m.cleared).toHaveLength(20);
  });

  it('选关光标 4 列网格：右移 / 下移 / 不越界', () => {
    const g = new Game();
    g.menuIndex = 1;
    g.activateMenu();
    expect(g.phase).toBe('levelSelect');

    g.levelCursor = 0;
    g.nav(0, 1);
    expect(g.levelCursor).toBe(1);
    g.nav(1, 0);
    expect(g.levelCursor).toBe(5);

    g.levelCursor = 3;
    g.nav(0, 1);
    expect(g.levelCursor).toBe(3);

    g.levelCursor = 16;
    g.nav(1, 0);
    expect(g.levelCursor).toBe(16);
  });
});
