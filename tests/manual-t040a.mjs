/**
 * T-040a 手测：新道具图标 / BUFF 计时 / 医疗包回血。
 * 用法：node tests/manual-t040a.mjs
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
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
import { applyPowerup, maybeDropPowerup, updatePowerups, HEAL_AMOUNT, MAX_PICKUPS, DROP_CHANCE, DROP_CHANCE_LOW_HP } from './src/game/systems/powerup';
import { TILE } from './src/game/rules';
let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => { if (__renderer) origDraw.call(__renderer, (window as any).__game); };
(window as any).__api = { applyPowerup, maybeDropPowerup, updatePowerups, HEAL_AMOUNT, MAX_PICKUPS, DROP_CHANCE, DROP_CHANCE_LOW_HP, TILE };
import('./src/main').then(() => {
  const g = (window as any).__game;
  if (g) { (window as any).__origUpdate = g.update.bind(g); g.update = () => {}; }
  (window as any).__ready = true;
});
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t040a.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t040a-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 980, height: 680 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await page.waitForTimeout(150);
await page.evaluate(() => {
  const g = window.__game;
  if (g && !window.__origUpdate) {
    window.__origUpdate = g.update.bind(g);
    g.update = () => {};
  }
});
const canvas = await page.$('#c');

// 1) 新道具图标：4 种新道具同屏（上限 2 由截图 2 之外单独断言）
const icons = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.start();
  g.phase = 'playing';
  const w = g.world;
  w.enemies.length = 0;
  w.spawnTimer = 999;
  w.powerups.length = 0;
  const px = w.player.x, py = w.player.y;
  const spots = [[px + 64, py - 32], [px + 96, py - 32], [px + 128, py - 32], [px + 160, py - 32]];
  const types = ['heal', 'scrap', 'power', 'rush'];
  types.forEach((type, i) => w.powerups.push({ id: 900 + i, type, x: spots[i][0], y: spots[i][1], ttl: 12 }));
  window.__redraw();
  return { types: w.powerups.map(p => p.type), ttl: w.powerups.map(p => p.ttl) };
});
await canvas.screenshot({ path: 'shot-t040a-icons.png' });

// 2) BUFF 计时：SHIELD / DOUBLE SHOT / POWER / RUSH 四行
const buffs = await page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  w.powerups.length = 0;
  w.player.shield = 6.4;
  w.doubleShot = 12.3;
  w.powerTimer = 8.7;
  w.rushTimer = 5.2;
  window.__redraw();
  return { shield: w.player.shield, doubleShot: w.doubleShot, power: w.powerTimer, rush: w.rushTimer };
});
await canvas.screenshot({ path: 'shot-t040a-buff-hud.png' });

// 3) 医疗包回血：残血 + 拾取 +30（封顶）
const heal = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  const w = g.world;
  w.player.shield = 0;
  w.doubleShot = 0;
  w.powerTimer = 0;
  w.rushTimer = 0;
  w.player.hp = 20;
  w.powerups.length = 0;
  w.powerups.push({ id: 950, type: 'heal', x: w.player.x, y: w.player.y, ttl: 12 });
  const before = w.player.hp;
  A.updatePowerups(w, 1 / 60);
  const after = w.player.hp;
  const picked = w.powerups.length === 0;
  window.__redraw();
  return { before, after, expected: 20 + A.HEAL_AMOUNT, picked, maxHp: w.player.maxHp };
});
await canvas.screenshot({ path: 'shot-t040a-heal.png' });

// 附加运行时断言：满血不刷 heal / 上限 2 / 残血掉率
const rules = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  const w = g.world;
  w.player.hp = w.player.maxHp;
  w.powerups.length = 0;
  w.rng.next = () => 0;
  for (let i = 0; i < 40; i++) A.maybeDropPowerup(w, 100, 100);
  const fullHp = w.powerups.map(p => p.type);
  const cap = w.powerups.length;

  w.powerups.length = 0;
  w.player.hp = 20;
  w.rng.next = () => 0;
  A.maybeDropPowerup(w, 100, 100);
  const lowHpDropped = w.powerups.length === 1;
  return { fullHp, cap, max: A.MAX_PICKUPS, lowHpDropped, drop: A.DROP_CHANCE, dropLow: A.DROP_CHANCE_LOW_HP };
});

console.log(JSON.stringify({ icons, buffs, heal, rules, errors }, null, 2));
await browser.close();
