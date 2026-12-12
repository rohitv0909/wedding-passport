import test from 'node:test';
import assert from 'node:assert/strict';
import { studioCopy } from '../dist/studio-copy.js';
const view = await import('../dist/view.js');

// Behavior checks must stay independent of the couple's editable live details.
const weddingConfig = {
  timeZone: 'Asia/Kolkata', defaultLanguage: 'en',
  couple: { partner1: { en: 'Aarav', hi: 'आरव' }, partner2: { en: 'Ananya', hi: 'अनन्या' } },
  invitation: { message: { en: 'Join us.', hi: 'हमारे साथ जुड़ें।' }, hosts: { en: '', hi: '' } },
  events: [
    { id: 'wedding', title: { en: 'Wedding Ceremony', hi: 'विवाह समारोह' }, startAt: null, endAt: null, venue: { name: { en: 'Ceremony Venue', hi: 'विवाह स्थल' }, address: { en: '', hi: '' }, mapsUrl: '', mapsEmbedUrl: '' } },
    { id: 'reception', title: { en: 'Reception', hi: 'स्वागत समारोह' }, startAt: null, endAt: null, venue: { name: { en: 'Reception Venue', hi: 'स्वागत समारोह स्थल' }, address: { en: '', hi: '' }, mapsUrl: '', mapsEmbedUrl: '' } },
  ],
  rsvp: { whatsappNumber: '' }, media: { illustrationUrl: '', soundtrackUrl: '' },
};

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

test('date-only invitations show the confirmed date without inventing a start time or calendar instant', () => {
  const edited = structuredClone(weddingConfig);
  edited.events[0].startAt = '2027-01-28';
  const html = view.renderInvitation(edited, new URLSearchParams('events=wedding'));
  assert.match(html, /28 January 2027/);
  assert.match(html, /Time to be confirmed/);
  assert.doesNotMatch(html, /data-calendar=|12:00/);
  const hindi = view.renderInvitation(edited, new URLSearchParams('events=wedding&lang=hi'));
  assert.match(hindi, /28 जनवरी 2027/);
  assert.match(hindi, /समय जल्द साझा करेंगे/);
});

test('a malformed event selection immediately shows bilingual recovery', () => {
  const html = view.renderInvitation(weddingConfig, new URLSearchParams('events=other'));
  assert.match(html, /doesn’t match an event/);
  assert.match(html, /यह निमंत्रण लिंक किसी समारोह से मेल नहीं खाता/);
  assert.doesNotMatch(html, /id="wedding"|id="reception"|class="hero"|href="#events"/);
});

function landingConfig() {
  const edited = structuredClone(weddingConfig);
  edited.events[0].startAt = '2027-01-28';
  edited.events[0].venue.mapsUrl = 'https://maps.app.goo.gl/wedding';
  edited.events[1].startAt = '2027-01-30';
  edited.events[1].venue.city = { en: 'Lucknow', hi: 'लखनऊ' };
  edited.events[1].venue.mapsUrl = 'https://maps.app.goo.gl/reception';
  return edited;
}

test('a single reception invitation puts the selected title, date, venue, and distinct actions in the hero', () => {
  const html = view.renderInvitation(landingConfig(), new URLSearchParams('e=r'));
  const hero = html.slice(html.indexOf('id="invitation"'), html.indexOf('id="events"'));
  assert.match(hero, /<h1[^>]*>Reception<\/h1>/);
  assert.match(hero, /30 January 2027[\s\S]+Lucknow/);
  assert.match(hero, /Reception Venue/);
  assert.match(hero, /Time to be confirmed/);
  assert.match(hero, /href="#reception"/);
  assert.match(hero, /href="https:\/\/maps.app.goo.gl\/reception"/);
  assert.doesNotMatch(html, /id="wedding"|href="#wedding"|02 \/ FOREVER/);
  const hindi = view.renderInvitation(landingConfig(), new URLSearchParams('e=r&l=hi'));
  assert.match(hindi, /<h1[^>]*>स्वागत समारोह<\/h1>/);
  assert.match(hindi, /30 जनवरी 2027[\s\S]+लखनऊ/);
});

test('a two-event invitation links to each selected card and its own map from the hero schedule', () => {
  const html = view.renderInvitation(landingConfig(), new URLSearchParams());
  const hero = html.slice(html.indexOf('id="invitation"'), html.indexOf('id="events"'));
  assert.match(hero, /href="#wedding"[\s\S]+28 Jan<\/[\s\S]+href="https:\/\/maps.app.goo.gl\/wedding"/);
  assert.match(hero, /href="#reception"[\s\S]+30 Jan<\/[\s\S]+href="https:\/\/maps.app.goo.gl\/reception"/);
});

test('the Hindi hero schedule spells out the month and omits the year', () => {
  const edited = landingConfig();
  edited.events[1].startAt = '2027-02-02T19:00:00+05:30';
  const html = view.renderInvitation(edited, new URLSearchParams('l=hi'));
  const hero = html.slice(html.indexOf('id="invitation"'), html.indexOf('id="events"'));
  assert.deepEqual([...hero.matchAll(/class="schedule-date">([^<]+)</g)].map(match => match[1]), ['28 जनवरी', '2 फ़रवरी']);
});

const countdownView = (extra = {}) => {
  const edited = structuredClone(weddingConfig);
  edited.countdown = { wedding: true, reception: true };
  edited.events[0].startAt = '2027-02-25T19:00:00+05:30';
  edited.events[1].startAt = '2027-02-27';
  Object.assign(edited, extra);
  return edited;
};

function eventArticle(html, id) {
  return html.slice(html.indexOf('<article', html.indexOf('id="events"')))
    .split('</article>').find(article => article.includes('id="' + id + '"'));
}

test('timed countdown shows all four units below the wedding actions', () => {
  const html = view.renderInvitation(countdownView(), new URLSearchParams(), new Date('2027-02-23T12:58:55Z'));
  const card = eventArticle(html, 'wedding');
  assert.match(card, /class="event-actions"[\s\S]+role="timer"/);
  assert.doesNotMatch(card, /aria-live/);
  const visibleText = card.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(visibleText, /2 Days 00 Hours 31 Minutes 05 Seconds/);
});

test('date-only countdown shows the calendar day in India and never says a start time is known', () => {
  const render = when => view.renderInvitation(countdownView(), new URLSearchParams('e=r'), new Date(when));
  const upcoming = eventArticle(render('2027-02-26T18:29:59Z'), 'reception');
  assert.match(upcoming, /role="timer"[\s\S]+Countdown to the date/);
  const visibleText = upcoming.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(visibleText, /0 Days 00 Hours 00 Minutes 01 Seconds/);
  const today = eventArticle(render('2027-02-26T18:30:00Z'), 'reception');
  assert.match(today, /role="timer"[\s\S]+Today · Time to be confirmed/);
  assert.doesNotMatch(today, /have begun/);
  const past = eventArticle(render('2027-02-27T18:30:00Z'), 'reception');
  assert.doesNotMatch(past, /role="timer"/);
});

test('event countdowns are absent when disabled, unconfigured, excluded, or finished', () => {
  const now = new Date('2027-02-01T00:00:00Z');
  const render = (edited, query = '', when = now) => view.renderInvitation(edited, new URLSearchParams(query), when);
  assert.doesNotMatch(render(countdownView({ countdown: { wedding: false, reception: false } })), /role="timer"/);
  const missing = countdownView(); delete missing.countdown;
  assert.doesNotMatch(render(missing), /role="timer"/);
  assert.doesNotMatch(render(countdownView({ countdown: { wedding: true } }), 'events=reception'), /role="timer"/);
  assert.doesNotMatch(render(countdownView(), '', new Date('2028-01-01T00:00:00Z')), /role="timer"/);
});

test('only the enabled event shows a countdown, with localized copy during a timed celebration', () => {
  const html = view.renderInvitation(countdownView({ countdown: { wedding: true } }), new URLSearchParams(), new Date('2027-02-01T00:00:00Z'));
  assert.equal(html.match(/role="timer"/g).length, 1);
  const live = view.renderInvitation(countdownView(), new URLSearchParams('lang=hi'), new Date('2027-02-25T14:00:00Z'));
  assert.match(eventArticle(live, 'wedding'), /समारोह शुरू हो चुका है/);
  const reception = eventArticle(live, 'reception').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(reception, /समारोह की तारीख तक 1 दिन 04 घंटे 30 मिनट 00 सेकंड/);
  const english = view.renderInvitation(countdownView(), new URLSearchParams(), new Date('2027-02-25T14:00:00Z'));
  assert.match(eventArticle(english, 'wedding'), /The celebration has begun/);
});

test('the music button exposes its state only through its visible text', () => {
  const edited = structuredClone(weddingConfig);
  edited.media.soundtrackUrl = 'assets/song.mp3';
  assert.match(view.renderInvitation(edited, new URLSearchParams()), /data-music>[\s\S]*?<span>Play music<\/span>/);
  assert.doesNotMatch(view.renderInvitation(edited, new URLSearchParams()), /data-music[^>]*aria-(pressed|label)/);
  assert.match(view.renderInvitation(edited, new URLSearchParams('lang=hi')), /<span>संगीत चलाएं<\/span>/);
});

test('the map iframe does not leak the guest name through its referrer', () => {
  const edited = structuredClone(weddingConfig);
  edited.events[0].venue.mapsEmbedUrl = 'https://www.google.com/maps/embed?pb=example';
  const html = view.renderInvitation(edited, new URLSearchParams('events=wedding'));
  assert.match(html, /referrerpolicy="strict-origin-when-cross-origin"/);
  assert.doesNotMatch(html, /no-referrer-when-downgrade/);
});

test('compact and legacy invitation links render the same guest, events and language', () => {
  const compact = view.renderInvitation(weddingConfig, new URLSearchParams('g=सीमा&e=r&l=hi'));
  const legacy = view.renderInvitation(weddingConfig, new URLSearchParams('guest=सीमा&events=reception&lang=hi'));
  for (const html of [compact, legacy]) {
    assert.match(html, /सीमा/);
    assert.match(html, /id="reception"/);
    assert.doesNotMatch(html, /id="wedding"/);
  }
  assert.equal(view.languageFor(weddingConfig, new URLSearchParams('l=hi')), 'hi');
  assert.equal(view.languageFor(weddingConfig, new URLSearchParams('l=en&lang=hi')), 'en');
  const bad = view.renderInvitation(weddingConfig, new URLSearchParams('e=zz'));
  assert.match(bad, /doesn’t match an event/);
  assert.doesNotMatch(bad, /id="wedding"|id="reception"/);
});

test('studio copy has English and Hindi for the invite message tools', () => {
  for (const key of ['message', 'messagePending', 'nextGuest', 'copyMessage', 'send', 'phone', 'phoneHint', 'phoneInvalid', 'phoneCountry', 'baseError']) {
    assert.ok(studioCopy.en[key] && studioCopy.hi[key], key);
  }
  assert.equal('music' in view.copy.en, false);
  assert.equal('music' in view.copy.hi, false);
});
