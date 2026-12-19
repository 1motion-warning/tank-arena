# T-043 前代码普查（只读，原样贴回给 dsh）

## 1. 全局地图常量使用点（命令 + 输出原样）

命令：
```
grep -rnE "COLS|ROWS|FIELD_W|FIELD_H|FIELD_SX|BASE_TILE|PLAYER_START|P2_START|SPAWN_POINTS" src/ | sort
```

输出：
```
src/game/game.ts:11:  ENEMY_STATS, PLAYER_LIVES, PLAYER_START, P2_START, RESPAWN_SHIELD, STAGE_MAX_ENEMIES,
src/game/game.ts:193:    const x = P2_START.tx * TILE;
src/game/game.ts:194:    const y = P2_START.ty * TILE;
src/game/game.ts:353:      world.player2 = makeTank(world.nextId++, 'player', P2_START.tx * TILE, P2_START.ty * TILE, 'player', s2, { level: this.runLevel, role: this.role, aim: -Math.PI / 2 });
src/game/game.ts:469:    const x = PLAYER_START.tx * TILE;
src/game/game.ts:470:    const y = PLAYER_START.ty * TILE;
src/game/level.ts:37:  if (!Array.isArray(lv.map) || lv.map.length !== ROWS) errors.push(`map 需要 ${ROWS} 行`);
src/game/level.ts:3:  BASE_TILE, COLS, CRATE_HP, PLAYER_START, ROWS, SPAWN_POINTS,
src/game/level.ts:41:    if (row.length !== COLS) errors.push(`第 ${y} 行长度应为 ${COLS}，实际 ${row.length}`);
src/game/level.ts:48:  if (lv.map.length === ROWS) {
src/game/level.ts:49:    for (const [sx, sy] of SPAWN_POINTS) {
src/game/level.ts:52:    if (lv.map[PLAYER_START.ty][PLAYER_START.tx] !== '.') errors.push('玩家出生点必须是空地');
src/game/level.ts:53:    if (lv.map[BASE_TILE.ty][BASE_TILE.tx] !== '#') errors.push(`基地必须在 (${BASE_TILE.tx},${BASE_TILE.ty})`);
src/game/level.ts:68:  for (let y = 0; y < ROWS; y++) {
src/game/level.ts:72:    for (let x = 0; x < COLS; x++) {
src/game/rules.ts:198:export const SPAWN_POINTS: ReadonlyArray<readonly [number, number]> = [[0, 0], [10, 0], [20, 0]];
src/game/rules.ts:199:export const BASE_TILE = { tx: 10, ty: 14 } as const;
src/game/rules.ts:200:export const PLAYER_START = { tx: 8, ty: 14 } as const;
src/game/rules.ts:201:export const P2_START = { tx: 12, ty: 14 } as const;
src/game/rules.ts:4:export const COLS = 21;
src/game/rules.ts:5:export const ROWS = 15;
src/game/rules.ts:6:export const FIELD_W = COLS * TILE;   // 336 逻辑 → 672 屏幕
src/game/rules.ts:7:export const FIELD_H = ROWS * TILE;   // 240 逻辑 → 480 屏幕
src/game/systems/ai.ts:101:    if (!c.base) c.base = buildFlowField(world.grid, BASE_TILE.tx, BASE_TILE.ty);
src/game/systems/ai.ts:115:  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return -1;
src/game/systems/ai.ts:122:  const nx = Math.max(0, Math.min(FIELD_W - 16, t.x + DIRS[d][0] * 6));
src/game/systems/ai.ts:123:  const ny = Math.max(0, Math.min(FIELD_H - 16, t.y + DIRS[d][1] * 6));
src/game/systems/ai.ts:137:  const dBase = Math.abs(BASE_TILE.tx - tx) + Math.abs(BASE_TILE.ty - ty);
src/game/systems/ai.ts:149:  return losDirTo(world, e, BASE_TILE.tx * TILE, BASE_TILE.ty * TILE);
src/game/systems/ai.ts:167:      if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && world.grid[ny][nx] === TILE_BASE) return d;
src/game/systems/ai.ts:202:  return tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS && world.grid[ty][tx] === TILE_BRICK;
src/game/systems/ai.ts:213:    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
src/game/systems/ai.ts:266:  const tx = world.player.alive ? world.player.x + 8 : BASE_TILE.tx * TILE + 8;
src/game/systems/ai.ts:267:  const ty = world.player.alive ? world.player.y + 8 : BASE_TILE.ty * TILE + 8;
src/game/systems/ai.ts:31:  const dist: number[][] = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(-1));
src/game/systems/ai.ts:35:    .filter(([x, y]) => x >= 0 && y >= 0 && x < COLS && y < ROWS && passCost(grid[y][x]) >= 0);
src/game/systems/ai.ts:3:  BASE_TILE, COLS, DIRS, FIELD_H, FIELD_W, ROWS, TILE, TURRET_AIM_TOL, TURRET_TURN_RATE,
src/game/systems/ai.ts:43:    for (let y = 0; y < ROWS; y++) {
src/game/systems/ai.ts:44:      for (let x = 0; x < COLS; x++) {
src/game/systems/ai.ts:57:      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
src/game/systems/combat.ts:3:  BULLET_SIZE, COLS, DIRS, FIELD_H, FIELD_W, ROWS, TILE,
src/game/systems/combat.ts:76:      if (b.x < 0 || b.y < 0 || b.x > FIELD_W - BULLET_SIZE || b.y > FIELD_H - BULLET_SIZE) {
src/game/systems/combat.ts:92:  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return false;
src/game/systems/movement.ts:28:  if (x < 0 || y < 0 || x > FIELD_W - TANK_SIZE || y > FIELD_H - TANK_SIZE) return false;
src/game/systems/movement.ts:3:  DIRS, FIELD_H, FIELD_W, SNAP, TANK_SIZE,
src/game/systems/movement.ts:42:    const limit = useX ? FIELD_W - TANK_SIZE : FIELD_H - TANK_SIZE;
src/game/systems/movement.ts:58:  const nx = Math.max(0, Math.min(FIELD_W - TANK_SIZE, t.x + dx * t.speed * dt));
src/game/systems/movement.ts:59:  const ny = Math.max(0, Math.min(FIELD_H - TANK_SIZE, t.y + dy * t.speed * dt));
src/game/systems/powerup.ts:4:  COLS, FIELD_H, FIELD_W, GRENADE_DMG, ROWS, TILE, doubleShotTime, shieldPickupTime,
src/game/systems/powerup.ts:52:  if (ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return false;
src/game/systems/powerup.ts:58:  const tx0 = Math.max(0, Math.min(COLS - 1, Math.floor(cx / TILE)));
src/game/systems/powerup.ts:59:  const ty0 = Math.max(0, Math.min(ROWS - 1, Math.floor(cy / TILE)));
src/game/systems/powerup.ts:66:        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
src/game/systems/powerup.ts:71:  return { x: Math.max(0, Math.min(FIELD_W - 16, cx - 8)), y: Math.max(0, Math.min(FIELD_H - 16, cy - 8)) };
src/game/systems/spawner.ts:15:  for (let k = 0; k < SPAWN_POINTS.length; k++) {
src/game/systems/spawner.ts:16:    const [tx, ty] = SPAWN_POINTS[(world.spawnIndex + k) % SPAWN_POINTS.length];
src/game/systems/spawner.ts:2:import { MAX_ENEMIES_ON_SCREEN, SPAWN_POINTS, TILE, tankStats } from '../rules';
src/game/world.ts:78:    player: makeTank(1, 'player', PLAYER_START.tx * TILE, PLAYER_START.ty * TILE, 'player', s, { level: 1, role, aim: -Math.PI / 2 }),
src/game/world.ts:7:import { DASH_SPEED_MUL, MAX_ENEMIES_ON_SCREEN, PLAYER_START, ROLES, SPAWN_INTERVAL, TILE, roleStats } from './rules';
src/render/renderer.ts:1062:    const lx = Math.max(tw / 2 + 3, Math.min(FIELD_SX - tw / 2 - 3, cx));
src/render/renderer.ts:1169:        ['WASD / ARROWS', 'MOVE'],
src/render/renderer.ts:20:const FIELD_SX = FIELD_W * SCALE;
src/render/renderer.ts:551:    const fw = FIELD_W * S;
src/render/renderer.ts:552:    const fh = FIELD_H * S;
src/render/renderer.ts:5:  COLS, DIRS, FIELD_H, FIELD_W, ROWS, ROLES, ROLE_IDS, SKILLS, TILE, skillCd, SKILL_LV_MAX,
src/render/renderer.ts:645:    for (let y = 0; y < ROWS; y++) {
src/render/renderer.ts:646:      for (let x = 0; x < COLS; x++) {
src/render/renderer.ts:748:    for (let y = 0; y < ROWS; y++) {
src/render/renderer.ts:749:      for (let x = 0; x < COLS; x++) {
```

> 备注：`src/game/level.ts:37` 的 ROWS、`rules.ts:4-7` 是常量定义源；`renderer.ts:20` 的 `FIELD_SX` 是屏幕宽派生量（T-043 镜头跟随需替换为视口宽 672）。全量使用点约 60 处，分布在 game / level / rules / ai / combat / movement / powerup / spawner / world / renderer 共 10 个文件。

## 2. src/game/systems/spawner.ts 全文

```ts
import { makeTank } from '../entities';
import { MAX_ENEMIES_ON_SCREEN, SPAWN_POINTS, TILE, tankStats } from '../rules';
import type { World } from '../world';
import { canPlace } from './movement';

export function aliveEnemyCount(world: World): number {
  let n = 0;
  for (const e of world.enemies) if (e.alive) n++;
  return n;
}

export function spawnEnemy(world: World): boolean {
  const kind = world.level.enemyQueue[world.spawnIndex];
  if (!kind) return false;
  for (let k = 0; k < SPAWN_POINTS.length; k++) {
    const [tx, ty] = SPAWN_POINTS[(world.spawnIndex + k) % SPAWN_POINTS.length];
    const x = tx * TILE;
    const y = ty * TILE;
    const others = world.enemies.filter(e => e.alive);
    if (world.player.alive) others.push(world.player);
    if (canPlace(world.grid, x, y, others)) {
      const stats = tankStats(kind, world.enemyLevel);
      stats.speed *= world.enemySpeedMul;   // 无尽每轮 +15% 速度
      world.enemies.push(makeTank(world.nextId++, 'enemy', x, y, kind, stats, { level: world.enemyLevel }));
      world.spawnIndex++;
      return true;
    }
  }
  return false;
}

export function updateSpawner(world: World, dt: number): void {
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0) return;
  if (world.spawnIndex >= world.level.enemyQueue.length) return;
  if (aliveEnemyCount(world) < world.maxEnemies && spawnEnemy(world)) {
    world.spawnTimer = world.spawnInterval;
  } else {
    world.spawnTimer = 0.3;
  }
}
```

## 3. src/render/renderer.ts 的 drawField 开头 20 行（含 clip / translate）

```ts
  private drawField(w: World): void {
    const ctx = this.ctx;
    const S = SCALE;
    const fw = FIELD_W * S;
    const fh = FIELD_H * S;
    const pal = THEME_PALETTE[w.theme];

    ctx.fillStyle = pal.field;
    ctx.fillRect(FIELD_X, FIELD_Y, fw, fh);

    const sx = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;
    const sy = w.shake > 0.3 ? (Math.random() - 0.5) * w.shake * 2 : 0;

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD_X, FIELD_Y, fw, fh);
    ctx.clip();
    ctx.translate(FIELD_X + Math.round(sx), FIELD_Y + Math.round(sy));

    this.drawWalls(ctx, w);

    for (const e of w.enemies) {
      if (!e.alive) continue;
      const hiddenP1 = isHiddenFrom(w, w.player, e);
```
