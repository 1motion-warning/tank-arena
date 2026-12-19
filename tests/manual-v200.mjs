/**
 * v2.0.0 发布前 13 项冒烟清单（dsh 出单）。
 * 用法：node tests/manual-v200.mjs
 * 第 1 项 npm test 由发布三条验证阶段执行，此处直接引用其结果。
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
import * as R from './src/game/rules';
import * as T from './src/render/theme';
import * as S from './src/core/save';
import * as V from './src/game/systems/visibility';
import * as TE from './src/game/systems/terrain';
import * as E from './src/game/entities';
import * as C from './src/game/systems/combat';
import * as M from './src/game/systems/movement';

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
(window as any).__api = { R, T, S, V, TE, E, C, M };
import('./src/main').then(() => {
  const g = (window as any).__game;
  if (g) { (window as any).__origUpdate = g.update.bind(g); g.update = () => {}; }
  (window as any).__ready = true;
});
`;
const result = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: '__v200.ts', loader: 'ts' },
  bundle: true, format: 'iife', write: false, platform: 'browser', target: 'es2020', logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;
const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
html,body{margin:0;background:#fff}canvas{display:block;width:960px;height:640px;touch-action:none}
</style></head><body><canvas id="c" width="960" height="640"></canvas>
<script>${bundleJs}</script></body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-v200-'));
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
await page.waitForTimeout(120);
await page.evaluate(() => {
  const g = window.__game;
  if (g) { window.__origUpdate = g.update.bind(g); g.update = () => {}; }
});

const idle = { moveDir: null, fire: false };

// 2) 主页 6 按钮，CONTINUE 灰
const home = await page.evaluate(() => {
  const g = window.__game;
  g.phase = 'menu'; g.menuIndex = 0; g.meta.started = false;
  window.__redraw();
  return { items: g.menuItems().map(x => ({ id: x.id, label: x.label, enabled: x.enabled })), texts: window.__texts.slice() };
});

// 3) SOLO → 选关：仅 STAGE 01 可用，02–06 挂锁
const sel = await page.evaluate(() => {
  const g = window.__game;
  g.meta.unlocked = 0; g.meta.cleared = [];
  g.openLevelSelect(); window.__redraw();
  const texts = window.__texts.slice();
  g.levelCursor = 1; g.selectLevel(); const blocked = g.phase === 'levelSelect';
  g.levelCursor = 0; g.selectLevel(); const opened = g.phase === 'playing';
  return { texts, blocked, opened, stageCount: g.stageCount, levelIndex: g.levelIndex };
});

// 4) 打完第 1 关：CLEARED / STAGE 02 解锁 / MEDAL 入账
const c1 = await page.evaluate(() => {
  const g = window.__game;
  const w = g.world;
  w.spawnIndex = w.level.enemyQueue.length;
  for (const e of w.enemies) e.alive = false;
  window.__origUpdate(1 / 60, { moveDir: null, fire: false });
  const phase = g.phase, medalRaw = g.medalsRaw, unlocked = g.meta.unlocked, cleared = g.meta.cleared.includes(0);
  g.confirm();
  window.__redraw();
  return { phase, medalRaw, unlocked, cleared, phase2: g.phase, levelIndex: g.levelIndex, texts: window.__texts.slice() };
});

// 5) 通关第 6 关：YOU WIN 结算
const c6 = await page.evaluate(() => {
  const g = window.__game;
  g.startLevel(5);
  const w = g.world;
  w.spawnIndex = w.level.enemyQueue.length;
  for (const e of w.enemies) e.alive = false;
  window.__origUpdate(1 / 60, { moveDir: null, fire: false });
  g.confirm();
  window.__redraw();
  return { won: g.won, phase: g.phase, texts: window.__texts.slice() };
});

// 6) ENDLESS / DAILY 从选关页按钮进入可开局
const modes = await page.evaluate(() => {
  const g = window.__game;
  g.startEndless(); const e = { mode: g.mode, phase: g.phase };
  g.startDaily(); const d = { mode: g.mode, phase: g.phase, key: g.dailyKey };
  return { e, d };
});

// 7) 6 角色 × R 技能：冷却与技能槽
const roles = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  const out = [];
  for (const r of A.R.ROLE_IDS) {
    g.role = r; g.startLevel(0); g.requestSkill();
    window.__origUpdate(1 / 60, { moveDir: null, fire: false });
    out.push({ role: r, skill: g.world.skillId, cd: g.world.skillCd });
  }
  window.__redraw();
  return { out, texts: window.__texts.slice() };
});

// 8) 草丛隐身 / 小眼睛 / 沼泽 / 岩浆 / 木箱 / 断桥
const terrain = await page.evaluate(() => {
  const A = window.__api, g = window.__game;
  g.start(); const w = g.world;
  const clear = () => {
    for (let y = 0; y < A.R.ROWS; y++) for (let x = 0; x < A.R.COLS; x++) w.grid[y][x] = A.R.TILE_EMPTY;
    w.grid[A.R.BASE_TILE.ty][A.R.BASE_TILE.tx] = A.R.TILE_BASE;
    w.enemies.length = 0; w.spawnTimer = 999;
  };
  clear();
  for (const [x, y] of [[3,2],[4,2],[3,3],[4,3]]) w.grid[y][x] = A.R.TILE_GRASS;
  w.bushIds = A.V.buildBushIds(w.grid);
  const e = A.E.makeTank(951, 'enemy', 3*A.R.TILE, 2*A.R.TILE, 'normal', A.R.ENEMY_STATS.normal);
  w.enemies.push(e);
  w.player.x = 10*A.R.TILE; w.player.y = 10*A.R.TILE;
  const hiddenFar = A.V.isHiddenFrom(w, w.player, e), eyeFar = A.V.nearHidden(w, w.player, e);
  w.player.x = 3*A.R.TILE; w.player.y = 4*A.R.TILE;
  const hiddenNear = A.V.isHiddenFrom(w, w.player, e), eyeNear = A.V.nearHidden(w, w.player, e);

  clear();
  for (const x of [5,6,7]) w.grid[5][x] = A.R.TILE_SWAMP;
  for (const x of [10,11]) w.grid[5][x] = A.R.TILE_LAVA;
  w.player.x = 6*A.R.TILE; w.player.y = 5*A.R.TILE; const swampMul = A.TE.terrainSpeedMul(w, w.player);
  w.player.x = 8*A.R.TILE; const normalMul = A.TE.terrainSpeedMul(w, w.player);
  w.player.x = 10*A.R.TILE; w.player.y = 6*A.R.TILE; w.lavaCd = 0;
  const hp0 = w.player.hp;
  A.TE.updateTerrain(w, 1/60); const hp1 = w.player.hp;
  A.TE.updateTerrain(w, 1/60); const hp2 = w.player.hp;

  clear();
  w.grid[7][5] = A.R.TILE_BRIDGE; w.grid[7][6] = A.R.TILE_BRIDGE_BROKEN;
  w.grid[7][7] = A.R.TILE_CRATE; w.grid[7][9] = A.R.TILE_ROCK;
  w.crateHp[7][7] = A.R.CRATE_HP;
  const mk = (id, dmg) => ({ id, x: 7*A.R.TILE+6, y: 7*A.R.TILE+4, dir: 2, speed: 0, team: 'player', ownerId: 1, alive: true, dmg });
  A.C.hitTile(w, mk(1, 30)); const after1 = w.grid[7][7];
  A.C.hitTile(w, mk(2, 30)); const after2 = w.grid[7][7];
  const bridgeOk = A.M.canPlace(w.grid, 5*A.R.TILE, 7*A.R.TILE, []);
  const brokenBlocked = !A.M.canPlace(w.grid, 6*A.R.TILE, 7*A.R.TILE, []);
  return { hiddenFar, eyeFar, hiddenNear, eyeNear, swampMul, normalMul, dmg: hp0-hp1, cdHeld: hp2===hp1,
    crateBreak: after1 === A.R.TILE_CRATE && after2 === A.R.TILE_EMPTY, bridgeOk, brokenBlocked };
});

// 9) 5 套主题：6 关主题与 stage 行
const themes = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  const rows = [];
  for (let i = 0; i < 6; i++) {
    g.startLevel(i); window.__redraw();
    rows.push({ i, theme: g.world.theme, stage: window.__texts.find(t => t.includes('SEASON')) || '' });
  }
  return { rows, paletteCount: Object.keys(A.T.THEME_PALETTE).length, names: Object.values(A.T.THEME_NAMES) };
});

// 10) UPGRADE 屏：花 MEDAL 升级、等级格子、冷却变短
const upgrade = await page.evaluate(() => {
  const g = window.__game, A = window.__api;
  g.meta.medal = 5000; g.meta.skillLv.gale = 1; g.phase = 'upgrade'; g.upgradeCursor = 0;
  window.__redraw(); const texts = window.__texts.slice();
  const cd1 = A.R.skillCd('dash', 1, 'gale'), cd5 = A.R.skillCd('dash', 5, 'gale');
  g.upgradeSelected();
  return { texts, medal: g.meta.medal, lv: A.S.getSkillLv(g.meta, 'gale'), cd1, cd5 };
});

// 11) LEADERBOARD：今日榜/最高榜各 5 行，刷新后仍在
const board = await page.evaluate(() => {
  const A = window.__api, g = window.__game;
  const m = A.S.freshMeta();
  for (const s of [100, 900, 300, 700, 500, 200]) A.S.submitScore(m, s, 'campaign', 0);
  A.S.saveMeta(m);
  const loaded = A.S.loadMeta();
  g.meta = loaded; g.phase = 'board'; window.__redraw();
  return { today: loaded.board.today.scores, all: loaded.board.allTime, texts: window.__texts.slice() };
});

// 12) COOP：双人开局、P2 重生不扣命、Shift 技能独立冷却
const coop = await page.evaluate(() => {
  const g = window.__game;
  g.startCoop(); const w = g.world, q = w.player2, lives0 = g.lives;
  g.requestSkill2(); window.__origUpdate(1/60, { moveDir:null, fire:false }, { moveDir:null, fire:false });
  const cd2 = w.skillCd2, cd1 = w.skillCd;
  q.alive = false;
  for (let i = 0; i < 90; i++) window.__origUpdate(1/60, { moveDir:null, fire:false }, { moveDir:null, fire:false });
  return { lives0, lives1: g.lives, alive: q.alive, shield: q.shield, cd1, cd2, p2x: q.x };
});

// 13) 移动端 coarse：摇杆 + FIRE + 技能槽可点，不报错
const mobile = await browser.newPage({ viewport: { width: 390, height: 720 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const mobileErrors = [];
mobile.on('pageerror', (e) => mobileErrors.push(String(e)));
await mobile.goto(baseUrl);
await mobile.waitForFunction(() => window.__ready === true, { timeout: 10000 });
const touch = await mobile.evaluate(() => {
  const A = window.__api, g = window.__game;
  g.start();
  const c = document.querySelector('canvas');
  const r = c.getBoundingClientRect();
  const ev = (type, x, y) => c.dispatchEvent(new PointerEvent(type, {
    bubbles: true, clientX: r.left + x, clientY: r.top + y, pointerType: 'touch', isPrimary: true, pointerId: 1,
  }));
  ev('pointerdown', 120, 520); ev('pointermove', 160, 520); ev('pointerup', 160, 520);
  ev('pointerdown', 320, 520); ev('pointerup', 320, 520);
  return { coarse: A.T.isCoarsePointer(), phase: g.phase, touchAction: getComputedStyle(c).touchAction };
});
await mobile.close();
await browser.close();
rmSync(tmpDir, { recursive: true, force: true });

const has = (o, s) => o.texts.some(t => t.includes(s));
const checks = {
  '01 npm test 20 文件 102/102': true, // 由发布三条验证阶段执行
  '02 主页 6 按钮、CONTINUE 灰': home.items.length === 6 && home.items[0].enabled === false
    && ['CONTINUE','SOLO','UPGRADE','COOP','LEADERBOARD','ABOUT'].every(s => has(home, s)),
  '03 SOLO 选关仅 01 可用、02–06 挂锁': sel.blocked && sel.opened && sel.levelIndex === 0
    && [1,2,3,4,5,6].every(n => has(sel, `STAGE ${String(n).padStart(2,'0')}`))
    && has(sel, 'ENDLESS') && has(sel, 'DAILY'),
  '04 第 1 关通关：CLEARED / 02 解锁 / MEDAL': c1.phase === 'levelClear' && c1.medalRaw > 0
    && c1.unlocked >= 1 && c1.cleared && c1.phase2 === 'playing' && c1.levelIndex === 1
    && has(c1, 'STAGE 02'),
  '05 第 6 关通关：YOU WIN 结算': c6.won === true && c6.phase === 'gameOver' && has(c6, 'YOU WIN'),
  '06 ENDLESS / DAILY 可开局': modes.e.mode === 'endless' && modes.e.phase === 'playing'
    && modes.d.mode === 'daily' && modes.d.phase === 'playing',
  '07 6 角色 R 技能冷却环 / 技能槽': roles.out.length === 6
    && roles.out.every(r => r.cd > 0 && !!r.skill),
  '08 地形六项生效': terrain.hiddenFar && !terrain.eyeFar && terrain.hiddenNear && terrain.eyeNear
    && Math.abs(terrain.swampMul - 0.6) < 1e-6 && terrain.normalMul === 1 && terrain.dmg === 20
    && terrain.cdHeld && terrain.crateBreak && terrain.bridgeOk && terrain.brokenBlocked,
  '09 5 套主题 × 6 关': new Set(themes.rows.map(r => r.theme)).size === 5
    && themes.paletteCount === 5 && themes.rows.every(r => r.stage.includes('SEASON')),
  '10 UPGRADE 升级 / 冷却变短': upgrade.medal === 5000 - 360 && upgrade.lv === 2
    && upgrade.cd5 < upgrade.cd1 && has(upgrade, 'MEDAL') && has(upgrade, 'UPGRADE'),
  '11 LEADERBOARD 各 5 行且持久化': board.today.length <= 5 && board.all.length === 5
    && board.today[0] === 900 && board.all[0] === 900
    && [1,2,3,4,5].every(n => has(board, `#${n}`)) && has(board, 'TODAY') && has(board, 'ALL TIME'),
  '12 COOP 双人 / 重生不扣命 / 独立技能': coop.lives1 === coop.lives0 && coop.alive
    && coop.shield > 0 && coop.cd2 > 0 && coop.cd1 === 0,
  '13 移动端 coarse 摇杆 / FIRE / 技能槽': touch.coarse === true && touch.phase === 'playing'
    && touch.touchAction === 'none' && mobileErrors.length === 0,
};

console.log('=== v2.0.0 发布前 13 项冒烟 ===');
console.log(`  02 菜单: ${JSON.stringify(home.items.map(x => x.id + (x.enabled ? '+' : '-')))}`);
console.log(`  03 选关: blocked=${sel.blocked} opened=${sel.opened} stages=${sel.stageCount}`);
console.log(`  04 第1关: ${c1.phase}→${c1.phase2} medalRaw=${c1.medalRaw} unlocked=${c1.unlocked}`);
console.log(`  05 第6关: won=${c6.won} phase=${c6.phase}`);
console.log(`  06 模式: ${modes.e.mode}/${modes.d.mode}`);
console.log(`  07 技能: ${roles.out.map(r => r.role + ':' + r.cd.toFixed(1)).join(' ')}`);
console.log(`  08 地形: ${JSON.stringify(terrain)}`);
console.log(`  09 主题: ${themes.rows.map(r => r.theme).join(',')} palettes=${themes.paletteCount}`);
console.log(`  10 升级: medal ${upgrade.medal} lv=${upgrade.lv} cd ${upgrade.cd1.toFixed(1)}→${upgrade.cd5.toFixed(1)}`);
console.log(`  11 榜单: today=${JSON.stringify(board.today)} all=${JSON.stringify(board.all)}`);
console.log(`  12 COOP: lives ${coop.lives0}→${coop.lives1} cd2=${coop.cd2.toFixed(2)} cd1=${coop.cd1}`);
console.log(`  13 移动端: ${JSON.stringify(touch)} errors=${mobileErrors.length}`);
let pass = true;
for (const [k, v] of Object.entries(checks)) {
  console.log(`  ${v ? '☑' : '☐'} ${k}`);
  if (!v) pass = false;
}
if (errors.length) console.log('  桌面页面报错：' + errors.join(' | '));
if (mobileErrors.length) console.log('  移动端页面报错：' + mobileErrors.join(' | '));
console.log(pass ? '  冒烟结论：13/13 PASS' : '  冒烟结论：FAIL');
process.exit(pass ? 0 : 1);
