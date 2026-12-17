// The night courier: movement, sneaking, footstep noise, and pebble
// throws aimed with the mouse. Emits events the main loop turns into
// sound, particles, and guard reactions.

import { PLAYER } from './config.js';
import { angleTo, clamp, distance, turnToward } from './geometry.js';

export class Player {
  constructor(start, pebbles) {
    this.x = start.x;
    this.y = start.y;
    this.radius = PLAYER.radius;
    this.facing = -Math.PI / 2;
    this.pebbles = pebbles;
    this.sneaking = false;
    this.moving = false;
    this.inHedge = false;
    this.rustling = false;
    this.stepTimer = 0;
    this.walkCycle = 0;
    this.pebbleInFlight = null;
  }

  // Returns events: {type:'footstep', surface, loud}, {type:'rustle'}.
  update(dt, input, world) {
    const events = [];
    const move = input.moveVector();
    this.sneaking = input.sneaking;
    this.moving = move.moving;
    this.inHedge = world.hedgeAt(this.x, this.y) !== null;

    let speed = this.sneaking ? PLAYER.sneakSpeed : PLAYER.walkSpeed;
    if (this.inHedge) speed *= PLAYER.hedgeSpeedFactor;

    if (move.moving) {
      world.moveCircle(this, move.x * speed * dt, move.y * speed * dt, this.radius);
      const target = Math.atan2(move.y, move.x);
      this.facing = turnToward(this.facing, target, PLAYER.turnRate * dt);
      this.walkCycle += dt * (this.sneaking ? 6 : 11);

      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = PLAYER.noiseInterval * (this.sneaking ? 1.5 : 1);
        events.push({
          type: 'footstep',
          surface: world.surfaceAt(this.x, this.y),
          loud: !this.sneaking,
          x: this.x,
          y: this.y,
        });
      }
    } else {
      // Idle: face the mouse, so aiming a pebble reads on the character.
      const target = angleTo(this.x, this.y, input.mouseX, input.mouseY);
      this.facing = turnToward(this.facing, target, PLAYER.turnRate * 0.7 * dt);
    }

    this.rustling = this.inHedge && this.moving && !this.sneaking;
    if (this.rustling && Math.random() < dt * 7) {
      events.push({ type: 'rustle', x: this.x, y: this.y });
    }

    if (this.pebbleInFlight) {
      const pebble = this.pebbleInFlight;
      pebble.t += dt / PLAYER.pebbleFlightSeconds;
      if (pebble.t >= 1) {
        events.push({ type: 'pebbleLanded', x: pebble.toX, y: pebble.toY });
        this.pebbleInFlight = null;
      }
    }
    return events;
  }

  // Throw toward the mouse, clamped to pebble range. Returns true when a
  // pebble actually left the hand.
  throwPebble(input) {
    if (this.pebbles <= 0 || this.pebbleInFlight) return false;
    const dist = distance(this.x, this.y, input.mouseX, input.mouseY);
    const reach = clamp(dist, 40, PLAYER.pebbleRange);
    const angle = angleTo(this.x, this.y, input.mouseX, input.mouseY);
    this.facing = angle;
    this.pebbles -= 1;
    this.pebbleInFlight = {
      fromX: this.x,
      fromY: this.y,
      toX: this.x + Math.cos(angle) * reach,
      toY: this.y + Math.sin(angle) * reach,
      t: 0,
    };
    return true;
  }

  // Where the aim indicator should point, for rendering.
  aimPoint(input) {
    const dist = distance(this.x, this.y, input.mouseX, input.mouseY);
    const reach = clamp(dist, 40, PLAYER.pebbleRange);
    const angle = angleTo(this.x, this.y, input.mouseX, input.mouseY);
    return {
      x: this.x + Math.cos(angle) * reach,
      y: this.y + Math.sin(angle) * reach,
      inRange: dist <= PLAYER.pebbleRange,
    };
  }
}
