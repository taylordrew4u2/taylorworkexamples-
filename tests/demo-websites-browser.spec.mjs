import { test, expect } from '@playwright/test';

const routes = {
  tlc: '/demos/tlc-massage-wellness/',
  brief: '/demos/briefbooth/',
  pixel: '/demos/pixelated-records/',
  pins: '/demos/pins-and-needles-comedy/',
  film: '/demos/micro-short-film-website/',
};
const app = page => page.locator('.website-demo');

test.beforeEach(async ({ page }) => {
  // Stop any accidental network-backed workflow while recording the regression.
  page.demoRequests = [];
  await page.route('**/*', async route => {
    const request = route.request();
    if (!['GET', 'HEAD'].includes(request.method()) || ['fetch', 'xhr'].includes(request.resourceType())) {
      page.demoRequests.push(`${request.method()} ${request.url()}`);
      await route.abort();
    } else await route.continue();
  });
});

test.afterEach(async ({ page }) => {
  expect(page.demoRequests, 'Trying a demo must not call APIs, send forms, or transmit customer data').toEqual([]);
});

test('TLC customer request reaches the sample staff queue and its status survives reload', async ({ page }) => {
  await page.goto(routes.tlc);
  await app(page).getByRole('button', { name: 'Treatments', exact: true }).click();
  await app(page).getByRole('button', { name: 'Book Deep Tissue Massage', exact: true }).click();
  await expect(app(page).getByLabel('Treatment', { exact: true })).toHaveValue('Deep Tissue Massage');
  await app(page).getByLabel('Your name', { exact: true }).fill('Website Demo Guest');
  await app(page).getByLabel('Email', { exact: true }).fill('demo-guest@example.com');
  await app(page).getByLabel('Anything else? (optional)').fill('A fictional request for testing.');
  await app(page).getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Demo request received.' })).toBeVisible();
  await app(page).getByRole('button', { name: 'See request in staff view' }).click();
  let request = app(page).locator('article').filter({ has: page.getByRole('heading', { name: 'Website Demo Guest', exact: true }) });
  await expect(request).toContainText('A fictional request for testing.');
  await request.getByLabel('Request status').selectOption('accepted');
  await request.getByLabel('Staff note').fill('Sample status updated.');
  await request.getByRole('button', { name: 'Save request' }).click();
  await expect(app(page).getByRole('status')).toContainText('accepted');
  await page.reload();
  request = app(page).locator('article').filter({ has: page.getByRole('heading', { name: 'Website Demo Guest', exact: true }) });
  await expect(request.getByLabel('Request status')).toHaveValue('accepted');
  await expect(request.getByLabel('Staff note')).toHaveValue('Sample status updated.');
  await app(page).getByRole('button', { name: 'Pending', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Website Demo Guest', exact: true })).toHaveCount(0);
  await app(page).getByRole('button', { name: 'Accepted', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Website Demo Guest', exact: true })).toBeVisible();
});

test('TLC keeps invalid requests out of the staff queue', async ({ page }) => {
  await page.goto(routes.tlc);
  await app(page).getByRole('navigation').getByRole('button', { name: 'Book a visit', exact: true }).click();
  await app(page).getByLabel('Email', { exact: true }).fill('not-an-email');
  await app(page).getByRole('button', { name: 'Send request', exact: true }).click();
  await expect(app(page).locator('[data-form=tlc-booking]')).toBeVisible();
  expect(await app(page).getByLabel('Email', { exact: true }).evaluate(element => element.validity.valid)).toBe(false);
  await app(page).getByRole('button', { name: 'Staff view', exact: true }).click();
  await expect(app(page).locator('[data-request-id]')).toHaveCount(2);
});

test('BriefBooth books, downloads a calendar event, reschedules and cancels without an account', async ({ page }) => {
  await page.goto(routes.brief);
  await app(page).getByLabel('Your name', { exact: true }).fill('Booking Demo Guest');
  await app(page).getByRole('button', { name: 'Continue', exact: true }).click();
  await app(page).getByLabel('Consultation', { exact: true }).selectOption('Project planning');
  await app(page).getByLabel('How would you like to connect?').selectOption('Phone call');
  await app(page).getByLabel('What would you like to discuss? (optional)').fill('Sample website project.');
  await app(page).getByRole('button', { name: 'Choose a time', exact: true }).click();
  await app(page).getByRole('button', { name: '14:00', exact: true }).click();
  await app(page).getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(app(page)).toContainText('Sample website project.');
  await app(page).getByRole('button', { name: 'Confirm demo booking', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Demo booking confirmed.' })).toBeVisible();
  const downloadPromise = page.waitForEvent('download');
  await app(page).getByRole('button', { name: 'Download sample calendar event' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('briefbooth-demo.ics');
  await app(page).getByRole('button', { name: 'Manage appointments' }).click();
  await expect(app(page).locator('[data-appointment]')).toHaveCount(1);
  await app(page).getByRole('button', { name: 'Reschedule', exact: true }).click();
  await app(page).getByRole('button', { name: '15:30', exact: true }).click();
  await app(page).getByRole('button', { name: 'Review booking', exact: true }).click();
  await app(page).getByRole('button', { name: 'Confirm demo booking', exact: true }).click();
  await app(page).getByRole('button', { name: 'Manage appointments' }).click();
  await expect(app(page).locator('[data-appointment]')).toHaveCount(1);
  await expect(app(page).locator('[data-appointment]')).toContainText('15:30');
  await app(page).getByRole('button', { name: 'Cancel appointment', exact: true }).click();
  await expect(app(page).getByRole('status')).toContainText('cancelled');
  await page.reload();
  await expect(app(page).locator('[data-appointment] .site-status')).toHaveText('Cancelled');
});

test('Pixelated has real room navigation, complete menu, searchable sample records and event reservations', async ({ page }) => {
  await page.goto(routes.pixel);
  await app(page).getByRole('button', { name: 'Enter Pixelated Records' }).click();
  await app(page).getByRole('button', { name: 'Go to the bar' }).click();
  await app(page).getByRole('button', { name: 'Coffee', exact: true }).click();
  await expect(app(page)).toContainText('Cortado');
  await app(page).getByRole('button', { name: 'Zero proof', exact: true }).click();
  await expect(app(page)).toContainText('Athletic · Free Wave');
  await app(page).getByRole('button', { name: 'Records', exact: true }).click();
  await app(page).getByLabel('Find a sample record').fill('Midnight');
  await app(page).getByRole('button', { name: 'Search records', exact: true }).click();
  await expect(app(page).getByRole('heading', { level: 3 })).toHaveCount(1);
  await app(page).getByRole('button', { name: 'Save record', exact: true }).click();
  await expect(app(page)).toContainText('1 saved record');
  await app(page).getByRole('button', { name: 'Calendar', exact: true }).click();
  await app(page).getByRole('button', { name: 'Next month', exact: true }).click();
  await app(page).getByRole('button', { name: 'Back to this month' }).click();
  await app(page).getByRole('button', { name: 'Events', exact: true }).click();
  const event = app(page).locator('article').filter({ has: page.getByRole('heading', { name: 'Sample vinyl listening night' }) });
  await event.getByRole('button', { name: 'View event' }).click();
  await app(page).getByLabel('Tickets', { exact: true }).selectOption('2');
  await app(page).getByRole('button', { name: 'Reserve sample ticket', exact: true }).click();
  await expect(app(page).getByRole('heading', { name: 'Sample ticket reserved.' })).toBeVisible();
  await expect(app(page)).toContainText('2 tickets');
  await app(page).getByRole('button', { name: 'View my sample tickets' }).click();
  await app(page).getByRole('button', { name: 'Cancel sample reservation' }).click();
  await expect(app(page).getByRole('status')).toContainText('cancelled');
});

test('Pins audience decisions reach the producer and screen, with a working timer and guest list', async ({ page }) => {
  await page.goto(routes.pins);
  await app(page).getByRole('button', { name: 'Find a show', exact: true }).click();
  await app(page).getByLabel('Your name', { exact: true }).fill('Show Demo Guest');
  await app(page).getByRole('button', { name: 'Join sample guest list' }).click();
  await expect(app(page).getByRole('heading', { name: 'You’re on the demo guest list.' })).toBeVisible();
  await app(page).getByRole('button', { name: 'Try the audience form' }).click();
  await app(page).getByLabel('Your bad decision', { exact: true }).fill('I bought a second planner to organize my first planner.');
  await app(page).getByRole('button', { name: 'Submit decision' }).click();
  await app(page).getByRole('button', { name: 'Open producer view' }).click();
  await expect(app(page)).toContainText('Show Demo Guest');
  const decision = app(page).locator('[data-decision-id]').filter({ hasText: 'I bought a second planner' });
  await expect(decision).toContainText('Anonymous');
  await decision.getByRole('button', { name: 'Show on screen' }).click();
  await expect(decision.getByRole('button', { name: 'On the demo screen' })).toBeDisabled();
  await app(page).getByLabel('Performer name').fill('New Demo Performer');
  await app(page).getByLabel('Set length in minutes').fill('3');
  await app(page).getByRole('button', { name: 'Add performer' }).click();
  await expect(app(page)).toContainText('New Demo Performer');
  await app(page).getByRole('button', { name: 'Open show screen' }).click();
  await expect(app(page).locator('.pins-screen')).toContainText('I bought a second planner');
  await expect(app(page).locator('[data-show-clock]')).toHaveText('05:00');
  await app(page).getByRole('button', { name: 'Start timer', exact: true }).click();
  await expect(app(page).locator('[data-show-clock]')).not.toHaveText('05:00', { timeout: 5000 });
  await app(page).getByRole('button', { name: 'Pause timer', exact: true }).click();
  const paused = await app(page).locator('[data-show-clock]').textContent();
  await app(page).getByRole('button', { name: 'Next performer', exact: true }).click();
  await expect(app(page).locator('.pins-screen')).toContainText('Sam Example');
  await expect(app(page).locator('[data-show-clock]')).toHaveText('05:00');
  expect(paused).not.toBe('05:00');
});

test('Film navigation opens original cast, crew, all laurels, stills and an isolated inquiry', async ({ page }) => {
  await page.goto(routes.film);
  await app(page).getByRole('button', { name: 'Cast', exact: true }).click();
  await expect(app(page)).toContainText('Adiel Kay');
  await app(page).getByRole('button', { name: 'Crew', exact: true }).click();
  await expect(app(page)).toContainText('Mike Cerisano');
  await app(page).getByRole('button', { name: 'Awards', exact: true }).click();
  await expect(app(page).locator('.film-laurels img')).toHaveCount(14);
  await app(page).getByRole('button', { name: 'Stills', exact: true }).click();
  await expect(app(page).locator('.film-gallery figcaption')).toContainText('1 of 5');
  await app(page).getByRole('button', { name: 'Next film still' }).click();
  await expect(app(page).locator('.film-gallery figcaption')).toContainText('2 of 5');
  await app(page).getByRole('button', { name: 'Previous film still' }).click();
  await expect(app(page).locator('.film-gallery figcaption')).toContainText('1 of 5');
  await app(page).getByRole('button', { name: 'Contact', exact: true }).click();
  await app(page).getByLabel('Message', { exact: true }).fill('A fictional screening request.');
  await app(page).getByRole('button', { name: 'Send demo inquiry' }).click();
  await expect(app(page).getByRole('heading', { name: 'Sample inquiry received.' })).toBeVisible();
  await expect(app(page).getByRole('status')).toContainText('No message was sent');
});

test('all five website demos load their original images and fit a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  for (const route of Object.values(routes)) {
    await page.goto(route);
    await expect(app(page)).toBeVisible();
    const dimensions = await app(page).evaluate(element => ({ width: element.getBoundingClientRect().width, scroll: document.documentElement.scrollWidth, viewport: innerWidth }));
    expect(dimensions.scroll, route).toBeLessThanOrEqual(dimensions.viewport);
    const images = app(page).locator('img');
    for (const img of await images.all()) await expect(img).toHaveJSProperty('complete', true);
    expect(await images.evaluateAll(elements => elements.every(image => image.naturalWidth > 0)), route).toBe(true);
    for (const button of await app(page).getByRole('button').all()) {
      const box = await button.boundingBox();
      if (box) expect(box.height, `${route}: ${await button.innerText()}`).toBeGreaterThanOrEqual(44);
    }
  }
});
