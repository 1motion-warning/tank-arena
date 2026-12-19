import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { updateEnemy } from '../src/game/systems/ai';
import { BASE_TILE, COLS, ENEMY_STATS, ROWS, TILE, TILE_BASE, TILE_EMPTY } from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeEmptyWorld(): World {
  const w = createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) w.grid[y][x] = TILE_EMPTY;
  }
  w.grid[BASE_TILE.ty][BASE_TILE.tx] = TILE_BASE;
  return w;
}

describe('new enemy types (T-015)', () => {
  it('ENEMY_STATS 覆盖 6 种敌人 + 5 个 BOSS', () => {
    const keys = Object.keys(ENEMY_STATS).sort();
    expect(keys).toEqual([
      'bogCroc', 'bomber', 'coastalGun', 'duneWorm', 'fast', 'heavy',
      'magmaColossus', 'normal', 'ruinMech', 'sniper', 'turret',
    ]);
    for (const k of ['normal', 'fast', 'heavy', 'turret', 'sniper', 'bomber']) {
      expect(keys).toContain(k);
    }
  });

  it('炮台不会移动', () => {
    const w = makeEmptyWorld();
    const t = makeTank(801, 'enemy', 6 * TILE, 5 * TILE, 'turret', ENEMY_STATS.turret);
    w.enemies.push(t);
    w.player.x = 6 * TILE;
    w.player.y = 10 * TILE;
    const x0 = t.x;
    const y0 = t.y;
    for (let i = 0; i < 120; i++) updateEnemy(w, t, 1 / 60);
    expect(t.x).toBe(x0);
    expect(t.y).toBe(y0);
  });

  it('狙击手：无视野不开火，有视野立刻开火', () => {
    const w = makeEmptyWorld();
    const s = makeTank(802, 'enemy', 0, 0, 'sniper', ENEMY_STATS.sniper);
    s.dir = 0;
    s.aiTimer = 999;
    s.cd = 0;
    w.enemies.push(s);
    w.player.x = 6 * TILE;
    w.player.y = 10 * TILE;
    (w.rng as unknown as { next: () => number }).next = () => 0.9;

    updateEnemy(w, s, 1 / 60);
    expect(w.bullets).toHaveLength(0);

    w.player.x = 0;
    w.player.y = 10 * TILE;
    s.cd = 0;
    updateEnemy(w, s, 1 / 60);
    expect(w.bullets.some(b => b.ownerId === s.id)).toBe(true);
  });

  it('自爆兵：接触玩家即自爆并击杀玩家', () => {
    const w = makeEmptyWorld();
    const b = makeTank(803, 'enemy', 6 * TILE, 10 * TILE, 'bomber', ENEMY_STATS.bomber);
    b.aiTimer = 999;
    w.enemies.push(b);
    w.player.x = 6 * TILE;
    w.player.y = 10 * TILE;
    w.player.hp = 30;

    updateEnemy(w, b, 1 / 60);

    expect(b.alive).toBe(false);
    expect(w.player.alive).toBe(false);
  });
});
