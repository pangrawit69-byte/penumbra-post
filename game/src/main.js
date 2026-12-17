// Penumbra Post: boot, game loop, and the state machine that runs a night
// of deliveries — title, three gardens, caught, and the walk home at dawn.

import { GameAudio } from './audio.js';
import { NOISE, PLAYER, VIEW } from './config.js';
import { createGuards, peakSuspicion } from './guards.js';
import { Input } from './input.js';
import { LEVELS } from './levels.js';
import { Particles } from './particles.js';
import { Player } from './player.js';
import { Renderer } from './render.js';
import { World } from './world.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const hud = {
  level: document.getElementById('hud-level'),
  seals: document.getElementById('hud-seals'),
  pebbles: document.getElementById('hud-pebbles'),
  objective: document.getElementById('hud-objective'),
  eye: document.getElementById('hud-eye'),
  time: document.getElementById('hud-time'),
};
const banner = document.getElementById('banner');
const bannerTitle = document.getElementById('banner-title');
const bannerText = document.getElementById('banner-text');
const bannerKeys = document.getElementById('banner-keys');

class Game {
  constructor() {
    this.input = new Input(canvas, VIEW.width, VIEW.height);
    this.audio = new GameAudio();
    this.renderer = new Renderer(ctx);
    this.state = 'title';
    this.levelIndex = 0;
    this.time = 0;
    this.runTime = 0;
    this.timesSpotted = 0;
    this.attempts = 1;
    this.bannerTimer = 0;
    this.loadLevel(0);
    this.showTitle();
    this.applyShotPose();
  }

  get level() {
    return LEVELS[this.levelIndex];
  }

  loadLevel(index) {
    this.levelIndex = index;
    this.world = new World(this.level);
    this.player = new Player(this.level.start, this.level.pebbles);
    this.guards = createGuards(this.level);
    this.particles = new Particles(this.level.seed);
    this.levelTime = 0;
    this.updateHud();
  }

  showBanner(title, text, keys) {
    bannerTitle.textContent = title;
    bannerText.textContent = text;
    bannerKeys.textContent = keys;
    banner.classList.remove('hidden');
  }

  hideBanner() {
    banner.classList.add('hidden');
  }

  showTitle() {
    this.state = 'title';
    this.showBanner(
      'Penumbra Post',
      'The garden archive is closed, the lantern guards are walking, and three moon seals wait in every garden.\nCollect them all, then slip through the moon gate unseen.',
      'WASD move · Shift sneak · Mouse aim · Click throw pebble · Enter to begin',
    );
  }

  startLevel(index) {
    this.loadLevel(index);
    this.state = 'playing';
    this.bannerTimer = 2.6;
    this.showBanner(this.level.name, this.level.subtitle, '');
  }

  startRun() {
    this.runTime = 0;
    this.timesSpotted = 0;
    this.attempts = 1;
    this.startLevel(0);
  }

  // Deterministic poses for the entry screenshots: real renders of the
  // game's own code, staged so each frame shows the stealth clearly.
  applyShotPose() {
    const shot = new URLSearchParams(location.search).get('shot');
    if (!shot) return;
    const poses = {
      1: () => {
        this.startLevel(0);
        this.hideBanner();
        this.player.x = 640;
        this.player.y = 500;
        this.player.facing = -Math.PI / 2;
        this.guards[0].x = 640;
        this.guards[0].y = 118;
        this.guards[0].facing = Math.PI / 2;
        this.guards[0].suspicion = 0.42;
        this.guards[1].x = 640;
        this.guards[1].y = 300;
        this.guards[1].facing = Math.PI / 2;
        this.guards[2].x = 700;
        this.guards[2].y = 634;
        this.guards[2].facing = Math.PI;
        this.input.mouseX = 820;
        this.input.mouseY = 430;
      },
      2: () => {
        this.startLevel(1);
        this.hideBanner();
        this.world.seals[0].taken = true;
        this.player.x = 560;
        this.player.y = 360;
        this.player.facing = 0.4;
        this.guards[2].x = 640;
        this.guards[2].y = 280;
        this.guards[2].facing = Math.PI / 2 + 0.35;
        this.guards[2].suspicion = 0.84;
        this.input.mouseX = 760;
        this.input.mouseY = 470;
        this.updateHud();
      },
      3: () => {
        this.startLevel(2);
        this.hideBanner();
        this.world.seals[0].taken = true;
        this.world.seals[1].taken = true;
        this.player.x = 640;
        this.player.y = 560;
        this.player.facing = -Math.PI / 2;
        this.guards[0].suspicion = 0.3;
        this.guards[6].x = 640;
        this.guards[6].y = 300;
        this.guards[6].facing = Math.PI / 2;
        this.guards[6].suspicion = 0.55;
        this.input.mouseX = 500;
        this.input.mouseY = 430;
        this.updateHud();
      },
      4: () => {
        this.loadLevel(2);
        this.showTitle();
      },
    };
    poses[shot]?.();
    this.shotPose = true;
  }

  update(dt) {
    this.time += dt;
    if (this.input.anyGesture) this.audio.unlock();
    if (this.input.consume('muteQueued')) this.audio.toggleMute();

    if (this.state === 'title') {
      this.particles.update(dt);
      this.idleGuards(dt);
      if (this.input.consume('confirmQueued')) this.startRun();
      return;
    }
    if (this.state === 'caught' || this.state === 'victory') {
      this.particles.update(dt);
      if (this.input.consume('confirmQueued')) {
        if (this.state === 'victory') this.showTitle();
        else this.startLevel(this.levelIndex);
      }
      return;
    }
    if (this.input.consume('pauseQueued')) {
      this.state = this.state === 'paused' ? 'playing' : 'paused';
      if (this.state === 'paused') {
        this.showBanner('Paused', 'The lanterns wait with you.', 'P to resume · M to mute');
      } else {
        this.hideBanner();
      }
    }
    if (this.state === 'paused') return;
    if (this.input.consume('restartQueued')) {
      this.attempts += 1;
      this.startLevel(this.levelIndex);
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.hideBanner();
    }

    this.levelTime += dt;
    this.runTime += dt;

    if (this.input.consume('throwQueued')) {
      if (this.player.throwPebble(this.input)) this.audio.pebbleThrow();
    }
    this.input.consume('confirmQueued');

    const events = this.player.update(dt, this.input, this.world);
    for (const guard of this.guards) guard.update(dt, this.player, this.world, events);
    this.handleEvents(events);
    if (this.state !== 'playing') return;

    const seal = this.world.collectSealAt(this.player.x, this.player.y, this.player.radius);
    if (seal) {
      this.audio.sealChime(this.world.sealsTaken - 1);
      this.particles.sparkle(seal.x, seal.y, '#ffe9a8', 26);
      if (this.world.gate.open) {
        this.audio.gateOpen();
        this.particles.sparkle(this.world.gate.x, this.world.gate.y, '#bfe9ff', 34);
      }
    }

    if (this.world.atGate(this.player.x, this.player.y, this.player.radius)) {
      this.completeLevel();
      return;
    }

    this.particles.update(dt);
    this.audio.setSuspicion(peakSuspicion(this.guards));
    this.updateHud();
  }

  // Guards keep walking behind the title screen so it feels alive.
  idleGuards(dt) {
    const events = [];
    const ghost = { ...this.player, x: -200, y: -200, sneaking: true, inHedge: false, rustling: false };
    for (const guard of this.guards) guard.update(dt, ghost, this.world, events);
  }

  handleEvents(events) {
    for (const event of events) {
      switch (event.type) {
        case 'footstep':
          this.audio.footstep(event.surface, event.loud);
          if (event.loud) {
            this.particles.noiseRing(event.x, event.y, PLAYER.noiseRadiusWalk);
            for (const guard of this.guards) {
              guard.hearNoise(event.x, event.y, PLAYER.noiseRadiusWalk);
            }
          }
          break;
        case 'rustle':
          this.audio.rustle();
          this.particles.rustle(event.x, event.y);
          for (const guard of this.guards) {
            guard.hearNoise(event.x, event.y, NOISE.rustleRadius);
          }
          break;
        case 'pebbleLanded':
          this.audio.pebbleClink();
          this.particles.noiseRing(event.x, event.y, NOISE.pebbleRadius, 'rgba(255, 220, 150, 0.6)');
          this.particles.sparkle(event.x, event.y, '#d7dee9', 8);
          for (const guard of this.guards) {
            guard.hearNoise(event.x, event.y, NOISE.pebbleRadius);
          }
          break;
        case 'guardWary':
          this.audio.wary();
          break;
        case 'alarm':
          this.timesSpotted += 1;
          this.audio.alarm();
          break;
        case 'caught':
          this.state = 'caught';
          this.attempts += 1;
          this.audio.caught();
          this.audio.setSuspicion(0);
          this.showBanner(
            'Caught by lantern light',
            'A guard takes the satchel, politely, and walks you to the gate.\nThe seals will wait for a quieter courier.',
            'Enter to try this garden again',
          );
          break;
        default:
          break;
      }
    }
  }

  completeLevel() {
    this.audio.levelClear();
    this.audio.setSuspicion(0);
    this.particles.sparkle(this.world.gate.x, this.world.gate.y, '#bfe9ff', 40);
    if (this.levelIndex + 1 < LEVELS.length) {
      this.startLevel(this.levelIndex + 1);
      return;
    }
    this.state = 'victory';
    const minutes = Math.floor(this.runTime / 60);
    const seconds = Math.floor(this.runTime % 60).toString().padStart(2, '0');
    const rating =
      this.timesSpotted === 0
        ? 'Ghost of the Archive — never seen'
        : this.timesSpotted <= 2
          ? 'Shadow Courier — barely a rumor'
          : 'Lucky Postman — the lanterns know your name';
    this.showBanner(
      'Delivered before dawn',
      `Every moon seal delivered in ${minutes}:${seconds}, spotted ${this.timesSpotted} time${this.timesSpotted === 1 ? '' : 's'} across ${this.attempts} attempt${this.attempts === 1 ? '' : 's'}.\n${rating}.`,
      'Enter to return to the title',
    );
  }

  updateHud() {
    hud.level.textContent = this.level.name.split(' — ')[0];
    hud.seals.textContent =
      '●'.repeat(this.world.sealsTaken) + '○'.repeat(this.world.seals.length - this.world.sealsTaken);
    hud.pebbles.textContent = '◆'.repeat(Math.max(0, this.player.pebbles));
    hud.objective.textContent = this.world.gate.open
      ? 'The moon gate is open — slip through unseen'
      : `Collect the moon seals (${this.world.sealsTaken}/${this.world.seals.length})`;
    const peak = peakSuspicion(this.guards);
    hud.eye.textContent = peak > 0.66 ? '◉' : peak > 0.3 ? '◎' : '○';
    hud.eye.style.color = peak > 0.66 ? '#ff6a5a' : peak > 0.3 ? '#ffb04a' : '#9fc6e8';
    const total = Math.floor(this.runTime);
    hud.time.textContent = `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000 || 0.016);
    this.lastFrame = now;
    if (!this.shotPose) this.update(dt);
    else {
      this.time += dt;
      this.particles.update(dt);
    }
    this.renderer.draw(this);
    requestAnimationFrame((next) => this.frame(next));
  }
}

const game = new Game();
game.lastFrame = performance.now();
requestAnimationFrame((now) => game.frame(now));
