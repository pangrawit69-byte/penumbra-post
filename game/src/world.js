// The garden as a physical place: collision, sight blockers, and the
// ground queries (hedge, shadow, lamp light, gravel) that stealth depends
// on. Built fresh from level data each attempt.

import { VIEW } from './config.js';
import { pointInRect, resolveCircleRect } from './geometry.js';

export class World {
  constructor(level) {
    this.level = level;
    this.solids = level.solids;
    this.hedges = level.hedges;
    // Everything that stops a lantern beam: stone, crates, and hedge rows.
    this.sightBlockers = [...level.solids, ...level.hedges];
    this.seals = level.seals.map((seal) => ({ ...seal, taken: false }));
    this.gate = { ...level.gate, open: false };
  }

  get sealsTaken() {
    return this.seals.filter((seal) => seal.taken).length;
  }

  get allSealsTaken() {
    return this.sealsTaken === this.seals.length;
  }

  // Move a circle by (dx, dy), sliding along solid walls and the garden
  // boundary. Hedges are not solid: they slow and hide, they do not stop.
  moveCircle(entity, dx, dy, radius) {
    entity.x += dx;
    entity.y += dy;
    for (const rect of this.solids) {
      const resolved = resolveCircleRect(entity.x, entity.y, radius, rect);
      entity.x = resolved.x;
      entity.y = resolved.y;
    }
    const margin = radius + 6;
    entity.x = Math.max(margin, Math.min(VIEW.width - margin, entity.x));
    entity.y = Math.max(margin, Math.min(VIEW.height - margin, entity.y));
  }

  hedgeAt(x, y) {
    return this.hedges.find((rect) => pointInRect(x, y, rect)) ?? null;
  }

  inShadow(x, y) {
    return this.level.shadows.some((rect) => pointInRect(x, y, rect));
  }

  // 0 in darkness, 1 at a lamp's heart; the brightest lamp wins.
  lampLightAt(x, y) {
    let brightest = 0;
    for (const lamp of this.level.lamps) {
      const dist = Math.hypot(x - lamp.x, y - lamp.y);
      if (dist < lamp.r) {
        brightest = Math.max(brightest, 1 - dist / lamp.r);
      }
    }
    return brightest;
  }

  // Gravel paths crunch underfoot; lawn is quiet. Used for footstep sound.
  surfaceAt(x, y) {
    const onPath = this.level.paths.some((rect) => pointInRect(x, y, rect));
    return onPath ? 'gravel' : 'grass';
  }

  // Collect a seal the courier is standing on; returns it once, then null.
  collectSealAt(x, y, radius) {
    for (const seal of this.seals) {
      if (!seal.taken && Math.hypot(x - seal.x, y - seal.y) < radius + 17) {
        seal.taken = true;
        if (this.allSealsTaken) this.gate.open = true;
        return seal;
      }
    }
    return null;
  }

  atGate(x, y, radius) {
    return (
      this.gate.open &&
      Math.hypot(x - this.gate.x, y - this.gate.y) < radius + 26
    );
  }
}
