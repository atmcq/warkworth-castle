import { stops, stopIndex, roomNotes } from '../model/tour.js';
import { grand, service, levelLabels } from '../model/plan.js';
import { $, paintArms } from './dom.js';

function flightDescription({ r, up }) {
  const direction = up ? 'Ascending' : 'Descending';
  if (r === grand) return direction + ' the broad south stair between the entrance hall and the lobby.';
  if (r === service) return direction + ' the return flights inside the west wall.';
  return direction + ' the stone steps around the central newel.';
}

export function createGuide(navigation, { visit, climb, invalidate }) {
  const jump = $('jump'),
    panel = $('climb'),
    asc = $('asc'),
    desc = $('desc');
  let index = 0,
    free = false,
    location,
    previous;
  paintArms();
  stops.forEach(({ name }, i) => jump.add(new Option(i + 1 + ' · ' + name, i)));
  jump.onchange = () => {
    visit(jump.selectedIndex);
    jump.blur();
  };
  $('next').onclick = () => visit((index + 1) % stops.length);
  $('prev').onclick = () => visit((index + stops.length - 1) % stops.length);
  asc.onclick = () => climb(true);
  desc.onclick = () => climb(false);
  $('mode').onclick = () => {
    free = !free;
    document.body.classList.toggle('free', free);
    $('mode').lastElementChild.textContent = free ? 'Guided tour' : 'Free walk';
    invalidate();
  };

  function toggleHud() {
    $('hud').hidden = !$('hud').hidden;
    $('recover').hidden = !$('hud').hidden;
    invalidate();
  }
  $('hide').onclick = $('recover').onclick = toggleHud;

  function select(i) {
    index = i;
    location = stops[i].name;
  }
  // Several small rooms have labels but are not separate guided stops.
  function locate() {
    location = navigation.room();
    index = stopIndex.get(location) ?? index;
  }

  function update() {
    const { level, flight } = navigation.state;
    if (!flight) {
      const up = navigation.nearDoor(true),
        down = navigation.nearDoor(false);
      panel.hidden = (!up && !down) || navigation.onGrand();
      panel.classList.toggle('wide', up === grand || down === grand);
      asc.hidden = !up;
      desc.hidden = !down;
      if (up || down) $('stairLabel').textContent = (up || down).st.name + ' stair';
    } else panel.hidden = true;

    // Keep the live region stable during camera motion and animation frames.
    const key = flight || [level, free, index, location].join('|');
    if (previous === key) return;
    previous = key;
    if (flight) {
      const destination = flight.up ? flight.r.end : flight.r.h;
      $('place').textContent = flight.r.st.name + ' stair';
      $('floorName').textContent = levelLabels[level] + '  →  ' + levelLabels[destination];
      $('note').textContent = flightDescription(flight);
      return;
    }
    $('place').textContent = location;
    $('note').textContent = roomNotes[location] ?? stops[index].note;
    $('floorName').textContent = levelLabels[level] + (free ? '  ·  Free walk' : '');
    $('step').textContent = String(index + 1).padStart(2, '0') + ' / ' + stops.length;
    jump.selectedIndex = index;
  }
  return { select, locate, update, toggleHud };
}
