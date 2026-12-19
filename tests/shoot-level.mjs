/**
 * 渲染指定关卡并截图（验证关卡加载/绘制正常）。
 * 用法：node tests/shoot-level.mjs <关卡索引0-based> <输出png>
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const levelIndex = Number(process.argv[2] ?? 3);
const outPng = process.argv[3] || `shot-level${levelIndex + 1}.png`;

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

// 临时入口：直接 loadLevel(i) 并绘制一次
const entry = `
import { Game } from './src/game/game';
import { Renderer } from './src/render/renderer';
const canvas = document.getElementById('c');
const game = new Game();
game.loadLevel(${levelIndex});
game.phase = 'playing';
const renderer = new Renderer(canvas);
renderer.draw(game);
window.__ready = true;
`;

const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__shoot_level.ts', loader: 'ts' },
  bundle: true,
  format: 'iife',
  write: false,
  platform: 'browser',
  target: 'es2020',
  logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-level-'));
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
const canvas = await page.$('#c');
await canvas.screenshot({ path: outPng });
await browser.close();
rmSync(tmpDir, { recursive: true, force: true });
if (errors.length) { console.error('页面报错:', errors.join(' | ')); process.exit(1); }
console.log(`关卡 ${levelIndex + 1} 截图完成 → ${outPng}（渲染无报错）`);
