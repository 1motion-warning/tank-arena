import { Game } from './game/game';
import { Renderer } from './render/renderer';
import { Sfx } from './audio/audio';
import { Input, inRect, toLogicalPoint } from './core/input';
import { startLoop } from './core/loop';
import { attachBestPersistence, markCleared, saveMeta, submitScore } from './core/save';
import {
  LEVEL_EXTRA_BTN, MENU_ROLE_BTN, PAUSE_BTN, SKILL_TILE, isCoarsePointer,
  levelCardAt, menuItemAt, roleIndexAt,
} from './render/theme';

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
  if (inRect(SKILL_TILE, x, y)) return true;
  return isCoarsePointer() && inRect(PAUSE_BTN, x, y);
});

// 触摸也能开始/继续/重开
canvas.addEventListener('pointerdown', (e) => {
  const p = toLogicalPoint(canvas, e);

  if (game.phase === 'playing') {
    if (inRect(SKILL_TILE, p.x, p.y)) { game.requestSkill(); return; }
    if (isCoarsePointer() && inRect(PAUSE_BTN, p.x, p.y)) { game.togglePause(); return; }
  }

  if (game.phase === 'menu') {
    if (inRect(MENU_ROLE_BTN, p.x, p.y)) { game.openRoleSelect(); return; }
    const idx = menuItemAt(p.x, p.y);
    if (idx >= 0) { game.menuIndex = idx; game.activateMenu(); }
    return;
  }

  if (game.phase === 'roleSelect') {
    const idx = roleIndexAt(p.x, p.y);
    if (idx >= 0) game.roleCursor = idx;
    game.confirmRole();
    return;
  }

  if (game.phase === 'levelSelect') {
    const idx = levelCardAt(p.x, p.y);
    if (idx >= 0) { game.levelCursor = idx; game.selectLevel(); return; }
    if (inRect(LEVEL_EXTRA_BTN.endless, p.x, p.y)) { game.startEndless(); return; }
    if (inRect(LEVEL_EXTRA_BTN.daily, p.x, p.y)) { game.startDaily(); return; }
    return;
  }

  if (game.phase === 'upgrade') {
    const row = Math.floor((p.y - 116) / 66);
    if (p.x >= 120 && p.x <= 840 && p.y >= 116 && row >= 0 && row < 6) {
      game.upgradeCursor = row;
      game.upgradeSelected();
    } else {
      game.back();
    }
    return;
  }

  if (game.phase === 'board' || game.phase === 'about') { game.back(); return; }

  if (game.phase === 'levelClear' || game.phase === 'gameOver') game.confirm();
  else if (game.phase === 'paused') game.togglePause();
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

game.bus.on('level:clear', (p) => { markCleared(game.meta, p.level); saveMeta(game.meta); });
game.bus.on('game:over', (p) => {
  submitScore(game.meta, p.score, p.mode, p.level);
  game.best = Math.max(game.best, game.meta.best);
  saveMeta(game.meta);
});

input.onKeyDown((k) => {
  sfx.unlock();
  if (k === 'enter') game.confirm();
  else if (k === 'p') game.togglePause();
  else if (k === 'r') game.requestSkill();
  else if (k === 'shift') game.requestSkill2();
  else if (k === 'c') game.openRoleSelect();
  else if (k === 'escape') game.back();
  else if (k === 'arrowup' || k === 'w') game.nav(-1, 0);
  else if (k === 'arrowdown' || k === 's') game.nav(1, 0);
  else if (k === 'arrowleft' || k === 'a') game.nav(0, -1);
  else if (k === 'arrowright' || k === 'd') game.nav(0, 1);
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
    const i1 = game.coop ? input.intentP1 : input.intent;
    const i2 = game.coop ? input.intentP2 : null;
    game.update(dt, i1, i2);
    if (game.phase !== lastPhase) {
      lastPhase = game.phase;
      sfx.setBgm(game.phase === 'playing');
    }
  },
  () => renderer.draw(game),
);
