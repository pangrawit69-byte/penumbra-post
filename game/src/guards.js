// Lantern guards: waypoint patrols, a suspicion meter fed by the vision
// cone, and the state machine that turns a glimpse into a chase — or lets
// a careful courier slip away while the meter drains.

import { DETECTION, GUARD, NOISE } from './config.js';
import {
  angleDifference,
  angleTo,
  clamp,
  distance,
  hasLineOfSight,
  turnToward,
} from './geometry.js';

export const GuardState = {
  PATROL: 'patrol',
  PAUSE: 'pause',
  SUSPICIOUS: 'suspicious',
  INVESTIGATE: 'investigate',
  CHASE: 'chase',
  RETURN: 'return',
};

export class Guard {
  constructor(definition) {
    this.path = definition.path;
    this.speedScale = definition.speedScale;
    const start = definition.path[definition.startAt % definition.path.length];
    this.x = start[0];
    this.y = start[1];
    this.radius = GUARD.radius;
    this.waypointIndex = (definition.startAt + 1) % definition.path.length;
    const next = definition.path[this.waypointIndex];
    this.facing = angleTo(this.x, this.y, next[0], next[1]);
    this.baseFacing = this.facing;
    this.state = GuardState.PATROL;
    this.suspicion = 0;
    this.stateTimer = 0;
    this.stimulus = null; // {x, y} the guard is curious about
    this.lastSeen = null; // courier position when last clearly seen
    this.loseSightTimer = 0;
    this.walkCycle = Math.random() * 6;
    this.seesPlayer = false;
  }

  get alarmed() {
    return this.state === GuardState.CHASE;
  }

  // How strongly this guard currently perceives the courier, 0..1 per
  // second of suspicion gain. Zero means unseen: outside the cone, behind
  // cover, or hidden in a hedge.
  perceptionRate(player, world) {
    const dist = distance(this.x, this.y, player.x, player.y);
    if (dist > GUARD.coneRange && dist > GUARD.peripheralRange) return 0;
    if (!hasLineOfSight(this.x, this.y, player.x, player.y, world.sightBlockers)) {
      // Hedge rows block the beam, but a courier wading one noisily right
      // beside a guard still gives themselves away.
      if (player.rustling && dist < NOISE.rustleRadius) return DETECTION.rustleRate;
      return 0;
    }

    const bearing = angleTo(this.x, this.y, player.x, player.y);
    const offAxis = Math.abs(angleDifference(this.facing, bearing));
    const inCone = offAxis <= GUARD.coneHalfAngle && dist <= GUARD.coneRange;
    const beside = dist <= GUARD.peripheralRange;
    if (!inCone && !beside) return 0;

    const centerFactor = inCone
      ? 1 - (1 - DETECTION.edgeFactor) * (offAxis / GUARD.coneHalfAngle)
      : DETECTION.edgeFactor;
    const rangeFactor =
      1 - (1 - DETECTION.farFactor) * clamp(dist / GUARD.coneRange, 0, 1);

    let rate = DETECTION.peakRate * centerFactor * rangeFactor;
    if (player.sneaking) rate *= DETECTION.sneakFactor;
    if (player.inHedge && player.sneaking) rate *= DETECTION.hedgeFactor;
    if (world.inShadow(player.x, player.y)) rate *= DETECTION.shadowFactor;
    const lamp = world.lampLightAt(player.x, player.y);
    if (lamp > 0.25) rate *= 1 + (DETECTION.lampFactor - 1) * lamp;
    if (player.rustling) rate = Math.max(rate, DETECTION.rustleRate);
    return rate;
  }

  // A noise at (x, y) with the given hearing radius. Pebbles and rustling
  // hedges pull a guard off patrol; a chasing guard ignores distractions.
  hearNoise(x, y, radius) {
    if (this.alarmed) return;
    if (distance(this.x, this.y, x, y) > radius) return;
    this.stimulus = { x, y };
    this.suspicion = Math.max(this.suspicion, DETECTION.investigateAt);
    this.state = GuardState.INVESTIGATE;
    this.stateTimer = 0;
  }

  update(dt, player, world, events) {
    const rate = this.perceptionRate(player, world);
    this.seesPlayer = rate > 0;
    if (this.seesPlayer) {
      const before = this.suspicion;
      this.suspicion = clamp(this.suspicion + rate * dt, 0, 1);
      this.lastSeen = { x: player.x, y: player.y };
      this.loseSightTimer = 0;
      if (before < DETECTION.suspiciousAt && this.suspicion >= DETECTION.suspiciousAt) {
        events.push({ type: 'guardWary', guard: this });
      }
    } else if (!this.alarmed) {
      this.suspicion = clamp(this.suspicion - DETECTION.decayRate * dt, 0, 1);
    }

    if (this.suspicion >= DETECTION.alarmAt && !this.alarmed) {
      this.state = GuardState.CHASE;
      this.stateTimer = 0;
      events.push({ type: 'alarm', guard: this });
    }

    this.stateTimer += dt;
    switch (this.state) {
      case GuardState.PATROL:
        this.followPatrol(dt, world);
        if (this.suspicion >= DETECTION.investigateAt && this.lastSeen) {
          this.stimulus = { ...this.lastSeen };
          this.state = GuardState.INVESTIGATE;
          this.stateTimer = 0;
        } else if (this.suspicion >= DETECTION.suspiciousAt) {
          this.state = GuardState.SUSPICIOUS;
          this.stateTimer = 0;
        }
        break;
      case GuardState.PAUSE:
        this.lookAround(dt);
        if (this.stateTimer >= GUARD.pauseAtWaypoint) {
          this.state = GuardState.PATROL;
          this.stateTimer = 0;
        }
        if (this.suspicion >= DETECTION.suspiciousAt) {
          this.state = GuardState.SUSPICIOUS;
          this.stateTimer = 0;
        }
        break;
      case GuardState.SUSPICIOUS:
        if (this.lastSeen) this.faceToward(this.lastSeen.x, this.lastSeen.y, dt, 3.2);
        if (this.suspicion >= DETECTION.investigateAt && this.lastSeen) {
          this.stimulus = { ...this.lastSeen };
          this.state = GuardState.INVESTIGATE;
          this.stateTimer = 0;
        } else if (this.suspicion < DETECTION.suspiciousAt * 0.55) {
          this.state = GuardState.RETURN;
          this.stateTimer = 0;
        }
        break;
      case GuardState.INVESTIGATE:
        this.investigate(dt, world);
        break;
      case GuardState.CHASE:
        this.chase(dt, player, world, events);
        break;
      case GuardState.RETURN:
        this.returnToPatrol(dt, world);
        break;
    }

    if (this.state === GuardState.PATROL || this.state === GuardState.CHASE ||
        this.state === GuardState.INVESTIGATE || this.state === GuardState.RETURN) {
      this.walkCycle += dt * 9;
    }
  }

  faceToward(x, y, dt, rate = 4.5) {
    const target = angleTo(this.x, this.y, x, y);
    this.facing = turnToward(this.facing, target, rate * dt);
  }

  // Walk toward a point; returns true on arrival.
  walkToward(x, y, speed, dt, world) {
    const dist = distance(this.x, this.y, x, y);
    if (dist < 7) return true;
    const angle = angleTo(this.x, this.y, x, y);
    this.facing = turnToward(this.facing, angle, 5.2 * dt);
    const step = Math.min(dist, speed * this.speedScale * dt);
    world.moveCircle(
      this,
      Math.cos(this.facing) * step,
      Math.sin(this.facing) * step,
      this.radius,
    );
    return distance(this.x, this.y, x, y) < 9;
  }

  followPatrol(dt, world) {
    const [tx, ty] = this.path[this.waypointIndex];
    if (this.walkToward(tx, ty, GUARD.patrolSpeed, dt, world)) {
      this.waypointIndex = (this.waypointIndex + 1) % this.path.length;
      const [nx, ny] = this.path[this.waypointIndex];
      this.baseFacing = angleTo(this.x, this.y, nx, ny);
      this.state = GuardState.PAUSE;
      this.stateTimer = 0;
    }
  }

  lookAround(dt) {
    const sweep = Math.sin(this.stateTimer * 2.1) * GUARD.lookSweepAngle;
    const target = this.baseFacing + sweep;
    this.facing = turnToward(this.facing, target, 2.6 * dt);
  }

  investigate(dt, world) {
    if (!this.stimulus) {
      this.state = GuardState.RETURN;
      return;
    }
    const arrived = this.walkToward(
      this.stimulus.x, this.stimulus.y, GUARD.investigateSpeed, dt, world,
    );
    if (arrived) {
      // Look around the stimulus point before giving up.
      const sweep = Math.sin(this.stateTimer * 2.6) * 1.05;
      this.facing = turnToward(this.facing, this.baseFacing + sweep, 3 * dt);
      if (this.stateTimer > GUARD.investigateLookSeconds + 1.2) {
        this.stimulus = null;
        this.suspicion = Math.min(this.suspicion, DETECTION.suspiciousAt * 0.5);
        this.state = GuardState.RETURN;
        this.stateTimer = 0;
      }
    }
  }

  chase(dt, player, world, events) {
    if (this.seesPlayer) {
      this.lastSeen = { x: player.x, y: player.y };
      this.loseSightTimer = 0;
    } else {
      this.loseSightTimer += dt;
    }
    const target = this.seesPlayer ? player : this.lastSeen;
    if (target) {
      this.walkToward(target.x, target.y, GUARD.chaseSpeed, dt, world);
    }
    if (distance(this.x, this.y, player.x, player.y) <= GUARD.catchDistance) {
      events.push({ type: 'caught', guard: this });
      return;
    }
    if (this.loseSightTimer > GUARD.loseSightSeconds) {
      // Lost them: search the last seen spot, suspicion cooling.
      this.stimulus = this.lastSeen ? { ...this.lastSeen } : null;
      this.suspicion = DETECTION.investigateAt;
      this.state = GuardState.INVESTIGATE;
      this.stateTimer = 0;
      events.push({ type: 'lostTrail', guard: this });
    }
  }

  returnToPatrol(dt, world) {
    // Head for the nearest waypoint, then resume the loop from there.
    let nearest = 0;
    let best = Infinity;
    this.path.forEach(([x, y], i) => {
      const d = distance(this.x, this.y, x, y);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    const [tx, ty] = this.path[nearest];
    if (this.walkToward(tx, ty, GUARD.returnSpeed, dt, world)) {
      this.waypointIndex = (nearest + 1) % this.path.length;
      this.state = GuardState.PATROL;
      this.stateTimer = 0;
    }
    if (this.suspicion >= DETECTION.investigateAt && this.lastSeen) {
      this.stimulus = { ...this.lastSeen };
      this.state = GuardState.INVESTIGATE;
      this.stateTimer = 0;
    }
  }
}

export function createGuards(level) {
  return level.guards.map((definition) => new Guard(definition));
}

// The loudest suspicion in the garden, for the HUD eye and the sting.
export function peakSuspicion(guards) {
  return guards.reduce((peak, guard) => Math.max(peak, guard.suspicion), 0);
}
