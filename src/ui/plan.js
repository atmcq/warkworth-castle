import { pi, sin, cos, tau, rect } from '../model/math.js';
import { grand, service, stairs, poly, well, voids, stacks } from '../model/plan.js';
// Use a single scale for both axes, including the scale bar and marker.
export function mapProjection(width, height, floor, aerial = false) {
  const site = floor === 0;
  const widthM = site ? 103 : 39.9;
  const heightM = site ? (aerial ? 202 : 160) : 40.4;
  const centreX = site ? -4 : -0.43;
  const centreZ = site ? (aerial ? 48 : 50) : 1.55;
  const unit = Math.min(width / widthM, height / heightM);
  const left = width / 2 - centreX * unit;
  const top = height / 2 - centreZ * unit;
  return { unit, project: (x, z) => [left + x * unit, top + z * unit] };
}

// Map geometry comes directly from the construction baselines and their openings.
const mapNames = {
  6: [
    [-9, 0.66, 'Beer'],
    [8.15, -0.56, 'Wine'],
    [5.55, -5.5, 'Wine'],
    [-6.45, -4.59, 'Stores'],
    [-6.8, 6.18, 'Accounts'],
    [5.65, 5.6, 'Store'],
    [-0.48, 5.97, 'Entrance', 'hall'],
    [-2.26, 15.15, 'Passage'],
    [0.2, 16.98, 'Lodge'],
    [-0.02, -8.81, 'North', 'store'],
  ],
  11: [
    [-6.09, -5.2, 'Kitchen'],
    [-10, 0.59, 'Pastry'],
    [-7.62, 8.1, 'Buttery'],
    [0.03, -12.72, 'Parlour'],
    [3.74, -5.79, 'Great chamber'],
    [8.39, -0.3, 'Chapel'],
    [2.1, 6.34, 'Great hall'],
    [-2.02, 16.23, 'Lobby'],
  ],
  17: [
    [0.13, -12.83, 'Bedchamber'],
    [3.84, -5.89, 'Withdrawing room'],
    [8.22, -0.33, 'Chamber'],
    [-7.6, 6.51, 'Chamber'],
    [-1.86, 15.66, 'Chamber'],
    [-9.53, 0.61, 'Chamber'],
    [2.15, 6.26, 'Hall below'],
    [-6.33, -4.84, 'Kitchen', 'below'],
  ],
  22: [
    [0.17, -8.6, 'North roof'],
    [-8.83, 0.58, 'West'],
    [8.11, -0.27, 'East'],
    [1.04, 6.7, 'Roof walk'],
    [-3.11, 0, 'Turret'],
  ],
};
const palette = { ink: '#343f3d', room: '#fff8e6', wall: '#7a7261', water: '#7babad' };
export function drawPlan(canvas, h, large, { sitePaths, siteShapes, walls, gaps }, level) {
  const g = canvas.getContext('2d'),
    W = canvas.width,
    H = canvas.height,
    site = h === 0;
  const { project: P, unit } = mapProjection(W, H, h, level === 100);
  const f = large ? Math.min(W / 548, H / 513) : W / (site ? 164 : 212);
  function region(ps, col, stroke = null, size = 1) {
    g.beginPath();
    ps.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
    g.closePath();
    if (col) {
      g.fillStyle = col;
      g.fill();
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = size;
      g.stroke();
    }
  }
  function stroke(ps, w, col) {
    g.beginPath();
    ps.forEach(([x, z], i) => (i ? g.lineTo(...P(x, z)) : g.moveTo(...P(x, z))));
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  }
  function tag(x, z, text, below, scale = 1) {
    let [u, v] = P(x, z),
      fs = (large ? 13.6 : 10.7) * f * scale;
    g.font = '600 ' + fs + 'px "Segoe UI",Arial,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.strokeStyle = '#faf1d8db';
    g.lineJoin = 'round';
    g.lineWidth = 3 * f;
    g.fillStyle = palette.ink;
    if (below) v -= fs * 0.54;
    for (let word of below ? [text, below] : [text]) {
      g.strokeText(word, u, v);
      g.fillText(word, u, v);
      v += fs * 1.08;
    }
  }
  function circle(x, z, r, fill, stroke, width = 1) {
    g.beginPath();
    g.arc(...P(x, z), r, 0, tau);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke();
    }
  }
  let paper = g.createLinearGradient(0, 0, W, H);
  paper.addColorStop(0, '#f5ecd5');
  paper.addColorStop(0.54, '#eae0c4');
  paper.addColorStop(1, '#f4e7c8');
  g.fillStyle = paper;
  g.fillRect(0, 0, W, H);
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  if (site) {
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(...P(-0.83, 2), (20.6 + i * 2.1) * unit, (23.4 + i * 2.2) * unit, 0.02, 0, tau);
      g.lineWidth = 0.43 * f;
      g.strokeStyle = '#978c6a69';
      g.stroke();
    }
    for (let pts of sitePaths) stroke(pts, unit * 1.73, '#bdab83');
    for (let q of siteShapes) {
      if (q.type === 'wall') stroke(q.pts, 2.12 * unit, palette.wall);
      else region(q.pts, q.type === 'building' ? '#c3ad85' : '#a29576', palette.ink, 0.76 * f);
    }
    region(poly, palette.wall, palette.ink, 0.8 * f);
    region(well, palette.water);
    for (let i = 0; i < 10; i++)
      stroke(
        [
          [-21.3 + 0.76 * i, 23.29 - 1.01 * i],
          [-19.2 + 0.76 * i, 24.85 - 1.01 * i],
        ],
        0.56 * f,
        palette.wall,
      );
    for (let s of [-1, 1])
      stroke(
        [
          [-7.8 + 1.53 * s, 102],
          [-11.1 + 1.53 * s, 117],
        ],
        0.82 * f,
        palette.wall,
      );
    tag(0, -0.45, 'Great tower');
    tag(-1, 49, 'Bailey');
    tag(-29.15, 60, 'West', 'hall', 0.94);
    tag(-6, 94, 'South gate');
    if (large) {
      tag(31.2, 37.5, 'Grey Mare’s', 'Tail Tower', 0.94);
      tag(-38.66, 91.8, 'Carrickfergus', null, 0.92);
      tag(-28, 19.3, 'Steps', null, 0.88);
    }
  } else {
    region(poly, palette.room, palette.ink, 1.26 * f);
    g.save();
    g.clip();
    if (h === 22)
      for (let [x, z, w, d] of stacks)
        region(rect(x - w / 2, z - d / 2, x + w / 2, z + d / 2), '#8d8165', palette.ink, 0.65 * f);
    if (h === 17)
      for (let p of voids) {
        region(p, '#d5c8aa');
        g.save();
        g.clip();
        for (let i = -21; i < 22; i += 0.8)
          stroke(
            [
              [i - 12, -12],
              [i + 12, 12],
            ],
            0.46 * f,
            '#ac9871',
          );
        g.restore();
      }
    if (h === 22) stroke([...poly, poly[0]], 1.23 * unit, palette.wall);
    for (let w of walls) if (w.y === h) stroke([w.p, w.q], w.d * unit, palette.wall);
    for (let w of gaps)
      if (w.y === h) {
        if (w.k === 'door' || w.k === 'entry') {
          stroke([w.p, w.q], 0.1 * unit, '#c4ae7f');
        } else {
          stroke([w.p, w.q], w.d * unit, '#d9c8a1');
          stroke([w.p, w.q], 0.144 * unit, '#697b72');
        }
      }
    region(well, palette.water, palette.ink, 0.82 * f);
    if (large) tag(0, 0, 'Light', 'well', 0.82);
    g.restore();
    if (h === 6 || h === 11) {
      let a = h === 6 ? grand.start : grand.cut,
        b = h === 6 ? grand.cut : grand.finish;
      region(rect(grand.left, a, grand.right, b), '#a65532');
      for (let i = 0; i < 5; i++) {
        let z = a + ((b - a) * (i + 0.5)) / 5;
        stroke(
          [
            [grand.left, z],
            [grand.right, z],
          ],
          0.108 * unit,
          '#fff3d3',
        );
      }
      if (large) {
        let point = h === 6 ? b - 0.23 : a + 0.23,
          sign = h === 6 ? -1 : 1;
        stroke(
          [
            [grand.cx, point + sign * 1.41],
            [grand.cx, point],
          ],
          0.136 * unit,
          '#251f19',
        );
        stroke(
          [
            [grand.cx - 0.36, point + sign * 0.5],
            [grand.cx, point],
            [grand.cx + 0.36, point + sign * 0.5],
          ],
          0.154 * unit,
          '#251f19',
        );
      }
      let line = service.pts.map((p) => p.slice(0, 2));
      stroke(line, 1.01 * unit, '#b36841');
      for (let i = 0; i < 8; i++)
        stroke(
          [
            [-14.92 + i * 0.446, 1.93],
            [-14.92 + i * 0.446, 2.85],
          ],
          0.12 * unit,
          '#f3e0bc',
        );
      for (let i = 0; i < 4; i++)
        stroke(
          [
            [-14.83 + i * 0.34, 0.19],
            [-14.83 + i * 0.34, 1.13],
          ],
          0.12 * unit,
          '#f3e0bc',
        );
    }
    for (let st of stairs) {
      let port = st.ports.find((p) => p[0] === h);
      if (!port) continue;
      let r = Math.max((st.r + 0.18) * unit, large ? 9 * f : 6.45 * f);
      circle(st.cx, st.cz, r, '#aa5934', '#f7e8bf', 0.94 * f);
      g.beginPath();
      for (let i = 0; i < 51; i++) {
        let d = i / 50,
          a = tau * 1.52 * d + port[1] * pi,
          u = r * (0.056 + 0.72 * d),
          [cx, cz] = P(st.cx, st.cz);
        g.lineTo(cx + u * cos(a), cz + u * sin(a));
      }
      g.lineWidth = r * 0.136;
      g.strokeStyle = '#ffedd2';
      g.stroke();
    }
    for (let [u, v, t, b] of mapNames[h]) {
      if (
        !large &&
        W < 450 &&
        !['Kitchen', 'Chapel', 'Great hall', 'Lobby', 'Beer', 'Wine', 'Entrance', 'Hall below'].includes(
          t,
        )
      )
        continue;
      if (!large && ['Passage', 'Lodge', 'North', 'Turret'].includes(t)) continue;
      if (!large && t === 'Wine' && v < -3) continue;
      if (!large && t === 'Entrance') {
        u = -0.35;
        t = 'Hall';
        b = null;
      }
      if (!large && t === 'Withdrawing room') t = 'Withdrawing';
      tag(u, v, t, b, large ? 1 : t.length > 8 ? 0.85 : 0.91);
    }
  }
  // Plan north is about 20 degrees west of the vertical on the phased plan.
  let compass = (large ? 27 : 15) * f;
  g.save();
  g.translate(W - compass - 5 * f, compass + 7 * f);
  g.rotate(-0.34);
  g.fillStyle = palette.ink;
  g.font = 'bold ' + (large ? 12 : 9) * f + 'px Georgia';
  g.textAlign = 'center';
  g.fillText('N', 0, -0.72 * compass);
  g.beginPath();
  g.moveTo(0, -0.46 * compass);
  g.lineTo(0.25 * compass, 0.58 * compass);
  g.lineTo(0, 0.37 * compass);
  g.lineTo(-0.25 * compass, 0.58 * compass);
  g.closePath();
  g.fill();
  g.restore();
  if (large) {
    let meters = site ? 20 : 5,
      a = 17 * f,
      b = H - 15 * f;
    g.fillStyle = palette.ink;
    g.fillRect(a, b, meters * unit, 2.25 * f);
    for (let t of [0, 0.5, 1]) g.fillRect(a + t * meters * unit, b - 4 * f, 1.5 * f, 6 * f);
    g.font = '600 ' + 12 * f + 'px "Segoe UI"';
    g.textAlign = 'left';
    g.fillText(meters + ' m', a + meters * unit + 9 * f, b - 1.5 * f);
  }
  return { P, f };
}
export function drawMarker(canvas, h, { P, f }, large, { x, z, yaw, level }, here) {
  if (h !== here && h !== 0) return;
  let ctx = canvas.getContext('2d'),
    [u, v] = P(x, z),
    r = (large ? 7.1 : 5.3) * f;
  ctx.save();
  ctx.translate(u, v);
  ctx.rotate(-yaw);
  if (level === 100) {
    ctx.strokeStyle = '#b24726';
    ctx.lineWidth = 1.5 * f;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.98, 0, tau);
    ctx.stroke();
  }
  {
    let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 5.5);
    grad.addColorStop(0, 'rgba(194,58,21,.79)');
    grad.addColorStop(1, 'rgba(228,95,35,.02)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r * 5.5, -pi * 0.71, -pi * 0.29);
    ctx.fill();
    ctx.shadowColor = '#461200aa';
    ctx.shadowBlur = 2.5 * f;
    ctx.beginPath();
    ctx.moveTo(0, -1.82 * r);
    ctx.lineTo(0.97 * r, 0.89 * r);
    ctx.lineTo(0, 0.54 * r);
    ctx.lineTo(-0.97 * r, 0.89 * r);
    ctx.closePath();
    ctx.fillStyle = '#d64b20';
    ctx.strokeStyle = '#fffcf0';
    ctx.lineWidth = 1.67 * f;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}
