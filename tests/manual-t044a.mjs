/**
 * T-044a 手测：COASTAL GUN（第 4 关）/ RUIN MECH（第 16 关）实跑截图。
 * 真实调用 game.update() 让 BOSS AI / 预警圈 / 弹幕全执行，截 3 张图：
 *   1) COASTAL GUN 扇形 3 连发
 *   2) RUIN MECH 红圈预警（导弹 + 砸地）
 *   3) BOSS 血条（第 4 关顶部）
 * 用法：node tests/manual-t044a.mjs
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
import { addWarn } from './src/game/systems/boss';
import { TILE } from './src/game/rules';
const canvas = document.getElementById('c');
const renderer = new Renderer(canvas);
const idle = { moveDir: null, fire: false };
(window).__scenes = {};

// 场景 1：COASTAL GUN 扇形 3 连发 + 血条
{
  const g = new Game();
  g.startLevel(3, 'campaign');
  const w = g.world;
  const boss = w.enemies.find(e => e.id === w.bossId);
  w.enemies = [boss];
  w.bullets = [];
  boss.cd = 0;
  boss.aim = 0;
  g.update(1 / 60, idle);
  renderer.draw(g);
  (window).__scenes.coastal = {
    kind: boss.kind, hp: boss.hp, maxHp: boss.maxHp,
    bullets: w.bullets.filter(b => b.ownerId === boss.id).length,
    bossId: w.bossId,
  };
  (window).__drawCoastal = () => renderer.draw(g);
  (window).__drawCoastalHalf = () => { boss.hp = boss.maxHp * 0.5; renderer.draw(g); };
}

// 场景 2：RUIN MECH 红圈预警（导弹 + 砸地）
{
  const g = new Game();
  g.startLevel(15, 'campaign');
  const w = g.world;
  const boss = w.enemies.find(e => e.id === w.bossId);
  w.enemies = [boss];
  w.warns = [];
  boss.timerB = 0.01;
  boss.timerC = 0.01;
  g.update(1 / 60, idle);
  // 再补几个红圈让画面更明显（保持 real warn 机制）
  addWarn(w, boss.x - 40, boss.y + 20, 24, 1.5, 18);
  addWarn(w, boss.x + 30, boss.y - 30, 24, 1.5, 18);
  renderer.draw(g);
  (window).__scenes.ruin = {
    kind: boss.kind, hp: boss.hp, maxHp: boss.maxHp, warns: w.warns.length,
  };
  (window).__drawRuin = () => renderer.draw(g);
}
(window).__ready = true;
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t044a.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t044a-'));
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

// 图 1：COASTAL GUN 扇形 + 血条
await page.evaluate(() => window.__drawCoastal());
await canvas.screenshot({ path: 'shot-t044a-coastal-fan.png' });

// 图 2：RUIN MECH 预警圈
await page.evaluate(() => window.__drawRuin());
await canvas.screenshot({ path: 'shot-t044a-ruin-warns.png' });

// 图 3：BOSS 血条（半血，验证血条比例）—— COASTAL 场景
await page.evaluate(() => window.__drawCoastalHalf());
await canvas.screenshot({ path: 'shot-t044a-boss-bar.png' });

console.log(JSON.stringify({ scenes, errors }, null, 2));
await browser.close();
