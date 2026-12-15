import * as T from '../../vendor/three.js';
import { pi, tau, sin, cos } from '../model/math.js';

// Furniture placement is conjectural. Room builders share the prop catalogue with the bailey.
export function furnishTower({ box, put, collider, rnd, pointFlame, materials }, props) {
  const { oak, wood, stone, dark, white, gold, trim, red } = materials;
  const {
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
  } = props;
  const half = pi / 2,
    sides = [-1, 1];
  furnishCellars();
  furnishHall();
  furnishKitchens();
  furnishParlour();
  furnishChapel();
  furnishChambers();

  function furnishCellars() {
    // Vaulted service chambers. The barrel runs leave the centre clear.
    vault(-0.51, 6, 6.2, 0, 6.09, 7.2, 4.64);
    vault(-9.12, 6, 0.67, half, 2.83, 8.91, 4.64);
    vault(-0.17, 6, -8.02, 0, 2.78, 10.99, 4.64);
    vault(-6.29, 6, -4.6, 0, 5.66, 5.95, 4.64);
    vault(5.47, 6, -5.55, 0, 4.95, 4.92, 4.64);
    vault(7.98, 6, -0.51, half, 3.27, 10.09, 4.64);
    vault(-6.82, 6, 6.25, 0, 4.61, 6.17, 4.64);
    vault(5.88, 6, 5.91, 0, 4.67, 6.74, 4.64);
    caskRow(-9.7, -0.23, 9, 0.414);
    caskRow(-10.2, 1.565, 7, 0.44);
    caskRow(9.65, -1.58, 7, 0.461);
    caskRow(8.02, 0.63, 4, 0.364);
    caskRow(5.55, -7.22, 5, 0.402);
    caskRow(7.26, -5.01, 3, 0.398, half);
    caskRow(-1.06, -10.59, 4, 0.347, half);
    for (let i = 0; i < 4; i++) chest(-8.58, 6, -6.64 + 1.28 * i, half, 1.15);
    for (let z of [-3.61, -2.618]) {
      let g = new T.IcosahedronGeometry(0.42, 1);
      g.scale(1, 1.31, 1);
      put(g, crust, -4.73, 6.51, z);
      round(-4.73, 6.95, z, 0.085, 0.13, crust, 0.16, 8);
    }
    collider(-4.75, -3.116, 0.69, 1.78, 6, 0.89);
    for (let i = 0; i < 18; i++)
      put(
        new T.CylinderGeometry(0.094, 0.089, 0.97, 7),
        i % 3 ? oak : wood,
        -7.03 + Math.floor(i / 6) * 0.19,
        6.092 + (i % 6) * 0.19,
        -6.38,
        half,
        half,
      );
    board(-6.72, 6, 4.25, 0, 2.57, 0.86);
    chair(-6.72, 6, 3.53, 0);
    chest(-8.39, 6, 7.61, half);
    chest(-5.04, 6, 6.49, -half, 1.22);
    box(-6.72, 6.82, 4.19, 0.58, 0.013, 0.37, white, 0.15);
    for (let i = 0; i < 6; i++)
      box(-6.72, 6.834, 4.09 + 0.038 * i, 0.22 + rnd() * 0.16, 0.002, 0.008, chestnut, 0.15);
    for (let i = 0; i < 15; i++)
      round(-6.09 + rnd() * 0.27, 6.82, 4.02 + rnd() * 0.39, 0.025, 0.009, bronze, 0.025, 8);
    candle(-7.64, 6.818, 4.19);
    cup(-7.25, 6.82, 4.39, pewter);
    pointFlame(-7.64, 7.27, 4.2, 0.84, 3.4);
    bench(-3.11, 6, 5.55, half, 2.89);
    wheel(-0.38, 8.79, 6.38, 0.51, 10.6);
    chest(7.46, 6, 6.58, -half, 1.6);
    bench(5.78, 6, 8.41, pi, 2.8);
  }

  function furnishHall() {
    // Hall, with the high table across the east end and the low end free for service.
    trusses(2.17, 6.21, 11.94, 7.31, 22);
    for (let s of sides) {
      let z = 6.22 + 1.88 * s;
      board(0.65, 11, z, 0, 5.04, 0.91, true);
      bench(0.65, 11, z + s * 0.789, 0, 4.89);
      for (let i = -2; i <= 2; i++) {
        let x = 0.63 + i;
        round(x, 11.824, z + s * 0.21, 0.139, 0.018, chestnut, 0.17);
        round(x, 11.843, z + s * 0.21, 0.106, 0.009, crust, 0.115);
        cup(x - 0.25, 11.827, z + s * 0.161, pewter);
        if (i % 2 === 0) bread(x + 0.24, 11.829, z - 0.08 * s);
      }
      jar(0.57, 11.825, z - s * 0.205, s < 0 ? bottle : clay);
      candle(2.13, 11.825, z - s * 0.098, 0.25);
      candle(-0.9, 11.825, z - s * 0.112, 0.184);
    }
    box(6.95, 11, 6.22, 2.81, 0.107, 5.68, oak);
    box(5.57, 11.048, 6.22, 0.075, 0.038, 5.71, bronze);
    board(6.34, 11.11, 6.22, half, 4.79, 1.063, true);
    for (let i = -2; i <= 2; i++) {
      let z = 6.22 + i * 0.904;
      chair(7.31, 11.11, z, -half);
      lathe(
        6.548,
        11.936,
        z,
        pewter,
        [
          [0, 0.012],
          [0.12, 0.012],
          [0.195, 0.043],
          [0.2, 0.05],
          [0.168, 0.05],
          [0.113, 0.023],
          [0, 0.023],
        ],
        16,
      );
      cup(6.54, 11.938, z + 0.297);
      if (i === 0) jar(6.08, 11.937, z, bronze);
      else if (i % 2 === 0) candle(6.083, 11.937, z, 0.34);
      else {
        lathe(6.157, 11.937, z, bronze, [
          [0.11, 0.009],
          [0.202, 0.107],
          [0.18, 0.11],
          [0.097, 0.05],
          [0, 0.05],
        ]);
        for (let k = 0; k < 6; k++)
          put(
            new T.IcosahedronGeometry(0.056, 1),
            k % 2 ? red : bottle,
            6.157 + 0.1 * sin(k),
            12.044,
            z + 0.1 * cos(k),
          );
      }
    }
    panel(8.611, 12.517, 6.916, -half, 1.692, 3.279, cloth[0], 0.061);
    for (let s of sides) {
      panel(1.91 + s * 1.65, 14.36, 2.705, 0, 1.93, 3.42, cloth[s === 1 ? 1 : 0]);
      panel(0.17 + s * 1.73, 14.46, 9.7, pi, 1.93, 3.42, cloth[s === 1 ? 0 : 1]);
    }
    wheel(0.28, 14.51, 6.22, 0.88, 21.29);
    wheel(5.67, 15.993, 6.22, 0.696, 21.25);
    bench(-4.08, 11, 15.48, half, 2.02);
  }

  function furnishKitchens() {
    // Pantry, buttery and cooking ranges.
    trusses(-6.35, -4.77, 5.55, 6.3, 22);
    joists(-10.44, 0.62, 10.65, 2.85, 17);
    joists(-7.44, 8.17, 6.37, 3.95, 17);
    hearth(-5.77, 11, -9.286, 0, 4.11, 5.7, true);
    hearth(-3.319, 11, -5.78, -half, 2.47, 5.7, true);
    board(-6.41, 11, -4.37, half, 2.91, 1.06);
    for (let i = 0; i < 4; i++) bread(-6.56 + rnd() * 0.31, 11.814, -4.48 + i * 0.29);
    jar(-6.62, 11.815, -5.58, bottle);
    lathe(-6.19, 11.815, -5.17, clay, [
      [0.12, 0],
      [0.23, 0.19],
      [0.2, 0.19],
      [0.11, 0.034],
      [0, 0.034],
    ]);
    board(-10.74, 11, 0.91, 0, 4.1, 0.84);
    for (let i = 0; i < 7; i++) bread(-11.89 + i * 0.36, 11.815, 1.22 + rnd() * 0.21);
    jar(-12.97, 11.815, 1.25);
    jar(-12.49, 11.815, 1.32, bottle);
    // Domed bread oven at the back of the pastry kitchen.
    round(-14.51, 11, -1.55, 0.865, 1.02, stone, 0.865, 18);
    let oven = new T.SphereGeometry(0.87, 18, 8, 0, tau, 0, half);
    put(oven, stone, -14.51, 12.01, -1.55);
    box(-14.51, 11.09, -1.55, 1.12, 0.81, 1.09, stone, 0, true);
    box(-14.51, 11.94, -0.696, 0.818, 0.419, 0.15, dark);
    for (let i = 0; i <= 10; i++)
      box(
        -14.51 + 0.47 * cos((i * pi) / 10),
        12.273 + 0.445 * sin((i * pi) / 10),
        -0.774,
        0.16,
        0.143,
        0.321,
        trim,
        0,
        false,
        (i * pi) / 10,
      );
    put(new T.CircleGeometry(0.408, 14, 0, pi), dark, -14.51, 12.344, -0.677);
    box(-14.51, 11.901, -0.728, 1.38, 0.12, 0.716, trim);
    put(new T.PlaneGeometry(0.674, 0.411), blaze, -14.51, 12.21, -0.59);
    glow(-14.51, 12.214, -0.531, 1.35);
    caskRow(-10.29, 7.88, 2, 0.405, half, 11);
    caskRow(-6.14, 9.57, 2, 0.45, 0, 11);
    board(-7.34, 11, 6.63, 0, 2.51, 0.73);
    for (let i = 0; i < 5; i++)
      jar(-8.29 + i * 0.423, 11.818, 6.59 + rnd() * 0.228, i % 2 ? bottle : clay);
  }

  function furnishParlour() {
    // The great chamber and adjoining parlour.
    joists(2.63, -5.76, 11.68, 5.16, 17, 0, true);
    joists(0.07, -12.85, 3.4, 5.89, 17);
    hearth(1.947, 11, -3.562, pi, 2.49, 5.75);
    panel(1.106, 12.07, -7.69, 0, 2.093, 3.46, cloth[0]);
    panel(3.462, 12.07, -7.69, 0, 2.38, 3.46, cloth[2]);
    panel(4.94, 12.07, -3.682, pi, 2.38, 3.45, cloth[1]);
    panel(6.972, 12.07, -3.684, pi, 1.381, 3.45, cloth[2]);
    board(5.97, 11, -6.47, 0, 2.3, 1.05, true);
    chair(5.27, 11, -7.37, 0);
    chair(6.403, 11, -7.37, 0);
    jar(6.22, 11.83, -6.48, bronze);
    cup(5.63, 11.83, -6.72);
    cup(6.65, 11.83, -6.62);
    candle(5.196, 11.83, -6.31);
    chest(1.156, 11, -7.447, 0, 1.546);
    wheel(3.54, 14.11, -5.96, 0.53, 16.66);
    bench(-1.064, 11, -12.77, half, 2.439);
    chest(1.14, 11, -11.555, -half, 1.526);
  }

  function furnishChapel() {
    // Chapel. Altar linen, prickets, a cross, a missal and a low rail before the altar.
    joists(8.106, -0.34, 9.76, 3.86, 17, 0, true);
    panel(8.869, 12.082, 1.363, pi, 1.376, 2.807, sacred, 0.029);
    panel(6.02, 12.082, -2.111, 0, 1.376, 2.807, sacred, 0.029);
    box(12.82, 11, -0.34, 2.78, 0.097, 4.583, trim);
    box(13.297, 11.097, -0.34, 0.937, 0.924, 2.922, stone, 0, true);
    box(13.29, 12.02, -0.34, 1.188, 0.105, 3.179, trim);
    box(13.271, 12.125, -0.34, 1.22, 0.024, 3.203, white);
    panel(12.649, 11.22, -0.34, -half, 3.22, 0.918, cloth[2], 0.013, false);
    panel(12.576, 11.168, -0.34, -half, 0.427, 0.89, sacred, 0.007, false);
    box(12.626, 11.892, -0.34, 0.034, 0.255, 3.23, white);
    for (let j of sides) {
      box(12.607, 11.942 + j * 0.021, -0.34, 0.022, 0.017, 3.24, bronze);
      candle(13.5, 12.151, -0.34 + j * 1.322, 0.517);
      candle(13.5, 12.151, -0.34 + j * 0.94, 0.34);
      for (let k = 0; k < 3; k++)
        round(11.516, 11.097, -0.34 + j * (0.879 + 0.48 * k), 0.052, 0.678, oak);
      box(11.52, 11.758, -0.34 + j * 1.359, 0.164, 0.081, 1.221, wood, 0, true);
    }
    round(13.493, 12.15, -0.34, 0.23, 0.122, bronze, 0.082);
    box(13.493, 12.24, -0.34, 0.06, 1.494, 0.078, bronze);
    box(13.493, 13.177, -0.34, 0.069, 0.077, 0.797, bronze);
    for (let i of sides) put(new T.OctahedronGeometry(0.101), gold, 13.493, 13.214, -0.34 + i * 0.396);
    put(new T.OctahedronGeometry(0.109), gold, 13.493, 13.758, -0.34);
    box(13.022, 12.151, -0.341, 0.37, 0.06, 0.527, red);
    for (let i of sides) box(13.023, 12.211, -0.341 + i * 0.127, 0.358, 0.04, 0.244, white);
    pointFlame(13.12, 12.823, -0.34, 1.25, 4.642);
    for (let j = 0; j < 2; j++) bench(5.443 + j * 1.479, 11, -1.26, half, 1.328);
    bench(8.24, 17, -0.87, half, 1.617);
  }

  function furnishChambers() {
    // Upper chambers. Curtains fall from a tester above the earl's bed.
    function canopyBed(x, z, a, t) {
      let { b, p, obj } = local(x, 17, z, a);
      shade(x, 17, z, 3.48, 3.979, a);
      b(0, 0.28, 0, 1.94, 0.231, 2.48, wood, true);
      b(0, 0.514, 0, 1.864, 0.21, 2.431, white);
      b(0, 0.72, 0.307, 1.896, 0.077, 1.856, t === 2 ? red : bottle);
      b(0, 0.792, -0.419, 1.901, 0.05, 0.323, white);
      let cover = new T.PlaneGeometry(1.896, 1.533, 24, 16),
        P = cover.attributes.position;
      for (let k = 0; k < P.count; k++)
        P.setZ(k, 0.011 * (1 + sin(P.getX(k) * 14) * cos(P.getY(k) * 9)));
      cover.computeVertexNormals();
      cover.rotateX(-half);
      obj(cover, cloth[t], 0, 0.801, 0.483);
      b(0, 0.334, -1.174, 1.959, 1.22, 0.101, wood);
      b(0, 2.774, 0, 2.213, 0.115, 2.721, oak);
      for (let i of sides) {
        let g = new T.SphereGeometry(0.394, 10, 6);
        g.scale(1, 0.347, 0.622);
        obj(g, white, i * 0.439, 0.821, -0.874);
        panel(...p(i * 0.992, 0.24, -0.831), a + i * half, 0.902, 2.57, cloth[t], 0.083, false);
        panel(...p(i * 0.992, 2.43, 0), a + i * half, 2.67, 0.378, hem[t], 0.028, false);
        panel(...p(0, 2.43, i * 1.302), a, 2.164, 0.376, hem[t], 0.028, false);
        for (let j of sides) {
          b(i * 0.976, 0, j * 1.2, 0.101, 2.98, 0.101, oak);
          for (let v of [0.284, 0.56, 1.091, 2.29, 2.696])
            b(i * 0.976, v, j * 1.2, 0.13, 0.068, 0.13, bronze);
          obj(new T.OctahedronGeometry(0.127), bronze, i * 0.976, 3.015, j * 1.2);
        }
      }
      panel(...p(0, 0.918, -1.064), a, 1.438, 1.832, cloth[0], 0.047, false);
    }
    joists(0.04, -12.49, 3.54, 5.27, 22);
    joists(3.81, -5.76, 11.4, 5.15, 22, 0, true);
    joists(-7.763, 6.59, 5.412, 7.36, 22);
    joists(-1.759, 15.438, 5.21, 4.64, 22);
    joists(-9.786, 0.624, 10.92, 2.614, 22);
    canopyBed(-0.227, -13.468, 0, 2);
    box(1.615, 18.266, -12.486, 0.123, 0.53, 0.149, oak);
    box(1.539, 18.453, -12.486, 0.236, 0.067, 0.135, bronze);
    candle(1.466, 18.518, -12.486, 0.347);
    pointFlame(1.149, 19.057, -12.485, 1.427, 4.287);
    canopyBed(-8.026, 4.42, 0, 3);
    canopyBed(-2.096, 16.211, pi, 2);
    chest(-6.116, 17, 8.81, -half, 1.57);
    chest(-11.72, 17, -0.142, 0, 1.74);
    bench(-7.33, 17, 1.51, 0, 3.21);
    hearth(4.724, 17, -3.327, pi, 2.22, 4.77);
    panel(0.674, 17.72, -3.429, pi, 1.796, 3.126, cloth[3]);
    panel(7.519, 17.72, -3.437, pi, 2.52, 3.126, cloth[0]);
    board(6.441, 17, -6.457, 0, 2.792, 1.021);
    chair(6.17, 17, -7.419, 0);
    chair(7.24, 17, -7.419, 0);
    chest(1.665, 17, -7.769, 0, 1.541);
    candle(5.627, 17.82, -6.237);
    cup(6.151, 17.82, -6.537);
    jar(7.389, 17.82, -6.325, bottle);
    wheel(2.846, 19.87, -5.727, 0.55, 21.62);
  }
}
