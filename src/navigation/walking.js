import { inside } from '../model/math.js';
import { floors, grand, grandHeight, poly, stairs, voids } from '../model/plan.js';

const [groundFloor, firstFloor, secondFloor] = floors;

// All dimensions are metres. The camera sits at eye height above the walking surface.
export const EYE_HEIGHT = 1.63;
const PLAYER_RADIUS = 0.213;
const ANKLE_CLEARANCE = 0.205;
const MAX_STEP = 0.39;

function betweenLandings(z) {
  return z > grand.start && z < grand.finish;
}

function acrossStair(x) {
  return x > grand.left && x < grand.right;
}

export function onGrand({ level, x, y, z }) {
  // The porter’s lodge is directly under part of the flight. Check height as well as plan.
  return (
    (level === grand.h || level === grand.end) &&
    betweenLandings(z) &&
    acrossStair(x) &&
    Math.abs(y - EYE_HEIGHT - grandHeight(z)) < 0.079
  );
}

function overlapsBlock(x, z, height, block) {
  const [centerX, centerZ, halfWidth, halfDepth, bottom, top, cosine, sine] = block;
  if (bottom >= height + EYE_HEIGHT || top <= height + ANKLE_CLEARANCE) return false;

  // Test a circle against the nearest point on the rectangle in the block’s own axes.
  const dx = x - centerX;
  const dz = z - centerZ;
  const beyondWidth = Math.max(Math.abs(dx * cosine - dz * sine) - halfWidth, 0);
  const beyondDepth = Math.max(Math.abs(dz * cosine + dx * sine) - halfDepth, 0);
  return beyondWidth ** 2 + beyondDepth ** 2 < PLAYER_RADIUS ** 2;
}

export function canStand(blocks, x, z, height) {
  if (![x, z, height].every(Number.isFinite)) return false;
  if (z > 126 || z < -31 || x < -44 || x > 33) return false;
  // The bridge approaches the gate at an angle, then widens onto the south bank.
  if (z > 99 && Math.abs(x + 6 + 0.216 * (z - 94)) > (z < 116 ? 1.52 : 6)) return false;

  if (Math.abs(x) < 1.41 && Math.abs(z) < 1.78) return false;
  if (height >= 10.9 && !inside(x, z, poly)) return false;
  if (height === secondFloor && voids.some((opening) => inside(x, z, opening))) return false;

  // Exclude the solid stair core below and the opening in the deck above it.
  if (acrossStair(x)) {
    if (height === grand.h && z > grand.start && z < 14.4) return false;
    if (height === grand.end && z > grand.cut && z < grand.finish) return false;
  }
  for (const stair of stairs) {
    if (height < stair.ports[0][0] || height > stair.ports.at(-1)[0]) continue;
    if (Math.hypot(x - stair.cx, z - stair.cz) < stair.r + 0.46) return false;
  }
  for (const block of blocks) {
    if (overlapsBlock(x, z, height, block)) return false;
  }
  return true;
}

// The input loop divides each frame into short strides so walls stop motion along
// one axis without preventing sliding along the other.
export function walk(state, x, z, blocks, groundAt) {
  if (state.level === 100 || state.flight) return false;

  const wasOnStair = onGrand(state);
  const fromBottom = state.level === grand.h && state.z <= grand.start;
  const fromTop = state.level === grand.end && state.z >= grand.finish;
  const usingStair = betweenLandings(z) && acrossStair(x) && (wasOnStair || fromBottom || fromTop);

  let height, level;
  if (usingStair) {
    if (x < grand.left + 0.215 || x > grand.right - 0.215) return false;
    height = grandHeight(z);
    level = z >= grand.cut ? grand.end : grand.h;
  } else if (wasOnStair) {
    if (betweenLandings(z)) return false;
    height = z <= grand.start ? grand.h : grand.end;
    level = height;
  } else if (state.level >= firstFloor) {
    height = state.level;
    level = state.level;
  } else if (inside(x, z, poly)) {
    // Inside the keep the cellar floor takes precedence over the mound below.
    height = groundFloor;
    level = groundFloor;
  } else {
    height = groundAt(x, z);
    level = 0;
  }

  if (Math.abs(height - (state.y - EYE_HEIGHT)) > MAX_STEP) return false;
  if (!canStand(blocks, x, z, height)) return false;
  Object.assign(state, { x, y: height + EYE_HEIGHT, z, level });
  return true;
}
