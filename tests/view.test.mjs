import test from 'node:test';
import assert from 'node:assert/strict';
import { weddingConfig } from '../dist/wedding.config.js';
const view = await import('../dist/view.js').catch(() => ({}));

test('blank config shows coming-soon details without dead map, calendar, RSVP, or audio controls', () => {
  assert.equal(typeof view.renderInvitation, 'function', 'invitation rendering is not implemented');
  const html = view.renderInvitation(weddingConfig, new URLSearchParams());
  assert.match(html, /Details coming soon/);
  assert.match(html, /id="wedding"/);
  assert.match(html, /id="reception"/);
  assert.doesNotMatch(html, /data-calendar=|class="map-frame"|data-music|wa\.me/);
});

test('Hindi reception links hide the wedding and safely render personalized names', () => {
  assert.equal(typeof view.renderInvitation, 'function');
  const params = new URLSearchParams({ events: 'reception', lang: 'hi', guest: 'सीमा <script>alert(1)</script>' });
  const html = view.renderInvitation(weddingConfig, params);
  assert.match(html, /स्वागत समारोह/);
  assert.doesNotMatch(html, /id="wedding"/);
  assert.match(html, /सीमा &lt;script&gt;/);
  assert.doesNotMatch(html, /<script>alert/);
});

test('long supplementary Unicode guest names do not break configured reply links', () => {
  const edited = structuredClone(weddingConfig);
  edited.rsvp.whatsappNumber = '919876543210';
  const html = view.renderInvitation(edited, new URLSearchParams({ guest: 'A'.repeat(119) + '😀' + 'tail', events: 'wedding' }));
  assert.match(html, /😀/);
  assert.match(html, /wa\.me\/919876543210/);
  assert.equal(html.match(/class="guest-greeting">Dear <span>(.*?)<\/span>/s)?.[1], 'A'.repeat(119) + '😀');
});

test('updating config changes the visible event date and enables only available actions', () => {
  assert.equal(typeof view.renderInvitation, 'function');
  const edited = structuredClone(weddingConfig);
  edited.couple.partner1.en = 'Dev';
  edited.events[0].startAt = '2027-03-01T10:00:00+05:30';
  edited.events[0].venue.name.en = 'New Hall';
  edited.events[0].venue.mapsUrl = 'https://maps.app.goo.gl/example';
  edited.events[0].venue.mapsEmbedUrl = 'https://www.google.com/maps/embed?pb=example';
  edited.rsvp.whatsappNumber = '919876543210';
  edited.media.soundtrackUrl = 'assets/song.mp3';
  const html = view.renderInvitation(edited, new URLSearchParams('events=wedding'));
  assert.match(html, /Dev/);
  assert.match(html, /1 March 2027/);
  assert.match(html, /10:00/);
  assert.match(html, /New Hall/);
  assert.match(html, /data-calendar="wedding"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /wa\.me\/919876543210/);
  assert.match(html, /data-music/);
  assert.doesNotMatch(html, /autoplay/);
});

test('a malformed event selection is explained rather than revealing unintended events', () => {
  assert.equal(typeof view.renderInvitation, 'function');
  const html = view.renderInvitation(weddingConfig, new URLSearchParams('events=other'));
  assert.match(html, /doesn’t match an event/);
  assert.doesNotMatch(html, /id="wedding"|id="reception"/);
});
