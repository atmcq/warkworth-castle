import * as T from '../../vendor/three.js';
import { pi, sin, cos } from '../model/math.js';

import { createTextiles } from './textiles.js';
export function createProps(context) {
  const { scene, box, put, collider, rnd, pointFlame, mat, materials } = context;
  const { oak, wood, stone, dark, trim, red, blue } = materials;
  const half = pi / 2,
    sides = [-1, 1],
    chestnut = mat(0x704325),
    bronze = new T.MeshPhongMaterial({ color: 0xae7332, specular: 0x754219, shininess: 22 }),
    pewter = new T.MeshPhongMaterial({ color: 0xa49c87, specular: 0x67635b, shininess: 19 }),
    clay = mat(0x985b35),
    bottle = mat(0x4f6544),
    crust = mat(0xc28542),
    wax = mat(0xffe2a6),
    flame = new T.MeshBasicMaterial({ color: 0xffeb9a });

  const { art, cloth, hem, linen, sacred, weave } = createTextiles(context);
  function local(x, y, z, a = 0) {
    let p = (u, v, d) => [x + u * cos(a) + d * sin(a), y + v, z + d * cos(a) - u * sin(a)];
    let b = (u, v, d, w, h, l, m, s = false, r = 0) => box(...p(u, v, d), w, h, l, m, a, s, r);
    let obj = (g, m, u, v, d, r = 0) => put(g, m, ...p(u, v, d), a, r);
    return { p, b, obj };
  }
  function panel(x, y, z, a, w, h, m, fold = 0.045, rod = true) {
    let { obj, b } = local(x, y, z, a),
      g = new T.PlaneGeometry(w, h, 32, 5),
      p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let s = u.getX(i),
        t = u.getY(i),
        f = sin(31 * s + 0.28 * sin(5 * t + 3 * s)) + 0.42 * sin(49 * s - 0.39 * t);
      p.setZ(i, fold * f);
      p.setY(i, p.getY(i) - fold * (1 - t) * (0.8 + 0.7 * sin(15 * s)));
    }
    g.computeVertexNormals();
    obj(g, m, 0, h / 2, 0);
    if (rod) {
      b(0, h, 0, w + 0.24, 0.052, 0.052, oak);
      for (let i of sides) obj(new T.OctahedronGeometry(0.07), bronze, i * (w / 2 + 0.14), h + 0.03, 0);
    }
  }
  function lathe(x, y, z, m, points, n = 12) {
    put(
      new T.LatheGeometry(
        points.map(([x, y]) => new T.Vector2(x, y)),
        n,
      ),
      m,
      x,
      y,
      z,
    );
  }
  function round(x, y, z, r, h, m, rt = r, n = 12) {
    put(new T.CylinderGeometry(rt, r, h, n), m, x, y + h / 2, z);
  }
  function jar(x, y, z, m = clay) {
    shade(x, y, z, 0.493, 0.487);
    lathe(x, y, z, m, [
      [0.09, 0],
      [0.14, 0.12],
      [0.122, 0.19],
      [0.065, 0.24],
      [0.057, 0.3],
      [0.07, 0.325],
      [0.046, 0.329],
      [0.043, 0.29],
      [0.04, 0.14],
      [0, 0.14],
    ]);
    put(new T.TorusGeometry(0.075, 0.014, 5, 10), m, x + 0.119, y + 0.216, z);
  }
  function cup(x, y, z, m = bronze) {
    shade(x, y, z, 0.278, 0.227);
    lathe(
      x,
      y,
      z,
      m,
      [
        [0.056, 0],
        [0.05, 0.014],
        [0.018, 0.029],
        [0.011, 0.073],
        [0.047, 0.098],
        [0.065, 0.173],
        [0.058, 0.174],
        [0.036, 0.111],
        [0, 0.093],
      ],
      10,
    );
  }
  const baked = new T.MeshLambertMaterial({
    map: art(256, 128, (g) => {
      let grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, '#dbac69');
      grad.addColorStop(0.34, '#bc7934');
      grad.addColorStop(0.68, '#8f4617');
      grad.addColorStop(1, '#543019');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 128);
      weave(g, 256, 128);
    }),
  });
  function bread(x, y, z) {
    let g = new T.SphereGeometry(0.113, 10, 6);
    g.scale(1, 0.65, 0.928);
    put(g, baked, x, y + 0.061, z);
    for (let i of sides) box(x + i * 0.031, y + 0.127, z, 0.009, 0.006, 0.078, wax, 0.2);
    shade(x, y, z, 0.396, 0.283);
  }
  let lightMap = art(128, 128, (g) => {
    let s = g.createRadialGradient(64, 64, 0, 64, 64, 63);
    s.addColorStop(0, '#fff');
    s.addColorStop(0.12, '#ffffff80');
    s.addColorStop(0.43, '#ffffff25');
    s.addColorStop(1, '#ffffff00');
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
  });
  let halo = new T.SpriteMaterial({
    map: lightMap,
    color: 0xff9946,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.7,
  });
  function glow(x, y, z, k) {
    let o = new T.Sprite(halo);
    o.position.set(x, y, z);
    o.scale.set(k, k, 1);
    scene.add(o);
  }
  function candle(x, y, z, h = 0.17) {
    lathe(
      x,
      y,
      z,
      bronze,
      [
        [0.092, 0],
        [0.084, 0.023],
        [0.037, 0.044],
        [0.023, 0.101],
        [0.077, 0.13],
        [0.08, 0.147],
        [0.028, 0.143],
      ],
      9,
    );
    round(x, y + 0.138, z, 0.031, h, wax, 0.028, 8);
    let top = y + h + 0.136;
    round(x, top, z, 0.018, 0.073, flame, 0.001, 7);
    glow(x, top + 0.033, z, 0.84);
  }
  function wheel(x, y, z, r, top) {
    let g = new T.TorusGeometry(r, 0.035, 6, 24);
    g.rotateX(half);
    put(g, bronze, x, y, z);
    round(x, y + r, z, 0.021, top - y - r, dark);
    for (let i = 0; i < 6; i++) {
      let a = (i * pi) / 3;
      candle(x + r * sin(a), y, z + r * cos(a), 0.124 + rnd() * 0.09);
      if (i % 2 === 0)
        box(
          x + 0.5 * r * sin(a),
          y + 0.49 * r,
          z + 0.5 * r * cos(a),
          Math.SQRT2 * r,
          0.022,
          0.022,
          dark,
          a - half,
          false,
          -pi / 4,
        );
    }
    pointFlame(x, y + 0.25, z, 1.25, 6);
  }
  function bench(x, y, z, a, w) {
    let { b } = local(x, y, z, a);
    b(0, 0.414, 0, w, 0.07, 0.34, wood, true);
    for (let i of sides) b(i * (w / 2 - 0.22), 0, 0, 0.13, 0.42, 0.31, oak);
    b(0, 0.14, 0, w - 0.26, 0.08, 0.075, oak);
  }
  function board(x, y, z, a, w, d = 1, cover = false) {
    shade(x, y, z, w * 1.35, d * 2.45, a);
    let { b, obj } = local(x, y, z, a);
    b(0, 0.728, 0, w, 0.085, d, wood, true);
    for (let i of sides) {
      let u = i * (w / 2 - 0.29);
      b(u, 0.016, 0, 0.166, 0.094, d * 0.97, oak);
      b(u, 0.108, 0, 0.14, 0.58, d * 0.42, oak);
      b(u, 0.63, 0, 0.16, 0.12, d * 0.94, oak);
    }
    b(0, 0.26, 0, w - 0.18, 0.11, 0.115, oak);
    if (cover) {
      b(0, 0.811, 0, w + 0.017, 0.012, d + 0.01, linen);
      for (let i of sides) {
        b(i * w * 0.5, 0.41, 0, 0.019, 0.41, d + 0.01, linen);
        for (let t of [0.451, 0.49]) b(i * w * 0.5, t, 0, 0.023, 0.02, d + 0.015, blue);
        let g = new T.PlaneGeometry(w + 0.016, 0.306, 48, 4),
          P = g.attributes.position,
          U = g.attributes.uv;
        for (let j = 0; j < P.count; j++) {
          let s = U.getX(j),
            t = 1 - U.getY(j);
          P.setZ(j, t * 0.032 * (1.15 + sin(s * 61) * 0.54 + cos(s * 38) * 0.51));
          P.setY(j, P.getY(j) + t * 0.014 * (sin(s * 27) + 0.46 * cos(s * 46)));
          U.setY(j, 0.37 * t);
        }
        g.computeVertexNormals();
        if (i < 0) g.rotateY(pi);
        obj(g, linen, 0, 0.669, i * (d * 0.5 + 0.007));
      }
    }
  }
  function chair(x, y, z, a) {
    let { b } = local(x, y, z, a);
    b(0, 0.44, 0, 0.68, 0.12, 0.64, oak, true);
    b(0, 0.56, 0.03, 0.61, 0.091, 0.52, red);
    b(0, 0.51, -0.28, 0.61, 0.84, 0.084, wood);
    for (let i of sides) {
      b(0.31 * i, 0, -0.28, 0.09, 1.54, 0.09, oak);
      b(0.31 * i, 0, 0.26, 0.074, 0.82, 0.074, oak);
      b(0.31 * i, 0.788, 0, 0.1, 0.071, 0.7, oak);
      b(0.31 * i, 1.46, -0.28, 0.105, 0.087, 0.105, bronze);
    }
    b(0, 1.292, -0.28, 0.7, 0.1, 0.13, oak);
    b(0, 1, -0.22, 0.19, 0.19, 0.025, bronze, false, 0.785);
  }
  function chest(x, y, z, a, w = 1.4) {
    shade(x, y, z, w * 1.58, 1.32, a);
    let { b } = local(x, y, z, a);
    b(0, 0.06, 0, w, 0.54, 0.61, wood, true);
    b(0, 0.6, 0, w + 0.043, 0.081, 0.65, oak);
    for (let i of sides) {
      b(w * 0.38 * i, 0, 0, 0.074, 0.694, 0.663, dark);
      b(w * 0.38 * i, 0.12, 0.332, 0.028, 0.028, 0.016, bronze);
      b(w * 0.38 * i, 0.521, 0.332, 0.028, 0.028, 0.016, bronze);
    }
    b(0, 0.466, 0.33, 0.13, 0.15, 0.045, bronze);
  }
  const staves = new T.MeshLambertMaterial({
    map: art(512, 256, (g) => {
      for (let i = 0; i < 16; i++) {
        let v = 105 + rnd() * 44;
        g.fillStyle = 'rgb(' + v + ',' + v * 0.625 + ',' + v * 0.384 + ')';
        g.fillRect(i * 32, 0, 32, 256);
        for (let k = 0; k < 50; k++) {
          let x = i * 32 + 1 + rnd() * 29;
          g.strokeStyle = k % 2 ? '#fead701f' : '#2c100731';
          g.lineWidth = 0.3 + rnd() * 1.35;
          g.beginPath();
          g.moveTo(x, 0);
          g.bezierCurveTo(x + 3, 85, x - 4, 141, x + 1, 256);
          g.stroke();
        }
        g.fillStyle = '#3a190f';
        g.fillRect(i * 32, 0, 1.61, 256);
      }
      weave(g, 512, 256);
    }),
  });
  function cask(x, y, z, r = 0.42) {
    let f = r / 0.42;
    lathe(
      x,
      y,
      z,
      staves,
      [
        [0.33, 0.014],
        [0.38, 0.24],
        [0.4, 0.53],
        [0.38, 0.86],
        [0.33, 1.07],
        [0.316, 1.069],
        [0.316, 1.029],
      ].map(([a, b]) => [a * f, b * f]),
      16,
    );
    let g = new T.CircleGeometry(0.324 * f, 16);
    g.rotateX(-half);
    put(g, wood, x, y + 1.036 * f, z, rnd() * pi);
    for (let [v, q] of [
      [0.06, 0.357],
      [0.36, 0.407],
      [0.74, 0.407],
      [0.973, 0.361],
    ])
      put(new T.CylinderGeometry(q * f, q * f, 0.044 * f, 16, 1, true), dark, x, y + (v + 0.022) * f, z);
  }
  // Shadowing at the feet of heavy objects, independent of sun direction.
  const contact = new T.MeshBasicMaterial({
    color: 0x120e0b,
    map: art(64, 64, (g) => {
      let s = g.createRadialGradient(32, 32, 0, 32, 32, 31);
      s.addColorStop(0, '#ffffffde');
      s.addColorStop(0.5, '#ffffff83');
      s.addColorStop(1, '#ffffff00');
      g.fillStyle = s;
      g.fillRect(0, 0, 64, 64);
    }),
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  function shade(x, y, z, w, d, a = 0) {
    let g = new T.PlaneGeometry(w, d);
    g.rotateX(-half);
    put(g, contact, x, y + 0.013, z, a);
  }
  const fireArt = art(256, 256, (g) => {
    for (let i = 0; i < 54; i++) {
      let x = 14 + rnd() * 230,
        w = 3 + rnd() * 22,
        base = 227 + rnd() * 24,
        h = (25 + rnd() * 193) * (1 - i / 67),
        dx = (rnd() - 0.5) * 48;
      let s = g.createLinearGradient(x, base, x, base - h);
      s.addColorStop(0, '#fff4bc');
      s.addColorStop(0.34, '#ffc158ea');
      s.addColorStop(0.61, '#ff7925b5');
      s.addColorStop(0.97, '#c9321e31');
      s.addColorStop(1, '#85271300');
      g.fillStyle = s;
      g.beginPath();
      g.moveTo(x - w / 2, base);
      g.bezierCurveTo(x - w, base - h * 0.36, x + dx + 12, base - h * 0.74, x + dx * 0.7, base - h);
      g.bezierCurveTo(x + dx + 25, base - h * 0.7, x + w, base - h * 0.39, x + w / 2, base);
      g.fill();
    }
  });
  const blaze = new T.MeshBasicMaterial({
    map: fireArt,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
  });
  function hearth(x, y, z, a, w, h, cook = false) {
    let { b, p, obj } = local(x, y, z, a),
      archH = cook ? 2.2 : 1.65,
      q = w - 0.64;
    b(0, 0, 0.44, w + 0.09, 0.134, 1.16, trim, true);
    b(0, 0.12, 0.092, w - 0.27, archH, 0.23, dark);
    b(0, 0.12, 0.42, w - 0.34, 0.063, 0.71, dark);
    for (let i of sides) {
      let j = (w / 2 - 0.152) * i;
      b(j, 0.12, 0.364, 0.31, archH, 0.73, stone, true);
      b(j, 0.12, 0.393, 0.39, 0.19, 0.81, trim);
      b(j, archH - 0.19, 0.418, 0.45, 0.19, 0.83, trim);
      b(j, 0.3, 0.701, 0.137, archH - 0.48, 0.17, trim);
      b((q - 0.21) * i * 0.5, archH - 0.095, 0.658, 0.24, 0.25, 0.24, trim, false, 0.785);
    }
    b(0, archH, 0.35, w, 0.29, 0.724, stone);
    b(0, archH + 0.291, 0.43, w + 0.22, 0.117, 0.89, trim);
    b(0, archH + 0.412, 0.41, w + 0.1, 0.065, 0.81, trim);
    let hood = new T.CylinderGeometry(1 / Math.sqrt(2), 1 / Math.sqrt(2), 0.84, 4, 1, false, pi / 4),
      v = hood.attributes.position;
    for (let i = 0; i < v.count; i++) {
      let high = v.getY(i) > 0;
      v.setX(i, v.getX(i) * w * (high ? 0.65 : 1));
      v.setZ(i, (v.getZ(i) + 0.5) * (high ? 0.36 : 0.75));
    }
    let tex = hood.attributes.uv;
    for (let i = 0; i < tex.count; i++)
      tex.setXY(i, (v.getX(i) + v.getZ(i)) / 5.4, 0.3 + v.getY(i) / 5.4);
    hood.computeVertexNormals();
    obj(hood, stone, 0, archH + 0.887, 0);
    b(0, archH + 1.299, 0.141, w * 0.65, h - archH - 1.43, 0.386, stone);
    for (let i = 0; i < 6; i++)
      obj(
        new T.CylinderGeometry(0.052, 0.061, 0.45 + rnd() * 0.31, 7),
        i % 2 ? oak : chestnut,
        (rnd() - 0.5) * q * 0.55,
        0.249 + rnd() * 0.132,
        0.32 + rnd() * 0.37,
        half + (rnd() - 0.5) * 0.55,
      );
    obj(new T.PlaneGeometry(q * 0.71, 0.79), blaze, 0, 0.68, 0.41);
    obj(new T.PlaneGeometry(q * 0.59, 0.44), blaze, 0.05, 0.495, 0.63);
    glow(...p(0, 0.46, 0.72), 2.4);
    pointFlame(...p(0, 0.63, 0.99), 1.8, 5);
    if (cook) {
      b(0, 1.99, 0.587, q + 0.11, 0.045, 0.047, dark);
      b(0.23, 1.17, 0.588, 0.029, 0.84, 0.029, dark);
      let [u, j, k] = p(0.23, 0.645, 0.588);
      lathe(
        u,
        j,
        k,
        dark,
        [
          [0.013, 0],
          [0.22, 0.06],
          [0.306, 0.244],
          [0.23, 0.396],
          [0.271, 0.414],
          [0.27, 0.438],
          [0.195, 0.433],
          [0.139, 0.284],
          [0, 0.25],
        ],
        16,
      );
      obj(new T.TorusGeometry(0.24, 0.018, 5, 14, pi), dark, 0.23, 1.039, 0.586);
    }
  }
  function vault(x, y, z, a, w, l, h) {
    let { b, obj } = local(x, y, z, a),
      rise = Math.min(w * 0.44, 1.84),
      n = 16;
    for (let i = 0; i < n; i++) {
      let t = (i * pi) / n,
        r = t + pi / n,
        dx = ((cos(r) - cos(t)) * w) / 2,
        dy = rise * (sin(r) - sin(t));
      b(
        ((cos(t) + cos(r)) * w) / 4,
        h - rise + (rise * (sin(t) + sin(r))) / 2 - 0.058,
        0,
        Math.hypot(dx, dy) + 0.041,
        0.16,
        l,
        stone,
        false,
        Math.atan2(dy, dx),
      );
    }
    for (let j = 1; j <= l / 2.8; j++) {
      let curve = new T.CatmullRomCurve3(
        Array.from(
          { length: 13 },
          (_, i) => new T.Vector3(cos((i * pi) / 12) * w * 0.5, h - rise + rise * sin((i * pi) / 12), 0),
        ),
      );
      let g = new T.TubeGeometry(curve, 18, 0.136, 7, false);
      obj(g, trim, 0, 0, -l * 0.5 + j * 2.57);
    }
  }
  function joists(x, z, w, d, top, a = 0, rich = false) {
    let { b, obj } = local(x, top, z, a),
      n = Math.ceil(w / 1.5);
    for (let i = 0; i <= n; i++) {
      let u = (i / n - 0.5) * w;
      b(u, -0.55, 0, 0.218, 0.33, d + 0.21, oak);
      if (rich) {
        b(u, -0.59, 0, 0.171, 0.071, d, red);
        b(u, -0.594, 0, 0.037, 0.014, d, bronze);
        for (let j of sides) b(u, -0.83, (d * 0.5 - 0.102) * j, 0.29, 0.31, 0.44, trim);
      }
    }
    if (rich)
      for (let i = -1; i <= 1; i++) {
        let v = (i * d) / 3;
        b(0, -0.66, v, w, 0.115, 0.158, oak);
        b(0, -0.676, v, w, 0.025, 0.075, blue);
        for (let j = 1; j < n; j++)
          obj(new T.DodecahedronGeometry(0.134), bronze, (j / n - 0.5) * w, -0.658, v);
      }
  }
  function trusses(x, z, w, d, top, a = 0) {
    let { b, obj } = local(x, top, z, a),
      n = Math.ceil(w / 2.75);
    for (let i = 0; i <= n; i++) {
      let u = (i / n - 0.5) * w;
      b(u, -1.15, 0, 0.256, 0.365, d + 0.43, oak);
      b(u, -1.16, 0, 0.149, 0.063, d + 0.33, chestnut);
      for (let j of sides) {
        let v = j * (d / 2 - 0.1);
        b(u, -3.04, v, 0.272, 2.43, 0.274, oak);
        b(u, -3.27, v, 0.41, 0.231, 0.56, trim);
        b(u, -3.47, v, 0.34, 0.22, 0.425, trim);
        let pts = [];
        for (let k = 0; k <= 8; k++) {
          let r = (k * pi) / 16;
          pts.push(new T.Vector3(u, -3.04 + 1.93 * sin(r), j * (d * 0.5 - 0.09 - 2.6 * (1 - cos(r)))));
        }
        obj(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, 0.122, 7, false), oak, 0, 0, 0);
      }
    }
    for (let j = -2; j <= 2; j++) b(0, -0.788, (j * d) / 5, w + 0.3, 0.54, 0.213, oak);
  }
  function caskRow(x, z, n, r, a = 0, y = 6) {
    let w = 2 * r * n,
      { p } = local(x, y, z, a);
    for (let i = 0; i < n; i++) cask(...p((i + 0.5) * 2 * r - w / 2, 0, 0), r * (0.88 + 0.107 * rnd()));
    collider(x, z, w, r * 1.54, y, r * 2.1, a);
    shade(x, y, z, w * 1.47, 1.96, a);
  }

  return {
    local,
    round,
    jar,
    cup,
    bread,
    glow,
    candle,
    wheel,
    bench,
    board,
    chair,
    chest,
    caskRow,
    shade,
    hearth,
    vault,
    joists,
    trusses,
    lathe,
    panel,
    bronze,
    clay,
    pewter,
    bottle,
    crust,
    cloth,
    hem,
    chestnut,
    sacred,
    blaze,
  };
}
