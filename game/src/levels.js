// The three handcrafted gardens of Penumbra Post, as data. Coordinates are
// pixels in the 1280x720 view. Stone walls and crates are solid and block
// sight; hedge rows block sight and hide a sneaking courier, but can be
// waded through slowly. Patrol paths are waypoint loops the guards learn
// nothing from: the player learns them instead.

function stone(x, y, w, h) {
  return { x, y, w, h, kind: 'stone' };
}

function crate(x, y, size = 54) {
  return { x, y, w: size, h: size, kind: 'crate' };
}

function hedge(x, y, w, h) {
  return { x, y, w, h, kind: 'hedge' };
}

function shadow(x, y, w, h) {
  return { x, y, w, h };
}

function lamp(x, y, r = 118) {
  return { x, y, r };
}

function guard(path, speedScale = 1, startAt = 0) {
  return { path, speedScale, startAt };
}

export const LEVELS = [
  {
    name: 'Garden I — The Reading Lawn',
    subtitle: 'Three moon seals, then the gate. Stay out of the lantern light.',
    seed: 1103,
    start: { x: 92, y: 624 },
    gate: { x: 1176, y: 104 },
    seals: [
      { x: 112, y: 112 },
      { x: 640, y: 108 },
      { x: 1158, y: 636 },
    ],
    pebbles: 5,
    solids: [
      stone(430, 330, 170, 36),
      stone(150, 330, 36, 186),
      stone(1010, 300, 36, 190),
      crate(972, 478),
      crate(1032, 478),
      crate(612, 566),
      crate(300, 96, 48),
    ],
    hedges: [
      hedge(300, 196, 268, 44),
      hedge(300, 478, 268, 44),
      hedge(724, 292, 44, 248),
      hedge(876, 164, 248, 44),
      hedge(96, 430, 190, 40),
    ],
    shadows: [shadow(0, 548, 252, 172), shadow(1036, 0, 244, 168), shadow(560, 0, 190, 86)],
    lamps: [lamp(640, 398, 126), lamp(1058, 330, 104), lamp(250, 300, 96)],
    paths: [
      { x: 0, y: 330, w: 1280, h: 54 },
      { x: 606, y: 0, w: 68, h: 720 },
    ],
    guards: [
      guard([[228, 118], [1046, 118]], 1, 0),
      guard([[640, 634], [640, 226]], 0.92, 1),
      guard([[918, 634], [404, 634]], 1.05, 0),
    ],
  },
  {
    name: 'Garden II — The Statue Rows',
    subtitle: 'Patrols cross here. A pebble in the gravel buys a quiet crossing.',
    seed: 2207,
    start: { x: 92, y: 104 },
    gate: { x: 1176, y: 624 },
    seals: [
      { x: 640, y: 636 },
      { x: 1164, y: 112 },
      { x: 104, y: 636 },
    ],
    pebbles: 6,
    solids: [
      stone(330, 150, 40, 250),
      stone(910, 320, 40, 250),
      stone(520, 330, 240, 38),
      stone(150, 470, 230, 36),
      stone(900, 150, 230, 36),
      crate(560, 120),
      crate(620, 120),
      crate(560, 548),
      crate(1050, 430),
      crate(196, 250, 48),
    ],
    hedges: [
      hedge(430, 210, 250, 42),
      hedge(600, 470, 260, 42),
      hedge(120, 330, 190, 42),
      hedge(970, 330, 190, 42),
      hedge(430, 596, 180, 40),
      hedge(760, 92, 180, 40),
    ],
    shadows: [shadow(0, 0, 230, 180), shadow(1050, 548, 230, 172), shadow(470, 300, 340, 110)],
    lamps: [lamp(640, 360, 132), lamp(250, 560, 102), lamp(1030, 170, 102), lamp(640, 96, 92)],
    paths: [
      { x: 0, y: 338, w: 1280, h: 52 },
      { x: 606, y: 0, w: 68, h: 720 },
      { x: 0, y: 612, w: 1280, h: 44 },
    ],
    guards: [
      guard([[180, 118], [1100, 118]], 1, 1),
      guard([[180, 634], [1100, 634]], 1.04, 0),
      guard([[640, 200], [640, 540]], 0.96, 0),
      guard([[240, 270], [1040, 270]], 0.9, 1),
      guard([[1040, 452], [240, 452]], 0.94, 0),
    ],
  },
  {
    name: 'Garden III — The Moon Gate Court',
    subtitle: 'Every lantern in the archive walks this court. Patience is the key.',
    seed: 3313,
    start: { x: 640, y: 648 },
    gate: { x: 640, y: 84 },
    seals: [
      { x: 104, y: 104 },
      { x: 1176, y: 104 },
      { x: 640, y: 360 },
    ],
    pebbles: 7,
    solids: [
      stone(250, 220, 300, 38),
      stone(730, 220, 300, 38),
      stone(250, 462, 300, 38),
      stone(730, 462, 300, 38),
      stone(596, 300, 88, 120),
      crate(120, 330),
      crate(1106, 330),
      crate(420, 96, 48),
      crate(812, 96, 48),
      crate(420, 580, 48),
      crate(812, 580, 48),
    ],
    hedges: [
      hedge(96, 196, 150, 42),
      hedge(1034, 196, 150, 42),
      hedge(96, 482, 150, 42),
      hedge(1034, 482, 150, 42),
      hedge(520, 150, 240, 40),
      hedge(520, 532, 240, 40),
    ],
    shadows: [shadow(0, 0, 220, 170), shadow(1060, 0, 220, 170), shadow(520, 610, 240, 110), shadow(0, 300, 120, 130), shadow(1160, 300, 120, 130)],
    lamps: [lamp(640, 360, 120), lamp(320, 360, 104), lamp(960, 360, 104), lamp(640, 120, 96)],
    paths: [
      { x: 0, y: 334, w: 1280, h: 52 },
      { x: 606, y: 0, w: 68, h: 720 },
      { x: 0, y: 60, w: 1280, h: 48 },
      { x: 0, y: 612, w: 1280, h: 48 },
    ],
    guards: [
      guard([[150, 140], [1130, 140]], 1.02, 0),
      guard([[1130, 584], [150, 584]], 1.02, 0),
      guard([[180, 360], [520, 360]], 0.95, 1),
      guard([[1100, 360], [760, 360]], 0.95, 1),
      guard([[400, 280], [400, 448]], 0.9, 0),
      guard([[880, 448], [880, 280]], 0.9, 0),
      guard([[640, 240], [640, 492]], 0.88, 1),
    ],
  },
];
