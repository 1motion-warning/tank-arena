/**
 * 上线前本地预览截图（非线上截图）：桌面首页 + 手机摇杆。
 * 用法：node tests/manual-live-preview.mjs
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
let __r: any = null;
const proto = CanvasRenderingContext2D.prototype;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) { (window as any).__game = g; __r = this; return origDraw.call(this, g); };
(window as any).__redraw = () => { if (__r) origDraw.call(__r, (window as any).__game); };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__preview.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;max-width:96vw;max-height:96vh;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-preview-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const errors = [];

// 桌面首页（6 按钮，CONTINUE 灰）
const desktop = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
desktop.on('pageerror', e => errors.push('desktop: ' + String(e)));
await desktop.goto(baseUrl);
await desktop.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await desktop.evaluate(() => {
  const g = window.__game;
  g.update = () => {}; g.phase = 'menu'; g.menuIndex = 0; g.meta.started = false;
  window.__redraw();
});
await (await desktop.$('#c')).screenshot({ path: 'shot-live-home.png' });
await desktop.close();

// 手机摇杆（coarse，playing 态）
const mobile = await browser.newPage({ viewport: { width: 390, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
mobile.on('pageerror', e => errors.push('mobile: ' + String(e)));
await mobile.goto(baseUrl);
await mobile.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await mobile.evaluate(() => {
  const g = window.__game;
  g.update = () => {}; g.start(); window.__redraw();
});
await (await mobile.$('#c')).screenshot({ path: 'shot-live-mobile.png' });
await mobile.close();

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });
console.log('本地预览截图 → shot-live-home.png / shot-live-mobile.png（非线上截图）');
console.log('页面报错：' + (errors.length ? errors.join(' | ') : '无'));
if (errors.length) process.exit(1);
