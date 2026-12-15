import { stops } from './model/tour.js';
import { createRenderer } from './scene/renderer.js';
import { buildWorld } from './scene/index.js';
import { createNavigation } from './navigation/index.js';
import { steer } from './navigation/steering.js';
import { createAtlas } from './ui/atlas.js';
import { bindInput } from './ui/input.js';
import { createGuide } from './ui/guide.js';
import { $ } from './ui/dom.js';

function start() {
  const view = createRenderer();
  const { collision, plan } = buildWorld(view);
  const navigation = createNavigation(collision);
  const { state } = navigation;
  let dirty = true;
  const invalidate = () => {
    dirty = true;
  };
  const guide = createGuide(navigation, { visit, climb, invalidate });
  const input = bindInput(view.canvas, state, {
    climb,
    toggleMap: () => atlas.toggle(),
    toggleHud: guide.toggleHud,
    invalidate,
  });
  const atlas = createAtlas({ navigation, features: plan, visit, resetInput: input.reset });

  function visit(index) {
    input.reset();
    navigation.teleport(stops[index]);
    guide.select(index);
    invalidate();
  }
  function climb(up) {
    if (!navigation.startRide(up)) return;
    input.reset();
    invalidate();
  }

  window.addEventListener('resize', () => {
    view.resize();
    invalidate();
  });
  let last = performance.now();
  function frame(time) {
    const seconds = Math.min(0.16, Math.max(0, (time - last) / 1000));
    last = time;
    if (!input.paused()) {
      if (state.flight) {
        navigation.ride(seconds);
        if (!state.flight) {
          input.reset();
          guide.locate();
        }
        invalidate();
      } else if (input.keys.size) {
        const { x, z } = state;
        if (steer(navigation, input.keys, seconds)) {
          if (x !== state.x || z !== state.z) guide.locate();
          invalidate();
        }
      }
      if (dirty) {
        guide.update();
        atlas.update();
        view.render(state);
        $('loading').hidden = true;
        dirty = false;
      }
    }
    requestAnimationFrame(frame);
  }
  visit(0);
  frame(last);
}

try {
  start();
} catch (error) {
  $('loading').lastElementChild.textContent =
    'The 3D view could not start. Open this page in a browser with WebGL enabled.';
  throw error;
}
