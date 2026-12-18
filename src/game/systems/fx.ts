import type { World } from '../world';

export function spawnDust(world: World, x: number, y: number): void {
  for (let i = 0; i < 4; i++) {
    world.particles.push({
      x, y,
      vx: (world.rng.next() - 0.5) * 60,
      vy: (world.rng.next() - 0.5) * 60,
      life: 0.25, max: 0.25, color: '#c8b382',
    });
  }
}

export function explode(world: World, x: number, y: number): void {
  for (let i = 0; i < 16; i++) {
    const a = world.rng.next() * Math.PI * 2;
    const s = 30 + world.rng.next() * 90;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.4 + world.rng.next() * 0.3, max: 0.7,
      color: world.rng.next() < 0.5 ? '#e8a13a' : '#e05a2b',
    });
  }
}

export function updateParticles(world: World, dt: number): void {
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 80 * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter(p => p.life > 0);
}
