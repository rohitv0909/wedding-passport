import { buildInviteUrl, escapeHtml as h, inviteMessage, isLocalHost, localized, normalizePhone, phoneNeedsCountryCode, selectEvents, validateConfig, whatsappShareUrl } from './core.js';
import { copy, languageFor, monogram } from './view.js';

const studio = document.querySelector('#studio');
const params = new URLSearchParams(location.search);
let config, messageEdited = false;

// Prefer the configured public address so links made locally still point at the live site.
function defaultBase() {
  try {
    const url = new URL(config.siteUrl);
    if (url.protocol === 'https:') return url.href;
  } catch { /* fall back to the current address */ }
  return new URL('./', location.href).href;
}

function render(values = {}) {
  const lang = languageFor(config, params), t = copy[lang];
  document.documentElement.lang = lang;
  document.title = `${t.makerLabel} | Wedding Passport`;
  const events = selectEvents(config.events, new URLSearchParams());
  const selected = values.events ?? events.map(e => e.id);
  const base = values.base ?? defaultBase();
  studio.innerHTML = `<header class="site-header"><a class="brand" href="./"><span class="monogram">${h(monogram(config, lang))}</span><span class="brand-caption">${h(t.makerLabel)}</span></a><nav aria-label="${lang === 'hi' ? 'नेविगेशन' : 'Navigation'}"><a class="nav-link" href="./">${h(t.back)}</a><div class="language-switch" role="group" aria-label="Language / भाषा"><button type="button" data-lang="en" aria-pressed="${lang === 'en'}" lang="en">EN</button><button type="button" data-lang="hi" aria-pressed="${lang === 'hi'}" lang="hi">हिंदी</button></div></nav></header>
    <main class="studio-main"><div class="studio-heading"><p class="eyebrow">${h(t.makerLabel)}</p><h1>${h(t.makerTitle)}</h1><p>${h(t.makerIntro)}</p></div>
      <form id="invite-form" class="studio-form">
        <div class="form-field"><label for="guest">${h(t.guestLabel)}</label><input id="guest" name="guest" type="text" maxlength="120" value="${h(values.guest ?? '')}" placeholder="${h(t.guestPlaceholder)}" aria-describedby="guest-hint" autocomplete="off"><p id="guest-hint" class="form-hint">${h(t.guestHint)}</p></div>
        <fieldset><legend>${h(t.chooseEvents)}</legend><div class="event-choices">${events.map(event => `<label class="event-choice"><input type="checkbox" name="events" value="${h(event.id)}" ${selected.includes(event.id) ? 'checked' : ''}><span>${h(localized(event.title, lang))}</span></label>`).join('')}</div><p id="event-error" class="form-feedback" role="status"></p></fieldset>
        <div class="form-field"><label for="invite-language">${h(t.languageLabel)}</label><select id="invite-language" name="lang"><option value="en" ${(values.lang ?? lang) === 'en' ? 'selected' : ''}>English</option><option value="hi" ${(values.lang ?? lang) === 'hi' ? 'selected' : ''}>हिंदी</option></select></div>
        <div class="form-field"><label for="base-url">${h(t.baseLabel)}</label><input id="base-url" name="base" type="url" required value="${h(base)}" aria-describedby="base-hint"><p id="base-hint" class="form-hint">${h(t.baseHint)}</p><p id="base-error" class="form-feedback" role="status"></p></div>
        <button type="submit" class="button button-dark">${h(t.generate)}</button>
      </form>
      <section id="link-result" class="link-result" hidden aria-labelledby="result-title"><h2 id="result-title">${h(t.result)}</h2><div class="form-field"><label for="generated-link">${h(t.linkLabel)}</label><textarea id="generated-link" readonly></textarea><p id="link-count" class="form-hint"></p></div><p class="local-note" id="local-note" hidden>${h(t.localNote)}</p><div class="result-actions"><button id="copy-link" class="button button-dark" type="button">${h(t.copyLink)}</button><a id="preview-link" class="button button-outline" target="_blank" rel="noopener noreferrer">${h(t.preview)}</a></div><p id="copy-status" class="form-feedback" role="status"></p>
        <div class="message-tools">
          <div class="form-field"><label for="guest-phone">${h(t.phoneLabel)}</label><input id="guest-phone" name="phone" type="tel" inputmode="tel" autocomplete="off" aria-describedby="phone-hint"><p id="phone-hint" class="form-hint">${h(t.phoneHint)}</p><p id="phone-error" class="form-feedback" role="status"></p></div>
          <div class="form-field"><label for="invite-message">${h(t.messageLabel)}</label><textarea id="invite-message" aria-describedby="message-hint"></textarea><p id="message-hint" class="form-hint">${h(t.messageHint)}</p></div>
          <div class="result-actions"><button id="copy-message" class="button button-dark" type="button">${h(t.copyMessage)}</button><a id="send-whatsapp" class="button button-outline" target="_blank" rel="noopener noreferrer">${h(t.sendWhatsApp)}</a><button id="reset-message" class="button button-outline" type="button" hidden>${h(t.resetMessage)}</button></div>
          <p id="message-status" class="form-feedback" role="status" aria-live="polite"></p>
        </div></section>
      <p class="studio-note">${h(t.noStorage)}</p>
    </main>`;
}

// Reads the form. Returns { invalid: { events, base } } until it holds a valid address and at least one celebration.
function currentInvite() {
  const form = new FormData(document.querySelector('#invite-form'));
  const eventIds = form.getAll('events');
  let base = null;
  try {
    base = new URL(form.get('base'));
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) base = null;
  } catch { base = null; }
  if (!base || !eventIds.length) return { invalid: { events: !eventIds.length, base: !base } };
  const lang = form.get('lang') === 'hi' ? 'hi' : 'en';
  const url = buildInviteUrl(base.href, { guest: form.get('guest'), eventIds, lang, config });
  return { base, url, eventIds, lang, guest: form.get('guest') };
}

// Copy and Send only work while the inputs describe a valid invitation; otherwise they must not act on stale output.
function setOutputsEnabled(enabled) {
  for (const id of ['copy-link', 'copy-message']) document.querySelector('#' + id).disabled = !enabled;
  for (const id of ['send-whatsapp', 'preview-link']) {
    const link = document.querySelector('#' + id);
    if (enabled) link.removeAttribute('aria-disabled');
    else { link.setAttribute('aria-disabled', 'true'); link.removeAttribute('href'); }
  }
}

// Refreshes the link, local warning, message (unless hand-edited), and WhatsApp button together.
function updateOutputs() {
  const invite = currentInvite(), t = copy[languageFor(config, params)];
  document.querySelector('#event-error').textContent = invite.invalid?.events ? t.selectError : '';
  document.querySelector('#base-error').textContent = invite.invalid?.base ? t.baseInvalid : '';
  setOutputsEnabled(!invite.invalid);
  if (invite.invalid) return;
  const message = document.querySelector('#invite-message');
  document.querySelector('#generated-link').value = invite.url;
  document.querySelector('#preview-link').href = invite.url;
  document.querySelector('#local-note').hidden = !isLocalHost(invite.base.hostname);
  document.querySelector('#link-count').textContent = t.charCount.replace('{n}', invite.url.length);
  if (!messageEdited) message.value = inviteMessage(config, { guest: invite.guest, eventIds: invite.eventIds, lang: invite.lang, url: invite.url });
  document.querySelector('#reset-message').hidden = !messageEdited;
  updateSendLink();
}

function updateSendLink() {
  const phone = document.querySelector('#guest-phone').value, t = copy[languageFor(config, params)];
  const needsCountry = phoneNeedsCountryCode(phone);
  document.querySelector('#phone-error').textContent = needsCountry ? t.phoneCountry : (phone.trim() && !normalizePhone(phone) ? t.phoneInvalid : '');
  const send = document.querySelector('#send-whatsapp');
  // The number is left out until it is fixed; a stale link is never offered while the inputs are invalid.
  if (send.getAttribute('aria-disabled') !== 'true') send.href = whatsappShareUrl(document.querySelector('#invite-message').value, needsCountry ? '' : phone);
}

studio.addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.target), lang = languageFor(config, params), t = copy[lang];
  const eventIds = form.getAll('events');
  if (!eventIds.length) {
    document.querySelector('#event-error').textContent = t.selectError;
    document.querySelector('input[name="events"]')?.focus();
    return;
  }
  document.querySelector('#event-error').textContent = '';
  let base;
  try {
    base = new URL(form.get('base'));
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) throw new Error();
  } catch {
    const input = document.querySelector('#base-url');
    input.setCustomValidity(lang === 'hi' ? 'http या https वेबसाइट पता लिखें।' : 'Enter an http or https website address.');
    input.reportValidity();
    return;
  }
  const result = document.querySelector('#link-result');
  messageEdited = false;
  document.querySelector('#copy-status').textContent = '';
  document.querySelector('#message-status').textContent = '';
  updateOutputs();
  result.hidden = false;
  document.querySelector('#generated-link').focus({ preventScroll: true });
  result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
});

studio.addEventListener('input', event => {
  if (event.target.id === 'invite-message') {
    messageEdited = true;
    document.querySelector('#reset-message').hidden = false;
    updateSendLink();
  } else if (event.target.id === 'guest-phone') updateSendLink();
  if (event.target.id === 'base-url') event.target.setCustomValidity('');
  if (event.target.name === 'events') document.querySelector('#event-error').textContent = '';
  if (event.target.closest('#invite-form') && !document.querySelector('#link-result').hidden) updateOutputs();
});

studio.addEventListener('click', async event => {
  const target = event.target.closest('button');
  if (!target || !config) return;
  if (target.dataset.lang) {
    const form = new FormData(document.querySelector('#invite-form'));
    params.set('l', target.dataset.lang);
    params.delete('lang');
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(null, '', url);
    render({ guest: form.get('guest'), events: form.getAll('events'), lang: form.get('lang'), base: form.get('base') });
    document.querySelector(`[data-lang="${target.dataset.lang}"]`)?.focus({ preventScroll: true });
  }
  if (target.id === 'reset-message') {
    messageEdited = false;
    updateOutputs();
    document.querySelector('#message-status').textContent = copy[languageFor(config, params)].messageReset;
    document.querySelector('#invite-message').focus({ preventScroll: true });
  }
  if (target.id === 'copy-message') {
    const field = document.querySelector('#invite-message');
    const t = copy[languageFor(config, params)];
    const status = document.querySelector('#message-status');
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = t.copied;
    } catch {
      field.focus();
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch { /* fall through to the manual hint */ }
      status.textContent = copied ? t.copied : t.copyFailed;
    }
  }
  if (target.id === 'copy-link') {
    const field = document.querySelector('#generated-link');
    const t = copy[languageFor(config, params)];
    try {
      await navigator.clipboard.writeText(field.value);
      document.querySelector('#copy-status').textContent = t.copied;
    } catch {
      field.focus();
      field.select();
      document.querySelector('#copy-status').textContent = t.copyFailed;
    }
  }
});

try {
  ({ weddingConfig: config } = await import('./wedding.config.js'));
  const issues = validateConfig(config);
  if (issues.length) console.warn('Wedding Passport configuration:\n' + issues.join('\n'));
  if (!config || typeof config !== 'object') throw new Error('weddingConfig is missing.');
  render();
} catch (error) {
  console.error('Wedding Passport: check dist/wedding.config.js.', error);
  studio.innerHTML = '';
  const message = document.createElement('p');
  message.className = 'loading-message';
  message.setAttribute('role', 'alert');
  message.textContent = `${copy.en.error} / ${copy.hi.error}`;
  studio.append(message);
}
