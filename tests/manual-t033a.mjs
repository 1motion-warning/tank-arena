/**
 * T-033a 手测：战斗 / 菜单 / 角色选择 / 结算（960×640，21×15 战场）
 * 用法：node tests/manual-t033a.mjs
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
import { ENEMY_STATS, TILE, BASE_TILE, COLS, ROWS } from './src/game/rules';

const texts: string[] = [];
const origFillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function(t: any, ...rest: any[]) {
  texts.push(String(t));
  return origFillText.call(this, t, ...rest);
};
(window as any).__texts = texts;

let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => {
  texts.length = 0;
  if (__renderer) origDraw.call(__renderer, (window as any).__game);
};
(window as any).__api = { Game, makeTank, ENEMY_STATS, TILE, BASE_TILE, COLS, ROWS };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t033a.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t033a-'));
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
  window.__origUpdate = window.__game.update.bind(window.__game);
  window.__game.update = () => {};
});
const canvas = await page.$('#c');

// ---- 1) 战斗：960×640，21×15 战场，基地底部中央 ----
const battle = await page.evaluate(() => {
  const g = window.__game;
  g.start();
  const w = g.world;
  w.spawnTimer = 999;
  w.enemies.length = 0;
  const { makeTank, ENEMY_STATS, TILE, BASE_TILE, COLS, ROWS } = window.__api;
  w.enemies.push(makeTank(910, 'enemy', 3 * TILE, 2 * TILE, 'normal', ENEMY_STATS.normal));
  w.enemies.push(makeTank(911, 'enemy', 15 * TILE, 3 * TILE, 'heavy', ENEMY_STATS.heavy));
  w.enemies.push(makeTank(912, 'enemy', 9 * TILE, 6 * TILE, 'fast', ENEMY_STATS.fast));
  window.__redraw();
  const texts = window.__texts.slice();
  return {
    cols: COLS, rows: ROWS,
    gridW: w.grid[0].length, gridH: w.grid.length,
    base: BASE_TILE,
    player: { x: w.player.x, y: w.player.y },
    hasStage: texts.includes('STAGE 1/6'),
  };
});
await canvas.screenshot({ path: 'shot-map-battle.png' });

// ---- 2) 菜单：居中 960 宽 ----
const menu = await page.evaluate(() => {
  const g = window.__game;
  g.phase = 'menu';
  window.__redraw();
  const texts = window.__texts.slice();
  return { hasTitle: texts.includes('TANK ARENA'), hasStart: texts.some(t => t.includes('START')), hasBest: texts.some(t => t.includes('BEST')) };
});
await canvas.screenshot({ path: 'shot-map-menu.png' });

// ---- 3) 角色选择：3×2 卡片居中 ----
const roleSelect = await page.evaluate(() => {
  const g = window.__game;
  g.openRoleSelect();
  window.__redraw();
  const texts = window.__texts.slice();
  const names = ['GALE', 'BASTION', 'THE EYE', 'ZEUS', 'SAPPER', 'FROZE'];
  return { phase: g.phase, allNames: names.every(n => texts.includes(n)), hasTitle: texts.includes('SELECT ROLE') };
});
await canvas.screenshot({ path: 'shot-map-role-select.png' });

// ---- 4) 结算：居中卡片 ----
const over = await page.evaluate(() => {
  const g = window.__game;
  g.confirmRole();            // 退出角色选择回菜单
  g.start();
  g.score = 1234;
  g.kills.normal = 3; g.kills.fast = 2;
  g.phase = 'gameOver';
  window.__redraw();
  const texts = window.__texts.slice();
  return { hasGameOver: texts.includes('GAME OVER'), hasScore: texts.includes('01234'), hasKills: texts.some(t => t.startsWith('N3 F2')) };
});
await canvas.screenshot({ path: 'shot-map-gameover.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const checks = {
  '画布 960×640 / 网格 21×15': battle.cols === 21 && battle.rows === 15 && battle.gridW === 21 && battle.gridH === 15,
  '基地在 (10,14) 底部中央': battle.base.tx === 10 && battle.base.ty === 14,
  '玩家起点 (8,14)': battle.player.x === 8 * 16 && battle.player.y === 14 * 16,
  '计分板 STAGE 1/6 上屏': battle.hasStage,
  '菜单标题/开始/ BEST 上屏': menu.hasTitle && menu.hasStart && menu.hasBest,
  '角色选择窗 6 张卡齐全': roleSelect.phase === 'roleSelect' && roleSelect.allNames && roleSelect.hasTitle,
  '结算卡片 GAME OVER / 分数 / 击杀上屏': over.hasGameOver && over.hasScore && over.hasKills,
  '无页面报错': errors.length === 0,
};
console.log('=== T-033a 手测 ===');
console.log(`  战斗: ${JSON.stringify(battle)}`);
console.log(`  菜单: ${JSON.stringify(menu)}`);
console.log(`  角色选择: ${JSON.stringify(roleSelect)}`);
console.log(`  结算: ${JSON.stringify(over)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-map-battle.png / shot-map-menu.png / shot-map-role-select.png / shot-map-gameover.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
