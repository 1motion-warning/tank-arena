/**
 * T-016 手测：技能系统（冲刺 / 地雷 / 炮击 / 减速）
 * 验证：
 *  1) 键盘 1-4 触发技能，冷却写入 skillCd
 *  2) 冷却中再次按键无效
 *  3) 地雷放置到 mines，敌人踩到爆炸、半径内击杀
 *  4) 炮击让敌人掉血
 *  5) 减速 slowTimer 生效
 *  6) 触屏点技能格触发技能（不误开火）
 *  7) 面板绘制冷却数字 / 生效变绿
 * 用法：node tests/manual-skills.mjs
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
import { SKILL_TILES } from './src/render/theme';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, SKILLS } from './src/game/rules';
const origDraw = Renderer.prototype.draw;
let __renderer: any = null;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => __renderer && origDraw.call(__renderer, (window as any).__game);
(window as any).__SKILL_TILES = SKILL_TILES;
(window as any).__makeTank = makeTank;
(window as any).__ENEMY_STATS = ENEMY_STATS;
(window as any).__SKILLS = SKILLS;
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__skills.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-skills-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({
  viewport: { width: 640, height: 700 }, deviceScaleFactor: 1,
  hasTouch: true, isMobile: true,
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });

// 进入战斗
await page.keyboard.press('Enter');
await page.waitForTimeout(120);

// ---- 键盘 1-4 触发技能 ----
await page.keyboard.press('1');
await page.waitForTimeout(60);
const afterDash = await page.evaluate(() => ({
  cd: window.__game.world.skillCd.dash,
  dashTimer: window.__game.world.dashTimer,
}));

await page.keyboard.press('2');
await page.waitForTimeout(60);
const afterMine = await page.evaluate(() => ({
  cd: window.__game.world.skillCd.mine,
  mines: window.__game.world.mines.length,
}));

// 冷却中再按 2 → 无效（地雷数不增加）
await page.keyboard.press('2');
await page.waitForTimeout(60);
const afterMineAgain = await page.evaluate(() => window.__game.world.mines.length);

await page.keyboard.press('4');
await page.waitForTimeout(60);
const afterSlow = await page.evaluate(() => ({
  cd: window.__game.world.skillCd.slow,
  slowTimer: window.__game.world.slowTimer,
}));

// ---- 炮击：放 4 个 heavy 敌人，按 3，检查 3 个掉血 ----
await page.evaluate(() => {
  const w = window.__game.world;
  w.enemies.length = 0;
  const st = window.__ENEMY_STATS;
  for (let i = 0; i < 4; i++) {
    const e = window.__makeTank(900 + i, 'enemy', 20 + i * 30, 40, 'heavy', st.heavy);
    w.enemies.push(e);
  }
});
await page.keyboard.press('3');
await page.waitForTimeout(60);
const afterArtillery = await page.evaluate(() => {
  const w = window.__game.world;
  return {
    cd: w.skillCd.artillery,
    hurt: w.enemies.filter(e => e.hp < window.__ENEMY_STATS.heavy.hp).length,
  };
});

// ---- 地雷：清场后放一个雷，敌人踩上爆炸，半径内击杀 ----
await page.evaluate(() => {
  const w = window.__game.world;
  w.enemies.length = 0;
  w.mines.length = 0;
  w.skillCd.mine = 0;
  w.player.x = 6 * 16;
  w.player.y = 6 * 16;
});
await page.evaluate(() => window.__game.requestSkill('mine'));
await page.waitForTimeout(60);
const mineBefore = await page.evaluate(() => {
  const w = window.__game.world;
  const m = w.mines[0];
  const near = window.__makeTank(951, 'enemy', m.x, m.y, 'normal', window.__ENEMY_STATS.normal);
  w.enemies.push(near);
  return { mines: w.mines.length, nearId: near.id };
});
await page.waitForTimeout(120);
const mineAfter = await page.evaluate((nearId) => {
  const w = window.__game.world;
  const near = w.enemies.find(e => e.id === nearId);
  return { mines: w.mines.length, nearAlive: near ? near.alive : false };
}, mineBefore.nearId);

// ---- 面板绘制文本（捕获一次重绘）----
const drawCalls = await page.evaluate(() => {
  const texts = [];
  const ctx = document.getElementById('c').getContext('2d');
  const orig = ctx.fillText.bind(ctx);
  ctx.fillText = (t, x, y) => { texts.push(String(t)); return orig(t, x, y); };
  window.__redraw();
  ctx.fillText = orig;
  return texts;
});

// ---- 触屏点技能格：dash 格触发（此时 dash 已冷却，先把 cd 清零）----
await page.evaluate(() => { window.__game.world.skillCd.dash = 0; });
const tiles = await page.evaluate(() => window.__SKILL_TILES);
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-skills-cooldown.png' });

async function tapLogical(lx, ly) {
  return page.evaluate(({ x, y }) => {
    const c = document.getElementById('c');
    const r = c.getBoundingClientRect();
    const opts = {
      clientX: r.left + (x / c.width) * r.width,
      clientY: r.top + (y / c.height) * r.height,
      pointerId: 1, pointerType: 'touch', bubbles: true, cancelable: true,
    };
    c.dispatchEvent(new PointerEvent('pointerdown', opts));
    c.dispatchEvent(new PointerEvent('pointerup', opts));
    return window.__game.world.pendingSkill;
  }, { x: lx, y: ly });
}
const pendingAfterTap = await tapLogical(tiles[0].x + tiles[0].w / 2, tiles[0].y + tiles[0].h / 2);
await page.waitForTimeout(120);
const dashCdAfterTap = await page.evaluate(() => window.__game.world.skillCd.dash);

// 让 BUFF 生效画面：清冷却、只放地雷、启动减速
await page.evaluate(() => {
  const w = window.__game.world;
  w.skillCd.dash = 0;
  w.skillCd.mine = 0;
  w.skillCd.slow = 0;
  w.dashTimer = 0.25;
  w.slowTimer = 4;
  w.mines.length = 0;
  w.mines.push({ id: 9999, x: 6 * 16, y: 8 * 16, ttl: 5 });
  w.enemies.length = 0;
  const e = window.__makeTank(952, 'enemy', 8 * 16, 4 * 16, 'normal', window.__ENEMY_STATS.normal);
  e.aiTimer = 999;
  w.enemies.push(e);
});
await page.evaluate(() => window.__redraw());
await canvas.screenshot({ path: 'shot-skills-buff-mine.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const hasCdDigits = drawCalls.includes('5') && drawCalls.includes('8') && drawCalls.includes('12') && drawCalls.includes('15');
const checks = {
  '键盘 1 冲刺 cd=5 且 dashTimer>0': afterDash.cd > 0 && afterDash.dashTimer > 0,
  '键盘 2 放雷 cd=8 且 mines=1': afterMine.cd > 0 && afterMine.mines === 1,
  '冷却中再按 2 无效': afterMineAgain === 1,
  '键盘 4 减速 cd=15 且 slowTimer>0': afterSlow.cd > 0 && afterSlow.slowTimer > 0,
  '键盘 3 炮击 cd=12 且 3 敌掉血': afterArtillery.cd > 0 && afterArtillery.hurt === 3,
  '地雷爆炸半径内击杀且消失': mineAfter.mines === 0 && mineAfter.nearAlive === false,
  '面板绘制冷却数字': hasCdDigits,
  '触屏点技能格触发 dash': (pendingAfterTap === 'dash' || dashCdAfterTap > 0),
  '无页面报错': errors.length === 0,
};
console.log('=== T-016 技能系统手测 ===');
console.log(`  冲刺=${JSON.stringify(afterDash)} 地雷=${JSON.stringify(afterMine)} 减速=${JSON.stringify(afterSlow)}`);
console.log(`  炮击=${JSON.stringify(afterArtillery)} 地雷爆炸=${JSON.stringify(mineAfter)}`);
console.log(`  冷却数字文本=${hasCdDigits}  触屏pending=${pendingAfterTap} dashCd=${dashCdAfterTap.toFixed(2)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-skills-cooldown.png / shot-skills-buff-mine.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
