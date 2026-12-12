import test from 'node:test';
import assert from 'node:assert/strict';

const motion = await import('../dist/motion.js');
const view = await import('../dist/view.js');
const config = {
  defaultLanguage: 'en',
  couple: { partner1: { en: 'Rohit', hi: 'रोहित' }, partner2: { en: 'Riya', hi: 'रिया' } },
  invitation: { message: { en: 'Join our celebration.', hi: 'हमारी खुशी में शामिल हों।' } },
  events: [
    { id: 'wedding', title: { en: 'Wedding Ceremony', hi: 'विवाह समारोह' }, startAt: '2027-01-28', venue: { city: { en: 'Lucknow', hi: 'लखनऊ' } } },
    { id: 'reception', title: { en: 'Reception', hi: 'स्वागत समारोह' }, startAt: '2027-01-30', venue: { city: { en: 'Lucknow', hi: 'लखनऊ' } } },
  ],
};

test('a new visitor receives the opening sequence by default', () => {
  assert.equal(typeof motion.shouldPlayIntro, 'function', 'intro behavior is not implemented');
  assert.equal(motion.shouldPlayIntro(config, {}), true);
});

test('reduced motion, disabled animation, disabled intro, and direct section links bypass the opening', () => {
  assert.equal(typeof motion.shouldPlayIntro, 'function');
  assert.equal(motion.shouldPlayIntro(config, { reducedMotion: true }), false);
  assert.equal(motion.shouldPlayIntro({ ...config, animations: { enabled: false } }, {}), false);
  assert.equal(motion.shouldPlayIntro({ ...config, animations: { intro: false } }, {}), false);
  assert.equal(motion.shouldPlayIntro(config, { hash: '#events' }), false);
  assert.equal(motion.shouldPlayIntro(config, { params: new URLSearchParams('e=xyz') }), false);
});

test('repeat visits skip the intro unless replay is explicitly configured', () => {
  assert.equal(typeof motion.shouldPlayIntro, 'function');
  assert.equal(motion.shouldPlayIntro(config, { seen: true }), false);
  assert.equal(motion.shouldPlayIntro({ ...config, animations: { introOncePerSession: false } }, { seen: true }), true);
});

const animationEvent = (type, animationName) => Object.assign(new Event(type), { animationName });
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
function track() {
  const calls = [];
  return { calls, onPlay: () => calls.push('play'), onReveal: () => calls.push('reveal'), onDone: () => calls.push('done') };
}

test('the opening hands off to the page when the veil animation starts and finishes when it ends', async () => {
  assert.equal(typeof motion.syncOpening, 'function', 'opening synchronization is not implemented');
  const dialog = new EventTarget(), spy = track();
  motion.syncOpening(dialog, { ready: Promise.resolve(), fallback: 1000, ...spy });
  await wait(0);
  dialog.dispatchEvent(animationEvent('animationend', 'opening-type-in')); // Child animations bubble to the dialog.
  dialog.dispatchEvent(animationEvent('animationstart', motion.VEIL_ANIMATION));
  assert.deepEqual(spy.calls, ['play', 'reveal']);
  dialog.dispatchEvent(animationEvent('animationend', motion.VEIL_ANIMATION));
  dialog.dispatchEvent(animationEvent('animationend', motion.VEIL_ANIMATION)); // The ::backdrop ends too.
  assert.deepEqual(spy.calls, ['play', 'reveal', 'done']);
});

test('the opening waits for fonts to settle, but never longer than the ready timeout', async () => {
  assert.equal(typeof motion.syncOpening, 'function');
  const settled = track();
  let resolveFonts;
  motion.syncOpening(new EventTarget(), { ready: new Promise(resolve => { resolveFonts = resolve; }), readyTimeout: 1000, fallback: 1000, ...settled });
  await wait(10);
  assert.deepEqual(settled.calls, []);
  resolveFonts();
  await wait(0);
  assert.deepEqual(settled.calls, ['play']);
  const stalled = track();
  motion.syncOpening(new EventTarget(), { ready: new Promise(() => {}), readyTimeout: 15, fallback: 1000, ...stalled });
  await wait(40);
  assert.deepEqual(stalled.calls, ['play']);
});

test('a bounded fallback finishes the opening when animation events never arrive', async () => {
  assert.equal(typeof motion.syncOpening, 'function');
  const spy = track();
  motion.syncOpening(new EventTarget(), { ready: Promise.resolve(), fallback: 20, ...spy });
  await wait(60);
  assert.deepEqual(spy.calls, ['play', 'done']);
});

test('a failure while starting playback finishes the opening instead of leaving the modal paused', async () => {
  assert.equal(typeof motion.syncOpening, 'function');
  const spy = track();
  motion.syncOpening(new EventTarget(), { ready: Promise.resolve(), fallback: 1000, ...spy, onPlay: () => { throw new Error('layout API failed'); } });
  await wait(0);
  assert.deepEqual(spy.calls, ['done']);
});

test('stopping the opening (Skip or Escape) cancels pending playback, reveal and completion', async () => {
  assert.equal(typeof motion.syncOpening, 'function');
  const dialog = new EventTarget(), spy = track();
  const stop = motion.syncOpening(dialog, { ready: wait(10), readyTimeout: 20, fallback: 20, ...spy });
  stop();
  stop();
  dialog.dispatchEvent(animationEvent('animationstart', motion.VEIL_ANIMATION));
  dialog.dispatchEvent(animationEvent('animationend', motion.VEIL_ANIMATION));
  await wait(60);
  assert.deepEqual(spy.calls, []);
});

test('long names shrink to fit the passport page, and the message gives way only as a last resort', () => {
  assert.equal(typeof motion.fitOpeningPaper, 'function', 'opening text fitting is not implemented');
  // A fake layout: the page holds 300px; the names block grows with its font size.
  const page = (nameLines, messageHeight = 40) => {
    const names = { style: { fontSize: '40px' } }, message = { hidden: false };
    const content = { clientHeight: 300, get scrollHeight() { return 100 + parseFloat(names.style.fontSize) * nameLines + (message.hidden ? 0 : messageHeight); } };
    return { content, names, message };
  };
  const fits = page(3);
  motion.fitOpeningPaper(fits.content, fits.names, fits.message);
  assert.deepEqual([fits.names.style.fontSize, fits.message.hidden], ['40px', false]);
  const long = page(5);
  motion.fitOpeningPaper(long.content, long.names, long.message);
  assert.ok(long.content.scrollHeight <= long.content.clientHeight);
  assert.equal(long.message.hidden, false);
  assert.equal(long.names.style.fontSize, '32px');
  const extreme = page(16);
  assert.equal(motion.fitOpeningPaper(extreme.content, extreme.names, extreme.message), true);
  assert.equal(extreme.names.style.fontSize, '12px');
  assert.equal(extreme.message.hidden, true);
  const split = page(17);
  assert.equal(motion.fitOpeningPaper(split.content, split.names, split.message), false);
});

test('opening markup gives the cover separate front and inside faces', () => {
  const html = view.renderOpening(config, new URLSearchParams());
  assert.match(html, /class="opening-cover">\s*<div class="opening-cover-front">[\s\S]*?<\/div>\s*<div class="opening-cover-back">/);
});

test('opening content uses configured names and escapes personalized guest text', () => {
  assert.equal(typeof view.renderOpening, 'function', 'opening design is not implemented');
  const html = view.renderOpening(config, new URLSearchParams({ guest: '<script>bad()</script>' }));
  assert.match(html, /Rohit/);
  assert.match(html, /Riya/);
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /data-skip-intro/);
  assert.match(html, /Join our celebration/);
});

test('the opening supports Hindi without splitting Devanagari names into letters', () => {
  assert.equal(typeof view.renderOpening, 'function');
  const html = view.renderOpening(config, new URLSearchParams('lang=hi'));
  assert.match(html, /रोहित/);
  assert.match(html, /रिया/);
  assert.match(html, /एनिमेशन छोड़ें/);
  assert.match(html, /हमारी खुशी में शामिल हों/);
});

test('the opening paper shows only the selected celebration in the invitation language', () => {
  const html = view.renderOpening(config, new URLSearchParams('e=r&l=hi'));
  assert.match(html, /स्वागत समारोह/);
  assert.match(html, /30 जनवरी 2027/);
  assert.match(html, /लखनऊ/);
  assert.doesNotMatch(html, /विवाह समारोह|28 जनवरी|Lucknow|Reception/);
});

test('the opening paper pairs both celebrations with their dates and cities', () => {
  const multiCity = { ...config, events: [config.events[0], { ...config.events[1], venue: { city: 'Kanpur' } }] };
  const html = view.renderOpening(multiCity, new URLSearchParams('e=wr'));
  assert.match(html, /Wedding Ceremony[^]*?28 January 2027[^]*?Lucknow[^]*?Reception[^]*?30 January 2027[^]*?Kanpur/);
});
