// Small 2D geometry helpers: vectors, angles, and the raycasts that clip a
// guard's vision cone against walls, hedges, and crates so cover is real.

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Shortest signed difference from angle a to angle b, in (-PI, PI].
export function angleDifference(a, b) {
  let diff = (b - a) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

// Rotate `current` toward `target` by at most `maxStep` radians.
export function turnToward(current, target, maxStep) {
  const diff = angleDifference(current, target);
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}

// Distance along a ray from (ox, oy) in direction `angle` until it enters
// an axis-aligned rectangle, or Infinity when it misses within maxDist.
export function rayRectDistance(ox, oy, angle, rect, maxDist) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let tNear = 0;
  let tFar = maxDist;

  if (Math.abs(dx) < 1e-9) {
    if (ox < rect.x || ox > rect.x + rect.w) return Infinity;
  } else {
    let t1 = (rect.x - ox) / dx;
    let t2 = (rect.x + rect.w - ox) / dx;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tNear = Math.max(tNear, t1);
    tFar = Math.min(tFar, t2);
    if (tNear > tFar) return Infinity;
  }

  if (Math.abs(dy) < 1e-9) {
    if (oy < rect.y || oy > rect.y + rect.h) return Infinity;
  } else {
    let t1 = (rect.y - oy) / dy;
    let t2 = (rect.y + rect.h - oy) / dy;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tNear = Math.max(tNear, t1);
    tFar = Math.min(tFar, t2);
    if (tNear > tFar) return Infinity;
  }

  return tNear;
}

// Nearest blocker distance along one ray.
export function castRay(ox, oy, angle, blockers, maxDist) {
  let nearest = maxDist;
  for (const rect of blockers) {
    const hit = rayRectDistance(ox, oy, angle, rect, nearest);
    if (hit < nearest) nearest = hit;
  }
  return nearest;
}

// The visible cone polygon for a guard: origin plus one clipped point per
// ray across the cone, so the drawn cone stops at cover exactly where the
// guard's sight stops.
export function visionConePolygon(guard, blockers, range, halfAngle, rays) {
  const points = [{ x: guard.x, y: guard.y }];
  for (let i = 0; i <= rays; i++) {
    const angle = guard.facing - halfAngle + (2 * halfAngle * i) / rays;
    const dist = castRay(guard.x, guard.y, angle, blockers, range);
    points.push({
      x: guard.x + Math.cos(angle) * dist,
      y: guard.y + Math.sin(angle) * dist,
    });
  }
  return points;
}

// True when the straight line between two points crosses no blocker.
// A small inset keeps a guard standing against a wall from blinding itself.
export function hasLineOfSight(ax, ay, bx, by, blockers) {
  const dist = distance(ax, ay, bx, by);
  if (dist < 1) return true;
  const angle = angleTo(ax, ay, bx, by);
  return castRay(ax, ay, angle, blockers, dist) >= dist - 2;
}

export function pointInRect(x, y, rect, pad = 0) {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}

// Push a circle out of a rectangle; returns the corrected position.
export function resolveCircleRect(x, y, radius, rect) {
  const nearestX = clamp(x, rect.x, rect.x + rect.w);
  const nearestY = clamp(y, rect.y, rect.y + rect.h);
  const dx = x - nearestX;
  const dy = y - nearestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= radius * radius) return { x, y, hit: false };
  if (distSq > 1e-9) {
    const dist = Math.sqrt(distSq);
    return {
      x: nearestX + (dx / dist) * radius,
      y: nearestY + (dy / dist) * radius,
      hit: true,
    };
  }
  // Center inside the rectangle: leave by the shallowest side.
  const left = x - rect.x;
  const right = rect.x + rect.w - x;
  const top = y - rect.y;
  const bottom = rect.y + rect.h - y;
  const shallowest = Math.min(left, right, top, bottom);
  if (shallowest === left) return { x: rect.x - radius, y, hit: true };
  if (shallowest === right) return { x: rect.x + rect.w + radius, y, hit: true };
  if (shallowest === top) return { x, y: rect.y - radius, hit: true };
  return { x, y: rect.y + rect.h + radius, hit: true };
}

// Deterministic pseudo-random generator so garden decoration is stable
// between frames and screenshots.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
