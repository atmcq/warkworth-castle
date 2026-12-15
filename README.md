# Warkworth Castle · c. 1400

[**Explore the castle in your browser**](https://atmcq.github.io/warkworth-castle/)

Walk through Warkworth in Harry Hotspur’s time. Start at the south gate and cross the bailey to the great tower, or jump to any of 28 stops. The floor plan follows your position and the direction you face.

![The great hall in the Warkworth Castle reconstruction](great-hall.jpg)

## Try the south stair

Choose **Tour stops → 13 · South stair**. Walk up the broad stone steps into the sunlit lobby, watching the map switch to the first floor. From the landing, turn right and follow the passage towards the great hall. The smaller spiral on the right leads to the upper chambers and roof.

| Action | Control |
| --- | --- |
| Look around | Drag the view |
| Walk or sidestep | W A S D |
| Walk or turn | Arrow keys |
| Move faster | Hold Shift |
| Climb or descend at a stair | E or Q |
| Explore floor plans and jump to a room | M or select the map |
| Hide or show the controls | H |

Choose **Free walk** to explore without the guide text. Select **History** for notes on the reconstruction and its sources.

![The broad south stair leading to the first-floor lobby](south-stair.jpg)

## Develop locally

Use Node.js 24 (or 22.13+) and npm. From the repository root run

```sh
npm ci
npm start
```

Open [the local walkthrough](http://127.0.0.1:4173/). Set `PORT` to choose another port. Refresh the browser after editing. A static HTTP server is enough because the browser loads native ES modules. The start script serves only the walkthrough and binds to localhost.

### Tests and tooling

| Command | What it does |
| --- | --- |
| `npm test` | Runs fast Node tests for navigation, stairs, collision, movement, map scale and tour data. |
| `npm run test:browser` | Builds the offline file and drives both versions through their public controls in Playwright. |
| `npm run check` | Runs ESLint, unit tests, the build and browser tests. |
| `npm run format` | Formats the source, scripts, HTML and tests with Prettier. |
| `npm run build` | Writes a portable HTML file to `dist/Warkworth.html`. |

Browser tests use installed Edge on Windows. On Linux or macOS run `npx playwright-core install chromium` once. Set `BROWSER_PATH` to use a specific Chromium executable on any platform. Tests start a temporary server on a free port and close it afterwards.

### Where to make changes

| Area | Entry point |
| --- | --- |
| Startup, render loop and event wiring | [src/main.js](src/main.js) |
| Footprint, wall profiles, stairs and floor heights | [src/model/plan.js](src/model/plan.js) |
| Tour stops, camera poses and descriptions | [src/model/tour.js](src/model/tour.js) |
| Masonry, landscape, furnishings and lighting | [src/scene/index.js](src/scene/index.js) |
| Walking, collision, stair travel and room detection | [src/navigation/index.js](src/navigation/index.js) |
| Tour controls, live map and styles | [src/ui](src/ui) |
| Regression coverage | [tests](tests) |

Coordinates are in metres. X runs right and Z runs down the plan. Y is elevation. The grounds use level 0, the four tower surfaces use 6, 11, 17 and 22, and aerial stops use level 100. A stop supplies the floor height or an optional camera base height. The walker adds eye height.

`buildWorld` constructs the scene once. Builders register collision boxes and map features as they place masonry and objects. The navigation module takes only those boxes and a terrain sampler. It has no DOM or Three.js dependencies. The map reads the same walls, openings and stair routes as the model. During an assisted climb, `navigation.floor()` tracks the visible map while `state.level` records the departure floor until landing.

To add a tour stop, edit the ordered list in `src/model/tour.js` and update the tour tests. For a new doorway, edit the wall opening in [tower.js](src/scene/tower.js) or the exterior profile in the plan. Check the collision bounds, room detection and map on that floor.

### Offline and hosted builds

To open the walkthrough directly from disk, run `npm run build` and copy just `dist/Warkworth.html`. It includes the scripts, CSS, materials and library. The historical reference links open online. Generated files under `dist/` stay out of Git.

GitHub Pages serves the repository root on `main`. The source version uses relative URLs so it can be hosted under a project subpath. The checked-in [Three.js module](vendor/three.js) is the only generated JavaScript in the source tree. Recreate it with `npm run vendor` after updating the pinned Three.js dependency. See [third-party notices](THIRD_PARTY_NOTICES.md).

## Reconstructing the castle

The [English Heritage phased plan and cutaway](https://www.english-heritage.org.uk/siteassets/home/visit/places-to-visit/warkworth-castle/history/warkworth-castle-and-hermitage-phased-plan.pdf) guide the tower footprint, rooms and circulation. The [Castle Studies Trust survey](https://castlestudiestrust.org/docs/Warkworth-Castle-surveys-report-CST.pdf#page=17) and [photographs of the stairs and lobby](https://piningforthewest.co.uk/2024/11/30/warkworth-castle-northumberland/) informed the entrance sequence.

This is an independent interpretation. Some passages are simplified. Roofs, furnishings, colours, landscape, window tracery and the exact profile of the stair are conjectural. Later additions such as the collegiate church are omitted.
