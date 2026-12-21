import { test, expect } from '@playwright/test';

const route = '/demos/taylor-drew-comedy/';
const app = page => page.locator('.comedy-demo');
const sections = page => app(page).getByRole('navigation', { name: 'Website sections', exact: true });
const openSection = (page, name) => sections(page).getByRole('button', { name, exact: true }).click();

test.beforeEach(async ({ page, baseURL }) => {
  page.comedyRequests = [];
  page.comedyErrors = [];
  page.on('pageerror', error => page.comedyErrors.push(error.message));
  const origin = new URL(baseURL).origin;
  await page.route('**/*', async intercepted => {
    const request = intercepted.request();
    const external = /^https?:/.test(request.url()) && new URL(request.url()).origin !== origin;
    if (external || !['GET', 'HEAD'].includes(request.method()) || ['fetch', 'xhr'].includes(request.resourceType())) {
      page.comedyRequests.push(`${request.method()} ${request.url()}`);
      await intercepted.abort();
    } else await intercepted.continue();
  });
});

test.afterEach(async ({ page }) => {
  expect(page.comedyRequests, 'The comedy demo must not contact production, APIs, email, ticketing or other external services').toEqual([]);
  expect(page.comedyErrors, 'Every offered comedy workflow should run without page errors').toEqual([]);
});

test('the personal comedy website has all six pages, original photos and a working start menu', async ({ page }) => {
  await page.goto(route);
  await expect(page.locator('#demo-root')).toHaveAttribute('data-ready', 'true');
  await expect(app(page)).toHaveAttribute('data-cd-page', 'home');
  await expect(app(page).getByRole('heading', { name: 'T.A.Y.L.O.R. Assistant', exact: true })).toBeVisible();
  for (const [name, key] of [['About', 'about'], ['Shows', 'shows'], ['Photos', 'photos'], ['Play', 'play'], ['Contact', 'contact'], ['Home', 'home']]) {
    await openSection(page, name);
    await expect(app(page)).toHaveAttribute('data-cd-page', key);
    await expect(sections(page).getByRole('button', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await app(page).getByRole('button', { name: 'start', exact: true }).click();
  const menu = app(page).getByRole('navigation', { name: 'Start menu', exact: true });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Photos', exact: true }).click();
  await expect(app(page)).toHaveAttribute('data-cd-page', 'photos');
  await expect(menu).toBeHidden();
  await app(page).getByRole('button', { name: 'start', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(app(page).getByRole('button', { name: 'start', exact: true })).toBeFocused();
  await expect(app(page).locator('a[href^="mailto:"], a[href^="tel:"], a[href^="https://"], iframe, video')).toHaveCount(0);
});

test('desktop window controls restore navigation after minimizing and closing', async ({ page }) => {
  await page.goto(route);
  await app(page).getByRole('button', { name: 'Maximize website window', exact: true }).click();
  await expect(app(page).locator('.cd-window')).toHaveClass(/is-maximized/);
  await app(page).getByRole('button', { name: 'Restore window size', exact: true }).click();
  await expect(app(page).locator('.cd-window')).not.toHaveClass(/is-maximized/);
  await app(page).getByRole('button', { name: 'Minimize website window', exact: true }).click();
  await expect(app(page).getByRole('region', { name: 'Taylor Drew website window', exact: true })).toBeHidden();
  await app(page).getByRole('button', { name: 'Restore website', exact: true }).click();
  await expect(sections(page)).toBeVisible();
  await app(page).getByRole('button', { name: 'Close website window', exact: true }).click();
  await app(page).getByRole('navigation', { name: 'Desktop shortcuts', exact: true }).getByRole('button', { name: 'About', exact: true }).click();
  await expect(app(page)).toHaveAttribute('data-cd-page', 'about');
  await expect(sections(page)).toBeVisible();
});

test('the authentic photo album supports buttons, zoom, arrow keys and focus return', async ({ page }) => {
  await page.goto(route);
  await openSection(page, 'Photos');
  const original = app(page).getByRole('button', { name: 'Open photo: Black and white portrait', exact: true });
  await original.click();
  const viewer = app(page).getByRole('dialog');
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('[data-cd-photo-count]')).toHaveText('3 of 4');
  await expect(viewer.locator('img')).toHaveJSProperty('complete', true);
  expect(await viewer.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0);
  await viewer.getByRole('button', { name: 'Next photo', exact: true }).click();
  await expect(viewer.locator('[data-cd-photo-count]')).toHaveText('4 of 4');
  await page.keyboard.press('ArrowLeft');
  await expect(viewer.locator('[data-cd-photo-count]')).toHaveText('3 of 4');
  await viewer.getByRole('button', { name: 'Zoom in', exact: true }).click();
  await expect(viewer.getByRole('button', { name: 'Fit photo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await viewer.locator('[data-cd-photo-stage]').evaluate(stage => stage.scrollWidth > stage.clientWidth)).toBe(true);
  await viewer.getByRole('button', { name: 'Fit photo', exact: true }).click();
  await expect(viewer.getByRole('button', { name: 'Zoom in', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
  await expect(original).toBeFocused();
  await app(page).getByRole('button', { name: 'Open photo: The solitary club', exact: true }).click();
  await viewer.getByRole('button', { name: 'Previous photo', exact: true }).click();
  await expect(viewer.locator('[data-cd-photo-count]')).toHaveText('4 of 4');
  await viewer.getByRole('button', { name: 'Close photo viewer', exact: true }).click();
  await expect(viewer).toBeHidden();
});

test('sample shows create, retain and cancel a local ticket without customer details', async ({ page }) => {
  await page.goto(route);
  await openSection(page, 'Shows');
  await expect(app(page)).toContainText('They are not Taylor’s announced shows.');
  await app(page).locator('[data-cd-show-id="showcase"]').getByRole('button', { name: 'Preview tickets', exact: true }).click();
  await app(page).getByLabel('Sample tickets', { exact: true }).selectOption('2');
  await app(page).getByRole('button', { name: 'Create sample ticket', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Sample ticket created.', exact: true })).toBeVisible();
  await expect(app(page).getByRole('status')).toContainText('2 sample tickets. No payment, reservation or email was created.');
  await page.reload();
  await expect(app(page).getByRole('heading', { name: 'Sample ticket created.', exact: true })).toBeVisible();
  await app(page).getByRole('button', { name: 'Cancel sample ticket', exact: true }).click();
  await expect(app(page).getByRole('form', { name: 'Sample ticket request', exact: true })).toBeVisible();
  await expect(app(page).getByRole('heading', { name: 'Sample ticket created.', exact: true })).toHaveCount(0);
  await app(page).getByRole('button', { name: 'Back to sample shows', exact: true }).click();
  await expect(app(page).locator('[data-cd-show-id]')).toHaveCount(3);
});

test('the message preview validates whitespace, escapes text and survives reload', async ({ page }) => {
  await page.goto(route);
  await openSection(page, 'Contact');
  const subject = () => app(page).getByLabel('Subject', { exact: true });
  const message = () => app(page).getByLabel('Message', { exact: true });
  await subject().fill('   ');
  await app(page).getByRole('button', { name: 'Preview message', exact: true }).click();
  await expect(subject()).toBeFocused();
  expect(await subject().evaluate(field => field.validity.valid)).toBe(false);
  await expect(app(page).locator('[data-cd-message-preview]')).toHaveCount(0);
  await subject().fill('A fictional booking');
  await message().fill('   ');
  await app(page).getByRole('button', { name: 'Preview message', exact: true }).click();
  expect(await message().evaluate(field => field.validationMessage)).toContain('Enter a message');
  await app(page).getByLabel('Sample name (optional)', { exact: true }).fill('');
  const safeText = '<img src=x onerror="alert(1)"> This text belongs in a demo draft.';
  await message().fill(safeText);
  await app(page).getByRole('button', { name: 'Preview message', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Message preview', exact: true })).toBeVisible();
  await expect(app(page).getByRole('status')).toHaveText('Saved only in this demo tab. No message was sent.');
  await expect(app(page).locator('.cd-message-body')).toHaveText(safeText);
  await expect(app(page).locator('.cd-message-body img')).toHaveCount(0);
  await page.reload();
  await expect(app(page).locator('.cd-message-body')).toHaveText(safeText);
  await app(page).getByRole('button', { name: 'Edit draft', exact: true }).click();
  await expect(message()).toHaveValue(safeText);
  await app(page).getByRole('button', { name: 'Reset sample message', exact: true }).click();
  await expect(subject()).toHaveValue('Sample booking inquiry');
  await expect(message()).toContainText('portfolio demonstration.');
});

test('hecklers score by keyboard and pointer while countdown, pause, restart and stored scores work', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-20T16:00:00Z') });
  await page.goto(route);
  await page.clock.pauseAt(new Date('2026-12-20T17:00:00Z'));
  await openSection(page, 'Play');
  await expect(app(page).locator('[data-cd-time]')).toHaveText('030');
  await app(page).getByRole('button', { name: 'Start the set', exact: true }).click();
  let heckler = app(page).locator('.cd-seat.is-up');
  await expect(heckler).toHaveCount(1);
  await heckler.focus();
  await page.keyboard.press('Enter');
  await expect(app(page).locator('[data-cd-score]')).toHaveText('001');
  await page.clock.runFor(250);
  heckler = app(page).locator('.cd-seat.is-up');
  await heckler.click();
  await expect(app(page).locator('[data-cd-score]')).toHaveText('002');
  await page.clock.fastForward(1000);
  await expect(app(page).locator('[data-cd-time]')).not.toHaveText('030');
  await app(page).getByRole('button', { name: 'Pause set', exact: true }).click();
  const paused = await app(page).locator('[data-cd-time]').textContent();
  await page.clock.fastForward(10000);
  await expect(app(page).locator('[data-cd-time]')).toHaveText(paused);
  await expect(app(page).locator('.cd-seat.is-up')).toHaveCount(0);
  await app(page).getByRole('button', { name: 'Resume set', exact: true }).click();
  await page.clock.fastForward(31000);
  await expect(app(page).locator('[data-cd-time]')).toHaveText('000');
  await expect(app(page).locator('[data-cd-game-line]')).toContainText('Set finished. You shushed 2 hecklers.');
  await expect(app(page).locator('[data-cd-best]')).toHaveText('002');
  await expect(app(page).locator('[data-cd-scores]')).toContainText('YOU');
  await app(page).getByRole('button', { name: 'Restart set', exact: true }).click();
  await expect(app(page).locator('[data-cd-time]')).toHaveText('030');
  await expect(app(page).locator('[data-cd-score]')).toHaveText('000');
  await openSection(page, 'About');
  await openSection(page, 'Play');
  await expect(app(page).getByRole('button', { name: 'Resume set', exact: true })).toBeVisible();
  await page.reload();
  await expect(app(page).locator('[data-cd-best]')).toHaveText('002');
  await expect(app(page).getByRole('button', { name: 'Start the set', exact: true })).toBeVisible();
});

test('game seat arrow keys stay in the four-column crowd and reset restores the initial sample', async ({ page }) => {
  await page.goto(route);
  await openSection(page, 'Play');
  await app(page).locator('[data-cd-seat="0"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(app(page).locator('[data-cd-seat="1"]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(app(page).locator('[data-cd-seat="5"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(app(page).locator('[data-cd-seat="4"]')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(app(page).locator('[data-cd-seat="0"]')).toBeFocused();
  await openSection(page, 'Contact');
  await app(page).getByLabel('Subject', { exact: true }).fill('Temporary draft');
  await page.locator('#demo-reset').click();
  await expect(app(page)).toHaveAttribute('data-cd-page', 'home');
  await openSection(page, 'Contact');
  await expect(app(page).getByLabel('Subject', { exact: true })).toHaveValue('Sample booking inquiry');
});

test('every comedy page and original image works at 320px with reachable controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(route);
  for (const name of ['Home', 'About', 'Shows', 'Photos', 'Play', 'Contact']) {
    await openSection(page, name);
    const dimensions = await app(page).evaluate(() => ({ scroll: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(dimensions.scroll, name).toBeLessThanOrEqual(dimensions.viewport);
    for (const image of await app(page).locator('img').all()) {
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate(element => element.naturalWidth), `${name}: ${await image.getAttribute('src')}`).toBeGreaterThan(0);
    }
    for (const button of await app(page).getByRole('button').all()) {
      const bounds = await button.boundingBox();
      if (bounds) expect(bounds.height, `${name}: ${await button.innerText()}`).toBeGreaterThanOrEqual(44);
    }
  }
});
