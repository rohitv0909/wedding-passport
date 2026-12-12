import test from 'node:test';
import assert from 'node:assert/strict';

const core = await import('../dist/core.js');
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
  const url = new URL(core.buildInviteUrl('https://example.com/', { guest: "  सीमा O'Neil-Kumar  ", eventIds: ['reception'], lang: 'hi', config }));
  assert.equal(url.searchParams.get('g'), "सीमा O'Neil-Kumar");
  assert.equal(url.searchParams.get('e'), 'r');
  assert.equal(url.searchParams.get('l'), 'hi');
});

test('long guest names are truncated by characters without splitting an emoji', () => {
  const guest = 'A'.repeat(119) + '😀' + 'tail';
  const url = new URL(core.buildInviteUrl('https://example.com/', { guest, eventIds: ['wedding'], lang: 'en', config }));
  assert.equal(url.searchParams.get('g'), 'A'.repeat(119) + '😀');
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

test('date-only starts are valid and display their date without timezone shifts or an invented time', () => {
  const details = core.formatEventDate('2027-01-28', 'America/Los_Angeles', 'en');
  assert.equal(details?.date, '28 January 2027');
  assert.equal(details?.time, null);
  assert.equal(details?.zone, null);
  assert.equal(core.formatEventDate('2027-02-30', 'Asia/Kolkata', 'en'), null);
  const edited = structuredClone(config);
  edited.events[0].startAt = '2027-01-28';
  assert.deepEqual(core.validateConfig(edited), []);
  assert.equal(core.makeCalendar(edited.events[0], edited), null);
  edited.events[0].startAt = '2027-02-30';
  assert.ok(core.validateConfig(edited).some(issue => issue.includes('wedding.startAt')));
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

test('the example configuration stays valid and matches the real config structure', async () => {
  const { weddingConfig: example } = await import('../dist/wedding.config.example.js');
  const { weddingConfig: real } = await import('../dist/wedding.config.js');
  assert.deepEqual(core.validateConfig(example), []);
  assert.deepEqual(core.validateConfig(real), []);
  assert.deepEqual(Object.keys(example).sort(), Object.keys(real).sort());
  assert.deepEqual(example.events.map(event => event.id), real.events.map(event => event.id));
});

test('calendar events get a duration when no end is set and a stable, ASCII-safe UID', () => {
  const content = core.makeCalendar(config.events[0], config, 'en', new Date('2026-01-01T00:00:00Z'));
  assert.match(content, /DURATION:PT4H/);
  assert.doesNotMatch(content, /DTEND:/);
  assert.match(content, /UID:wedding-aarav-ananya-[0-9a-f]{8}@wedding-passport/);
  const later = structuredClone(config);
  later.events[0].startAt = '2027-03-01T10:00:00+05:30';
  later.events[0].endAt = '2027-03-01T12:00:00+05:30';
  const withEnd = core.makeCalendar(later.events[0], later, 'en');
  assert.match(withEnd, /DTEND:20270301T063000Z/);
  assert.doesNotMatch(withEnd, /DURATION/);
  const hindiOnly = structuredClone(config);
  hindiOnly.couple = { partner1: 'आरव', partner2: 'अनन्या' };
  assert.match(core.makeCalendar(hindiOnly.events[0], hindiOnly, 'hi'), /UID:wedding-[0-9a-f]{8}@wedding-passport/);
});

test('non-IST zones show a short zone name while IST stays IST', () => {
  assert.equal(core.formatEventDate('2027-02-25T19:00:00+05:30', 'Asia/Kolkata', 'en').zone, 'IST');
  assert.match(core.formatEventDate('2027-02-25T19:00:00+05:30', 'America/New_York', 'en').zone, /^E[SD]T$/);
});

test('endAt on a date-only start explains that a timed start is required', () => {
  const edited = structuredClone(config);
  edited.events[0].startAt = '2027-01-28';
  edited.events[0].endAt = '2027-01-28T22:00:00+05:30';
  const issues = core.validateConfig(edited);
  assert.ok(issues.some(issue => issue.includes('wedding.endAt') && issue.includes('timed startAt')));
  assert.ok(!issues.some(issue => issue.includes('must be later')));
  edited.events[0].startAt = '2027-01-28T23:00:00+05:30';
  assert.ok(core.validateConfig(edited).some(issue => issue.includes('must be later')));
});

test('animation flags and countdown settings are validated', () => {
  const edited = structuredClone(config);
  edited.animations = { enabled: 'yes', intro: 1, introOncePerSession: true };
  const issues = core.validateConfig(edited);
  assert.ok(issues.some(issue => issue.includes('animations.enabled')));
  assert.ok(issues.some(issue => issue.includes('animations.intro:')));
  assert.ok(!issues.some(issue => issue.includes('introOncePerSession')));
  edited.animations = { enabled: true };
  assert.deepEqual(core.validateConfig(edited), []);
  edited.countdown = { wedding: true, reception: false };
  assert.deepEqual(core.validateConfig(edited), []);
  edited.countdown = 'yes';
  assert.ok(core.validateConfig(edited).some(issue => issue.startsWith('countdown')));
  edited.countdown = { wedding: 'true', party: true };
  const countdownIssues = core.validateConfig(edited);
  assert.ok(countdownIssues.some(issue => issue.includes('countdown.wedding')));
  assert.ok(countdownIssues.some(issue => issue.includes('countdown.party')));
});

test('local or private hosts are recognised for the studio warning', () => {
  for (const host of ['localhost', 'COMPUTER.', '127.0.0.1', '[::]', '[::1]', '[::ffff:127.0.0.1]', '[::ffff:7f00:1]', '0.0.0.0', '10.1.2.3', '192.168.1.20', '172.16.0.1', '172.31.255.1', 'mylaptop.local', '169.254.10.1', '100.64.0.1', '100.127.255.255', '[fd12:3456::1]', '[fc00::1]', '[fe80::1]', '[febf::1]']) assert.equal(core.isLocalHost(host), true, host);
  for (const host of ['example.com', '172.15.0.1', '172.32.0.1', '8.8.8.8', '192.169.0.1', 'local.example.com', '100.63.0.1', '100.128.0.1', '169.253.0.1', '[2001:db8::1]', '[fec0::1]', '[fc::1]', '[::ffff:808:808]', 'fdroid.org']) assert.equal(core.isLocalHost(host), false, host);
});

const at = iso => new Date(iso);
const countdownConfig = (overrides = {}) => ({ ...config, timeZone: 'Asia/Kolkata', countdown: { wedding: true, reception: true }, ...overrides });
const timed = (startAt, endAt = null) => ({ id: 'wedding', startAt, endAt });

test('countdownState: upcoming splits the remaining time into days, hours, minutes, seconds', () => {
  const state = core.countdownState(timed('2027-02-25T19:00:00+05:30'), 'Asia/Kolkata', at('2027-02-23T12:58:55Z'));
  assert.equal(state.state, 'upcoming');
  assert.equal(state.target.toISOString(), '2027-02-25T13:30:00.000Z');
  assert.deepEqual(state.parts, { days: 2, hours: 0, minutes: 31, seconds: 5 });
});

test('countdownState: live starts exactly at the start and ends at endAt', () => {
  const event = timed('2027-02-25T19:00:00+05:30', '2027-02-25T22:00:00+05:30');
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T13:29:59Z')).state, 'upcoming');
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T13:30:00Z')).state, 'live');
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T16:29:59Z')).state, 'live');
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T16:30:00Z')).state, 'past');
});

test('countdownState: without endAt the event lasts until the end of its calendar day in the zone', () => {
  const event = timed('2027-02-25T19:00:00+05:30');
  // End of 25 Feb in IST is 2027-02-25T18:30:00Z.
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T18:29:59Z')).state, 'live');
  assert.equal(core.countdownState(event, 'Asia/Kolkata', at('2027-02-25T18:30:00Z')).state, 'past');
});

test('countdownState: date-only counts down to the start of the date in IST and DST zones', () => {
  const dateOnly = startAt => ({ id: 'wedding', startAt });
  const ist = core.countdownState(dateOnly('2027-01-28'), 'Asia/Kolkata', at('2027-01-01T00:00:00Z'));
  assert.equal(ist.precision, 'day');
  assert.deepEqual(ist.parts, { days: 26, hours: 18, minutes: 30, seconds: 0 });
  assert.equal(ist.target.toISOString(), '2027-01-27T18:30:00.000Z');
  const justBefore = core.countdownState(dateOnly('2027-01-28'), 'Asia/Kolkata', at('2027-01-27T18:29:59Z'));
  assert.equal(justBefore.state, 'upcoming');
  assert.deepEqual(justBefore.parts, { days: 0, hours: 0, minutes: 0, seconds: 1 });
  assert.equal(core.countdownState(dateOnly('2027-01-28'), 'Asia/Kolkata', at('2027-01-27T18:30:00Z')).state, 'today');
  assert.equal(core.countdownState(dateOnly('2027-01-28'), 'Asia/Kolkata', at('2027-01-28T18:30:00Z')).state, 'past');
  const winter = core.countdownState(dateOnly('2027-01-15'), 'America/New_York', at('2027-01-01T00:00:00Z'));
  assert.equal(winter.target.toISOString(), '2027-01-15T05:00:00.000Z');
  const summer = core.countdownState(dateOnly('2027-07-15'), 'America/New_York', at('2027-01-01T00:00:00Z'));
  assert.equal(summer.target.toISOString(), '2027-07-15T04:00:00.000Z');
  // 14 March 2027 springs forward: it starts at midnight EST and ends at midnight EDT.
  const spring = core.countdownState(dateOnly('2027-03-14'), 'America/New_York', at('2027-03-14T12:00:00Z'));
  assert.equal(spring.target.toISOString(), '2027-03-14T05:00:00.000Z');
  assert.equal(spring.state, 'today');
  assert.equal(core.countdownState(dateOnly('2027-03-14'), 'America/New_York', at('2027-03-15T03:59:59Z')).state, 'today');
  assert.equal(core.countdownState(dateOnly('2027-03-14'), 'America/New_York', at('2027-03-15T04:00:00Z')).state, 'past');
});

test('countdownState: missing or invalid start gives nothing', () => {
  assert.equal(core.countdownState({ id: 'wedding', startAt: null }, 'Asia/Kolkata', new Date()), null);
  assert.equal(core.countdownState({ id: 'wedding', startAt: 'soon' }, 'Asia/Kolkata', new Date()), null);
});

test('countdownItems honours the flags, the guest link, and hides past events', () => {
  const edited = countdownConfig();
  edited.events = [timed('2027-02-25T19:00:00+05:30'), { ...config.events[1], startAt: '2027-02-27' }];
  const now = at('2027-02-01T00:00:00Z');
  const ids = items => items.map(item => item.event.id);
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams(), now)), ['wedding', 'reception']);
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams('events=reception'), now)), ['reception']);
  edited.countdown = { wedding: false, reception: true };
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams(), now)), ['reception']);
  edited.countdown = { wedding: true };
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams(), now)), ['wedding']);
  delete edited.countdown;
  assert.deepEqual(core.countdownItems(edited, new URLSearchParams(), now), []);
  edited.countdown = { wedding: true, reception: true };
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams(), at('2027-02-26T00:00:00Z'))), ['reception']);
  assert.deepEqual(core.countdownItems(edited, new URLSearchParams(), at('2027-03-30T00:00:00Z')), []);
  edited.events[0].startAt = null;
  assert.deepEqual(ids(core.countdownItems(edited, new URLSearchParams(), now)), ['reception']);
});

test('countdown midnight is correct where DST begins at midnight (no local midnight exists)', () => {
  const dateOnly = startAt => ({ id: 'wedding', startAt });
  const state = (startAt, zone, now) => core.countdownState(dateOnly(startAt), zone, at(now));
  // Santiago: 2026-09-06 00:00 does not exist; the day starts at 01:00 local = 04:00Z.
  assert.equal(state('2026-09-06', 'America/Santiago', '2026-09-01T00:00:00Z').target.toISOString(), '2026-09-06T04:00:00.000Z');
  assert.equal(state('2026-09-05', 'America/Santiago', '2026-09-01T00:00:00Z').end.toISOString(), '2026-09-06T04:00:00.000Z');
  assert.equal(state('2026-09-05', 'America/Santiago', '2026-09-06T03:59:59Z').state, 'today');
  assert.equal(state('2026-09-05', 'America/Santiago', '2026-09-06T04:00:00Z').state, 'past');
  // Havana: 2027-03-14 starts at 01:00 local = 05:00Z.
  assert.equal(state('2027-03-14', 'America/Havana', '2027-03-01T00:00:00Z').target.toISOString(), '2027-03-14T05:00:00.000Z');
  assert.equal(state('2027-03-13', 'America/Havana', '2027-03-01T00:00:00Z').end.toISOString(), '2027-03-14T05:00:00.000Z');
  assert.equal(state('2027-03-13', 'America/Havana', '2027-03-14T04:59:59Z').state, 'today');
  assert.equal(state('2027-03-13', 'America/Havana', '2027-03-14T05:00:00Z').state, 'past');
  // Ordinary zones are unaffected.
  assert.equal(state('2027-01-28', 'Asia/Kolkata', '2027-01-01T00:00:00Z').target.toISOString(), '2027-01-27T18:30:00.000Z');
});

test('calendar UIDs are distinct per couple, stable across time edits, and ASCII', () => {
  const uid = (event, cfg) => core.makeCalendar(event, cfg, 'en', new Date()).match(/UID:(.*)\r\n/)[1];
  const couple = (a, b) => ({ ...config, couple: { partner1: { en: '', hi: a }, partner2: { en: '', hi: b } } });
  const one = couple('आरव', 'अनन्या'), two = couple('रोहित', 'रिया');
  assert.notEqual(uid(one.events[0], one), uid(two.events[0], two));
  assert.match(uid(one.events[0], one), /^wedding-[0-9a-f]{8}@wedding-passport$/);
  const sameNamesOtherCouple = { ...config, couple: { partner1: { en: 'Aarav', hi: 'आरव' }, partner2: { en: 'Ananya', hi: 'अनन्या' } } };
  const differentHindi = { ...config, couple: { partner1: { en: 'Aarav', hi: 'आर्व' }, partner2: { en: 'Ananya', hi: 'अनन्या' } } };
  assert.notEqual(uid(config.events[0], sameNamesOtherCouple), uid(differentHindi.events[0], differentHindi));
  const sameDay = { ...config.events[0], startAt: '2027-02-25T11:30:00+05:30' };
  assert.equal(uid(sameDay, config), uid(config.events[0], config));
  const otherDay = { ...config.events[0], startAt: '2027-02-26T19:00:00+05:30' };
  assert.notEqual(uid(otherDay, config), uid(config.events[0], config));
  assert.notEqual(uid(config.events[0], config), uid({ ...config.events[0], id: 'reception' }, config));
  const accented = { ...config, couple: { partner1: { en: 'Ånne', hi: '' }, partner2: { en: 'Zoë', hi: '' } } };
  assert.match(uid(config.events[0], accented), /^wedding-anne-zoe-[0-9a-f]{8}@wedding-passport$/);
});

const params = query => new URLSearchParams(query);
const eventIdsOf = query => core.selectEvents(config.events, params(query)).map(event => event.id);

test('compact invitation links omit defaults and use short codes', () => {
  const build = (options, cfg = config) => core.buildInviteUrl('https://example.com/', { config: cfg, ...options });
  assert.equal(build({ guest: 'Sharma Family', eventIds: ['wedding', 'reception'], lang: 'en' }), 'https://example.com/?g=Sharma+Family');
  assert.equal(build({ guest: '', eventIds: ['wedding', 'reception'], lang: 'en' }), 'https://example.com/');
  assert.equal(build({ guest: 'A', eventIds: ['reception'], lang: 'en' }), 'https://example.com/?g=A&e=r');
  assert.equal(build({ guest: 'A', eventIds: ['reception', 'wedding'], lang: 'hi' }), 'https://example.com/?g=A&l=hi');
  assert.equal(build({ guest: 'A', eventIds: ['wedding'], lang: 'hi' }), 'https://example.com/?g=A&e=w&l=hi');
  assert.equal(build({ guest: 'A', eventIds: ['wedding'], lang: 'hi' }, { ...config, defaultLanguage: 'hi' }), 'https://example.com/?g=A&e=w');
  assert.equal(build({ guest: 'A', eventIds: ['wedding'], lang: 'en' }, { ...config, defaultLanguage: 'hi' }), 'https://example.com/?g=A&e=w&l=en');
});

test('links round-trip through parsing for every event, language and guest combination', () => {
  const guests = ['', 'The Sharma Family', 'सीमा शर्मा', 'Party 🎉 Crew', "O'Neil-Kumar & Sons"];
  for (const defaultLanguage of ['en', 'hi']) for (const eventIds of [['wedding', 'reception'], ['wedding'], ['reception']]) for (const lang of ['en', 'hi']) for (const guest of guests) {
    const cfg = { ...config, defaultLanguage };
    const query = new URL(core.buildInviteUrl('https://example.com/', { guest, eventIds, lang, config: cfg })).searchParams;
    assert.deepEqual(core.selectEvents(cfg.events, query).map(event => event.id), eventIds);
    assert.equal(core.languageFromParams(query, defaultLanguage), lang);
    assert.equal(core.guestFromParams(query), guest);
  }
});

test('legacy guest, events and lang parameters still work; new names win', () => {
  assert.equal(core.guestFromParams(params('guest=Old+Name')), 'Old Name');
  assert.equal(core.guestFromParams(params('g=New&guest=Old')), 'New');
  assert.equal(core.guestFromParams(params('')), '');
  assert.equal(core.languageFromParams(params('lang=hi'), 'en'), 'hi');
  assert.equal(core.languageFromParams(params('l=en&lang=hi'), 'hi'), 'en');
  assert.equal(core.languageFromParams(params(''), 'hi'), 'hi');
  assert.deepEqual(eventIdsOf('events=reception'), ['reception']);
  assert.deepEqual(eventIdsOf('events=wedding,reception'), ['wedding', 'reception']);
  assert.deepEqual(eventIdsOf('e=w&events=reception'), ['wedding']);
  assert.equal(core.languageFromParams(params('l=&lang=hi'), 'en'), 'en');
  assert.equal(core.languageFromParams(params('l=&lang=hi'), 'hi'), 'hi');
  assert.equal(core.languageFromParams(params('l=fr&lang=hi'), 'en'), 'en');
});

test('short event codes validate the whole value while preserving supported combinations', () => {
  assert.deepEqual(eventIdsOf('e=r'), ['reception']);
  assert.deepEqual(eventIdsOf('e=wr'), ['wedding', 'reception']);
  assert.deepEqual(eventIdsOf('e=rw'), ['wedding', 'reception']);
  assert.deepEqual(eventIdsOf('e=xr'), []);
  assert.deepEqual(eventIdsOf('e=error'), []);
  assert.deepEqual(eventIdsOf('e=wrw'), []);
  assert.deepEqual(eventIdsOf('e=r&e=w'), []);
  assert.deepEqual(eventIdsOf('e=%20r'), []);
  assert.deepEqual(eventIdsOf('e=x'), []);
  assert.deepEqual(eventIdsOf('e='), []);
  assert.deepEqual(eventIdsOf('events=other'), []);
  assert.deepEqual(eventIdsOf('e=R'), ['reception']);
});

const inviteConfig = { ...config, events: [config.events[0], { ...config.events[1], startAt: '2027-02-27' }] };
const sharedUrl = 'https://example.com/?g=The+Sharma+Family&e=r';
const forbidden = /[️‍�]/;

test('inviteMessage is warm, bilingual and lists only invited events with the link on its own line', () => {
  const en = core.inviteMessage(inviteConfig, { guest: 'The Sharma Family', eventIds: ['reception'], lang: 'en', url: sharedUrl });
  const hi = core.inviteMessage(inviteConfig, { guest: 'The Sharma Family', eventIds: ['reception'], lang: 'hi', url: sharedUrl });
  for (const text of [en, hi]) {
    assert.doesNotMatch(text, forbidden);
    assert.ok(text.startsWith('\u{1F48C} *The Sharma Family*, '));
    assert.doesNotMatch(text, /Dear|प्रिय/);
    assert.ok(text.includes('\u{1F942} *'));
    assert.ok(!text.includes('\u{1F48D}'));
    assert.ok(text.includes('\u{1F447}'));
    assert.ok(text.endsWith(sharedUrl));
    assert.doesNotMatch(text, /RSVP|कृपया निमंत्रण से उत्तर दें/);
  }
  assert.match(en, /\u{1F942} \*Reception\* — 27 February 2027\n/u);
  assert.match(en, /^\u{1F48C} \*The Sharma Family\*, you're invited!\nAarav & Ananya /u);
  assert.doesNotMatch(en, /Wedding Ceremony/);
  assert.match(hi, /\u{1F942} \*स्वागत समारोह\* — 27 फ़रवरी 2027|\u{1F942} \*स्वागत समारोह\* — 27 फरवरी 2027/u);
  assert.match(hi, /^\u{1F48C} \*The Sharma Family\*, आप सादर आमंत्रित हैं!\nआरव और अनन्या /u);
  assert.ok(!hi.slice(0, hi.indexOf('http')).includes('&'));
  assert.doesNotMatch(hi, /Reception|Aarav|Dear/);
});

test('inviteMessage keeps config order, shows times, unknown dates, and a fallback greeting', () => {
  const both = core.inviteMessage(inviteConfig, { guest: '', eventIds: ['reception', 'wedding'], lang: 'en', url: 'https://example.com/' });
  assert.ok(both.indexOf('\u{1F48D}') < both.indexOf('\u{1F942}'));
  assert.match(both, /^\u{1F48C} \*You're invited!\*\n/u);
  assert.doesNotMatch(both, /Dear/);
  assert.match(both, /\u{1F48D} \*Wedding Ceremony\* — 25 February 2027, 7:00 pm IST/u);
  const undated = structuredClone(inviteConfig);
  undated.events[0].startAt = null;
  assert.match(core.inviteMessage(undated, { guest: 'X', eventIds: ['wedding'], lang: 'en', url: 'https://example.com/' }), /\*Wedding Ceremony\* — Date to be announced/);
  assert.match(core.inviteMessage(undated, { guest: '', eventIds: ['wedding'], lang: 'hi', url: 'https://example.com/' }), /^\u{1F48C} \*आप सादर आमंत्रित हैं!\*\n/u);
  const starred = core.inviteMessage(inviteConfig, { guest: '*Ra_j~ *Family*', eventIds: ['wedding'], lang: 'en', url: 'https://example.com/' });
  assert.ok(starred.startsWith('\u{1F48C} *Raj Family*, you\'re invited!'));
  assert.equal(core.inviteMessage(inviteConfig, { guest: '*_~', eventIds: ['wedding'], lang: 'en', url: 'u' }).split('\n')[0], '\u{1F48C} *You\'re invited!*');
  assert.doesNotMatch(core.inviteMessage(undated, { guest: '', eventIds: ['wedding'], lang: 'hi', url: 'https://example.com/' }), forbidden);
});

test('whatsappShareUrl encodes the message and normalises the optional phone', () => {
  const text = 'Hi \u{1F48D}\nनमस्ते';
  const url = core.whatsappShareUrl(text);
  assert.ok(url.startsWith('https://api.whatsapp.com/send?text='));
  assert.ok(url.includes('%0A') && url.includes('%F0%9F%92%8D'));
  assert.equal(decodeURIComponent(new URL(url).search.slice('?text='.length)), text);
  assert.equal(core.whatsappShareUrl('x', '+91 98765-43210'), 'https://api.whatsapp.com/send?phone=919876543210&text=x');
  assert.equal(core.whatsappShareUrl('x', '(044) 2345 6789'), 'https://api.whatsapp.com/send?text=x');
  assert.equal(core.whatsappShareUrl('x', '0919876543210'), 'https://api.whatsapp.com/send?text=x');
  assert.equal(core.whatsappShareUrl('x', '12345'), 'https://api.whatsapp.com/send?text=x');
  assert.equal(core.whatsappShareUrl('x', '1234567890123456'), 'https://api.whatsapp.com/send?text=x');
  assert.equal(core.whatsappShareUrl('x', 'call me'), 'https://api.whatsapp.com/send?text=x');
  assert.equal(core.normalizePhone(' +91 (98765) 43210 '), '919876543210');
  assert.equal(core.normalizePhone('12'), '');
  assert.equal(core.normalizePhone('0123456789'), '');
  assert.equal(core.normalizePhone('+1 415 555 0100'), '14155550100');
  assert.equal(core.phoneNeedsCountryCode('98765 43210'), true);
  assert.equal(core.phoneNeedsCountryCode('(987) 654-3210'), true);
  assert.equal(core.phoneNeedsCountryCode('+98 765 43210'), false);
  assert.equal(core.phoneNeedsCountryCode('+9876543210'), false);
  assert.equal(core.phoneNeedsCountryCode('919876543210'), false);
  assert.equal(core.phoneNeedsCountryCode(''), false);
  assert.equal(core.normalizePhone(''), '');
});

test('inviteMessage includes the selected city and a separate note ahead of the final link', () => {
  const edited = structuredClone(inviteConfig);
  edited.events[0].venue.city = { en: 'Kanpur', hi: 'कानपुर' };
  edited.events[1].venue.city = { en: 'Lucknow', hi: 'लखनऊ' };
  for (const [lang, city] of [['en', 'Lucknow'], ['hi', 'लखनऊ']]) {
    const text = core.inviteMessage(edited, { eventIds: ['reception'], lang, url: sharedUrl, note: '  See you soon!  ' });
    assert.ok(text.includes(city));
    assert.doesNotMatch(text, /Kanpur|कानपुर/);
    assert.match(text, /\n\nSee you soon!\n\n/);
    assert.equal(text.split('\n').at(-1), sharedUrl);
  }
});
