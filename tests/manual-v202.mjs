/**
 * v2.0.2 手测：玩家炮口跟随移动方向、鼠标不影响、P2 同向、敌方炮台慢转、技能不受影响。
 * 用法：node tests/manual-v202.mjs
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
import { ENEMY_STATS } from './src/game/rules';
import { autoAim, turnToward } from './src/game/systems/aim';
import { fire } from './src/game/systems/combat';
let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => { if (__renderer) origDraw.call(__renderer, (window as any).__game); };
(window as any).__api = { Game, makeTank, ENEMY_STATS, autoAim, turnToward, fire };
import('./src/main').then(() => {
  const g = (window as any).__game;
  if (g) { (window as any).__origUpdate = g.update.bind(g); g.update = () => {}; }
  (window as any).__ready = true;
});
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__v202.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-v202-'));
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

// P1：移动即转向；鼠标指针不改变朝向；开火沿朝向；松手保持
const p1 = await page.evaluate(() => {
  const g = window.__game;
  g.start();
  g.phase = 'playing';
  const w = g.world;
  w.enemies.length = 0;
  w.spawnTimer = 999;
  w.player.aim = 0;
  w.player.cd = 0;
  window.__origUpdate(1 / 60, { moveDir: 1, fire: false, pointer: { x: 900, y: 100 } });
  const afterMove = { dir: w.player.dir, aim: w.player.aim };
  const A = window.__api;
  w.player.cd = 0;
  A.fire(w, w.player);
  const bulletAngle = w.bullets.length ? w.bullets[w.bullets.length - 1].angle : null;
  w.player.shield = 2;
  window.__redraw();
  const afterMouse = { dir: w.player.dir, aim: w.player.aim };
  window.__origUpdate(1 / 60, { moveDir: null, fire: false, pointer: { x: 100, y: 100 } });
  const stopped = { dir: w.player.dir, aim: w.player.aim };
  return { afterMove, afterMouse, bulletAngle, stopped };
});
await canvas.screenshot({ path: 'shot-v202-p1-barrel.png' });

// P2：COOP 同向移动，炮口与 P1 一致
const p2 = await page.evaluate(() => {
  const g = window.__game;
  g.startCoop();
  g.phase = 'playing';
  const w = g.world;
  w.enemies.length = 0;
  w.spawnTimer = 999;
  w.player.aim = 0;
  w.player2.aim = 0;
  const idle = { moveDir: null, fire: false };
  window.__origUpdate(1 / 60, { moveDir: 1, fire: false }, { moveDir: 1, fire: false });
  const r = { p1dir: w.player.dir, p1aim: w.player.aim, p2dir: w.player2.dir, p2aim: w.player2.aim };
  w.player.cd = 0;
  w.player2.cd = 0;
  window.__origUpdate(1 / 60, { moveDir: 1, fire: true }, { moveDir: 1, fire: true });
  r.bulletAngle = w.bullets.length ? w.bullets[w.bullets.length - 1].angle : null;
  w.player2.shield = 2;
  window.__redraw();
  return r;
});
await canvas.screenshot({ path: 'shot-v202-p2-same-dir.png' });

// 敌方炮台：360° 慢转 + 对准开火（保留）
const turret = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.start();
  g.phase = 'playing';
  const w = g.world;
  w.enemies.length = 0;
  w.spawnTimer = 999;
  w.bullets.length = 0;
  const e = A.makeTank(905, 'enemy', w.player.x + 96, w.player.y, 'turret', A.ENEMY_STATS.turret);
  e.aim = 0;
  w.enemies.push(e);
  const idle = { moveDir: null, fire: false };
  const hp0 = w.player.hp;
  window.__origUpdate(1 / 60, idle);
  const after1 = e.aim;
  for (let i = 0; i < 240; i++) window.__origUpdate(1 / 60, idle);
  return { after1, after2: e.aim, alive: e.alive, bullets: w.bullets.length, hp0, hp1: w.player.hp, cd: e.cd,
    turnToward: typeof A.turnToward, autoAim: typeof A.autoAim };
});

// 技能不受影响
const skill = await page.evaluate(() => {
  const g = window.__game;
  g.start();
  g.phase = 'playing';
  const idle = { moveDir: null, fire: false };
  g.requestSkill();
  window.__origUpdate(1 / 60, idle);
  return { skillId: g.world.skillId, cd: g.world.skillCd, aim: g.world.player.aim };
});

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

console.log('P1  ' + JSON.stringify(p1));
console.log('P2  ' + JSON.stringify(p2));
console.log('炮台 ' + JSON.stringify(turret));
console.log('技能 ' + JSON.stringify(skill));
console.log('页面报错：' + (errors.length ? errors.join(' | ') : '无'));
if (errors.length) process.exit(1);
