/**
 * T-036 手测：主菜单 + 选关（锁图标）+ 排行榜 + 关于 + gameOver 回主页
 * 用 window.__game 直接切屏并截图，冻结 update 避免逻辑推进。
 * 用法：node tests/manual-t036.mjs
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
(window as any).__api = { Game };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t036.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t036-'));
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
    new Function('g', fn)(g);
    window.__redraw();
    return {
      phase: g.phase,
      menuIndex: g.menuIndex,
      levelCursor: g.levelCursor,
      started: g.meta.started,
      unlocked: g.meta.unlocked,
      cleared: g.meta.cleared.slice(),
      labels: g.menuItems().map(x => x.label),
      enabled: g.menuItems().map(x => x.enabled),
      texts: window.__texts.slice(),
    };
  }, setup);
  await canvas.screenshot({ path: name });
  return info;
}

// 1) 主页：无存档，CONTINUE 灰
const home = await shot('shot-menu-home.png', `
  g.phase='menu'; g.menuIndex=0; g.meta.started=false; g.meta.best=0;
`);

// 2) 选关含锁：unlocked=1，cleared=[0]
const levelSelect = await shot('shot-menu-level-select.png', `
  g.meta.started=true; g.meta.unlocked=1; g.meta.cleared=[0]; g.meta.lastLevel=0;
  g.phase='menu'; g.openLevelSelect();
`);

// 3) 排行榜：TODAY / ALL TIME 前 5
const board = await shot('shot-menu-board.png', `
  g.meta.board.today.scores=[4200,3100,2500,1800,900];
  g.meta.board.allTime=[9800,7600,5400,3200,1500];
  g.phase='board';
`);

// 4) ABOUT
const about = await shot('shot-menu-about.png', `g.phase='about';`);

// 5) GAME OVER 后回主页（CONTINUE 显示上次关卡）
const overBack = await shot('shot-menu-after-gameover.png', `
  g.meta.started=true; g.meta.lastLevel=2; g.meta.lastMode='campaign';
  g.phase='gameOver'; g.confirm();
`);

// 拼一张 3+2 总览
const shots = ['shot-menu-home.png', 'shot-menu-level-select.png', 'shot-menu-board.png', 'shot-menu-about.png', 'shot-menu-after-gameover.png'];
const captions = ['HOME', 'STAGE SELECT', 'LEADERBOARD', 'ABOUT', 'AFTER GAME OVER'];
const grid = shots.map((f, i) => {
  const b64 = readFileSync(f).toString('base64');
  return `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:480px;height:320px;display:block"><figcaption style="font:14px monospace;padding:4px 8px">${captions[i]}</figcaption></figure>`;
}).join('');
const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(3,480px);gap:6px;padding:6px}</style></head><body>${grid}</body></html>`;
const gridPath = resolve(tmpDir, 'grid.html');
writeFileSync(gridPath, gridHtml, 'utf-8');
const gridPage = await browser.newPage({ viewport: { width: 1470, height: 690 }, deviceScaleFactor: 1 });
await gridPage.goto('file://' + gridPath.replace(/\\/g, '/'));
await gridPage.waitForTimeout(200);
await gridPage.screenshot({ path: 'shot-menu-all.png', fullPage: true });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const has = (info, s) => info.texts.some(t => t.indexOf(s) >= 0);
const checks = {
  '主页 5 项且 CONTINUE 无存档禁用': home.phase === 'menu' && home.labels.length === 5 && home.enabled[0] === false && has(home, 'NO SAVE'),
  '选关页含 6 关 + 锁图标文本': levelSelect.phase === 'levelSelect' && has(levelSelect, 'STAGE SELECT') && has(levelSelect, 'STAGE 06') && levelSelect.unlocked === 1,
  '榜单显示 TODAY / ALL TIME 与分数': board.phase === 'board' && has(board, 'TODAY') && has(board, 'ALL TIME') && has(board, '09800') && has(board, '04200'),
  'ABOUT 页标题与正文': about.phase === 'about' && has(about, 'ABOUT') && has(about, 'TANK ARENA'),
  'GAME OVER 后回主页且 CONTINUE 显示 STAGE': overBack.phase === 'menu' && has(overBack, 'CONTINUE') && has(overBack, 'STAGE 03'),
  '无页面报错': errors.length === 0,
};
console.log('=== T-036 手测 ===');
console.log(`  home: phase=${home.phase} labels=${JSON.stringify(home.labels)} enabled=${JSON.stringify(home.enabled)}`);
console.log(`  levelSelect: phase=${levelSelect.phase} unlocked=${levelSelect.unlocked} cleared=${JSON.stringify(levelSelect.cleared)}`);
console.log(`  board: phase=${board.phase} texts=${JSON.stringify(board.texts.filter(t => /^[0-9]{5}$/.test(t)))}`);
console.log(`  about: phase=${about.phase}`);
console.log(`  overBack: phase=${overBack.phase} menuIndex=${overBack.menuIndex} labels=${JSON.stringify(overBack.labels)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → ' + shots.join(' / ') + ' / shot-menu-all.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
