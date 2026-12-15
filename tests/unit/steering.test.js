import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createNavigation } from '../../src/navigation/index.js';
import { steer } from '../../src/navigation/steering.js';

function createWalker(blocks = []) {
  const nav = createNavigation({ blocks, groundAt: () => 0 });
  nav.teleport({ x: 0, z: 60, level: 0 });
  return nav;
}

test('a diagonal, a single key and duplicate forward bindings move the same distance', () => {
  for (const held of [['w'], ['w', 'd'], ['w', 'arrowup']]) {
    const nav = createWalker();
    assert.equal(steer(nav, new Set(held), 0.1), true);
    assert.ok(Math.abs(Math.hypot(nav.state.x, nav.state.z - 60) - 0.358) < 1e-8);
  }
});
test('substeps prevent a fast walker from tunnelling through a thin wall while still allowing sliding', () => {
  const nav = createWalker([[0, 59.6, 4, 0.025, 0, 3, 1, 0]]);
  steer(nav, new Set(['shift', 'w', 'd']), 0.16);
  assert.ok(nav.state.z >= 59.6 + 0.025 + 0.213);
  assert.ok(nav.state.x > 0.7);
});
test('look direction controls movement, and no elapsed time leaves the walker stationary', () => {
  const nav = createWalker();
  assert.equal(steer(nav, new Set(['w']), 0), false);
  nav.state.yaw = Math.PI / 2;
  steer(nav, new Set(['w']), 0.1);
  assert.ok(nav.state.x < -0.35);
  assert.ok(Math.abs(nav.state.z - 60) < 1e-8);
});
