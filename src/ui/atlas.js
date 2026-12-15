import { floors, levelLabels as labels, mapLevel } from '../model/plan.js';
import { stops } from '../model/tour.js';
import { drawPlan, drawMarker } from './plan.js';
import { $ } from './dom.js';

export function createAtlas({ navigation, features, visit, resetInput }) {
  const atlas = $('atlas'),
    place = $('place');
  let selected = 0,
    miniKey = '',
    miniImage;
  // Cache the static plan per level and canvas size. Redraw only the player marker as we walk.
  function updateMap() {
    let h = navigation.floor(),
      mini = $('mini'),
      canvas = $('radar');
    mini.classList.toggle('site', h === 0);
    $('miniTitle').textContent = labels[h];
    if ($('hud').hidden) return;
    let key =
      h + '-' + (navigation.state.level === 100) + '-' + canvas.clientWidth + '-' + canvas.clientHeight;
    if (key !== miniKey) {
      miniKey = key;
      canvas.width = canvas.clientWidth * 3;
      canvas.height = canvas.clientHeight * 3;
      let paper = document.createElement('canvas');
      paper.width = canvas.width;
      paper.height = canvas.height;
      miniImage = { paper, metrics: drawPlan(paper, h, false, features, navigation.state.level) };
    }
    canvas.getContext('2d').drawImage(miniImage.paper, 0, 0);
    drawMarker(canvas, h, miniImage.metrics, false, navigation.state, h);
  }
  function fullPlan(h) {
    selected = h;
    $('floorTabs')
      .querySelectorAll('button')
      .forEach((b) => {
        b.classList.toggle('selected', +b.value === h);
        b.setAttribute('aria-pressed', +b.value === h);
      });
    $('where').textContent =
      navigation.state.level === 100
        ? place.textContent
        : labels[navigation.floor()] + ' · ' + place.textContent;
    $('legend').innerHTML =
      (h === 0 || h === navigation.floor()
        ? '<span class="dot"></span> Your position and view'
        : 'You are on a different level') +
      (h === 0
        ? '<br>Ochre lines show the paths.'
        : (h === 6 ? '' : '<br>Spirals mark wall stairs.') +
          (h <= 11 ? '<br>Steps mark the south and cellar stairs.' : '') +
          '<br>Blue marks the lightwell.');
    $('links').replaceChildren();
    $('mapAside').scrollTop = 0;
    for (let [i, stop] of stops.entries())
      if (mapLevel(stop.level) === h) {
        let b = document.createElement('button');
        b.textContent = stop.name;
        let a = document.createElement('b');
        a.textContent = '→';
        b.append(a);
        b.onclick = () => {
          atlas.close();
          visit(i);
        };
        $('links').append(b);
      }
    let p = $('paper');
    p.width = p.clientWidth * 2;
    p.height = p.clientHeight * 2;
    drawMarker(
      p,
      h,
      drawPlan(p, h, true, features, navigation.state.level),
      true,
      navigation.state,
      navigation.floor(),
    );
  }
  function toggleAtlas() {
    resetInput();
    if (atlas.open) {
      atlas.close();
      return;
    }
    atlas.showModal();
    fullPlan(navigation.floor());
  }
  for (let h of [0, ...floors]) {
    let b = document.createElement('button');
    b.value = h;
    b.textContent = h === 0 ? 'Grounds' : labels[h];
    b.onclick = () => fullPlan(h);
    $('floorTabs').append(b);
  }
  $('mini').onclick = toggleAtlas;
  window.addEventListener('resize', () => {
    if (atlas.open) fullPlan(selected);
  });

  return { update: updateMap, toggle: toggleAtlas };
}
