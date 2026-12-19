import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, updateWorld, type World } from '../src/game/world';
import { makeTank } from '../src/game/entities';
import { autoAim, turnToward } from '../src/game/systems/aim';
import { fire, updateBullets } from '../src/game/systems/combat';
import { ENEMY_STATS } from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
}

describe('turret aim (T-032)', () => {
  it('turnToward 走最短路径并受步长限制', () => {
    expect(turnToward(0, Math.PI / 2, 10)).toBeCloseTo(Math.PI / 2);
    expect(turnToward(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(turnToward(0, 1, 0.2)).toBeCloseTo(0.2);
  });

  it('autoAim 指向最近的敌人', () => {
    const w = makeWorld();
    const near = makeTank(900, 'enemy', w.player.x + 32, w.player.y, 'normal', ENEMY_STATS.normal);
    const far = makeTank(901, 'enemy', w.player.x, w.player.y - 96, 'fast', ENEMY_STATS.fast);
    w.enemies.push(far, near);
    const a = autoAim(w, w.player);
    expect(a).not.toBeNull();
    expect(a as number).toBeCloseTo(0, 5);
  });

  it('玩家按 aim 角度发射，斜向飞行', () => {
    const w = makeWorld();
    w.player.aim = -Math.PI / 4;
    w.player.cd = 0;
    fire(w, w.player);
    const b = w.bullets[0];
    expect(b.angle).toBeCloseTo(-Math.PI / 4);
    const x0 = b.x;
    const y0 = b.y;
    updateBullets(w, 1 / 60);
    expect(b.x).toBeGreaterThan(x0);
    expect(b.y).toBeLessThan(y0);
  });

  it('玩家炮口与车体朝向一致（跟随移动方向）', () => {
    const w = makeWorld();
    w.player.aim = 0;

    updateWorld(w, 1 / 60, { moveDir: 0, fire: false });
    expect(w.player.aim as number).toBeCloseTo(-Math.PI / 2);

    updateWorld(w, 1 / 60, { moveDir: 2, fire: false });
    expect(w.player.aim as number).toBeCloseTo(Math.PI / 2);

    // 松开方向键后保持当前朝向
    updateWorld(w, 1 / 60, { moveDir: null, fire: false });
    expect(w.player.aim as number).toBeCloseTo(Math.PI / 2);
  });
});
