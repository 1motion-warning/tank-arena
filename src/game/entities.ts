import type { RoleId, Tank, Team } from '../types';

export interface TankStats {
  speed: number;
  hp: number;
  fireRate: number;
  bulletSpeed: number;
  dmg?: number;
}

export function makeTank(
  id: number, team: Team, x: number, y: number,
  kind: Tank['kind'], stats: TankStats,
  init: { level?: number; dmg?: number; maxHp?: number; role?: RoleId; aim?: number } = {},
): Tank {
  return {
    id, team, kind, x, y,
    role: init.role,
    aim: init.aim,
    dir: team === 'player' ? 0 : 2,
    speed: stats.speed,
    hp: stats.hp,
    maxHp: init.maxHp ?? stats.hp,
    dmg: init.dmg ?? stats.dmg ?? 10,
    level: init.level ?? 1,
    cd: 0,
    alive: true,
    fireRate: stats.fireRate,
    bulletSpeed: stats.bulletSpeed,
    maxBullets: 1,
    shield: 0,
    shieldHp: 0,
    shieldT: 0,
    shieldMax: 0,
    aiTimer: 0,
    timerB: 0,
    timerC: 0,
    hidden: false,
    armor: 0,
    armorMax: 0,
  };
}
