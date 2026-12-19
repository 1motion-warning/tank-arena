/**
 * T-018 手测：纸面卡片风格菜单 + 结算页
 * 生成 5 张截图：菜单campaign / 菜单daily / PAUSED / STAGE CLEAR / GAME OVER
 * 验证：
 *  1) 桌面菜单显示 PRESS ENTER，触屏显示 TAP TO START
 *  2) 桌面 PAUSED 显示 PRESS P TO RESUME，触屏显示 TAP TO RESUME
 *  3) GAME OVER 卡片 KILLS 六类计数正确
 *  4) endless 时 STAGE 行显示 WAVE n
 * 用法：node tests/manual-ui.mjs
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
const origDraw = Renderer.prototype.draw;
let __renderer: any = null;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => __renderer && origDraw.call(__renderer, (window as any).__game);
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__ui.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-ui-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});

async function makePage(query, coarse) {
  const page = await browser.newPage({
    viewport: { width: 640, height: 560 }, deviceScaleFactor: 1,
    hasTouch: coarse, isMobile: coarse,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(baseUrl + query);
  await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
  return { page, errors };
}

// 捕获一次重绘的所有文本（不污染画布：ctx.fillText 只包裹一层）
async function captureTexts(page) {
  return page.evaluate(() => {
    const texts = [];
    const ctx = document.getElementById('c').getContext('2d');
    const orig = ctx.fillText.bind(ctx);
    ctx.fillText = (t, x, y) => { texts.push(String(t)); return orig(t, x, y); };
    window.__redraw();
    ctx.fillText = orig;
    return texts;
  });
}

// ---- 1) 桌面菜单 campaign ----
const { page: p1, errors: e1 } = await makePage('', false);
await p1.waitForTimeout(100);
const menuTexts = await captureTexts(p1);
await (await p1.$('#c')).screenshot({ path: 'shot-menu-campaign.png' });

// ---- 2) 桌面菜单 daily ----
const { page: p2, errors: e2 } = await makePage('?mode=daily', false);
await p2.waitForTimeout(100);
const dailyTexts = await captureTexts(p2);
await (await p2.$('#c')).screenshot({ path: 'shot-menu-daily.png' });

// ---- 3) 桌面 PAUSED（先进入战斗再暂停）----
const { page: p3, errors: e3 } = await makePage('', false);
await p3.keyboard.press('Enter');
await p3.waitForTimeout(120);
await p3.evaluate(() => { window.__game.phase = 'paused'; });
await p3.waitForTimeout(80);
const pausedTexts = await captureTexts(p3);
await (await p3.$('#c')).screenshot({ path: 'shot-paused.png' });

// ---- 4) STAGE CLEAR + 六类 kills ----
const { page: p4, errors: e4 } = await makePage('', false);
await p4.keyboard.press('Enter');
await p4.waitForTimeout(120);
await p4.evaluate(() => {
  const g = window.__game;
  g.kills = { normal: 1, fast: 2, heavy: 3, turret: 4, sniper: 5, bomber: 6 };
  g.score = 12345;
  g.phase = 'levelClear';
});
await p4.waitForTimeout(80);
const clearTexts = await captureTexts(p4);
await (await p4.$('#c')).screenshot({ path: 'shot-stage-clear.png' });

// ---- 5) GAME OVER + endless WAVE n ----
const { page: p5, errors: e5 } = await makePage('?mode=endless', false);
await p5.keyboard.press('Enter');
await p5.waitForTimeout(120);
await p5.evaluate(() => {
  const g = window.__game;
  g.loadLevel(6); // WAVE 07
  g.kills = { normal: 7, fast: 8, heavy: 9, turret: 1, sniper: 2, bomber: 3 };
  g.score = 54321;
  g.phase = 'gameOver';
});
await p5.waitForTimeout(80);
const overTexts = await captureTexts(p5);
await (await p5.$('#c')).screenshot({ path: 'shot-game-over.png' });

// ---- 6) 触屏菜单 + 触屏 PAUSED 文案 ----
const { page: p6, errors: e6 } = await makePage('', true);
await p6.waitForTimeout(100);
const touchMenuTexts = await captureTexts(p6);
await p6.evaluate(() => { window.__game.phase = 'playing'; window.__game.phase = 'paused'; });
await p6.waitForTimeout(80);
const touchPausedTexts = await captureTexts(p6);

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const allErrors = [...e1, ...e2, ...e3, ...e4, ...e5, ...e6];
const checks = {
  '桌面菜单 PRESS ENTER TO START': menuTexts.includes('PRESS ENTER TO START'),
  '桌面菜单有 SKILLS 列': menuTexts.includes('SKILLS'),
  'daily 菜单徽标': dailyTexts.some(t => t.includes('DAILY CHALLENGE')),
  '桌面 PAUSED 提示 PRESS P': pausedTexts.includes('PRESS P TO RESUME'),
  'STAGE CLEAR 卡片标题': clearTexts.includes('STAGE CLEAR'),
  'KILLS 六类计数正确': clearTexts.some(t => t === 'N1 F2 H3 T4 S5 B6'),
  'GAME OVER 卡片标题': overTexts.includes('GAME OVER'),
  'endless STAGE 行显示 WAVE 7': overTexts.includes('WAVE 7'),
  '触屏菜单 TAP TO START': touchMenuTexts.includes('TAP TO START'),
  '触屏 PAUSED 提示 TAP TO RESUME': touchPausedTexts.includes('TAP TO RESUME'),
  '无页面报错': allErrors.length === 0,
};
console.log('=== T-018 菜单/结算页手测 ===');
console.log(`  菜单文本样本: ${menuTexts.slice(0, 6).join(' | ')}`);
console.log(`  六类KILLS: ${clearTexts.find(t => t.startsWith('N'))}`);
console.log(`  endless STAGE: ${overTexts.find(t => t.startsWith('WAVE'))}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (allErrors.length) console.log('  页面报错：' + allErrors.join(' | '));
console.log('  截图 → shot-menu-campaign.png / shot-menu-daily.png / shot-paused.png / shot-stage-clear.png / shot-game-over.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
