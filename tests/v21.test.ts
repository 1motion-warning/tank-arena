import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/eventbus';
import { parseLevel } from '../src/game/level';
import { createWorld, type World } from '../src/game/world';
import { damageTank } from '../src/game/systems/combat';
import { useSkill } from '../src/game/systems/skills';
import { applyPowerup } from '../src/game/systems/powerup';
import { freshMeta, getDoubleLv, doubleUpgradeCost, tryUpgradeDouble } from '../src/core/save';
import {
  ENEMY_STATS, SNIPER_SPEED_CAP, doubleShotTime, playerPierceMul, playerPierceTargets,
  skillCd, skillShieldDur, skillShieldHp, sniperPierceMul, stageMaxEnemies, stageQueueLength,
  stageSpawnInterval,
} from '../src/game/rules';
import type { GameEvents, LevelData } from '../src/types';
import level01 from '../src/data/levels/level01.json';

function makeWorld(): World {
  return createWorld(parseLevel(level01 as unknown as LevelData), new EventBus<GameEvents>(), 1);
}

describe('v2.1 combat', () => {
  it('BASTION 护盾：先扣护盾，溢出扣本体', () => {
    const w = makeWorld();
    const p = w.player;
    p.hp = 100; p.shieldHp = 30; p.shieldMax = 30; p.shieldT = 2;

    damageTank(w, p, 20);
    expect(p.shieldHp).toBe(10);
    expect(p.hp).toBe(100);

    damageTank(w, p, 25);
    expect(p.shieldHp).toBe(0);
    expect(p.hp).toBe(85);
  });

  it('穿透伤害无视护盾', () => {
    const w = makeWorld();
    const p = w.player;
    p.hp = 100; p.shieldHp = 30; p.shieldT = 2;

    damageTank(w, p, 10, true);
    expect(p.shieldHp).toBe(30);
    expect(p.hp).toBe(90);
  });

  it('无敌 shield 期间免疫一切（含穿透）', () => {
    const w = makeWorld();
    const p = w.player;
    p.hp = 100; p.shield = 2; p.shieldHp = 30;

    damageTank(w, p, 50, true);
    expect(p.hp).toBe(100);
    expect(p.shieldHp).toBe(30);
  });

  it('护盾 HP 30→72，时长 1→2s，且 ≤ 冷却×5/8', () => {
    expect(skillShieldHp(1)).toBe(30);
    expect(skillShieldHp(8)).toBe(72);
    expect(skillShieldDur(1)).toBeCloseTo(1.0);
    expect(skillShieldDur(8)).toBeCloseTo(2.0);
    for (let lv = 1; lv <= 8; lv++) {
      expect(skillShieldDur(lv)).toBeLessThanOrEqual(skillCd('shield', lv, 'bastion') * (5 / 8) + 1e-9);
    }
  });

  it('useSkill shield 写入 shieldHp/shieldT（非无敌）', () => {
    const w = makeWorld();
    w.skillId = 'shield';
    w.role = 'bastion';
    w.skillLv = 1;
    w.skillCd = 0;
    expect(useSkill(w)).toBe(true);
    expect(w.player.shieldHp).toBe(30);
    expect(w.player.shieldMax).toBe(30);
    expect(w.player.shieldT).toBeCloseTo(1.0);
    expect(w.player.shield).toBe(0);
  });

  it('穿透伤害 30%→70%，穿透目标 2→5', () => {
    expect(playerPierceMul(1)).toBeCloseTo(0.3);
    expect(playerPierceMul(8)).toBeCloseTo(0.7);
    expect(playerPierceTargets(1)).toBe(2);
    expect(playerPierceTargets(8)).toBe(5);
  });

  it('SNIPER：血 40、速 20、上限 40、穿甲 30%→70%', () => {
    expect(ENEMY_STATS.sniper.hp).toBe(40);
    expect(ENEMY_STATS.sniper.speed).toBe(20);
    expect(ENEMY_STATS.sniper.spdCap).toBe(SNIPER_SPEED_CAP);
    expect(ENEMY_STATS.sniper.spdCap as number).toBeLessThan(ENEMY_STATS.normal.speed);
    expect(sniperPierceMul(1)).toBeCloseTo(0.3);
    expect(sniperPierceMul(10)).toBeCloseTo(0.7);
  });

  it('DOUBLE 升级 7→12s（5 级 150/300/600/1200）', () => {
    expect(doubleShotTime(1)).toBeCloseTo(7);
    expect(doubleShotTime(5)).toBeCloseTo(12);
    const m = freshMeta();
    expect(getDoubleLv(m)).toBe(1);
    m.medal = 150 + 300 + 600 + 1200;
    for (let lv = 1; lv <= 4; lv++) {
      expect(tryUpgradeDouble(m)).toBe(true);
      expect(getDoubleLv(m)).toBe(lv + 1);
    }
    expect(doubleUpgradeCost(m)).toBe(0);
    expect(tryUpgradeDouble(m)).toBe(false);

    const w = makeWorld();
    w.doubleLv = 5;
    applyPowerup(w, { id: 1, type: 'doubleShot', x: 0, y: 0, ttl: 12 });
    expect(w.doubleShot).toBeCloseTo(12);
  });

  it('敌人密度公式', () => {
    expect(stageMaxEnemies(0)).toBe(4);
    expect(stageMaxEnemies(19)).toBe(10);
    expect(stageSpawnInterval(0)).toBeCloseTo(2.0);
    expect(stageSpawnInterval(19)).toBeCloseTo(0.9);
    expect(stageQueueLength(0)).toBe(12);
    expect(stageQueueLength(19)).toBe(31);
  });
});
