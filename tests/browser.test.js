import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { createServer } from '../scripts/server.js';

const viewport = { width: 900, height: 620 };
const stairTimeout = 60_000; // Allow for slower animation using software WebGL.

async function openWalk(t, url) {
  const offline = url.protocol === 'file:';
  const launch = { args: ['--enable-unsafe-swiftshader'] };
  if (process.env.BROWSER_PATH) launch.executablePath = process.env.BROWSER_PATH;
  else if (process.platform === 'win32') launch.channel = 'msedge';
  const browser = await chromium.launch(launch);
  const errors = [];
  t.after(async () => {
    await browser.close();
    assert.deepEqual(errors, [], 'Unexpected browser errors or resource requests');
  });
  const page = await browser.newPage({ viewport, offline });
  page.setDefaultTimeout(20_000);
  page.on('pageerror', (error) => errors.push(error.stack || error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) => errors.push(`${request.failure()?.errorText} ${request.url()}`));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  page.on('request', (request) => {
    const resource = new URL(request.url());
    if (['blob:', 'data:'].includes(resource.protocol)) return;
    if (offline ? resource.href !== url.href : resource.origin !== url.origin) {
      errors.push(`Unexpected dependency ${resource.href}`);
    }
  });
  const response = await page.goto(url.href, { timeout: 60_000 });
  if (!offline) assert.equal(response?.status(), 200);
  await page.locator('#loading').waitFor({ state: 'hidden' });
  await page.locator('canvas#view').waitFor();
  await page.locator('canvas#radar').waitFor();
  await locationIs(page, 'South gate', 'Castle grounds');
  return page;
}

async function locationIs(page, place, floor) {
  await page.locator('#place').filter({ hasText: place }).waitFor({ timeout: stairTimeout });
  assert.equal(await page.locator('#place').textContent(), place);
  await page.locator('#miniTitle').filter({ hasText: floor }).waitFor();
  assert.equal(await page.locator('#miniTitle').textContent(), floor);
}

async function chooseStop(page, stop) {
  const option = page.locator('#jump option').filter({ hasText: stop });
  await page.locator('#jump').selectOption({ label: await option.textContent() });
}

// Compare the unobstructed centre of the scene without depending on a pixel
// baseline, which would vary with GPU, browser and font rasterisation.
function scene(page) {
  return page.screenshot({ clip: { x: 300, y: 200, width: 300, height: 180 } });
}

async function holdUntil(page, key, reached) {
  await page.keyboard.down(key);
  try {
    await reached();
  } finally {
    await page.keyboard.up(key);
  }
}

test('served walkthrough', async (t) => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const page = await openWalk(t, new URL(`http://127.0.0.1:${server.address().port}/`));

  await t.test('guided navigation changes the rendered scene', async () => {
    const gate = await scene(page);
    await page.locator('#next').click();
    await locationIs(page, 'The bailey', 'Castle grounds');
    assert.ok(!gate.equals(await scene(page)), 'The 3D view did not change');
    await page.locator('#prev').click();
    await locationIs(page, 'South gate', 'Castle grounds');
  });

  await t.test('free movement and turning both update the live map', async () => {
    await page.locator('#mode').click();
    await page.locator('#note').waitFor({ state: 'hidden' });
    for (const key of ['w', 'ArrowLeft']) {
      const map = await page.locator('#radar').evaluate((canvas) => canvas.toDataURL());
      await holdUntil(page, key, () =>
        page.waitForFunction((before) => document.querySelector('#radar').toDataURL() !== before, map),
      );
    }
    await page.locator('#mode').click();
    await page.locator('#note').waitFor();
  });

  await t.test('south stair switches floor during ascent and supports walking back down', async () => {
    await chooseStop(page, 'South stair');
    await locationIs(page, 'South stair', 'Ground floor');
    await page.locator('#asc').click();
    const climbing = page.locator('#floorName').filter({ hasText: /Ground floor.*First floor/ });
    await climbing.waitFor();
    // The minimap must switch before the stair animation has finished.
    await page.waitForFunction(
      () =>
        document.querySelector('#miniTitle').textContent === 'First floor' &&
        document.querySelector('#floorName').textContent.includes('Ground floor'),
      null,
      { timeout: stairTimeout },
    );
    await locationIs(page, 'The lobby', 'First floor');
    await page.locator('#desc').waitFor();
    await holdUntil(page, 's', () => page.locator('#asc').waitFor({ timeout: stairTimeout }));
    await locationIs(page, 'South stair', 'Ground floor');
  });

  await t.test('map tabs change the plan and a destination changes the walkthrough', async () => {
    await chooseStop(page, 'Great hall');
    await locationIs(page, 'Great hall', 'First floor');
    await page.locator('#mini').click();
    await page.locator('#atlas[open]').waitFor();
    assert.match(await page.locator('#where').textContent(), /First floor.*Great hall/);
    const activeTab = page.locator('#floorTabs button[aria-pressed="true"]');
    assert.equal(await activeTab.textContent(), 'First floor');
    const plan = page.locator('canvas#paper');
    await plan.waitFor();
    const first = await plan.evaluate((canvas) => canvas.toDataURL());
    await page.locator('#floorTabs').getByRole('button', { name: 'Roof' }).click();
    assert.equal(await activeTab.textContent(), 'Roof');
    assert.ok(await plan.evaluate((canvas, old) => canvas.toDataURL() !== old, first));
    await page
      .locator('#links')
      .getByRole('button', { name: /Tower roof/ })
      .click();
    await page.locator('#atlas').waitFor({ state: 'hidden' });
    await locationIs(page, 'Tower roof', 'Roof');
  });

  await t.test('the separate south spiral leads to the upper chambers and roof', async () => {
    await chooseStop(page, 'South spiral');
    await locationIs(page, 'South spiral', 'First floor');
    await page.locator('#asc').waitFor();
    await page.keyboard.press('e');
    await locationIs(page, 'Upper chambers', 'Second floor');
    await page.locator('#asc').click();
    await locationIs(page, 'Tower roof', 'Roof');
    await page.locator('#desc').waitFor();
    assert.equal(await page.locator('#asc').isVisible(), false);
  });
});

test('standalone HTML runs from disk with the network disabled', async (t) => {
  const page = await openWalk(t, new URL('../dist/Warkworth.html', import.meta.url));
  const gate = await scene(page);
  await chooseStop(page, 'Chapel stair');
  await locationIs(page, 'Chapel stair', 'First floor');
  assert.ok(!gate.equals(await scene(page)), 'Offline scene did not change');
  await page.keyboard.press('m');
  await page.locator('#atlas[open] canvas#paper').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#atlas').waitFor({ state: 'hidden' });
});
