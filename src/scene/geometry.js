import * as T from '../../vendor/three.js';
import { cos, sin } from '../model/math.js';
import { createMaterials, mat, canvas2, canvasTex } from './materials.js';

// A fresh context per scene. Building a mesh records its physical bounds and
// plan features once, so navigation and the atlas share the same geometry.
export function createContext({ renderer, scene }) {
  let seed = 73;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const forkRandom = () => {
    let local = seed;
    return () => (local = (local * 16807) % 2147483647) / 2147483647;
  };
  const materials = createMaterials(rnd);
  const { stone, oak, wood } = materials;
  const groups = {},
    blocks = [],
    fires = [];
  function pointFlame(x, y, z, strength = 1, radius = 5) {
    fires.push({ x, y, z, strength, radius });
  }
  function put(g, m, x, y, z, a = 0, b = 0) {
    if (b) g.rotateZ(b);
    if (a) g.rotateY(a);
    g.translate(x, y, z);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv)
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    (groups[m.id] ??= { m, list: [] }).list.push(g);
  }
  // Oriented footprint [centre, half extents, base/top, rotation]. Navigation
  // and light baking consume these boxes without traversing Three.js meshes.
  function collider(x, z, w, d, y, h, a = 0) {
    blocks.push([x, z, w / 2, d / 2, y, y + h, cos(a), sin(a)]);
  }
  function box(x, y, z, w, h, d, m = stone, a = 0, solid = false, b = 0) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    let g = new T.BoxGeometry(w, h, d),
      u = g.attributes.uv;
    if (m.map && m.size) {
      let ox = (x * cos(a) - z * sin(a)) / m.size,
        oy = y / m.size;
      for (let i = 0; i < 24; i++) {
        let top = i >= 8 && i < 16,
          dx = i < 8 ? d : w,
          dy = top ? d : h;
        let U = (u.getX(i) * dx) / m.size,
          V = (u.getY(i) * dy) / m.size;
        if ((m === oak || m === wood) && dy > dx * 1.5) u.setXY(i, V + oy, U + ox);
        else u.setXY(i, U + ox, V + (top ? z / m.size : oy));
      }
    }
    put(g, m, x, y + h / 2, z, a, b);
    if (solid) collider(x, z, w, d, y, h, a);
  }
  function line(x, z, X, Z, y, h, d, m = stone, s = true) {
    box(
      (x + X) / 2,
      y,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z) + 0.01,
      h,
      d,
      m,
      Math.atan2(z - Z, X - x),
      s,
    );
  }
  function path(points, type = T.Path) {
    let q = new type();
    points.forEach(([a, b], i) => (i ? q.lineTo(a, b) : q.moveTo(a, b)));
    q.closePath();
    return q;
  }
  function extrude(shape, depth, m) {
    let g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      uv = g.attributes.uv;
    if (m.size) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / m.size, uv.getY(i) / m.size);
    return g;
  }

  return {
    scene,
    renderer,
    materials,
    rnd,
    forkRandom,
    mat,
    canvas2,
    canvasTex,
    put,
    collider,
    box,
    line,
    path,
    extrude,
    pointFlame,
    groups,
    blocks,
    fires,
    walls: [],
    gaps: [],
    windows: [],
    siteShapes: [],
    sitePaths: [],
  };
}
