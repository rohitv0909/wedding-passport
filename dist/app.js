import { localized, safeUrl, makeCalendar, selectEvents, validateConfig } from './core.js';
import { renderInvitation, languageFor, copy } from './view.js';

const app = document.querySelector('#app');
const params = new URLSearchParams(location.search);
let config, audio;

function render() {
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
}

function updateMusicButton() {
  const button = app.querySelector('[data-music]');
  if (!button) return;
  const playing = Boolean(audio && !audio.paused);
  button.setAttribute('aria-pressed', String(playing));
  button.querySelector('span').textContent = copy[languageFor(config, params)][playing ? 'musicPause' : 'musicPlay'];
}

app.addEventListener('click', async event => {
  const target = event.target.closest('button, a');
  if (!target || !config) return;
  if (target.dataset.lang) {
    params.set('lang', target.dataset.lang);
    const url = new URL(location.href);
    url.search = params.toString();
    history.replaceState(null, '', url);
    render();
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
} catch (error) {
  console.error('Wedding Passport: check dist/wedding.config.js.', error);
  app.innerHTML = '';
  const message = document.createElement('p');
  message.className = 'loading-message';
  message.setAttribute('role', 'alert');
  message.textContent = `${copy.en.error} / ${copy.hi.error}`;
  app.append(message);
}
