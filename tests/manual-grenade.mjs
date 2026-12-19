/**
 * 手测 T-024 手雷半径：玩家附近放 1 个敌人、远处放 1 个敌人，
 * 触发手雷后渲染战场截图，并输出近敌死/远敌活的断言结果。
 * 用法：node tests/manual-grenade.mjs <输出png>
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const outPng = process.argv[2] || 'shot-grenade.png';

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

const entry = `
import { Game } from './src/game/game';
import { Renderer } from './src/render/renderer';
import { makeTank } from './src/game/entities';
import { applyPowerup, GRENADE_RADIUS } from './src/game/systems/powerup';
import { ENEMY_STATS, TILE } from './src/game/rules';

const canvas = document.getElementById('c');
const game = new Game();
game.start();
const w = game.world;
const px = w.player.x, py = w.player.y;

// 近敌：紧挨玩家（半径内）；远敌：正上方 8 格外（半径外）
const near = makeTank(601, 'enemy', px + 2 * TILE, py, 'normal', ENEMY_STATS.normal);
const far  = makeTank(602, 'enemy', px, py - 8 * TILE, 'fast', ENEMY_STATS.fast);
near.speed = 0; far.speed = 0;
w.enemies.length = 0;
w.enemies.push(near, far);

// 触发手雷（道具位于玩家身上，会被拾取）
applyPowerup(w, { id: 9, type: 'grenade', x: px, y: py, ttl: 12 });

window.__result = {
  radius: GRENADE_RADIUS,
  nearAlive: near.alive,
  farAlive: far.alive,
  nearPos: [near.x, near.y],
  farPos: [far.x, far.y],
  playerPos: [px, py],
  shake: w.shake,
};

game.phase = 'playing';
const renderer = new Renderer(canvas);
renderer.draw(game);
window.__ready = true;
`;

const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__grenade.ts', loader: 'ts' },
  bundle: true,
  format: 'iife',
  write: false,
  platform: 'browser',
  target: 'es2020',
  logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-grenade-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 640, height: 560 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('file://' + htmlPath.replace(/\\/g, '/'));
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
const r = await page.evaluate(() => window.__result);
const canvas = await page.$('#c');
await canvas.screenshot({ path: outPng });
await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

if (errors.length) { console.error('页面报错:', errors.join(' | ')); process.exit(1); }
console.log('=== 手雷半径手测 ===');
console.log('  半径:', r.radius, 'px (5格)');
console.log('  玩家位置:', r.playerPos.join(','));
console.log('  近敌位置:', r.nearPos.join(','), '→ alive =', r.nearAlive);
console.log('  远敌位置:', r.farPos.join(','), '→ alive =', r.farAlive);
console.log('  震屏 shake =', r.shake);
const pass = r.nearAlive === false && r.farAlive === true && r.shake >= 5;
console.log(pass ? '  ✅ PASS：近敌炸掉、远敌存活、有震屏' : '  ❌ FAIL：断言不符');
console.log('  截图 →', outPng);
process.exit(pass ? 0 : 1);
