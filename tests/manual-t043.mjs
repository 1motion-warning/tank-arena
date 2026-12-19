/**
 * T-043 手测：BOSS 关 27×19 镜头跟随（左 / 中 / 右）静态渲染。
 * 因 dsh 代码包 distAt 引用未定义 world（AI 更新会抛错），本脚本完全绕开 update，
 * 直接构造 Game/Renderer、loadLevel 后手动设置 camX/camY，验证渲染层镜头平移/裁剪。
 * 用法：node tests/manual-t043.mjs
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
import { TILE, VIEW_W_L, VIEW_H_L } from './src/game/rules';
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const g = new Game();
g.start();
g.loadLevel(3); // level04 = BEACH BOSS 27x19
(window as any).__game = g;
const redraw = () => renderer.draw(g as any);
redraw();
(window as any).__setCam = (px: number, py: number) => {
  const w = g.world!;
  w.player.x = px; w.player.y = py;
  const maxX = Math.max(0, w.cols * TILE - VIEW_W_L);
  const maxY = Math.max(0, w.rows * TILE - VIEW_H_L);
  w.camX = Math.max(0, Math.min(maxX, px + 8 - VIEW_W_L / 2));
  w.camY = Math.max(0, Math.min(maxY, py + 8 - VIEW_H_L / 2));
  redraw();
  return { cols: w.cols, rows: w.rows, camX: w.camX, camY: w.camY, maxX, maxY,
           base: w.base, playerStart: w.playerStart };
};
(window as any).__ready = true;
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t043.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t043-'));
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
await page.waitForFunction(() => window.__ready === true && !!window.__game?.world, { timeout: 10000 });
await page.waitForTimeout(120);
const canvas = await page.$('#c');

// 1) 镜头左上（玩家左上区）
const left = await page.evaluate(() => window.__setCam(2 * 16, 2 * 16));
await canvas.screenshot({ path: 'shot-t043-cam-left.png' });

// 2) 镜头中心（玩家地图中心附近）
const mid = await page.evaluate(() => window.__setCam(13 * 16, 9 * 16));
await canvas.screenshot({ path: 'shot-t043-cam-mid.png' });

// 3) 镜头右下（玩家最右下，clamp 到 max）
const right = await page.evaluate(() => window.__setCam(25 * 16, 17 * 16));
await canvas.screenshot({ path: 'shot-t043-cam-right.png' });

console.log(JSON.stringify({ left, mid, right, errors }, null, 2));
await browser.close();
