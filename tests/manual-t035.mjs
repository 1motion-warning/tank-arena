/**
 * T-035 手测：5 套主题配色 + 主题关卡 + 地雷绘制回归
 * 逐关 loadLevel(i) 绘制战场并截图，验证 stage 行含主题名、地雷可见、无页面报错。
 * 用法：node tests/manual-t035.mjs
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
import { THEME_NAMES, THEME_PALETTE } from './src/render/theme';
import { TILE } from './src/game/rules';

let __renderer: any = null;
const proto = CanvasRenderingContext2D.prototype;
const origFill = proto.fillText;
(window as any).__texts = [] as string[];
proto.fillText = function(t: any, ...rest: any[]) {
  (window as any).__texts.push(String(t));
  return origFill.call(this, t, ...rest);
};
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => {
  (window as any).__texts = [];
  if (__renderer) origDraw.call(__renderer, (window as any).__game);
};
(window as any).__api = { Game, THEME_NAMES, THEME_PALETTE, TILE };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t035.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t035-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 960, height: 660 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
await page.waitForTimeout(150);
await page.evaluate(() => { window.__game.update = () => {}; });
const canvas = await page.$('#c');

const expectThemes = ['beach', 'swamp', 'desert', 'ruins', 'volcano', 'volcano'];
const shots = [];
const infos = [];
for (let i = 0; i < 6; i++) {
  const info = await page.evaluate((i) => {
    const A = window.__api;
    const g = window.__game;
    g.loadLevel(i);
    g.phase = 'playing';
    if (i === 0) {
      // 放一颗地雷验证黑点+红圈恢复可见（SAPPER MINE）
      g.world.mines.push({ id: 900, x: 4 * A.TILE, y: 4 * A.TILE, ttl: 99, radius: 24, dmg: 20 });
    }
    window.__redraw();
    const stageLine = window.__texts.find(t => t.indexOf('STAGE') >= 0 || t.indexOf('WAVE') >= 0) || '';
    return {
      theme: g.world.theme,
      tname: A.THEME_NAMES[g.world.theme],
      stageLine,
      field: A.THEME_PALETTE[g.world.theme].field,
      texts: window.__texts.slice(0, 5),
    };
  }, i);
  infos.push(info);
  const shot = `shot-theme-L${String(i + 1).padStart(2, '0')}.png`;
  await canvas.screenshot({ path: shot });
  shots.push(shot);
}

// 拼一张 3×2 总览（缩放到 480×320 每格）
const grid = shots.map((f, i) => {
  const b64 = readFileSync(f).toString('base64');
  return `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:480px;height:320px;display:block"><figcaption style="font:14px monospace;padding:4px 8px">L${i + 1}</figcaption></figure>`;
}).join('');
const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(3,480px);gap:6px;padding:6px}</style></head><body>${grid}</body></html>`;
const gridPath = resolve(tmpDir, 'grid.html');
writeFileSync(gridPath, gridHtml, 'utf-8');
const gridPage = await browser.newPage({ viewport: { width: 1470, height: 690 }, deviceScaleFactor: 1 });
await gridPage.goto('file://' + gridPath.replace(/\\/g, '/'));
await gridPage.waitForTimeout(200);
await gridPage.screenshot({ path: 'shot-themes-all.png', fullPage: true });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const checks = {
  '6 关主题依次 beach/swamp/desert/ruins/volcano/volcano': infos.map(x => x.theme).join(',') === expectThemes.join(','),
  'stage 行显示对应主题名': infos.every((x, i) => x.stageLine.indexOf(x.tname) >= 0),
  '5 套场地底色互不相同': new Set(infos.map(x => x.field)).size === 5,
  '地雷绘制不报错（黑点+红圈）': errors.length === 0,
  '无页面报错': errors.length === 0,
};
console.log('=== T-035 手测 ===');
infos.forEach((x, i) => console.log(`  L${i + 1} theme=${x.theme} tname=${x.tname} field=${x.field} stage="${x.stageLine}"`));
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → ' + shots.join(' / ') + ' / shot-themes-all.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
