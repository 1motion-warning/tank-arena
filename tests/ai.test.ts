import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { buildFlowField, chooseDir, getFlowField } from '../src/game/systems/ai';
import { updateEnemy } from '../src/game/systems/ai';
import {
  BASE_TILE, COLS, DIRS, ENEMY_STATS, ROWS,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_STEEL, TILE,
} from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

const makeWorld = () => {
  const w = createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
  // 清空地图，只保留基地，便于精确构造场景
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) w.grid[y][x] = TILE_EMPTY;
  }
  w.grid[BASE_TILE.ty][BASE_TILE.tx] = TILE_BASE;
  return w;
};

const tileOf = (t: { x: number; y: number }): [number, number] =>
  [Math.floor((t.x + 8) / TILE), Math.floor((t.y + 8) / TILE)];

describe('flow field pathfinding', () => {
  it('基地相邻格距离为 0，基地本身阻挡，远处可达', () => {
    const w = makeWorld();
    const f = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx - 1]).toBe(0);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx + 1]).toBe(0);
    expect(f.dist[BASE_TILE.ty - 1][BASE_TILE.tx]).toBe(0);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx]).toBe(-1); // 基地不可进入
    expect(f.dist[0][0]).toBeGreaterThan(0); // 空旷处可达
  });

  it('钢墙硬阻挡：被围住的格子不可达', () => {
    const w = makeWorld();
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      w.grid[2 + dy][2 + dx] = TILE_STEEL;
    }
    const f = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    expect(f.dist[2][2]).toBe(-1);
  });

  it('L 形砖墙迫使绕行：距离变大但仍可达', () => {
    const w = makeWorld();
    const open = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    const openDist = open.dist[5][6];
    // L 形：横向 y=6, x=4..8 + 竖向 x=8, y=6..11
    for (let x = 4; x <= 8; x++) w.grid[6][x] = TILE_BRICK;
    for (let y = 6; y <= 11; y++) w.grid[y][8] = TILE_BRICK;
    const walled = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    expect(walled.dist[5][6]).toBeGreaterThan(openDist); // 绕路更远
    expect(walled.dist[5][6]).toBeGreaterThan(0); // 仍能绕到
  });

  it('chooseDir 沿流场梯度下降', () => {
    const w = makeWorld();
    w.player.alive = false; // 强制以基地为目标，避免随机目标干扰
    const e = makeTank(700, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    const f = getFlowField(w, true);
    const [tx, ty] = tileOf(e);
    const before = f.dist[ty][tx];
    const dir = chooseDir(w, e);
    const nx = tx + DIRS[dir][0];
    const ny = ty + DIRS[dir][1];
    expect(f.dist[ny][nx]).toBeLessThan(before);
  });

  it('砖墙被打掉后流场缓存失效并重算', () => {
    const w = makeWorld();
    // y=10 整行钢墙，只留 x=6 一格砖墙，逼迫流场穿砖
    for (let x = 0; x < COLS; x++) w.grid[10][x] = TILE_STEEL;
    w.grid[10][6] = TILE_BRICK;
    const f1 = getFlowField(w, true);
    const d1 = f1.dist[9][6];
    expect(d1).toBeGreaterThan(0);

    // 打掉砖墙
    w.grid[10][6] = TILE_EMPTY;
    w.bus.emit('tile:hit', { tx: 6, ty: 10, destroyed: true });
    const f2 = getFlowField(w, true);
    expect(f2).not.toBe(f1); // 缓存已失效
    expect(f2.dist[9][6]).toBeLessThan(d1); // 代价下降
  });

  it('正前方砖墙时主动开火', () => {
    const w = makeWorld();
    const e = makeTank(701, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    e.dir = 2; // 向下
    e.aiTimer = 999; // 阻止 chooseDir 改变朝向
    w.enemies.push(e);
    w.grid[1][0] = TILE_BRICK; // 正前方 tile = (0,1)
    const before = w.bullets.length;
    updateEnemy(w, e, 1 / 60);
    expect(w.bullets.length).toBeGreaterThan(before); // 触发了开火
    expect(w.bullets[0].team).toBe('enemy');
  });

  it('贴基地砖墙时保持面向砖墙（不跑开）', () => {
    const w = makeWorld();
    // 复刻关卡 1 的基地包围：左/右/上三块砖
    for (const [x, y] of [[5, 12], [7, 12], [6, 11]]) w.grid[y][x] = TILE_BRICK;
    const e = makeTank(702, 'enemy', 6 * TILE, 10 * TILE, 'normal', ENEMY_STATS.normal);
    e.dir = 0; // 先朝上，验证会被纠成朝下
    w.enemies.push(e);
    w.player.alive = false; // 强制目标=基地

    expect(chooseDir(w, e)).toBe(2); // 2 = 下，正对 (6,11) 的砖
  });
});
