/**
 * T-032 手测：鼠标瞄准 / 炮台慢转 / 手机摇杆+FIRE
 * 用法：node tests/manual-t032.mjs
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
import { ENEMY_STATS, TILE } from './src/game/rules';
import { touchUi } from './src/core/input';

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
(window as any).__api = { Game, makeTank, ENEMY_STATS, TILE, touchUi };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t032.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t032-'));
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
await page.waitForTimeout(150);
await page.evaluate(() => {
  window.__origUpdate = window.__game.update.bind(window.__game);
  window.__game.update = () => {};
});
const canvas = await page.$('#c');

// ---- 1) 鼠标瞄准：炮塔跟随指针 360°（限速） ----
const mouseAim = await page.evaluate(() => {
  const g = window.__game;
  g.start();
  const w = g.world;
  w.spawnTimer = 999;
  w.enemies.length = 0;
  const p = w.player;
  const startAim = p.aim;
  // 指针置于玩家右侧远处 → 目标角约 0
  const pointer = { x: p.x + 8 + 240, y: p.y + 8 };
  for (let i = 0; i < 40; i++) window.__origUpdate(1 / 60, { moveDir: null, fire: false, pointer });
  const endAim = p.aim;
  window.__redraw();
  return { startAim, endAim };
});
await canvas.screenshot({ path: 'shot-mouse-aim.png' });

// ---- 2) 炮台慢转：TURRET 炮塔缓慢转向玩家（限速 1.2 rad/s） ----
const turretAim = await page.evaluate(() => {
  const g = window.__game;
  g.start();
  const w = g.world;
  w.spawnTimer = 999;
  w.enemies.length = 0;
  const t = window.__api.makeTank(950, 'enemy', 6 * window.__api.TILE, 5 * window.__api.TILE, 'turret', window.__api.ENEMY_STATS.turret);
  t.aim = 0; // 初始朝右，玩家在下方偏左 → 需缓慢向下转
  w.enemies.push(t);
  for (let i = 0; i < 20; i++) window.__origUpdate(1 / 60, { moveDir: null, fire: false });
  const after = t.aim;
  window.__redraw();
  return { after, cd: t.cd };
});
await canvas.screenshot({ path: 'shot-turret-slow.png' });

// ---- 3) 手机摇杆 + FIRE：模拟 coarse pointer ----
const touch = await page.evaluate(() => {
  const g = window.__game;
  window.matchMedia = (q) => ({
    matches: String(q).includes('coarse'), media: String(q), onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
  });
  g.start();
  const ui = window.__api.touchUi;
  ui.active = true;
  ui.anchorX = 96; ui.anchorY = 416;
  ui.dx = 0.7; ui.dy = -0.5;
  ui.fire = true;
  window.__redraw();
  const texts = window.__texts.slice();
  return { phase: g.phase, active: ui.active, fire: ui.fire, hasFireText: texts.includes('FIRE') };
});
await canvas.screenshot({ path: 'shot-touch-joystick.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const checks = {
  '鼠标瞄准：炮塔从 -PI/2 转向右侧(约0)': mouseAim.startAim < -1 && mouseAim.endAim > -0.3,
  '炮台慢转：aim 从 0 缓慢增大但未瞬转到位': turretAim.after > 0 && turretAim.after < 1.2,
  '手机摇杆：phase=playing 且 touchUi 激活': touch.phase === 'playing' && touch.active && touch.fire,
  '手机 FIRE 文本上屏': touch.hasFireText,
  '无页面报错': errors.length === 0,
};
console.log('=== T-032 手测 ===');
console.log(`  鼠标瞄准: startAim=${mouseAim.startAim?.toFixed(3)} endAim=${mouseAim.endAim?.toFixed(3)}`);
console.log(`  炮台慢转: aim=${turretAim.after?.toFixed(3)} cd=${turretAim.cd?.toFixed(2)}`);
console.log(`  手机摇杆: ${JSON.stringify(touch)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-mouse-aim.png / shot-turret-slow.png / shot-touch-joystick.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
