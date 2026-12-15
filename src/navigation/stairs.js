import { clamp } from '../model/math.js';
import { grand, grandHeight, routes, service } from '../model/plan.js';
import { EYE_HEIGHT, onGrand } from './walking.js';

function atGrandDoor({ level, x, z }, up) {
  const offset = Math.abs(x - grand.cx);
  if (up) return level === grand.h && offset < 0.85 && z >= 8.52 && z <= grand.start;
  return level === grand.end && offset < 0.81 && z >= grand.finish && z < 16.94;
}

function atServiceDoor({ level, x, z }, up) {
  if (up)
    return level === service.h && x > -13.84 && x < -12.03 && Math.abs(z - service.pts[0][1]) < 0.53;
  return level === service.end && x > -11.44 && x < -9.75 && Math.abs(z - service.pts.at(-1)[1]) < 0.69;
}

export function nearDoor(state, up) {
  if (onGrand(state) || atGrandDoor(state, up)) return grand;
  if (atServiceDoor(state, up)) return service;

  // Being near a stair drum is insufficient. The player must be in front of its door.
  return routes.find(({ st, h, end, a, b, enter, leave }) => {
    if (state.level !== (up ? h : end)) return false;
    const angle = up ? a : b;
    const dx = state.x - st.cx;
    const dz = state.z - st.cz;
    const along = dx * Math.cos(angle) + dz * Math.sin(angle);
    const across = dx * Math.sin(angle) - dz * Math.cos(angle);
    return along > st.r + 0.25 && along < (up ? enter : leave) + 0.7 && Math.abs(across) < 0.68;
  });
}

function lerp(from, to, fraction) {
  return from + (to - from) * fraction;
}

function turn(from, to, fraction) {
  const difference = to - from;
  return from + Math.atan2(Math.sin(difference), Math.cos(difference)) * fraction;
}

function smoothStep(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

function straightFlight(state, flight) {
  const target = flight.up ? grand.high : grand.low;
  // Start where the visitor is standing, including a partial climb on foot.
  const duration = 0.74 + Math.abs(flight.z - target) * 0.763;
  const progress = clamp(flight.t / duration);
  const edge = Math.min(0.2, 0.66 / duration);

  // Ease into and out of a constant-speed stride, preserving the measured pitch.
  let distance = progress - edge / 2;
  if (progress < edge) distance = (0.5 * progress ** 2) / edge;
  if (progress > 1 - edge) distance = 1 - edge - (0.5 * (1 - progress) ** 2) / edge;
  const orient = smoothStep(flight.t / 0.82);
  const finish = smoothStep((progress - 0.76) / 0.24);
  const pitch = flight.up ? lerp(0.391, 0.08, finish) : lerp(-0.887, -0.036, finish);

  state.x = lerp(flight.x, grand.cx, orient);
  state.z = lerp(flight.z, target, distance / (1 - edge));
  state.y = grandHeight(state.z) + EYE_HEIGHT;
  state.yaw = turn(flight.yaw, flight.up ? Math.PI : 0, orient);
  state.pitch = lerp(flight.pitch, pitch, orient);
  return progress === 1;
}

// Seconds at each landing, turn or change of slope in service.pts.
const serviceTimes = [0, 0.73, 1.63, 2.04, 2.49, 3.13, 3.65, 4.1, 6.59, 7.51];
const serviceDuration = serviceTimes.at(-1);

function servicePosition(time) {
  const sample = clamp(time, 0, serviceDuration);
  let next = 1;
  while (sample > serviceTimes[next]) next++;
  const previous = next - 1;
  const fraction = (sample - serviceTimes[previous]) / (serviceTimes[next] - serviceTimes[previous]);
  return service.pts[previous].map((from, axis) => lerp(from, service.pts[next][axis], fraction));
}

function serviceFlight(state, flight) {
  const time = flight.up ? flight.t : serviceDuration - flight.t;
  const direction = flight.up ? 1 : -1;
  const blend = clamp(flight.t / 0.69);
  const [x, z, height] = servicePosition(time);

  // Look through the tight turns instead of snapping at each change of direction.
  const [aheadX, aheadZ] = servicePosition(time + 0.51);
  const [behindX, behindZ] = servicePosition(time - 0.51);
  let heading = Math.atan2((behindX - aheadX) * direction, (behindZ - aheadZ) * direction);
  if (flight.up) heading -= (clamp((flight.t - 6.74) / 0.77) * Math.PI) / 2;

  state.x = lerp(flight.x, x, blend);
  state.z = lerp(flight.z, z, blend);
  state.y = height + EYE_HEIGHT;
  state.yaw = turn(flight.yaw, heading, blend);
  state.pitch = lerp(
    flight.pitch,
    clamp((serviceDuration - flight.t) / 0.67) * (flight.up ? -0.27 : -0.86),
    blend,
  );
  return flight.t >= serviceDuration;
}

function spiralFlight(state, flight) {
  const { st, h, end, a, b, enter, leave } = flight.r;
  const approachTime = 0.91;
  const sweep = b - a;
  const duration = sweep / 1.99;
  const entering = clamp(flight.t / approachTime);
  const progress = clamp((flight.t - approachTime) / duration);
  const exiting = clamp((flight.t - approachTime - duration) / approachTime);
  const angle = a + sweep * (flight.up ? progress : 1 - progress);

  // First align with the door, then move onto the tread and circle the newel.
  const align = clamp(entering * 2);
  const stepIn = clamp(entering * 2 - 1);
  const radius = st.r * 0.625;
  const entry = flight.up ? enter : leave;
  const exit = flight.up ? leave : enter;
  const distance = lerp(lerp(entry, radius, stepIn), exit, exiting);
  state.x = lerp(flight.x, st.cx + distance * Math.cos(angle), align);
  state.z = lerp(flight.z, st.cz + distance * Math.sin(angle), align);

  // The first and last 0.47 radians are level landing stones.
  state.y = h + EYE_HEIGHT + (end - h) * clamp((angle - a - 0.47) / (sweep - 0.94));
  const towardDoor = turn(flight.yaw, Math.PI / 2 - angle, align);
  const alongStair = flight.up ? -angle - Math.PI - 0.79 : -angle + 0.79;
  state.yaw = turn(turn(towardDoor, alongStair, stepIn), -Math.PI / 2 - angle, clamp(exiting * 1.55));
  state.pitch = flight.pitch * (1 - entering) + (flight.up ? -0.74 : -1.01) * entering * (1 - exiting);
  return exiting >= 1;
}

export function startRide(state, up) {
  if (state.flight) return false;
  const route = nearDoor(state, up);
  if (!route) return false;
  const { x, z, yaw, pitch } = state;
  state.flight = { r: route, up, t: 0, x, z, yaw, pitch };
  return true;
}

export function ride(state, seconds) {
  const { flight } = state;
  if (!flight || !Number.isFinite(seconds) || seconds <= 0) return;
  flight.t += seconds;
  let finished;
  if (flight.r === grand) finished = straightFlight(state, flight);
  else if (flight.r === service) finished = serviceFlight(state, flight);
  else finished = spiralFlight(state, flight);
  if (finished) {
    state.level = flight.up ? flight.r.end : flight.r.h;
    state.flight = null;
  }
}
