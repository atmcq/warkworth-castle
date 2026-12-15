import * as T from '../../vendor/three.js';
import { pi, sin, cos } from '../model/math.js';
import { service, stacks } from '../model/plan.js';

export function buildDetails({ materials, box, collider, pointFlame, put }) {
  const { stone, trim, glass, oak, dark, wood, paving, white } = materials;
  const p = service.pts;
  for (let [i, n] of [
    [1, 7],
    [4, 4],
    [7, 15],
  ]) {
    let [x, z, y] = p[i],
      [X, Z, Y] = p[i + 1];
    for (let j = 0; j < n; j++) {
      let t = (j + 0.5) / n,
        a = x + t * (X - x),
        b = z + t * (Z - z),
        h = y + ((Y - y) * (j + 1)) / n;
      box(
        a,
        6,
        b,
        x === X ? 1.2 : Math.abs(X - x) / n + 0.01,
        h - 6,
        x === X ? (Z - z) / n + 0.01 : 1.24,
        j % 3 ? stone : trim,
        0,
        true,
      );
    }
  }
  for (let [x, z, y] of [p[3], p[6]]) box(x, 6, z, 1.11, y - 6, 1.14, paving, 0, true);
  collider(-13.66, 2.39, 4.48, 1.24, 10.95, 0.56);
  for (let [x, y, z] of [
    [-15.83, 8.53, 0.163],
    [-13.35, 10.83, 2.99],
    [-9.73, 12.67, 3.22],
  ]) {
    box(x, y - 0.47, z, 0.074, 0.34, 0.074, oak);
    put(new T.CylinderGeometry(0.069, 0.039, 0.073, 8), dark, x, y - 0.13, z);
    put(new T.SphereGeometry(0.046, 8, 6).scale(0.83, 1.89, 0.83), glass, x, y, z);
    pointFlame(x, y, z, 1.34, 3.75);
  }
  for (let [x, z, w, d, h] of stacks) {
    box(x, 21.96, z, w, h, d, stone, 0, true);
    box(x, 22, z, w + 0.34, 0.41, d + 0.34, trim);
    box(x, 22.4, z, w + 0.15, 0.22, d + 0.15, trim);
    box(x, 21.89 + h, z, w + 0.25, 0.21, d + 0.24, trim);
    box(x, 22.11 + h, z, w + 0.1, 0.14, d + 0.1, trim);
    let n = Math.ceil(w / 0.98);
    for (let j = 0; j < n; j++)
      box(x + w * ((j + 0.5) / n - 0.5), 22.25 + h, z, (w / n) * 0.64, 0.016, d * 0.58, dark);
  }
  // A little furniture for the gatekeeper and the lobby where visitors waited
  box(0.463, 6, 16.39, 0.31, 0.45, 1.62, oak, 0, true);
  box(0.463, 6.45, 16.39, 0.39, 0.11, 1.69, wood);
  box(-4.29, 11, 15.45, 0.39, 0.13, 2.02, wood);
  box(-4.29, 11.43, 15.45, 0.4, 0.095, 2.02, wood, 0, true);
  for (let z of [14.6, 16.3]) box(-4.29, 11, z, 0.37, 0.44, 0.13, oak);
  function sconce(x, y, z, a = 0) {
    const m = new T.MeshBasicMaterial({ color: 0xffd27b });
    box(x, y - 0.52, z, 0.18, 0.57, 0.09, oak, a);
    box(x + 0.11 * sin(a), y - 0.34, z + 0.11 * cos(a), 0.091, 0.093, 0.36, dark, a);
    put(
      new T.CylinderGeometry(0.11, 0.067, 0.13, 9),
      dark,
      x + 0.24 * sin(a),
      y - 0.23,
      z + 0.24 * cos(a),
    );
    put(
      new T.CylinderGeometry(0.046, 0.047, 0.21, 9),
      white,
      x + 0.24 * sin(a),
      y - 0.093,
      z + 0.24 * cos(a),
    );
    put(
      new T.SphereGeometry(0.036, 7, 6).scale(1, 2, 1),
      m,
      x + 0.24 * sin(a),
      y + 0.058,
      z + 0.24 * cos(a),
    );
    pointFlame(x + 0.32 * sin(a), y, z + 0.32 * cos(a), 1.32, 4.35);
  }
  sconce(-1.75, 12.97, 14.29, -pi / 2);
  sconce(-4.57, 12.87, 12.95, pi / 2);
  sconce(-1.42, 7.9, 14.95, -pi / 2);
  sconce(-9.83, 7.78, -0.62, 0);
  sconce(7.11, 7.73, 1.131, pi);
  sconce(-7.5, 7.96, -1.89, pi);
  sconce(-3.92, 12.94, 8.98, pi / 2);
  sconce(4.3, 12.99, 2.451, 0);
}
