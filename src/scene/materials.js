import * as T from '../../vendor/three.js';
import { sin } from '../model/math.js';
export const mat = (col) => new T.MeshLambertMaterial({ color: col, side: T.DoubleSide });
export function canvasTex(c) {
  let t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
export function canvas2(n, m = n) {
  let c = document.createElement('canvas');
  c.width = n;
  c.height = m;
  return c.getContext('2d');
}
// Tileable, multiscale stone and grain synthesiser, including recessed mortar joints.
function fabric(rnd, kind, size, n, rows, cols, base) {
  const ctx = canvas2(n),
    d = ctx.createImageData(n, n),
    a = d.data,
    grain = kind === 'timber',
    slates = kind === 'slate',
    flags = kind === 'flag',
    lead = kind === 'lead';
  let noise = new Float32Array(n * n),
    medium = new Float32Array(n * n);
  for (let h = 4; h <= n; h *= 2) {
    let f = Float32Array.from({ length: h * h }, () => rnd() - 0.5),
      s = h / n;
    for (let j = 0; j < n; j++) {
      let v = j * s,
        k = Math.floor(v),
        l = k * h,
        r = ((k + 1) % h) * h;
      v -= k;
      v = v * v * (3 - 2 * v);
      for (let i = 0; i < n; i++) {
        let u = i * s,
          o = Math.floor(u),
          p = (o + 1) % h;
        u -= o;
        u = u * u * (3 - 2 * u);
        let m = ((1 - u) * f[l + o] + u * f[l + p]) * (1 - v) + ((1 - u) * f[r + o] + u * f[r + p]) * v;
        noise[j * n + i] += m * (h < 64 ? 1 : 0.75);
        if (h >= 32) medium[j * n + i] += m;
      }
    }
  }
  let stones = [];
  for (let j = 0; j < rows; j++) {
    let i = (-rnd() * 0.73) / cols,
      arr = [];
    for (let k = 0; k < cols; k++) {
      let w =
        k === cols - 1
          ? arr[0].x + 1 - i
          : (1 + (rnd() - 0.5) * (grain || slates || lead ? 0 : 0.56)) / cols;
      w = Math.min(w, 1 + i * -1 - ((cols - k - 1) * 0.6) / cols + (arr[0]?.x || i));
      arr.push({ x: i, w, b: rnd() - 0.5, t: rnd() - 0.5, c: rnd() - 0.5 });
      i += w;
    }
    stones.push(arr);
  }
  let row = n / rows;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let I = j * n + i,
        q = noise[I],
        fine = medium[I],
        speck = rnd() - 0.5;
      let v = (j + (!grain && !slates && !lead ? 1.35 * q + 0.8 * fine : 0.38 * q) + n) / row,
        jj = Math.floor(v) % rows,
        e = stones[jj];
      let at = (i + (!grain && !slates ? 1.7 * q : 0)) / n;
      if (at >= 1 + e[0].x) at--;
      let tile = e[0];
      for (let p of e) if (at >= p.x) tile = p;
      let u = (at - tile.x) * n,
        L = tile.w * n,
        y = (v % 1) * row;
      let edge = Math.min(u, L - u, y, row - y),
        b = tile.b,
        c = tile.c,
        t = tile.t;
      let brightness, hue;
      if (grain) {
        let g = (y + 5.5 * q + 1.3 * fine + 3 * sin(i * 0.023 + jj * 2)) * 0.99;
        brightness =
          0.97 +
          b * 0.34 +
          0.085 * q +
          0.09 * speck +
          0.036 * sin(4 * g) +
          0.045 * sin(g * 0.42) -
          0.1 * Math.pow(Math.abs(sin(g * 0.69)), 8);
        if (edge < 1.8) brightness *= 0.47 + 0.25 * edge;
        hue = 0.07 * t;
      } else if (slates || lead) {
        brightness = 0.95 + b * 0.23 + q * 0.062 + speck * 0.086 + (y / row - 0.5) * 0.17;
        if (edge < 1.24) brightness *= lead ? 1.32 : 0.58;
        if (y < 2) brightness *= 0.73;
        hue = 0.04 * c;
      } else {
        let dx = Math.min(u, L - u),
          dy = Math.min(y, row - y),
          joint = flags ? 1.5 : 1.18;
        edge = Math.min(edge, 0.58 * (dx + dy) - 0.6) + 0.88 * fine + 0.45 * speck;
        brightness =
          0.97 +
          b * (flags ? 0.14 : 0.235) +
          q * 0.092 +
          fine * 0.068 +
          speck * 0.138 +
          (y / row - 0.5) * t * 0.18;
        if (edge < joint) brightness = (flags ? 0.55 : 0.71) + 0.14 * q + 0.23 * speck;
        else if (edge < joint + 2.35)
          brightness += (dy === y || dx === u ? 0.17 : -0.2) * (1 - (edge - joint) / 2.4);
        else if (fine < -0.69) brightness -= 0.23;
        hue = 0.074 * c + 0.036 * t + 0.023 * q;
      }
      for (let k = 0; k < 3; k++) a[4 * I + k] = base[k] * (brightness + hue * (1 - k));
      a[4 * I + 3] = 255;
    }
  ctx.putImageData(d, 0, 0);
  let m = mat(0xffffff);
  m.map = canvasTex(ctx.canvas);
  m.size = size;
  return m;
}
export function createMaterials(rnd) {
  const stone = fabric(rnd, 'stone', 5.4, 1024, 18, 8, [186, 163, 131]),
    trim = fabric(rnd, 'ashlar', 3.6, 512, 10, 5, [220, 197, 162]),
    paving = fabric(rnd, 'flag', 4, 512, 7, 5, [173, 157, 136]),
    wood = fabric(rnd, 'timber', 3.8, 512, 15, 2, [142, 89, 49]),
    oak = wood.clone(),
    roof = fabric(rnd, 'slate', 3.7, 512, 17, 11, [88, 93, 94]),
    leadRoof = fabric(rnd, 'lead', 4.4, 512, 6, 2, [130, 135, 136]),
    red = mat(0x8c3029),
    gold = mat(0xeebc5a),
    blue = mat(0x21476a),
    dark = mat(0x251c18),
    glass = new T.MeshBasicMaterial({ color: 0xffedbd }),
    white = mat(0xffedcc);
  oak.color.set(0xa99e99);
  oak.size = 3.8;

  return { stone, trim, paving, wood, oak, roof, leadRoof, red, gold, blue, dark, glass, white };
}
