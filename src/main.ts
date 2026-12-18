import { Game } from './game/game';
import { Renderer } from './render/renderer';
import { Sfx } from './audio/audio';
import { Input } from './core/input';
import { startLoop } from './core/loop';
import { attachBestPersistence } from './core/save';
import { drawBestBadge } from './ui/bestBadge';

const canvas = document.getElementById('c');
if (!(canvas instanceof HTMLCanvasElement)) throw new Error('找不到 canvas#c');

const game = new Game();
attachBestPersistence(game);
const renderer = new Renderer(canvas);
const sfx = new Sfx();
const input = new Input();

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

startLoop(
  (dt) => game.update(dt, input.intent),
  () => {
    renderer.draw(game);
    drawBestBadge(canvas, game);
  },
);
