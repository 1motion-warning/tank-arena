/**
 * T-037 手测：COOP 菜单启用 / P2 操作 / 双人同屏打敌
 * 用 window.__game 直接切屏并截图，冻结 update 避免逻辑推进。
 * 用法：node tests/manual-t037.mjs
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
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t037.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t037-'));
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
const canvas = await page.$('#c');

async function shot(name, setup) {
  const info = await page.evaluate((fn) => {
    const g = window.__game;
    // eslint-disable-next-line no-new-func
    const extra = new Function('g', fn)(g) || {};
    window.__redraw();
    return { phase: g.phase, texts: window.__texts.slice(), ...extra };
  }, setup);
  await canvas.screenshot({ path: name });
  return info;
}

// 1) COOP 菜单由 SOON 变为可用
const menu = await shot('shot-coop-menu.png', `
  g.phase='menu'; g.menuIndex=3;
  return { labels: g.menuItems().map(x => x.label), enabled: g.menuItems().map(x => x.enabled) };
`);

// 2) 双人开局：P1/P2 同屏，P2 在 P2_START
const coop = await shot('shot-coop-start.png', `
  g.startCoop();
  return { coop: g.coop, p1x: g.world.player.x, p2x: g.world.player2.x, p2y: g.world.player2.y, phase: g.phase };
`);

// 3) P2 独立移动 + 开火 + 独立技能槽
const p2act = await shot('shot-coop-p2-action.png', `
  const w = g.world;
  const q = w.player2;
  const x0 = q.x;
  let fires = 0;
  w.bus.on('tank:fire', (p) => { if (p.id === q.id) fires++; });
  for (let i = 0; i < 20; i++) g.update(1 / 60, { moveDir: null, fire: false }, { moveDir: 1, fire: true });
  w.pendingSkill2 = true;
  g.update(1 / 60, { moveDir: null, fire: false }, { moveDir: null, fire: false });
  return { x0, x1: q.x, fires, cd2: w.skillCd2, cd1: w.skillCd, p1x: w.player.x };
`);

// 4) 双人同屏打敌：敌弹击中 P2 + 自爆兵对 P2 生效
const combat = await shot('shot-coop-combat.png', `
  const w = g.world;
  const q = w.player2;
  q.hp = q.maxHp;
  const b = { id: 9999, x: q.x + 4, y: q.y + 4, dir: 0, speed: 0, team: 'enemy', ownerId: 77, alive: true, dmg: 20 };
  w.bullets.push(b);
  const hp0 = q.hp;
  window.__hit = { hp0 };
  return { hp0, bulletsIn: w.bullets.length };
`);
const combatInfo = await page.evaluate(() => {
  const g = window.__game;
  const q = g.world.player2;
  return { hp0: window.__hit.hp0, hp1: q.hp, shield: q.shield };
});

// 拼一张 2×2 总览
async function grid() {
  const shots = ['shot-coop-menu.png', 'shot-coop-start.png', 'shot-coop-p2-action.png', 'shot-coop-combat.png'];
  const captions = ['COOP MENU (ENABLED)', 'COOP START (P1 + P2)', 'P2 MOVE + FIRE + SKILL', 'COOP COMBAT (ENEMY HIT P2)'];
  const items = shots.map((f, i) => {
    const b64 = readFileSync(f).toString('base64');
    return `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:480px;height:320px;display:block"><figcaption style="font:14px monospace;padding:4px 8px">${captions[i]}</figcaption></figure>`;
  }).join('');
  const gridHtml = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(2,480px);gap:6px;padding:6px}</style></head><body>${items}</body></html>`;
  const gridPath = resolve(tmpDir, 'grid.html');
  writeFileSync(gridPath, gridHtml, 'utf-8');
  const gp = await browser.newPage({ viewport: { width: 980, height: 690 }, deviceScaleFactor: 1 });
  await gp.goto('file://' + gridPath.replace(/\\/g, '/'));
  await gp.waitForTimeout(200);
  await gp.screenshot({ path: 'shot-coop-all.png', fullPage: true });
  await gp.close();
}
await grid();

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const has = (info, s) => info.texts.some(t => t.indexOf(s) >= 0);
const checks = {
  'COOP 菜单可点': menu.labels[3].indexOf('2 PLAYERS') >= 0 && menu.enabled[3] === true,
  '双人开局 P2 独立坐标': coop.coop === true && coop.phase === 'playing' && coop.p2x > coop.p1x,
  'P2 移动 + 开火': p2act.x1 > p2act.x0 && p2act.fires > 0,
  'P2 独立技能槽': p2act.cd2 > 0 && p2act.cd1 === 0,
  '敌弹击中 P2': combatInfo.hp1 < combatInfo.hp0,
  '无页面报错': errors.length === 0,
};
console.log('=== T-037 手测 ===');
console.log(`  menu: ${JSON.stringify(menu.labels)} enabled=${JSON.stringify(menu.enabled)}`);
console.log(`  coop: p1x=${coop.p1x} p2x=${coop.p2x} p2y=${coop.p2y}`);
console.log(`  p2 act: x ${p2act.x0}->${p2act.x1} fires=${p2act.fires} cd2=${p2act.cd2.toFixed(2)} cd1=${p2act.cd1}`);
console.log(`  enemy hit P2: hp ${combatInfo.hp0}->${combatInfo.hp1}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-coop-start.png / shot-coop-p2-action.png / shot-coop-combat.png / shot-coop-all.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
