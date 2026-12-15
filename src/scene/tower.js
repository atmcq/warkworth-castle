import * as T from '../../vendor/three.js';
import { pi, rect, sin, cos, tau } from '../model/math.js';
import { poly, grand, well, voids, floors, stairs } from '../model/plan.js';
import { buildMasonry } from './masonry.js';
import { buildSpirals } from './spirals.js';

export function buildTower(context) {
  const { box, mat, put, line, path, extrude, walls, materials } = context;
  const { leadRoof, paving, wood, stone, trim, oak, dark, gold, blue } = materials;
  const { masonry, edge, parapet } = buildMasonry(context);
  for (let h of floors) {
    let outline = path(poly, T.Shape),
      H = h === 11 ? 6 : 5;
    outline.holes.push(path(well));
    if (h === 11) outline.holes.push(path(rect(grand.left, grand.cut, grand.right, grand.finish)));
    if (h === 11) outline.holes.push(path(rect(-15.92, 1.77, -11.42, 2.99)));
    if (h === 17) for (let pts of voids) outline.holes.push(path(pts));
    for (let st of stairs)
      if (h > st.ports[0][0] && h <= st.ports.at(-1)[0]) {
        outline.holes.push(
          path(
            Array.from({ length: 48 }, (_, i) => [
              st.cx + st.r * cos((i * tau) / 48),
              st.cz + st.r * sin((i * tau) / 48),
            ]),
          ),
        );
      }
    let m = h === 22 ? leadRoof : h === 6 ? paving : wood,
      g = extrude(outline, 0.24, m);
    g.rotateX(pi / 2);
    put(g, m, 0, h, 0);
    if (h === 22) {
      well.forEach((p, i) => parapet(well[(i + 1) % 4], p, h, 0.7));
      continue;
    }
    let row = (z, x, X, d, ...cuts) => masonry(x, z, X, z, h, H, d, cuts),
      col = (x, z, Z, d, ...cuts) => masonry(x, z, x, Z, h, H, d, cuts);
    let win = (x, w = 1.68) => [x, w, 'shaft'];
    // True openings on all four sides, with a continuous masonry sill.
    row(-1.94, -1.79, 1.78, 0.74, win(0));
    row(1.97, -1.79, 1.78, 0.8, win(-0.04));
    col(-1.505, -1.57, 1.57, 0.57, win(0, 1.94));
    col(1.5, -1.57, 1.57, 0.56, win(h === 6 ? 0 : -0.61, h === 6 ? 1.9 : 1.38));
    if (h === 6) {
      // Entrance passage, porter, counting room, and four separate storage ranges.
      col(-1.067, 12.26, 18.6, 0.694, [16.29, 1.1]);
      masonry(-0.83, 14.57, 1.34, 14.57, 6, 3.61, 0.36);
      row(11.43, -5.68, -0.72, 1.38, [-2.29, 1.75]);
      col(-3.87, 2.14, 10.86, 0.99, [8.03, 1.36]);
      row(2.67, -11.4, -3.57, 1.12);
      row(1.64, -14.77, -11.35, 0.24);
      col(-4.22, -1.56, 2.26, 1.01, [0.85, 1.23]);
      row(-1.27, -11.17, -3.84, 1.16);
      col(-3.86, -9.56, -1.26, 0.73, [-5, 1.32]);
      col(-1.98, -13.93, -2.34, 0.93, [-5, 1.36]);
      col(1.88, -13.89, -2.16, 0.97);
      col(2.96, 2.91, 10.31, 0.96, [5.96, 1.42]);
      row(1.88, 4.21, 11.85, 1.34);
      line(2.87, 3.04, 4.48, 1.04, h, H, 0.83);
      walls.push({ p: [2.87, 3.04], q: [4.48, 1.04], y: h, d: 0.83 });
      col(2.47, -8.23, -0.22, 1.08);
      row(-2.53, 2.14, 11.27, 0.89, [5.46, 1.26]);
      row(10.09, 1.33, 8.7, 1.41);
      row(-8.6, -9.41, -3.26, 1.71);
      // Broad entry flight below the separate first-floor wall stair
      col(1.48, 9.53, 12.31, 0.72);
      col(-1.067, 10.35, 12.29, 0.694);
      // The angled soffit of the main stair forms the porter’s ceiling.
    } else {
      if (h === 11) {
        col(-4.27, 2.33, 10.74, 0.62, [3.89, 1.61], [6.66, 1.24], [8.27, 1.15]);
        row(2.53, -9.36, -4.09, 0.81, [-5.46, 1.45]);
        row(1.61, -16.01, -10.14, 0.29);
        col(-9.43, 1.5, 2.75, 0.45);
        row(1.71, -10.24, -9.45, 0.42);
        col(-6.66, 2.59, 5.81, 0.6);
        row(5.76, -10.93, -4.12, 0.52, [-9.62, 1.24]);
        row(-2.9, 0.44, 10.28, 1.29, [8.45, 1.42]);
        row(1.95, 3.16, 10.82, 0.92, [5.82, 1.56]);
        // Wall between the kitchens and the great chamber
        col(-2.48, -8.33, -2.9, 1.65);
        col(-3.36, -2.96, 2.41, 0.72);
        row(-2.74, -3.64, -1.7, 0.82);
        col(-1.89, -2.78, -1.6, 0.5);
        col(-8.79, -8.43, -1.19, 0.94, [-5.82, 3.25]);
        row(-8.14, -3.42, 5.96, 0.63, [-0.74, 1.32]);
        col(1.92, -15.6, -9.59, 0.56);
        row(-9.43, 0.04, 5.76, 0.51);
        row(-8.95, 5.89, 6.38, 1.15);
        col(5.74, -9.3, -8.14, 0.51);
      } else {
        // Rooms and enclosed wall passages around the two double-height volumes.
        col(-4.38, 2.07, 10.66, 0.89);
        row(2.04, -11.15, -3.93, 0.73, [-10.18, 1.11]);
        row(2.12, 3.19, 10.88, 0.62, [9.42, 1.02]);
        col(-4.46, -1.48, 2.26, 0.55, [-0.07, 1.27]);
        row(-1.17, -10.36, -3.85, 0.61);
        col(-9.62, -8.9, -1.2, 0.5);
        row(-8.33, -10.15, -3.36, 0.68);
        col(-2.65, -8.6, -2.39, 1.53);
        row(-2.72, -1.89, 10.37, 0.92, [2.41, 1.2]);
        col(3.02, -2.46, 2.06, 0.49, [-1.45, 1.25]);
        col(1.94, -15.44, -9.77, 0.58, [-13.9, 1.1]);
        row(-9.47, 0.04, 3.07, 0.67);
        col(-1.6, -15.31, -10.97, 0.35);
        row(-8.72, -1.49, 9.9, 0.67, [-0.58, 1.18]);
        col(8.89, 2.39, 10.04, 0.52, [5.87, 1.34, 'gallery']);
        box(8.78, 17.85, 5.87, 0.22, 0.15, 1.52, oak, 0, true);
        box(8.78, 17, 5.87, 0.17, 0.12, 1.52, oak);
        for (let j = 0; j < 7; j++) box(8.78, 17.12, 5.27 + j * 0.2, 0.072, 0.73, 0.072, oak);
        row(10.45, -4.17, -0.51, 0.54);
        col(-4.12, 10.45, 12.14, 0.52, [11.38, 1.27]);
      }
      // South lobby passage, returning around a circular bore in the wall.
      row(10.65, -2.33, -0.4, 0.5);
      row(12.47, -2.3, 1.44, 0.32);
      row(11.02, 1.39, 10.05, 1.74);
      if (h === 11) col(-4.28, 10.23, 12.23, 0.67);
      if (h === 11) col(-1.217, 12.28, 15.93, 0.994);
    }
  }
  // Pressure of the roof and rain tank are represented separately from walkable surfaces.
  box(0, 5.41, 0, 2.44, 0.08, 3.14, mat(0x395959));
  for (let [x, z, X, Z] of [
    [-1.22, -1.57, 1.22, -1.57],
    [-1.22, 1.57, 1.22, 1.57],
    [-1.22, -1.57, -1.22, 1.57],
    [1.22, -1.57, 1.22, 1.57],
  ])
    line(x, z, X, Z, 5.29, 0.71, 0.24, stone, false);

  buildSpirals(context);
  // Off-centre lookout turret. Its upper rooms are represented externally.

  const p = rect(-4.38, -2.29, -1.54, 2.29);
  for (let i = 0; i < 4; i++) {
    let q = p[(i + 1) % 4],
      a = p[i];
    masonry(...a, ...q, 22, 6.05, 0.61, i === 0 ? [[null, 1.16, 'door']] : [[null, 0.51, 'slit']], true);
    let b = edge(a, q),
      w = Math.hypot(q[0] - a[0], q[1] - a[1]);
    b(w / 2, 0.22, 27.6, w + 0.32, 0.26, 0.89, trim);
    b(w / 2, 0.24, 25.88, 0.34, 1.03, 0.57, dark);
    parapet(a, q, 28.05, 0.78);
  }
  box(-2.96, 27.91, 0, 2.86, 0.14, 4.58, leadRoof);
  box(-2.96, 28, 0, 0.089, 5, 0.089, oak);
  for (let i = 0; i < 21; i++) {
    let t = i / 21,
      b = Math.sin(t * 7) * 0.21;
    box(-2.9 + t * 2.7, 31.23 - 0.26 * t + b * 0.4, b, 0.148, 1.54, 0.042, gold);
    box(-2.9 + t * 2.7, 31.85 - 0.26 * t + b * 0.4, b, 0.152, 0.34, 0.05, blue);
  }
}
