import { clamp } from '../model/math.js';
import { $ } from './dom.js';

export function bindInput(canvas, state, { climb, toggleMap, toggleHud, invalidate }) {
  const keys = new Set();
  let drag = null;
  const paused = () => $('atlas').open || $('info').open;
  function reset() {
    keys.clear();
    drag = null;
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target === $('jump')) return;
    const key = e.key.toLowerCase();
    if (key === 'm' && !e.repeat && !$('info').open) {
      toggleMap();
      return;
    }
    if (paused()) return;
    if (key === 'h' && !e.repeat) toggleHud();
    if (key === 'escape' && $('hud').hidden) toggleHud();
    if (!e.repeat && (key === 'e' || key === 'q')) climb(key === 'e');
    if (key.startsWith('arrow')) e.preventDefault();
    keys.add(key);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', reset);
  canvas.addEventListener('pointerdown', (e) => {
    if (state.flight) return;
    document.activeElement.blur();
    drag = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || state.flight) return;
    state.yaw -= (e.clientX - drag.x) * 0.004;
    state.pitch = clamp(state.pitch - (e.clientY - drag.y) * 0.004, -1.5, 1.5);
    drag = { x: e.clientX, y: e.clientY };
    invalidate();
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  for (const button of document.querySelectorAll('[data-k]')) {
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId);
      keys.add(button.dataset.k);
    };
    button.onlostpointercapture = () => keys.delete(button.dataset.k);
  }
  for (const dialog of [$('atlas'), $('info')]) {
    dialog.onclose = () => {
      reset();
      invalidate();
    };
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = (e) => {
      const outside =
        e.offsetX < 0 ||
        e.offsetY < 0 ||
        e.offsetX > dialog.clientWidth ||
        e.offsetY > dialog.clientHeight;
      if (e.target === dialog && outside) dialog.close();
    };
  }
  $('historyBtn').onclick = () => {
    reset();
    $('info').showModal();
  };
  return { keys, paused, reset };
}
