import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/game';
import { updateEnemy } from '../src/game/systems/ai';
import { damageTank } from '../src/game/systems/combat';
import { addWarn } from '../src/game/systems/boss';
import { updateWorld } from '../src/game/world';
import { BOSS_FAN_SHOTS, RUIN_MISSILE_COUNT } from '../src/game/rules';

const idle = { moveDir: null, fire: false } as const;

describe('boss v2.1 T-044a', () => {
  it('level04 生成 COASTAL GUN（HP 600，bossId 已记）', () => {
    const g = new Game();
    g.startLevel(3, 'campaign');
    const w = g.world!;
    expect(w.bossId).not.toBeNull();
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    expect(boss.kind).toBe('coastalGun');
    expect(boss.hp).toBe(600);
  });

  it('COASTAL GUN：扇形 3 连发', () => {
    const g = new Game();
    g.startLevel(3, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    w.enemies = [boss];
    w.bullets = [];
    boss.cd = 0;
    updateEnemy(w, boss, 1 / 60);
    const shots = w.bullets.filter(b => b.ownerId === boss.id);
    expect(shots).toHaveLength(BOSS_FAN_SHOTS);
    expect(shots[0].team).toBe('enemy');
  });

  it('COASTAL GUN：到点召唤 2 个 FAST', () => {
    const g = new Game();
    g.startLevel(3, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    w.enemies = [boss];
    boss.cd = 999;
    boss.aiTimer = 0.01;
    const before = w.enemies.length;
    updateEnemy(w, boss, 1 / 60);
    expect(w.enemies.length).toBeGreaterThan(before);
    expect(w.enemies.slice(before).every(e => e.kind === 'fast')).toBe(true);
  });

  it('level16 生成 RUIN MECH（HP 800）并发射导弹预警', () => {
    const g = new Game();
    g.startLevel(15, 'campaign');
    const w = g.world!;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    expect(boss.kind).toBe('ruinMech');
    expect(boss.hp).toBe(800);
    w.warns = [];
    boss.timerB = 0.01;
    boss.timerC = 999;
    updateEnemy(w, boss, 1 / 60);
    expect(w.warns.length).toBe(RUIN_MISSILE_COUNT);
  });

  it('预警圈到时爆炸：范围内玩家受伤、圈消失', () => {
    const g = new Game();
    g.start();
    const w = g.world!;
    const hp0 = w.player.hp;
    addWarn(w, w.player.x + 8, w.player.y + 8, 24, 0.01, 20);
    expect(w.warns.length).toBe(1);
    updateWorld(w, 1 / 30, idle);
    expect(w.player.hp).toBe(hp0 - 20);
    expect(w.warns.length).toBe(0);
  });

  it('BOSS 死亡 + 队列清空 → levelClear', () => {
    const g = new Game();
    g.startLevel(3, 'campaign');
    const w = g.world!;
    w.spawnIndex = w.level.enemyQueue.length;
    for (const e of w.enemies) if (e.id !== w.bossId) e.alive = false;
    const boss = w.enemies.find(e => e.id === w.bossId)!;
    damageTank(w, boss, 99999);
    expect(boss.alive).toBe(false);
    g.update(1 / 60, idle);
    expect(g.phase).toBe('levelClear');
  });
});
