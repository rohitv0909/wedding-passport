import { buildInviteUrl, inviteMessage, isLocalHost, normalizeGuest, normalizePhone, phoneNeedsCountryCode, selectEvents, whatsappShareUrl } from './core.js';

export const noteLimit = 600;
export const nextGuest = draft => ({ ...draft, guest: '', phone: '', note: '' });

export function changeGuest(draft, guest) {
  const defaults = normalizeGuest(draft.guest) === normalizeGuest(guest) ? draft : nextGuest(draft);
  return { ...defaults, guest };
}

export function studioOutput(config, draft) {
  const events = selectEvents(config.events, new URLSearchParams()).filter(event => draft.eventIds.includes(event.id));
  let base;
  let baseError = 'baseError';
  try {
    const url = new URL(draft.base);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) {
      if (/\/create(?:\.html)?\/*$/i.test(decodeURIComponent(url.pathname))) {
        baseError = 'baseStudio';
      } else {
        base = url;
        baseError = '';
      }
    }
  } catch { /* An invalid address leaves the invitation unavailable. */ }
  const phone = normalizePhone(draft.phone);
  const phoneError = phoneNeedsCountryCode(draft.phone) ? 'phoneCountry' : (draft.phone.trim() && !phone ? 'phoneInvalid' : '');
  const guest = normalizeGuest(draft.guest);
  const options = { config, guest, eventIds: events.map(event => event.id), lang: draft.lang };
  const url = base && events.length ? buildInviteUrl(base, options) : '';
  const message = url ? inviteMessage(config, { ...options, url, note: draft.note }) : '';
  const previewOnly = Boolean(base && isLocalHost(base.hostname));
  const whatsappUrl = url && !previewOnly && !phoneError ? whatsappShareUrl(message, phone) : '';
  return { events, guest, url, message, previewOnly, whatsappUrl, phone, phoneError, baseError };
}

function readCsvRecords(text) {
  const records = [];
  let record = [], field = '', quoted = false, closed = false;
  const finishField = () => {
    record.push(field);
    field = '';
    closed = false;
  };
  const finishRecord = () => {
    finishField();
    records.push(record);
    record = [];
  };
  for (const character of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')) {
    if (quoted) {
      if (character === '"') { quoted = false; closed = true; }
      else field += character;
    } else if (character === '"') {
      if (closed) { field += '"'; closed = false; quoted = true; }
      else if (field) throw new Error('csvSyntax');
      else quoted = true;
    } else if (character === ',') finishField();
    else if (character === '\n') finishRecord();
    else if (closed) throw new Error('csvSyntax');
    else field += character;
  }
  if (quoted) throw new Error('csvSyntax');
  if (field || record.length || closed) finishRecord();
  return records;
}

export function parseGuestsCsv(text, config) {
  const [header = [], ...records] = readCsvRecords(text);
  const columns = header.map(value => value.trim().toLowerCase());
  const supported = ['guest', 'phone', 'events', 'lang', 'note'];
  if (!columns.includes('guest') || new Set(columns).size !== columns.length || columns.some(column => !supported.includes(column))) {
    throw new Error('csvHeader');
  }
  const available = selectEvents(config.events, new URLSearchParams()).map(event => event.id);
  const guests = [];
  for (const [index, cells] of records.entries()) {
    if (cells.every(cell => !cell.trim())) continue;
    const { guest = '', phone = '', events = '', lang = '', note = '' } = Object.fromEntries(columns.map((column, i) => [column, cells[i]?.trim()]));
    const name = guest.replace(/\s*\n\s*/g, ' ').trim();
    const eventIds = events === 'both' ? available : [events];
    if (cells.length > columns.length || !name || (events && !eventIds.every(id => available.includes(id))) || (lang && !['en', 'hi'].includes(lang))) {
      const error = new Error('csvRow');
      error.row = index + 2;
      throw error;
    }
    if (Array.from(name).length > 120 || note.length > noteLimit) {
      const error = new Error('csvLength');
      error.row = index + 2;
      throw error;
    }
    guests.push({ guest: name, phone, note, ...(events ? { eventIds } : {}), ...(lang ? { lang } : {}) });
  }
  if (!guests.length) throw new Error('csvEmpty');
  return guests;
}
