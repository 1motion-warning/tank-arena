import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld } from '../src/game/world';
import { hitTile, hitTank } from '../src/game/systems/combat';
import { makeTank } from '../src/game/entities';
import { BASE_TILE, ENEMY_STATS, TILE, TILE_STEEL } from '../src/game/rules';
import type { Bullet, GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

const lv = level01 as unknown as LevelData;

function makeWorld() {
  return createWorld(parseLevel(lv), new EventBus<GameEvents>(), 1);
}

function bulletAtTile(tx: number, ty: number, over: Partial<Bullet> = {}): Bullet {
  return {
    id: 999,
    x: tx * TILE + 6,
    y: ty * TILE + 4,
    dir: 2,
    speed: 0,
    team: 'player',
    ownerId: 1,
    alive: true,
    ...over,
  };
}

describe('steel', () => {
  it('钢墙不会被子弹破坏', () => {
    const w = makeWorld();
    const events: Array<{ tx: number; ty: number; destroyed: boolean }> = [];
    w.bus.on('tile:hit', (p) => events.push(p));
    expect(w.grid[4][1]).toBe(TILE_STEEL);
    const b = bulletAtTile(1, 4);
    expect(hitTile(w, b)).toBe(true);
    expect(b.alive).toBe(false);
    expect(w.grid[4][1]).toBe(TILE_STEEL);
    expect(events).toHaveLength(1);
    expect(events[0].destroyed).toBe(false);
  });
});

describe('base', () => {
  it('基地被击中 → baseDestroyed 置位并广播事件', () => {
    const w = makeWorld();
    const got: Array<{ x: number; y: number }> = [];
    w.bus.on('base:destroyed', (p) => got.push(p));
    const b = bulletAtTile(BASE_TILE.tx, BASE_TILE.ty);
    expect(hitTile(w, b)).toBe(true);
    expect(w.baseDestroyed).toBe(true);
    expect(b.alive).toBe(false);
    expect(got).toHaveLength(1);
  });
});

describe('shield', () => {
  it('护盾期间敌方子弹不造成伤害', () => {
    const w = makeWorld();
    w.player.shield = 2;
    const b: Bullet = {
      id: 998,
      x: w.player.x + 4,
      y: w.player.y + 4,
      dir: 0,
      speed: 0,
      team: 'enemy',
      ownerId: 77,
      alive: true,
      dmg: 999,
    };
    expect(hitTank(w, b)).toBe(false);
    expect(w.player.alive).toBe(true);
    expect(b.alive).toBe(true);

    w.player.shield = 0;
    expect(hitTank(w, b)).toBe(true);
    expect(w.player.alive).toBe(false);
    expect(b.alive).toBe(false);
  });
});

describe('enemy hp (T-030)', () => {
  it('重甲 120 血，25 伤害需 5 发击杀', () => {
    const w = makeWorld();
    const e = makeTank(501, 'enemy', 0, 0, 'heavy', ENEMY_STATS.heavy);
    w.enemies.push(e);

    let shots = 0;
    while (e.alive && shots < 50) {
      const b: Bullet = {
        id: 900 + shots, x: 4, y: 4, dir: 1, speed: 0,
        team: 'player', ownerId: 1, alive: true, dmg: 25,
      };
      expect(hitTank(w, b)).toBe(true);
      shots++;
    }

    expect(e.alive).toBe(false);
    expect(shots).toBe(5);
  });
});
