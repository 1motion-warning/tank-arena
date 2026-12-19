import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { canSee, isHiddenFrom, nearHidden } from '../src/game/systems/visibility';
import { terrainSpeedMul, updateTerrain } from '../src/game/systems/terrain';
import { hitTile } from '../src/game/systems/combat';
import { tileBlocks } from '../src/game/systems/movement';
import {
  CRATE_HP, ENEMY_STATS, LAVA_DMG, TILE, TILE_BRIDGE, TILE_BRIDGE_BROKEN,
  TILE_CRATE, TILE_LAVA, TILE_ROCK,
} from '../src/game/rules';
import type { Bullet, GameEvents, LevelData } from '../src/types';

function makeTerrainLevel(): LevelData {
  const rows = Array.from({ length: 15 }, () => Array<string>(21).fill('.'));
  rows[14][10] = '#';
  rows[2][2] = 'G'; rows[2][3] = 'G'; rows[3][2] = 'G';   // 一片草丛
  rows[4][6] = 'M';                                        // 沼泽
  rows[4][14] = 'L'; rows[4][15] = 'L';                    // 岩浆
  rows[6][4] = '='; rows[6][5] = 'x'; rows[6][6] = 'R'; rows[6][7] = 'C';
  return { id: 'terrain', name: 'Terrain', map: rows.map(r => r.join('')), enemyQueue: ['normal'] };
}

function makeWorld(): World {
  return createWorld(parseLevel(makeTerrainLevel()), new EventBus<GameEvents>(), 1);
}

describe('bush visibility (T-033b)', () => {
  it('敌人躲草丛：玩家在草丛外看不见；同片草丛互相可见', () => {
    const w = makeWorld();
    const e = makeTank(950, 'enemy', 2 * TILE, 2 * TILE, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);

    w.player.x = 10 * TILE;
    w.player.y = 10 * TILE;
    expect(isHiddenFrom(w, w.player, e)).toBe(true);
    expect(canSee(w, w.player, e)).toBe(false);

    w.player.x = 2 * TILE;
    w.player.y = 3 * TILE;
    expect(isHiddenFrom(w, w.player, e)).toBe(false);
    expect(canSee(w, w.player, e)).toBe(true);
  });

  it('小眼睛：隐藏目标在 2 格内提示，远处不提示', () => {
    const w = makeWorld();
    const e = makeTank(951, 'enemy', 2 * TILE, 2 * TILE, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);

    w.player.x = 2 * TILE;
    w.player.y = 5 * TILE;        // 竖直相距 3 格
    expect(nearHidden(w, w.player, e)).toBe(false);

    w.player.x = 2 * TILE;
    w.player.y = 4 * TILE;        // 2 格
    expect(nearHidden(w, w.player, e)).toBe(true);
  });

  it('沼泽：站上 M 移速 ×0.6，其他地形 ×1', () => {
    const w = makeWorld();
    w.player.x = 6 * TILE;
    w.player.y = 4 * TILE;
    expect(terrainSpeedMul(w, w.player)).toBeCloseTo(0.6);
    w.player.x = 8 * TILE;
    expect(terrainSpeedMul(w, w.player)).toBe(1);
  });

  it('岩浆：相邻时周期性受伤（1s 冷却）', () => {
    const w = makeWorld();
    w.player.x = 13 * TILE;
    w.player.y = 4 * TILE;
    const hp0 = w.player.hp;
    updateTerrain(w, 1 / 60);
    expect(w.player.hp).toBe(hp0 - LAVA_DMG);
    updateTerrain(w, 1 / 60);
    expect(w.player.hp).toBe(hp0 - LAVA_DMG);
  });

  it('木箱 60 血可破（30 伤害两发），岩石不可破', () => {
    const w = makeWorld();
    const mk = (id: number, x: number, y: number, dmg: number): Bullet => ({
      id, x, y, dir: 2, speed: 0, team: 'player', ownerId: 1, alive: true, dmg,
    });

    expect(hitTile(w, mk(1, 7 * TILE + 6, 6 * TILE + 4, 30))).toBe(true);
    expect(w.grid[6][7]).toBe(TILE_CRATE);
    expect(hitTile(w, mk(2, 7 * TILE + 6, 6 * TILE + 4, 30))).toBe(true);
    expect(w.grid[6][7]).toBe(0);
    expect(CRATE_HP).toBe(60);

    expect(hitTile(w, mk(3, 6 * TILE + 6, 6 * TILE + 4, 999))).toBe(true);
    expect(w.grid[6][6]).toBe(TILE_ROCK);
  });

  it('通行性：桥可过；断桥 / 岩石 / 木箱 / 岩浆阻挡', () => {
    expect(tileBlocks(TILE_BRIDGE)).toBe(false);
    expect(tileBlocks(TILE_BRIDGE_BROKEN)).toBe(true);
    expect(tileBlocks(TILE_ROCK)).toBe(true);
    expect(tileBlocks(TILE_CRATE)).toBe(true);
    expect(tileBlocks(TILE_LAVA)).toBe(true);
  });
});
