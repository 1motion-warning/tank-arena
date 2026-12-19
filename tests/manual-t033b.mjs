/**
 * T-033b 手测：新地形 tile + 草丛隐身 + 小眼睛 + 沼泽减速 + 岩浆伤害 + 木箱破碎
 * 地形在运行时注入 world.grid 副本，不修改 level01.json 源文件；页面关闭即还原。
 * 用法：node tests/manual-t033b.mjs
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

const entry = `
import { Renderer } from './src/render/renderer';
import { Game } from './src/game/game';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, TILE, BASE_TILE, COLS, ROWS,
  TILE_EMPTY, TILE_BASE, TILE_GRASS, TILE_SWAMP, TILE_LAVA, TILE_BRIDGE,
  TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE, CRATE_HP, LAVA_DMG } from './src/game/rules';
import { buildBushIds, isHiddenFrom, nearHidden, canSee } from './src/game/systems/visibility';
import { terrainSpeedMul, updateTerrain } from './src/game/systems/terrain';
import { hitTile } from './src/game/systems/combat';

let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => {
  if (__renderer) origDraw.call(__renderer, (window as any).__game);
};
(window as any).__api = {
  Game, makeTank, ENEMY_STATS, TILE, BASE_TILE, COLS, ROWS,
  TILE_EMPTY, TILE_BASE, TILE_GRASS, TILE_SWAMP, TILE_LAVA, TILE_BRIDGE,
  TILE_BRIDGE_BROKEN, TILE_ROCK, TILE_CRATE, CRATE_HP, LAVA_DMG,
  buildBushIds, isHiddenFrom, nearHidden, canSee, terrainSpeedMul, updateTerrain, hitTile,
};
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t033b.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t033b-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 960, height: 660 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
await page.waitForTimeout(150);
await page.evaluate(() => {
  window.__game.update = () => {};
});
const canvas = await page.$('#c');

// 通用：清空战场到空地 + 保留基地
const clearGrid = `
  const A = window.__api;
  for (let y=0;y<A.ROWS;y++) for (let x=0;x<A.COLS;x++) w.grid[y][x]=A.TILE_EMPTY;
  w.grid[A.BASE_TILE.ty][A.BASE_TILE.tx]=A.TILE_BASE;
  w.enemies.length=0; w.spawnTimer=999;
`;

// ---- 场景 1：草丛隐身 + 小眼睛 ----
const bush = await page.evaluate((clear) => {
  const A = window.__api;
  const g = window.__game;
  g.start();
  const w = g.world;
  eval(clear);
  for (const [x, y] of [[3,2],[4,2],[3,3],[4,3]]) w.grid[y][x] = A.TILE_GRASS;
  w.bushIds = A.buildBushIds(w.grid);
  const e1 = A.makeTank(951, 'enemy', 3 * A.TILE, 2 * A.TILE, 'normal', A.ENEMY_STATS.normal);
  w.enemies.push(e1);

  // 玩家远处：隐身、不可见、不提示
  w.player.x = 10 * A.TILE; w.player.y = 10 * A.TILE;
  const hiddenFar = A.isHiddenFrom(w, w.player, e1);
  const seeFar = A.canSee(w, w.player, e1);
  const eyeFar = A.nearHidden(w, w.player, e1);

  // 玩家进同一片草丛：可见
  w.player.x = 3 * A.TILE; w.player.y = 3 * A.TILE;
  const hiddenSame = A.isHiddenFrom(w, w.player, e1);

  // 玩家在 2 格内但草丛外：隐身 + 小眼睛提示
  w.player.x = 3 * A.TILE; w.player.y = 4 * A.TILE;
  const hiddenNear = A.isHiddenFrom(w, w.player, e1);
  const eyeNear = A.nearHidden(w, w.player, e1);
  window.__redraw();
  return { hiddenFar, seeFar, eyeFar, hiddenSame, hiddenNear, eyeNear };
}, clearGrid);
await canvas.screenshot({ path: 'shot-terrain-bush-eye.png' });

// ---- 场景 2：沼泽减速 + 岩浆伤害 ----
const hazard = await page.evaluate((clear) => {
  const A = window.__api;
  const g = window.__game;
  const w = g.world;
  eval(clear);
  for (const x of [5,6,7]) w.grid[5][x] = A.TILE_SWAMP;
  for (const x of [10,11]) w.grid[5][x] = A.TILE_LAVA;

  w.player.x = 6 * A.TILE; w.player.y = 5 * A.TILE;
  const swampMul = A.terrainSpeedMul(w, w.player);
  w.player.x = 8 * A.TILE;
  const normalMul = A.terrainSpeedMul(w, w.player);

  // 玩家站岩浆正下方 (10,6)，与 (10,5) 岩浆相邻
  w.player.x = 10 * A.TILE; w.player.y = 6 * A.TILE;
  w.lavaCd = 0;
  const hp0 = w.player.hp;
  A.updateTerrain(w, 1/60);
  const hp1 = w.player.hp;
  A.updateTerrain(w, 1/60);   // CD 内不掉第二次
  const hp2 = w.player.hp;
  window.__redraw();
  return { swampMul, normalMul, hp0, hp1, hp2, dmg: hp0 - hp1 };
}, clearGrid);
await canvas.screenshot({ path: 'shot-terrain-swamp-lava.png' });

// ---- 场景 3：木箱/岩石/桥/断桥 + 木箱破碎 ----
const crate = await page.evaluate((clear) => {
  const A = window.__api;
  const g = window.__game;
  const w = g.world;
  eval(clear);
  w.grid[7][5] = A.TILE_BRIDGE;         // 桥
  w.grid[7][6] = A.TILE_BRIDGE_BROKEN;  // 断桥
  w.grid[7][7] = A.TILE_CRATE;          // 木箱
  w.grid[7][9] = A.TILE_ROCK;           // 岩石
  w.crateHp[7][7] = A.CRATE_HP;
  w.player.x = 7 * A.TILE; w.player.y = 9 * A.TILE;
  w.player.hp = w.player.maxHp;
  window.__redraw();
  const mk = (id, x, y, dmg) => ({ id, x, y, dir: 2, speed: 0, team: 'player', ownerId: 1, alive: true, dmg });
  const hit1 = A.hitTile(w, mk(1, 7*A.TILE+6, 7*A.TILE+4, 30));
  const after1 = w.grid[7][7];
  const hit2 = A.hitTile(w, mk(2, 7*A.TILE+6, 7*A.TILE+4, 30));
  const after2 = w.grid[7][7];
  A.hitTile(w, mk(3, 9*A.TILE+6, 7*A.TILE+4, 999));
  const rock = w.grid[7][9];
  return { crateHp: A.CRATE_HP, hit1, after1, hit2, after2, rock,
    TILE_CRATE: A.TILE_CRATE, TILE_ROCK: A.TILE_ROCK, TILE_EMPTY: A.TILE_EMPTY };
}, clearGrid);
await canvas.screenshot({ path: 'shot-terrain-crate-broken.png' });

// 再截一张木箱完整状态（重绘前先恢复木箱）
await page.evaluate(() => {
  const A = window.__api;
  const w = window.__game.world;
  w.grid[7][7] = A.TILE_CRATE; w.crateHp[7][7] = A.CRATE_HP;
  window.__redraw();
});
await canvas.screenshot({ path: 'shot-terrain-crate.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const checks = {
  '敌人躲草丛：远处隐身且不可见': bush.hiddenFar === true && bush.seeFar === false,
  '远处隐藏敌人不画小眼睛': bush.eyeFar === false,
  '同片草丛互相可见': bush.hiddenSame === false,
  '2 格内隐藏敌人隐身且画小眼睛': bush.hiddenNear === true && bush.eyeNear === true,
  '沼泽移速 ×0.6 / 其他 ×1': Math.abs(hazard.swampMul - 0.6) < 1e-6 && hazard.normalMul === 1,
  '岩浆相邻掉 20 血且 1s CD 内不掉第二次': hazard.dmg === 20 && hazard.hp2 === hazard.hp1,
  '木箱 60 血两发 30 打掉 / 岩石打不动': crate.hit1 === true && crate.after1 === crate.TILE_CRATE
    && crate.hit2 === true && crate.after2 === crate.TILE_EMPTY && crate.rock === crate.TILE_ROCK,
  '无页面报错': errors.length === 0,
};
console.log('=== T-033b 手测 ===');
console.log(`  草丛: ${JSON.stringify(bush)}`);
console.log(`  沼泽/岩浆: ${JSON.stringify(hazard)}`);
console.log(`  木箱/岩石: ${JSON.stringify(crate)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-terrain-bush-eye.png / shot-terrain-swamp-lava.png / shot-terrain-crate.png / shot-terrain-crate-broken.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
