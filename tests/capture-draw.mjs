// 绘图指令捕获器：注入假 Canvas ctx，把 Renderer.draw() 的所有绘图指令记录成 JSON。
// 用于验证 STYLE 重构是"零视觉变化"：重构前后指令日志应逐字节一致。
// 用法: node tests/capture-draw.mjs <输出文件>
import { writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const outFile = process.argv[2] || 'draw-baseline.json';
// 可选：用存档点的源码目录做基线（对比重构前后）
const srcRoot = process.argv[3] ? resolve(process.argv[3]) : resolve('src');

// 用一个 Proxy 假装成 CanvasRenderingContext2D：
// - 所有方法调用 → 记录 method + 参数
// - 所有属性赋值 (fillStyle/lineWidth/...) → 记录 set + 值
const log = [];
const ctx = new Proxy({}, {
  get(_t, prop) {
    if (prop === 'measureText') {
      return (text) => { log.push(['measureText', String(text)]); return { width: String(text).length * 6 }; };
    }
    if (prop === 'canvas') return { width: 640, height: 560 };
    // 属性读取：返回记录值或 0
    return (...args) => { log.push([String(prop), ...args]); };
  },
  set(_t, prop, value) {
    log.push(['set:' + String(prop), value]);
    return true;
  },
});

const fakeCanvas = {
  getContext: () => ctx,
  width: 640,
  height: 560,
};

// 动态 import 当前源码编译后的 renderer —— 但我们直接跑 TS 不行，需借助 esbuild 转译。
// 这里用 vite 的 esbuild 依赖把 renderer.ts 及相关模块打成临时 ESM。
const { build } = await import('esbuild');
const tmpEntry = resolve('tests/__capture_entry.ts');
const tmpOut = resolve('tests/__capture_bundle.mjs');
await build({
  stdin: {
    contents: `
      export { Renderer } from '${srcRoot.replace(/\\/g, '/')}/render/renderer';
    `,
    resolveDir: resolve('tests'),
    sourcefile: '__capture_entry.ts',
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmpOut,
  logLevel: 'silent',
});

const { Renderer } = await import(pathToFileURL(tmpOut).href);

// 构造一个"覆盖所有绘制分支"的固定 Game 对象（不依赖随机数）
const mkTank = (id, team, kind, x, y, dir, shield) => ({
  id, team, kind, x, y, dir, shield, alive: true,
  speed: 0, hp: 1, cd: 0, fireRate: 1, bulletSpeed: 1, maxBullets: 1, aiTimer: 0,
});
const grid = Array.from({ length: 13 }, () => Array(13).fill(0));
const brickMask = Array.from({ length: 13 }, () => Array(13).fill(0));
// 铺满各类地形，确保 drawWalls 全分支被覆盖
grid[1][1] = 1; grid[1][2] = 2; grid[1][3] = 3; grid[1][4] = 4; grid[6][6] = 5;
brickMask[1][1] = 15;

const level = { enemyQueue: ['normal', 'normal', 'fast', 'fast', 'heavy'] };
const world = {
  grid, brickMask, level,
  player: mkTank(1, 'player', 'player', 64, 192, 1, 2.5),
  enemies: [
    mkTank(2, 'enemy', 'normal', 16, 16, 0, 0),
    mkTank(3, 'enemy', 'fast', 176, 16, 2, 0),
    mkTank(4, 'enemy', 'heavy', 96, 48, 3, 0),
  ],
  bullets: [{ id: 10, x: 80, y: 100, dir: 1, speed: 1, team: 'player', ownerId: 1, alive: true }],
  powerups: [
    { id: 20, type: 'shield', x: 40, y: 80, ttl: 10 },
    { id: 21, type: 'doubleShot', x: 120, y: 80, ttl: 10 },
    { id: 22, type: 'grenade', x: 200, y: 80, ttl: 2.5 },
  ],
  particles: [{ x: 60, y: 60, vx: 0, vy: 0, life: 0.5, max: 1, color: '#000' }],
  spawnIndex: 2, spawnTimer: 0, shake: 0.8, baseDestroyed: false,
  doubleShot: 5.3, nextId: 30, rng: {}, bus: { on() {} },
};

const game = {
  phase: 'playing', levelIndex: 0, score: 1234, best: 5678, lives: 2,
  time: 65.43, kills: { normal: 2, fast: 1, heavy: 1 }, won: false, world,
};

// 固定随机数：消除 drawField 里 shake 抖动的 Math.random，保证可复现
Math.random = () => 0.5;

const renderer = new Renderer(fakeCanvas);
renderer.draw(game);

// 也截一份暂停态（覆盖 overlayAlpha 分支）
log.push(['=== PAUSED ===']);
game.phase = 'paused';
renderer.draw(game);

// 再截一份菜单态（覆盖 drawMenu）
log.push(['=== MENU ===']);
game.phase = 'menu';
renderer.draw(game);

// 规范化 rgba 字符串里的空格：'rgba(251, 251, 248, 0.88)' 与 'rgba(251,251,248,0.88)' 渲染等价
const normalize = (v) => (typeof v === 'string' && v.startsWith('rgba(')) ? v.replace(/\s+/g, '') : v;
const normalized = log.map((row) => row.map(normalize));
writeFileSync(outFile, JSON.stringify(normalized, null, 1), 'utf-8');
rmSync(tmpOut, { force: true }); // 清理临时打包产物
console.log(`捕获 ${log.length} 条绘图指令 → ${outFile}`);
