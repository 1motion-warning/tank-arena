/**
 * 确定性战斗截图：用 Playwright + 虚拟时钟驱动主循环跑固定帧数。
 * 固定 Rng seed 与 Math.random，使改前/改后两版可逐像素可比。
 *
 * 用法：node tests/shoot-battle.mjs <输出png> [源码根目录]
 *   - 源码根目录省略时用当前项目 src/
 *   - 传入 git 存档点导出的 src 目录则可截"改前"版本
 */
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';

const outPng = process.argv[2] || 'shot-battle.png';
const srcRoot = process.argv[3] || resolve('src');

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

// 1) 把该版本的 main.ts 打包成单文件 IIFE（记录当前源码状态）
const result = await build({
  entryPoints: [resolve(srcRoot, 'main.ts')],
  bundle: true,
  format: 'iife',
  write: false,
  platform: 'browser',
  target: 'es2020',
  logLevel: 'silent',
});
const bundleJs = result.outputFiles[0].text;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;padding:0;background:#fff}
canvas{display:block}
</style></head><body>
<canvas id="c" width="640" height="560"></canvas>
<script>${bundleJs}</script>
</body></html>`;

const tmpDir = mkdtempSync(resolve(tmpdir(), 'tank-shot-'));
const htmlPath = resolve(tmpDir, 'index.html');
writeFileSync(htmlPath, html, 'utf-8');

// 2) 虚拟时钟：注入固定 seed + 可控 rAF，让游戏停在确定的第 N 帧
const SEED = 20261219;
const FRAMES = 90; // 进入战斗后跑 90 帧（1.5 秒游戏时间）

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 640, height: 560 }, deviceScaleFactor: 1 });

await page.addInitScript(({ seed, frames }) => {
  // 固定 Date.now → 固定 Rng seed
  const REAL_NOW = Date.now;
  Date.now = () => seed;
  // 固定 Math.random（部分绘制/特效可能用到）
  let s = seed >>> 0;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // 虚拟 performance.now：每帧 +16.67ms
  let vtime = 0;
  performance.now = () => vtime;
  // 用队列控制 rAF：存回调，由 window.__tick 手动推进
  let queue = [];
  window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
  window.__tick = (n) => {
    for (let i = 0; i < n; i++) {
      const batch = queue; queue = [];
      vtime += 1000 / 60;
      for (const cb of batch) cb(vtime);
    }
  };
  window.__FRAMES = frames;
  window.__REAL_NOW = REAL_NOW;
}, { seed: SEED, frames: FRAMES });

await page.goto('file://' + htmlPath.replace(/\\/g, '/'));
// 先跑 1 帧让菜单绘制出来
await page.evaluate(() => window.__tick(1));
// 按 Enter 进入战斗
await page.keyboard.press('Enter');
// 再跑固定帧数
await page.evaluate((n) => window.__tick(n), FRAMES);
// 截整个 canvas
const canvas = await page.$('#c');
await canvas.screenshot({ path: outPng });

await browser.close();
rmSync(tmpDir, { recursive: true, force: true });
console.log(`截图完成 → ${outPng} (seed=${SEED}, frames=${FRAMES})`);
