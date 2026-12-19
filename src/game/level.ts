import type { EnemyType, LevelData, ThemeId } from '../types';
import {
  BASE_TILE, COLS, CRATE_HP, PLAYER_START, ROWS, SPAWN_POINTS,
  TILE_BASE, TILE_BRICK, TILE_BRIDGE, TILE_BRIDGE_BROKEN, TILE_CRATE,
  TILE_EMPTY, TILE_GRASS, TILE_LAVA, TILE_ROCK, TILE_STEEL, TILE_SWAMP, TILE_WATER,
} from './rules';

export interface ParsedLevel {
  id: string;
  name: string;
  theme: ThemeId;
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
  if (!Array.isArray(lv.map) || lv.map.length !== ROWS) errors.push(`map 需要 ${ROWS} 行`);
  let baseCount = 0;
  for (let y = 0; y < lv.map.length; y++) {
    const row = lv.map[y];
    if (row.length !== COLS) errors.push(`第 ${y} 行长度应为 ${COLS}，实际 ${row.length}`);
    for (const ch of row) {
      if (!(ch in CHAR_TO_TILE)) errors.push(`未知字符 '${ch}'`);
      if (ch === '#') baseCount++;
    }
  }
  if (baseCount !== 1) errors.push(`必须有且仅有 1 个基地 '#'，实际 ${baseCount}`);
  if (lv.map.length === ROWS) {
    for (const [sx, sy] of SPAWN_POINTS) {
      if (lv.map[sy][sx] !== '.') errors.push(`出生点 (${sx},${sy}) 必须是空地`);
    }
    if (lv.map[PLAYER_START.ty][PLAYER_START.tx] !== '.') errors.push('玩家出生点必须是空地');
    if (lv.map[BASE_TILE.ty][BASE_TILE.tx] !== '#') errors.push(`基地必须在 (${BASE_TILE.tx},${BASE_TILE.ty})`);
  }
  if (lv.theme !== undefined && !THEMES.includes(lv.theme)) errors.push(`未知主题 '${lv.theme}'`);
  if (!Array.isArray(lv.enemyQueue) || lv.enemyQueue.length === 0) errors.push('enemyQueue 不能为空');
  return errors;
}

export function parseLevel(lv: LevelData, strict = true): ParsedLevel {
  if (strict) {
    const errs = validateLevel(lv);
    if (errs.length) throw new Error(`关卡 ${lv.id} 非法:\n${errs.join('\n')}`);
  }
  const grid: number[][] = [];
  const brickMask: number[][] = [];
  const crateHp: number[][] = [];
  for (let y = 0; y < ROWS; y++) {
    grid.push([]);
    brickMask.push([]);
    crateHp.push([]);
    for (let x = 0; x < COLS; x++) {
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
    grid,
    brickMask,
    crateHp,
    enemyQueue: lv.enemyQueue.slice(),
  };
}
