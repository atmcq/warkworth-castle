import { drawLion } from '../scene/heraldry.js';

export function $(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing walkthrough element #' + id);
  return element;
}

export function paintArms() {
  let g = $('arms').getContext('2d'),
    p = new Path2D('M7 7Q80 19 153 7V74Q154 143 80 179Q6 143 7 74Z');
  g.fillStyle = '#e2b952';
  g.strokeStyle = '#ffebad';
  g.lineWidth = 5;
  g.fill(p);
  g.stroke(p);
  g.clip(p);
  drawLion(g, 19, 20, 125, '#153959', '#fbdc7d');
}
