import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { fire } from '../src/game/systems/combat';
import {
  DOUBLE_SHOT_TIME, GRENADE_RADIUS, maybeDropPowerup, updatePowerups,
} from '../src/game/systems/powerup';
import { ENEMY_STATS, shieldPickupTime } from '../src/game/rules';
import type { GameEvents, LevelData, Powerup, PowerupType } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
}

function forceRng(w: World, value: number): void {
  (w.rng as unknown as { next: () => number }).next = () => value;
}

describe('powerup drop', () => {
  it('概率命中时掉落 1 个道具，未命中不掉', () => {
    const w = makeWorld();
    forceRng(w, 0);
    maybeDropPowerup(w, 100, 100);
    expect(w.powerups).toHaveLength(1);

    const w2 = makeWorld();
    forceRng(w2, 0.99);
    maybeDropPowerup(w2, 100, 100);
    expect(w2.powerups).toHaveLength(0);
  });

  it('掉落坐标被夹在场地内', () => {
    const w = makeWorld();
    forceRng(w, 0);
    maybeDropPowerup(w, 2, 2);
    expect(w.powerups[0].x).toBeGreaterThanOrEqual(0);
    expect(w.powerups[0].y).toBeGreaterThanOrEqual(0);
  });
});

describe('powerup pickup', () => {
  it('拾取护盾：护盾时间 = shieldPickupTime(shieldLv)', () => {
    const w = makeWorld();
    const p: Powerup = { id: 1, type: 'shield', x: w.player.x, y: w.player.y, ttl: 12 };
    w.powerups.push(p);
    let picked: PowerupType | null = null;
    w.bus.on('powerup:pickup', (e) => { picked = e.type; });

    updatePowerups(w, 1 / 60);

    expect(w.player.shield).toBeCloseTo(shieldPickupTime(1));
    expect(w.powerups).toHaveLength(0);
    expect(picked).toBe('shield');
  });

  it('双发：允许玩家同时存在 2 发子弹', () => {
    const w = makeWorld();
    w.doubleShot = DOUBLE_SHOT_TIME;

    w.player.cd = 0;
    fire(w, w.player);
    w.player.cd = 0;
    fire(w, w.player);

    expect(w.bullets.filter(b => b.ownerId === w.player.id)).toHaveLength(2);

    const w2 = makeWorld();
    w2.player.cd = 0;
    fire(w2, w2.player);
    w2.player.cd = 0;
    fire(w2, w2.player);
    expect(w2.bullets.filter(b => b.ownerId === w2.player.id)).toHaveLength(1);
  });

  it('手雷：半径内敌人被击毁，半径外存活', () => {
    const w = makeWorld();
    const inside = makeTank(601, 'enemy', w.player.x, w.player.y, 'normal', ENEMY_STATS.normal);
    const outside = makeTank(602, 'enemy', w.player.x, w.player.y - GRENADE_RADIUS - 16, 'fast', ENEMY_STATS.fast);
    w.enemies.push(inside, outside);
    w.powerups.push({ id: 9, type: 'grenade', x: w.player.x, y: w.player.y, ttl: 12 });
    const dead: number[] = [];
    w.bus.on('tank:destroyed', (e) => { dead.push(e.id); });

    updatePowerups(w, 1 / 60);

    expect(inside.alive).toBe(false);
    expect(outside.alive).toBe(true);
    expect(dead).toEqual([601]);
  });

  it('道具超时自动消失', () => {
    const w = makeWorld();
    w.powerups.push({ id: 10, type: 'shield', x: 0, y: 0, ttl: 0.01 });
    updatePowerups(w, 1 / 60);
    expect(w.powerups).toHaveLength(0);
  });
});
