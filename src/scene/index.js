import { createContext } from './geometry.js';
import { buildTower } from './tower.js';
import { buildLandscape } from './landscape.js';
import { createProps } from './props.js';
import { furnishTower } from './interiors.js';
import { buildBailey } from './bailey.js';
import { buildDetails } from './details.js';
import { buildSouthStair } from './south-stair.js';
import { finishScene } from './lighting.js';

// Lighting needs the completed list of walls and light sources. Keep the
// build order stable so the procedural materials use the same random stream.
export function buildWorld(view) {
  const context = createContext(view);
  buildTower(context);
  const groundAt = buildLandscape(context);
  const props = createProps(context);
  furnishTower(context, props);
  buildBailey(context, props);
  buildDetails(context);
  buildSouthStair(context);
  finishScene(context);
  const { blocks, siteShapes, sitePaths, walls, gaps } = context;
  return { collision: { blocks, groundAt }, plan: { siteShapes, sitePaths, walls, gaps } };
}
