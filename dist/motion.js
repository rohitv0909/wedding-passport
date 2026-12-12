import { renderOpening } from './view.js';
import { selectEvents } from './core.js';

const INTRO_SEEN_KEY = 'wedding-passport:intro-seen';
export const VEIL_ANIMATION = 'opening-veil-out';
let introAttempted = false;
let revealObserver;

export function shouldPlayIntro(config, { reducedMotion = false, seen = false, hash = '', params = new URLSearchParams() } = {}) {
  const settings = config.animations || {};
  return settings.enabled !== false && settings.intro !== false && !reducedMotion && !hash &&
    !(seen && settings.introOncePerSession !== false) && selectEvents(config.events, params).length > 0;
}

function revealPage(root) {
  if (typeof IntersectionObserver !== 'function') return;
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  root.querySelectorAll('.section-heading, .event-card, .site-footer').forEach(element => {
    if (element.getBoundingClientRect().top > window.innerHeight) revealObserver.observe(element);
  });
}

// Playback gives requested fonts a brief chance to settle. Completion follows the veil animation itself,
// and the timer only guards against animation events that never arrive.
export function syncOpening(dialog, { ready, readyTimeout = 300, fallback = 2700, onPlay, onReveal, onDone }) {
  let stopped = false, playing = false, waitTimer, fallbackTimer;
  const stop = () => {
    stopped = true;
    clearTimeout(waitTimer);
    clearTimeout(fallbackTimer);
    dialog.removeEventListener('animationstart', onStart);
    dialog.removeEventListener('animationend', onEnd);
  };
  const done = () => { if (stopped) return; stop(); onDone(); };
  const onStart = event => { if (event.animationName === VEIL_ANIMATION && !stopped) onReveal(); };
  const onEnd = event => { if (event.animationName === VEIL_ANIMATION) done(); };
  const play = () => {
    if (stopped || playing) return;
    playing = true;
    clearTimeout(waitTimer);
    fallbackTimer = setTimeout(done, fallback);
    try { onPlay(); } catch { done(); } // A paused modal must never be left blocking the invitation.
  };
  dialog.addEventListener('animationstart', onStart);
  dialog.addEventListener('animationend', onEnd);
  waitTimer = setTimeout(play, readyTimeout);
  Promise.resolve(ready).then(play, play);
  return stop;
}

// Fit long names, including Devanagari, to the available space on the passport page.
export function fitOpeningPaper(content, names, message, minSize = 12) {
  if (!content || !names) return;
  const overflowing = () => content.scrollHeight > content.clientHeight + 1;
  let size = parseFloat(names.style.fontSize || getComputedStyle(names).fontSize);
  while (overflowing() && size > minSize) {
    size = Math.max(minSize, size - 2);
    names.style.fontSize = `${size}px`;
  }
  if (overflowing() && message) message.hidden = true;
  return !overflowing();
}

function showOpening(root, config, params, media) {
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') { revealPage(root); return; }
  dialog.className = 'opening-dialog is-waiting';
  if (typeof window.CSS?.registerProperty === 'function' && CSS.supports('translate', 'calc(cos(0deg) * 50%)')) {
    dialog.classList.add('opening-tracked-hinge');
  }
  dialog.setAttribute('aria-labelledby', 'opening-title');
  dialog.innerHTML = renderOpening(config, params);
  if (dialog.querySelector('#opening-description')) dialog.setAttribute('aria-describedby', 'opening-description');
  const content = dialog.querySelector('.opening-paper-content');
  const names = dialog.querySelector('.opening-paper-names');
  const message = dialog.querySelector('.opening-paper-message');
  const lining = dialog.querySelector('.opening-lining-content');
  const liningNames = lining.querySelector('.opening-paper-names');
  const fitPaper = () => {
    dialog.classList.remove('opening-split-content');
    names.style.fontSize = '';
    if (message) message.hidden = false;
    if (fitOpeningPaper(content, names, message)) return;
    dialog.classList.add('opening-split-content');
    liningNames.style.fontSize = '';
    fitOpeningPaper(lining, liningNames);
  };
  let finished = false;
  let revealed = false;
  let stopSync = () => {};
  const previousFocus = document.activeElement;
  const reveal = () => {
    if (revealed || media.matches || location.hash) return;
    revealed = true;
    revealPage(root);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    stopSync();
    window.removeEventListener('resize', fitPaper);
    document.fonts?.removeEventListener('loadingdone', fitPaper);
    media.removeEventListener('change', onPreferenceChange);
    document.body.classList.remove('intro-active');
    document.body.style.removeProperty('--opening-scrollbar');
    if (dialog.open) dialog.close();
    dialog.remove();
    try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* Private browsing can disable storage. */ }
    if (previousFocus === document.body) root.querySelector('.hero h1')?.focus({ preventScroll: true });
    if (media.matches) {
      document.documentElement.classList.add('motion-off');
      document.body.classList.remove('motion-enabled');
      revealObserver?.disconnect();
    } else reveal();
  };
  const onPreferenceChange = () => { if (media.matches) finish(); };
  dialog.querySelector('[data-skip-intro]').addEventListener('click', finish);
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  dialog.addEventListener('close', finish);
  media.addEventListener('change', onPreferenceChange);
  document.body.append(dialog);
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.setProperty('--opening-scrollbar', `${scrollbarWidth}px`);
  document.body.classList.add('intro-active');
  try {
    dialog.showModal(); // Native modal behavior keeps keyboard focus inside Skip.
    const ready = document.fonts?.ready;
    document.fonts?.addEventListener('loadingdone', fitPaper);
    stopSync = syncOpening(dialog, {
      ready,
      onPlay: () => {
        fitPaper();
        window.addEventListener('resize', fitPaper);
        dialog.classList.remove('is-waiting');
        if (getComputedStyle(dialog).animationName !== VEIL_ANIMATION) finish();
      },
      onReveal: reveal,
      onDone: finish,
    });
    ready?.then(() => { if (!finished) fitPaper(); }, () => {});
  } catch {
    // An unsupported/failed animation must never obstruct the real invitation.
    finish();
  }
}

export function enhanceMotion(root, config, params) {
  revealObserver?.disconnect();
  const firstRender = !introAttempted;
  introAttempted = true;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const enabled = config.animations?.enabled !== false && !media.matches;
  document.documentElement.classList.toggle('motion-off', !enabled);
  document.body.classList.toggle('motion-enabled', enabled);
  // Re-renders (language switch) replace text the guest is already reading; replaying the entrance would blank it.
  if (!enabled || !firstRender || location.hash) return;
  let seen = false;
  try { seen = sessionStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { /* Keep storage optional. */ }
  if (shouldPlayIntro(config, { reducedMotion: media.matches, seen, params })) {
    showOpening(root, config, params, media);
  } else revealPage(root);
}
