import { escapeHtml as h, localized, formatEventDate, selectEvents, safeUrl, whatsappUrl, countdownItems, guestFromParams, languageFromParams } from './core.js';

export const copy = {
  en: {
    brand: 'A passport to forever', invitation: 'The invitation', celebrations: 'The celebrations',
    welcome: 'Dear', generic: 'family & friends',
    date: 'DATE & TIME', venue: 'THE VENUE', dress: 'DRESS CODE', soon: 'Details coming soon', timeSoon: 'Time to be confirmed',
    addressSoon: 'The address will be shared here soon.', directions: 'Get directions', calendar: 'Add to calendar',
    reply: 'Reply on WhatsApp', map: 'View venue map', mapTitle: 'Venue map', stamp: 'WITH LOVE',
    footer: 'Our greatest adventure begins with you.',
    invalidTitle: 'Invitation unavailable', viewWedding: 'View wedding', viewReception: 'View reception',
    shortDirections: 'Directions', directionsFor: 'Directions for {event}',
    artAlt: 'Illustrated couple beneath a floral mandap',
    invalid: 'This invitation link doesn’t match an event. Please ask the hosts for a fresh link.',
    musicPlay: 'Play music', musicPause: 'Pause music', skip: 'Skip to event details',
    openingTitle: 'Your invitation awaits',
    openingFor: 'Especially for', openingCover: 'PASSPORT', openingEdition: 'TO A BEAUTIFUL CELEBRATION',
    openingSkip: 'Skip animation',
    countdownLabel: 'Countdown', countdownToDate: 'Countdown to the date', countdownToStart: 'Countdown to the celebration',
    countdownToday: 'Today', countdownLive: 'The celebration has begun',
    countdownUnits: { days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds' },
    error: 'We couldn’t load the invitation. Please contact the hosts or try refreshing.',
  },
  hi: {
    brand: 'हमेशा के साथ का पासपोर्ट', invitation: 'निमंत्रण', celebrations: 'समारोह',
    welcome: 'प्रिय', generic: 'परिवार और मित्रों',
    date: 'तिथि और समय', venue: 'समारोह स्थल', dress: 'परिधान', soon: 'विवरण जल्द साझा करेंगे', timeSoon: 'समय जल्द साझा करेंगे',
    addressSoon: 'पूरा पता जल्द यहाँ साझा किया जाएगा।', directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें',
    reply: 'WhatsApp पर उत्तर दें', map: 'स्थल का मानचित्र देखें', mapTitle: 'समारोह स्थल का मानचित्र', stamp: 'सप्रेम',
    footer: 'आपके साथ शुरू होगा हमारा सबसे खूबसूरत सफ़र।',
    invalidTitle: 'निमंत्रण उपलब्ध नहीं है', viewWedding: 'विवाह का विवरण', viewReception: 'स्वागत का विवरण',
    shortDirections: 'रास्ता', directionsFor: '{event} का रास्ता',
    artAlt: 'फूलों से सजे मंडप के नीचे नवविवाहित जोड़े का चित्रण',
    invalid: 'यह निमंत्रण लिंक किसी समारोह से मेल नहीं खाता। कृपया मेज़बान से नया लिंक माँगें।',
    musicPlay: 'संगीत चलाएं', musicPause: 'संगीत रोकें', skip: 'समारोह का विवरण देखें',
    openingTitle: 'आपका निमंत्रण तैयार है',
    openingFor: 'खास आपके लिए', openingCover: 'पासपोर्ट', openingEdition: 'एक खूबसूरत समारोह के नाम',
    openingSkip: 'एनिमेशन छोड़ें',
    countdownLabel: 'उलटी गिनती', countdownToDate: 'समारोह की तारीख तक', countdownToStart: 'समारोह शुरू होने तक',
    countdownToday: 'आज', countdownLive: 'समारोह शुरू हो चुका है',
    countdownUnits: { days: 'दिन', hours: 'घंटे', minutes: 'मिनट', seconds: 'सेकंड' },
    error: 'निमंत्रण लोड नहीं हो सका। कृपया मेज़बान से संपर्क करें या पेज रीफ़्रेश करें।',
  },
};

export function languageFor(config, params) {
  return languageFromParams(params, config.defaultLanguage);
}

export function icon(type) {
  const paths = {
    pin: '<path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    music: '<path d="M9 18V5l12-2v13M9 8l12-2"/><ellipse cx="6" cy="18" rx="3" ry="3"/><ellipse cx="18" cy="16" rx="3" ry="3"/>',
  };
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type] || paths.heart}</svg>`;
}

export function monogram(config, lang) {
  return [config.couple?.partner1, config.couple?.partner2].map(name => Array.from(localized(name, lang))[0] || '').join(' & ');
}

export function renderOpening(config, params) {
  const lang = languageFor(config, params), t = copy[lang];
  const guest = guestFromParams(params);
  const first = localized(config.couple?.partner1, lang), second = localized(config.couple?.partner2, lang);
  const names = `<p class="opening-paper-names">${h(first)} <em>${lang === 'hi' ? 'और' : '&amp;'}</em> ${h(second)}</p>`;
  const image = safeUrl(config.media?.illustrationUrl, 'media');
  const message = localized(config.invitation?.message, lang);
  const celebrations = selectEvents(config.events, params).map(event => {
    const title = localized(event.title, lang);
    const date = formatEventDate(event.startAt, config.timeZone, lang)?.date;
    const city = localized(event.venue?.city, lang);
    return `<li><strong>${h(title)}</strong><span>${h(date || t.soon)}${city ? ` <span class="opening-paper-city">${h(city)}</span>` : ''}</span></li>`;
  });
  return `<button class="opening-skip" type="button" data-skip-intro autofocus>${h(t.openingSkip)}</button>
    <div class="opening-content">
      <div class="opening-heading">
        <h2 id="opening-title" class="opening-title">${h(t.openingTitle)}</h2>
        ${guest ? `<p id="opening-description" class="opening-dedication">${h(t.openingFor)} <span>${h(guest)}</span></p>` : ''}
      </div>
      <div class="opening-stage" aria-hidden="true">
        <div class="opening-book">
          <div class="opening-paper">
            ${image ? `<img class="opening-paper-art" src="${h(image)}" alt="" width="1536" height="1024">` : ''}
            <div class="opening-paper-content">
              ${names}
              <ul class="opening-paper-events">${celebrations.join('')}</ul>
              ${message ? `<p class="opening-paper-message">${h(message)}</p>` : ''}
            </div>
          </div>
          <div class="opening-cover">
            <div class="opening-cover-front"><span class="opening-cover-label">${h(t.openingCover)}</span><span class="opening-cover-monogram">${h(monogram(config, lang))}</span><span class="opening-cover-star">✦</span><span class="opening-cover-edition">${h(t.openingEdition)}</span></div>
            <div class="opening-cover-back"><div class="opening-lining-content">${names}</div></div>
          </div>
        </div>
      </div>
    </div>`;
}

function mapLink(url, label, className, accessibleLabel = '') {
  return url ? `<a class="${className}" href="${h(url)}" target="_blank" rel="noopener noreferrer"${accessibleLabel ? ` aria-label="${h(accessibleLabel)}"` : ''}>${icon('pin')}${h(label)}</a>` : '';
}

function dateDetail(date, t) {
  return date.time ? `${h(date.time)} <span class="timezone">${h(date.zone)}</span>` : h(t.timeSoon);
}

function eventCard(event, config, lang, guest, countdown, single) {
  const t = copy[lang], venue = event.venue || {};
  const date = formatEventDate(event.startAt, config.timeZone, lang);
  const mapUrl = safeUrl(venue.mapsUrl), embed = safeUrl(venue.mapsEmbedUrl, 'embed');
  const reply = whatsappUrl(event, config, lang, guest);
  const wedding = event.id === 'wedding';
  const title = localized(event.title, lang);
  const dress = localized(event.dressCode, lang);
  const heading = single ? 'h2' : 'h3';
  return `<article class="event-card ${wedding ? 'ceremony-card' : 'reception-card'}" id="${h(event.id)}" aria-labelledby="${h(event.id)}-title" tabindex="-1">
    <div class="card-details">
      <div class="card-details-content">
        <div class="card-heading"><div class="event-symbol">${icon(wedding ? 'heart' : 'music')}</div><${heading} id="${h(event.id)}-title">${h(title)}</${heading}></div>
        <div class="ticket-divider" aria-hidden="true"></div>
        <div class="event-information">
          <div class="information-row">${icon('calendar')}<div><p class="field-label">${h(t.date)}</p><p class="field-value">${date ? h(date.date) : h(t.soon)}</p>${date ? `<p class="field-detail">${dateDetail(date, t)}</p>` : ''}</div></div>
          <div class="information-row">${icon('pin')}<div><p class="field-label">${h(t.venue)}</p><p class="field-value">${h(localized(venue.name, lang) || t.soon)}</p><p class="field-detail">${h(localized(venue.address, lang) || localized(venue.city, lang) || t.addressSoon)}</p></div></div>
          ${dress ? `<div class="dress-code"><span class="field-label">${h(t.dress)}</span><span>${h(dress)}</span></div>` : ''}
        </div>
      </div>
    </div>
    ${mapUrl || date?.time || reply ? `<div class="event-actions">
      ${mapUrl || date?.time ? `<div class="event-buttons">
        ${mapLink(mapUrl, t.directions, 'button button-dark')}
        ${date?.time ? `<button class="button button-outline" type="button" data-calendar="${h(event.id)}">${icon('calendar')}${h(t.calendar)}</button>` : ''}
      </div>` : ''}
      ${reply ? `<a class="reply-link" href="${h(reply)}" target="_blank" rel="noopener noreferrer">${h(t.reply)}</a>` : ''}
    </div>` : ''}
    ${countdown ? renderCountdown(countdown, title, lang) : ''}
    ${embed ? `<details class="venue-map"><summary>${h(t.map)}</summary><iframe class="map-frame" src="${h(embed)}" title="${h(title + ' · ' + t.mapTitle)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></details>` : ''}
    <div class="ticket-bottom" aria-hidden="true"><span>✦</span><span>${h(t.stamp)}</span><span>✦</span></div>
  </article>`;
}

export function countdownStatus(state, lang) {
  const t = copy[lang];
  if (state === 'today') return t.countdownToday + ' · ' + t.timeSoon;
  return state === 'live' ? t.countdownLive : '';
}

export const countdownNumber = (unit, value) => String(value).padStart(unit === 'days' ? 1 : 2, '0');

function renderCountdown({ state, precision, parts, target, end }, title, lang) {
  const t = copy[lang];
  const upcoming = state === 'upcoming';
  return `<div class="event-countdown" role="timer" aria-label="${h(`${title} · ${t.countdownLabel}`)}" data-countdown data-target="${h(target.getTime())}" data-end="${h(end.getTime())}" data-precision="${h(precision)}">
    <div class="countdown-running"${upcoming ? '' : ' hidden'}>
      <p class="countdown-heading">${h(precision === 'day' ? t.countdownToDate : t.countdownToStart)}</p>
      <div class="countdown-units">${Object.entries(parts).map(([unit, value]) => `<div class="countdown-unit"><span class="countdown-value" data-unit="${h(unit)}">${h(countdownNumber(unit, value))}</span> <span class="countdown-label">${h(t.countdownUnits[unit])}</span></div>`).join('')}</div>
    </div>
    <p class="countdown-status"${upcoming ? ' hidden' : ''}>${h(countdownStatus(state, lang))}</p>
  </div>`;
}

function renderSelectedEvent(event, config, lang) {
  const t = copy[lang];
  const date = formatEventDate(event.startAt, config.timeZone, lang);
  const place = localized(event.venue?.city, lang), venue = localized(event.venue?.name, lang);
  return `<div class="hero-plan">
    <div class="hero-event-meta">
      <h1 id="invitation-heading" class="hero-event-title" tabindex="-1">${h(localized(event.title, lang))}</h1>
      <p class="hero-event-date">${h(date?.date || t.soon)}${place ? ` <span aria-hidden="true">·</span> ${h(place)}` : ''}</p>
    </div>
    <div class="hero-event-details">
      ${venue ? `<p class="hero-venue">${h(venue)}</p>` : ''}
      ${date ? `<p class="hero-time">${dateDetail(date, t)}</p>` : ''}
      <div class="hero-actions"><a class="button button-gold" href="#${h(event.id)}">${h(event.id === 'wedding' ? t.viewWedding : t.viewReception)}</a>${mapLink(safeUrl(event.venue?.mapsUrl), t.directions, 'button hero-directions')}</div>
    </div>
  </div>`;
}

function renderSchedule(events, config, lang) {
  const t = copy[lang];
  return `<ul class="hero-plan hero-schedule" aria-label="${h(t.celebrations)}">${events.map(event => {
    const short = formatEventDate(event.startAt, config.timeZone, lang, { short: true });
    const title = localized(event.title, lang);
    const venue = [localized(event.venue?.name, lang), localized(event.venue?.city, lang)].filter(Boolean).join(' · ');
    return `<li class="schedule-row">
      <a class="schedule-event" href="#${h(event.id)}">
        <span class="schedule-title">${short ? `<span class="schedule-date">${h(short.date)}</span><span class="schedule-dot" aria-hidden="true">·</span>` : ''}<span>${h(title)}</span><span class="schedule-arrow" aria-hidden="true">↗</span></span>
        ${venue ? `<span class="schedule-venue">${h(venue)}</span>` : ''}
      </a>
      ${mapLink(safeUrl(event.venue?.mapsUrl), t.shortDirections, 'button hero-directions', t.directionsFor.replace('{event}', title))}
    </li>`;
  }).join('')}</ul>`;
}

export function renderInvitation(config, params, now = new Date()) {
  const lang = languageFor(config, params), t = copy[lang];
  const guest = guestFromParams(params);
  const partner1 = localized(config.couple?.partner1, lang), partner2 = localized(config.couple?.partner2, lang);
  const events = selectEvents(config.events, params);
  if (!events.length) {
    const other = lang === 'hi' ? 'en' : 'hi';
    return `<main class="invalid-invitation" aria-labelledby="invalid-title">
      <div class="monogram" aria-hidden="true">${h(monogram(config, lang))}</div>
      <h1 id="invalid-title">${h(t.invalidTitle)}</h1>
      <p>${h(t.invalid)}</p>
      <p lang="${other}">${h(copy[other].invalid)}</p>
    </main>`;
  }
  const single = events.length === 1;
  const image = safeUrl(config.media?.illustrationUrl, 'media');
  const soundtrack = safeUrl(config.media?.soundtrackUrl, 'media');
  const hosts = localized(config.invitation?.hosts, lang);
  const message = localized(config.invitation?.message, lang);
  const countdowns = countdownItems(config, params, now);
  const names = `<span>${h(partner1)}</span><span class="ampersand">&amp;</span><span>${h(partner2)}</span>`;
  return `<a class="skip-link" href="#events">${h(t.skip)}</a>
  <header class="site-header"><a class="brand" href="#invitation" aria-label="${h(partner1 + ' & ' + partner2)}"><span class="monogram">${h(monogram(config, lang))}</span><span class="brand-caption">${h(t.brand)}</span></a>
    <nav aria-label="${lang === 'hi' ? 'मुख्य नेविगेशन' : 'Main navigation'}"><a class="nav-link" href="#invitation">${h(t.invitation)}</a><a class="nav-link" href="#events">${h(t.celebrations)}</a><div class="language-switch" role="group" aria-label="Language / भाषा"><button type="button" data-lang="en" aria-pressed="${lang === 'en'}" lang="en">EN</button><button type="button" data-lang="hi" aria-pressed="${lang === 'hi'}" lang="hi">हिंदी</button></div></nav>
  </header>
  <main>
    <section class="hero ${single ? 'hero-single' : 'hero-multiple'}" id="invitation" aria-labelledby="invitation-heading" tabindex="-1">
      <div class="hero-content">
        <p class="guest-greeting">${h(t.welcome)} <span>${h(guest || t.generic)}</span>,</p>
        ${single ? `<p class="hero-names">${names}</p>` : `<h1 class="hero-names" id="invitation-heading" tabindex="-1">${names}</h1>`}
        ${message ? `<p class="invitation-message">${h(message)}</p>` : ''}
        ${hosts ? `<p class="hosts">${h(hosts)}</p>` : ''}
      </div>
      <div class="hero-visual"><div class="art-frame">${image ? `<img class="wedding-art" src="${h(image)}" alt="${h(t.artAlt)}" width="1536" height="1024" fetchpriority="high">` : `<div class="art-fallback" aria-hidden="true">${h(monogram(config, lang))}<span>✦</span></div>`}</div></div>
      ${single ? renderSelectedEvent(events[0], config, lang) : renderSchedule(events, config, lang)}
    </section>
    <section class="events-section" id="events" ${single ? `aria-label="${h(localized(events[0].title, lang))}"` : 'aria-labelledby="events-heading"'} tabindex="-1">
      ${single ? '' : `<div class="section-heading"><h2 id="events-heading">${h(t.celebrations)}</h2></div>`}
      <div class="events-grid ${single ? 'single-event' : ''}">${events.map(event => eventCard(event, config, lang, guest, countdowns.find(item => item.event === event), single)).join('')}</div>
    </section>
  </main>
  <footer class="site-footer"><div class="footer-mark" aria-hidden="true">✦</div><p class="footer-names">${h(partner1)} <em>&amp;</em> ${h(partner2)}</p><p>${h(t.footer)}</p></footer>
  ${soundtrack ? `<button class="music-control" type="button" data-music>${icon('music')}<span>${h(t.musicPlay)}</span></button>` : ''}
  <p id="feedback" class="sr-only" role="status" aria-live="polite"></p>`;
}
