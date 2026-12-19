/**
 * T-044b 手测：BOG CROC（第 8 关）/ DUNE WORM（第 12 关）/ MAGMA COLOSSUS（第 20 关）实跑截图。
 * 真实调用 game.update() 让 BOSS AI 全执行，截 3 张图：
 *   1) CROC 潜行（只剩涟漪，坦克本体不可见）+ 血条
 *   2) WORM 钻出 8 向震地波
 *   3) COLOSSUS 护甲条 + 陨石红圈 + 扇形喷火弹
 * 用法：node tests/manual-t044b.mjs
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
import { updateEnemy } from './src/game/systems/ai';
import { updateBullets } from './src/game/systems/combat';
const canvas = document.getElementById('c');
const renderer = new Renderer(canvas);
const idle = { moveDir: null, fire: false };
(window).__scenes = {};

// 场景 1：BOG CROC 潜行（hidden=true → 只剩涟漪）
{
  const g = new Game();
  g.startLevel(7, 'campaign');
  const w = g.world;
  const boss = w.enemies.find(e => e.id === w.bossId);
  w.enemies = [boss];
  boss.hidden = true;
  boss.timerB = 1.2; boss.timerC = 1;
  renderer.draw(g);
  (window).__scenes.croc = { kind: boss.kind, hp: boss.hp, hidden: boss.hidden };
  (window).__drawCroc = () => renderer.draw(g);
}

// 场景 2：DUNE WORM 钻出 → 8 向震地波
{
  const g = new Game();
  g.startLevel(11, 'campaign');
  const w = g.world;
  const boss = w.enemies.find(e => e.id === w.bossId);
  w.enemies = [boss];
  w.bullets = [];
  w.player.x = boss.x;
  w.player.y = boss.y - 8;
  const hp0 = w.player.hp;
  boss.timerB = 0.01; boss.timerC = 0;
  updateEnemy(w, boss, 1 / 60);
  // 让震地波飞散几帧，视觉上呈 8 向放射（真实 updateBullets，无人为放大）
  for (let i = 0; i < 14; i++) updateBullets(w, 1 / 60);
  renderer.draw(g);
  (window).__scenes.worm = {
    kind: boss.kind, hp: boss.hp, shockwaves: w.bullets.filter(b => b.ownerId === boss.id).length,
    playerDmg: hp0 - w.player.hp, hidden: boss.hidden,
  };
  (window).__drawWorm = () => renderer.draw(g);
}

// 场景 3：MAGMA COLOSSUS 护甲 + 陨石红圈 + 扇形喷火
{
  const g = new Game();
  g.startLevel(19, 'campaign');
  const w = g.world;
  const boss = w.enemies.find(e => e.id === w.bossId);
  w.enemies = [boss];
  w.warns = []; w.bullets = [];
  // 把玩家放到 BOSS 附近，让陨石落点落在可见视口内
  w.player.x = boss.x + 40; w.player.y = boss.y + 40;
  boss.timerB = 0.01; boss.timerC = 0.01; boss.aiTimer = 0;
  updateEnemy(w, boss, 1 / 60);
  boss.armor = 100; // 半甲，便于看出护甲灰条
  renderer.draw(g);
  (window).__scenes.colossus = {
    kind: boss.kind, hp: boss.hp, armor: boss.armor, armorMax: boss.armorMax,
    warns: w.warns.length, flames: w.bullets.filter(b => b.ownerId === boss.id).length,
    pause: boss.aiTimer,
  };
  (window).__drawColossus = () => renderer.draw(g);
}
(window).__ready = true;
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t044b.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t044b-'));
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
await page.waitForFunction(() => window.__ready === true, { timeout: 15000 });
await page.waitForTimeout(120);
const scenes = await page.evaluate(() => window.__scenes);
const canvas = await page.$('#c');

await page.evaluate(() => window.__drawCroc());
await canvas.screenshot({ path: 'shot-t044b-croc-hidden.png' });

await page.evaluate(() => window.__drawWorm());
await canvas.screenshot({ path: 'shot-t044b-worm-shock.png' });

await page.evaluate(() => window.__drawColossus());
await canvas.screenshot({ path: 'shot-t044b-colossus-armor.png' });

console.log(JSON.stringify({ scenes, errors }, null, 2));
await browser.close();
