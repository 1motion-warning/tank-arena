import { makeTank } from '../entities';
import { ENEMY_STATS, MAX_ENEMIES_ON_SCREEN, SPAWN_POINTS, TILE } from '../rules';
import type { World } from '../world';
import { canPlace } from './movement';

export function aliveEnemyCount(world: World): number {
  let n = 0;
  for (const e of world.enemies) if (e.alive) n++;
  return n;
}

export function spawnEnemy(world: World): boolean {
  const kind = world.level.enemyQueue[world.spawnIndex];
  if (!kind) return false;
  for (let k = 0; k < SPAWN_POINTS.length; k++) {
    const [tx, ty] = SPAWN_POINTS[(world.spawnIndex + k) % SPAWN_POINTS.length];
    const x = tx * TILE;
    const y = ty * TILE;
    const others = world.enemies.filter(e => e.alive);
    if (world.player.alive) others.push(world.player);
    if (canPlace(world.grid, x, y, others)) {
      const base = ENEMY_STATS[kind];
      const stats = {
        speed: base.speed * world.enemySpeedMul,
        hp: base.hp,
        fireRate: base.fireRate,
        bulletSpeed: base.bulletSpeed,
      };
      world.enemies.push(makeTank(world.nextId++, 'enemy', x, y, kind, stats));
      world.spawnIndex++;
      return true;
    }
  }
  return false;
}

export function updateSpawner(world: World, dt: number): void {
  world.spawnTimer -= dt;
  if (world.spawnTimer > 0) return;
  if (world.spawnIndex >= world.level.enemyQueue.length) return;
  if (aliveEnemyCount(world) < MAX_ENEMIES_ON_SCREEN && spawnEnemy(world)) {
    world.spawnTimer = world.spawnInterval;
  } else {
    world.spawnTimer = 0.3;
  }
}
