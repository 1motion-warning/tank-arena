import type { BossKind, EnemyType, LevelData, ThemeId } from '../types';
import {
  BASE_TILE, BOSS_KINDS, COLS_MAX, COLS_MIN, CRATE_HP, P2_START, PLAYER_START, ROWS_MAX, ROWS_MIN,
  SPAWN_POINTS, TILE_BASE, TILE_BRICK, TILE_BRIDGE, TILE_BRIDGE_BROKEN, TILE_CRATE,
  TILE_EMPTY, TILE_GRASS, TILE_LAVA, TILE_ROCK, TILE_STEEL, TILE_SWAMP, TILE_WATER,
} from './rules';

export interface ParsedLevel {
  id: string;
  name: string;
  theme: ThemeId;
  bossKind: BossKind | null;
  cols: number;
  rows: number;
  base: { tx: number; ty: number };
  playerStart: { tx: number; ty: number };
  p2Start: { tx: number; ty: number };
  spawns: Array<[number, number]>;
  grid: number[][];
  brickMask: number[][];
  crateHp: number[][];
  enemyQueue: EnemyType[];
}

const CHAR_TO_TILE: Record<string, number> = {
  '.': TILE_EMPTY,
  'B': TILE_BRICK,
  'S': TILE_STEEL,
  'W': TILE_WATER,
  'G': TILE_GRASS,
  '#': TILE_BASE,
  'M': TILE_SWAMP,
  'L': TILE_LAVA,
  '=': TILE_BRIDGE,
  'x': TILE_BRIDGE_BROKEN,
  'R': TILE_ROCK,
  'C': TILE_CRATE,
};

const THEMES: ThemeId[] = ['beach', 'swamp', 'volcano', 'desert', 'ruins'];

export function validateLevel(lv: LevelData): string[] {
  const errors: string[] = [];
  if (!Array.isArray(lv.map) || lv.map.length === 0) {
    errors.push('map 不能为空');
    return errors;
  }
  const rows = lv.map.length;
  const cols = lv.map[0].length;
  if (rows < ROWS_MIN || rows > ROWS_MAX) errors.push(`map 行数需在 ${ROWS_MIN}..${ROWS_MAX}，实际 ${rows}`);
  if (cols < COLS_MIN || cols > COLS_MAX) errors.push(`map 列数需在 ${COLS_MIN}..${COLS_MAX}，实际 ${cols}`);

  let baseCount = 0;
  for (let y = 0; y < rows; y++) {
    const row = lv.map[y];
    if (row.length !== cols) errors.push(`第 ${y} 行长度应为 ${cols}，实际 ${row.length}`);
    for (const ch of row) {
      if (!(ch in CHAR_TO_TILE)) errors.push(`未知字符 '${ch}'`);
      if (ch === '#') baseCount++;
    }
  }
  if (baseCount !== 1) errors.push(`必须有且仅有 1 个基地 '#'，实际 ${baseCount}`);

  const base = lv.base ?? BASE_TILE;
  const start = lv.playerStart ?? PLAYER_START;
  const p2 = lv.p2Start ?? P2_START;
  const spawns = lv.spawns ?? SPAWN_POINTS;

  const inBounds = (tx: number, ty: number): boolean => tx >= 0 && ty >= 0 && tx < cols && ty < rows;
  if (!inBounds(base.tx, base.ty)) errors.push(`基地越界 (${base.tx},${base.ty})`);
  else if (lv.map[base.ty][base.tx] !== '#') errors.push(`基地必须在 (${base.tx},${base.ty})`);
  if (!inBounds(start.tx, start.ty)) errors.push(`玩家出生点越界 (${start.tx},${start.ty})`);
  else if (lv.map[start.ty][start.tx] !== '.') errors.push('玩家出生点必须是空地');
  if (!inBounds(p2.tx, p2.ty)) errors.push(`P2 出生点越界 (${p2.tx},${p2.ty})`);
  else if (lv.map[p2.ty][p2.tx] !== '.') errors.push('P2 出生点必须是空地');
  for (const [sx, sy] of spawns) {
    if (!inBounds(sx, sy)) errors.push(`出生点 (${sx},${sy}) 越界`);
    else if (lv.map[sy][sx] !== '.') errors.push(`出生点 (${sx},${sy}) 必须是空地`);
  }

  if (lv.theme !== undefined && !THEMES.includes(lv.theme)) errors.push(`未知主题 '${lv.theme}'`);
  if (!Array.isArray(lv.enemyQueue) || lv.enemyQueue.length === 0) errors.push('enemyQueue 不能为空');
  if (lv.bossKind !== undefined && !BOSS_KINDS.includes(lv.bossKind)) errors.push(`未知 bossKind '${lv.bossKind}'`);
  return errors;
}

export function parseLevel(lv: LevelData, strict = true): ParsedLevel {
  if (strict) {
    const errs = validateLevel(lv);
    if (errs.length) throw new Error(`关卡 ${lv.id} 非法:\n${errs.join('\n')}`);
  }
  const rows = lv.map.length;
  const cols = lv.map[0].length;
  const grid: number[][] = [];
  const brickMask: number[][] = [];
  const crateHp: number[][] = [];
  for (let y = 0; y < rows; y++) {
    grid.push([]);
    brickMask.push([]);
    crateHp.push([]);
    for (let x = 0; x < cols; x++) {
      const t = CHAR_TO_TILE[lv.map[y][x]] ?? TILE_EMPTY;
      grid[y].push(t);
      brickMask[y].push(t === TILE_BRICK ? 0b1111 : 0);
      crateHp[y].push(t === TILE_CRATE ? CRATE_HP : 0);
    }
  }
  return {
    id: lv.id,
    name: lv.name,
    theme: lv.theme ?? 'beach',
    bossKind: lv.bossKind ?? null,
    cols,
    rows,
    base: lv.base ?? BASE_TILE,
    playerStart: lv.playerStart ?? PLAYER_START,
    p2Start: lv.p2Start ?? P2_START,
    spawns: (lv.spawns ?? SPAWN_POINTS).map(s => [s[0], s[1]] as [number, number]),
    grid,
    brickMask,
    crateHp,
    enemyQueue: lv.enemyQueue.slice(),
  };
}
