/**
 * T-014 手测：用真实 main.ts（含 URL 解析）以三种 URL 打开，验证：
 * 1) 默认无参数 → campaign
 * 2) ?mode=daily（或 ?seed=）→ daily + 固定 seed + 菜单 DAILY 标题
 * 3) ?mode=endless → endless；loadLevel(6) 后 HUD 显示 WAVE 07
 * 用法：node tests/manual-modes.mjs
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
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  return origDraw.call(this, g);
};
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__modes.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}canvas{display:block}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-modes-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});

async function probe(query, shotPath, extra) {
  const page = await browser.newPage({ viewport: { width: 640, height: 560 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(baseUrl + query);
  await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
  if (extra) await page.evaluate(extra);
  await page.waitForTimeout(120); // 等一帧渲染
  const info = await page.evaluate(() => {
    const g = window.__game;
    return { mode: g.mode, seed: g.seed, dailyKey: g.dailyKey, phase: g.phase, levelIndex: g.levelIndex,
      enemySpeedMul: g.world?.enemySpeedMul, spawnInterval: g.world?.spawnInterval };
  });
  const canvas = await page.$('#c');
  if (shotPath) await canvas.screenshot({ path: shotPath });
  await page.close();
  if (errors.length) throw new Error(`页面报错(${query}): ${errors.join(' | ')}`);
  return info;
}

const results = [];
results.push({ name: '默认无参数 → campaign', ...await probe('', null, null) });
results.push({ name: '?mode=daily', ...await probe('?mode=daily', 'shot-daily-menu.png', null) });
results.push({ name: '?seed=20261219', ...await probe('?seed=20261219', null, null) });
results.push({ name: '?mode=endless → WAVE 07', ...await probe('?mode=endless', 'shot-endless-wave7.png', () => {
  const g = window.__game;
  g.loadLevel(6);
  g.phase = 'playing';
}) });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

console.log('=== T-014 三模式手测 ===');
for (const r of results) {
  console.log(`  ${r.name}`);
  console.log(`    mode=${r.mode} seed=${r.seed} dailyKey=${r.dailyKey} phase=${r.phase} level=${r.levelIndex}` +
    (r.enemySpeedMul !== undefined ? ` speedMul=${r.enemySpeedMul.toFixed(2)} spawn=${r.spawnInterval.toFixed(2)}s` : ''));
}
const c = results[0], d = results[1], s = results[2], e = results[3];
const pass = c.mode === 'campaign' && c.seed === null &&
  d.mode === 'daily' && /^\d{8}$/.test(d.dailyKey) && d.seed !== null &&
  s.mode === 'daily' && s.dailyKey === '20261219' &&
  e.mode === 'endless' && e.levelIndex === 6 && e.enemySpeedMul > 1 && e.spawnInterval < 2;
console.log(pass ? '  ✅ PASS：三模式行为符合预期' : '  ❌ FAIL：有断言不符');
console.log('  截图 → shot-daily-menu.png / shot-endless-wave7.png');
process.exit(pass ? 0 : 1);
