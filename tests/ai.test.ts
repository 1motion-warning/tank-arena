import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import {
  buildFlowField, chooseDir, getFlowField, losDirTo, pickAim, updateEnemy,
} from '../src/game/systems/ai';
import {
  BASE_TILE, COLS, DIRS, ENEMY_STATS, ROWS,
  TILE_BASE, TILE_BRICK, TILE_EMPTY, TILE_STEEL, TILE,
} from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

const makeWorld = (): World => {
  const w = createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) w.grid[y][x] = TILE_EMPTY;
  }
  w.grid[BASE_TILE.ty][BASE_TILE.tx] = TILE_BASE;
  return w;
};

const tileOf = (t: { x: number; y: number }): [number, number] =>
  [Math.floor((t.x + 8) / TILE), Math.floor((t.y + 8) / TILE)];

function forceRng(w: World, v: number): void {
  (w.rng as unknown as { next: () => number }).next = () => v;
}

describe('flow field pathfinding', () => {
  it('基地相邻格距离为 0，基地本身阻挡，远处可达', () => {
    const w = makeWorld();
    const f = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx - 1]).toBe(0);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx + 1]).toBe(0);
    expect(f.dist[BASE_TILE.ty - 1][BASE_TILE.tx]).toBe(0);
    expect(f.dist[BASE_TILE.ty][BASE_TILE.tx]).toBe(-1);
    expect(f.dist[0][0]).toBeGreaterThan(0);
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
    // L 形：横墙 y=8, x=4..14；竖墙 x=14, y=3..8（21×15 地图）
    for (let x = 4; x <= 14; x++) w.grid[8][x] = TILE_BRICK;
    for (let y = 3; y <= 8; y++) w.grid[y][14] = TILE_BRICK;
    const walled = buildFlowField(w.grid, BASE_TILE.tx, BASE_TILE.ty);
    expect(walled.dist[5][6]).toBeGreaterThan(openDist);   // 12 → 18
    expect(walled.dist[5][6]).toBeGreaterThan(0);
  });

  it('chooseDir 沿流场梯度下降', () => {
    const w = makeWorld();
    w.player.alive = false;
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
    for (let x = 0; x < COLS; x++) w.grid[10][x] = TILE_STEEL;
    w.grid[10][6] = TILE_BRICK;
    const f1 = getFlowField(w, true);
    const d1 = f1.dist[9][6];
    expect(d1).toBeGreaterThan(0);

    w.grid[10][6] = TILE_EMPTY;
    w.bus.emit('tile:hit', { tx: 6, ty: 10, destroyed: true });
    const f2 = getFlowField(w, true);
    expect(f2).not.toBe(f1);
    expect(f2.dist[9][6]).toBeLessThan(d1);
  });

  it('正前方砖墙时主动开火', () => {
    const w = makeWorld();
    const e = makeTank(701, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    e.dir = 2;
    e.aiTimer = 999;
    w.enemies.push(e);
    w.grid[1][0] = TILE_BRICK;
    const before = w.bullets.length;
    updateEnemy(w, e, 1 / 60);
    expect(w.bullets.length).toBeGreaterThan(before);
    expect(w.bullets[0].team).toBe('enemy');
  });
});

describe('chooseDir on base bricks', () => {
  it('贴基地砖墙时保持面向砖墙（不跑开）', () => {
    const w = makeWorld();
    const bx = BASE_TILE.tx;
    const by = BASE_TILE.ty;
    for (const [x, y] of [
      [bx - 1, by], [bx + 1, by],
      [bx - 1, by - 1], [bx, by - 1], [bx + 1, by - 1],
    ] as const) {
      w.grid[y][x] = TILE_BRICK;
    }
    const e = makeTank(702, 'enemy', bx * TILE, (by - 2) * TILE, 'normal', ENEMY_STATS.normal);
    e.dir = 0;
    w.enemies.push(e);
    w.player.alive = false;
    expect(chooseDir(w, e)).toBe(2);
  });
});

describe('line of sight (T-022)', () => {
  it('同列无遮挡：转向玩家并立即开火', () => {
    const w = makeWorld();
    const e = makeTank(710, 'enemy', 6 * TILE, 2 * TILE, 'normal', ENEMY_STATS.normal);
    e.dir = 0;
    e.aiTimer = 999;
    w.enemies.push(e);
    w.player.x = 6 * TILE;
    w.player.y = 10 * TILE;
    forceRng(w, 0.9);

    expect(losDirTo(w, e, w.player.x, w.player.y)).toBe(2);

    updateEnemy(w, e, 1 / 60);

    expect(e.dir).toBe(2);
    expect(w.bullets.some(b => b.team === 'enemy')).toBe(true);
  });

  it('中间有砖墙：不因视线开火，方向不变', () => {
    const w = makeWorld();
    const e = makeTank(711, 'enemy', 6 * TILE, 2 * TILE, 'normal', ENEMY_STATS.normal);
    e.dir = 0;
    e.aiTimer = 999;
    w.enemies.push(e);
    w.player.x = 6 * TILE;
    w.player.y = 10 * TILE;
    w.grid[6][6] = TILE_BRICK;
    forceRng(w, 0.9);

    expect(losDirTo(w, e, w.player.x, w.player.y)).toBeNull();

    updateEnemy(w, e, 1 / 60);

    expect(e.dir).toBe(0);
    expect(w.bullets).toHaveLength(0);
  });
});

describe('pickAim (T-023)', () => {
  it('5 格内必追玩家', () => {
    const w = makeWorld();
    const e = makeTank(720, 'enemy', 6 * TILE, 10 * TILE, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    w.player.x = 6 * TILE;
    w.player.y = 11 * TILE;
    forceRng(w, 0.99);
    expect(pickAim(w, e)).toBe(false);
  });

  it('玩家死亡 → 一律冲基地', () => {
    const w = makeWorld();
    const e = makeTank(721, 'enemy', 6 * TILE, 10 * TILE, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    w.player.alive = false;
    forceRng(w, 0);
    expect(pickAim(w, e)).toBe(true);
  });

  it('远离玩家时按概率：rng 高→基地，rng 低→玩家', () => {
    const w = makeWorld();
    const e = makeTank(722, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    forceRng(w, 0.9);
    expect(pickAim(w, e)).toBe(true);
    forceRng(w, 0.1);
    expect(pickAim(w, e)).toBe(false);
  });

  it('每次思考都重算（不再一次性锁定）', () => {
    const w = makeWorld();
    const e = makeTank(723, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal);
    w.enemies.push(e);
    forceRng(w, 0.9);
    expect(pickAim(w, e)).toBe(true);
    w.player.x = 1 * TILE;
    w.player.y = 1 * TILE;
    expect(pickAim(w, e)).toBe(false);
  });
});
