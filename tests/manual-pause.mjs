/**
 * T-027 手测：移动端（pointer: coarse）暂停按钮 + HUD 简化
 * 验证：
 *  1) coarse 模式战斗中面板绘制 PAUSE 按钮，不绘制 CONTROLS
 *  2) 点 PAUSE → 暂停；点画布其它处 → 继续
 *  3) 点 PAUSE 不会额外开火（UI 命中守卫生效）
 * 用法：node tests/manual-pause.mjs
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
import { PAUSE_BTN } from './src/render/theme';
const origDraw = Renderer.prototype.draw;
let __renderer: any = null;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => __renderer && origDraw.call(__renderer, (window as any).__game);
(window as any).__PAUSE_BTN = PAUSE_BTN;
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__pause.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-pause-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});

// coarse pointer：hasTouch + isMobile 触发 matchMedia('(pointer: coarse)')
const page = await browser.newPage({
  viewport: { width: 640, height: 700 }, deviceScaleFactor: 1,
  hasTouch: true, isMobile: true,
});
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });

const coarse = await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches);

// 进入战斗
await page.keyboard.press('Enter');
await page.waitForTimeout(150);

// 捕获一次重绘的所有 fillText 文本
const drawCalls = await page.evaluate(() => {
  const texts = [];
  const ctx = document.getElementById('c').getContext('2d');
  const orig = ctx.fillText.bind(ctx);
  ctx.fillText = (t, x, y) => { texts.push(String(t)); return orig(t, x, y); };
  window.__redraw();
  ctx.fillText = orig;
  return texts;
});

const btn = await page.evaluate(() => window.__PAUSE_BTN);
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-mobile-pause.png' });

// 按逻辑坐标派发 pointerdown 到画布（内部换算回逻辑坐标）
async function tapLogical(lx, ly) {
  return page.evaluate(({ x, y }) => {
    const c = document.getElementById('c');
    const r = c.getBoundingClientRect();
    const clientX = r.left + (x / c.width) * r.width;
    const clientY = r.top + (y / c.height) * r.height;
    const opts = { clientX, clientY, pointerId: 1, pointerType: 'touch', bubbles: true, cancelable: true };
    c.dispatchEvent(new PointerEvent('pointerdown', opts));
    c.dispatchEvent(new PointerEvent('pointerup', opts));
    return window.__game.phase;
  }, { x: lx, y: ly });
}

const before = await page.evaluate(() => window.__game.world?.bullets.length ?? 0);
const phaseAfterPause = await tapLogical(btn.x + btn.w / 2, btn.y + btn.h / 2);
await page.waitForTimeout(80);
const afterPause = await page.evaluate(() => ({
  phase: window.__game.phase,
  bullets: window.__game.world?.bullets.length ?? 0,
}));
await canvas.screenshot({ path: 'shot-mobile-paused.png' });

// 暂停态点画布（战场中央）→ 继续
await tapLogical(200, 200);
await page.waitForTimeout(80);
const phaseAfterResume = await page.evaluate(() => window.__game.phase);

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const hasPause = drawCalls.includes('PAUSE');
const hasControls = drawCalls.includes('CONTROLS');
const checks = {
  'coarse pointer 生效': coarse === true,
  '面板绘制 PAUSE': hasPause,
  '面板不再绘制 CONTROLS': !hasControls,
  '点 PAUSE → paused': phaseAfterPause === 'paused' && afterPause.phase === 'paused',
  '暂停态点画布 → playing': phaseAfterResume === 'playing',
  '点 PAUSE 未额外开火': afterPause.bullets <= before,
  '无页面报错': errors.length === 0,
};
console.log('=== T-027 移动端暂停按钮手测 ===');
console.log(`  coarse=${coarse}  PAUSE_BTN=${JSON.stringify(btn)}`);
console.log(`  绘图文本：PAUSE=${hasPause} CONTROLS=${hasControls}  命中点=(${btn.x + btn.w / 2},${btn.y + btn.h / 2})`);
console.log(`  子弹数：点击前=${before} 点PAUSE后=${afterPause.bullets}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-mobile-pause.png / shot-mobile-paused.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
