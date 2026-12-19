import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld } from '../src/game/world';
import { blockedByTile, canPlace, tryMove } from '../src/game/systems/movement';
import { hitTile } from '../src/game/systems/combat';
import { TILE } from '../src/game/rules';
import type { Bullet, GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

const makeWorld = () =>
  createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);

describe('collision', () => {
  it('砖块格子被阻挡，空地可通过', () => {
    const w = makeWorld();
    expect(blockedByTile(w.grid, 1 * TILE, 1 * TILE)).toBe(true);
    expect(blockedByTile(w.grid, 0, 0)).toBe(false);
  });

  it('砖墙按方向打掉对应象限', () => {
    const w = makeWorld();
    const before = w.brickMask[1][1];
    const b: Bullet = { id: 999, x: 1 * TILE + 6, y: 1 * TILE + 4, dir: 2, speed: 0, team: 'player', ownerId: 1, alive: true };
    expect(hitTile(w, b)).toBe(true);
    expect(w.brickMask[1][1]).toBe(before & ~0b0011);
    expect(b.alive).toBe(false);
  });

  it('坦克不能站在砖块上', () => {
    const w = makeWorld();
    expect(canPlace(w.grid, 1 * TILE, 1 * TILE, [])).toBe(false);
    expect(canPlace(w.grid, 0, 0, [])).toBe(true);
  });

  it('转向时贴齐 8px 格线', () => {
    const w = makeWorld();
    const t = w.player;
    t.x = 8 * TILE + 3;
    t.y = 12 * TILE;
    t.dir = 1;
    tryMove(w.grid, t, 0, 0.016, []);
    expect(t.x % 8).toBe(0);
  });
});
