import { localized, safeUrl, makeCalendar, selectEvents, validateConfig, countdownFrom } from './core.js';
import { renderInvitation, languageFor, copy, countdownSummary } from './view.js';
import { enhanceMotion } from './motion.js';

const app = document.querySelector('#app');
const params = new URLSearchParams(location.search);
let config, audio, shortcutObserver, countdownTimer;

function render() {
  stopCountdown();
  const lang = languageFor(config, params);
  document.documentElement.lang = lang;
  document.title = `${localized(config.couple?.partner1, lang)} & ${localized(config.couple?.partner2, lang)} | ${lang === 'hi' ? 'विवाह निमंत्रण' : 'Wedding Passport'}`;
  app.innerHTML = renderInvitation(config, params);
  const image = app.querySelector('.wedding-art');
  image?.addEventListener('error', () => {
    // Optional imagery must never obscure the invitation or its event details.
    const fallback = document.createElement('div');
    fallback.className = 'art-fallback';
    fallback.textContent = `${localized(config.couple?.partner1, lang)} & ${localized(config.couple?.partner2, lang)}`;
    image.replaceWith(fallback);
    console.warn('Wedding Passport: illustration could not load; check media.illustrationUrl.');
  }, { once: true });
  updateMusicButton();
  watchDetailsShortcut();
  enhanceMotion(app, config, params);
  startCountdown(lang);
}

function stopCountdown() {
  clearInterval(countdownTimer);
  countdownTimer = undefined;
}

// Updates only the numbers each second; a card flips to live or disappears in place, so nothing re-renders.
function startCountdown(lang) {
  const cards = [...app.querySelectorAll('[data-countdown]')];
  if (!cards.length) return;
  const tick = () => {
    let active = false;
    for (const card of cards) {
      if (card.hidden) continue;
      const { state, parts } = countdownFrom(Date.parse(card.dataset.countdownTarget), Date.parse(card.dataset.countdownEnd), Date.now());
      if (state === 'past') { card.hidden = true; continue; }
      active = true;
      if (state === 'live') {
        if (card.dataset.state !== 'live') {
          card.dataset.state = 'live';
          card.querySelector('.countdown-units').hidden = true;
          card.querySelector('.countdown-live').hidden = false;
          card.querySelector('[data-countdown-summary]').textContent = copy[lang].countdownLive;
        }
        continue;
      }
      for (const [unit, value] of Object.entries(parts)) {
        const text = unit === 'days' ? String(value) : String(value).padStart(2, '0');
        const element = card.querySelector(`[data-unit="${unit}"]`);
        if (element.textContent !== text) element.textContent = text;
      }
      const summary = card.querySelector('[data-countdown-summary]'), label = countdownSummary(parts, lang);
      if (summary.textContent !== label) summary.textContent = label;
    }
    if (!cards.some(card => !card.hidden)) app.querySelector('#countdown')?.setAttribute('hidden', '');
    if (!active) stopCountdown();
  };
  tick();
  countdownTimer = setInterval(tick, 1000);
}

// The other language changes text heights; remember the card or section the guest is reading so it stays put.
function readingAnchor() {
  const line = app.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
  const focus = line + (innerHeight - line) / 3; // Roughly where the eye rests while reading.
  const anchor = [...app.querySelectorAll('article[id]'), ...app.querySelectorAll('section[id]')].find(element => {
    const box = element.getBoundingClientRect();
    return box.top <= focus && box.bottom > focus;
  });
  return anchor && { id: anchor.id, top: anchor.getBoundingClientRect().top };
}

// The mobile "event details" shortcut only helps before the guest reaches the details; afterwards it covers them.
function watchDetailsShortcut() {
  shortcutObserver?.disconnect();
  const events = app.querySelector('#events');
  if (!events || typeof IntersectionObserver !== 'function') return;
  shortcutObserver = new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('details-reached', entry.isIntersecting || entry.boundingClientRect.top < 0);
  });
  shortcutObserver.observe(events);
}

function updateMusicButton() {
  const button = app.querySelector('[data-music]');
  if (!button) return;
  const playing = Boolean(audio && !audio.paused);
  // The accessible name is the visible text, which flips between play and pause.
  button.querySelector('span').textContent = copy[languageFor(config, params)][playing ? 'musicPause' : 'musicPlay'];
}

app.addEventListener('click', async event => {
  const target = event.target.closest('button, a');
  if (!target || !config) return;
  if (target.dataset.lang) {
    params.set('l', target.dataset.lang);
    params.delete('lang');
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(null, '', url);
    const anchor = readingAnchor();
    render();
    const reading = anchor && document.getElementById(anchor.id);
    if (reading) window.scrollBy({ top: reading.getBoundingClientRect().top - anchor.top, behavior: 'instant' });
    app.querySelector(`[data-lang="${target.dataset.lang}"]`)?.focus({ preventScroll: true });
  }
  if (target.hasAttribute('data-open')) document.body.classList.add('passport-open');
  if (target.dataset.calendar) {
    const selected = selectEvents(config.events, params).find(item => item.id === target.dataset.calendar);
    if (!selected) return;
    const content = makeCalendar(selected, config, languageFor(config, params));
    if (!content) return;
    const url = URL.createObjectURL(new Blob([content], { type: 'text/calendar;charset=utf-8' }));
    const download = document.createElement('a');
    download.href = url;
    download.download = `${selected.id}.ics`;
    download.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  if (target.hasAttribute('data-music')) {
    if (!audio) {
      audio = new Audio(safeUrl(config.media?.soundtrackUrl, 'media'));
      audio.preload = 'none';
      audio.loop = true;
      audio.addEventListener('pause', updateMusicButton);
      audio.addEventListener('play', updateMusicButton);
    }
    if (audio.paused) {
      try { await audio.play(); }
      catch {
        document.querySelector('#feedback').textContent = languageFor(config, params) === 'hi' ? 'संगीत उपलब्ध नहीं है।' : 'The soundtrack is unavailable.';
        console.warn('Wedding Passport: soundtrack could not play; check media.soundtrackUrl.');
      }
    } else audio.pause();
    updateMusicButton();
  }
});

try {
  ({ weddingConfig: config } = await import('./wedding.config.js'));
  const issues = validateConfig(config);
  if (issues.length) console.warn('Wedding Passport configuration:\n' + issues.join('\n'));
  if (!config || typeof config !== 'object') throw new Error('weddingConfig is missing.');
  render();
  document.documentElement.dataset.ready = '1';
} catch (error) {
  console.error('Wedding Passport: check dist/wedding.config.js.', error);
  app.innerHTML = '';
  const message = document.createElement('p');
  message.className = 'loading-message';
  message.setAttribute('role', 'alert');
  message.textContent = `${copy.en.error} / ${copy.hi.error}`;
  app.append(message);
  document.documentElement.dataset.ready = '1';
}
