import * as T from '../../vendor/three.js';
import { pi, tau } from '../model/math.js';

import { drawLion } from './heraldry.js';

export function createTextiles({ renderer, rnd, put }) {
  function art(w, h, draw) {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    let g = c.getContext('2d');
    draw(g);
    let t = new T.CanvasTexture(c);
    t.anisotropy = 4;
    t.encoding = renderer.outputEncoding;
    return t;
  }
  function weave(g, w, h) {
    let img = g.getImageData(0, 0, w, h),
      p = img.data;
    for (let i = 0; i < p.length; i += 4) {
      let n = (rnd() - 0.5) * 22 + ((i / 4) % 3 ? 3 : -6) + (Math.floor(i / 4 / w) % 3 ? 1 : -8);
      for (let j = 0; j < 3; j++) p[i + j] += n;
    }
    g.putImageData(img, 0, 0);
  }
  function tapestry(type) {
    let tex = art(512, 768, (g) => {
      const thread = '#d6ae53',
        back = ['#772524', '#153955', '#65262a', '#285048'][type];
      function rosette(x, y, r, c) {
        g.save();
        g.translate(x, y);
        g.fillStyle = c;
        for (let k = 0; k < 8; k++) {
          g.rotate(pi / 4);
          g.beginPath();
          g.ellipse(0, -r * 0.55, r * 0.16, r * 0.42, 0, 0, tau);
          g.fill();
        }
        g.restore();
      }
      g.fillStyle = back;
      g.fillRect(0, 0, 512, 768);
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 12; j++) {
          let x = 64 * i + 32,
            y = 64 * j + 32;
          g.strokeStyle = '#efbe6844';
          g.lineWidth = 2;
          g.stroke(
            new Path2D(
              'M' + x + ' ' + (y - 32) + ' q3 26 32 32 q-29 5 -32 32 q-5 -27 -32 -32 q26 -5 32 -32',
            ),
          );
          rosette(x, y, (i * j) % 2 ? 9 : 13, '#eec771a4');
        }
      for (let t of [6, 12, 47, 53]) {
        g.lineWidth = t === 12 ? 6 : 3;
        g.strokeStyle = thread;
        g.strokeRect(t, t, 512 - t * 2, 768 - t * 2);
      }
      for (let i = 0; i < 24; i++) for (let a of [31, 481]) rosette(a, 16 + 32 * i, 11, thread);
      for (let i = 2; i < 14; i++) for (let a of [31, 737]) rosette(16 + 32 * i, a, 11, thread);
      if (type < 2) {
        let shield = new Path2D('M83 151 Q256 182 429 151 L429 359 Q427 513 256 603 Q85 513 83 359 Z');
        g.fillStyle = type ? '#8a2822' : '#e5b847';
        g.fill(shield);
        g.strokeStyle = '#47251d';
        g.lineWidth = 15;
        g.stroke(shield);
        g.lineWidth = 6;
        g.strokeStyle = '#f6d480';
        g.stroke(shield);
        if (!type) drawLion(g, 100, 196, 312, '#183d65', '#c8a454');
        else
          for (let [x, y] of [
            [165, 201],
            [345, 201],
            [255, 308],
          ]) {
            g.save();
            g.translate(x, y);
            g.fillStyle = '#ece0be';
            g.fill(
              new Path2D(
                'M0 0 Q32 46 27 90 L42 116 L19 105 Q2 152 6 171 L28 201 L0 192 L-27 201 L-7 171 Q-5 149 -21 105 L-43 116 L-27 90 Q-33 46 0 0',
              ),
            );
            g.strokeStyle = '#6a4436';
            g.lineWidth = 4;
            g.stroke(new Path2D('M-22 49 Q8 71 22 39 M-9 31 L-9 26 M-12 64 Q-20 99 0 146'));
            g.restore();
          }
        for (let i = -2; i <= 2; i++) rosette(256 + 75 * i, 658, 16, thread);
      } else
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 5; j++) {
            let x = 128 + i * 128,
              y = 128 + j * 128;
            rosette(x, y, 40, thread);
            rosette(x, y, 21, back);
            rosette(x, y, 11, '#ebd597');
          }
      weave(g, 512, 768);
    });
    return new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide });
  }
  let cloth = [0, 1, 2, 3].map(tapestry);
  // Narrow woven borders cut from the same figured cloth, for the tester valances.
  const hem = cloth.map((m) => {
    let n = m.clone();
    n.map = m.map.clone();
    n.map.offset.set(0.084, 0.015);
    n.map.repeat.set(0.832, 0.104);
    n.map.needsUpdate = true;
    return n;
  });
  const linen = new T.MeshLambertMaterial({
    map: art(512, 256, (g) => {
      g.fillStyle = '#f9dfb5';
      g.fillRect(0, 0, 512, 256);
      for (let j of [0, 1]) {
        g.save();
        if (j) {
          g.translate(512, 256);
          g.rotate(pi);
        }
        g.fillStyle = '#626d70';
        for (let k of [8, 12, 30]) g.fillRect(0, k, 512, 2);
        for (let i = 0; i < 32; i++) {
          g.save();
          g.translate(8 + i * 16, 22);
          g.rotate(pi / 4);
          g.fillRect(-3, -3, 6, 6);
          g.restore();
        }
        g.restore();
      }
      weave(g, 512, 256);
    }),
    side: T.DoubleSide,
  });
  const sacred = new T.MeshLambertMaterial({
    map: art(256, 512, (g) => {
      g.fillStyle = '#863634';
      g.fillRect(0, 0, 256, 512);
      g.strokeStyle = '#eacc80';
      for (let d of [7, 14, 22, 29]) g.strokeRect(d, d, 256 - 2 * d, 512 - 2 * d);
      g.fillStyle = '#cb9146';
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 11; j++) {
          g.save();
          g.translate(48 + 40 * i, 56 + j * 40);
          g.rotate(pi / 4);
          g.fillRect(-3, -3, 6, 6);
          g.restore();
        }
      g.lineWidth = 5;
      for (let r of [65, 72]) {
        g.beginPath();
        g.arc(128, 208, r, 0, tau);
        g.stroke();
      }
      g.fillStyle = '#efd186';
      g.fillRect(116, 99, 24, 294);
      g.fillRect(55, 194, 146, 24);
      for (let a of [
        [128, 97],
        [128, 392],
        [55, 206],
        [201, 206],
      ]) {
        g.save();
        g.translate(...a);
        g.rotate(pi / 4);
        g.fillRect(-16, -16, 32, 32);
        g.restore();
      }
      g.fillStyle = '#76452e';
      g.fillRect(125, 90, 6, 300);
      g.fillRect(54, 203, 146, 6);
      weave(g, 256, 512);
    }),
    side: T.DoubleSide,
  });
  const relief = new T.MeshLambertMaterial({
    map: art(512, 512, (g) => {
      drawLion(g, 1, 14, 500, '#61412d', '#604630');
      drawLion(g, 6, 2, 500, '#e0c393', '#896849');
      drawLion(g, 4, 7, 500, '#bc996b', '#78563a');
      weave(g, 512, 512);
    }),
    alphaTest: 0.5,
  });
  put(new T.PlaneGeometry(3.65, 3.65), relief, 0.07, 18.8, -16.52, pi);

  return { art, cloth, hem, linen, sacred, weave };
}
