// Drawing Penumbra Post: a moonlit garden archive where lantern cones,
// cover, shadow, seals, and the moon gate all read at a glance. Everything
// is procedural canvas shapes; decoration is seeded per level so the garden
// is stable frame to frame.

import { COLORS, GUARD, VIEW } from './config.js';
import { seededRandom, visionConePolygon } from './geometry.js';
import { GuardState } from './guards.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.decor = null;
    this.decorSeed = null;
    this.time = 0;
  }

  buildDecor(level) {
    const random = seededRandom(level.seed);
    const tufts = Array.from({ length: 340 }, () => ({
      x: random() * VIEW.width,
      y: random() * VIEW.height,
      size: 3 + random() * 6,
      shade: random(),
    }));
    const flowers = Array.from({ length: 90 }, () => ({
      x: random() * VIEW.width,
      y: random() * VIEW.height,
      hue: random(),
    }));
    const hedgeLeaves = new Map();
    for (const hedge of level.hedges) {
      const leaves = [];
      const count = Math.floor((hedge.w * hedge.h) / 260);
      for (let i = 0; i < count; i++) {
        leaves.push({
          x: hedge.x + 6 + random() * (hedge.w - 12),
          y: hedge.y + 6 + random() * (hedge.h - 12),
          r: 5 + random() * 8,
          shade: random(),
        });
      }
      hedgeLeaves.set(hedge, leaves);
    }
    this.decor = { tufts, flowers, hedgeLeaves };
    this.decorSeed = level.seed;
  }

  draw(game) {
    const { ctx } = this;
    this.time = game.time;
    if (this.decorSeed !== game.level.seed) this.buildDecor(game.level);

    this.drawGround(game);
    this.drawShadows(game);
    this.drawLampPools(game);
    this.drawGate(game);
    this.drawSeals(game);
    this.drawCones(game);
    this.drawCover(game);
    this.drawAim(game);
    for (const guard of game.guards) this.drawGuard(guard);
    this.drawPlayer(game);
    this.drawPebble(game);
    game.particles.draw(ctx);
    this.drawVignette();
  }

  drawGround(game) {
    const { ctx } = this;
    const lawn = ctx.createLinearGradient(0, 0, VIEW.width, VIEW.height);
    lawn.addColorStop(0, COLORS.lawnLight);
    lawn.addColorStop(0.55, COLORS.lawnDark);
    lawn.addColorStop(1, '#0d2c1e');
    ctx.fillStyle = lawn;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Mowing stripes, faint, so movement reads against the lawn.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
    for (let x = 0; x < VIEW.width; x += 128) ctx.fillRect(x, 0, 64, VIEW.height);

    for (const tuft of this.decor.tufts) {
      ctx.strokeStyle = tuft.shade > 0.5 ? 'rgba(90, 180, 110, 0.5)' : 'rgba(40, 110, 70, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tuft.x, tuft.y);
      ctx.lineTo(tuft.x - 2, tuft.y - tuft.size);
      ctx.moveTo(tuft.x + 2, tuft.y);
      ctx.lineTo(tuft.x + 3, tuft.y - tuft.size * 0.8);
      ctx.stroke();
    }
    for (const flower of this.decor.flowers) {
      ctx.fillStyle = flower.hue > 0.6 ? 'rgba(255, 214, 232, 0.8)' : 'rgba(255, 240, 190, 0.8)';
      ctx.beginPath();
      ctx.arc(flower.x, flower.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gravel paths: pale, crunching, and visibly the patrolled routes.
    for (const path of game.level.paths) {
      ctx.fillStyle = COLORS.gravelDark;
      ctx.fillRect(path.x, path.y, path.w, path.h);
      ctx.fillStyle = COLORS.gravel;
      ctx.fillRect(path.x + 3, path.y + 3, path.w - 6, path.h - 6);
    }

    // Garden boundary wall.
    ctx.strokeStyle = COLORS.stoneDark;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, VIEW.width - 10, VIEW.height - 10);
    ctx.strokeStyle = COLORS.stone;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, VIEW.width - 20, VIEW.height - 20);
  }

  drawShadows(game) {
    const { ctx } = this;
    for (const rect of game.level.shadows) {
      const shade = ctx.createRadialGradient(
        rect.x + rect.w / 2, rect.y + rect.h / 2, 10,
        rect.x + rect.w / 2, rect.y + rect.h / 2, Math.max(rect.w, rect.h) * 0.72,
      );
      shade.addColorStop(0, 'rgba(4, 10, 26, 0.52)');
      shade.addColorStop(1, 'rgba(4, 10, 26, 0)');
      ctx.fillStyle = shade;
      ctx.fillRect(rect.x - 30, rect.y - 30, rect.w + 60, rect.h + 60);
    }
  }

  drawLampPools(game) {
    const { ctx } = this;
    for (const lamp of game.level.lamps) {
      const pool = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, lamp.r);
      pool.addColorStop(0, 'rgba(255, 214, 130, 0.34)');
      pool.addColorStop(1, 'rgba(255, 214, 130, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y, lamp.r, 0, Math.PI * 2);
      ctx.fill();
      // The lamp post itself.
      ctx.fillStyle = '#2b3448';
      ctx.fillRect(lamp.x - 2.5, lamp.y - 4, 5, 16);
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y - 8, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd98a';
      ctx.fill();
      ctx.strokeStyle = '#8a6a2a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawGate(game) {
    const { ctx } = this;
    const gate = game.world.gate;
    const pulse = 0.72 + 0.28 * Math.sin(this.time * 2.4);
    ctx.save();
    ctx.translate(gate.x, gate.y);
    if (gate.open) {
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 86);
      glow.addColorStop(0, `rgba(150, 225, 255, ${0.5 * pulse})`);
      glow.addColorStop(1, 'rgba(150, 225, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
    }
    // Two stone pillars and a crescent lintel.
    ctx.fillStyle = COLORS.stone;
    ctx.fillRect(-34, -30, 13, 62);
    ctx.fillRect(21, -30, 13, 62);
    ctx.fillStyle = COLORS.stoneDark;
    ctx.fillRect(-34, 24, 13, 8);
    ctx.fillRect(21, 24, 13, 8);
    ctx.beginPath();
    ctx.arc(0, -34, 30, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineWidth = 9;
    ctx.strokeStyle = gate.open ? COLORS.gate : '#5d6b82';
    ctx.stroke();
    // The doorway: bright when open, barred shadow when sealed.
    ctx.fillStyle = gate.open ? `rgba(190, 235, 255, ${0.75 * pulse})` : 'rgba(16, 26, 44, 0.92)';
    ctx.fillRect(-21, -30, 42, 62);
    if (!gate.open) {
      ctx.strokeStyle = '#42506a';
      ctx.lineWidth = 4;
      for (let x = -14; x <= 14; x += 9) {
        ctx.beginPath();
        ctx.moveTo(x, -30);
        ctx.lineTo(x, 32);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawSeals(game) {
    const { ctx } = this;
    for (const seal of game.world.seals) {
      if (seal.taken) continue;
      const bob = Math.sin(this.time * 2.2 + seal.x * 0.01) * 3;
      const glow = ctx.createRadialGradient(seal.x, seal.y + bob, 2, seal.x, seal.y + bob, 42);
      glow.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
      glow.addColorStop(1, 'rgba(255, 233, 168, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(seal.x, seal.y + bob, 42, 0, Math.PI * 2);
      ctx.fill();
      // A wax moon seal: gold disc, crescent cut, ribbon tails.
      ctx.save();
      ctx.translate(seal.x, seal.y + bob);
      ctx.fillStyle = '#b8433a';
      ctx.beginPath();
      ctx.moveTo(-6, 8);
      ctx.lineTo(-11, 24);
      ctx.lineTo(-2, 19);
      ctx.lineTo(3, 24);
      ctx.lineTo(6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.seal;
      ctx.fill();
      ctx.strokeStyle = '#c9973f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(4.5, -2, 9.5, Math.PI * 0.42, Math.PI * 1.58);
      ctx.strokeStyle = '#b57f27';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawCones(game) {
    const { ctx } = this;
    for (const guard of game.guards) {
      const polygon = visionConePolygon(
        guard, game.world.sightBlockers,
        GUARD.coneRange, GUARD.coneHalfAngle, GUARD.coneRays,
      );
      const gradient = ctx.createRadialGradient(
        guard.x, guard.y, 8, guard.x, guard.y, GUARD.coneRange,
      );
      const base = guard.alarmed
        ? '255, 74, 60'
        : guard.suspicion > 0.3
          ? '255, 140, 60'
          : '255, 196, 86';
      gradient.addColorStop(0, `rgba(${base}, 0.42)`);
      gradient.addColorStop(0.75, `rgba(${base}, 0.26)`);
      gradient.addColorStop(1, `rgba(${base}, 0.05)`);
      ctx.beginPath();
      ctx.moveTo(polygon[0].x, polygon[0].y);
      for (const point of polygon.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      ctx.strokeStyle = `rgba(${base}, 0.35)`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  drawCover(game) {
    const { ctx } = this;
    for (const rect of game.level.hedges) {
      ctx.fillStyle = COLORS.hedgeDark;
      ctx.beginPath();
      ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
      ctx.fill();
      for (const leaf of this.decor.hedgeLeaves.get(rect) ?? []) {
        ctx.fillStyle = leaf.shade > 0.55 ? COLORS.hedge : '#2a7a47';
        ctx.beginPath();
        ctx.arc(leaf.x, leaf.y, leaf.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(190, 255, 205, 0.16)';
      ctx.beginPath();
      ctx.roundRect(rect.x + 4, rect.y + 3, rect.w - 8, 9, 5);
      ctx.fill();
    }
    for (const rect of game.level.solids) {
      if (rect.kind === 'crate') this.drawCrate(rect);
      else this.drawStoneWall(rect);
    }
  }

  drawStoneWall(rect) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(rect.x + 4, rect.y + 6, rect.w, rect.h);
    ctx.fillStyle = COLORS.stone;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = COLORS.stoneDark;
    const horizontal = rect.w >= rect.h;
    const step = 34;
    if (horizontal) {
      for (let x = rect.x + step; x < rect.x + rect.w; x += step) {
        ctx.fillRect(x, rect.y + 3, 2.5, rect.h - 6);
      }
      ctx.fillRect(rect.x + 3, rect.y + rect.h / 2 - 1.2, rect.w - 6, 2.4);
    } else {
      for (let y = rect.y + step; y < rect.y + rect.h; y += step) {
        ctx.fillRect(rect.x + 3, y, rect.w - 6, 2.5);
      }
      ctx.fillRect(rect.x + rect.w / 2 - 1.2, rect.y + 3, 2.4, rect.h - 6);
    }
    ctx.strokeStyle = '#5d6b82';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  }

  drawCrate(rect) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(rect.x + 4, rect.y + 6, rect.w, rect.h);
    ctx.fillStyle = COLORS.crate;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = COLORS.crateDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(rect.x + 2, rect.y + 2, rect.w - 4, rect.h - 4);
    ctx.beginPath();
    ctx.moveTo(rect.x + 3, rect.y + 3);
    ctx.lineTo(rect.x + rect.w - 3, rect.y + rect.h - 3);
    ctx.moveTo(rect.x + rect.w - 3, rect.y + 3);
    ctx.lineTo(rect.x + 3, rect.y + rect.h - 3);
    ctx.stroke();
  }

  drawAim(game) {
    if (game.state !== 'playing' || game.player.pebbles <= 0) return;
    const { ctx } = this;
    const aim = game.player.aimPoint(game.input);
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = aim.inRange ? 'rgba(220, 240, 255, 0.65)' : 'rgba(255, 170, 150, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(game.player.x, game.player.y);
    ctx.lineTo(aim.x, aim.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 240, 255, 0.9)';
    ctx.fill();
    ctx.restore();
  }

  drawGuard(guard) {
    const { ctx } = this;
    const bob = Math.sin(guard.walkCycle) * 1.6;
    ctx.save();
    ctx.translate(guard.x, guard.y + bob * 0.4);
    // Shadow.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(guard.facing);
    // Coat: a navy disc with gold trim, shoulders toward facing.
    ctx.beginPath();
    ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.guardCoat;
    ctx.fill();
    ctx.strokeStyle = COLORS.guardTrim;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    // Shoulder pads.
    ctx.fillStyle = COLORS.guardTrim;
    ctx.beginPath();
    ctx.arc(3, -12, 5, 0, Math.PI * 2);
    ctx.arc(3, 12, 5, 0, Math.PI * 2);
    ctx.fill();
    // Head and cap.
    ctx.beginPath();
    ctx.arc(1, 0, 8.4, 0, Math.PI * 2);
    ctx.fillStyle = '#e8c39a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 8.8, Math.PI * 0.55, Math.PI * 1.45);
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = '#22335a';
    ctx.stroke();
    // The lantern, held ahead: the source of the cone.
    const swing = Math.sin(guard.walkCycle * 0.9) * 3;
    ctx.strokeStyle = '#caa14f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(9, 8);
    ctx.lineTo(19, 11 + swing * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(21, 12 + swing * 0.4, 6.4, 0, Math.PI * 2);
    ctx.fillStyle = guard.alarmed ? '#ff9a7a' : '#ffd98a';
    ctx.fill();
    ctx.strokeStyle = '#8a6a2a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Suspicion readout above the head: ? while wary, ! on alarm, and a
    // filling arc so the meter is readable in a screenshot.
    if (guard.suspicion > 0.04 || guard.alarmed) {
      ctx.save();
      ctx.translate(guard.x, guard.y - 30);
      ctx.beginPath();
      ctx.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * guard.suspicion);
      ctx.strokeStyle = guard.alarmed ? '#ff5a4a' : '#ffb04a';
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.fillStyle = guard.alarmed ? '#ff6a5a' : '#ffcf7a';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const mark = guard.alarmed
        ? '!'
        : guard.state === GuardState.INVESTIGATE || guard.state === GuardState.SUSPICIOUS
          ? '?'
          : '';
      if (mark) ctx.fillText(mark, 0, 1);
      ctx.restore();
    }
  }

  drawPlayer(game) {
    const { ctx } = this;
    const player = game.player;
    const bob = player.moving ? Math.abs(Math.sin(player.walkCycle)) * 2.2 : 0;
    ctx.save();
    ctx.translate(player.x, player.y - bob * 0.4);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 15 + bob * 0.4, 14, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (player.inHedge && player.sneaking) ctx.globalAlpha = 0.72;
    ctx.rotate(player.facing);
    // Teal courier cloak with a pale satchel: unmistakable against lawn.
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.courier;
    ctx.fill();
    ctx.strokeStyle = '#d9fff8';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-3, 8, 6.4, 0, Math.PI * 2);
    ctx.fillStyle = '#f2e3c2';
    ctx.fill();
    ctx.strokeStyle = '#b58a4a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Hood and face.
    ctx.beginPath();
    ctx.arc(1, 0, 8.2, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.courierDark;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3.4, 0, 5.6, 0, Math.PI * 2);
    ctx.fillStyle = '#f0c8a4';
    ctx.fill();
    // Scarf tail trailing behind.
    const flutter = Math.sin(this.time * 6) * 2.4;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-17, flutter, -24, 3 + flutter);
    ctx.stroke();
    ctx.restore();
  }

  drawPebble(game) {
    const pebble = game.player.pebbleInFlight;
    if (!pebble) return;
    const { ctx } = this;
    const x = pebble.fromX + (pebble.toX - pebble.fromX) * pebble.t;
    const y = pebble.fromY + (pebble.toY - pebble.fromY) * pebble.t;
    const height = Math.sin(pebble.t * Math.PI) * 34;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - height, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#d7dee9';
    ctx.fill();
    ctx.strokeStyle = '#77839a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  drawVignette() {
    const { ctx } = this;
    const vignette = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.42,
      VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72,
    );
    vignette.addColorStop(0, 'rgba(2, 6, 16, 0)');
    vignette.addColorStop(1, 'rgba(2, 6, 16, 0.46)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
