import { buildInviteUrl, escapeHtml as h, localized, selectEvents, validateConfig } from './core.js';
import { copy, languageFor, monogram } from './view.js';

const studio = document.querySelector('#studio');
const params = new URLSearchParams(location.search);
let config;

function render(values = {}) {
  const lang = languageFor(config, params), t = copy[lang];
  document.documentElement.lang = lang;
  document.title = `${t.makerLabel} | Wedding Passport`;
  const events = selectEvents(config.events, new URLSearchParams());
  const selected = values.events ?? events.map(e => e.id);
  const base = values.base ?? new URL('./', location.href).href;
  studio.innerHTML = `<header class="site-header"><a class="brand" href="./"><span class="monogram">${h(monogram(config, lang))}</span><span class="brand-caption">${h(t.makerLabel)}</span></a><nav aria-label="${lang === 'hi' ? 'नेविगेशन' : 'Navigation'}"><a class="nav-link" href="./">${h(t.back)}</a><div class="language-switch" role="group" aria-label="Language / भाषा"><button type="button" data-lang="en" aria-pressed="${lang === 'en'}" lang="en">EN</button><button type="button" data-lang="hi" aria-pressed="${lang === 'hi'}" lang="hi">हिंदी</button></div></nav></header>
    <main class="studio-main"><div class="studio-heading"><p class="eyebrow">${h(t.makerLabel)}</p><h1>${h(t.makerTitle)}</h1><p>${h(t.makerIntro)}</p></div>
      <form id="invite-form" class="studio-form">
        <div class="form-field"><label for="guest">${h(t.guestLabel)}</label><input id="guest" name="guest" type="text" maxlength="120" value="${h(values.guest ?? '')}" placeholder="${h(t.guestPlaceholder)}" aria-describedby="guest-hint" autocomplete="off"><p id="guest-hint" class="form-hint">${h(t.guestHint)}</p></div>
        <fieldset><legend>${h(t.chooseEvents)}</legend><div class="event-choices">${events.map(event => `<label class="event-choice"><input type="checkbox" name="events" value="${h(event.id)}" ${selected.includes(event.id) ? 'checked' : ''}><span>${h(localized(event.title, lang))}</span></label>`).join('')}</div><p id="event-error" class="form-feedback" role="status"></p></fieldset>
        <div class="form-field"><label for="invite-language">${h(t.languageLabel)}</label><select id="invite-language" name="lang"><option value="en" ${(values.lang ?? lang) === 'en' ? 'selected' : ''}>English</option><option value="hi" ${(values.lang ?? lang) === 'hi' ? 'selected' : ''}>हिंदी</option></select></div>
        <div class="form-field"><label for="base-url">${h(t.baseLabel)}</label><input id="base-url" name="base" type="url" required value="${h(base)}" aria-describedby="base-hint"><p id="base-hint" class="form-hint">${h(t.baseHint)}</p></div>
        <button type="submit" class="button button-dark">${h(t.generate)}</button>
      </form>
      <section id="link-result" class="link-result" hidden aria-labelledby="result-title"><h2 id="result-title">${h(t.result)}</h2><div class="form-field"><label for="generated-link">${h(t.linkLabel)}</label><textarea id="generated-link" readonly></textarea></div><p class="local-note" id="local-note" hidden>${h(t.localNote)}</p><div class="result-actions"><button id="copy-link" class="button button-dark" type="button">${h(t.copyLink)}</button><a id="preview-link" class="button button-outline" target="_blank" rel="noopener noreferrer">${h(t.preview)}</a></div><p id="copy-status" class="form-feedback" role="status"></p></section>
      <p class="studio-note">${h(t.noStorage)}</p>
    </main>`;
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
  const url = buildInviteUrl(base.href, { guest: form.get('guest'), eventIds, lang: form.get('lang') });
  const result = document.querySelector('#link-result');
  document.querySelector('#generated-link').value = url;
  document.querySelector('#preview-link').href = url;
  document.querySelector('#local-note').hidden = !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname);
  document.querySelector('#copy-status').textContent = '';
  result.hidden = false;
  document.querySelector('#generated-link').focus({ preventScroll: true });
  result.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'nearest' });
});

studio.addEventListener('input', event => {
  if (event.target.id === 'base-url') event.target.setCustomValidity('');
  if (event.target.name === 'events') document.querySelector('#event-error').textContent = '';
});

studio.addEventListener('click', async event => {
  const target = event.target.closest('button');
  if (!target || !config) return;
  if (target.dataset.lang) {
    const form = new FormData(document.querySelector('#invite-form'));
    params.set('lang', target.dataset.lang);
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(null, '', url);
    render({ guest: form.get('guest'), events: form.getAll('events'), lang: form.get('lang'), base: form.get('base') });
    document.querySelector(`[data-lang="${target.dataset.lang}"]`)?.focus({ preventScroll: true });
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
