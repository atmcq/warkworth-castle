import * as T from '../../vendor/three.js';
import { pi, sin, cos } from '../model/math.js';
import { grand, grandHeight } from '../model/plan.js';
export function buildSouthStair({ box, extrude, path, mat, put, canvasTex, canvas2, materials }) {
  const { stone, paving, trim, dark, oak } = materials;
  // The great stair has no newel. Its pitched soffit meets the flat vault
  // beneath the upper spiral, which has an independent doorway off the lobby.

  const { cx, left, right, start, finish, h, end, count, cut } = grand;
  const width = right - left,
    rise = (end - h) / count,
    going = (finish - start) / count;
  // Warm, fine-grained freestone for large continuous treads and arch stones.
  const block = canvas2(512),
    tile = block.createImageData(512, 512);
  let random = 7;
  function sample() {
    random = (random * 48271) % 2147483647;
    return random / 2147483647;
  }
  let q = new Float32Array(512 * 512);
  for (let scale of [4, 8, 16, 32, 64, 128, 256]) {
    let p = Float32Array.from({ length: scale * scale }, () => sample() - 0.5);
    for (let j = 0; j < 512; j++)
      for (let i = 0; i < 512; i++) {
        let x = (i * scale) / 512,
          z = (j * scale) / 512,
          a = Math.floor(x),
          b = Math.floor(z),
          c = (a + 1) % scale,
          d = (b + 1) % scale;
        let tx = x - a,
          tz = z - b;
        q[i + j * 512] +=
          (1 - tz) * ((1 - tx) * p[a + b * scale] + tx * p[c + b * scale]) +
          tz * ((1 - tx) * p[a + d * scale] + tx * p[c + d * scale]);
      }
  }
  for (let i = 0; i < q.length; i++) {
    let v = q[i] * 23 + (sample() - 0.5) * 47 - (sample() < 0.041 ? 58 : 0);
    tile.data.set([203 + v, 181 + v, 145 + v, 255], 4 * i);
  }
  block.putImageData(tile, 0, 0);
  let freestone = mat(0xffffff);
  freestone.map = canvasTex(block.canvas);
  freestone.size = 1.81;
  const tones = [
    freestone,
    ...[0xf8f4f1, 0xe4ded4, 0xf4ece3, 0xebe6e0].map((c) => {
      let m = freestone.clone();
      m.size = 1.81;
      m.color.set(c);
      return m;
    }),
  ];
  function dressed(g, m, x, y, z, a = 0) {
    g.rotateY(a);
    let v = g.attributes.position,
      u = g.attributes.uv,
      n = g.attributes.normal,
      du = sample(),
      dv = sample();
    for (let i = 0; i < v.count; i++) {
      let U = Math.abs(n.getX(i)) > 0.7 ? v.getZ(i) : v.getX(i),
        V = Math.abs(n.getY(i)) > 0.7 ? v.getZ(i) : v.getY(i);
      u.setXY(i, U / 1.82 + du, V / 1.82 + dv);
    }
    put(g, m, x, y, z);
  }
  function across(x0, x1, zy, m) {
    let g = extrude(
      path(
        zy.map(([z, y]) => [-z, y]),
        T.Shape,
      ),
      x1 - x0,
      m,
    );
    dressed(g, m, x0, 0, 0, pi / 2);
  }
  for (let i = 0; i < count; i++) {
    let z = start + i * going,
      Y = h + (i + 1) * rise,
      p = i === 0 ? 0.52 : i === 1 ? 0.25 : 0;
    let deep = z + going + 0.008,
      lip = 0.011 + sample() * 0.008;
    // Very slight tool and traffic wear, continuous across each stone.
    let m = tones[Math.floor(sample() * tones.length)],
      X = left - p - 0.012,
      X2 = right + 0.014;
    let section = [
      [z, Y - rise - 0.026],
      [z, Y - 0.041],
      [z - lip, Y - 0.03],
      [z - lip, Y - 0.012],
      [z + 0.007, Y],
      [deep, Y],
      [deep, Y - rise - 0.12],
    ];
    let side = sample() - 0.5,
      amount = 0.003 + 0.009 * sample(),
      pts = [],
      last;
    for (let j = 0; j <= 32; j++) {
      let u = j / 32,
        xx = X + (X2 - X) * u;
      let dip = amount * Math.exp(-((u - 0.5 + side * 0.32) ** 2) * 12),
        shift = sample() * 0.004 - 0.002;
      let current = section.map(([zz, yy], k) => [
        xx,
        yy - (k >= 1 && k <= 4 ? dip - shift : 0),
        zz + (k >= 1 && k <= 4 ? shift + dip * 0.66 : 0),
      ]);
      if (last)
        for (let k = 0; k < section.length; k++) {
          let n = (k + 1) % section.length;
          pts.push(...last[k], ...last[n], ...current[k], ...last[n], ...current[n], ...current[k]);
        }
      if (!j || j === 32)
        for (let k = 1; k < section.length - 1; k++)
          pts.push(...current[0], ...current[j ? k : k + 1], ...current[j ? k + 1 : k]);
      last = current;
    }
    let g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    g.computeVertexNormals();
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array((pts.length / 3) * 2), 2));
    dressed(g, m, 0, 0, 0);
  }
  // Sloping core encloses the space below the flight. The porter’s lodge remains open below the landing.
  across(
    left,
    right,
    [
      [start, 6],
      [start + going, 6.12],
      [finish, 10.94],
      [finish, 10.55],
      [14.48, 9.64],
      [14.48, 6],
    ],
    stone,
  );
  // Inclined ashlar lid. Alternating exposed faces break up the long soffit.
  for (let i = 0; i < 8; i++) {
    let a = cut + 0.17 + i * 0.392,
      b = a + 0.393,
      Y = 10.695 + i * 0.395;
    across(
      left - 0.025,
      right + 0.025,
      [
        [a, Y],
        [b, Y],
        [b, Y + 0.47],
        [a, Y + 0.47],
      ],
      tones[(i + 3) % 5],
    );
  }
  // Stone facing over the edges of both decks.
  for (let X of [left, right]) box(X, 10.742, 13.92, 0.031, 0.281, 3.13, stone);
  for (let j = 0; j < 5; j++) box(cx, 10.67, 10.185 + j * 0.49, width, 0.093, 0.485, tones[j % 5]);
  // Spandrels and individually cut wedge-shaped stones.
  function arcade(z, spring, rise, depth, base, stop, decor) {
    let w = width - 0.11,
      ring = decor ? 0.163 : 0.13;
    let v = (t, r = 0) => [
      cx + (w * 0.5 + r) * sin((t * pi) / 2),
      spring + (rise + r) * (0.73 * cos((t * pi) / 2) + 0.27 * (1 - Math.abs(t))),
    ];
    function stoneFace(pts, m, front, thick) {
      dressed(extrude(path(pts, T.Shape), thick, m), m, 0, 0, front);
    }
    let edge = Array.from({ length: 45 }, (_, i) => v(i / 22 - 1, ring - 0.012));
    stoneFace(
      [...edge, [cx + w / 2 + ring, stop], [cx - w / 2 - ring, stop]],
      stone,
      z - depth * 0.5,
      depth,
    );
    let n = decor ? 13 : 11;
    for (let j = 0; j < n; j++) {
      let t = (2 * j) / n - 1 + 0.0024,
        T = (2 * (j + 1)) / n - 1 - 0.0024,
        u = (t + T) / 2;
      let key = j === (n - 1) / 2,
        dist = key ? 0.043 : sample() * 0.012;
      stoneFace(
        [v(t), v(u), v(T), v(T, ring), v(u, ring), v(t, ring)],
        tones[(j + 1) % 5],
        z - depth / 2 - 0.024 - dist,
        depth + 0.054 + dist,
      );
    }
    for (let s of [-1, 1]) {
      let X = cx + s * (width * 0.5 - 0.012);
      box(X, base, z, 0.103, spring - base, depth + 0.04, trim);
      box(X, spring - 0.092, z, 0.19, 0.105, depth + 0.125, freestone);
      if (decor) {
        box(X, base - 0.018, z, 0.196, 0.234, depth + 0.16, trim);
        box(X, base + 0.208, z, 0.141, 0.072, depth + 0.12, freestone);
        for (let j of [-1, 1]) {
          let g = new T.CylinderGeometry(0.046, 0.052, spring - base - 0.32, 12),
            uv = g.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.19, uv.getY(i));
          put(g, freestone, X - s * 0.056, (spring + base + 0.18) * 0.5, z + j * (depth * 0.5 + 0.039));
        }
      }
    }
    if (decor)
      for (let side of [-1, 1])
        for (let o of [0.034, 0.124]) {
          let points = Array.from({ length: 43 }, (_, i) => {
            let [x, y] = v(i / 21 - 1, o);
            return new T.Vector3(x, y, z + side * (depth * 0.5 + 0.058));
          });
          put(
            new T.TubeGeometry(new T.CatmullRomCurve3(points), 48, o < 0.08 ? 0.032 : 0.021, 8, false),
            freestone,
            0,
            0,
            0,
          );
        }
  }
  arcade(10.53, 8.953, 0.568, 0.322, 6.34, 10.76, true);
  arcade(12.35, 10.045, 0.462, 0.31, 8.02, 10.99, false);
  arcade(15.562, 13.237, 0.625, 0.367, 11, 16.785, true);
  // A slim oak rail on dark pegs along the right wall of the ascent.
  function rod(x, y, z, u, v, w, r, m) {
    let P = new T.Vector3(x, y, z),
      Q = new T.Vector3(u, v, w),
      dif = Q.clone().sub(P);
    let g = new T.CylinderGeometry(r, r, dif.length() + 0.01, 14);
    let uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getY(i) * dif.length()) / 3.8, uv.getX(i) * 0.043);
    g.applyMatrix4(
      new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dif.normalize()),
      ),
    );
    put(g, m, (x + u) / 2, (y + v) / 2, (z + w) / 2);
  }
  const rx = left + 0.141;
  rod(rx, 7.037, start, rx, 12.037, finish, 0.033, oak);
  rod(rx, 12.037, finish, rx, 12.037, 15.811, 0.033, oak);
  for (let z of [10.19, 11.33, 12.85, 14.08, 15.25, 15.764]) {
    let Y = grandHeight(z) + 1.037;
    box(left + 0.01, Y - 0.269, z, 0.034, 0.209, 0.078, dark);
    rod(left, Y - 0.17, z, rx, Y - 0.17, z, 0.019, dark);
    rod(rx, Y - 0.17, z, rx, Y, z, 0.018, dark);
  }
  // An ashlar bench under the lobby lights and a paved landing.
  box(-1.88, 10.996, 16.552, 4.93, 0.017, 2.23, paving);
  box(-2.402, 10.992, 17.899, 3.07, 0.022, 0.653, paving);
  box(-1.907, 11, 17.961, 2.03, 0.391, 0.448, trim, 0, true);
  box(-1.907, 11.391, 17.945, 2.114, 0.105, 0.513, freestone);
}
