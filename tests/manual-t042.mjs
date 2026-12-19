/**
 * T-042 手测：选关页 20 卡（5 行 × 4 列）+ CH 章节标签 + 挂锁/CLEARED。
 * 用法：node tests/manual-t042.mjs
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
import { freshMeta, markCleared } from './src/core/save';
import { levelCardAt, LEVEL_CARD } from './src/render/theme';
let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => { if (__renderer) origDraw.call(__renderer, (window as any).__game); };
(window as any).__api = { freshMeta, markCleared, levelCardAt, LEVEL_CARD };
import('./src/main').then(() => {
  const g = (window as any).__game;
  if (g) { (window as any).__origUpdate = g.update.bind(g); g.update = () => {}; }
  (window as any).__ready = true;
});
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t042.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t042-'));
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
await page.waitForFunction(() => window.__ready === true && !!window.__game, { timeout: 10000 });
await page.waitForTimeout(150);
await page.evaluate(() => {
  const g = window.__game;
  if (g && !window.__origUpdate) {
    window.__origUpdate = g.update.bind(g);
    g.update = () => {};
  }
});
const canvas = await page.$('#c');

// 1) 选关页 20 卡：unlocked=4（前 5 关可选，其余挂锁），选中第 1 关
const overview = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.phase = 'levelSelect';
  g.meta.unlocked = 4;
  g.meta.cleared = [0, 1, 2, 3];
  g.levelCursor = 0;
  window.__redraw();
  // 命中测试：第 20 卡中心、第 1 卡中心、卡外
  const c = A.LEVEL_CARD;
  const c20x = c.x0 + 3 * (c.w + c.gap) + c.w / 2;
  const c20y = c.y0 + 4 * (c.h + c.rowGap) + c.h / 2;
  return { stageCount: g.stageCount, levelCursor: g.levelCursor, unlocked: g.meta.unlocked,
           hitCard20: A.levelCardAt(c20x, c20y), hitCard1: A.levelCardAt(c.x0 + 5, c.y0 + 5),
           hitOutside: A.levelCardAt(0, 0) };
});
await canvas.screenshot({ path: 'shot-t042-select-20.png' });

// 2) CH1 关 4（BOSS 竞技场，boss:true）：选中第 4 关，全解锁
const ch1 = await page.evaluate(() => {
  const g = window.__game;
  g.meta.unlocked = 19;
  g.meta.cleared = [0, 1, 2];
  g.levelCursor = 3; // STAGE 04
  window.__redraw();
  return { levelCursor: g.levelCursor, theme: g.levelTheme(3), stageCount: g.stageCount };
});
await canvas.screenshot({ path: 'shot-t042-ch1-stage4.png' });

// 3) CH5 关 20（BOSS 竞技场）：选中第 20 关，全解锁
const ch5 = await page.evaluate(() => {
  const g = window.__game;
  g.meta.unlocked = 19;
  g.meta.cleared = Array.from({ length: 19 }, (_, i) => i);
  g.levelCursor = 19; // STAGE 20
  window.__redraw();
  return { levelCursor: g.levelCursor, theme: g.levelTheme(19), stageCount: g.stageCount };
});
await canvas.screenshot({ path: 'shot-t042-ch5-stage20.png' });

console.log(JSON.stringify({ overview, ch1, ch5, errors }, null, 2));
await browser.close();
