import test from 'node:test';
import assert from 'node:assert/strict';

// Fail explicitly when the planned behavior has not been implemented yet.
const core = await import('../dist/core.js').catch(() => ({}));
const config = {
  timeZone: 'Asia/Kolkata', defaultLanguage: 'en',
  couple: { partner1: { en: 'Aarav', hi: 'आरव' }, partner2: { en: 'Ananya', hi: 'अनन्या' } },
  invitation: { message: { en: 'Join us.', hi: 'हमारे साथ जुड़ें।' }, hosts: { en: '', hi: '' } },
  events: [
    { id: 'wedding', title: { en: 'Wedding Ceremony', hi: 'विवाह समारोह' }, startAt: '2027-02-25T19:00:00+05:30', endAt: null, venue: { name: { en: 'Rose Hall', hi: 'रोज़ हॉल' }, address: { en: '12, Garden Road', hi: '12, गार्डन रोड' }, mapsUrl: 'https://maps.app.goo.gl/example', mapsEmbedUrl: '' } },
    { id: 'reception', title: { en: 'Reception', hi: 'स्वागत समारोह' }, startAt: null, endAt: null, venue: { name: { en: 'Blue Hall', hi: 'ब्लू हॉल' }, address: { en: '', hi: '' }, mapsUrl: '', mapsEmbedUrl: '' } },
  ], rsvp: { whatsappNumber: '919876543210' }, media: {},
};

test('only selected invitation events appear, and missing selection shows both', () => {
  assert.equal(typeof core.selectEvents, 'function', 'event selection is not implemented');
  assert.deepEqual(core.selectEvents(config.events, new URLSearchParams('events=reception')).map(e => e.id), ['reception']);
  assert.deepEqual(core.selectEvents(config.events, new URLSearchParams('events=wedding')).map(e => e.id), ['wedding']);
  assert.deepEqual(core.selectEvents(config.events, new URLSearchParams()).map(e => e.id), ['wedding', 'reception']);
  assert.deepEqual(core.selectEvents(config.events, new URLSearchParams('events=wedding,reception')).map(e => e.id), ['wedding', 'reception']);
  assert.deepEqual(core.selectEvents(config.events, new URLSearchParams('events=unknown')), []);
});

test('invitation links preserve Unicode, apostrophes, and actual hyphens', () => {
  assert.equal(typeof core.buildInviteUrl, 'function');
  const url = new URL(core.buildInviteUrl('https://example.com/', { guest: "  सीमा O'Neil-Kumar  ", eventIds: ['reception'], lang: 'hi' }));
  assert.equal(url.searchParams.get('guest'), "सीमा O'Neil-Kumar");
  assert.equal(url.searchParams.get('events'), 'reception');
  assert.equal(url.searchParams.get('lang'), 'hi');
});

test('long guest names are truncated by characters without splitting an emoji', () => {
  const guest = 'A'.repeat(119) + '😀' + 'tail';
  const url = new URL(core.buildInviteUrl('https://example.com/', { guest, eventIds: ['wedding'], lang: 'en' }));
  assert.equal(url.searchParams.get('guest'), 'A'.repeat(119) + '😀');
});

test('a number entered without quotes is reported as an invalid WhatsApp config field', () => {
  const edited = structuredClone(config);
  edited.rsvp.whatsappNumber = 919876543210;
  assert.ok(core.validateConfig(edited).some(issue => issue.includes('rsvp.whatsappNumber')));
});

test('dates are displayed in IST even when their source uses UTC', () => {
  assert.equal(typeof core.formatEventDate, 'function');
  const details = core.formatEventDate('2027-02-25T20:00:00Z', 'Asia/Kolkata', 'en');
  assert.match(details.date, /26 February 2027/);
  assert.match(details.time, /1:30/);
  assert.match(details.time, /am/i);
});

test('invalid dates, impossible days, and timestamps without offsets are rejected', () => {
  assert.equal(typeof core.parseDate, 'function');
  for (const value of [null, '', 'wrong', '2027-02-25', '2027-02-25T19:00:00', '2027-02-30T19:00:00+05:30', '2027-13-25T19:00:00+05:30']) assert.equal(core.parseDate(value), null);
  assert.equal(core.parseDate('2028-02-29T19:00:00+05:30').toISOString(), '2028-02-29T13:30:00.000Z');
});

test('calendar contains the real start instant and omits an unspecified end', () => {
  assert.equal(typeof core.makeCalendar, 'function');
  const content = core.makeCalendar(config.events[0], config, 'en', new Date('2026-10-03T00:00:00Z'));
  assert.match(content, /DTSTART:20270225T133000Z\r\n/);
  assert.doesNotMatch(content, /DTEND/);
  assert.match(content, /LOCATION:Rose Hall\\, 12\\, Garden Road/);
  assert.match(content, /SUMMARY:Wedding Ceremony/);
  assert.equal(core.makeCalendar(config.events[1], config, 'en'), null);
});

test('config edits propagate into calendar and WhatsApp instead of stale copied values', () => {
  assert.equal(typeof core.whatsappUrl, 'function');
  const edited = structuredClone(config);
  edited.couple.partner1.en = 'Dev';
  edited.events[0].venue.name.en = 'New Hall';
  edited.events[0].startAt = '2027-03-01T10:00:00+05:30';
  edited.events[0].endAt = '2027-03-01T12:00:00+05:30';
  const calendar = core.makeCalendar(edited.events[0], edited, 'en');
  assert.match(calendar, /Dev & Ananya/);
  assert.match(calendar, /LOCATION:New Hall/);
  assert.match(calendar, /DTSTART:20270301T043000Z/);
  assert.match(calendar, /DTEND:20270301T063000Z/);
  const reply = new URL(core.whatsappUrl(edited.events[0], edited, 'en', 'सीमा'));
  assert.equal(reply.pathname, '/919876543210');
  assert.match(reply.searchParams.get('text'), /सीमा/);
  assert.match(reply.searchParams.get('text'), /Dev & Ananya/);
  assert.match(reply.searchParams.get('text'), /Wedding Ceremony/);
  assert.equal(core.whatsappUrl(edited.events[0], { ...edited, rsvp: { whatsappNumber: 'bad' } }, 'en', ''), null);
});

test('unsafe URLs and HTML are never treated as executable page content', () => {
  assert.equal(typeof core.safeUrl, 'function');
  assert.equal(core.safeUrl('javascript:alert(1)'), '');
  assert.equal(core.safeUrl('https://example.com/maps', 'embed'), '');
  assert.equal(core.safeUrl('https://www.google.com/maps/embed?pb=abc', 'embed'), 'https://www.google.com/maps/embed?pb=abc');
  assert.equal(core.safeUrl('assets/art.webp', 'media'), 'assets/art.webp');
  assert.equal(core.safeUrl('//evil.test/audio.mp3', 'media'), '');
  assert.equal(core.escapeHtml('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
});

test('invalid config values give actionable diagnostics while blanks remain intentional', () => {
  assert.equal(typeof core.validateConfig, 'function');
  assert.deepEqual(core.validateConfig(config), []);
  const edited = structuredClone(config);
  edited.events[0].startAt = 'yesterday';
  edited.events[0].venue.mapsEmbedUrl = '<iframe></iframe>';
  const issues = core.validateConfig(edited);
  assert.ok(issues.some(issue => issue.includes('wedding.startAt')));
  assert.ok(issues.some(issue => issue.includes('mapsEmbedUrl')));
});

test('Hindi calendars fold long lines by UTF-8 bytes and preserve names', () => {
  assert.equal(typeof core.makeCalendar, 'function');
  const edited = structuredClone(config);
  edited.invitation.message.hi = 'आपका स्वागत है। '.repeat(30);
  const content = core.makeCalendar(edited.events[0], edited, 'hi');
  for (const line of content.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, `calendar line is too long: ${Buffer.byteLength(line)}`);
  assert.match(content.replace(/\r\n /g, ''), /आरव & अनन्या/);
});
