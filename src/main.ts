import { Game } from './game/game';
import { Renderer } from './render/renderer';
import { Sfx } from './audio/audio';
import { Input } from './core/input';
import { startLoop } from './core/loop';
import { attachBestPersistence } from './core/save';

const canvas = document.getElementById('c');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('找不到 canvas#c');

const game = new Game();
const renderer = new Renderer(canvas);
const sfx = new Sfx();
const input = new Input();
input.attachTouch(canvas);

// 触摸也能开始/继续/重开
canvas.addEventListener('pointerdown', () => {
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
