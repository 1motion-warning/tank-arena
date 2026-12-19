/**
 * T-015 手测：第 6 关战场渲染三种新敌人并截图。
 * 真实 canvas 只做干净渲染→截图；颜色验证用独立假 ctx（Proxy）捕获 fillStyle，互不干扰。
 * 用法：node tests/shoot-new-enemies.mjs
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
import { Game } from './src/game/game';
import { Renderer } from './src/render/renderer';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, TILE } from './src/game/rules';
import { TANK_COLORS } from './src/render/theme';
const canvas = document.getElementById('c');
const game = new Game();
game.loadLevel(5);           // 第 6 关（钢铁堡垒）
game.phase = 'playing';
const w = game.world!;
w.enemies.length = 0;
w.enemies.push(makeTank(901, 'enemy', 3 * TILE, 4 * TILE, 'turret', ENEMY_STATS.turret));
w.enemies.push(makeTank(902, 'enemy', 9 * TILE, 4 * TILE, 'sniper', ENEMY_STATS.sniper));
w.enemies.push(makeTank(903, 'enemy', 6 * TILE, 8 * TILE, 'bomber', ENEMY_STATS.bomber));
new Renderer(canvas).draw(game);   // 真实画布：干净渲染，用于截图

// 独立假 ctx 捕获 fillStyle，不碰真实画布
const styles: string[] = [];
const fake = new Proxy({}, {
  get(_t, prop: string) {
    if (prop === 'measureText') return (s: string) => ({ width: String(s).length * 6 });
    if (prop === 'canvas') return { width: 640, height: 560 };
    return (..._a: any[]) => {};
  },
  set(_t, prop: string, value: any) {
    if (prop === 'fillStyle') styles.push(String(value));
    return true;
  },
});
new Renderer({ getContext: () => fake, width: 640, height: 560 } as any).draw(game);
(window as any).__styles = styles;
(window as any).__colors = TANK_COLORS;
(window as any).__ready = true;
`;

const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__shoot_new.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-newenemy-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 640, height: 560 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto('file://' + htmlPath.replace(/\\/g, '/'));
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
const info = await page.evaluate(() => ({ styles: window.__styles, colors: window.__colors }));
const canvas = await page.$('#c');
await canvas.screenshot({ path: 'shot-new-enemies.png' });
await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

console.log('=== T-015 新敌人渲染手测 ===');
if (errors.length) { console.error('页面报错:', errors.join(' | ')); process.exit(1); }
const used = (c) => info.styles.includes(c);
const checks = {
  '炮台灰 #6b7280 被绘制': used(info.colors.turret),
  '狙击橙 #e08a2f 被绘制': used(info.colors.sniper),
  '自爆深红 #b0302a 被绘制': used(info.colors.bomber),
  '无页面报错': errors.length === 0,
};
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
console.log('  截图 → shot-new-enemies.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
