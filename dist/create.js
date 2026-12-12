import { escapeHtml as h, formatEventDate, languageFromParams, localized, safeUrl, selectEvents, validateConfig } from './core.js';
import { monogram } from './view.js';
import { studioCopy } from './studio-copy.js';
import { changeGuest, nextGuest, noteLimit, parseGuestsCsv, studioOutput } from './studio-draft.js';

const studio = document.querySelector('#studio');
const $ = id => document.getElementById(id);
const languageNames = { en: 'English', hi: 'हिंदी' };
let config, events, draft, uiLanguage, output;
let queue = [], queueIndex = 0, queueDefaults, csvRevision = 0, csvStatus = [];
const t = () => studioCopy[uiLanguage];
const tokens = (text, values = {}) => text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');

const interfaceLanguageFromLocation = () => languageFromParams(new URLSearchParams(location.search), config.defaultLanguage);

function syncInterfaceLanguage() {
  if (!draft) return;
  const language = interfaceLanguageFromLocation();
  if (language === uiLanguage) return;
  uiLanguage = language;
  render();
}

function defaultBase() {
  try {
    const url = new URL(config.siteUrl);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch { /* Preview the current directory when there is no configured public address. */ }
  return new URL('./', location.href).href;
}

function render() {
  const copy = t();
  const advancedOpen = $('advanced-settings')?.open;
  const csvOpen = $('csv-settings')?.open;
  const linkOpen = $('link-settings')?.open;
  document.documentElement.lang = uiLanguage;
  document.title = `${copy.studio} | Wedding Passport`;
  studio.innerHTML = `
    <a class="skip-link" href="#guest">${h(copy.skip)}</a>
    <header class="site-header">
      <a class="brand" href="./" aria-label="${h(copy.back)}"><span class="monogram">${h(monogram(config, uiLanguage))}</span><span class="brand-caption">${h(copy.studio)}</span></a>
      <nav><a class="nav-link" href="./">${h(copy.back)}</a><div class="language-switch" role="group" aria-label="Language / भाषा">
        <button type="button" data-lang="en" aria-pressed="${uiLanguage === 'en'}" lang="en">EN</button>
        <button type="button" data-lang="hi" aria-pressed="${uiLanguage === 'hi'}" lang="hi">हिंदी</button>
      </div></nav>
    </header>
    <main class="studio-main">
      <header class="studio-heading"><h1>${h(copy.title)}</h1><p>${h(copy.intro)}</p><a class="studio-text-button studio-jump-preview" href="#preview-title">${h(copy.preview)}</a></header>
      <div class="studio-layout">
        <form id="invite-form" class="studio-form" novalidate>
          <div class="studio-panel-heading"><h2>${h(copy.draft)}</h2><button type="button" id="next-guest" class="studio-text-button" data-next-guest>${h(copy.nextGuest)}</button></div>
          <div class="form-field">
            <label for="guest">${h(copy.guest)}</label>
            <input id="guest" name="guest" type="text" maxlength="120" placeholder="${h(copy.guestPlaceholder)}" aria-describedby="guest-hint" autocomplete="off">
            <p id="guest-hint" class="form-hint">${h(copy.guestHint)}</p>
          </div>
          <fieldset aria-describedby="event-error">
            <legend>${h(copy.events)}</legend>
            <div class="event-choices">${events.map(event => `
              <label class="event-choice"><input type="checkbox" name="events" value="${h(event.id)}">
              <span><strong>${h(localized(event.title, uiLanguage))}</strong><small>${h(dateDetails(event, uiLanguage))}</small></span></label>
            `).join('')}</div>
            <p id="event-error" class="studio-feedback studio-error" role="status"></p>
          </fieldset>
          <div class="form-field">
            <label for="invite-language">${h(copy.language)}</label>
            <select id="invite-language" name="lang"><option value="en" lang="en">English</option><option value="hi" lang="hi">हिंदी</option></select>
          </div>
          <div class="form-field">
            <label for="guest-phone">${h(copy.phone)}</label>
            <input id="guest-phone" name="phone" type="tel" inputmode="tel" autocomplete="off" placeholder="${h(copy.phonePlaceholder)}" aria-describedby="phone-hint phone-error">
            <p id="phone-hint" class="form-hint">${h(copy.phoneHint)}</p>
            <p id="phone-error" class="studio-feedback studio-error" role="status"></p>
          </div>
          <div class="form-field">
            <label for="personal-note">${h(copy.note)}</label>
            <textarea id="personal-note" name="note" rows="2" maxlength="${noteLimit}" placeholder="${h(copy.notePlaceholder)}" aria-describedby="note-hint"></textarea>
            <p id="note-hint" class="form-hint">${h(copy.noteHint)}</p>
          </div>
          <details id="advanced-settings" class="studio-disclosure" ${advancedOpen ? 'open' : ''}>
            <summary>${h(copy.advanced)}</summary>
            <div class="form-field">
              <label for="base-url">${h(copy.base)}</label>
              <input id="base-url" name="base" type="url" autocomplete="off" aria-describedby="base-hint base-error">
              <p id="base-hint" class="form-hint">${h(copy.baseHint)}</p>
              <p id="base-error" class="studio-feedback studio-error" role="status"></p>
            </div>
          </details>
          <p class="studio-feedback" id="draft-status" role="status"></p>
        </form>
        <div class="studio-results">
          <section class="studio-preview" aria-labelledby="preview-title">
            <div class="studio-panel-heading">
              <h2 id="preview-title" tabindex="-1">${h(copy.preview)}</h2>
              <a id="preview-link" class="studio-preview-link" target="_blank" rel="noopener noreferrer">${h(copy.previewLink)}</a>
            </div>
            <div id="invitation-preview" class="studio-preview-card"></div>
          </section>
          <section class="studio-review" aria-labelledby="review-title">
            <h2 id="review-title">${h(copy.review)}</h2>
            <dl id="preflight" class="studio-preflight"></dl>
            <p id="local-note" class="local-note" hidden>${h(copy.local)}</p>
            <div class="form-field">
              <label for="invite-message">${h(copy.message)}</label>
              <textarea id="invite-message" readonly rows="8" placeholder="${h(copy.messagePending)}"></textarea>
            </div>
            <div class="studio-actions">
              <a id="send-whatsapp" class="button button-dark" target="_blank" rel="noopener noreferrer">${h(copy.send)}</a>
              <button id="copy-message" class="button button-outline" type="button">${h(copy.copyMessage)}</button>
            </div>
            <details id="link-settings" class="studio-disclosure" ${linkOpen ? 'open' : ''}>
              <summary>${h(copy.linkDetails)}</summary>
              <div class="form-field">
                <input id="generated-link" type="text" readonly aria-label="${h(copy.linkDetails)}">
                <button id="copy-link" class="button button-outline" type="button">${h(copy.copyLink)}</button>
              </div>
            </details>
            <p id="copy-status" class="studio-feedback" role="status"></p>
            <div class="studio-review-footer"><a class="studio-text-button" href="#guest">${h(copy.edit)}</a><button class="studio-text-button" type="button" data-next-guest>${h(copy.nextGuest)}</button></div>
          </section>
        </div>
        <details id="csv-settings" class="studio-disclosure csv-settings" ${csvOpen ? 'open' : ''}>
          <summary>${h(copy.csv)}</summary>
          <p class="form-hint" id="csv-hint">${h(copy.csvHint)} ${h(copy.csvValues)}</p>
          <pre class="csv-example"><code>guest,events,lang
"Asha, Arun",reception,hi</code></pre>
          <div class="form-field">
            <label for="csv-file">${h(copy.csvFile)}</label>
            <input type="file" id="csv-file" accept=".csv,text/csv" aria-describedby="csv-hint csv-status">
          </div>
          <p id="csv-status" class="studio-feedback" role="status"></p>
          <div id="csv-actions" class="studio-actions">
            <button class="button button-dark" type="button" id="load-csv-guest">${h(copy.csvLoad)}</button>
            <button class="button button-outline" type="button" id="clear-csv">${h(copy.csvClear)}</button>
          </div>
        </details>
      </div>
      <p class="studio-note">${h(copy.privacy)}</p>
    </main>`;
  fillInputs();
  refresh();
  if (advancedOpen === undefined && output.baseError) $('advanced-settings').open = true;
  updateQueue();
}

function dateDetails(event, lang) {
  const formatted = formatEventDate(event.startAt, config.timeZone, lang);
  if (!formatted) return studioCopy[lang].whenPending;
  return formatted.time ? `${formatted.date}, ${formatted.time} ${formatted.zone}` : formatted.date;
}

function eventLine(event, lang, includeVenue = false) {
  const { venue } = event;
  const parts = [dateDetails(event, lang), localized(venue?.city, lang)];
  if (includeVenue) parts.push(localized(venue?.name, lang));
  return `<li><strong>${h(localized(event.title, lang))}</strong><span>${h(parts.filter(Boolean).join(' · '))}</span></li>`;
}

function fillInputs() {
  $('guest').value = draft.guest;
  $('guest-phone').value = draft.phone;
  $('personal-note').value = draft.note;
  $('invite-language').value = draft.lang;
  $('base-url').value = draft.base;
  for (const input of studio.querySelectorAll('input[name="events"]')) input.checked = draft.eventIds.includes(input.value);
}

function setHref(id, href) {
  const element = $(id);
  if (href) {
    element.href = href;
    element.removeAttribute('aria-disabled');
  } else {
    element.removeAttribute('href');
    element.setAttribute('aria-disabled', 'true');
  }
}

function refresh() {
  const copy = t();
  output = studioOutput(config, draft);
  const { events: selected, guest, url, message, phone, phoneError, baseError, previewOnly, whatsappUrl } = output;
  const canShare = Boolean(url && !previewOnly);
  $('event-error').textContent = selected.length ? '' : copy.eventError;
  $('base-error').textContent = copy[baseError] || '';
  $('base-url').setAttribute('aria-invalid', String(Boolean(baseError)));
  $('phone-error').textContent = copy[phoneError] || '';
  $('guest-phone').setAttribute('aria-invalid', String(Boolean(phoneError)));
  $('copy-status').textContent = '';
  $('draft-status').textContent = '';
  $('local-note').hidden = !previewOnly;
  $('generated-link').value = canShare ? url : '';
  $('link-settings').hidden = !canShare;
  $('invite-message').value = previewOnly ? message.slice(0, message.lastIndexOf('\n')).trimEnd() : message;
  $('invite-message').dir = 'auto';
  $('invite-message').lang = draft.lang;
  $('copy-link').disabled = !canShare;
  $('copy-message').disabled = !canShare;
  setHref('preview-link', url);
  setHref('send-whatsapp', whatsappUrl);

  const inviteCopy = studioCopy[draft.lang];
  const couple = config.couple;
  const art = safeUrl(config.media?.illustrationUrl, 'media');
  const card = $('invitation-preview');
  card.lang = draft.lang;
  card.innerHTML = `
    <div class="studio-preview-content">
      ${guest ? `<p class="studio-dedication">${h(inviteCopy.preparedFor)} <strong>${h(guest)}</strong></p>` : ''}
      <p class="studio-couple">${h(localized(couple?.partner1, draft.lang))} <span>${draft.lang === 'hi' ? 'और' : '&amp;'}</span> ${h(localized(couple?.partner2, draft.lang))}</p>
      ${selected.length ? `<ul>${selected.map(event => eventLine(event, draft.lang, true)).join('')}</ul>` : `<p>${h(inviteCopy.eventError)}</p>`}
    </div>
    ${art ? `<img class="studio-preview-art" src="${h(art)}" width="160" height="200" alt="">` : ''}`;
  const chat = phoneError ? copy.phoneCheck : (phone ? `+${phone}` : copy.chooseChat);
  $('preflight').innerHTML = `
    <div><dt>${h(copy.recipient)}</dt><dd>${h(guest || copy.generalGuest)}</dd></div>
    <div><dt>${h(copy.language)}</dt><dd lang="${draft.lang}">${h(languageNames[draft.lang])}</dd></div>
    <div class="preflight-events"><dt>${h(copy.events)}</dt><dd>${selected.length ? `<ul>${selected.map(event => eventLine(event, uiLanguage)).join('')}</ul>` : h(copy.eventError)}</dd></div>
    <div><dt>${h(copy.chat)}</dt><dd>${h(chat)}</dd></div>`;
}

function updateQueue() {
  const [key, values] = csvStatus;
  $('csv-status').textContent = key ? tokens(t()[key], values) : '';
  $('csv-actions').hidden = !queue.length;
  $('load-csv-guest').disabled = queueIndex >= queue.length;
}

function clearQueue() {
  csvRevision++;
  queue = [];
  queueIndex = 0;
  queueDefaults = undefined;
  csvStatus = [];
  $('csv-file').value = '';
  updateQueue();
}

window.addEventListener('popstate', syncInterfaceLanguage);
studio.addEventListener('submit', event => event.preventDefault());

studio.addEventListener('input', event => {
  if (!event.target.closest('#invite-form')) return;
  const { name, value } = event.target;
  if (name === 'guest') {
    draft = changeGuest(draft, value);
    $('guest-phone').value = draft.phone;
    $('personal-note').value = draft.note;
  } else if (name === 'events') {
    draft = { ...draft, eventIds: [...studio.querySelectorAll('input[name="events"]:checked')].map(input => input.value) };
  } else draft = { ...draft, [name]: value };
  refresh();
});

studio.addEventListener('change', async event => {
  if (event.target.id !== 'csv-file' || !event.target.files.length) return;
  const [file] = event.target.files;
  clearQueue();
  const revision = csvRevision;
  csvStatus = ['csvReading'];
  updateQueue();
  try {
    if (file.size > 256 * 1024) throw new Error('csvSize');
    const text = await file.text();
    if (revision !== csvRevision) return;
    queue = parseGuestsCsv(text, config);
    csvStatus = ['csvReady', { count: queue.length }];
  } catch (error) {
    if (revision !== csvRevision) return;
    csvStatus = [t()[error.message] ? error.message : 'csvError', { row: error.row }];
  }
  updateQueue();
});

async function copyDraft(field, value) {
  const snapshot = draft;
  let copied = false;
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
  } catch {
    if (snapshot !== draft) return;
    const input = $(field);
    if (field === 'generated-link') $('link-settings').open = true;
    input.focus();
    input.select();
    try { copied = document.execCommand('copy'); } catch { /* leave the text selected for manual copy */ }
  }
  if (snapshot === draft) $('copy-status').textContent = copied ? t().copied : t().copyFailed;
}

studio.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || !draft) return;
  if (button.dataset.lang) {
    if (uiLanguage === button.dataset.lang) return;
    const url = new URL(location.href);
    url.searchParams.set('l', button.dataset.lang);
    url.searchParams.delete('lang');
    history.replaceState(history.state, '', url);
    syncInterfaceLanguage();
    studio.querySelector(`[data-lang="${uiLanguage}"]`).focus({ preventScroll: true });
  } else if (button.hasAttribute('data-next-guest')) {
    draft = nextGuest(draft);
    fillInputs();
    refresh();
    $('draft-status').textContent = t().reset;
    $('guest').focus();
  } else if (button.id === 'load-csv-guest' && queueIndex < queue.length) {
    queueDefaults ??= { eventIds: draft.eventIds, lang: draft.lang };
    draft = { ...nextGuest(draft), ...queueDefaults, ...queue[queueIndex++] };
    fillInputs();
    refresh();
    csvStatus = queueIndex === queue.length ? ['csvComplete', { count: queueIndex }] : ['csvLoaded', { count: queueIndex, total: queue.length }];
    updateQueue();
    $('guest').focus();
  } else if (button.id === 'clear-csv') {
    clearQueue();
    $('csv-file').focus();
  } else if (button.id === 'copy-message' && output.url && !output.previewOnly) {
    await copyDraft('invite-message', output.message);
  } else if (button.id === 'copy-link' && output.url && !output.previewOnly) {
    await copyDraft('generated-link', output.url);
  }
});

try {
  ({ weddingConfig: config } = await import('./wedding.config.js'));
  const issues = validateConfig(config);
  if (issues.length) console.warn('Wedding Passport configuration:\n' + issues.join('\n'));
  if (!config || typeof config !== 'object') throw new Error('weddingConfig is missing.');
  events = selectEvents(config.events, new URLSearchParams());
  uiLanguage = interfaceLanguageFromLocation();
  draft = { guest: '', phone: '', note: '', eventIds: events.map(event => event.id), lang: uiLanguage, base: defaultBase() };
  render();
} catch (error) {
  console.error('Wedding Passport: check dist/wedding.config.js.', error);
  studio.innerHTML = `<p class="loading-message" role="alert">${h(studioCopy.en.error)} / ${h(studioCopy.hi.error)}</p>`;
}
