/**
 * T-041 手测：HP 护盾环 / 狙击穿甲弹 / UPGRADE 8 行。
 * 用法：node tests/manual-t041.mjs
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
import { useSkill } from './src/game/systems/skills';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, tankStats, SHIELD_LV_MAX, DOUBLE_LV_MAX, shieldPickupTime, doubleShotTime } from './src/game/rules';
import { freshMeta, getShieldLv, shieldUpgradeCost, getDoubleLv, doubleUpgradeCost } from './src/core/save';
import { hitTank } from './src/game/systems/combat';
let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => { if (__renderer) origDraw.call(__renderer, (window as any).__game); };
(window as any).__api = { useSkill, makeTank, ENEMY_STATS, tankStats, SHIELD_LV_MAX, DOUBLE_LV_MAX, shieldPickupTime, doubleShotTime, freshMeta, getShieldLv, shieldUpgradeCost, getDoubleLv, doubleUpgradeCost, hitTank };
import('./src/main').then(() => {
  const g = (window as any).__game;
  if (g) { (window as any).__origUpdate = g.update.bind(g); g.update = () => {}; }
  (window as any).__ready = true;
});
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t041.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t041-'));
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

// 1) HP 护盾：BASTION 按 R 触发技能，蓝色实线护盾环 + BUFF 行
const shield = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.role = 'bastion';
  g.start();
  g.phase = 'playing';
  const w = g.world;
  w.enemies.length = 0;
  w.spawnTimer = 999;
  w.powerups.length = 0;
  w.skillId = 'shield';
  w.role = 'bastion';
  w.skillCd = 0;
  A.useSkill(w);
  w.doubleShot = 3.5;
  w.powerTimer = 7.2;
  w.rushTimer = 4.1;
  window.__redraw();
  return { shieldHp: w.player.shieldHp, shieldMax: w.player.shieldMax, shieldT: w.player.shieldT,
           shieldInvincible: w.player.shield, doubleShot: w.doubleShot, power: w.powerTimer, rush: w.rushTimer };
});
await canvas.screenshot({ path: 'shot-t041-hp-shield.png' });

// 2) 狙击穿甲：sniper 敌人（血 40 / 速 20 / 上限 40）+ 穿甲弹打护盾，本体掉血、护盾不减
const sniper = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  const w = g.world;
  w.player.shieldHp = 30; w.player.shieldMax = 30; w.player.shieldT = 2;
  w.player.hp = 100;
  const s = A.tankStats('sniper', 1);
  const e = A.makeTank(960, 'enemy', w.player.x + 96, w.player.y, 'sniper', A.ENEMY_STATS.sniper);
  w.enemies.push(e);
  // 模拟穿甲弹命中：直接构造 hitIds + pierce
  const b = { id: 961, x: w.player.x + 4, y: w.player.y + 4, dir: 0, speed: 0,
              team: 'enemy', ownerId: e.id, alive: true, dmg: 10, pierce: 1, hitIds: [] };
  const hpBefore = w.player.hp, shBefore = w.player.shieldHp;
  const hit = A.hitTank(w, b);
  window.__redraw();
  return { stats: s, hpBefore, shBefore, hpAfter: w.player.hp, shAfter: w.player.shieldHp, hit };
});
await canvas.screenshot({ path: 'shot-t041-sniper-ap.png' });

// 3) UPGRADE 8 行：6 角色 + SHIELD + DOUBLE
const upgrade = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.phase = 'upgrade';
  g.upgradeCursor = 6;
  window.__redraw();
  const m = A.freshMeta();
  return { phase: g.phase, cursor: g.upgradeCursor, rows: 8,
           shieldLv: A.getShieldLv(m), shieldCost: A.shieldUpgradeCost(m),
           doubleLv: A.getDoubleLv(m), doubleCost: A.doubleUpgradeCost(m),
           shieldTime: A.shieldPickupTime(1), doubleTime: A.doubleShotTime(1) };
});
await canvas.screenshot({ path: 'shot-t041-upgrade-8.png' });

console.log(JSON.stringify({ shield, sniper, upgrade, errors }, null, 2));
await browser.close();
