/**
 * T-030a 手测：无尽速度倍率 / 计分板 HP·LV / 换关保留等级并回满血
 * 用法：node tests/manual-t030a.mjs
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
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, tankStats } from './src/game/rules';
import { hitTank } from './src/game/systems/combat';
import { spawnEnemy } from './src/game/systems/spawner';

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
(window as any).__api = { makeTank, ENEMY_STATS, tankStats, hitTank, spawnEnemy };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t030a.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t030a-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 640, height: 700 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
await page.keyboard.press('Enter');
await page.waitForTimeout(120);
await page.evaluate(() => { window.__game.update = () => {}; });

// ---- 1) 无尽速度倍率 ----
const speedState = await page.evaluate(() => {
  const g = window.__game;
  const { tankStats, spawnEnemy } = window.__api;
  g.configure({ mode: 'endless', seed: 12345 });
  g.start();
  const w1 = g.world;
  const mul1 = w1.enemySpeedMul;
  // 直接进入无尽第 2 轮（i = 6 = 6 关一轮）
  g.loadLevel(6);
  const w2 = g.world;
  const kind = w2.level.enemyQueue[0];
  const baseSpeed = tankStats(kind, w2.enemyLevel).speed;
  const spawned = spawnEnemy(w2);
  const enemySpeed = w2.enemies[0]?.speed ?? null;
  return { mul1, mul2: w2.enemySpeedMul, spawned, baseSpeed, enemySpeed, expected: baseSpeed * 1.15 };
});

// ---- 2) 换关保留等级并回满血 + 3) 计分板文本 ----
const levelState = await page.evaluate(() => {
  const g = window.__game;
  const { makeTank, ENEMY_STATS, hitTank } = window.__api;
  g.configure({ mode: 'campaign' });
  g.start();
  const w = g.world;
  // 250 + 击杀 normal 100 分 = 350 → Lv.2 / maxHp 105
  g.score = 250;
  w.enemies.push(makeTank(990, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal));
  hitTank(w, { id: 2999, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 });
  const before = { level: w.player.level, maxHp: w.player.maxHp, hp: w.player.hp };
  // 玩家受伤后换关
  w.player.hp = 30;
  g.loadLevel(1);
  const w2 = g.world;
  const after = { level: w2.player.level, maxHp: w2.player.maxHp, hp: w2.player.hp };
  window.__redraw();
  const texts = window.__texts.slice();
  return { before, after, score: g.score, texts };
});
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-scoreboard-hp-lv.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const hpText = levelState.texts.find((t) => t.startsWith('HP '));
const lvText = levelState.texts.find((t) => t.startsWith('LV '));
const checks = {
  '无尽第1轮倍率=1': speedState.mul1 === 1,
  '无尽第2轮倍率=1.15': Math.abs(speedState.mul2 - 1.15) < 1e-9,
  'spawner 敌人速度=基准×1.15': speedState.spawned && Math.abs(speedState.enemySpeed - speedState.expected) < 1e-6,
  '350分升Lv2/maxHp105': levelState.before.level === 2 && levelState.before.maxHp === 105,
  '换关等级保留且回满血': levelState.after.level === 2 && levelState.after.maxHp === 105 && levelState.after.hp === 105,
  '计分板显示 HP 105/105': hpText === 'HP 105/105',
  '计分板显示 LV 2 · LIVES x3': !!lvText && lvText.includes('LV 2') && lvText.includes('LIVES x3'),
  '无页面报错': errors.length === 0,
};
console.log('=== T-030a 修复手测 ===');
console.log(`  速度=${JSON.stringify(speedState)}`);
console.log(`  等级=${JSON.stringify(levelState.before)} → 换关 ${JSON.stringify(levelState.after)}`);
console.log(`  计分板文本: HP="${hpText}" LV="${lvText}"`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-scoreboard-hp-lv.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
