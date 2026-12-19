/**
 * 线上页面预览截图（未推送，使用当前本地构建等价源码）：
 * 首页 / 选关 / 升级 / 排行榜 / 关于 / 双人开局 / 手机摇杆。
 * 用法：node tests/manual-preview-pages.mjs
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
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__preview-pages.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;max-width:96vw;max-height:96vh;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-preview-pages-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const errors = [];

const desktop = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 });
desktop.on('pageerror', e => errors.push('desktop: ' + String(e)));
await desktop.goto(baseUrl);
await desktop.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await desktop.evaluate(() => { window.__game.update = () => {}; });
const canvas = await desktop.$('#c');

async function shot(name, setup) {
  await desktop.evaluate((fn) => {
    const g = window.__game;
    // eslint-disable-next-line no-new-func
    new Function('g', fn)(g);
    window.__redraw();
  }, setup);
  await canvas.screenshot({ path: name });
}

await shot('shot-preview-home.png', `
  g.phase='menu'; g.menuIndex=0; g.meta.started=false; g.meta.best=0;
`);
await shot('shot-preview-levels.png', `
  g.meta.started=true; g.meta.unlocked=2; g.meta.cleared=[0,1]; g.meta.lastLevel=1;
  g.phase='menu'; g.openLevelSelect();
`);
await shot('shot-preview-upgrade.png', `
  g.meta.medal=5000; g.upgradeCursor=0; g.phase='upgrade';
`);
await shot('shot-preview-board.png', `
  g.meta.board.today={date:'2026-12-19',scores:[4200,3100,2500,1800,900]};
  g.meta.board.allTime=[9800,7600,5400,3200,1500];
  g.phase='board';
`);
await shot('shot-preview-about.png', `g.phase='about';`);
await shot('shot-preview-coop.png', `
  g.meta.started=true; g.startCoop();
`);

// 手机摇杆页
const mobile = await browser.newPage({ viewport: { width: 390, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
mobile.on('pageerror', e => errors.push('mobile: ' + String(e)));
await mobile.goto(baseUrl);
await mobile.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await mobile.evaluate(() => {
  const g = window.__game;
  g.update = () => {};
  g.start();
  window.__redraw();
});
await (await mobile.$('#c')).screenshot({ path: 'shot-preview-mobile.png' });
await mobile.close();
await desktop.close();

// 桌面六页拼图（2 列 × 3 行）
const files = [
  ['shot-preview-home.png', 'HOME'],
  ['shot-preview-levels.png', 'STAGE SELECT'],
  ['shot-preview-upgrade.png', 'UPGRADE'],
  ['shot-preview-board.png', 'LEADERBOARD'],
  ['shot-preview-about.png', 'ABOUT'],
  ['shot-preview-coop.png', 'COOP'],
];
const grid = files.map(([f, cap]) => {
  const b64 = readFileSync(f).toString('base64');
  return `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:480px;height:320px;display:block"><figcaption style="font:14px monospace;padding:4px 8px">${cap}</figcaption></figure>`;
}).join('');
const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(2,480px);gap:6px;padding:6px}</style></head><body>${grid}</body></html>`;
const gridPath = resolve(tmpDir, 'grid.html');
writeFileSync(gridPath, gridHtml, 'utf-8');
const gridPage = await browser.newPage({ viewport: { width: 980, height: 1040 }, deviceScaleFactor: 1 });
await gridPage.goto('file://' + gridPath.replace(/\\/g, '/'));
await gridPage.waitForTimeout(200);
await gridPage.screenshot({ path: 'shot-preview-pages.png', fullPage: true });
await gridPage.close();
await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

console.log('页面预览截图 → shot-preview-pages.png（6页拼图）/ shot-preview-home.png / shot-preview-coop.png / shot-preview-mobile.png');
console.log('说明：本地构建预览，非线上截图；页面报错：' + (errors.length ? errors.join(' | ') : '无'));
if (errors.length) process.exit(1);
