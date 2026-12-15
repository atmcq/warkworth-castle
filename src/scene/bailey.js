import * as T from '../../vendor/three.js';
import { pi, tau, sin, cos } from '../model/math.js';
import { drawLion } from './heraldry.js';

/** Build the walls and older hall range on the south side of the tower.
 * The same local frames position meshes, collision boxes and map outlines.
 */
export function buildBailey(context, props) {
  const { canvas2, mat, renderer, collider, pointFlame, extrude, siteShapes } = context;
  const { stone, trim, roof, oak, dark, wood, gold, paving, red } = context.materials;
  const { grime, panes } = createWallFinishes(canvas2, mat);
  const frame = (x, z, yaw) => createBuildingFrame(context, panes, x, z, yaw);

  addCurtain(
    [
      [-11.4, 10.8],
      [-29.3, 25.2],
      [-35.1, 35.1],
      [-35.5, 47.9],
      [-36.2, 71.2],
      [-37.9, 85.2],
      [-11.2, 91.8],
    ],
    [12.2, 7.4, 7.4, 7.4, 7.4, 7.4, 7.4],
  );
  addCurtain(
    [
      [0.1, 94.5],
      [28.5, 93],
      [24.7, 72.8],
      [18.1, 33.1],
      [8.5, 11.9],
    ],
    [7.4, 7.4, 7.4, 7.4, 12.2],
    1.98,
  );
  addWallTower(-37.7, 89.2, 3.47, 11.65, 'Carrickfergus', -0.24);
  addWallTower(21.8, 37.8, 3.96, 11.2, 'Grey Mare’s Tail', 0.21);

  addWestPostern();
  const percy = createBannerMaterial(canvas2, renderer, false);
  const silk = createBannerMaterial(canvas2, renderer, true);
  addGatehouse();
  addWestHall();
  addHallRange(-32.35, 78.47, -0.095, 9.2, 13.58, 8.15, 3.81);
  addHallRange(-29.32, 44.63, -0.038, 11.03, 7.37, 5.86, 2.56);

  function parapet(A, B, height, depth) {
    let [x, z] = A,
      [X, Z] = B,
      length = Math.hypot(X - x, Z - z),
      angle = Math.atan2(z - Z, X - x),
      count = Math.max(1, Math.round(length / 2.18));
    let { block } = frame(x, z, angle);
    block(length / 2, height - 0.97, 0, length + 0.04, 0.16, depth + 0.23, trim);
    for (let i = 0; i < count; i++) {
      let u = ((i + 0.5) * length) / count,
        w = (0.59 * length) / count;
      block(u, height, 0, w, 1.03, depth);
      block(u, height + 1.03, 0, w + 0.08, 0.15, depth + 0.12, trim);
    }
  }
  function addCurtain(path, heights, width = 1.83) {
    siteShapes.push({ pts: path, type: 'wall' });
    for (let j = 0; j < path.length - 1; j++) {
      let [x, z] = path[j],
        [X, Z] = path[j + 1],
        startHeight = heights[j],
        endHeight = heights[j + 1];
      let steps = Math.ceil(Math.abs(endHeight - startHeight) / 0.77),
        angle = Math.atan2(z - Z, X - x),
        length = Math.hypot(X - x, Z - z),
        { block, toWorld, placeGeometry } = frame(x, z, angle);
      steps = Math.max(steps, 1);
      block(
        length / 2,
        -3.5,
        0,
        length + 0.35,
        Math.min(startHeight, endHeight) + 3.5,
        width,
        stone,
        0,
        true,
      );
      for (let s of [-1, 1])
        placeGeometry(
          new T.PlaneGeometry(length, 1.84),
          grime,
          length * 0.5,
          0.91,
          s * (width * 0.5 + 0.024),
        );
      for (let i = 0; i < steps; i++) {
        let u = ((i + 0.5) * length) / steps,
          height = startHeight + ((endHeight - startHeight) * (i + 0.5)) / steps;
        if (height > Math.min(startHeight, endHeight))
          block(
            u,
            Math.min(startHeight, endHeight),
            0,
            length / steps,
            height - Math.min(startHeight, endHeight),
            width,
          );
        block(u, height, 0.29, length / steps, 0.58, width * 0.6);
        parapet(
          toWorld((i * length) / steps, 0.52),
          toWorld(((i + 1) * length) / steps, 0.52),
          height + 0.58,
          0.68,
        );
        block(u, height - 0.26, 0, length / steps, 0.16, width + 0.17, trim);
      }
    }
  }
  function addSlit(wall, u, y, v) {
    wall.block(u, y - 0.09, v, 0.4, 1.68, 0.05, trim);
    wall.block(u, y, v, 0.105, 1.52, 0.07, dark);
    wall.block(u, y + 0.92, v, 0.52, 0.093, 0.08, dark);
  }
  function addWallTower(x, z, radius, height, name, angle = 0, sides = 8) {
    let local = frame(x, z, angle),
      outline = Array.from({ length: sides }, (_, i) => [
        radius * sin(((i + 0.5) * tau) / sides),
        radius * cos(((i + 0.5) * tau) / sides),
      ]);
    local.footprint(outline, 'tower', name, [0, 0]);
    local.placeGeometry(
      new T.CylinderGeometry(radius * 0.98, radius * 0.98, 0.28, sides, 1, false, pi / sides),
      roof,
      0,
      height - 0.3,
      0,
    );
    let base = new T.CylinderGeometry(radius * 1.005, radius * 1.1, 4, sides, 1, false, pi / sides);
    let uv = base.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * tau * radius) / stone.size, (uv.getY(i) * 4) / stone.size);
    local.placeGeometry(base, stone, 0, -0.97, 0);
    for (let i = 0; i < sides; i++) {
      let v = angle + (i * tau) / sides,
        A = local.toWorld(...outline[(i + sides - 1) % sides]),
        B = local.toWorld(...outline[i]),
        face = frame(x, z, v);
      let d = radius * cos(pi / sides),
        w = 2 * radius * sin(pi / sides);
      face.block(0, -2, d - 0.34, w + 0.04, height + 2, 0.69, stone, 0, true);
      face.block(0, 1, d - 0.1, w + 0.08, 0.18, 0.44, trim);
      if (i % 2 === 0) face.mullionedWindow(0, height - 3.9, d, 0.9, 1.62);
      else addSlit(face, 0, height - 4, d);
      addSlit(face, 0, 1.77, d);
      parapet(A, B, height, 0.67);
    }
  }

  // West postern with a closed inner door.
  function addWestPostern() {
    let postern = frame(-31.2, 27.2, -1.07),
      { block, footprint } = postern;
    const corners = footprint(
      [
        [-2.85, -2],
        [2.85, -2],
        [2.85, 2],
        [-2.85, 2],
      ],
      'tower',
      'Postern',
      [0, 0],
    );
    block(0, -2, 0, 5.7, 12.2, 4, stone, 0, true);
    block(0, 0, -2.04, 1.8, 2.85, 0.19, oak);
    block(0, 2.85, -2.04, 2.32, 0.24, 0.44, trim);
    for (let s of [-1, 1]) {
      block(0.96 * s, 0, -2.05, 0.24, 2.89, 0.32, trim);
      postern.mullionedWindow(0, 6.9, 2 * s);
    }
    for (let i = 0; i < 4; i++) parapet(corners[i], corners[(i + 1) % 4], 10.2, 0.65);
  }
  function hangBanner(wall, u, y, v, width, material, front = 1) {
    let cloth = new T.PlaneGeometry(width, 1.5 * width, 30, 5),
      p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let X = p.getX(i) / width,
        Y = p.getY(i) / width;
      p.setZ(i, (sin(X * 19 + Y) * 0.03 + sin(X * 36) * 0.012) * width);
      p.setY(i, Y * width - 0.06 * width * cos(X * 3) * (0.8 - Y));
    }
    cloth.computeVertexNormals();
    wall.placeGeometry(cloth, material, u, y, v, front > 0 ? 0 : pi);
    wall.block(u, y + width * 0.75, v, width + 0.38, 0.079, 0.1, oak);
    for (let s of [-1, 1])
      wall.block(u + s * width * 0.44, y + width * 0.723, v - front * 0.09, 0.063, 0.15, 0.35, dark);
  }

  // Paired semi-octagonal bays, buttressed at the angles.
  function addGatehouse() {
    let angle = -0.213,
      gate = frame(-6, 94, angle),
      { toWorld, block, placeGeometry, footprint, arch } = gate;
    for (let s of [-1, 1]) {
      let outline = [
        [1.58, -6],
        [6.47, -6],
        [6.47, 4],
        [5.04, 5.83],
        [3.01, 5.83],
        [1.58, 4],
      ].map(([u, v]) => [u * s, v]);
      footprint(outline, 'tower', s === 1 ? 'South gate' : undefined, [0, 5.7]);

      const bayShape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, v)));
      const bay = extrude(bayShape, 13.15, stone);
      placeGeometry(bay.rotateX(pi / 2), stone, 0, 10.65, 0);
      block(4.025 * s, -2, -1, 4.89, 12.6, 10.012, stone, 0, true);
      for (let i = 0; i < 6; i++) {
        let [u, v] = outline[i],
          [U, V] = outline[(i + 1) % 6],
          A = toWorld(u, v),
          B = toWorld(U, V),
          length = Math.hypot(U - u, V - v);
        let r = Math.atan2(s * (V - v), s * (u - U)) + angle,
          side = frame((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, r);
        // U,V follow the wall with its outer face to the left.
        if (i === 5) continue;
        side.block(0, -2, -0.15, length + 0.02, 12.65, 0.328, stone, 0, true);
        side.block(0, 1.03, 0, length + 0.11, 0.22, 0.24, trim);
        side.block(0, -2.36, 0, length + 0.13, 3.39, 0.43);
        side.placeGeometry(new T.PlaneGeometry(length, 1.24), grime, 0, 0.395, 0.232);
        side.block(0, 5.28, 0, length + 0.08, 0.13, 0.19, trim);
        parapet(A, B, 10.65, 0.71);
        if (i === 0) side.mullionedWindow(0, 6.4, 0.04);
        if (i > 1) {
          addSlit(side, 0, 1.89, 0.03);
          if (i === 3) side.mullionedWindow(0, 6.4, 0.03, 0.85, 1.79);
          else addSlit(side, 0, 6.43, 0.03);
          for (let [y0, y1, R0, R1, m] of [
            [-2.8, 1.13, 0.84, 0.58, stone],
            [1.13, 1.29, 0.64, 0.64, trim],
            [1.29, 9.41, 0.52, 0.46, stone],
            [9.41, 9.63, 0.54, 0.54, trim],
            [9.63, 10.58, 0.47, 0.47, stone],
          ]) {
            let o = new T.CylinderGeometry(
                R1 * 1.13,
                R0 * 1.13,
                y1 - y0,
                8,
                1,
                false,
                pi / 8,
              ).toNonIndexed(),
              uv = o.attributes.uv;
            o.computeVertexNormals();
            for (let j = 0; j < uv.count; j++)
              uv.setXY(
                j,
                (uv.getX(j) * tau * R1 * 1.13) / m.size,
                (y0 + uv.getY(j) * (y1 - y0)) / m.size,
              );
            placeGeometry(o, m, u + (u * s > 4 ? 0.08 : -0.07) * s, (y0 + y1) / 2, v + 0.14);
          }
          collider(...toWorld(u, v + 0.13), 1.35, 1.35, 0, 1.5, angle);
        }
      }
      for (let v of [2.1, -3.85]) {
        // Pinned iron straps and clenched nails on the open oak leaves.
        block(s * 1.438, 0.03, v, 0.139, 3.43, 1.56, wood, 0, true);
        for (let i = -3; i <= 3; i++) block(s * 1.364, 0.035, v + 0.198 * i, 0.015, 3.39, 0.011, oak);
        for (let y of [0.28, 1.39, 2.83]) {
          block(s * 1.338, y, v, 0.069, 0.118, 1.5, dark);
          for (let i = -2; i <= 2; i++)
            block(s * 1.289, y + 0.032, v + 0.304 * i, 0.054, 0.055, 0.055, oak);
        }
      }
      for (let v of [-5.95, -2, 1, 3.69]) {
        block(1.533 * s, -0.16, v, 0.21, 2.82, 0.31, trim);
        block(1.533 * s, -0.12, v, 0.34, 0.54, 0.51, trim);
      }
      for (let v of [-0.5, -2.94]) {
        block(1.566 * s, 1.13, v, 0.042, 1.26, 0.12, dark);
        block(1.557 * s, 1.93, v, 0.045, 0.08, 0.54, dark);
      }
    }
    block(0, 4.68, -1.16, 3.19, 5.35, 9.68);
    arch(0, -1.16, 2.66, 1.58, 9.68, 0, 4.7);
    for (let v of [-5.95, -2, 1, 3.69]) arch(0, v, 2.66, 1.43, 0.32, 0.31);
    for (let s of [-1, 1]) {
      block(s * 1.63, 0, 3.86, 0.33, 2.66, 0.47, trim);
      block(s * 1.89, 0, 3.86, 0.13, 5.51, 0.32, trim);
      block(1.6 * s, 5.55, 3.9, 0.78, 0.27, 0.59, trim);
    }
    block(0, 5.46, 3.79, 3.92, 0.2, 0.4, trim);
    // The projecting parapet is carried on tapering corbels.
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 4; j++)
        block(
          i * 0.735,
          8.42 + j * 0.187,
          3.73 + j * 0.098,
          0.33 + 0.03 * j,
          0.184,
          0.35 + 0.16 * j,
          trim,
        );
    block(0, 9.17, 4.12, 3.92, 0.91, 0.89);
    parapet(toWorld(-1.92, 4.12), toWorld(1.92, 4.12), 10.08, 0.78);
    parapet(toWorld(-1.62, -6), toWorld(1.62, -6), 10.03, 0.72);
    hangBanner(gate, 0, 7.12, 3.9, 1.74, percy);
    gate.mullionedWindow(0, 6.21, -6.027, 1.09, 1.87);
    // A flagged strip meets the gravel beyond either arch.
    block(0, -0.1, -1, 3.16, 0.155, 10.5, paving);
    // One square household banner on a staff, cloth pulled out to the east.
    block(4, 10.57, 2.9, 0.123, 5.23, 0.123, oak);
    placeGeometry(new T.SphereGeometry(0.132, 10, 7), gold, 4, 15.85, 2.9);
    let ensign = new T.PlaneGeometry(2.6, 2.27, 26, 8),
      p = ensign.attributes.position,
      t = ensign.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let u = t.getX(i),
        v = t.getY(i);
      p.setZ(i, 0.223 * sin(9 * u + v) * u + 0.088 * sin(6 * u + v * 3) * u);
      p.setY(i, p.getY(i) - 0.24 * u + 0.12 * u * sin(7 * u));
      t.setY(i, 0.16 + 0.68 * v);
    }
    ensign.computeVertexNormals();
    placeGeometry(ensign, percy, 5.3, 14.45, 2.9);
  }
  function addPitchedRoof(local, width, depth, height, rise) {
    let { block, profileSection } = local,
      halfWidth = width / 2,
      angle = Math.atan2(rise, halfWidth);
    for (let s of [-1, 1]) {
      block(
        (s * halfWidth) / 2,
        height + rise / 2 - 0.12,
        0,
        Math.hypot(halfWidth, rise) + 0.77,
        0.26,
        depth + 0.74,
        roof,
        0,
        false,
        -s * angle,
      );
      block(s * (halfWidth + 0.19), height - 0.3, 0, 0.21, 0.27, depth + 0.83, oak);
      profileSection(
        [
          [-halfWidth, height],
          [0, height + rise],
          [halfWidth, height],
        ],
        s * (depth / 2 - 0.25),
        0.42,
        stone,
      );
      for (let t of [-1, 1])
        block(
          (t * halfWidth) / 2,
          height + rise / 2 - 0.22,
          s * (depth / 2 + 0.33),
          Math.hypot(halfWidth, rise) + 1,
          0.3,
          0.22,
          oak,
          0,
          false,
          -t * angle,
        );
    }
    block(0, height + rise - 0.1, 0, 0.3, 0.26, depth + 0.87, roof);
  }

  // Aisled predecessor to the remodelled west hall, with its entrance on the east.
  function addWestHall() {
    let angle = -0.038,
      hall = frame(-29, 60.2, angle),
      { block, placeGeometry, toWorld, footprint } = hall;
    footprint(
      [
        [-6.31, -12],
        [6.4, -12],
        [6.4, 12],
        [-6.31, 12],
      ],
      'building',
      'West hall',
      [0, 2],
    );
    block(0, -0.13, 0, 12.6, 0.214, 24, paving);
    for (let s of [-1, 1]) {
      block(0, -0.45, s * 11.73, 12.5, 8.33, 0.83, stone, 0, true);
      for (let j = -1; j <= 1; j++)
        hangBanner(hall, j * 2.72, 4.04, 11.13 * s, 2.08, j ? silk : percy, -s);
    }
    // Keep the upper windows clear through the inner and outer wall skins.
    let cursor = -12;
    for (let v of [-9.72, -5.94, -1.82, 1.92, 5.66, 9.4]) {
      let door = v === -5.94,
        r = door ? 1.26 : 0.88,
        y = door ? 2.28 : 5.45;
      let side = frame(...toWorld(6.11, v), angle + pi / 2);
      block(6.11, -0.29, (v - r + cursor) * 0.5, 0.82, 8.17, v - r - cursor, stone, 0, true);
      if (door) {
        for (let [w, j] of [
          [v - r + 12, (v - r - 12) / 2],
          [12 - v - r, (v + r + 12) / 2],
        ])
          placeGeometry(new T.PlaneGeometry(w, 1.73), grime, 6.539, 0.85, j, pi / 2);
      }
      if (!door) {
        block(6.11, -0.29, v, 0.82, 3.22, 2 * r, stone, 0, true);
        block(6.11, 2.83, v, 1.03, 0.21, 2 * r + 0.26, trim);
        block(6.11, 3.03, v, 0.16, 3.12, 0.145, trim);
        for (let j of [-1, 1]) block(6.11, 3.2, v + j * 0.47, 0.05, 2.13, 0.05, dark);
        block(6.11, 4.19, v, 0.11, 0.074, 2 * r, dark);
      }
      side.arch(0, 0, y, r, 0.82, 0.14, 7.88);
      for (let s of [-1, 1])
        block(6.11, door ? 0 : 2.98, v + (r + 0.06) * s, 0.95, door ? y : y - 2.98, 0.18, trim);
      cursor = v + r;
    }
    block(6.11, -0.29, (12 + cursor) / 2, 0.82, 8.17, 12 - cursor, stone, 0, true);
    block(6.11, 7.37, 0, 1.11, 0.22, 24.23, trim);
    for (let s of [-1, 1]) {
      block(5.51 * s, 7.39, 0, 0.33, 0.44, 23.7, oak);
      block(2.46 * s, 8.92, 0, 0.27, 0.28, 23.74, oak);
    }
    addPitchedRoof(hall, 13.05, 24.23, 7.88, 4.03);
    // Arch-braced tie beams, timber arcade on stone footings and king posts.
    for (let v of [-10.4, -5.12, 0.17, 5.84, 10.5]) {
      block(0, 7.37, v, 11.55, 0.43, 0.35, oak);
      block(0, 7.69, v, 0.34, 4.07, 0.34, oak);
      for (let s of [-1, 1]) {
        block(3.02 * s, 9.53, v, 7.56, 0.29, 0.29, oak, 0, false, -s * 0.553);
        block(1.32 * s, 8.82, v, 3.47, 0.25, 0.25, oak, 0, false, 0.706 * s);
        block(2.79 * s, 7.65, v, 0.24, 2.23, 0.24, oak);
        block(5.37 * s, 4.9, v, 0.38, 2.75, 0.41, oak);
        block(5.37 * s, 4.67, v, 0.56, 0.38, 0.57, trim);
        block(4.44 * s, 6.44, v, 2.6, 0.23, 0.26, oak, 0, false, -s * 0.74);
        if (v < 10 && v > -5 && s === 1) {
          let u = 2.54;
          block(u, 0.08, v, 0.76, 0.24, 0.76, trim, 0, true);
          placeGeometry(new T.CylinderGeometry(0.39, 0.48, 0.31, 8), trim, u, 0.43, v);
          block(u, 0.51, v, 0.42, 6.8, 0.42, oak, 0, true);
          for (let i = 0; i < 3; i++)
            block(u, 6.86 + i * 0.164, v, 0.54 + i * 0.17, 0.165, 0.54 + i * 0.17, oak);
          for (let j of [-1, 1])
            block(u, 6.4, v + j * 0.84, 2.36, 0.21, 0.24, oak, pi / 2, false, -j * 0.79);
        }
      }
    }
    // Screened service end and doors. The eastern bay by the porch is left clear.
    block(-2.45, 0.07, -6.85, 6.35, 2.58, 0.13, wood, 0, true);
    for (let i = 0; i <= 6; i++) block(i - 5.41, 0.08, -6.85, 0.123, 2.83, 0.25, oak);
    block(-2.42, 2.61, -6.85, 6.54, 0.22, 0.28, oak);
    block(0, 0.08, 9.78, 10.5, 0.151, 3.02, wood);

    function addTrestleTable(u, y, v, places, rotation = 0) {
      const [centerX, centerZ] = toWorld(u, v);
      const { block, placeGeometry, toWorld: here } = frame(centerX, centerZ, angle + rotation);
      const length = places * 1.18;
      const tableware = rotation ? props.bronze : props.clay;
      props.shade(centerX, y, centerZ, 4.49, length * 1.34, angle + rotation);
      if (rotation) {
        block(0, y + 0.845, 0, 0.59, 0.012, length + 0.01, red);
        for (let s of [-1, 1]) block(0.234 * s, y + 0.858, 0, 0.024, 0.01, length + 0.013, gold);
      }
      block(0, y + 0.74, 0, 1.24, 0.108, length, wood, 0, true);
      block(0, y + 0.32, 0, 0.108, 0.122, length - 0.3, oak);
      for (let s of [-1, 1]) {
        block(0, y + 0.09, s * (length / 2 - 0.36), 0.94, 0.64, 0.132, oak);
        block(0, y, s * (length / 2 - 0.36), 1.08, 0.117, 0.194, oak);
        block(s * 0.99, y + 0.41, 0, 0.37, 0.09, length - 0.04, wood, 0, true);
        for (let j of [-1, 1]) block(s * 0.99, y, j * (length / 2 - 0.28), 0.32, 0.41, 0.124, oak);
        for (let i = 0; i < places; i++) {
          let offset = 1.18 * (i + 0.5) - length / 2;
          placeGeometry(
            new T.CylinderGeometry(0.164, 0.12, 0.064, 14),
            wood,
            s * 0.389,
            y + 0.887,
            offset,
          );

          const [cupX, cupZ] = here(s * 0.316, offset + 0.287);
          props.cup(cupX, y + 0.849, cupZ, tableware);
          if (i % 3 === s + 1) {
            const [plateX, plateZ] = here(s * 0.389, offset);
            props.bread(plateX, y + 0.914, plateZ);
          }
        }
      }
      for (let i = 0; i < places; i += 2) {
        const offset = 1.18 * (i + 0.5) - length / 2;
        const [x, z] = here(0, offset);
        if (i % 4 === 0) props.candle(x, y + 0.86, z, 0.21);
        else props.jar(x, y + 0.85, z, tableware);
      }
    }
    addTrestleTable(-3.22, 0.09, 1.47, 8);
    addTrestleTable(0.38, 0.09, 1.47, 8);
    addTrestleTable(0, 0.23, 9.64, 6, pi / 2);
    const [wheelX, wheelZ] = toWorld(-0.79, 0.17);
    props.wheel(wheelX, 4.04, wheelZ, 0.94, 7.49);

    // Wall lights along the blank western curtain.
    const light = new T.MeshBasicMaterial({ color: 0xffbd56 });
    for (const v of [-7.3, -3.3, 2.7, 8.71]) {
      block(-5.07, 1.72, v, 0.83, 0.08, 0.115, dark);
      placeGeometry(new T.CylinderGeometry(0.218, 0.104, 0.21, 10), dark, -4.66, 1.85, v);
      placeGeometry(new T.ConeGeometry(0.123, 0.381, 8), light, -4.66, 2.13, v);
      const [x, z] = toWorld(-4.66, v);
      props.glow(x, 2.07, z, 1.73);
      pointFlame(x, 2.12, z, 1.16, 4.61);
    }
  }
  // Earlier fabric of the solar block, with a conjectural pitched roof.
  function addHallRange(x, z, angle, width, depth, height, rise) {
    let local = frame(x, z, angle),
      { footprint, block } = local;
    footprint(
      [
        [-width / 2, -depth / 2],
        [width / 2, -depth / 2],
        [width / 2, depth / 2],
        [-width / 2, depth / 2],
      ],
      'building',
    );
    block(0, -0.39, 0, width, height + 0.39, depth, stone, 0, true);
    addPitchedRoof(local, width, depth, height, rise);
    let side = frame(x, z, angle + pi / 2);
    side.block(0, height - 0.47, width / 2, depth, 0.21, 0.41, trim);
    for (let i = -1; i <= 1; i++)
      side.mullionedWindow(i * depth * 0.284, height - 3.29, width / 2 + 0.02, 0.87, 1.67);
    for (let s of [-1, 1]) local.mullionedWindow(0, height - 2.89, s * (depth / 2 + 0.02), 1.18, 1.49);
    local.block(-1, height - 0.16, 0, 1.52, rise + 1.64, 0.85);
    local.block(-1, height + rise + 1.23, 0, 1.79, 0.21, 1.08, trim);
  }
}

function createWallFinishes(canvas2, mat) {
  let wash = canvas2(64),
    pigment = wash.createLinearGradient(0, 0, 0, 64);
  pigment.addColorStop(0, 'rgba(255,255,255,0)');
  pigment.addColorStop(0.62, 'rgba(255,255,255,.24)');
  pigment.addColorStop(1, 'rgba(255,255,255,.79)');
  wash.fillStyle = pigment;
  wash.fillRect(0, 0, 64, 64);
  let grime = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(wash.canvas),
    color: 0x362f1f,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    side: T.DoubleSide,
  });
  let leaded = canvas2(128, 512);
  leaded.fillStyle = '#866e4e';
  leaded.fillRect(0, 0, 128, 512);
  leaded.strokeStyle = '#22231d';
  leaded.lineWidth = 4;
  for (let i = -10; i <= 10; i++)
    for (let s of [-1, 1]) {
      leaded.beginPath();
      leaded.moveTo(0, i * 70);
      leaded.lineTo(128, i * 70 + s * 140);
      leaded.stroke();
    }
  let panes = mat(0x919c9e);
  panes.map = new T.CanvasTexture(leaded.canvas);
  return { grime, panes };
}

// Painted cloth, in the Percy colours.
function createBannerMaterial(canvas2, renderer, isRed) {
  const ctx = canvas2(384, 576);
  const back = isRed ? '#922e22' : '#e1ad38',
    front = isRed ? '#e9c471' : '#183c67';
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, 384, 576);
  ctx.strokeStyle = front;
  for (let i of [12, 22, 47]) {
    ctx.lineWidth = i === 22 ? 7 : 3;
    ctx.strokeRect(i, i, 384 - i * 2, 576 - i * 2);
  }
  ctx.fillStyle = front;
  for (let i = 0; i < 12; i++)
    for (let x of [36, 348]) {
      ctx.save();
      ctx.translate(x, 63 + i * 41);
      ctx.rotate(pi / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  if (!isRed) drawLion(ctx, 60, 151, 264, front, back);
  else
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(49, 174 + 98 * i);
      ctx.lineTo(192, 113 + 98 * i);
      ctx.lineTo(335, 174 + 98 * i);
      ctx.lineTo(335, 232 + 98 * i);
      ctx.lineTo(192, 171 + 98 * i);
      ctx.lineTo(49, 232 + 98 * i);
      ctx.fill();
    }
  let t = new T.CanvasTexture(ctx.canvas);
  t.encoding = renderer.outputEncoding;
  t.anisotropy = 4;
  return new T.MeshLambertMaterial({ map: t, side: T.DoubleSide });
}

// Local u and v lie along and across the building. The vertical axis stays in world metres.
function createBuildingFrame({ box, put, siteShapes, extrude, materials }, panes, x, z, yaw) {
  const { stone, trim, dark } = materials;
  const toWorld = (u, v) => [x + u * cos(yaw) + v * sin(yaw), z - u * sin(yaw) + v * cos(yaw)];
  function block(
    u,
    y,
    v,
    width,
    height,
    depth,
    material = stone,
    rotation = 0,
    solid = false,
    tilt = 0,
  ) {
    const [worldX, worldZ] = toWorld(u, v);
    box(worldX, y, worldZ, width, height, depth, material, yaw + rotation, solid, tilt);
  }
  function placeGeometry(geometry, material, u, y, v, rotation = 0, tilt = 0) {
    const [worldX, worldZ] = toWorld(u, v);
    put(geometry, material, worldX, y, worldZ, yaw + rotation, tilt);
  }
  function footprint(points, type, name, label) {
    const outline = points.map((p) => toWorld(...p));
    siteShapes.push({ type, pts: outline, name, label: label && toWorld(...label) });
    return outline;
  }
  function profileSection(points, v, depth, material) {
    const profile = new T.Shape(points.map(([u, y]) => new T.Vector2(u, y)));
    placeGeometry(extrude(profile, depth, material), material, 0, 0, v - depth / 2);
  }
  // Paired arcs over a straight jamb. The vault and ribs share the same spring.
  function arch(u, v, y, r, depth, band, top) {
    let centerOffset = r * 0.35,
      radius = r + centerOffset,
      angle = Math.acos(centerOffset / radius);
    for (let s of [-1, 1]) {
      let pointOnArc = (i, d) => [
        u + s * ((radius + d) * cos((angle * i) / 8) - centerOffset),
        y + (radius + d) * sin((angle * i) / 8),
      ];
      if (top)
        profileSection(
          [...Array.from({ length: 9 }, (_, i) => pointOnArc(i, 0)), [u, top], [u + s * r, top]],
          v,
          depth,
          stone,
        );
      if (band) {
        for (let i = 0; i < 8; i++)
          profileSection(
            [pointOnArc(i, 0), pointOnArc(i + 1, 0), pointOnArc(i + 1, band), pointOnArc(i, band)],
            v,
            depth + 0.1 + (i % 2) * 0.014,
            trim,
          );
        block(u + s * r, y - 0.15, v, band * 2.4, 0.17, depth + 0.16, trim);
      }
    }
  }
  function mullionedWindow(u, y, v, width = 1.15, height = 1.9) {
    block(u, y, v, width, height, 0.08, dark);
    for (let s of [-1, 1]) {
      block(u + s * width * 0.5, y - 0.05, v, 0.13, height + 0.1, 0.2, trim);
      block(u + s * width * 0.22, y + 0.09, v, width * 0.33, height - 0.22, 0.105, panes);
    }
    block(u, y, v, 0.105, height, 0.18, trim);
    block(u, y + height * 0.59, v, width, 0.1, 0.16, trim);
    for (let Y of [y - 0.14, y + height]) block(u, Y, v, width + 0.4, 0.15, 0.34, trim);
  }
  return { toWorld, block, placeGeometry, footprint, profileSection, arch, mullionedWindow };
}
