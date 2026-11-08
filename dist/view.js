import { escapeHtml as h, localized, formatEventDate, selectEvents, safeUrl, whatsappUrl, countdownItems, guestFromParams, languageFromParams } from './core.js';

export const copy = {
  en: {
    brand: 'A passport to forever', invitation: 'The invitation', celebrations: 'The celebrations',
    edition: 'THE FOREVER EDITION', journey: 'Two hearts. One beautiful journey.', welcome: 'Dear', generic: 'family & friends',
    passport: 'Open your passport', details: 'View event details', invited: 'YOU’RE INVITED',
    note: 'Your presence is our favourite part of the celebration.', scroll: 'The next chapter awaits',
    chapter: 'OUR NEXT CHAPTER', section: 'A little ceremony.<br>A lot of forever.',
    sectionNote: 'Keep these moments close. We can’t wait to celebrate with you.',
    onlyOne: 'One beautiful celebration, with you.', weddingTag: 'THE BEGINNING', receptionTag: 'THE CELEBRATION',
    weddingNote: 'For the vows, the happy tears, and a lifetime of together.',
    receptionNote: 'For the warm wishes, the laughter, and a wonderful evening.',
    date: 'DATE & TIME', venue: 'THE VENUE', dress: 'DRESS CODE', soon: 'Details coming soon', timeSoon: 'Time to be confirmed',
    addressSoon: 'The address will be shared here soon.', directions: 'Get directions', calendar: 'Add to calendar',
    reply: 'Reply on WhatsApp', map: 'View venue map', mapTitle: 'Venue map', stamp: 'WITH LOVE',
    footer: 'Our greatest adventure begins with you.', footerSmall: 'Made for moments that matter.',
    invalid: 'This invitation link doesn’t match an event. Please ask the hosts for a fresh link.',
    musicPlay: 'Play music', musicPause: 'Pause music', skip: 'Skip to event details',
    openingTitle: 'Your invitation awaits', openingKicker: 'A BEAUTIFUL CHAPTER IS ABOUT TO BEGIN',
    openingFor: 'Especially for', openingCover: 'PASSPORT', openingEdition: 'TO A BEAUTIFUL CELEBRATION',
    openingSkip: 'Skip animation', openingHint: 'Some journeys are meant to be shared.',
    countdownEyebrow: 'COUNTING DOWN', countdownTitle: 'Until we celebrate together', countdownLabel: 'Countdown',
    unitDays: 'Days', unitHours: 'Hours', unitMinutes: 'Minutes', unitSeconds: 'Seconds',
    countdownLive: 'The celebrations have begun', countdownDay: '1 day to go', countdownDays: '{n} days to go', countdownSoon: 'Less than a day to go',
    error: 'We couldn’t load the invitation. Please contact the hosts or try refreshing.',
    makerTitle: 'A passport, just for them.', makerIntro: 'Choose a guest and their celebrations. Create a link you can send personally.',
    makerLabel: 'INVITATION STUDIO', guestLabel: 'Guest or family name', guestPlaceholder: 'e.g. The Sharma Family',
    guestHint: 'Optional. Leave blank for a general invitation. Hindi names work too.',
    chooseEvents: 'Which celebrations?', languageLabel: 'Invitation language', baseLabel: 'Website address',
    baseHint: 'Use the published website address when you’re ready to share outside this computer.',
    generate: 'Create invitation link', result: 'Their invitation is ready', linkLabel: 'Invitation link',
    copyLink: 'Copy link', copied: 'Copied', copyFailed: 'Select and copy the link above.', preview: 'Open invitation',
    selectError: 'Choose at least one celebration.', localNote: 'Local preview link — use your published website address before sending to guests.',
    noStorage: 'Names stay in the link. This page does not save a guest list.', back: 'View invitation',
    messageLabel: 'Invite message', messageHint: 'Edit freely. It changes again if you change the guest, celebrations, language, or address, unless you have edited it.',
    resetMessage: 'Reset message', copyMessage: 'Copy message', sendWhatsApp: 'Send on WhatsApp',
    phoneLabel: 'Guest’s WhatsApp number', phoneHint: 'Optional. Include the country code, e.g. 919876543210. Leave blank to choose the chat in WhatsApp.',
    phoneInvalid: 'That does not look like a phone number (7–15 digits with country code). WhatsApp will open without a number.',
    phoneCountry: 'Add the country code, e.g. +91', baseInvalid: 'Enter an http or https website address.',
    charCount: '{n} characters', messageReset: 'Message reset.',
  },
  hi: {
    brand: 'हमेशा के साथ का पासपोर्ट', invitation: 'निमंत्रण', celebrations: 'समारोह',
    edition: 'हमेशा के साथ का संस्करण', journey: 'दो दिल। एक खूबसूरत सफ़र।', welcome: 'प्रिय', generic: 'परिवार और मित्रों',
    passport: 'अपना पासपोर्ट खोलें', details: 'समारोह का विवरण देखें', invited: 'आप सादर आमंत्रित हैं',
    note: 'आपकी उपस्थिति हमारी खुशी को और बढ़ाएगी।', scroll: 'एक नया अध्याय आपका इंतज़ार कर रहा है',
    chapter: 'हमारा अगला अध्याय', section: 'शुभ विवाह।<br>जीवन भर का साथ।',
    sectionNote: 'इन खास पलों को हमारे साथ यादगार बनाएं। हम आपका इंतज़ार कर रहे हैं।',
    onlyOne: 'आपके साथ एक खूबसूरत समारोह।', weddingTag: 'नई शुरुआत', receptionTag: 'खुशियों का समारोह',
    weddingNote: 'वचनों, खुशियों और जीवन भर के साथ का उत्सव।',
    receptionNote: 'शुभकामनाओं, हँसी और एक यादगार शाम का उत्सव।',
    date: 'तिथि और समय', venue: 'समारोह स्थल', dress: 'परिधान', soon: 'विवरण जल्द साझा करेंगे', timeSoon: 'समय जल्द साझा करेंगे',
    addressSoon: 'पूरा पता जल्द यहाँ साझा किया जाएगा।', directions: 'रास्ता देखें', calendar: 'कैलेंडर में जोड़ें',
    reply: 'WhatsApp पर उत्तर दें', map: 'स्थल का मानचित्र देखें', mapTitle: 'समारोह स्थल का मानचित्र', stamp: 'सप्रेम',
    footer: 'आपके साथ शुरू होगा हमारा सबसे खूबसूरत सफ़र।', footerSmall: 'खास पलों के लिए, प्यार से।',
    invalid: 'यह निमंत्रण लिंक किसी समारोह से मेल नहीं खाता। कृपया मेज़बान से नया लिंक माँगें।',
    musicPlay: 'संगीत चलाएं', musicPause: 'संगीत रोकें', skip: 'समारोह का विवरण देखें',
    openingTitle: 'आपका निमंत्रण तैयार है', openingKicker: 'एक खूबसूरत अध्याय की शुरुआत',
    openingFor: 'खास आपके लिए', openingCover: 'पासपोर्ट', openingEdition: 'एक खूबसूरत समारोह के नाम',
    openingSkip: 'एनिमेशन छोड़ें', openingHint: 'कुछ सफ़र अपनों के साथ ही खूबसूरत होते हैं।',
    countdownEyebrow: 'उलटी गिनती', countdownTitle: 'साथ जश्न मनाने में बाकी समय', countdownLabel: 'उलटी गिनती',
    unitDays: 'दिन', unitHours: 'घंटे', unitMinutes: 'मिनट', unitSeconds: 'सेकंड',
    countdownLive: 'समारोह शुरू हो चुके हैं', countdownDay: 'अब 1 दिन बाकी', countdownDays: 'अब {n} दिन बाकी', countdownSoon: 'एक दिन से भी कम समय बाकी',
    error: 'निमंत्रण लोड नहीं हो सका। कृपया मेज़बान से संपर्क करें या पेज रीफ़्रेश करें।',
    makerTitle: 'उनके नाम, एक खास पासपोर्ट।', makerIntro: 'अतिथि और उनके समारोह चुनें। फिर एक व्यक्तिगत निमंत्रण लिंक बनाएं।',
    makerLabel: 'निमंत्रण स्टूडियो', guestLabel: 'अतिथि या परिवार का नाम', guestPlaceholder: 'जैसे: शर्मा परिवार',
    guestHint: 'वैकल्पिक। सामान्य निमंत्रण के लिए खाली छोड़ें। हिंदी नाम भी लिख सकते हैं।',
    chooseEvents: 'कौन से समारोह?', languageLabel: 'निमंत्रण की भाषा', baseLabel: 'वेबसाइट का पता',
    baseHint: 'अतिथियों को भेजने से पहले प्रकाशित वेबसाइट का पता लिखें।',
    generate: 'निमंत्रण लिंक बनाएं', result: 'उनका निमंत्रण तैयार है', linkLabel: 'निमंत्रण लिंक',
    copyLink: 'लिंक कॉपी करें', copied: 'कॉपी हो गया', copyFailed: 'ऊपर दिया लिंक चुनकर कॉपी करें।', preview: 'निमंत्रण खोलें',
    selectError: 'कम से कम एक समारोह चुनें।', localNote: 'यह स्थानीय प्रीव्यू लिंक है। अतिथियों को भेजने से पहले प्रकाशित वेबसाइट का पता इस्तेमाल करें।',
    noStorage: 'नाम सिर्फ़ लिंक में रहते हैं। यह पेज अतिथि सूची नहीं सहेजता।', back: 'निमंत्रण देखें',
    messageLabel: 'निमंत्रण संदेश', messageHint: 'इसे बदल सकते हैं। अतिथि, समारोह, भाषा या पता बदलने पर यह फिर बदलेगा, जब तक आपने इसे खुद न बदला हो।',
    resetMessage: 'संदेश फिर से बनाएं', copyMessage: 'संदेश कॉपी करें', sendWhatsApp: 'WhatsApp पर भेजें',
    phoneLabel: 'अतिथि का WhatsApp नंबर', phoneHint: 'वैकल्पिक। देश कोड के साथ लिखें, जैसे 919876543210। खाली छोड़ने पर WhatsApp में चैट चुनें।',
    phoneInvalid: 'यह फ़ोन नंबर जैसा नहीं लगता (देश कोड सहित 7–15 अंक)। WhatsApp बिना नंबर के खुलेगा।',
    phoneCountry: 'देश कोड जोड़ें, जैसे +91', baseInvalid: 'http या https वेबसाइट पता लिखें।',
    charCount: '{n} अक्षर', messageReset: 'संदेश फिर से बनाया गया।',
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
  const guest = guestFromParams(params) || t.generic;
  const first = localized(config.couple?.partner1, lang), second = localized(config.couple?.partner2, lang);
  const image = safeUrl(config.media?.illustrationUrl, 'media');
  return `<button class="opening-skip" type="button" data-skip-intro autofocus>${h(t.openingSkip)}</button>
    <div class="opening-content">
      <p class="opening-kicker">${h(t.openingKicker)}</p>
      <h2 id="opening-title" class="sr-only">${h(t.openingTitle)}</h2>
      <p id="opening-description" class="opening-dedication">${h(t.openingFor)} <span>${h(guest)}</span></p>
      <div class="opening-stage" aria-hidden="true">
        <div class="opening-book">
          <div class="opening-paper">
            ${image ? `<img class="opening-paper-art" src="${h(image)}" alt="" width="1536" height="1024">` : ''}
            <div class="opening-paper-content"><p class="opening-paper-label">${h(t.invited)}</p><p class="opening-paper-names"><span>${h(first)}</span><em>&</em><span>${h(second)}</span></p><span class="opening-paper-star">✦</span><p class="opening-paper-message">${h(localized(config.invitation?.message, lang))}</p></div>
          </div>
          <div class="opening-cover"><div class="opening-cover-front"><span class="opening-cover-label">${h(t.openingCover)}</span><span class="opening-cover-monogram">${h(monogram(config, lang))}</span><span class="opening-cover-star">✦</span><span class="opening-cover-edition">${h(t.openingEdition)}</span></div><div class="opening-cover-back"></div></div>
        </div>
      </div>
      <p class="opening-hint">${h(t.openingHint)}</p>
    </div>`;
}

function eventCard(event, config, lang, guest) {
  const t = copy[lang], venue = event.venue || {};
  const date = formatEventDate(event.startAt, config.timeZone, lang);
  const mapUrl = safeUrl(venue.mapsUrl), embed = safeUrl(venue.mapsEmbedUrl, 'embed');
  const reply = whatsappUrl(event, config, lang, guest);
  const wedding = event.id === 'wedding';
  const title = localized(event.title, lang);
  const dress = localized(event.dressCode, lang);
  return `<article class="event-card ${wedding ? 'ceremony-card' : 'reception-card'}" id="${h(event.id)}" aria-labelledby="${h(event.id)}-title">
    <div class="card-topline"><span class="ticket-label">${h(wedding ? t.weddingTag : t.receptionTag)}</span><span class="ticket-number" aria-hidden="true">0${wedding ? '1' : '2'} / ${lang === 'hi' ? 'सफ़र' : 'FOREVER'}</span></div>
    <div class="card-heading"><div class="event-symbol">${icon(wedding ? 'heart' : 'music')}</div><h3 id="${h(event.id)}-title">${h(title)}</h3></div>
    <p class="event-note">${h(wedding ? t.weddingNote : t.receptionNote)}</p>
    <div class="ticket-divider" aria-hidden="true"></div>
    <div class="event-information">
      <div class="information-row">${icon('calendar')}<div><p class="field-label">${h(t.date)}</p><p class="field-value">${date ? h(date.date) : h(t.soon)}</p>${date ? `<p class="field-detail">${date.time ? `${h(date.time)} <span class="timezone">${h(date.zone)}</span>` : h(t.timeSoon)}</p>` : ''}</div></div>
      <div class="information-row">${icon('pin')}<div><p class="field-label">${h(t.venue)}</p><p class="field-value">${h(localized(venue.name, lang) || t.soon)}</p><p class="field-detail">${h(localized(venue.address, lang) || t.addressSoon)}</p></div></div>
      ${dress ? `<div class="dress-code"><span class="field-label">${h(t.dress)}</span><span>${h(dress)}</span></div>` : ''}
    </div>
    <div class="event-actions">
      ${mapUrl ? `<a class="button button-dark" href="${h(mapUrl)}" target="_blank" rel="noopener noreferrer">${icon('pin')}${h(t.directions)}</a>` : ''}
      ${date?.time ? `<button class="button button-outline" type="button" data-calendar="${h(event.id)}">${icon('calendar')}${h(t.calendar)}</button>` : ''}
      ${reply ? `<a class="reply-link" href="${h(reply)}" target="_blank" rel="noopener noreferrer">${h(t.reply)}</a>` : ''}
    </div>
    ${embed ? `<details class="venue-map"><summary>${h(t.map)}</summary><iframe class="map-frame" src="${h(embed)}" title="${h(`${title} — ${t.mapTitle}`)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></details>` : ''}
    <div class="ticket-bottom"><span>✦</span><span>${h(t.stamp)}</span><span>✦</span></div>
  </article>`;
}

// Screen-reader summary for a countdown card; coarse on purpose so it changes at most once a minute.
export function countdownSummary(parts, lang) {
  const t = copy[lang];
  if (parts.days === 1) return t.countdownDay;
  if (parts.days > 1) return t.countdownDays.replace('{n}', parts.days);
  return t.countdownSoon;
}

function countdownCard(item, lang) {
  const t = copy[lang], live = item.state === 'live', { parts } = item;
  const pad = value => String(value).padStart(2, '0');
  const units = [['days', t.unitDays, parts.days], ['hours', t.unitHours, pad(parts.hours)], ['minutes', t.unitMinutes, pad(parts.minutes)], ['seconds', t.unitSeconds, pad(parts.seconds)]];
  return `<article class="countdown-card" data-countdown data-event="${h(item.event.id)}" data-state="${item.state}" data-countdown-target="${item.target.toISOString()}" data-countdown-end="${item.end.toISOString()}" aria-labelledby="countdown-${h(item.event.id)}-title">
      <h3 id="countdown-${h(item.event.id)}-title">${h(localized(item.event.title, lang))}</h3>
      <p class="sr-only" data-countdown-summary>${live ? h(t.countdownLive) : h(countdownSummary(parts, lang))}</p>
      <div class="countdown-units" aria-hidden="true" ${live ? 'hidden' : ''}>${units.map(([unit, label, value]) => `<div class="countdown-unit"><span class="countdown-number" data-unit="${unit}">${value}</span><span class="countdown-label">${h(label)}</span></div>`).join('')}</div>
      <p class="countdown-live" ${live ? '' : 'hidden'}>${h(t.countdownLive)}</p>
    </article>`;
}

function renderCountdown(config, params, lang, now) {
  const items = countdownItems(config, params, now), t = copy[lang];
  if (!items.length) return '';
  return `<section class="countdown-section" id="countdown" aria-labelledby="countdown-heading"><div class="section-heading"><p class="eyebrow">${h(t.countdownEyebrow)}</p><h2 id="countdown-heading">${h(t.countdownTitle)}</h2></div>
      <div class="countdown-grid" role="timer" aria-label="${h(t.countdownLabel)}">${items.map(item => countdownCard(item, lang)).join('')}</div>
    </section>`;
}

export function renderInvitation(config, params, now = new Date()) {
  const lang = languageFor(config, params), t = copy[lang];
  const guest = guestFromParams(params);
  const partner1 = localized(config.couple?.partner1, lang), partner2 = localized(config.couple?.partner2, lang);
  const events = selectEvents(config.events, params);
  const image = safeUrl(config.media?.illustrationUrl, 'media');
  const soundtrack = safeUrl(config.media?.soundtrackUrl, 'media');
  const hosts = localized(config.invitation?.hosts, lang);
  return `<a class="skip-link" href="#events">${h(t.skip)}</a>
  <header class="site-header"><a class="brand" href="#invitation" aria-label="${h(`${partner1} & ${partner2}`)}"><span class="monogram">${h(monogram(config, lang))}</span><span class="brand-caption">${h(t.brand)}</span></a>
    <nav aria-label="${lang === 'hi' ? 'मुख्य नेविगेशन' : 'Main navigation'}"><a class="nav-link" href="#invitation">${h(t.invitation)}</a><a class="nav-link" href="#events">${h(t.celebrations)}</a><div class="language-switch" role="group" aria-label="Language / भाषा"><button type="button" data-lang="en" aria-pressed="${lang === 'en'}" lang="en">EN</button><button type="button" data-lang="hi" aria-pressed="${lang === 'hi'}" lang="hi">हिंदी</button></div></nav>
  </header>
  <main>
    <section class="hero" id="invitation" aria-labelledby="couple-heading">
      <div class="hero-content"><div class="edition"><span class="edition-line"></span>${h(t.edition)}<span>✦</span></div>
        <p class="guest-greeting">${h(t.welcome)} <span>${h(guest || t.generic)}</span>,</p>
        <p class="hero-eyebrow">${h(t.journey)}</p>
        <h1 id="couple-heading"><span>${h(partner1)}</span><span class="ampersand">&</span><span>${h(partner2)}</span></h1>
        <p class="invitation-message">${h(localized(config.invitation?.message, lang))}</p>
        ${hosts ? `<p class="hosts">${h(hosts)}</p>` : ''}
        <div class="hero-actions"><a class="button button-gold" href="#events" data-open>${h(t.passport)}<span aria-hidden="true">✦</span></a><a class="details-link" href="#events">${h(t.details)}</a></div>
        <p class="hero-footnote">${h(t.note)}</p>
      </div>
      <div class="hero-visual"><div class="art-frame">${image ? `<img class="wedding-art" src="${h(image)}" alt="${lang === 'hi' ? 'फूलों के मंडप के नीचे एक काल्पनिक नवविवाहित जोड़े का चित्रण' : 'Illustration of a fictional wedding couple beneath a floral mandap'}" width="1536" height="1024" fetchpriority="high">` : `<div class="art-fallback">${h(monogram(config, lang))}<span>✦</span></div>`}</div><div class="invited-stamp"><span>✦</span><span>${h(t.invited)}</span><span>✦</span></div><p class="art-caption">${h(t.scroll)}</p></div>
    </section>
    <div class="chapter-ribbon" aria-hidden="true"><span>✦</span><span>${h(partner1)} & ${h(partner2)}</span><span>✦</span><span>${h(t.journey)}</span><span>✦</span></div>
    ${renderCountdown(config, params, lang, now)}
    <section class="events-section" id="events" aria-labelledby="events-heading"><div class="section-heading"><p class="eyebrow">${h(t.chapter)}</p><h2 id="events-heading">${t.section}</h2><p>${h(events.length === 1 ? t.onlyOne : t.sectionNote)}</p></div>
      <div class="events-grid ${events.length === 1 ? 'single-event' : ''}">${events.length ? events.map(event => eventCard(event, config, lang, guest)).join('') : `<p class="empty-invitation" role="status">${h(t.invalid)}</p>`}</div>
    </section>
  </main>
  <footer class="site-footer"><div class="footer-mark" aria-hidden="true">✦</div><p class="footer-names">${h(partner1)} <em>&</em> ${h(partner2)}</p><p>${h(t.footer)}</p><div class="footer-rule"></div><small>${h(t.footerSmall)}</small></footer>
  ${soundtrack ? `<button class="music-control" type="button" data-music>${icon('music')}<span>${h(t.musicPlay)}</span></button>` : ''}
  <div class="mobile-shortcut"><a href="#events">${icon('calendar')}${h(t.details)}</a></div>
  <p id="feedback" class="sr-only" role="status" aria-live="polite"></p>`;
}
