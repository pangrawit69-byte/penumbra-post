// Tuning constants for Penumbra Post. One place to balance speeds, vision,
// detection, and noise so the stealth feel can be adjusted without hunting
// through the AI or rendering code.

export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 13,
  walkSpeed: 168, // pixels per second
  sneakSpeed: 82,
  hedgeSpeedFactor: 0.62, // wading through a hedge row is slow
  turnRate: 14, // facing interpolation per second
  pebblesPerLevel: 5,
  pebbleRange: 340,
  pebbleFlightSeconds: 0.42,
  noiseRadiusWalk: 92, // guards hear footsteps inside this radius
  noiseRadiusSneak: 0,
  noiseInterval: 0.34, // seconds between footstep noise pulses
};

export const GUARD = {
  radius: 14,
  patrolSpeed: 74,
  investigateSpeed: 104,
  chaseSpeed: 196,
  returnSpeed: 96,
  coneRange: 252,
  coneHalfAngle: 0.56, // radians either side of facing
  coneRays: 46, // raycast samples across the cone for cover clipping
  peripheralRange: 44, // guards feel someone right beside them
  catchDistance: 27,
  pauseAtWaypoint: 1.15, // seconds spent looking around
  lookSweepAngle: 0.72,
  suspiciousSeconds: 1.6,
  investigateLookSeconds: 2.1,
  loseSightSeconds: 2.6, // chase memory after losing the courier
};

export const DETECTION = {
  // Suspicion gained per second at point blank, dead center of the cone.
  peakRate: 1.55,
  edgeFactor: 0.34, // multiplier at the cone's rim
  farFactor: 0.42, // multiplier at maximum cone range
  sneakFactor: 0.52,
  shadowFactor: 0.46,
  hedgeFactor: 0.16, // hidden inside a hedge while sneaking
  lampFactor: 1.5, // standing in a lamp pool is conspicuous
  rustleRate: 0.5, // moving fast inside a hedge draws eyes
  decayRate: 0.34, // suspicion lost per second while unseen
  suspiciousAt: 0.34, // guard stops and stares
  investigateAt: 0.68, // guard walks toward the glimpse
  alarmAt: 1.0, // full meter: chase
};

export const NOISE = {
  pebbleRadius: 238, // the clink carries this far
  rustleRadius: 128,
};

export const COLORS = {
  night: '#0a1626',
  lawnDark: '#123527',
  lawnLight: '#17452f',
  gravel: '#8d8574',
  gravelDark: '#6f6858',
  stone: '#aeb9c6',
  stoneDark: '#77839a',
  hedge: '#1d5c38',
  hedgeDark: '#123d24',
  crate: '#8a613c',
  crateDark: '#66452a',
  courier: '#2fd4c4',
  courierDark: '#12857c',
  guardCoat: '#31456e',
  guardTrim: '#e8b34b',
  coneCalm: 'rgba(255, 196, 86, 0.30)',
  coneWary: 'rgba(255, 140, 60, 0.38)',
  coneAlarm: 'rgba(255, 74, 60, 0.44)',
  seal: '#ffe9a8',
  gate: '#bfe9ff',
};
