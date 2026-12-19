/** 生成改前/改后并排对比图 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const req = createRequire(
  'C:/Users/王誉霖/AppData/Local/npm-cache/_npx/6304770a6992a137/node_modules/playwright/package.json',
);
const { chromium } = req('playwright');

const beforePath = 'C:/Users/王誉霖/WorkBuddy/2026-12-18-16-56-07/shot-before.png';
const afterPath = 'C:/Users/王誉霖/projects/tank-arena/shot-after.png';
const outPath = 'C:/Users/王誉霖/projects/tank-arena/shot-compare.png';

const toDataUrl = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
const before = toDataUrl(beforePath);
const after = toDataUrl(afterPath);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{background:#e9e9e6;font-family:Arial,sans-serif;padding:16px}
.wrap{display:flex;gap:16px}
.card{background:#fff;border:2px solid #111;padding:8px;box-shadow:2px 2px 0 #111}
.card img{display:block;width:640px;height:560px}
h1{font-size:17px;font-weight:800;letter-spacing:1px;margin-bottom:12px;border-bottom:3px solid #111;padding-bottom:8px}
.lbl{font-size:13px;font-weight:700;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center}
.tag{font-size:11px;padding:2px 8px;border:1px solid #111;border-radius:10px}
.ok{background:#111;color:#fff}
</style></head><body>
<h1>T-011 零视觉变化验证　|　改前 (v1.0.0) vs 改后 (STYLE 重构)　·　同 seed 20261219 / 同 90 帧　·　像素差异 0</h1>
<div class="wrap">
  <div class="card"><div class="lbl"><span>改前 · 存档点 2903b13</span><span class="tag">BASELINE</span></div><img src="${before}"></div>
  <div class="card"><div class="lbl"><span>改后 · STYLE 重构 edaab8f</span><span class="tag ok">PIXEL-IDENTICAL</span></div><img src="${after}"></div>
</div></body></html>`;

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
});
const page = await browser.newPage({ viewport: { width: 1320, height: 660 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.screenshot({ path: outPath, fullPage: true });
await browser.close();
console.log('对比图已生成 → ' + outPath);
