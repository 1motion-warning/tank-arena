/**
 * T-031 手测：角色选择窗 / DASH 冷却环 / 穿透弹命中
 * 用法：node tests/manual-t031.mjs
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
import { Game } from './src/game/game';
import { makeTank } from './src/game/entities';
import { ENEMY_STATS, TILE, ROLE_IDS } from './src/game/rules';
import { hitTank } from './src/game/systems/combat';

const texts: string[] = [];
const origFillText = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function(t: any, ...rest: any[]) {
  texts.push(String(t));
  return origFillText.call(this, t, ...rest);
};
(window as any).__texts = texts;

let __renderer: any = null;
const origDraw = Renderer.prototype.draw;
Renderer.prototype.draw = function(g: any) {
  (window as any).__game = g;
  __renderer = this;
  return origDraw.call(this, g);
};
(window as any).__redraw = () => {
  texts.length = 0;
  if (__renderer) origDraw.call(__renderer, (window as any).__game);
};
(window as any).__api = { Game, makeTank, ENEMY_STATS, TILE, ROLE_IDS, hitTank };
import('./src/main').then(() => { (window as any).__ready = true; });
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__t031.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:640px;height:560px}
</style></head><body><canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-t031-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');
const baseUrl = 'file://' + htmlPath.replace(/\\/g, '/');

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 640, height: 700 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(baseUrl);
await page.waitForFunction(() => window.__ready === true, { timeout: 10000 });
await page.waitForTimeout(150);
// 保存原始 update，冻结主循环以便稳定截图
await page.evaluate(() => {
  window.__origUpdate = window.__game.update.bind(window.__game);
  window.__game.update = () => {};
});
const canvas = await page.$('#c');

// ---- 1) 角色选择窗：菜单按 C ----
const roleSelect = await page.evaluate(() => {
  const g = window.__game;
  g.phase = 'menu';
  g.openRoleSelect();
  const phase = g.phase;
  const names = window.__api.ROLE_IDS.map((id) => window.__api.Game && id);
  window.__redraw();
  const texts = window.__texts.slice();
  return { phase, cursor: g.roleCursor, names, texts };
});
await canvas.screenshot({ path: 'shot-role-select.png' });

// ---- 2) DASH 冷却环：GALE 开局按 R ----
const dash = await page.evaluate(() => {
  const g = window.__game;
  g.role = 'gale';
  g.start();
  g.requestSkill();
  window.__origUpdate(1 / 60, { moveDir: null, fire: false });
  const w = g.world;
  const state = { skillId: w.skillId, skillCd: w.skillCd, dashTimer: w.dashTimer };
  window.__redraw();
  const texts = window.__texts.slice();
  return { state, texts };
});
await canvas.screenshot({ path: 'shot-dash-cooldown.png' });

// ---- 3) 穿透弹命中：THE EYE 发 pierce 弹穿 2 敌 ----
const pierce = await page.evaluate(() => {
  const g = window.__game;
  const { makeTank, ENEMY_STATS, TILE, hitTank } = window.__api;
  g.role = 'eye';
  g.start();
  const w = g.world;
  w.enemies.length = 0;
  w.bullets.length = 0;
  w.player.x = 2 * TILE;
  w.player.y = 6 * TILE;
  w.player.dir = 1;
  const e1 = makeTank(910, 'enemy', 5 * TILE, 6 * TILE, 'normal', ENEMY_STATS.normal);
  const e2 = makeTank(911, 'enemy', 8 * TILE, 6 * TILE, 'normal', ENEMY_STATS.normal);
  w.enemies.push(e1, e2);
  g.requestSkill();
  window.__origUpdate(1 / 60, { moveDir: null, fire: false });
  const b = w.bullets.find((x) => (x.pierce ?? 0) > 0);
  const before = { pierce: b?.pierce ?? 0, dmg: b?.dmg ?? 0, e1hp: e1.hp, e2hp: e2.hp };
  // 手动把穿透弹移到两个敌人处命中
  if (b) {
    b.x = e1.x; b.y = e1.y; hitTank(w, b);
    b.x = e2.x; b.y = e2.y; hitTank(w, b);
  }
  const after = { e1hp: e1.hp, e2hp: e2.hp, e1alive: e1.alive, e2alive: e2.alive, pierceLeft: b?.pierce ?? 0, bulletAlive: b?.alive ?? false };
  window.__redraw();
  return { before, after };
});
await canvas.screenshot({ path: 'shot-pierce-hit.png' });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const roleNames = ['GALE', 'BASTION', 'THE EYE', 'ZEUS', 'SAPPER', 'FROZE'];
const dashTexts = dash.texts.join('|');
const checks = {
  '按 C 进入 roleSelect': roleSelect.phase === 'roleSelect',
  '角色选择窗 6 张卡文本齐全': roleNames.every((n) => roleSelect.texts.includes(n)),
  'GALE 按 R 触发 dash 且进入冷却': dash.state.skillId === 'dash' && dash.state.skillCd > 0 && dash.state.dashTimer > 0,
  '冷却槽渲染 DASH / D / 倒计时': dashTexts.includes('DASH') && dashTexts.includes('D') && /\d+\.\ds/.test(dashTexts),
  '穿透弹 pierce>0 且伤害高于普通弹': pierce.before.pierce > 0 && pierce.before.dmg > 25,
  '穿透弹连续命中两敌（均掉血）': pierce.after.e1hp < pierce.before.e1hp && pierce.after.e2hp < pierce.before.e2hp,
  '无页面报错': errors.length === 0,
};
console.log('=== T-031 手测 ===');
console.log(`  角色窗: phase=${roleSelect.phase} 文本=${JSON.stringify(roleSelect.texts.filter(t => roleNames.includes(t)))}`);
console.log(`  DASH: ${JSON.stringify(dash.state)} 槽文本=${JSON.stringify(dash.texts.filter(t => t === 'DASH' || t === 'D' || /\d+\.\ds/.test(t)))}`);
console.log(`  穿透弹: before=${JSON.stringify(pierce.before)} after=${JSON.stringify(pierce.after)}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '✓' : '✗'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  页面报错：' + errors.join(' | '));
console.log('  截图 → shot-role-select.png / shot-dash-cooldown.png / shot-pierce-hit.png');
console.log(pass ? '  ✅ PASS' : '  ❌ FAIL');
process.exit(pass ? 0 : 1);
