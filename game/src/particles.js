// Small living details: fireflies drifting over the lawn, leaf rustle when
// the courier wades a hedge, sparkles on a collected seal, and the visible
// rings that show how far a noise carries.

import { VIEW } from './config.js';
import { seededRandom } from './geometry.js';

export class Particles {
  constructor(seed) {
    const random = seededRandom(seed * 7919 + 13);
    this.fireflies = Array.from({ length: 42 }, () => ({
      x: random() * VIEW.width,
      y: random() * VIEW.height,
      phase: random() * Math.PI * 2,
      drift: 6 + random() * 14,
    }));
    this.bursts = [];
    this.rings = [];
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
    for (const fly of this.fireflies) {
      fly.x += Math.cos(this.time * 0.4 + fly.phase) * fly.drift * dt;
      fly.y += Math.sin(this.time * 0.55 + fly.phase * 1.7) * fly.drift * 0.7 * dt;
      if (fly.x < 0) fly.x += VIEW.width;
      if (fly.x > VIEW.width) fly.x -= VIEW.width;
      if (fly.y < 0) fly.y += VIEW.height;
      if (fly.y > VIEW.height) fly.y -= VIEW.height;
    }
    for (const burst of this.bursts) {
      burst.life -= dt;
      for (const mote of burst.motes) {
        mote.x += mote.vx * dt;
        mote.y += mote.vy * dt;
        mote.vy -= 26 * dt;
      }
    }
    this.bursts = this.bursts.filter((burst) => burst.life > 0);
    for (const ring of this.rings) ring.life -= dt;
    this.rings = this.rings.filter((ring) => ring.life > 0);
  }

  sparkle(x, y, color, count = 22) {
    const motes = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 34 + Math.random() * 74;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        size: 1.6 + Math.random() * 2.6,
      };
    });
    this.bursts.push({ motes, color, life: 0.85, maxLife: 0.85 });
  }

  rustle(x, y) {
    this.sparkle(x, y, '#7fd08a', 7);
  }

  noiseRing(x, y, radius, color = 'rgba(190, 220, 255, 0.5)') {
    this.rings.push({ x, y, radius, color, life: 0.55, maxLife: 0.55 });
  }

  draw(ctx) {
    for (const ring of this.rings) {
      const t = 1 - ring.life / ring.maxLife;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius * (0.25 + 0.75 * t), 0, Math.PI * 2);
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = 0.55 * (1 - t);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const burst of this.bursts) {
      ctx.fillStyle = burst.color;
      ctx.globalAlpha = Math.max(0, burst.life / burst.maxLife);
      for (const mote of burst.motes) {
        ctx.beginPath();
        ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    for (const fly of this.fireflies) {
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(this.time * 1.4 + fly.phase));
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 240, 170, ${0.75 * glow})`;
      ctx.fill();
    }
  }
}
