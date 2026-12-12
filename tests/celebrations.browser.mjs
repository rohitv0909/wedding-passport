import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createPreviewServer } from '../scripts/serve.mjs';

// Run with locally installed Playwright or set PLAYWRIGHT_MODULE to its module path.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const venue = {
  name: 'Celebration Hall',
  mapsUrl: 'https://maps.app.goo.gl/example',
  mapsEmbedUrl: 'https://www.google.com/maps/embed?pb=example',
};
const config = {
  timeZone: 'Asia/Kolkata', defaultLanguage: 'en',
  couple: { partner1: 'Aarav', partner2: 'Ananya' },
  countdown: { wedding: true, reception: true },
  events: [
    { id: 'wedding', title: { en: 'Wedding', hi: 'विवाह' }, startAt: '2027-01-28', venue },
    { id: 'reception', title: { en: 'Reception', hi: 'स्वागत' }, startAt: '2027-01-28T00:00:00+05:30', endAt: '2027-01-28T00:00:02+05:30',
      venue: { ...venue, address: '42 Long Street, Celebration Quarter, New Town, Uttar Pradesh, India' }, dressCode: 'Festive attire' },
  ],
  rsvp: { whatsappNumber: '919876543210' },
};

async function openInvitation(t, viewport, query = '') {
  const server = createPreviewServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.route('**/wedding.config.js', route => route.fulfill({
    contentType: 'application/javascript', body: `export const weddingConfig = ${JSON.stringify(config)};`,
  }));
  await page.clock.install({ time: new Date('2027-01-27T18:29:00Z') });
  await page.clock.pauseAt(new Date('2027-01-27T18:29:58Z'));
  await page.goto(`${origin}/${query}`);
  await page.locator('html[data-ready="1"]').waitFor();
  return page;
}

test('desktop action groups stay centered and aligned as either card opens a map', async t => {
  const page = await openInvitation(t, { width: 1200, height: 850 });
  const cards = async () => page.locator('.event-card').evaluateAll(articles => articles.map(article => {
    const rect = article.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const actions = [...article.querySelectorAll('.event-buttons .button')].map(button => button.getBoundingClientRect());
    const centered = element => Math.abs(element.left + element.width / 2 - center) < 1;
    return {
      height: rect.height, actionsTop: actions[0].top - rect.top,
      buttonsCentered: Math.abs((actions[0].left + actions.at(-1).right) / 2 - center) < 1,
      replyCentered: centered(article.querySelector('.reply-link').getBoundingClientRect()),
      mapCentered: centered(article.querySelector('summary').getBoundingClientRect()),
    };
  }));
  const [wedding, reception] = await cards();
  assert.ok(wedding.buttonsCentered && reception.buttonsCentered);
  assert.ok(wedding.replyCentered && reception.replyCentered);
  assert.ok(wedding.mapCentered && reception.mapCentered);
  assert.ok(Math.abs(wedding.actionsTop - reception.actionsTop) < 1);
  await page.locator('#wedding summary').focus();
  await page.keyboard.press('Space');
  assert.equal(await page.locator('details[open]').count(), 1);
  assert.equal(await page.locator('#wedding .map-frame').isVisible(), true);
  const [expandedWedding, closedReception] = await cards();
  assert.ok(expandedWedding.height > wedding.height);
  assert.deepEqual(closedReception, reception);
  await page.keyboard.press('Space');
  await page.locator('#reception summary').focus();
  await page.keyboard.press('Space');
  const [closedWedding, expandedReception] = await cards();
  assert.deepEqual(closedWedding, wedding);
  assert.ok(expandedReception.height > reception.height);
});

test('Hindi countdowns fit at 320px and update from running to today and live states', async t => {
  const page = await openInvitation(t, { width: 320, height: 640 }, '?l=hi');
  const wedding = page.locator('#wedding').getByRole('timer');
  const reception = page.locator('#reception').getByRole('timer');
  assert.equal(await page.locator('.schedule-date').first().textContent(), '28 जनवरी');
  assert.equal(await wedding.locator('[data-unit="seconds"]').textContent(), '02');
  assert.equal(await reception.locator('[data-unit="seconds"]').textContent(), '02');
  const labels = wedding.locator('.countdown-label');
  assert.deepEqual(await labels.allTextContents(), ['दिन', 'घंटे', 'मिनट', 'सेकंड']);
  assert.equal(await labels.evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().top === nodes[0].getBoundingClientRect().top)), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.clock.runFor(1000);
  assert.equal(await wedding.locator('[data-unit="seconds"]').textContent(), '01');
  await page.clock.runFor(1000);
  assert.equal(await wedding.getByText('आज · समय जल्द साझा करेंगे').isVisible(), true);
  assert.equal(await reception.getByText('समारोह शुरू हो चुका है').isVisible(), true);
  await page.clock.runFor(2000);
  assert.equal(await reception.count(), 0);
  assert.equal(await wedding.count(), 1);
  await page.clock.fastForward(24 * 60 * 60 * 1000);
  assert.equal(await wedding.count(), 0);
});
