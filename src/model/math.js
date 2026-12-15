// Local metres. X points right on the plan, Z down, Y up.
export const pi = Math.PI;
export const tau = 2 * pi;
export const { sin, cos } = Math;
export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export function rect(x1, z1, x2, z2) {
  return [
    [x1, z1],
    [x2, z1],
    [x2, z2],
    [x1, z2],
  ];
}

// Even–odd ray crossing for concave footprints and openings.
export function inside(x, z, polygon) {
  let result = false;
  for (let i = 0, prev = polygon.length - 1; i < polygon.length; prev = i++) {
    const [x1, z1] = polygon[i],
      [x2, z2] = polygon[prev];
    if (z1 > z !== z2 > z && x < ((x2 - x1) * (z - z1)) / (z2 - z1) + x1) result = !result;
  }
  return result;
}
