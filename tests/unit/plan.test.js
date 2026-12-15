import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floors, poly, profile, stairs, routes, mapLevel, levelLabels } from '../../src/model/plan.js';
import { stops, stopIndex } from '../../src/model/tour.js';
import { mapProjection } from '../../src/ui/plan.js';
import { createNavigation } from '../../src/navigation/index.js';

test('each tower edge has a wall thickness for every enclosed storey', () => {
  assert.equal(profile.length, poly.length);
  for (const [edge, [depth]] of profile.entries()) {
    const thicknesses = Array.isArray(depth) ? depth : floors.slice(1).map(() => depth);
    assert.equal(thicknesses.length, floors.length - 1);
    assert.ok(
      thicknesses.every((value) => value > 0 && Number.isFinite(value)),
      'edge ' + edge,
    );
  }
});

test('the spiral model connects successive doorways with no skipped floors', () => {
  assert.equal(routes.length, 4);
  for (const stair of stairs) {
    const flights = routes.filter((route) => route.st === stair);
    assert.deepEqual(
      flights.map((route) => [route.h, route.end]),
      stair.ports.slice(1).map(([end], i) => [stair.ports[i][0], end]),
    );
    for (const { a, b, enter, leave } of flights) {
      assert.ok(b > a && b - a <= 4 * Math.PI);
      assert.ok(enter > stair.r && leave > stair.r);
    }
  }
});

test('all 28 tour stops have unique names, a valid pose and a corresponding map', () => {
  const navigation = createNavigation({ blocks: [], groundAt: () => 0 });
  assert.equal(stops.length, 28);
  assert.equal(stopIndex.size, stops.length);
  assert.equal(stopIndex.get('South stair'), 12);
  for (const [i, stop] of stops.entries()) {
    navigation.teleport(stop);
    const { x, y, z, yaw, pitch, level } = navigation.state;
    assert.ok([x, y, z, yaw, pitch].every(Number.isFinite), stop.name);
    assert.ok(levelLabels[level] && stop.note, stop.name);
    assert.equal(stopIndex.get(stop.name), i);
    assert.equal(navigation.floor(), mapLevel(level));
    assert.ok([0, ...floors].includes(navigation.floor()));
    if (floors.includes(level)) assert.ok(navigation.canStand(x, z, level), stop.name);
  }
});

test('every stop fits in both map sizes, with equal metres per pixel in X and Z', () => {
  for (const { name, level, x, z } of stops) {
    for (const [width, height] of [
      [561, 561],
      [1126, 942],
    ]) {
      const { unit, project } = mapProjection(width, height, mapLevel(level), level === 100);
      const [u, v] = project(x, z);
      assert.ok(u >= 0 && u < width && v >= 0 && v < height, name);
      const [east, south] = project(x + 1, z + 1);
      assert.ok(Math.abs(east - u - unit) < 1e-9);
      assert.ok(Math.abs(south - v - unit) < 1e-9);
    }
  }
});
