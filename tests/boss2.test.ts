import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { updateEnemy } from '../src/game/systems/ai';
import { damageTank, hitTank } from '../src/game/systems/combat';
import type { Bullet } from '../src/types';

describe('boss v2.1 T-044b', () => {
  it('level08 生成 BOG CROC（HP 450），到时进入潜行（hidden）', () => {
    const g = new Game();
    g.startLevel(7, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    expect(boss.kind).toBe('bogCroc');
    expect(boss.hp).toBe(450);

    boss.timerB = 0.01;
    updateEnemy(w, boss, 1 / 60);
    expect(boss.hidden).toBe(true);
    expect(boss.timerC).toBe(1);
  });

  it('潜行中的 BOSS 不吃子弹', () => {
    const g = new Game();
    g.startLevel(7, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    boss.hidden = true;
    const b: Bullet = { id: 900, x: boss.x + 4, y: boss.y + 4, dir: 0, speed: 0, team: 'player', ownerId: 1, alive: true, dmg: 999 };
    expect(hitTank(w, b)).toBe(false);
    expect(boss.alive).toBe(true);
  });

  it('level12 生成 DUNE WORM（HP 500），钻出：8 向震地波 + AOE 30', () => {
    const g = new Game();
    g.startLevel(11, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    expect(boss.kind).toBe('duneWorm');
    expect(boss.hp).toBe(500);

    w.player.x = boss.x;
    w.player.y = boss.y - 8;
    const hp0 = w.player.hp;
    w.bullets = [];
    boss.timerB = 0.01;
    boss.timerC = 0;
    updateEnemy(w, boss, 1 / 60);

    expect(w.bullets.filter(b => b.ownerId === boss.id).length).toBe(8);
    expect(w.player.hp).toBe(hp0 - 30);
    expect(boss.hidden).toBe(false);
  });

  it('level20 生成 MAGMA COLOSSUS（HP 700 + 护甲 200），护甲减伤 50% 并消耗', () => {
    const g = new Game();
    g.startLevel(19, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    expect(boss.kind).toBe('magmaColossus');
    expect(boss.hp).toBe(700);
    expect(boss.armor).toBe(200);

    damageTank(w, boss, 100);
    expect(boss.hp).toBe(650);
    expect(boss.armor).toBe(150);
  });

  it('MAGMA COLOSSUS：陨石雨 5 圈 + 扇形喷火 5 弹 + 停顿 1.5s', () => {
    const g = new Game();
    g.startLevel(19, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    w.warns = [];
    w.bullets = [];
    boss.timerB = 0.01;
    boss.timerC = 0.01;
    boss.aiTimer = 0;
    updateEnemy(w, boss, 1 / 60);

    expect(w.warns.length).toBe(5);
    expect(w.bullets.filter(b => b.ownerId === boss.id).length).toBe(5);
    expect(boss.aiTimer ?? 0).toBeCloseTo(1.5);
  });

  it('BOG CROC 冲刺阶段：移速放大且接触造成伤害', () => {
    const g = new Game();
    g.startLevel(7, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    w.player.x = boss.x;
    w.player.y = boss.y - 10;
    const hp0 = w.player.hp;
    boss.timerC = 2;
    boss.timerB = 0.5;
    boss.cd = 0;
    updateEnemy(w, boss, 1 / 60);
    expect(boss.hidden).toBe(false);
    expect(w.player.hp).toBe(hp0 - 25);
  });
});
