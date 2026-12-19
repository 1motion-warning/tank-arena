import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { Game } from '../src/game/game';
import { fire } from '../src/game/systems/combat';
import {
  applyPowerup, HEAL_AMOUNT, MAX_PICKUPS, POWER_DMG_MUL, POWER_SPEED_MUL, POWER_TIME,
  RUSH_RATE_MUL, RUSH_TIME, SCRAP_AMOUNT, maybeDropPowerup,
} from '../src/game/systems/powerup';
import { TILE, TILE_BRICK } from '../src/game/rules';
import type { GameEvents, LevelData, Powerup } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
}
const mk = (type: Powerup['type']): Powerup => ({ id: 1, type, x: 0, y: 0, ttl: 12 });
const idle = { moveDir: null, fire: false } as const;

describe('pickups (T-040a)', () => {
  it('医疗包：固定 +30 HP，不超上限', () => {
    const w = makeWorld();
    w.player.hp = 40;
    applyPowerup(w, mk('heal'));
    expect(w.player.hp).toBe(40 + HEAL_AMOUNT);
    w.player.hp = w.player.maxHp - 5;
    applyPowerup(w, mk('heal'));
    expect(w.player.hp).toBe(w.player.maxHp);
  });

  it('SCRAP 箱：累到 world.scrapGain，Game.update 取走并入账', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    applyPowerup(w, mk('scrap'));
    expect(w.scrapGain).toBe(SCRAP_AMOUNT);
    g.update(1 / 60, idle);
    expect(g.scrap).toBe(SCRAP_AMOUNT);
    expect(w.scrapGain).toBe(0);
  });

  it('POWER / RUSH：设置计时，后拾取覆盖为满时长', () => {
    const w = makeWorld();
    applyPowerup(w, mk('power'));
    expect(w.powerTimer).toBe(POWER_TIME);
    w.powerTimer = 2;
    applyPowerup(w, mk('power'));
    expect(w.powerTimer).toBe(POWER_TIME);

    applyPowerup(w, mk('rush'));
    expect(w.rushTimer).toBe(RUSH_TIME);
    w.rushTimer = 1;
    applyPowerup(w, mk('rush'));
    expect(w.rushTimer).toBe(RUSH_TIME);
  });

  it('POWER：伤害 ×1.25、弹速 ×1.15', () => {
    const w = makeWorld();
    w.powerTimer = POWER_TIME;
    w.player.cd = 0;
    fire(w, w.player);
    const b = w.bullets[0];
    expect(b.dmg ?? 0).toBeCloseTo(w.player.dmg * POWER_DMG_MUL, 5);
    expect(b.speed).toBeCloseTo(w.player.bulletSpeed * POWER_SPEED_MUL, 5);
  });

  it('RUSH：射速 ×1.15（冷却变短），计时结束后恢复', () => {
    const w = makeWorld();
    w.rushTimer = RUSH_TIME;
    w.player.cd = 0;
    fire(w, w.player);
    expect(w.player.cd).toBeCloseTo(w.player.fireRate / RUSH_RATE_MUL, 5);

    w.rushTimer = 0;
    w.player.cd = 0;
    w.bullets.length = 0;
    fire(w, w.player);
    expect(w.player.cd).toBeCloseTo(w.player.fireRate, 5);
  });

  it('护盾：取较长值，不缩短已有护盾', () => {
    const w = makeWorld();
    w.player.shield = 20;
    applyPowerup(w, mk('shield'));
    expect(w.player.shield).toBe(20);
  });

  it('同屏最多 2 个道具', () => {
    const w = makeWorld();
    w.powerups.push(mk('heal'), mk('shield'));
    for (let i = 0; i < 50; i++) maybeDropPowerup(w, 100, 100);
    expect(w.powerups.length).toBe(MAX_PICKUPS);
  });

  it('落在不可站立格时顺延到最近可站立格', () => {
    const w = makeWorld();
    w.grid[12][4] = TILE_BRICK;
    (w.rng as unknown as { next: () => number }).next = () => 0;
    maybeDropPowerup(w, 4 * TILE + 8, 12 * TILE + 8);
    expect(w.powerups.length).toBe(1);
    const p = w.powerups[0];
    const tx = Math.floor((p.x + 8) / TILE);
    const ty = Math.floor((p.y + 8) / TILE);
    expect(w.grid[ty][tx]).not.toBe(TILE_BRICK);
  });
});
