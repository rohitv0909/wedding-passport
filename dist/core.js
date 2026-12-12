// Shared behavior for the invitation, link generator, and calendar downloads.
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const normalizeGuest = value => Array.from(String(value ?? '').trim()).slice(0, 120).join('');

export function localized(value, lang = 'en') {
  if (typeof value === 'string') return value;
  return typeof value?.[lang] === 'string' && value[lang] ? value[lang] : (value?.en || value?.hi || '');
}

export function parseDate(value) {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/);
  if (!match) return null;
  const [, year, month, day, hour, minute, second = '00'] = match;
  if (+month < 1 || +month > 12 || +day < 1 || +day > new Date(Date.UTC(+year, +month, 0)).getUTCDate() || +hour > 23 || +minute > 59 || +second > 59) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

// A calendar date has no start time or timezone instant. Noon UTC is used only
// to validate/format its calendar components; it is never displayed or exported.
const parseDateOnly = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDate(`${value}T12:00:00Z`) : null;

const shortZoneName = (timeZone, date) => new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' }).formatToParts(date).find(part => part.type === 'timeZoneName')?.value || timeZone;

export function formatEventDate(value, timeZone = 'Asia/Kolkata', lang = 'en', { short = false } = {}) {
  const timedDate = parseDate(value);
  const date = timedDate || parseDateOnly(value);
  if (!date) return null;
  if (!timedDate) timeZone = 'UTC'; // Keep a date-only invitation on its named day.
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  // An invalid zone is diagnosed by validateConfig; keep the invitation usable.
  try { new Intl.DateTimeFormat('en', { timeZone }).format(date); }
  catch { timeZone = 'Asia/Kolkata'; }
  return {
    date: new Intl.DateTimeFormat(locale, short ? { timeZone, day: 'numeric', month: 'short' } : { timeZone, day: 'numeric', month: 'long', year: 'numeric' }).format(date),
    time: timedDate ? new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(date) : null,
    zone: timedDate ? (timeZone === 'Asia/Kolkata' ? 'IST' : shortZoneName(timeZone, date)) : null,
  };
}

// Short links use g / e / l; the older guest / events / lang names keep working, new names first.
const EVENT_CODES = { w: 'wedding', r: 'reception' };
export const guestFromParams = params => normalizeGuest(params.has('g') ? params.get('g') : params.get('guest'));
export const languageFromParams = (params, defaultLanguage = 'en') => (((params.has('l') ? params.get('l') : params.get('lang')) || defaultLanguage) === 'hi' ? 'hi' : 'en');

export function selectEvents(events, params) {
  const available = Array.isArray(events) ? events.filter(e => e && ['wedding', 'reception'].includes(e.id)) : [];
  if (params.has('e')) {
    const codes = params.get('e').toLowerCase();
    if (params.getAll('e').length !== 1 || !['w', 'r', 'wr', 'rw'].includes(codes)) return [];
    const wanted = new Set(Array.from(codes, code => EVENT_CODES[code]));
    return available.filter(e => wanted.has(e.id));
  }
  if (!params.has('events')) return available;
  const selected = new Set(params.get('events').split(',').map(id => id.trim()));
  return available.filter(e => selected.has(e.id));
}

const zonedParts = (timeZone, date) => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(date).map(part => [part.type, +part.value]));
const zoneOffset = (timeZone, instant) => {
  const p = zonedParts(timeZone, instant);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant.getTime() / 1000) * 1000;
};
// The instant at which a calendar date begins in a zone; derived through Intl so DST is respected.
// Where DST begins at midnight, that instant does not exist locally: the day starts at the first moment that is on the date.
function zonedMidnight(year, month, day, timeZone) {
  const wall = Date.UTC(year, month - 1, day);
  const first = wall - zoneOffset(timeZone, new Date(wall));
  const second = wall - zoneOffset(timeZone, new Date(first));
  const onDate = instant => { const p = zonedParts(timeZone, new Date(instant)); return p.year === year && p.month === month && p.day === day; };
  const candidates = [first, second].sort((a, b) => a - b);
  return new Date(candidates.find(onDate) ?? candidates[1]);
}

const usableZone = timeZone => {
  try { new Intl.DateTimeFormat('en', { timeZone }).format(); return timeZone; }
  catch { return 'Asia/Kolkata'; }
};

// Pure countdown arithmetic shared by first render and the browser ticker.
export function countdownFrom(startMs, endMs, nowMs) {
  if (nowMs >= endMs) return { state: 'past', parts: { days: 0, hours: 0, minutes: 0, seconds: 0 } };
  if (nowMs >= startMs) return { state: 'live', parts: { days: 0, hours: 0, minutes: 0, seconds: 0 } };
  const total = Math.floor((startMs - nowMs) / 1000);
  return { state: 'upcoming', parts: { days: Math.floor(total / 86400), hours: Math.floor(total % 86400 / 3600), minutes: Math.floor(total % 3600 / 60), seconds: total % 60 } };
}

export function countdownState(event, timeZone = 'Asia/Kolkata', now = new Date()) {
  timeZone = usableZone(timeZone);
  const timedStart = parseDate(event?.startAt);
  const dateOnly = !timedStart && parseDateOnly(event?.startAt);
  if (!timedStart && !dateOnly) return null;
  let year, month, day, target;
  if (timedStart) {
    ({ year, month, day } = zonedParts(timeZone, timedStart));
    target = timedStart;
  } else {
    [year, month, day] = event.startAt.split('-').map(Number);
    target = zonedMidnight(year, month, day, timeZone);
  }
  const explicitEnd = parseDate(event.endAt);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  const end = explicitEnd && explicitEnd > target ? explicitEnd : zonedMidnight(nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate(), timeZone);
  if (timedStart) return { ...countdownFrom(target.getTime(), end.getTime(), now.getTime()), precision: 'time', target, end };
  const localToday = zonedParts(timeZone, now);
  const days = (Date.UTC(year, month - 1, day) - Date.UTC(localToday.year, localToday.month - 1, localToday.day)) / 86400000;
  const state = days > 0 ? 'upcoming' : days === 0 ? 'today' : 'past';
  return { state, precision: 'day', parts: { days: Math.max(0, days) }, target, end };
}

// Countdown cards to show: enabled in config, selected by the guest link, dated, and not yet over.
export function countdownItems(config, params, now = new Date()) {
  return selectEvents(config.events, params)
    .filter(event => config.countdown?.[event.id] === true)
    .map(event => ({ event, ...countdownState(event, config.timeZone, now) }))
    .filter(item => item.state && item.state !== 'past');
}

export function isLocalHost(hostname) {
  const host = String(hostname ?? '').toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  if (!host) return false;
  if (!/[.:]/.test(host) || host.endsWith('.local') || host.endsWith('.localhost')) return true;
  if (host === '::' || host === '::1' || /^(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):/.test(host)) return true;

  // Browsers serialize IPv4-mapped IPv6 addresses with two hexadecimal groups.
  const mapped = host.startsWith('::ffff:') ? host.slice('::ffff:'.length) : '';
  const groups = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  const ipv4 = groups ? groups.slice(1).flatMap(group => {
    const number = Number.parseInt(group, 16);
    return [number >> 8, number & 255];
  }).join('.') : mapped || host;
  const octets = ipv4.match(/^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (!octets) return false;
  const [a, b] = [+octets[1], +octets[2]];
  return a === 0 || a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

export function buildInviteUrl(baseUrl, { guest = '', eventIds = [], lang = 'en', config = {} }) {
  const url = new URL(baseUrl);
  url.search = '';
  url.hash = '';
  const available = (Array.isArray(config.events) ? selectEvents(config.events, new URLSearchParams()) : [{ id: 'wedding' }, { id: 'reception' }]).map(e => e.id);
  const chosen = new Set(eventIds);
  const codes = Object.entries(EVENT_CODES).filter(([, id]) => available.includes(id) && chosen.has(id));
  if (normalizeGuest(guest)) url.searchParams.set('g', normalizeGuest(guest));
  // Selecting everything is the default, so it needs no parameter.
  if (codes.length && codes.length < available.length) url.searchParams.set('e', codes.map(([code]) => code).join(''));
  if ((lang === 'hi' ? 'hi' : 'en') !== (config.defaultLanguage === 'hi' ? 'hi' : 'en')) url.searchParams.set('l', lang === 'hi' ? 'hi' : 'en');
  return url.href;
}

export function safeUrl(value, kind = 'link') {
  if (typeof value !== 'string' || !value.trim()) return '';
  const clean = value.trim();
  if (/[\u0000-\u001f\u007f\\]/.test(clean)) return '';
  if (kind === 'media' && !/^[a-z][a-z\d+.-]*:/i.test(clean)) {
    // Only project-local paths: avoid protocol-relative and traversal URLs.
    if (clean.startsWith('//') || clean.split(/[/?#]/).includes('..')) return '';
    return clean;
  }
  try {
    const url = new URL(clean);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    if (kind === 'embed' && !(url.hostname === 'www.google.com' && url.pathname === '/maps/embed')) return '';
    return url.href;
  } catch { return ''; }
}

const coupleNames = (config, lang) => `${localized(config.couple?.partner1, lang)} & ${localized(config.couple?.partner2, lang)}`;
const calendarEscape = value => String(value ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
const calendarDate = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

function foldLine(line) {
  const encoder = new TextEncoder();
  let result = '', bytes = 0;
  for (const character of line) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) { result += '\r\n '; bytes = 1; }
    result += character;
    bytes += size;
  }
  return result;
}

// Stable across time edits (so re-importing updates the guest's entry) yet distinct per couple and per day.
function calendarUid(event, config) {
  const slug = ['partner1', 'partner2'].map(key => localized(config.couple?.[key], 'en').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase()).filter(Boolean).join('-');
  const identity = JSON.stringify([config.couple?.partner1 ?? '', config.couple?.partner2 ?? '', event.id, String(event.startAt ?? '').slice(0, 10)]);
  let hash = 0x811c9dc5; // FNV-1a over UTF-16 code units
  for (let index = 0; index < identity.length; index++) hash = Math.imul(hash ^ identity.charCodeAt(index), 0x01000193) >>> 0;
  return `${event.id}-${slug ? `${slug}-` : ''}${hash.toString(16).padStart(8, '0')}@wedding-passport`;
}

export function makeCalendar(event, config, lang = 'en', now = new Date()) {
  const start = parseDate(event.startAt);
  if (!start) return null;
  const end = parseDate(event.endAt);
  const venue = event.venue ?? {};
  const location = [localized(venue.name, lang), localized(venue.address, lang)].filter(Boolean).join(', ');
  const description = [localized(config.invitation?.message, lang), safeUrl(venue.mapsUrl)].filter(Boolean).join('\n');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Passport//Invitation//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${calendarUid(event, config)}`, `DTSTAMP:${calendarDate(now)}`, `DTSTART:${calendarDate(start)}`,
  ];
  // Without DTEND or DURATION, RFC 5545 makes the event zero-length.
  lines.push(end && end > start ? `DTEND:${calendarDate(end)}` : 'DURATION:PT4H');
  lines.push(`SUMMARY:${calendarEscape(`${localized(event.title, lang)} — ${coupleNames(config, lang)}`)}`, `LOCATION:${calendarEscape(location)}`, `DESCRIPTION:${calendarEscape(description)}`, 'END:VEVENT', 'END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
}

// Single code point, long-supported emoji only: no variation selectors or joiners, which older WhatsApp clients garble.
const EVENT_EMOJI = { wedding: '\u{1F48D}', reception: '\u{1F942}' };
const MESSAGE_COPY = {
  en: { named: name => `*${name}*, you're invited!`, anonymous: "*You're invited!*", and: '&', invite: names => `${names} warmly invite you to celebrate with them.`, tba: 'Date to be announced', open: 'Open your invitation' },
  hi: { named: name => `*${name}*, आप सादर आमंत्रित हैं!`, anonymous: '*आप सादर आमंत्रित हैं!*', and: 'और', invite: names => `${names} आपको अपनी खुशियों में शामिल होने के लिए प्रेम से आमंत्रित करते हैं।`, tba: 'तिथि जल्द साझा की जाएगी', open: 'अपना निमंत्रण खोलें' },
};

// WhatsApp-formatted invitation text to send to a guest; the link sits alone on its line so a preview can be built.
export function inviteMessage(config, { guest = '', eventIds = [], lang = 'en', url = '', note = '' }) {
  lang = lang === 'hi' ? 'hi' : 'en';
  const t = MESSAGE_COPY[lang];
  // WhatsApp formatting characters in a free-text name would break the bold headline.
  const name = normalizeGuest(guest).replace(/[*_~]/g, '').trim();
  const invited = new Set(eventIds);
  const lines = selectEvents(config.events, new URLSearchParams()).filter(event => invited.has(event.id)).map(event => {
    const date = formatEventDate(event.startAt, config.timeZone, lang);
    const when = date ? (date.time ? `${date.date}, ${date.time} ${date.zone}` : date.date) : t.tba;
    const city = localized(event.venue?.city, lang);
    const details = [when, city].filter(Boolean).join(' · ');
    return `${EVENT_EMOJI[event.id]} *${localized(event.title, lang)}* — ${details}`;
  });
  const names = `${localized(config.couple?.partner1, lang)} ${t.and} ${localized(config.couple?.partner2, lang)}`;
  const personalNote = String(note ?? '').trim().replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
  return [`\u{1F48C} ${name ? t.named(name) : t.anonymous}`, t.invite(names), '', ...(lines.length ? [...lines, ''] : []), ...(personalNote ? [personalNote, ''] : []), `${t.open} \u{1F447}`, url].join('\n');
}

// Digits only, 7-15 long without a leading 0, or '' when the entry cannot be a phone number.
export function normalizePhone(value) {
  const digits = String(value ?? '').trim().replace(/^\+/, '').replace(/[\s\-()]/g, '');
  return /^[1-9]\d{6,14}$/.test(digits) ? digits : '';
}

// A bare 10-digit national number (no +) would silently be read as another country's code.
export const phoneNeedsCountryCode = value => !String(value ?? '').trim().startsWith('+') && /^\d{10}$/.test(String(value ?? '').replace(/[\s\-()]/g, ''));

// api.whatsapp.com/send is used instead of wa.me, whose redirect can mangle 4-byte emoji on WhatsApp Web and desktop.
export function whatsappShareUrl(text, phone = '') {
  const digits = normalizePhone(phone);
  const safeText = String(text).replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
  return `https://api.whatsapp.com/send?${digits ? `phone=${digits}&` : ''}text=${encodeURIComponent(safeText)}`;
}

export function whatsappUrl(event, config, lang = 'en', guest = '') {
  const number = config.rsvp?.whatsappNumber;
  if (typeof number !== 'string' || !/^[1-9]\d{6,14}$/.test(number)) return null;
  const name = guest || (lang === 'hi' ? 'आपका अतिथि' : 'your guest');
  const eventTitle = localized(event.title, lang);
  const names = coupleNames(config, lang);
  const text = lang === 'hi'
    ? `नमस्ते! मैं ${name} हूँ। ${names} के ${eventTitle} के निमंत्रण का उत्तर देना चाहता/चाहती हूँ।\nउपस्थिति: __\nअतिथियों की संख्या: __`
    : `Hi! This is ${name}. I'd like to reply to the invitation for ${eventTitle} of ${names}.\nAttendance: __\nNumber of guests: __`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function validateConfig(config) {
  const issues = [];
  if (!config || typeof config !== 'object') return ['weddingConfig must be an object.'];
  try { new Intl.DateTimeFormat('en', { timeZone: config.timeZone }).format(); }
  catch { issues.push('timeZone: use an IANA zone such as Asia/Kolkata.'); }
  for (const partner of ['partner1', 'partner2']) if (!localized(config.couple?.[partner])) issues.push(`couple.${partner}: provide a name.`);
  if (!['en', 'hi'].includes(config.defaultLanguage)) issues.push('defaultLanguage: use en or hi.');
  if (config.siteUrl) {
    if (typeof config.siteUrl !== 'string' || !/^https:\/\//i.test(config.siteUrl.trim())) issues.push('siteUrl: use a full https:// address, or leave it empty.');
    else if (!config.siteUrl.trim().endsWith('/')) issues.push('siteUrl: end the address with / so invitation links resolve correctly.');
  }
  if (!Array.isArray(config.events)) return [...issues, 'events must be an array.'];
  const ids = new Set();
  for (const event of config.events) {
    if (!event || !['wedding', 'reception'].includes(event.id)) { issues.push('events: use wedding and reception IDs.'); continue; }
    if (ids.has(event.id)) issues.push(`${event.id}: event IDs must be unique.`);
    ids.add(event.id);
    if (event.startAt != null && !parseDate(event.startAt) && !parseDateOnly(event.startAt)) issues.push(`${event.id}.startAt: use YYYY-MM-DD, an ISO timestamp with an offset, or null.`);
    if (event.endAt != null && !parseDate(event.endAt)) issues.push(`${event.id}.endAt: use an ISO timestamp with an offset, or null.`);
    const start = parseDate(event.startAt), end = parseDate(event.endAt);
    if (end && !start) issues.push(`${event.id}.endAt: requires a timed startAt (a full timestamp with an offset).`);
    else if (end && end <= start) issues.push(`${event.id}.endAt: must be later than startAt.`);
    for (const [field, kind] of [['mapsUrl', 'link'], ['mapsEmbedUrl', 'embed']]) if (event.venue?.[field] && !safeUrl(event.venue[field], kind)) issues.push(`${event.id}.venue.${field}: provide a valid HTTPS ${kind === 'embed' ? 'Google Maps embed src' : 'map'} URL.`);
  }
  for (const flag of ['enabled', 'intro', 'introOncePerSession']) if (config.animations?.[flag] !== undefined && typeof config.animations[flag] !== 'boolean') issues.push(`animations.${flag}: use true or false.`);
  if (config.countdown !== undefined) {
    if (!config.countdown || typeof config.countdown !== 'object' || Array.isArray(config.countdown)) issues.push('countdown: use an object such as { wedding: true, reception: true }.');
    else for (const [key, value] of Object.entries(config.countdown)) {
      if (!['wedding', 'reception'].includes(key)) issues.push(`countdown.${key}: unknown setting; use wedding or reception.`);
      else if (typeof value !== 'boolean') issues.push(`countdown.${key}: use true or false.`);
    }
  }
  if (config.rsvp?.whatsappNumber && (typeof config.rsvp.whatsappNumber !== 'string' || !/^[1-9]\d{6,14}$/.test(config.rsvp.whatsappNumber))) issues.push('rsvp.whatsappNumber: use a quoted string of 7–15 digits, including country code, without + or spaces.');
  for (const field of ['illustrationUrl', 'soundtrackUrl']) if (config.media?.[field] && !safeUrl(config.media[field], 'media')) issues.push(`media.${field}: use a local asset path or HTTPS URL.`);
  return issues;
}
