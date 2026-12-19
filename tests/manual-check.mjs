/**
 * T-020/T-021 手测（引入真实 main.ts，测真实监听器）：
 * 1) 战斗中切后台 → 自动暂停（PAUSED 态截图）
 * 2) 出生点被敌占 → 复活不重叠、超时清占位
 * 用法：node tests/manual-check.mjs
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

// 入口：patch Renderer.draw 捕获真实 main.ts 创建的 game，再动态 import main.ts
const entry = `
import { Renderer } from './src/render/renderer';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, PLAYER_START, TILE } from './src/game/rules';
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  return origDraw.call(this, g);
};
(window as any).__makeTank = makeTank;
(window as any).__stats = ENEMY_STATS;
(window as any).__start = PLAYER_START;
(window as any).__TILE = TILE;
import('./src/main').then(() => { (window as any).__ready = true; });
`;

const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__manual.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-manual-'));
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
await page.waitForFunction(() => !!window.__game, { timeout: 10000 });

// === 手测 1：切后台自动暂停（真实监听器）===
// 先用真实按键 Enter 开始游戏
await page.keyboard.press('Enter');
await page.waitForTimeout(100);
const beforePhase = await page.evaluate(() => window.__game.phase);
// mock document.hidden=true 并触发真实 visibilitychange
await page.evaluate(() => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
});
await page.waitForTimeout(100);
const afterPhase = await page.evaluate(() => window.__game.phase);
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-paused.png' });

// === 手测 2：出生点占位复活 ===
const respawnResult = await page.evaluate(() => {
  const g = window.__game;
  const idle = { moveDir: null, fire: false };
  g.start();
  const w = g.world;
  const sx = window.__start.tx * window.__TILE;
  const sy = window.__start.ty * window.__TILE;
  const e = window.__makeTank(999, 'enemy', sx, sy, 'normal', window.__stats.normal);
  e.speed = 0; e.aiTimer = 999; e.cd = 999;
  w.enemies.push(e);
  w.player.alive = false;
  g.update(1 / 60, idle);
  for (let i = 0; i < 240; i++) g.update(1 / 60, idle);
  return {
    occupantCleared: e.alive === false,
    playerAlive: w.player.alive,
    playerAtSpawn: w.player.x === sx && w.player.y === sy,
  };
});

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

console.log('=== 手测 1：切后台自动暂停 ===');
console.log(`  切前 phase=${beforePhase} → 切后 phase=${afterPhase}`);
const p1 = beforePhase === 'playing' && afterPhase === 'paused';
console.log(`  ${p1 ? '✓ PASS' : '✗ FAIL'} （BGM 由 setBgm(false) 同步停）`);
console.log('=== 手测 2：出生点占位复活 ===');
console.log(`  占位敌人被清: ${respawnResult.occupantCleared ? '✓' : '✗'}  玩家复活: ${respawnResult.playerAlive ? '✓' : '✗'}  回到出生点: ${respawnResult.playerAtSpawn ? '✓' : '✗'}`);
const p2 = respawnResult.occupantCleared && respawnResult.playerAlive && respawnResult.playerAtSpawn;
if (errors.length) { console.log('页面报错:', errors.join(' | ')); process.exit(1); }
console.log(p1 && p2 ? '\n✅ 两条手测全部通过，截图 → shot-paused.png' : '\n❌ 手测有失败项');
process.exit(p1 && p2 ? 0 : 1);
