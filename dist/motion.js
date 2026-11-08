import { renderOpening } from './view.js';

const INTRO_SEEN_KEY = 'wedding-passport:intro-seen';
export const VEIL_ANIMATION = 'opening-veil-out';
let introAttempted = false;
let revealObserver;

export function shouldPlayIntro(config, { reducedMotion = false, seen = false, hash = '' } = {}) {
  const settings = config.animations || {};
  return settings.enabled !== false && settings.intro !== false && !reducedMotion && !hash && !(seen && settings.introOncePerSession !== false);
}

function revealPage(root) {
  document.body.classList.add('motion-ready');
  if (typeof IntersectionObserver !== 'function') return;
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach((entry, index) => {
      if (!entry.isIntersecting) return;
      entry.target.style.setProperty('--reveal-delay', `${Math.min(index, 2) * 100}ms`);
      entry.target.classList.add('is-revealed');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  root.querySelectorAll('.section-heading, .event-card, .site-footer').forEach(element => {
    element.classList.add('reveal-pending');
    revealObserver.observe(element);
  });
}

// Playback waits for fonts so glyphs never swap mid-arrival; completion follows the veil animation itself,
// and the timer only guards against animation events that never arrive.
export function syncOpening(dialog, { ready, readyTimeout = 600, fallback = 4400, onPlay, onReveal, onDone }) {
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

// Long names (especially in Devanagari) can outgrow the small passport page; measure once fonts have loaded.
export function fitOpeningPaper(content, names, message, minSize = 12) {
  if (!content || !names) return;
  const overflowing = () => content.scrollHeight > content.clientHeight + 1;
  let size = parseFloat(names.style.fontSize || getComputedStyle(names).fontSize);
  while (overflowing() && size > minSize) {
    size = Math.max(minSize, size - 2);
    names.style.fontSize = `${size}px`;
  }
  if (overflowing() && message) message.hidden = true;
}

function showOpening(root, config, params, media) {
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') { revealPage(root); return; }
  dialog.className = 'opening-dialog is-waiting';
  dialog.setAttribute('aria-labelledby', 'opening-title');
  dialog.setAttribute('aria-describedby', 'opening-description');
  dialog.innerHTML = renderOpening(config, params);
  let finished = false;
  let stopSync = () => {};
  const previousFocus = document.activeElement;
  const finish = (returnFocus = false) => {
    if (finished) return;
    finished = true;
    stopSync();
    media.removeEventListener('change', onPreferenceChange);
    document.body.classList.remove('intro-active');
    if (dialog.open) dialog.close();
    dialog.remove();
    try { sessionStorage.setItem(INTRO_SEEN_KEY, '1'); } catch { /* Private browsing can disable storage. */ }
    // Return keyboard focus to the invitation after Skip or Escape.
    if (returnFocus && previousFocus === document.body) root.querySelector('[data-open]')?.focus({ preventScroll: true });
    if (media.matches) {
      document.documentElement.classList.add('motion-off');
      document.body.classList.remove('motion-enabled', 'motion-ready');
    } else revealPage(root);
  };
  const onPreferenceChange = () => { if (media.matches) finish(); };
  dialog.querySelector('[data-skip-intro]').addEventListener('click', () => finish(true));
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(true); });
  dialog.addEventListener('close', () => finish());
  media.addEventListener('change', onPreferenceChange);
  document.body.append(dialog);
  document.body.classList.add('intro-active');
  try {
    dialog.showModal(); // Native modal behavior keeps keyboard focus inside Skip.
    stopSync = syncOpening(dialog, {
      ready: document.fonts?.ready,
      onPlay: () => {
        fitOpeningPaper(dialog.querySelector('.opening-paper-content'), dialog.querySelector('.opening-paper-names'), dialog.querySelector('.opening-paper-message'));
        dialog.classList.remove('is-waiting');
      },
      // Start the page's entrance under the fading veil so the handoff is a single crossfade.
      onReveal: () => document.body.classList.add('motion-ready'),
      onDone: () => finish(),
    });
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
  if (!enabled || !firstRender) { document.body.classList.remove('motion-ready'); return; }
  let seen = false;
  try { seen = sessionStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch { /* Keep storage optional. */ }
  if (shouldPlayIntro(config, { reducedMotion: media.matches, seen, hash: location.hash })) {
    showOpening(root, config, params, media);
  } else revealPage(root);
}
