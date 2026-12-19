/**
 * T-043 收尾手测：BOSS 关 27×19 实跑（AI 真 update + 镜头跟随）。
 * 与 manual-t043.mjs（静态渲染）不同，本脚本真实调用 game.update() 若干帧，
 * 让 spawner / AI / flowField / distAt 全部真实运行，验证 distAt 修复后 AI 不崩；
 * 再把玩家移到地图中心，验证镜头跟随并截图。
 * 用法：node tests/manual-t043-close.mjs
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
const canvas = document.getElementById('c');
const renderer = new Renderer(canvas);
const g = new Game();
g.startLevel(3); // level04 = BEACH BOSS 27x19
const idle = { moveDir: null, fire: false };
// 真实跑 240 帧（4 秒）：敌人生成 + AI 决策 + 流场 + distAt 全部执行
for (let i = 0; i < 240; i++) g.update(1 / 60, idle);
// 把玩家移到地图中心附近，再跑几帧让 updateCamera 跟随
const w = g.world;
w.player.x = 13 * TILE; w.player.y = 9 * TILE;
for (let i = 0; i < 3; i++) g.update(1 / 60, idle);
renderer.draw(g);
(window).__info = {
  cols: w.cols, rows: w.rows, camX: w.camX, camY: w.camY,
  enemies: w.enemies.length, aliveEnemies: w.enemies.filter(e => e.alive).length,
  spawnIndex: w.spawnIndex, base: w.base, phase: g.phase,
};
(window).__ready = true;
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t043close.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fbfbf8}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas><script>${result.outputFiles[0].text}</script></body></html>`;
const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t043close-'));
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
await page.waitForFunction(() => window.__ready === true, { timeout: 15000 });
await page.waitForTimeout(120);
const info = await page.evaluate(() => window.__info);
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-t043-boss-close.png' });
console.log(JSON.stringify({ info, errors }, null, 2));
await browser.close();
