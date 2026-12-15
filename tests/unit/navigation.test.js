import assert from 'node:assert/strict';
import { test } from 'node:test';
import { floors, grand, grandHeight, routes, service } from '../../src/model/plan.js';
import { createNavigation } from '../../src/navigation/index.js';

const eyeHeight = 1.63;
const atSouthStair = { x: 0.205, z: 9.32, level: 6, yaw: Math.PI, pitch: 0.495 };

function walker(options = {}) {
  return createNavigation({ blocks: [], groundAt: () => 0, ...options });
}

function approximately(value, expected) {
  assert.ok(Math.abs(value - expected) < 1e-8, `Expected ${expected}, received ${value}`);
}

test('the lightwell and open upper rooms are inaccessible on the relevant floors', () => {
  const nav = walker();
  for (const level of floors) {
    for (const [x, z] of [
      [0, 0],
      [-1.3, 0],
      [1.3, 0],
      [0, -1.7],
      [0, 1.7],
    ]) {
      assert.equal(nav.canStand(x, z, level), false);
    }
  }
  for (const [x, z] of [
    [-6, -4],
    [3, 6],
  ]) {
    assert.equal(nav.canStand(x, z, 11), true);
    assert.equal(nav.canStand(x, z, 17), false);
    assert.equal(nav.canStand(x, z, 22), true);
  }
  assert.equal(nav.canStand(12, 12, 22), false, 'Outside the cruciform roof');
});

test('collision follows a rotated wall, rounds its corners and checks head and ankle clearance', () => {
  // Half-width 2 m, half-depth 0.5 m. The long side points along the Z axis.
  const wall = [2, 55, 2, 0.5, 0, 3, 0, 1];
  const overhead = [0, 63, 1, 1, 1.7, 3, 1, 0];
  const doorstep = [0, 63, 1, 1, 0, 0.2, 1, 0];
  const nav = walker({ blocks: [wall, overhead, doorstep] });
  nav.teleport({ x: 2.74, z: 56, level: 0 });
  const before = { ...nav.state };
  assert.equal(nav.move(2.69, 56), false);
  assert.deepEqual(nav.state, before);
  assert.equal(nav.canStand(2.64, 57.14, 0), false);
  assert.equal(nav.canStand(2.67, 57.17, 0), true);
  assert.equal(nav.canStand(0, 63, 0), true);
  assert.equal(nav.canStand(0, 63, 0.1), false);
});

test('grounds movement follows the skew bridge and rejects cliffs and missing terrain', () => {
  const nav = walker({ groundAt: (x) => (x < 0 ? 0 : x < 1 ? 0.5 : NaN) });
  assert.equal(nav.canStand(-8.6, 106, 0), true);
  assert.equal(nav.canStand(-7, 106, 0), false);
  assert.equal(nav.canStand(-12, 127, 0), false);
  nav.teleport({ x: -0.04, z: 65, level: 0 });
  assert.equal(nav.move(0.03, 65), false);
  assert.equal(nav.move(1.03, 65), false);
  assert.equal(nav.state.x, -0.04);
});

test('walking through the west entrance switches maps and keeps the cellar above the terrain', () => {
  const nav = walker({ groundAt: (x) => (x < -5.7 ? 6 : 5.1) });
  nav.teleport({ x: -5.73, z: 14.4, level: 0 });
  assert.equal(nav.floor(), 0);
  assert.equal(nav.room(), 'West entrance');
  assert.ok(nav.move(-5.67, 14.4));
  assert.equal(nav.floor(), 6);
  approximately(nav.state.y, 6 + eyeHeight);
  assert.ok(nav.move(-5.73, 14.4));
  assert.equal(nav.floor(), 0);
});

test('the lodge is below the upper stair and cannot enter the flight from the side', () => {
  const nav = walker();
  nav.teleport({ x: 0, z: 15.1, level: 6 });
  assert.ok(nav.move(0, 15.04));
  assert.equal(nav.room(), 'Porter’s lodge');
  assert.equal(nav.onGrand(), false);
  assert.equal(nav.startRide(true), false);
  assert.equal(nav.canStand(0, 13, 6), false);
  assert.equal(nav.canStand(0, 13, 11), false);
});

test('walking the broad stair in both directions follows the tread profile and floor cut', () => {
  for (const x of [-0.48, grand.cx, 0.88]) {
    const nav = walker();
    nav.teleport({ ...atSouthStair, x });
    for (const up of [true, false]) {
      for (let step = 0; step <= 144; step++) {
        const z = atSouthStair.z + (up ? step : 144 - step) * 0.05;
        assert.ok(nav.move(x, z), `Blocked at (${x}, ${z})`);
        approximately(nav.state.y, grandHeight(z) + eyeHeight);
        assert.equal(nav.floor(), z < grand.cut ? 6 : 11);
        if (z > grand.start && z < grand.finish) {
          assert.equal(nav.onGrand(), true);
          assert.equal(nav.room(), 'South stair');
        }
      }
      assert.equal(nav.room(), up ? 'The lobby' : 'South stair');
    }
  }
});

// Follow every flight one frame at a time to catch map flicker, reversed motion
// and transitions that fail to release the walker at the destination.
function traverse(nav, route, up) {
  assert.equal(nav.nearDoor(up), route);
  assert.equal(nav.startRide(up), true);
  assert.equal(nav.startRide(!up), false);
  assert.equal(nav.move(nav.state.x, nav.state.z), false);
  const from = up ? route.h : route.end;
  const to = up ? route.end : route.h;
  const visited = [nav.floor()];
  for (let frame = 0; nav.state.flight && frame < 500; frame++) {
    assert.equal(nav.state.level, from);
    const previousHeight = nav.state.y;
    nav.ride(0.025);
    const { x, y, z, yaw, pitch } = nav.state;
    assert.ok([x, y, z, yaw, pitch].every(Number.isFinite));
    assert.ok((y - previousHeight) * (to - from) >= -1e-8);
    if (visited.at(-1) !== nav.floor()) {
      assert.ok(nav.state.flight, 'The live map must change before arrival');
      visited.push(nav.floor());
    }
  }
  assert.equal(nav.state.flight, null);
  assert.deepEqual(visited, [from, to]);
  assert.equal(nav.state.level, to);
  approximately(nav.state.y, to + eyeHeight);
  assert.ok(nav.canStand(nav.state.x, nav.state.z, to));
}

test('assisted broad stair returns to its lower landing and allows resuming a partial walk', () => {
  const nav = walker();
  nav.teleport(atSouthStair);
  traverse(nav, grand, true);
  approximately(nav.state.z, grand.high);
  assert.equal(nav.room(), 'The lobby');
  traverse(nav, grand, false);
  approximately(nav.state.z, grand.low);
  for (let z = grand.low; z < 12; z += 0.05) assert.ok(nav.move(grand.cx, z));
  assert.equal(nav.move(grand.right - 0.1, nav.state.z), false);
  assert.equal(nav.nearDoor(false), grand);
  traverse(nav, grand, true);
});

test('west service stairs join the beer cellar to the buttery in both directions', () => {
  const nav = walker();
  nav.teleport({ x: -12.22, z: 0.65, level: 6 });
  traverse(nav, service, true);
  assert.equal(nav.room(), 'Buttery and pantry');
  traverse(nav, service, false);
  assert.equal(nav.room(), 'Cellar stair');
});

for (const route of routes) {
  const { st, h, end, a, b, enter, leave } = route;
  test(`${st.name} spiral connects ${h} m and ${end} m through the correct doors`, () => {
    const nav = walker();
    const x = st.cx + enter * Math.cos(a);
    const z = st.cz + enter * Math.sin(a);
    assert.equal(nav.canStand(st.cx, st.cz, h), false);
    nav.teleport({ x: 2 * st.cx - x, z: 2 * st.cz - z, level: h });
    assert.notEqual(nav.nearDoor(true), route);
    nav.teleport({ x, z, level: h });
    traverse(nav, route, true);
    approximately(nav.state.x, st.cx + leave * Math.cos(b));
    approximately(nav.state.z, st.cz + leave * Math.sin(b));
    traverse(nav, route, false);
    approximately(nav.state.x, x);
    approximately(nav.state.z, z);
  });
}

test('the south spiral has an intermediate landing with both directions available', () => {
  const nav = walker();
  nav.teleport({ x: -1.58, z: 11.41, level: 11 });
  assert.equal(nav.room(), 'South spiral');
  assert.ok(nav.startRide(true));
  nav.ride(10);
  assert.equal(nav.room(), 'Upper chambers');
  assert.equal(nav.nearDoor(false).h, 11);
  assert.equal(nav.nearDoor(true).end, 22);
  assert.ok(nav.startRide(true));
  nav.ride(10);
  assert.equal(nav.room(), 'Tower roof');
  assert.equal(nav.startRide(true), false);
  assert.ok(nav.startRide(false));
});

test('a tour jump cancels a ride, keeps other walkers independent and maps aerial stops to the grounds', () => {
  const nav = walker();
  const other = walker();
  nav.teleport(atSouthStair);
  other.teleport({ x: -3.12, z: 6.22, level: 11 });
  assert.ok(nav.startRide(true));
  nav.ride(1);
  nav.teleport({ x: -9, z: -37, level: 100, height: 11.4, name: 'The Percy lion' });
  nav.ride(10);
  assert.equal(nav.state.flight, null);
  approximately(nav.state.y, 11.4 + eyeHeight);
  assert.equal(nav.floor(), 0);
  assert.equal(nav.room(), 'The Percy lion');
  assert.equal(nav.move(0, 60), false);
  assert.equal(other.room(), 'Great hall');
  assert.equal(other.floor(), 11);
});
