/**
 * T-038 手测：UPGRADE 屏 / 升级前后冷却对比 / 结算 MEDAL
 * 用 window.__game 直接切屏并截图，冻结 update 避免逻辑推进。
 * 用法：node tests/manual-t038.mjs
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
import { skillCd } from './src/game/rules';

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
(window as any).__api = { Game, skillCd };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t038.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t038-'));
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

async function shot(name, setup) {
  const info = await page.evaluate((fn) => {
    const g = window.__game;
    // eslint-disable-next-line no-new-func
    const extra = new Function('g', 'api', fn)(g, window.__api) || {};
    window.__redraw();
    return { phase: g.phase, texts: window.__texts.slice(), ...extra };
  }, setup);
  await canvas.screenshot({ path: name });
  return info;
}

// 1) UPGRADE 屏：MEDAL 余额 + 6 行等级格 + 花费
const upgrade = await shot('shot-upgrade.png', `
  g.phase='upgrade'; g.upgradeCursor=2;
  g.meta.medal=5000;
  return { labels: g.menuItems().map(x => x.label) };
`);

// 2) 升级前后冷却：同一技能格剩余 2.2s，Lv1 vs Lv5 进度条不同
const cdBefore = await shot('shot-cd-lv1.png', `
  g.meta.skillLv.gale=1; g.role='gale'; g.start(); g.phase='playing';
  g.world.skillCd=2.2;
  return { cdMax: api.skillCd('dash', 1, 'gale'), lv: g.world.skillLv };
`);
const cdAfter = await shot('shot-cd-lv5.png', `
  g.meta.skillLv.gale=5; g.role='gale'; g.start(); g.phase='playing';
  g.world.skillCd=2.2;
  return { cdMax: api.skillCd('dash', 5, 'gale'), lv: g.world.skillLv };
`);

// 3) 结算 MEDAL：单局封顶 199，然后进入 UPGRADE 屏看余额
const over = await shot('shot-gameover-medal.png', `
  g.meta.medal=0; g.meta.dailyDone=''; g.mode='campaign';
  g.start(); g.medalsRaw=500; g.endRun();
  return { medal: g.meta.medal, gain: g.lastMedalGain };
`);
const medalBank = await shot('shot-medal-bank.png', `
  g.phase='upgrade'; g.upgradeCursor=0;
`);

// 拼图 1：升级前后冷却对比
async function grid(files, captions, out, cols) {
  const items = files.map((f, i) => {
    const b64 = readFileSync(f).toString('base64');
    return `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:480px;height:320px;display:block"><figcaption style="font:14px monospace;padding:4px 8px">${captions[i]}</figcaption></figure>`;
  }).join('');
  const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(${cols},480px);gap:6px;padding:6px}</style></head><body>${items}</body></html>`;
  const gridPath = resolve(tmpDir, `${out}.html`);
  writeFileSync(gridPath, gridHtml, 'utf-8');
  const gp = await browser.newPage({ viewport: { width: cols * 486 + 12, height: 350 }, deviceScaleFactor: 1 });
  await gp.goto('file://' + gridPath.replace(/\\/g, '/'));
  await gp.waitForTimeout(200);
  await gp.screenshot({ path: out, fullPage: true });
  await gp.close();
}

await grid(['shot-cd-lv1.png', 'shot-cd-lv5.png'],
  [`SKILL LV${cdBefore.lv} · DASH CD ${cdBefore.cdMax.toFixed(1)}s`, `SKILL LV${cdAfter.lv} · DASH CD ${cdAfter.cdMax.toFixed(1)}s`],
  'shot-cd-compare.png', 2);
await grid(['shot-gameover-medal.png', 'shot-medal-bank.png'],
  [`GAME OVER · GAIN +${over.gain} (CAP 199)`, `AFTER RUN · MEDAL ${String(over.medal).padStart(5, '0')}`],
  'shot-medal-result.png', 2);

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const has = (info, s) => info.texts.some(t => t.indexOf(s) >= 0);
const checks = {
  '菜单 6 项含 UPGRADE': upgrade.labels.length === 6 && upgrade.labels.some(l => l.indexOf('UPGRADE') >= 0),
  'UPGRADE 屏 6 行 + 余额 + 花费': upgrade.phase === 'upgrade' && has(upgrade, 'MEDAL  05000') && has(upgrade, 'GALE') && has(upgrade, 'FROZE') && has(upgrade, '360'),
  'Lv1 冷却 4.0s': Math.abs(cdBefore.cdMax - 4) < 1e-6 && cdBefore.lv === 1,
  'Lv5 冷却约 2.6s': Math.abs(cdAfter.cdMax - 2.6244) < 0.01 && cdAfter.lv === 5,
  '结算封顶 199': over.phase === 'gameOver' && over.gain === 199 && over.medal === 199,
  '结算后升级屏余额 00199': medalBank.phase === 'upgrade' && has(medalBank, 'MEDAL  00199'),
  '无页面报错': errors.length === 0,
};
console.log('=== T-038 手测 ===');
console.log(`  upgrade: phase=${upgrade.phase} labels=${JSON.stringify(upgrade.labels)}`);
console.log(`  cd: lv1=${cdBefore.cdMax.toFixed(2)}s lv5=${cdAfter.cdMax.toFixed(2)}s`);
console.log(`  medal: gain=${over.gain} total=${over.medal}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-upgrade.png / shot-cd-compare.png / shot-medal-result.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
