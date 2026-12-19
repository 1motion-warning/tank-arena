import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';

describe('menu flow (T-036)', () => {
  it('默认菜单：CONTINUE 禁用，共 6 项', () => {
    const g = new Game();
    const items = g.menuItems();
    expect(items).toHaveLength(6);
    expect(items[0].id).toBe('continue');
    expect(items[0].enabled).toBe(false);
    expect(items[1].enabled).toBe(true);
    expect(items[2].id).toBe('upgrade');
    expect(items[2].enabled).toBe(true);
  });

  it('startLevel 记录存档：started / lastLevel / lastMode', () => {
    const g = new Game();
    g.startLevel(2, 'campaign');
    expect(g.phase).toBe('playing');
    expect(g.meta.started).toBe(true);
    expect(g.meta.lastLevel).toBe(2);
    expect(g.meta.lastMode).toBe('campaign');
    expect(g.menuItems()[0].enabled).toBe(true);
  });

  it('选关流程：solo → levelSelect；未解锁关卡不可开始', () => {
    const g = new Game();
    g.menuIndex = 1;
    g.activateMenu();
    expect(g.phase).toBe('levelSelect');

    g.levelCursor = 3;
    g.selectLevel();
    expect(g.phase).toBe('levelSelect');

    g.levelCursor = 0;
    g.selectLevel();
    expect(g.phase).toBe('playing');
  });

  it('gameOver 按 Enter 回主菜单', () => {
    const g = new Game();
    g.start();
    g.phase = 'gameOver';
    g.confirm();
    expect(g.phase).toBe('menu');
  });
});
