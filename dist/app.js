import { localized, safeUrl, makeCalendar, selectEvents, validateConfig, countdownFrom } from './core.js';
import { renderInvitation, languageFor, copy, countdownNumber, countdownStatus } from './view.js';
import { enhanceMotion } from './motion.js';

const app = document.querySelector('#app');
let params = new URLSearchParams(location.search);
let config, audio, countdownTimer, cardDetailsObserver;

function render() {
  stopCountdown();
  cardDetailsObserver?.disconnect();
  const lang = languageFor(config, params);
  document.documentElement.lang = lang;
  document.title = `${localized(config.couple?.partner1, lang)} & ${localized(config.couple?.partner2, lang)} | ${lang === 'hi' ? 'विवाह निमंत्रण' : 'Wedding Passport'}`;
  app.innerHTML = renderInvitation(config, params);
  alignEventActions();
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
  enhanceMotion(app, config, params);
  startCountdown(lang);
}

function stopCountdown() {
  clearInterval(countdownTimer);
  countdownTimer = undefined;
}

// Align the actions using only the details above them, so each map can expand independently.
function alignEventActions() {
  const grid = app.querySelector('.events-grid');
  const details = grid?.querySelectorAll('.card-details-content');
  if (!details || details.length < 2 || typeof ResizeObserver !== 'function') return;
  const update = () => {
    const height = Math.max(...Array.from(details, element => element.getBoundingClientRect().height));
    grid.style.setProperty('--card-details-height', `${height}px`);
  };
  cardDetailsObserver = new ResizeObserver(update);
  details.forEach(element => cardDetailsObserver.observe(element));
  update();
}

function startCountdown(lang) {
  const timers = Array.from(app.querySelectorAll('[data-countdown]'), element => ({
    element,
    target: Number(element.dataset.target),
    end: Number(element.dataset.end),
    precision: element.dataset.precision,
    running: element.querySelector('.countdown-running'),
    status: element.querySelector('.countdown-status'),
    units: element.querySelectorAll('[data-unit]'),
  }));
  if (!timers.length) return;
  const tick = () => {
    const now = Date.now();
    for (const { element, target, end, precision, running, status, units } of timers) {
      if (element.hidden) continue;
      const { state, parts } = countdownFrom(target, end, now, precision);
      if (state === 'past') {
        element.hidden = true;
      } else if (state === 'upcoming') {
        running.hidden = false;
        status.hidden = true;
        for (const unit of units) {
          const key = unit.dataset.unit;
          const text = countdownNumber(key, parts[key]);
          if (unit.textContent !== text) unit.textContent = text;
        }
      } else {
        running.hidden = true;
        status.hidden = false;
        const text = countdownStatus(state, lang);
        if (status.textContent !== text) status.textContent = text;
      }
    }
    if (timers.every(timer => timer.element.hidden)) stopCountdown();
  };
  countdownTimer = setInterval(tick, 1000);
  tick();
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

// The URL fragment may have been processed before the asynchronous config added its target.
function restoreInitialFragment() {
  let id;
  try { id = decodeURIComponent(location.hash.slice(1)); }
  catch { return; }
  const target = id && document.getElementById(id);
  if (!target || !app.contains(target) || !target.matches('main section, main article') || !target.getClientRects().length) return;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: 'start', behavior: 'instant' });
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

window.addEventListener('popstate', () => {
  params = new URLSearchParams(location.search);
  if (config && document.documentElement.lang !== languageFor(config, params)) render();
});

try {
  ({ weddingConfig: config } = await import('./wedding.config.js'));
  const issues = validateConfig(config);
  if (issues.length) console.warn('Wedding Passport configuration:\n' + issues.join('\n'));
  if (!config || typeof config !== 'object') throw new Error('weddingConfig is missing.');
  render();
  restoreInitialFragment();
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
