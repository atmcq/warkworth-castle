import * as T from '../../vendor/three.js';
import { pi, tau, sin, cos, clamp } from '../model/math.js';

const { abs, min, max, hypot: dist } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const gateX = (z) => -6 - 0.216 * (z - 94);
const villageStreetX = (z) => -2 + 0.134 * z + 4 * sin(z / 33);

function smooth(start, end, value) {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Model a conjectural Coquet valley around the surveyed castle. The independent
 * random stream keeps the planting and village stable when other scenes change.
 * All distances are metres. The returned function gives the surface for walking.
 */
export function buildLandscape(context) {
  const { scene, sitePaths } = context;
  let seed = 73129;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const { sampleNoise, noiseTexture } = createNoiseField(context, random);
  addSky(scene, noiseTexture);
  const terrain = createTerrain(sitePaths, sampleNoise);
  addTerrainMesh(scene, terrain, noiseTexture, random);
  addRiverSurface(scene, noiseTexture);
  addEntranceStairs(context);
  addBridge(context, random);
  for (let kind = 0; kind < 4; kind++) addFoliage(context, terrain, random, kind);
  addPathGravel(scene, terrain, random);
  addVillage(scene, terrain, random);
  return terrain.groundAt;
}

function addMesh(scene, geometry, material, cast = false, receive = false) {
  const mesh = new T.Mesh(geometry, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  scene.add(mesh);
  return mesh;
}

function createGeometry(positions, uv, colors, indices) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  if (uv) geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (colors) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if (indices) geometry.setIndex(indices);
  return geometry;
}

// The red channel stores cloud cover. Green and blue add progressively finer detail.

function createNoiseField({ canvas2, canvasTex }, random) {
  let field = canvas2(512),
    image = field.createImageData(512, 512),
    pixels = image.data;
  const lattice = Float32Array.from({ length: 512 * 512 }, () => random());
  function sampleNoise(x, z, k) {
    let mask = k - 1,
      u = Math.floor(x),
      v = Math.floor(z),
      s = x - u,
      t = z - v;
    s = s * s * (3 - 2 * s);
    t = t * t * (3 - 2 * t);
    let i = (v & mask) * 512,
      j = ((v + 1) & mask) * 512,
      a = u & mask,
      b = (u + 1) & mask;
    return mix(mix(lattice[i + a], lattice[i + b], s), mix(lattice[j + a], lattice[j + b], s), t);
  }
  for (let z = 0; z < 512; z++)
    for (let x = 0; x < 512; x++) {
      let i = (z * 512 + x) * 4,
        v = 0,
        w = 1;
      for (let k = 8; k <= 512; k *= 2) {
        v += w * (sampleNoise((x * k) / 512, (z * k) / 512, k) - 0.5);
        w *= 0.625;
      }
      pixels[i] = 128 + v * 178;
      pixels[i + 1] =
        128 +
        100 * (sampleNoise(x / 8, z / 8, 64) - 0.5) +
        125 * (sampleNoise(x / 2, z / 2, 256) - 0.5) +
        94 * (random() - 0.5);
      pixels[i + 2] = random() * 255;
      pixels[i + 3] = 255;
    }
  field.putImageData(image, 0, 0);
  return { sampleNoise, noiseTexture: canvasTex(field.canvas) };
}

function addSky(scene, noiseTexture) {
  scene.fog = new T.FogExp2(0xd6d9cd, 0.00395);
  scene.background = new T.Color(0xd6d9cd);
  const sky = addMesh(
    scene,
    new T.SphereGeometry(1, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        clouds: { value: noiseTexture },
        lightDir: { value: new T.Vector3(60, 85, 100).normalize() },
      },
      vertexShader: `varying vec3 ray;
 void main(){ray=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position=q.xyww;}`,
      fragmentShader: `varying vec3 ray; uniform sampler2D clouds; uniform vec3 lightDir;
 void main(){
  vec3 d=normalize(ray);
  float h=max(0.,d.y);
  float s=max(0.,dot(d,lightDir));
  vec3 hor=vec3(.84,.851,.806);
  vec3 color=mix(hor,vec3(.286,.526,.735),1.-exp(-h*3.7));
  color+=vec3(.15,.114,.071)*pow(s,6.);
  vec2 uv=d.xz*.111/(.09+h);
  float vapor=texture2D(clouds,uv).r*.78+texture2D(clouds,uv*2.84+.7).r*.22;
  float light=texture2D(clouds,uv-.007*lightDir.xz).r;
  vec3 cloud=mix(vec3(.73,.776,.805),vec3(1.,.98,.921),clamp(.85-vapor*1.5+light*.97+s*.29,0.,1.));
  color=mix(color,cloud,smoothstep(.426,.692,vapor)*smoothstep(.006,.19,h)*.92);
  color+=vec3(1.,.87,.625)*(.27*pow(s,49.)+.5*pow(s,365.)+.8*smoothstep(.99983,.99995,s));
  gl_FragColor=vec4(color,1.);
 }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 90;
}
function riverDistance(x, z) {
  let north = max(0, -z),
    radius = 102 + 65 * smooth(0, 179, north) + 6 * sin(z / 23);
  let dx = x - 17 + 0.165 * north + 8 * sin(z / 53);
  return dist(dx, max(0, north - 253) * 1.08) - radius;
}

// The path polylines serve both the map and the terrain shader. Track widths
// normalise distance to the nearest segment so different paths wear similarly.
function createTerrain(sitePaths, sampleNoise) {
  const tracks = [
    [
      2.05,
      [gateX(141), 141],
      [gateX(121), 121],
      [-6, 94],
      [-4.5, 87],
      [-2, 70],
      [-3, 59],
      [-6.5, 52],
      [-13, 44],
      [-20, 32],
      [-21.4, 25.6],
      [-20.2, 24],
      [-13, 14.4],
      [-5.7, 14.4],
    ],
    [1.55, [-6.5, 52], [-11, 53], [-18, 54.5], [-22.5, 54.5], [-24, 54.5]],
    [1.19, [-2, 70], [-8, 65], [-17, 57], [-20, 54.5]],
    [1.05, [-5, 88], [-15, 76], [-20, 67], [-20, 54.5]],
    [1.18, [-2, 70], [5, 65], [10, 57], [14, 47], [16, 40], [18, 38]],
    [0.93, [-13, 44], [-5, 40], [4, 38], [13, 39], [17, 38]],
    [0.94, [-20, 32], [-24, 30.5], [-29, 28.5]],
  ];

  const segments = [];
  for (const [radius, ...points] of tracks) {
    sitePaths.push(points);
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        dx = points[i][0] - x,
        dz = points[i][1] - z;
      segments.push({ x, z, dx, dz, lengthSquared: dx * dx + dz * dz, radius });
    }
  }
  function trackDistance(x, z) {
    if (z < -24) return abs(x - villageStreetX(z)) / 4.6;
    if (z > 141) return abs(x - gateX(z) + 8 * sin((z - 141) * 0.04)) / 2.9;
    if (x < -34 || x > 24) return 20;
    let nearest = 15;
    for (const { x: x0, z: z0, dx, dz, lengthSquared, radius } of segments) {
      const u = x - x0,
        v = z - z0,
        t = clamp((u * dx + v * dz) / lengthSquared, 0, 1);
      nearest = min(nearest, ((u - t * dx) ** 2 + (v - t * dz) ** 2) / (radius * radius));
    }
    return Math.sqrt(nearest);
  }
  function elevation(x, z) {
    let dx = abs(x),
      radius = dist(x, z),
      motteRadius = dist(x, z * 0.92),
      outside = max(dx - 38, -z - 24, z - 129);
    let height = 5.67 * (1 - smooth(17.65, 29.5, motteRadius));
    if (radius < 29 && z > 11 && x < -10) {
      let alongStairs = (x + 20.2) * 0.6 - (z - 24) * 0.8,
        acrossStairs = abs((x + 20.2) * 0.8 + (z - 24) * 0.6);
      height = min(height, max(0, alongStairs * 0.5 - 0.43 + max(0, acrossStairs - 1.4) * 0.61));
    }
    // Earthworks below the castle and gradual fall towards the river.
    let east = x - 21 - (z - 45) * 0.2;
    let south = z - (101 + min(x + 6, 0) * 0.187 + 2 * smooth(-15, -7, x) - 3 * smooth(-1, 8, x));
    let ditch = max(
      (1 - smooth(0, 8.1, abs(south - 5.6))) * smooth(43, 33, dx),
      (1 - smooth(0, 8, abs(east - 11))) * smooth(7, 34, z) * smooth(119, 94, z),
    );
    height -= ditch * 4.45;
    if (outside > 0) {
      let riverOffset = riverDistance(x, z),
        distanceToBank = abs(riverOffset);
      let hills =
        sin(x * 0.022) * cos(z * 0.034) * 12 +
        sin(z * 0.062 + x * 0.05) * 2.3 +
        5 * sin((x + z) * 0.038) +
        sampleNoise(x / 71, z / 71, 512) * 13;
      let far =
        -14.1 + smooth(18, 88, distanceToBank) * (riverOffset > 0 ? 9 + hills : 4 + hills * 0.18);
      if (z < -24 && riverOffset < 0) far = min(far, -5 - 8 * smooth(-65, -321, z));
      far = mix(-18.4, far, smooth(12, 19, distanceToBank));
      height = mix(height, far, smooth(0, 47, outside));
    }
    return radius < 3.3 ? min(height, 5.1) : height;
  }

  // The bridge deck, stairs and tower floors stand above the earth mesh.
  function groundAt(x, z) {
    if (z > 98 && z < 117 && abs(x - gateX(z)) < 2.1) return 0;
    if (x >= -13.94 && x <= -5.5 && z >= 13 && z <= 15.77 && 0.6 * (x + 13) - 0.8 * (z - 14.4) >= -0.01)
      return 6;
    let alongStairs = (x + 20.2) * 0.6 - (z - 24) * 0.8,
      acrossStairs = abs((x + 20.2) * 0.8 + (z - 24) * 0.6);
    if (acrossStairs < 1.32 && alongStairs > 0 && alongStairs <= 12.1)
      return min(6, alongStairs * 0.5 + 0.067);
    if (dist(x, z * 0.9) < 17.85 || (x >= -5.9 && x <= 2 && z <= 19.6 && z >= 11)) return 6;
    return elevation(x, z);
  }
  return { groundAt, elevation, trackDistance, sampleNoise };
}

// Keep the densest part of the mesh in the walkable courtyard.
function terrainAxis(start, end, step) {
  let positions = [];
  for (let x = start; x <= end; x += step) positions.push(x);
  for (let j = 1; j <= 43; j++) {
    let d = step * j + 0.206 * j * j;
    positions.unshift(start - d);
    positions.push(positions[positions.length - 1] + step + 0.206 * (2 * j - 1));
  }
  return positions;
}

function addTerrainMesh(scene, { elevation, trackDistance, sampleNoise }, noiseTexture, random) {
  // Pack track wear, grass shade and the field pattern into vertex colours.
  let xs = terrainAxis(-32, 26, 0.81),
    zs = terrainAxis(0, 119, 0.83),
    vertices = [],
    colors = [],
    uv = [],
    indices = [];
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      let x = xs[i],
        z = zs[j],
        height = elevation(x, z),
        distance = trackDistance(x, z);
      let zone = smooth(-25, -65, z) + smooth(48, 110, abs(x)) + smooth(120, 178, z);
      let worn = smooth(1.39, 0.64, distance + (random() - 0.5) * 0.32);
      let rut = smooth(0.18, 0.0, abs(distance - 0.48)) * worn;
      let path = min(1, 0.21 + 0.7 * worn + 0.09 * rut + 0.29 * (sampleNoise(x / 5, z / 5, 512) - 0.5));
      let hedge =
        0.55 +
        0.145 * sampleNoise(x / 12, z / 12, 512) +
        0.154 * sampleNoise(x / 3, z / 3, 512) +
        0.123 * random() -
        0.11 * rut;
      let crop =
        clamp(zone, 0, 1) *
        sampleNoise(Math.floor((x + z * 0.31) / 58), Math.floor((z - x * 0.1) / 94), 512);
      if (height < -14.2) path = 0.71;
      vertices.push(x, height - 0.054, z);
      uv.push(x / 6, z / 6);
      colors.push(path, hedge, crop);
      if (i && j) {
        let k = j * xs.length + i;
        indices.push(k - xs.length - 1, k - 1, k, k - xs.length - 1, k, k - xs.length);
      }
    }
  let geometry = createGeometry(vertices, uv, colors, indices);
  geometry.computeVertexNormals();
  let groundMaterial = new T.MeshLambertMaterial({ map: noiseTexture, vertexColors: true });
  groundMaterial.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace(
      '#include <map_fragment>',
      `
 vec3 n=texture2D(map,vUv).rgb;
 vec3 fine=texture2D(map,vUv*3.28).rgb;
 vec3 broad=texture2D(map,vUv*.23).rgb;
 float wear=smoothstep(.32,.7,vColor.r+.41*(n.r-.5)+.33*(n.g-.5)+.25*(broad.r-.5));
 float shade=vColor.g*(.48+.14*broad.r+.32*n.g+.19*n.r+.41*fine.b+.18*n.b);
 vec3 grass=mix(vec3(.214,.321,.179),vec3(.524,.551,.284),n.r*.41+broad.r*.25+vColor.b*.56);
 vec3 track=mix(vec3(.417,.319,.237),vec3(.692,.624,.478),smoothstep(.05,.9,.52*n.r+.28*fine.r+.20*broad.r));
 diffuseColor.rgb=mix(grass,track,wear)*shade;
 `,
    );
  };
  addMesh(scene, geometry, groundMaterial, false, true);
}

function addRiverSurface(scene, noiseTexture) {
  let waterMaterial = new T.MeshBasicMaterial({ map: noiseTexture, color: 0xffffff });
  waterMaterial.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
 vec3 n=texture2D(map,vUv*vec2(14.,93.)).rgb;
 vec3 f=texture2D(map,vUv*vec2(6.,15.)).rgb;
 diffuseColor.rgb=mix(vec3(.23,.365,.358),vec3(.59,.747,.793),.37*n.r+.36*f.r+.28*n.g);
 diffuseColor.rgb+=vec3(.28,.26,.18)*smoothstep(.782,.99,n.r);
 `,
    );
  };
  let water = addMesh(scene, new T.PlaneGeometry(950, 950), waterMaterial);
  water.position.y = -15.64;
  water.rotation.x = -pi / 2;
}

// Align the external stair with the offset door west of the porter's lodge.
function addEntranceStairs({ box, put, line, extrude, materials: { stone, trim } }) {
  let angle = Math.atan2(0.8, 0.6);
  for (let i = 0; i < 35; i++) {
    let distance = ((i + 0.5) * 12) / 35,
      height = (6 * (i + 1)) / 35,
      x = -20.2 + 0.6 * distance,
      z = 24 - 0.8 * distance;
    box(x, -0.11, z, 0.344, height + 0.11, 2.46, stone, angle);
    box(x, height - 0.108, z, 0.393, 0.108, 2.49, trim, angle);
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 18; i++) {
      let distance = ((i + 0.5) * 12) / 18,
        height = distance * 0.5,
        x = -20.2 + 0.6 * distance + side * 0.8 * 1.21,
        z = 24 - 0.8 * distance + side * 0.6 * 1.21;
      box(x, -0.09, z, 0.68, height + 0.56, 0.29, stone, angle, true);
      box(x, height + 0.51, z, 0.753, 0.116, 0.364, trim, angle, false, Math.atan(0.5));
      if (i === 0 || i === 17) {
        box(x, height - 0.05, z, 0.45, 0.97, 0.45, stone, angle);
        box(x, height + 0.92, z, 0.526, 0.12, 0.52, trim, angle);
      }
    }
  const landing = [
    [-13.97, 13.67],
    [-13.28, 13.04],
    [-5.61, 13.04],
    [-5.61, 15.76],
    [-11.2, 15.76],
    [-12.03, 15.13],
  ];
  let shape = new T.Shape(landing.map((p) => new T.Vector2(...p)));
  const base = extrude(shape, 6.1, stone);
  put(base.rotateX(pi / 2), stone, 0, 6, 0);
  for (let i of [0, 1, 3, 4]) {
    line(...landing[i], ...landing[i + 1], 5.92, 0.74, 0.28, stone, true);
    line(...landing[i], ...landing[i + 1], 6.66, 0.13, 0.362, trim, false);
  }
}

// Split oak boards, trestles and low side rails share the gatehouse axis.
function addBridge({ box, materials: { wood, oak, dark } }, random) {
  let plank = wood.clone();
  plank.color.set(0xb6c2cf);
  plank.size = wood.size;
  let angle = Math.atan(0.216),
    centerX = gateX(108.35),
    centerZ = 108.35;
  function beam(x, y, z, w, h, d, m = oak, s = false, tilt = 0) {
    box(
      centerX + x * cos(angle) - z * sin(angle),
      y,
      centerZ + z * cos(angle) + x * sin(angle),
      w,
      h,
      d,
      m,
      -angle,
      s,
      tilt,
    );
  }
  for (let i = -26; i <= 26; i++)
    beam(0, -0.182, i * 0.312, 3.66 + random() * 0.08, 0.18, 0.305, i % 9 === 0 ? oak : plank);
  for (let d of [-1, 1]) {
    beam(d * 1.46, -0.53, 0, 0.32, 0.35, 16.58);
    beam(d * 1.71, 0.89, 1.22, 0.124, 0.128, 14.22, oak, true);
    beam(d * 1.71, 0.33, 1.22, 0.087, 0.11, 14.22, wood);
    for (let j = 0; j <= 7; j++) {
      let v = -5.8 + 2 * j;
      beam(d * 1.71, -0.29, v, 0.176, 1.41, 0.176);
      beam(d * 1.71, 1.105, v, 0.212, 0.074, 0.212, wood);
      beam(d * 1.71, 0.145, v, 0.192, 0.075, 0.196, dark);
      beam(d * 1.71, 1.006, v, 0.194, 0.044, 0.201, dark);
      beam(d * 1.61, 0.922, v, 0.024, 0.053, 0.046, dark);
      if (j % 2) continue;
      beam(d * 1.41, -5, v, 0.38, 4.65, 0.38);
      if (d > 0) beam(0, -0.82, v, 3.57, 0.32, 0.36);
    }
  }
}

// Draw each variety once and scatter crossed cut-outs so they stay visible from above.
function addFoliage({ canvas2, scene }, { elevation, trackDistance, sampleNoise }, random, kind) {
  let isTree = kind > 1,
    brush = canvas2(isTree ? 384 : 192);
  function stroke(x, z, u, v, w, c) {
    brush.strokeStyle = c;
    brush.lineWidth = w;
    brush.beginPath();
    brush.moveTo(x, z);
    brush.lineTo(u, v);
    brush.stroke();
  }
  function tint(c, v) {
    return 'rgb(' + c.map((n) => Math.round(n * v)).join(',') + ')';
  }
  if (isTree) {
    let pale = kind === 3,
      leaves = pale ? [102, 119, 51] : [74, 97, 57];
    stroke(192, 386, 184, 155, 10, '#47372a');
    stroke(196, 386, 188, 170, 3, '#877655');
    let tuft = [];
    for (let i = 0; i < 44; i++) {
      let a = random() * tau,
        r = Math.sqrt(random()),
        x = 192 + 115 * cos(a) * r,
        z = 168 + 103 * sin(a) * r;
      stroke(190, 303 - random() * 90, x, z, 3.6, '#453928');
      tuft.push([x, z, random() * 23 + 34]);
    }
    for (let [x, z, r] of tuft) {
      let m = random() * 0.275 + 0.57 - 0.001 * z;
      for (let k = 0; k < 175; k++) {
        let a = random() * tau,
          t = random() ** 0.53,
          dx = r * t * cos(a),
          dz = r * t * sin(a);
        brush.fillStyle = tint(leaves, m + 0.23 + 0.32 * random() + (0.42 * (dx - dz)) / r);
        brush.beginPath();
        brush.ellipse(x + dx, z + dz, 3 + random() * 8, 2 + random() * 4, a, 0, tau);
        brush.fill();
      }
      for (let k = 0; k < 430; k++) {
        let a = random() * tau,
          t = random() ** 0.43,
          dx = r * t * cos(a),
          dz = r * t * sin(a);
        brush.fillStyle = tint(leaves, m + 0.29 + 0.58 * random() + (0.28 * (dx - dz)) / r);
        brush.fillRect(x + dx * 1.19, z + dz * 1.15, 2 + random() * 4, 2 + random() * 3);
      }
    }
  } else {
    let bloom = kind === 1;
    for (let k = 0; k < 168; k++) {
      let dx = (random() - 0.5) * 120,
        x = 96 + dx,
        z = 166 + 28 * random(),
        h = (28 + random() ** 2 * 128) * (1 - abs(dx) / 93),
        tip = x + dx * 0.5 + random() * 13 - 6;
      let col = tint([115, 135, 65], (0.58 + 0.82 * random()) * (1 + h * 0.002));
      brush.fillStyle = col;
      brush.beginPath();
      brush.moveTo(x - 2.6, z);
      brush.lineTo(x + 2.1, z);
      brush.lineTo(tip, z - h);
      brush.fill();
      if (bloom && k % 9 === 0 && h > 47) {
        brush.fillStyle = k % 2 ? '#f0ce65' : '#fbefce';
        brush.fillRect(tip - 2, z - h, 5 + random() * 4, 6);
      }
    }
  }
  let positions = [],
    uv = [],
    indices = [],
    colors = [];
  function addPlane(x, y, z, w, h, a, b, tilt = 0) {
    let m = positions.length / 3,
      u = (cos(a) * w) / 2,
      v = (sin(a) * w) / 2;
    for (let [s, t] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(x + u * s + tilt * v * t, y + h * t, z + v * s - tilt * u * t);
      uv.push(s < 0 ? 0 : 1, t);
      let c = b * (t ? 1.15 : 0.61);
      colors.push(c, c, c);
    }
    indices.push(m, m + 1, m + 2, m, m + 2, m + 3);
  }
  function plant(x, z, w, h) {
    let y = elevation(x, z),
      a = random() * pi,
      b = (isTree ? 0.82 : 0.96) + 0.32 * random();
    if (y < -14.3 || abs(riverDistance(x, z)) < 20) return;
    if (isTree) {
      y -= 0.51;
      for (let i = 0; i < 3; i++) addPlane(x, y, z, w, h, a + (i * pi) / 3, b);
      addPlane(x + 0.345 * w * sin(a), y + h * 0.31, z - 0.345 * w * cos(a), w, h * 0.44, a, b, -1.38);
    } else {
      y -= 0.073;
      addPlane(x, y, z, w, h, a, b, 0.72);
      addPlane(x, y, z, w, h, a + pi / 2, b, 0.56);
    }
  }
  if (isTree) {
    for (let i = 0; i < 790; i++) {
      let x = random() * 596 - 298,
        z = random() * 670 - 355;
      if (
        (abs(x) < 53 && z >= -46 && z < 139) ||
        trackDistance(x, z) < 2.3 ||
        (z < -40 && abs(x - villageStreetX(z)) < 34)
      )
        continue;
      let k = random() * 9 + 5;
      if (abs(riverDistance(x, z)) > 33 && sampleNoise(x / 51, z / 42, 512) < 0.45) continue;
      plant(x, z, k * (0.65 + random() * 0.38), k);
    }
    for (let i = 0; i < 108; i++) {
      let z = -211 + random() * 350,
        x =
          17 +
          z * 0.165 -
          8 * sin(z / 53) +
          (random() > 0.5 ? 1 : -1) * (79 + 65 * smooth(0, 179, -z) + 6 * sin(z / 23)) +
          random() * 7 -
          3;
      if (z > 0 && abs(x) < 58) continue;
      let k = random() * 7 + 4;
      plant(x, z, k * 0.85, k);
    }
    for (let i = 0; i < 55; i++) {
      let z = random() * 160 - 24,
        x = random() < 0.5 ? -52 - random() * 11 : 52 + random() * 12;
      let k = random() * 5 + 3;
      plant(x, z, k, k);
    }
    for (let i = 0; i < 65; i++) {
      let z = -58 - random() * 267,
        x = villageStreetX(z) + (random() > 0.5 ? 1 : -1) * (27 + random() * 29),
        k = random() * 6 + 3;
      plant(x, z, k * 0.76, k);
    }
    for (let i = 0; i < 5; i++) {
      let u = random() * 140 + 81,
        t = random() > 0.5 ? 1 : -1;
      for (let j = -92; j < 91; j++) {
        let x = t * u - j * 0.69 + random(),
          z = j * 2 + 110;
        if (abs(x) < 47 || trackDistance(x, z) < 1.6) continue;
        let k = random() * 2.5 + 1.6;
        plant(x, z, k * 1.58, k);
      }
    }
  } else {
    for (let i = 0; i < (kind ? 279 : 1470); i++) {
      let z = random() * 113 + 13,
        x = random() * 69 - 39;
      if (
        (x < -21.8 && z > 36 && z < 84) ||
        (x > 14 && z > 42 && z < 93) ||
        (abs(x) < 22 && z >= 83 && z < 101) ||
        dist(x, z * 0.91) < 20.1 ||
        (x >= 7 && x <= 15 && z >= 63 && z <= 73)
      )
        continue;
      if (trackDistance(x, z) < 0.97 || sampleNoise(x / 3, z / 3, 512) < 0.26) continue;
      let h = random() * 0.29 + 0.14;
      for (let j = 0; j < 3; j++)
        plant(x + random() * 0.6 - 0.3, z + random() * 0.6 - 0.3, h * 1.52, 0.88 * h + random() * 0.13);
    }
  }
  let material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(brush.canvas),
    side: T.DoubleSide,
    alphaTest: isTree ? 0.58 : 0.38,
    vertexColors: true,
  });
  material.onBeforeCompile = (s) =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb/=max(.71,sqrt(diffuseColor.a));',
    ));
  let group = addMesh(scene, createGeometry(positions, uv, colors, indices), material, isTree);
  if (isTree)
    group.customDepthMaterial = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: material.map,
      alphaTest: 0.63,
      side: T.DoubleSide,
    });
}

// Low stones and gravel at the edges of the trampled paths.
function addPathGravel(scene, { elevation, trackDistance }, random) {
  let vertices = [],
    colors = [];
  for (let i = 0; i < 6300; i++) {
    let x = -25 + 44 * random(),
      z = 24 + random() * 111,
      d = trackDistance(x, z);
    if (d > 1.44 || (d < 0.65 && random() > 0.23) || (z > 84 && z < 117) || elevation(x, z) > 0.018)
      continue;
    let q = random() * 0.052 + 0.011,
      b = 0.24 + random() * 0.43,
      o = random() * pi;
    let v = [0, 1, 2, 3].map((j) => [
      x + q * cos((j * pi) / 2 + o),
      -0.044,
      z + 0.76 * q * sin((j * pi) / 2 + o),
    ]);
    for (let j = 0; j < 4; j++) {
      vertices.push(...v[j], x, -0.038 + q * 0.45, z, ...v[(j + 1) % 4]);
      for (let u of [0.76, 1.08, 0.91]) colors.push(b * u, b * 0.84 * u, b * 0.64 * u);
    }
  }
  addMesh(
    scene,
    createGeometry(vertices, null, colors),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
}

// Timber gables, limewashed infill and thatch below the north face.
function addVillage(scene, { elevation }, random) {
  let vertices = [],
    colors = [];
  function fenceSection(x, z, X, Z, h, c) {
    let y = elevation(x, z),
      Y = elevation(X, Z),
      a = [x, y - 0.35, z],
      b = [x, y + h, z],
      d = [X, Y + h, Z],
      e = [X, Y - 0.35, Z];
    vertices.push(...a, ...b, ...d, ...a, ...d, ...e);
    for (let i of [0.61, 1.2, 1, 0.61, 1, 0.61]) colors.push(...c.map((ch) => ch * i));
  }
  function addCottage(x, z, w, d, h, r, yaw, wall, top) {
    let y = elevation(x, z),
      a = w * 0.5,
      b = d * 0.5;
    function face(c, ...pts) {
      for (let i = 1; i < pts.length - 1; i++)
        for (let [u, t, v] of [pts[0], pts[i], pts[i + 1]]) {
          vertices.push(x + cos(yaw) * u + sin(yaw) * v, y + t, z + cos(yaw) * v - sin(yaw) * u);
          colors.push(c[0], c[1], c[2]);
        }
    }
    function tint(c, s) {
      return c.map((u) => u * s);
    }
    let ink = [0.2, 0.147, 0.102];
    for (let sign of [-1, 1]) {
      let s = sign > 0 ? 1 : 0.69,
        l = b * sign,
        k = (b + 0.37) * sign,
        u = a * sign;
      face(tint(wall, s), [-a, -1, l], [a, -1, l], [a, h, l], [0, h + r, l], [-a, h, l]);
      face(tint(wall, s * 0.9), [u, -1, -b], [u, h, -b], [u, h, b], [u, -1, b]);
      face(
        tint(top, sign > 0 ? 1.21 : 0.87),
        [0, h + r, -k],
        [0, h + r, k],
        [u * 1.13, h - 0.23, k],
        [u * 1.13, h - 0.23, -k],
      );
      for (let i of [-0.83, 0, 0.83])
        face(
          ink,
          [u * 1.006, 0, i * b],
          [u * 1.006, 0, i * b + 0.15],
          [u * 1.006, h, i * b + 0.15],
          [u * 1.006, h, i * b],
        );
      face(
        ink,
        [u * 1.02, 0.85, -b * 0.43],
        [u * 1.02, 1.75, -b * 0.43],
        [u * 1.02, 1.75, -b * 0.43 + 0.85],
        [u * 1.02, 0.85, -b * 0.43 + 0.85],
      );
      face(
        ink,
        [-0.5, -0.38, l * 1.02],
        [0.5, -0.38, l * 1.02],
        [0.5, 1.96, l * 1.02],
        [-0.5, 1.96, l * 1.02],
      );
      face(ink, [-a, h, l * 1.01], [a, h, l * 1.01], [a, h - 0.19, l * 1.01], [-a, h - 0.19, l * 1.01]);
      face(
        ink,
        [-0.31, h + 0.31, l * 1.016],
        [0.31, h + 0.31, l * 1.016],
        [0.31, h + 1.01, l * 1.016],
        [-0.31, h + 1.01, l * 1.016],
      );
      face(
        tint(top, 0.63),
        [0, h + r, k],
        [u * 1.13, h - 0.23, k],
        [u * 1.13, h - 0.44, k],
        [0, h + r - 0.24, k],
      );
    }
  }
  for (let side of [-1, 1])
    for (let z = -55; z > -302;) {
      let d = 6.4 + random() * 5.9,
        w = 4.9 + random() * 2.1,
        x = villageStreetX(z) + side * (11.4 + random() * 2.4),
        v = 0.71 + random() * 0.34;
      let yaw = random() * 0.27 - 0.031 + (random() < 0.39 ? pi / 2 : 0);
      if (elevation(x, z) > -14.5)
        addCottage(
          x,
          z,
          w,
          d,
          2.76 + (random() < 0.3 ? 1.9 : 0),
          2.29 + random(),
          yaw,
          [0.825 * v, 0.76 * v, 0.677 * v],
          random() < 0.24 ? [0.32, 0.282, 0.24] : [0.547 * v, 0.443 * v, 0.292 * v],
        );
      if (random() < 0.74)
        addCottage(
          x + side * (11 + random() * 9),
          z + 2,
          4.72,
          8.5,
          2.49,
          1.95,
          1.58,
          [0.66, 0.589, 0.433],
          [0.51 * v, 0.375 * v, 0.23 * v],
        );
      let rear = x + side * (29 + random() * 23),
        fence = z + d * 0.57;
      for (let i = 0; i < 8; i++) {
        let u = i / 8,
          v = u + 0.125;
        fenceSection(
          mix(x, rear, u),
          fence - u * side * 4,
          mix(x, rear, v),
          fence - v * side * 4,
          1.14,
          [0.239, 0.229, 0.135],
        );
      }
      z -= d + 2 + random() * 4;
    }
  addMesh(
    scene,
    createGeometry(vertices, null, colors),
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
}
