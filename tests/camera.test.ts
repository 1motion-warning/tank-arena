import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel, validateLevel } from '../src/game/level';
import { createWorld, updateWorld, type World } from '../src/game/world';
import { COLS, ROWS, TILE } from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';
import level04 from '../src/data/levels/level04.json';

const idle = { moveDir: null, fire: false } as const;

function mk(lv: LevelData): World {
  return createWorld(parseLevel(lv), new EventBus<GameEvents>(), 1);
}

describe('camera & variable map (T-043)', () => {
  it('普通关 21×15：镜头恒为 0', () => {
    const w = mk(level01 as unknown as LevelData);
    updateWorld(w, 1 / 60, idle);
    expect(w.cols).toBe(COLS);
    expect(w.rows).toBe(ROWS);
    expect(w.camX).toBe(0);
    expect(w.camY).toBe(0);
  });

  it('BOSS 关 27×19：解析尺寸 / 基地 / 出生点', () => {
    const p = parseLevel(level04 as unknown as LevelData);
    expect(p.cols).toBe(27);
    expect(p.rows).toBe(19);
    expect(p.base).toEqual({ tx: 13, ty: 18 });
    expect(p.playerStart).toEqual({ tx: 11, ty: 18 });
    expect(p.spawns[1]).toEqual([13, 0]);
  });

  it('镜头跟随 P1 并 clamp 边界', () => {
    const w = mk(level04 as unknown as LevelData);
    const p = w.player;

    // 起点（底部）：镜头贴底
    p.x = 11 * TILE; p.y = 18 * TILE;
    updateWorld(w, 1 / 60, idle);
    expect(w.camX).toBe(16);
    expect(w.camY).toBe(64);

    // 地图中心附近
    p.x = 15 * TILE; p.y = 7 * TILE + 8;
    updateWorld(w, 1 / 60, idle);
    expect(w.camX).toBe(80);
    expect(w.camY).toBe(8);

    // 最右下：clamp 到 max
    p.x = 26 * TILE; p.y = 0;
    updateWorld(w, 1 / 60, idle);
    expect(w.camX).toBe(96);
    expect(w.camY).toBe(0);
  });

  it('非法尺寸被 validateLevel 拒绝', () => {
    const bad: LevelData = {
      id: 'bad', name: 'bad',
      map: Array.from({ length: 14 }, () => '.'.repeat(20)),
      enemyQueue: ['normal'],
    };
    expect(validateLevel(bad).length).toBeGreaterThan(0);
  });
});
