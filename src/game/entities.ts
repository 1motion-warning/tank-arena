import type { Tank, Team } from '../types';

export interface TankStats {
  speed: number;
  hp: number;
  fireRate: number;
  bulletSpeed: number;
}

export function makeTank(
  id: number, team: Team, x: number, y: number,
  kind: Tank['kind'], stats: TankStats,
): Tank {
  return {
    id, team, kind, x, y,
    dir: team === 'player' ? 0 : 2,
    speed: stats.speed,
    hp: stats.hp,
    cd: 0,
    alive: true,
    fireRate: stats.fireRate,
    bulletSpeed: stats.bulletSpeed,
    maxBullets: 1,
    shield: 0,
    aiTimer: 0,
  };
}
