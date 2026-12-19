import { Game } from './game/game';
import { Renderer } from './render/renderer';
import { Sfx } from './audio/audio';
import { Input, inRect, toLogicalPoint } from './core/input';
import { startLoop } from './core/loop';
import { attachBestPersistence } from './core/save';
import { PAUSE_BTN, SKILL_TILES, isCoarsePointer } from './render/theme';

const canvas = document.getElementById('c');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('找不到 canvas#c');

const game = new Game();

// ===== 模式 / 种子（T-014）=====
function toSeed(s: string): number {
  const n = Number(s);
  if (Number.isFinite(n) && n > 0) return Math.floor(n);
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
}

{
  const p = new URLSearchParams(location.search);
  const modeParam = p.get('mode');
  const seedParam = p.get('seed');
  if (modeParam === 'endless') {
    game.configure({ mode: 'endless' });
  } else if (modeParam === 'daily' || seedParam !== null) {
    const key = seedParam ?? todayKey();
    game.configure({ mode: 'daily', seed: toSeed(key), dailyKey: key });
  }
}

const renderer = new Renderer(canvas);
const sfx = new Sfx();
const input = new Input();
input.attachTouch(canvas);

input.setUiHitTest((x, y) => {
  if (game.phase !== 'playing') return false;
  if (SKILL_TILES.some(t => inRect(t, x, y))) return true;
  return isCoarsePointer() && inRect(PAUSE_BTN, x, y);
});

// 触摸也能开始/继续/重开
canvas.addEventListener('pointerdown', (e) => {
  if (game.phase === 'playing') {
    const p = toLogicalPoint(canvas, e);
    for (const t of SKILL_TILES) {
      if (inRect(t, p.x, p.y)) { game.requestSkill(t.id); return; }
    }
    if (isCoarsePointer() && inRect(PAUSE_BTN, p.x, p.y)) { game.togglePause(); return; }
  }
  if (game.phase === 'menu' || game.phase === 'levelClear' || game.phase === 'gameOver') {
    game.confirm();
  } else if (game.phase === 'paused') {
    game.togglePause();
  }
});

// 切后台 / 切标签页：自动暂停并立刻停 BGM
// （rAF 在后台停转，phase 监听不会执行，所以这里直接调 setBgm）
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') {
    game.togglePause();
    sfx.setBgm(false);
  }
});

attachBestPersistence(game);

input.onKeyDown((k) => {
  sfx.unlock();
  if (k === 'enter') game.confirm();
  else if (k === 'p') game.togglePause();
  else if (k === '1') game.requestSkill('dash');
  else if (k === '2') game.requestSkill('mine');
  else if (k === '3') game.requestSkill('artillery');
  else if (k === '4') game.requestSkill('slow');
});
window.addEventListener('pointerdown', () => sfx.unlock());

game.bus.on('tank:fire', () => sfx.play('fire'));
game.bus.on('tile:hit', () => sfx.play('hit'));
game.bus.on('tank:destroyed', () => sfx.play('boom'));
game.bus.on('base:destroyed', () => sfx.play('boom'));
game.bus.on('powerup:pickup', () => sfx.play('pickup'));

let lastPhase = game.phase;
startLoop(
  (dt) => {
    game.update(dt, input.intent);
    if (game.phase !== lastPhase) {
      lastPhase = game.phase;
      sfx.setBgm(game.phase === 'playing');
    }
  },
  () => renderer.draw(game),
);
