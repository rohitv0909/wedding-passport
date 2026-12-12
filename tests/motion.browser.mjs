import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { createPreviewServer } from '../scripts/serve.mjs';

// Run with locally installed Playwright or set PLAYWRIGHT_MODULE to its module path.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

test('passport stays centered through the turn and hands off without shifting the invitation', async t => {
  const server = createPreviewServer();
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
    for (const [width, height, fallback] of [[320, 568], [390, 844], [844, 390], [1366, 768], [390, 844, true]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.route(url => url.origin !== origin, route => route.abort());
      if (fallback) await page.addInitScript(() => Object.defineProperty(CSS, 'registerProperty', { value: undefined }));
      await page.goto(`${origin}/?e=r&g=Sharma+Family`);
      await page.locator('dialog[open]:not(.is-waiting)').waitFor({ timeout: 3000 });

      const frames = await page.evaluate(() => {
        const dialog = document.querySelector('dialog');
        const stage = dialog.querySelector('.opening-stage');
        const content = dialog.querySelector('.opening-content');
        const book = dialog.querySelector('.opening-book');
        const paper = dialog.querySelector('.opening-paper');
        const cover = dialog.querySelector('.opening-cover');
        const animations = dialog.getAnimations({ subtree: true });
        const stageBox = stage.getBoundingClientRect();
        if (Math.abs(stageBox.left + stageBox.width / 2 - window.innerWidth / 2) > 1) {
          throw new Error('The passport stage is offset within the viewport.');
        }
        for (const animation of animations) animation.pause();

        return Array.from({ length: 240 }, (_, frame) => {
          const time = frame * 10;
          for (const animation of animations) animation.currentTime = time;
          const sheet = paper.getBoundingClientRect(), lid = cover.getBoundingClientRect();
          const centerX = (Math.min(sheet.left, lid.left) + Math.max(sheet.right, lid.right)) / 2;
          const centerY = (Math.min(sheet.top, lid.top) + Math.max(sheet.bottom, lid.bottom)) / 2;
          return {
            time,
            horizontalError: Math.abs(centerX - stageBox.left - stageBox.width / 2) / book.offsetWidth,
            verticalError: Math.abs(centerY - stageBox.top - stageBox.height / 2),
            skew: Math.abs(sheet.top - lid.top),
            overlappingText: Number(getComputedStyle(dialog).opacity) < .99 && Number(getComputedStyle(content).opacity) > .01,
          };
        });
      });

      const horizontal = frames.reduce((worst, frame) => frame.horizontalError > worst.horizontalError ? frame : worst);
      const vertical = frames.reduce((worst, frame) => frame.verticalError > worst.verticalError ? frame : worst);
      t.diagnostic(`${width}×${height}${fallback ? ' fallback' : ''} drift ${(horizontal.horizontalError * 100).toFixed(2)}%, bob ${vertical.verticalError.toFixed(2)} px`);
      assert.ok(horizontal.horizontalError < .02, `${width}×${height} moved ${(horizontal.horizontalError * 100).toFixed(2)}% at ${horizontal.time} ms`);
      assert.ok(vertical.verticalError < 3, `${width}×${height} bobbed ${vertical.verticalError.toFixed(2)} px at ${vertical.time} ms`);
      assert.ok(frames[160].skew < 1, `${width}×${height} ended with uneven pages`);
      assert.ok(!frames.some(frame => frame.overlappingText), `${width}×${height} showed both layers of text during the fade`);

      const position = () => page.locator('.hero h1, .hero .art-frame').evaluateAll(elements => elements.map(element => {
        const { x, y, width } = element.getBoundingClientRect();
        return { x, y, width };
      }));
      const before = await position();
      await page.keyboard.press('Escape');
      assert.deepEqual(await position(), before, `${width}×${height} landing layout shifted after dismissal`);
      await page.close();
    }
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
