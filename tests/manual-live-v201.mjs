/**
 * v2.0.1 线上验证（dsh 上线清单 10 项）。
 * 用法：node tests/manual-live-v201.mjs
 * 依赖：npx playwright 缓存 + 本机 Edge。
 */
import { createRequire } from 'node:module';

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

const URL = 'https://tank-arena-14008.app.workbuddy.host/?sharecode=WX5EVADOJX';
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const browser = await chromium.launch({ headless: true, executablePath: EDGE });

function watch(ctx) {
  const log = { requests: [], bad: [], errors: [] };
  ctx.on('request', (r) => log.requests.push(r.url()));
  ctx.on('response', (r) => { if (r.status() >= 400) log.bad.push(`${r.status()} ${r.url()}`); });
  ctx.on('page', (p) => {
    p.on('pageerror', (e) => log.errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text()); });
  });
  return log;
}

async function texts(page) {
  await page.evaluate(() => { window.__texts = []; });
  await page.waitForTimeout(160);
  return page.evaluate(() => Array.from(new Set(window.__texts)));
}

async function logicalPoint(page, x, y) {
  return page.evaluate(([lx, ly]) => {
    const r = document.querySelector('#c').getBoundingClientRect();
    return { x: r.left + (lx / 960) * r.width, y: r.top + (ly / 640) * r.height };
  }, [x, y]);
}
async function clickAt(page, x, y) {
  const p = await logicalPoint(page, x, y);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(200);
}
async function tapAt(page, x, y) {
  const p = await logicalPoint(page, x, y);
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(200);
}

const out = {};

// ---------- 桌面 ----------
const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
await desktop.addInitScript(() => {
  window.__texts = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) {
    window.__texts.push(String(t));
    return orig.call(this, t, ...rest);
  };
});
const dlog = watch(desktop);
const page = await desktop.newPage();
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('#c', { timeout: 20000 });
await page.waitForTimeout(900);

const home = await texts(page);
out.home = {
  title: home.includes('tank-arena'),
  sixButtons: ['继续游戏  ·  无存档', '单人模式  ·  选择关卡', '技能升级', '双人同屏  ·  2 人', '排行榜', '关于']
    .every((s) => home.includes(s)),
  version: home.find((t) => t.includes('v2.0')) || '',
};
await page.screenshot({ path: 'shot-live-home-v201.png' });

// SOLO → 选关 → 第 1 关
await clickAt(page, 480, 287);
const selectTexts = await texts(page);
out.solo = { stageSelect: selectTexts.includes('STAGE SELECT'), stage01: selectTexts.includes('STAGE 01') };
await clickAt(page, 284, 220);
await page.waitForTimeout(600);
const playTexts = await texts(page);
out.play = { stage01: playTexts.some((t) => t.includes('STAGE 01')), hasBase: playTexts.some((t) => t.includes('BASE')) };
out.saved = await page.evaluate(() => {
  const raw = localStorage.getItem('tank-arena.save.v3');
  if (!raw) return null;
  const m = JSON.parse(raw);
  return { started: m.started, unlocked: m.unlocked, cleared: m.cleared, medal: m.medal };
});
await page.screenshot({ path: 'shot-live-stage01-v201.png' });

// UPGRADE 页面
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(700);
await clickAt(page, 480, 331);
const upTexts = await texts(page);
out.upgrade = { title: upTexts.includes('UPGRADE'), max: upTexts.includes('MAX'), medal: upTexts.some((t) => t.includes('MEDAL')) };
await page.screenshot({ path: 'shot-live-upgrade-v201.png' });

// LEADERBOARD + 刷新持久化
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(700);
await clickAt(page, 480, 419);
const boardTexts = await texts(page);
out.board = { title: boardTexts.includes('LEADERBOARD'), today: boardTexts.some((t) => t.includes('TODAY')) };
await page.reload({ waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(700);
await clickAt(page, 480, 419);
const board2 = await texts(page);
out.board.persistAfterReload = board2.includes('LEADERBOARD');

// COOP
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(700);
await clickAt(page, 480, 375);
await page.waitForTimeout(500);
const coopTexts = await texts(page);
out.coop = { p2: coopTexts.includes('P2'), stage: coopTexts.some((t) => t.includes('STAGE')) };

// ?mode=endless
const endlessPage = await desktop.newPage();
await endlessPage.goto(URL + '&mode=endless', { waitUntil: 'load', timeout: 60000 });
await endlessPage.waitForTimeout(700);
const endlessTexts = await texts(endlessPage);
out.endless = { endless: endlessTexts.some((t) => t.includes('ENDLESS')), stage: endlessTexts.some((t) => t.includes('STAGE')) };
await endlessPage.close();

out.network = { requests: dlog.requests.map((u) => u.replace(URL.split('?')[0], '<host>')), bad: dlog.bad, errors: dlog.errors };
await desktop.close();

// ---------- 手机 ----------
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
});
await mobile.addInitScript(() => {
  window.__texts = [];
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...rest) {
    window.__texts.push(String(t));
    return orig.call(this, t, ...rest);
  };
});
const mlog = watch(mobile);
const mp = await mobile.newPage();
await mp.goto(URL, { waitUntil: 'load', timeout: 60000 });
await mp.waitForTimeout(900);
await tapAt(mp, 480, 287);
await tapAt(mp, 284, 220);
await mp.waitForTimeout(700);
const mobileTexts = await texts(mp);
out.mobile = {
  fire: mobileTexts.includes('FIRE'),
  stage: mobileTexts.some((t) => t.includes('STAGE')),
  noHorizontalScroll: await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
  coarse: await mp.evaluate(() => window.matchMedia('(pointer: coarse)').matches),
  errors: mlog.errors,
};
await mp.screenshot({ path: 'shot-live-mobile-v201.png' });
await mobile.close();

await browser.close();
console.log(JSON.stringify(out, null, 2));
