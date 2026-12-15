import { clamp, pi, tau } from './math.js';

// Register the three measured plans at the lightwell. One model unit is a metre.
// The 30 m scale spans ~186 px at 864 px page width. Enlarged details use
// 24.8 px/m (ground) and 31 px/m (upper floors).
export const poly = [
  [-1.88, -16.4],
  [2.06, -16.4],
  [3.62, -14.8],
  [3.62, -10.7],
  [9.25, -10.7],
  [10.85, -9.05],
  [10.85, -4.24],
  [14.53, -4.24],
  [16, -2.7],
  [16, 2],
  [14.58, 3.28],
  [11.03, 3.28],
  [11.29, 10.35],
  [9.78, 11.98],
  [1.78, 12.28],
  [1.78, 17.19],
  [-0.28, 19.27],
  [-3.6, 19.27],
  [-5.7, 17.2],
  [-5.7, 12.09],
  [-10.8, 12.09],
  [-11.96, 11],
  [-11.96, 4.23],
  [-15.52, 4.23],
  [-16.9, 2.88],
  [-16.9, -1.33],
  [-15.34, -2.9],
  [-11.8, -2.9],
  [-11.8, -9.32],
  [-10.52, -10.57],
  [-3.36, -10.57],
  [-3.36, -14.93],
];
export const voids = [
  [
    [-3.97, 2.4],
    [8.51, 2.4],
    [8.7, 9.91],
    [-3.97, 10.36],
  ],
  [
    [-9.36, -7.99],
    [-3.42, -7.99],
    [-3.42, -1.5],
    [-9.36, -1.5],
  ],
];
export const well = [
  [-1.22, -1.57],
  [1.22, -1.57],
  [1.22, 1.57],
  [-1.22, 1.57],
];
// Spiral stair ports are [floor height, angle in half-turns, landing radius].
export const stairs = [
  {
    name: 'South',
    cx: 0.47,
    cz: 11.41,
    r: 0.91,
    ports: [
      [11, 1, 1.99],
      [17, 1, 2.05],
      [22, -0.5, 1.91],
    ],
  },
  {
    name: 'Parlour',
    cx: -2.31,
    cz: -9.55,
    r: 0.86,
    ports: [
      [11, 0, 1.68],
      [17, 0, 1.67],
    ],
  },
  {
    name: 'Chapel',
    cx: 2.46,
    cz: 1.21,
    r: 0.77,
    ports: [
      [11, 0, 1.68],
      [17, -0.5, 1.57],
    ],
  },
];
// Heights in metres. Aerial stops use a separate view level and can override eye base height.
export const levelLabels = {
  0: 'Castle grounds',
  6: 'Ground floor',
  11: 'First floor',
  17: 'Second floor',
  22: 'Roof',
  100: 'Aerial view',
};
export const mapLevel = (level) => (level === 100 ? 0 : level);
export const floors = [6, 11, 17, 22];
// Separate broad stair from entrance hall to waiting lobby. Metres on the plan.
export const grand = {
  st: { name: 'South' },
  h: 6,
  end: 11,
  left: -0.72,
  right: 1.12,
  cx: 0.2,
  start: 10.04,
  finish: 15.45,
  cut: 12.38,
  count: 25,
  low: 9.03,
  high: 16.4,
};
export const grandHeight = (Z) =>
  grand.h + (grand.end - grand.h) * clamp((Z - grand.start) / (grand.finish - grand.start));
// Service connection in the west arm. The turns and stair pitch are inferred.
export const service = {
  st: { name: 'Cellar' },
  h: 6,
  end: 11,
  pts: [
    [-13.08, 0.65, 6],
    [-13.57, 0.65, 6],
    [-14.8, 0.65, 7.346],
    [-15.35, 0.65, 7.346],
    [-15.35, 1.19, 7.346],
    [-15.35, 1.85, 8.116],
    [-15.35, 2.39, 8.116],
    [-14.8, 2.39, 8.116],
    [-11.42, 2.39, 11],
    [-10.02, 2.39, 11],
  ],
};

// Divided casings on the western and northern chimney stacks
export const stacks = [
  [-5.87, -9.23, 2.21, 0.96, 3.14],
  [-3.19, -5.74, 0.91, 1.31, 2.64],
  [3.67, -2.96, 2.26, 0.89, 2.86],
  [-14.05, -1.52, 1.46, 0.88, 2.38],
];
// wall depths and window axes in plan metres, grouped by elevation
export const profile = [
  [[2.87, 0.82, 1.19], [[0, 0.43, 'slit']], [[0, 1.18]], []],
  [0.93],
  [
    [1.84, 1.02, 0.87],
    [],
    [
      [-13.15, 0.46, 'slit'],
      [-11.7, 0.38, 'slit'],
    ],
    [[-13.85, 0.94]],
  ],
  [
    [2.76, 2.35, 2.37],
    [[6.67, 0.5, 'slit']],
    [[7.2, 1.27]],
    [
      [4.42, 1.33],
      [7.26, 1.46],
    ],
  ],
  [1.18],
  [[2.87, 1.36, 1.31], [[-5.48, 0.58, 'slit']], [[-6.62, 1.73]], [[-6.35, 1.74]]],
  [[2.1, 1.16, 1.3], [], [[12.85, 1.52, 'rose']], [[13.17, 1.24]]],
  [1.02],
  [
    [2.92, 1.22, 1.22],
    [[-0.56, 0.47, 'slit']],
    [[-0.54, 2.26, 'rose']],
    [
      [-1.43, 1.37],
      [0.34, 1.29],
    ],
  ],
  [1.04],
  [[2.14, 1.13, 1.13], [], [[13.2, 1.72, 'rose']], [[13.2, 1.5]]],
  [
    [3.03, 2.34, 1.16],
    [[6.85, 0.53, 'slit']],
    [
      [5.03, 1.74, 'high'],
      [8.83, 1.65, 'high'],
    ],
    [
      [5.4, 0.83],
      [7.9, 1.1],
    ],
  ],
  [1.1],
  [
    [2.87, 2.09, 1.46],
    [
      [3.28, 0.47, 'slit'],
      [6.12, 0.53, 'slit'],
    ],
    [],
    [[6.88, 1.88]],
  ],
  [[0.66, 0.66, 0.84], [], [[13.84, 1.02, 'landing']], [[15.6, 0.74, 'slit']]],
  [0.94, [], [[null, 1.69, 'landing']], [[null, 0.95]]],
  [[1.54, 1.04, 0.98], [[-2.26, 0.6, 'slit']], [[-1.81, 1.55, 'landing']], [[-1.81, 1.45]]],
  [1, [], [[null, 1.28, 'landing']], [[null, 0.95]]],
  [[2.27, 1.09, 1.08], [[14.4, 2.06, 'entry']], [[14.33, 0.53, 'slit']], [[14.28, 0.86]]],
  [[2.74, 1.93, 1.62], [[-7.12, 0.49, 'slit']], [[-7.81, 1.45]], [[-7.77, 1.5]]],
  [1.11],
  [
    [2.88, 1.12, 1.43],
    [
      [5.87, 0.43, 'slit'],
      [8.81, 0.38, 'slit'],
    ],
    [[8.78, 1.25]],
    [
      [6.26, 0.65, 'slit'],
      [8.8, 0.91],
    ],
  ],
  [[1.08, 1.06, 2.26], [[-14.06, 0.53, 'slit']], [[-14.32, 0.64, 'slit']], [[-14.25, 0.67, 'slit']]],
  [0.9],
  [[0.94, 0.94, 1.02], [[0.67, 0.47, 'slit']], [[0.48, 1.07]], [[0.48, 1.18]]],
  [0.91],
  [[2.12, 1.47, 2.17]],
  [
    [2.7, 0.91, 1.09],
    [[-5.94, 0.48, 'slit']],
    [
      [-6.02, 1.09],
      [-3.88, 0.47, 'slit'],
    ],
    [
      [-7.87, 1.06],
      [-4.03, 1.03],
    ],
  ],
  [1.04],
  [[2.81, 1.3, 2.64], [[-4.6, 0.5, 'slit']], [], []],
  [[1.82, 1.77, 1.81], [], [[-11.96, 1.2]], [[-12.35, 1.11]]],
  [0.9],
];

// Both the mesh and the guided camera use the same angular span per flight.
export const routes = stairs.flatMap((st) =>
  st.ports.slice(0, -1).map(([h, angle, enter], i) => {
    const [end, nextAngle, leave] = st.ports[i + 1];
    const a = angle * pi;
    let b = nextAngle * pi;
    while (b - a < 2.47 * pi) b += tau;
    if (b - a > 4 * pi) b -= tau;
    return { st, h, end, a, b, enter, leave };
  }),
);
