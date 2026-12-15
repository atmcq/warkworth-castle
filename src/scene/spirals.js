import * as T from '../../vendor/three.js';
import { pi, sin, cos, tau } from '../model/math.js';
import { stairs, routes } from '../model/plan.js';
export function buildSpirals({ extrude, path, put, box, pointFlame, materials }) {
  const { trim, paving, stone, oak, glass, leadRoof } = materials;
  function wedge(st, h, a, b, m) {
    let pts = [];
    for (let r of [0.121, st.r + 0.034])
      for (let j = 0; j <= 4; j++) {
        let ang = a + ((b - a) * (r < 0.2 ? j : 4 - j)) / 4;
        pts.push([r * cos(ang), r * sin(ang)]);
      }
    let g = extrude(path(pts, T.Shape), 0.183, m);
    g.rotateX(pi / 2);
    put(g, m, st.cx, h, st.cz);
  }
  for (let st of stairs) {
    let { cx, cz, r, ports } = st,
      base = ports[0][0],
      top = ports.at(-1)[0] === 22 ? 24.68 : 21.84;
    let newel = new T.CylinderGeometry(0.154, 0.19, top - base, 20),
      uv = newel.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.32, (uv.getY(i) * (top - base)) / 3.6);
    put(newel, trim, cx, (base + top) / 2, cz);
    for (let yi = base + 0.3; yi < top; yi += 0.53)
      put(new T.CylinderGeometry(0.182, 0.182, 0.026, 20), paving, cx, yi, cz);
    for (let i = 0; i < ports.length; i++) {
      let [h, d] = ports[i],
        a = d * pi,
        end = ports[i + 1]?.[0] || top;
      for (let j = 0; j < 40; j++) {
        let v = (j * tau) / 40,
          door = cos(v - a) > 0.784,
          low = h + (door ? 2.29 : 0);
        let w = r + 0.145;
        if (end > low)
          box(cx + w * cos(v), low, cz + w * sin(v), 0.173 * w, end - low, 0.283, stone, pi / 2 - v);
      }
      if (i === ports.length - 1) {
        wedge(st, h, a - 0.55, a + 0.55, trim);
        break;
      }
      const { b } = routes.find((route) => route.st === st && route.h === h);
      const n = Math.round((end - h) / 0.18);
      wedge(st, h, a - 0.52, a + 0.47, trim);
      for (let k = 0; k < n; k++) {
        let step = (b - a - 0.94) / n,
          u = a + 0.47 + k * step;
        wedge(st, h + ((end - h) * (k + 1)) / n, u, u + step + 0.003, k % 3 ? paving : trim);
      }
      for (let j = 0; j < 2; j++) {
        let v = a + (b - a) * (0.31 + 0.43 * j),
          Y = h + (end - h) * (0.31 + 0.43 * j) + 1.23;
        let x = cx + (r - 0.125) * cos(v),
          z = cz + (r - 0.125) * sin(v);
        box(x, Y - 0.29, z, 0.09, 0.27, 0.09, oak);
        box(x, Y - 0.06, z, 0.1, 0.14, 0.1, glass);
        pointFlame(x, Y, z, 1.12, 2.88);
      }
    }
    if (ports.at(-1)[0] === 22) {
      put(new T.CylinderGeometry(1.29, 1.32, 0.23, 24), leadRoof, cx, 24.68, cz);
      put(new T.CylinderGeometry(1.14, 1.31, 0.22, 24), trim, cx, 24.87, cz);
    }
  }
}
