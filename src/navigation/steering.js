import { sin, cos } from '../model/math.js';

// Subdivide long frames and test each axis separately to slide along stone walls.
const maxStride = 0.082;
export function steer(navigation, keys, seconds) {
  const { state } = navigation;
  if (state.flight || !Number.isFinite(seconds) || seconds <= 0) return false;
  const held = (key) => Number(keys.has(key));
  const turn = held('arrowleft') - held('arrowright');
  state.yaw += turn * seconds * 1.7;
  const forward = held('w') + held('arrowup') - held('s') - held('arrowdown');
  const right = held('d') - held('a');
  if (!forward && !right) return Boolean(turn);
  const fast = keys.has('shift');
  const speed = navigation.onGrand()
    ? fast
      ? 2.18
      : 1.29
    : fast
      ? 6.65
      : state.level === 0
        ? 3.58
        : 2.83;
  const steps = Math.ceil((seconds * speed) / maxStride);
  const stride = (seconds * speed) / Math.hypot(forward, right) / steps;
  const dx = stride * (right * cos(state.yaw) - forward * sin(state.yaw));
  const dz = -stride * (right * sin(state.yaw) + forward * cos(state.yaw));
  let moved = false;
  for (let step = 0; step < steps; step++) {
    if (navigation.move(state.x + dx, state.z)) moved = true;
    if (navigation.move(state.x, state.z + dz)) moved = true;
  }
  return moved || Boolean(turn);
}
