/**
 * v2.0.1 手测：六角色坦克造型 + UPGRADE 8 级屏。
 * 用法：node tests/manual-v201.mjs
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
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
let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => { if (__renderer) origDraw.call(__renderer, (window as any).__game); };
(window as any).__api = { Game };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__v201.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-v201-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 980, height: 680 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await page.evaluate(() => { window.__origUpdate = window.__game.update; window.__game.update = () => {}; });
const canvas = await page.$('#c');

const roles = [
  ['gale', 'GALE'],
  ['bastion', 'BASTION'],
  ['eye', 'THE EYE'],
  ['zeus', 'ZEUS'],
  ['sapper', 'SAPPER'],
  ['froze', 'FROZE'],
];
for (const [role, label] of roles) {
  const info = await page.evaluate((r) => {
    const g = window.__game;
    g.role = r;
    g.start();
    window.__redraw();
    return { role: g.world.player.role, phase: g.phase };
  }, role);
  if (info.role !== role) errors.push(`role mismatch: ${label} -> ${info.role}`);
  await canvas.screenshot({ path: `shot-role-${role}.png` });
}

// UPGRADE：GALE 留 Lv7 显示 18000 花费，其余 Lv8 MAX
const upgrade = await page.evaluate(() => {
  const g = window.__game;
  const ids = ['gale', 'bastion', 'eye', 'zeus', 'sapper', 'froze'];
  for (const id of ids) g.meta.skillLv[id] = 8;
  g.meta.skillLv.gale = 7;
  g.meta.medal = 5000;
  g.upgradeCursor = 0;
  g.phase = 'upgrade';
  window.__redraw();
  return { medal: g.meta.medal, gale: g.meta.skillLv.gale, bastion: g.meta.skillLv.bastion };
});
await canvas.screenshot({ path: 'shot-upgrade-lv8.png' });

// 回归：敌人轮廓、护盾虚线环、半血条、名字、炮塔 360° 瞄准
const regression = await page.evaluate(() => {
  const g = window.__game;
  g.role = 'gale';
  g.start();
  const idle = { moveDir: null, fire: false, pointer: null };
  for (let i = 0; i < 360; i++) window.__origUpdate.call(g, 1 / 60, idle, null);
  const w = g.world;
  w.player.hp = Math.round(w.player.maxHp * 0.5);
  w.player.shield = 2;
  w.player.aim = 0.7;
  g.phase = 'playing';
  window.__redraw();
  return { enemies: w.enemies.filter(e => e.alive).length, hp: w.player.hp, shield: w.player.shield, aim: w.player.aim };
});
await canvas.screenshot({ path: 'shot-v201-regression.png' });

// 六角色放大对照（裁切 P1 出生点附近 100×100，放大 3 倍）
const cells = roles.map(([role, label]) => {
  const b64 = readFileSync(`shot-role-${role}.png`).toString('base64');
  return `<figure style="margin:0">
    <div style="width:150px;height:150px;overflow:hidden;background:#fbfbf8;position:relative;border:1px solid #111">
      <img src="data:image/png;base64,${b64}" style="position:absolute;left:-813px;top:-1461px;width:960px;height:640px;transform:scale(3);transform-origin:top left">
    </div>
    <figcaption style="font:14px monospace;text-align:center;padding:4px">${label}</figcaption>
  </figure>`;
}).join('');
const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(3,170px);gap:8px;padding:8px}
</style></head><body>${cells}</body></html>`;
const gridPath = resolve(tmpDir, 'grid.html');
writeFileSync(gridPath, gridHtml, 'utf-8');
const gridPage = await browser.newPage({ viewport: { width: 550, height: 400 }, deviceScaleFactor: 1 });
await gridPage.goto('file://' + gridPath.replace(/\\/g, '/'));
await gridPage.waitForTimeout(200);
await gridPage.screenshot({ path: 'shot-role-lineup.png', fullPage: true });
await gridPage.close();

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });
console.log('v2.0.1 截图 → shot-role-{gale,bastion,eye,zeus,sapper,froze}.png / shot-role-lineup.png / shot-upgrade-lv8.png / shot-v201-regression.png');
console.log(`UPGRADE: medal=${upgrade.medal} gale=Lv${upgrade.gale} bastion=Lv${upgrade.bastion}`);
console.log(`回归: enemies=${regression.enemies} hp=${regression.hp} shield=${regression.shield} aim=${regression.aim}`);
console.log('页面报错：' + (errors.length ? errors.join(' | ') : '无'));
if (errors.length) process.exit(1);
