import * as T from '../../vendor/three.js';
import { pi, sin, cos, tau } from '../model/math.js';
import { poly, floors, profile } from '../model/plan.js';

export function buildMasonry(context) {
  const { canvas2, canvasTex, rnd, forkRandom, box, put, path, extrude, walls, gaps, windows } = context;
  const { stone, trim } = context.materials;
  function makePane(chapel, sun = 0) {
    const random = sun ? forkRandom() : rnd;
    let c = canvas2(192, 384);
    c.fillStyle = chapel ? '#263a51' : sun ? 'rgba(255,247,222,' + sun + ')' : 'rgba(196,219,215,.18)';
    c.fillRect(0, 0, 192, 384);
    let cols = ['#893641', '#d8a643', '#345e94', '#739b9e', '#efe0b5', '#a63426', '#354f83'];
    for (let j = -1; j < 10; j++)
      for (let i = -1; i < 6; i++) {
        let x = 48 * i + 24 * (j & 1),
          y = j * 48;
        c.beginPath();
        c.moveTo(x, y - 48);
        c.lineTo(x - 24, y);
        c.lineTo(x, y + 48);
        c.lineTo(x + 24, y);
        c.closePath();
        c.fillStyle = chapel
          ? cols[Math.floor(random() * 7)]
          : 'rgba(232,246,238,' + random() * 0.22 + ')';
        c.fill();
        c.strokeStyle = chapel ? '#312522' : 'rgba(46,49,42,.9)';
        c.lineWidth = 2.7;
        c.stroke();
        if (chapel) {
          c.fillStyle = '#f3ca74';
          c.beginPath();
          c.arc(x, y, 6, 0, tau);
          c.fill();
        }
      }
    if (chapel) {
      c.strokeStyle = '#ce9f53';
      c.lineWidth = 13;
      c.strokeRect(4, 4, 184, 376);
    }
    return new T.MeshBasicMaterial({
      map: canvasTex(c.canvas),
      transparent: !chapel,
      depthWrite: chapel,
      side: T.DoubleSide,
    });
  }
  const diamond = makePane(false),
    painted = makePane(true);
  let landingPane, sidePane;
  function archPts(w, rise, spring) {
    let pts = [];
    for (let i = 0; i <= 20; i++) {
      let t = i / 10 - 1;
      pts.push([
        w * 0.5 * sin((t * pi) / 2),
        spring + rise * (0.66 * cos((t * pi) / 2) + 0.34 * (1 - Math.abs(t))),
      ]);
    }
    return pts;
  }
  // Baseline runs clockwise around exterior. Positive local depth is inward.
  function masonry(x, z, X, Z, y, H, depth, cuts = [], outer = false, surface = stone) {
    let L = Math.hypot(X - x, Z - z),
      c = (X - x) / L,
      s = (Z - z) / L,
      a = Math.atan2(-s, c),
      off = outer ? 0 : -depth / 2;
    function loc(u, v = depth * 0.5) {
      return [x + c * u - s * (off + v), z + s * u + c * (off + v)];
    }
    function cub(u, v, w, h, d, m = surface, t = depth / 2, solid = false) {
      let [xx, zz] = loc(u, t);
      box(xx, y + v, zz, w, h, d, m, a, solid);
    }
    function shape(pts, t, d, m, dx = 0, dy = 0) {
      let [xx, zz] = loc(dx, t);
      put(extrude(path(pts, T.Shape), d, m), m, xx, y + dy, zz, a);
    }
    function full(l, r) {
      if (r - l < 0.001) return;
      cub((l + r) / 2, 0, r - l, H, depth, surface, depth / 2, true);
      walls.push({ p: loc(l), q: loc(r), y, d: depth });
    }
    let holes = cuts
        .map(([v, w, k = outer ? 'window' : 'door']) => [
          v === null ? L / 2 : Math.abs(c) > Math.abs(s) ? (v - x) / c : (v - z) / s,
          w,
          k,
        ])
        .sort((a, b) => a[0] - b[0]),
      end = 0;
    for (let [u, w, k] of holes) {
      let door = k === 'door' || k === 'entry' || k === 'gallery',
        slit = k === 'slit',
        shaft = k === 'shaft',
        church = k === 'rose',
        lofty = k === 'high';
      let sill = door ? 0 : k === 'landing' ? 0.79 : shaft ? 0.76 : slit ? 1.19 : lofty ? 0.88 : 0.93,
        ht = door
          ? k === 'entry'
            ? 3.04
            : 2.48
          : slit
            ? 1.43
            : lofty
              ? 4.72
              : k === 'landing'
                ? 3.19
                : shaft
                  ? 2.61
                  : church
                    ? 3.92
                    : 3.15;
      ht = Math.min(ht, H - sill - 0.32);
      let l = u - w / 2,
        r = u + w / 2,
        rise = slit ? 0.09 : Math.min(w * 0.47, ht * 0.33),
        spring = sill + ht - rise;
      full(end, l);
      end = r;
      let [xx, zz] = loc(u),
        A = archPts(w, rise, spring);
      gaps.push({ p: loc(l), q: loc(r), y, d: depth, k });
      shape([...A, [w / 2, H], [-w / 2, H]], 0, depth, surface, u);
      if (!door) {
        cub(u, 0, w, sill, depth, surface, depth / 2, true);
        cub(u, sill - 0.11, w + 0.26, 0.135, depth + 0.23, trim);
        windows.push({
          x: xx,
          z: zz,
          y: y + sill + ht * 0.48,
          w,
          h: ht,
          shaft,
          church,
          dx: -s,
          dz: c,
          d: depth,
        });
      }
      let band = slit ? 0.085 : door ? 0.124 : 0.135;
      for (let face of [0, depth]) {
        let t = face - 0.054;
        for (let i of [-1, 1])
          cub(u + (i * (w + band)) / 2, sill, band, spring - sill, 0.108, trim, face);
        let B = archPts(w + 2 * band, rise + band, spring);
        shape([...A, ...B.slice().reverse()], t, 0.11, trim, u);
        if (!slit) {
          for (let i of [-1, 1]) {
            cub(u + (i * (w + band)) / 2, spring - 0.076, band + 0.1, 0.102, 0.2, trim, face);
            cub(u + (i * (w + band)) / 2, sill, band + 0.055, 0.23, 0.16, trim, face);
          }
          let shell = archPts(w + 2 * band + 0.1, rise + band + 0.06, spring);
          shape([...B, ...shell.reverse()], face - 0.032, 0.066, trim, u);
        }
      }
      if (!door) {
        let t = shaft ? depth * 0.42 : Math.min(0.28, depth * 0.36),
          n = slit ? 1 : w > 1.97 ? 3 : 2;
        if (!shaft && !slit) {
          let m = church ? painted : diamond,
            p = path([[-w / 2, sill], ...A, [w / 2, sill]], T.Shape),
            g = new T.ShapeGeometry(p),
            uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++)
            uv.setXY(i, (uv.getX(i) + w * 0.5) / 0.89, (uv.getY(i) - sill) / 1.78);
          if (k === 'landing') {
            m = w > 1.5 ? (landingPane ??= makePane(false, 0.67)) : (sidePane ??= makePane(false, 0.31));
          }
          let [xx, zz] = loc(u, t);
          put(g, m, xx, y, zz, a);
        }
        if (k === 'landing') {
          // The lobby has paired pointed lights with a carved stone head.
          let [gx, gz] = loc(u, t - 0.092),
            panel = path([[-w / 2, sill], ...A, [w / 2, sill]], T.Shape);
          const foot = spring - w * 0.157;
          function lightHead(side, offset = 0) {
            let top = [];
            for (let j = -16; j <= 16; j++) {
              let f = j / 16;
              let x = side * w * 0.25 + (0.205 * w + offset) * sin((f * pi) / 2);
              let Y =
                foot +
                (0.292 * w + offset) *
                  (0.5 * cos((f * pi) / 2) +
                    0.5 * (1 - Math.abs(f)) -
                    0.098 * Math.exp(-(((Math.abs(f) - 0.526) / 0.095) ** 2)));
              top.push([x, Y]);
            }
            return top;
          }
          for (let s of [-1, 1]) {
            let top = lightHead(s),
              rim = lightHead(s, 0.035);
            panel.holes.push(path([[top[0][0], sill + 0.013], ...top, [top[32][0], sill + 0.013]]));
            shape([...top, ...rim.slice().reverse()], t - 0.12, 0.241, trim, u);
            for (let j of [0, 32])
              cub(u + 0.5 * (top[j][0] + rim[j][0]), sill, 0.035, foot - sill, 0.241, trim, t);
          }
          let foil = [];
          for (let i = 0; i < 64; i++) {
            let v = (tau * i) / 64,
              r = w * (0.093 + 0.023 * cos(4 * v));
            foil.push([r * cos(v), spring + 0.265 * w + r * sin(v)]);
          }
          panel.holes.push(path(foil));
          put(extrude(panel, 0.184, trim), trim, gx, y, gz, a);
          cub(u, sill, 0.065, foot - sill, 0.266, trim, t);
          cub(u, sill, 0.155, 0.16, 0.27, trim, t);
        } else if (!slit) {
          let head = spring - 0.33;
          for (let i = 1; i < n; i++)
            cub(l + (i * w) / n, sill, 0.098, head - sill + 0.18, 0.19, trim, t);
          cub(u, head, w, 0.11, 0.2, trim, t);
          for (let i = 0; i < n; i++) {
            let v = l + ((i + 0.5) * w) / n;
            shape(
              [
                ...archPts(w / n - 0.075, 0.38, head - 0.4),
                ...archPts(w / n + 0.02, 0.48, head - 0.4).reverse(),
              ],
              t - 0.057,
              0.114,
              trim,
              v,
            );
          }
          if (!shaft) {
            const rr = Math.min(0.24, w * 0.133);
            let [tx, tz] = loc(u, t);
            put(new T.TorusGeometry(rr, 0.049, 6, 20), trim, tx, y + spring + rise * 0.28, tz, a);
            for (let j of [-1, 1])
              cub(u + j * w * 0.32, head, 0.073, 0.36 + rise * 0.68, 0.118, trim, t);
            if (depth > 1.35)
              for (let j of [-1, 1])
                cub(u + j * (w / 2 - 0.19), 0, 0.38, 0.44, depth - 0.47, trim, depth / 2 + 0.2);
          }
        }
      }
    }
    full(end, L);
  }
  function edge(p, q) {
    let [x, z] = p,
      [X, Z] = q,
      l = Math.hypot(X - x, Z - z),
      c = (X - x) / l,
      s = (Z - z) / l;
    return (u, v, y, w, h, d, m = stone, b = false) =>
      box(x + c * u - s * v, y, z + s * u + c * v, w, h, d, m, Math.atan2(-s, c), b);
  }
  function parapet(p, q, y, scale = 1) {
    let seg = edge(p, q),
      l = Math.hypot(p[0] - q[0], p[1] - q[1]),
      n = Math.max(1, Math.round(l / (1.95 * scale)));
    seg(l / 2, 0.28, y, l + 0.23, 0.93, 0.65, stone, true);
    seg(l / 2, 0.28, y + 0.88, l + 0.25, 0.14, 0.77, trim);
    for (let i = 0; i < n; i++) {
      let u = (l * (i + 0.5)) / n,
        w = (l / n) * 0.517;
      seg(u, 0.28, y + 1.02, w, 0.91, 0.65);
      seg(u, 0.28, y + 1.93, w + 0.095, 0.12, 0.758, trim);
    }
  }
  // Build the outer shell, then share the same opening builder with the internal walls.
  poly.forEach((p, i) => {
    let q = poly[(i + 1) % poly.length],
      seg = edge(p, q),
      l = Math.hypot(p[0] - q[0], p[1] - q[1]),
      pr = profile[i];
    for (let j = 0; j < 3; j++) {
      let D = Array.isArray(pr[0]) ? pr[0][j] : pr[0],
        h = floors[j];
      masonry(...p, ...q, h, floors[j + 1] - h, D, pr[j + 1] || [], true);
    }
    seg(l / 2, 0.74, -0.5, l + 0.24, 6.49, 1.54, stone, true);
    for (let k = 0; k < 4; k++)
      seg(l / 2, 0.22 - k * 0.068, 5.72 - 0.23 * k, l + 0.15 + k * 0.065, 0.232, 0.74, trim);
    for (let [h, v, d] of [
      [10.71, 0.17, 0.29],
      [10.89, 0.08, 0.2],
      [16.73, 0.29, 0.235],
      [21.24, 0.185, 0.36],
      [21.48, 0.22, 0.56],
      [21.69, 0.31, 0.72],
    ])
      seg(l / 2, 0.065, h, l + 0.23, v, d, trim);
    for (let j = 0.57; j < l; j += 1.6) seg(j, 0, 21.06, 0.24, 0.24, 0.38, trim);
    parapet(p, q, 22);
  });

  return { masonry, edge, parapet };
}
