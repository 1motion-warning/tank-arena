/**
 * T-030 手测：血量 / 伤害 / 等级
 * 验证：血条渲染、重甲 5 发、升级属性、自爆兵不再秒杀、无页面报错
 * 用法：node tests/manual-combat.mjs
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
import { damageTank, hitTank } from './src/game/systems/combat';
import { updateEnemy } from './src/game/systems/ai';
const origDraw = Renderer.prototype.draw;
let __renderer: any = null;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => __renderer && origDraw.call(__renderer, (window as any).__game);
(window as any).__api = { makeTank, ENEMY_STATS, tankStats, damageTank, hitTank, updateEnemy };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__combat.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-combat-'));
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
// 冻结主循环，画面稳定便于截图
await page.evaluate(() => { window.__game.update = () => {}; });

// ---- 血条截图：玩家 70/100、重甲 60/120、快速 20/40 ----
const hpState = await page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  const { makeTank, ENEMY_STATS } = window.__api;
  w.enemies.length = 0;
  w.bullets.length = 0;
  w.powerups.length = 0;
  w.player.x = 4 * 16;
  w.player.y = 8 * 16;
  w.player.hp = 70;
  w.player.shield = 0;
  w.player.alive = true;
  const heavy = makeTank(910, 'enemy', 8 * 16, 6 * 16, 'heavy', ENEMY_STATS.heavy);
  heavy.hp = 60;
  heavy.aiTimer = 999;
  heavy.cd = 999;
  const fast = makeTank(911, 'enemy', 10 * 16, 9 * 16, 'fast', ENEMY_STATS.fast);
  fast.hp = 20;
  fast.aiTimer = 999;
  fast.cd = 999;
  w.enemies.push(heavy, fast);
  window.__redraw();
  return { playerHp: w.player.hp, playerMax: w.player.maxHp, heavyHp: heavy.hp, fastHp: fast.hp };
});
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-combat-hp.png' });

// ---- 重甲 5 发（25 伤 × 5 = 120）----
const shots = await page.evaluate(() => {
  const { makeTank, ENEMY_STATS, hitTank } = window.__api;
  const w = window.__game.world;
  const e = makeTank(920, 'enemy', 0, 0, 'heavy', ENEMY_STATS.heavy);
  w.enemies.push(e);
  let n = 0;
  while (e.alive && n < 20) {
    hitTank(w, { id: 2000 + n, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 25 });
    n++;
  }
  return n;
});

// ---- 升级：250 + 100 = 350 → Lv.2，maxHp 105 ----
const levelState = await page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  const { makeTank, ENEMY_STATS, hitTank } = window.__api;
  g.score = 250;
  w.enemies.push(makeTank(930, 'enemy', 0, 0, 'normal', ENEMY_STATS.normal));
  hitTank(w, { id: 2099, x: 4, y: 4, dir: 1, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 });
  const p = w.player;
  window.__redraw();
  return { score: g.score, level: p.level, maxHp: p.maxHp, hp: p.hp, dmg: p.dmg, speed: p.speed, fireRate: p.fireRate };
});
await canvas.screenshot({ path: 'shot-combat-level.png' });

// ---- 自爆兵：30 伤不秒杀 100 血玩家 ----
const bomberState = await page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  const { makeTank, ENEMY_STATS, updateEnemy } = window.__api;
  const p = w.player;
  p.hp = 100;
  p.alive = true;
  p.shield = 0;
  const b = makeTank(940, 'enemy', p.x, p.y, 'bomber', ENEMY_STATS.bomber);
  b.aiTimer = 999;
  w.enemies.push(b);
  updateEnemy(w, b, 1 / 60);
  return { playerHp: p.hp, playerAlive: p.alive, bomberAlive: b.alive };
});

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const checks = {
  '玩家/敌人血量按新模型设置': hpState.playerHp === 70 && hpState.playerMax === 100 && hpState.heavyHp === 60 && hpState.fastHp === 20,
  '重甲 120 血需 5 发 25 伤': shots === 5,
  '350 分升 2 级且 maxHp=105': levelState.score === 350 && levelState.level === 2 && levelState.maxHp === 105,
  '升级同步伤害/速度/射速': levelState.dmg === 27 && Math.abs(levelState.speed - 71.05) < 0.01 && levelState.fireRate < 0.35,
  '自爆兵 30 伤不秒杀玩家': bomberState.playerHp === 70 && bomberState.playerAlive && !bomberState.bomberAlive,
  '无页面报错': errors.length === 0,
};
console.log('=== T-030 战斗 2.0 手测 ===');
console.log(`  血量=${JSON.stringify(hpState)} 重甲发数=${shots}`);
console.log(`  升级=${JSON.stringify(levelState)} 自爆兵=${JSON.stringify(bomberState)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-combat-hp.png / shot-combat-level.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
