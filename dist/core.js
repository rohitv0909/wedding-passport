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

export function formatEventDate(value, timeZone = 'Asia/Kolkata', lang = 'en') {
  const date = parseDate(value);
  if (!date) return null;
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  // An invalid zone is diagnosed by validateConfig; keep the invitation usable.
  try { new Intl.DateTimeFormat('en', { timeZone }).format(date); }
  catch { timeZone = 'Asia/Kolkata'; }
  return {
    date: new Intl.DateTimeFormat(locale, { timeZone, day: 'numeric', month: 'long', year: 'numeric' }).format(date),
    time: new Intl.DateTimeFormat(locale, { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).format(date),
    zone: timeZone === 'Asia/Kolkata' ? 'IST' : timeZone,
  };
}

export function selectEvents(events, params) {
  const available = Array.isArray(events) ? events.filter(e => e && ['wedding', 'reception'].includes(e.id)) : [];
  if (!params.has('events')) return available;
  const selected = new Set(params.get('events').split(',').map(id => id.trim()));
  return available.filter(e => selected.has(e.id));
}

export function buildInviteUrl(baseUrl, { guest = '', eventIds = [], lang = 'en' }) {
  const url = new URL(baseUrl);
  url.search = '';
  url.hash = '';
  if (normalizeGuest(guest)) url.searchParams.set('guest', normalizeGuest(guest));
  url.searchParams.set('events', [...new Set(eventIds)].filter(id => ['wedding', 'reception'].includes(id)).join(','));
  url.searchParams.set('lang', lang === 'hi' ? 'hi' : 'en');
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

export function makeCalendar(event, config, lang = 'en', now = new Date()) {
  const start = parseDate(event.startAt);
  if (!start) return null;
  const end = parseDate(event.endAt);
  const venue = event.venue ?? {};
  const location = [localized(venue.name, lang), localized(venue.address, lang)].filter(Boolean).join(', ');
  const description = [localized(config.invitation?.message, lang), safeUrl(venue.mapsUrl)].filter(Boolean).join('\n');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Passport//Invitation//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${event.id}-${start.getTime()}@wedding-passport`, `DTSTAMP:${calendarDate(now)}`, `DTSTART:${calendarDate(start)}`,
  ];
  if (end && end > start) lines.push(`DTEND:${calendarDate(end)}`);
  lines.push(`SUMMARY:${calendarEscape(`${localized(event.title, lang)} — ${coupleNames(config, lang)}`)}`, `LOCATION:${calendarEscape(location)}`, `DESCRIPTION:${calendarEscape(description)}`, 'END:VEVENT', 'END:VCALENDAR');
  return lines.map(foldLine).join('\r\n') + '\r\n';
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
  if (!Array.isArray(config.events)) return [...issues, 'events must be an array.'];
  const ids = new Set();
  for (const event of config.events) {
    if (!event || !['wedding', 'reception'].includes(event.id)) { issues.push('events: use wedding and reception IDs.'); continue; }
    if (ids.has(event.id)) issues.push(`${event.id}: event IDs must be unique.`);
    ids.add(event.id);
    for (const field of ['startAt', 'endAt']) if (event[field] != null && !parseDate(event[field])) issues.push(`${event.id}.${field}: use an ISO timestamp with an offset, or null.`);
    const start = parseDate(event.startAt), end = parseDate(event.endAt);
    if (end && (!start || end <= start)) issues.push(`${event.id}.endAt: must be later than startAt.`);
    for (const [field, kind] of [['mapsUrl', 'link'], ['mapsEmbedUrl', 'embed']]) if (event.venue?.[field] && !safeUrl(event.venue[field], kind)) issues.push(`${event.id}.venue.${field}: provide a valid HTTPS ${kind === 'embed' ? 'Google Maps embed src' : 'map'} URL.`);
  }
  if (config.rsvp?.whatsappNumber && (typeof config.rsvp.whatsappNumber !== 'string' || !/^[1-9]\d{6,14}$/.test(config.rsvp.whatsappNumber))) issues.push('rsvp.whatsappNumber: use a quoted string of 7–15 digits, including country code, without + or spaces.');
  for (const field of ['illustrationUrl', 'soundtrackUrl']) if (config.media?.[field] && !safeUrl(config.media[field], 'media')) issues.push(`media.${field}: use a local asset path or HTTPS URL.`);
  return issues;
}
