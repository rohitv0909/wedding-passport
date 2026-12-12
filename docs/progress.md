# Execution ledger — plan: docs/implementation-plan.md

Pre-flight: invitation, generator, and exports consume the same config and shared helpers.
Ruling: the supplied conversation plan is the binding spec; save it as a concise local task plan instead of restarting discovery.
Ruling: the workspace root is not a Git repository. Use a new standalone wedding-passport directory and its own feature branch; no existing repository needs a worktree.
Ruling: implement inline and delegate only the illustration and final independent review, as instructed by the applicable skills.
Ruling: publishing is explicitly conditional on real details. Keep the template version local and provide Sites launch instructions rather than publishing placeholder venues and dates.

Task 1: complete — 9 real behavior checks failed before shared helpers existed, then passed after implementation.
Task 2: complete — 4 rendering checks failed before invitation renderer existed, then passed. Illustration generated once, copied into dist/assets and visually inspected. Invitation and bilingual link generator implemented.
Task 3: preview server check failed before server existed, then passed; full suite 14/14 passed with npm.cmd test. Local HTTP readiness returned 200 text/html.
Ruling: PowerShell blocks npm.ps1. Use npm.cmd without changing system policy; document this exact Windows command.
Limitation: CUA inventories no connected browsers, and Chrome and in-app browser entry points both report unavailable. Browser interaction and viewport visual QA could not run; do not claim they did.

Final independent review: no Critical findings; one Important Unicode boundary bug; two initially Minor config/CSS findings.
Final: fixed Unicode truncation — traced UTF-16 slicing to a lone surrogate and URIError; code-point-safe normalization is shared by rendering and link generation. Two boundary checks demonstrated RED before the fix.
Final: Ruling: re-grade numeric WhatsApp diagnostic inconsistency as Important for the single-file editing workflow — validation must match the behavior that hides reply buttons; one numeric-config diagnostic check demonstrated RED before the fix.
Final: Ruling: re-grade decorative ribbon overflow as an accessibility fix — long names and enlarged text must be able to wrap within the viewport. Added shrink/wrap CSS; browser visual verification remains unavailable.
Final: Ruling: retain the generator's explicitly supplied invitation website pathname. Its input is the invitation URL, not the studio URL; using a studio address would link back to the studio. The default derives the correct invitation directory.
Final: Ruling: external map/audio existence and calendar-client import are service/client-dependent and were not exercised; syntax, safe URLs, generated content, and exact calendar instants are tested.
Verification correction: the first new rendering check incorrectly searched all HTML for “tail”, which also appears in “details”. Restricted its assertion to the rendered guest name; the Unicode error itself was independently reproduced before implementation.
Final verification: npm.cmd test — 17/17 passed after all review fixes. All public JavaScript passed node --check, template config had zero diagnostics, and invitation/studio/artwork returned HTTP 200 with appropriate MIME types. No deferred code findings remain; browser and external-service/client QA limitations are documented above.
Finish: new standalone repository has no base branch or remote integration target. Preserve feature/wedding-passport and all files in the explicitly requested folder; keep the local-only preview running for user inspection. No merge, push, registration, or public deployment is needed at this stage.

## 2026-10-04: map card expansion and confirmed event details

- Root cause from the supplied screenshot and CSS: native map disclosures were already independent, but CSS Grid stretched both event cards to the tallest sibling. Set grid align-items to start so opening one map does not stretch the other card or its information rows.
- Set wedding to 28 January 2027 at Kashi Prassad Verma Palace and reception to 30 January 2027 at Kalyan Mandap, Sec - 1 Vikas Nagar. Copied the supplied English addresses and added Hindi versions; retained the existing couple names and Google Maps links.
- No start times were supplied. Extend startAt to accept YYYY-MM-DD without treating it as a midnight event. Render the date with a localized unconfirmed-time label and withhold timed calendar downloads until a full timestamp is configured. Null and timed ISO values continue to work.
- The live config's map edits exposed a pre-existing test-fixture coupling. View tests now use their own representative config so normal wedding-detail edits do not invalidate blank-config scenarios.
- Two new date-only checks failed before implementation, then passed; complete suite 19/19 passed. JavaScript syntax and diff whitespace checks passed. Direct rendering verified both exact dates, venue names, addresses, and retained map embeds with zero live config diagnostics.
- Browser UI inventory still reports no connected apps or browsers. No live browser expansion or viewport check was claimed; the CSS diagnosis is grounded in the supplied screenshot and the grid's stretch behavior.

## 2026-10-20: cinematic animation upgrade

- User selected animations first; additional event types and open-source release are deferred. No repository publication, license choice, or event-ID migration is included.
- Added a 3.4-second passport opening with cover unfolding, gold light sweep, configured names/message, and localized guest greeting. Native dialog supplies focus containment; Skip, Escape, automatic completion, and reduced-motion changes share guarded cleanup. Automatic completion does not force a visible CTA focus ring.
- Added staged hero/artwork arrival and IntersectionObserver-triggered card/section reveals. Content is never permanently hidden; missing observer/dialog support falls back to the readable invitation. Audio remains user-initiated.
- Config controls: animations.enabled, animations.intro, animations.introOncePerSession. Reduced-motion and direct section links bypass the opening. Browser session storage contains only a seen flag; storage failures do not break the page.
- Five motion policy/rendering tests failed before implementation, then passed. Full suite 24/24 passed outside sandbox; the preview-server check requires loopback permission in this environment. Independent motion review found no blocking code defects. Tightened paper insets/mobile spacing after reviewing fixed-book clipping risks.
- Live CUA browser access became available. Verified automatic opening/arrival, mobile Hindi text fitting at 390x844 with no horizontal overflow, Skip cleanup/focus, Escape cleanup, desktop layout at 1280x900, and card scroll reveals. Wedding map expanded to 969px while the closed reception card remained 664px, confirming independent map/card behavior.
- Screenshot saved under ignored artifacts/passport-opening.png. Restored introOncePerSession:true after testing replay; temporary viewport override will be reset before handoff.

## 2026-11-08: review fixes and wedding countdown

- Review fixes: map iframe referrer policy is now strict-origin-when-cross-origin so the guest name is not sent to Google; Google Fonts moved from a render-blocking CSS import to preconnect plus stylesheet links in both HTML pages; calendar files carry DURATION:PT4H when no end is set and a stable UID (event id plus couple-name slug, never the start time); non-IST zones display a short Intl zone name; endAt on a date-only start gets a clear "requires a timed startAt" diagnostic; validateConfig warns on non-boolean animations flags; the music button drops aria-pressed so its visible Play/Pause text is its accessible name; the studio's local-link warning now recognises 0.0.0.0, 10.x, 192.168.x, 172.16-31.x and .local hosts (isLocalHost in core.js); a bilingual fallback message replaces the loading text after 8 seconds if app.js never signals readiness (documentElement.dataset.ready); engines.node >=21; .claude/worktrees/ ignored. Test imports no longer swallow syntax errors, and the live config is validated by the suite.
- Countdown: new config `countdown: { wedding, reception }` (absent means off), validated for type and unknown keys. Pure logic in core.js (countdownState, countdownItems, countdownFrom) handles upcoming/live/past, date-only start as midnight in config.timeZone via Intl (DST-safe; 2027-01-28 in Asia/Kolkata is 2027-01-27T18:30:00Z), and end of day when endAt is absent. Section renders between the ribbon and events with correct first-paint numbers, role="timer" and no aria-live; app.js ticks textContent every second, flips cards to live or hides them in place, and clears the interval on every render.
- New tests were written first and failed, then passed. Full suite 48/48 at that point (earlier entries' counts are historical).
- Follow-up review fixes: date-only countdown midnight is correct where DST begins at midnight (America/Santiago, America/Havana); calendar UIDs are now event id, ASCII name slug and an FNV-1a hash of both partners' names (all languages), event id and date, so Devanagari-only couples no longer collide while a time change keeps the same entry; countdown units fit on one row at 320px; unused music copy removed; isLocalHost also covers 169.254.x.x, 100.64.0.0/10 and IPv6 unique-local/link-local hosts.
- WhatsApp invites: invitation links are now short (g, e, l; defaults omitted; legacy guest/events/lang still parsed, new names first). inviteMessage builds a bilingual WhatsApp-formatted invitation (single-code-point emoji only), whatsappShareUrl uses api.whatsapp.com/send with an optional normalised phone, and the studio gained an editable message, reset, copy, send button, phone field and link character count. Not done yet: Open Graph tags for the link preview card, which also need the deployed URL.
- Full suite 59/59.
- Final polish: the invite message now opens with a name-first bold headline (formatting characters stripped from the name) and joins couple names with "और" in Hindi; a malformed `e` shows the same "doesn't match an event" message as legacy `events`; `l` takes precedence only when present (empty falls back to the default language); WhatsApp numbers must not start with 0 and a bare 10-digit number gets an "add the country code" hint and is left out; the studio disables Copy, Send and Open and shows the existing errors instead of keeping stale output when inputs become invalid. Full suite 59/59.

## 2026-11-08: Cloudflare Workers deploy prep

- Added wrangler.jsonc (Worker `wedding-passport`, static assets from ./dist, 404-page handling, auto-trailing-slash), served at https://rohitverma.site/wedding-invitation/ through the site-router Worker, which strips the prefix. Added dist/404.html (bilingual, inline CSS, absolute home link, noindex).
- Static Open Graph/Twitter/canonical tags in dist/index.html with absolute URLs; dist/assets/og-image.jpg (1200x630, 220 KB) cropped from the illustration. The hero illustration became a 337 KB JPEG (the 3.2 MB PNG had no transparency and was removed).
- New optional config `siteUrl`: the studio's default Website address; validateConfig warns when it is not https or lacks a trailing slash.
- New tests/deploy.test.mjs; full suite 65/65.

## 2026-11-08: remove RSVP request from invite messages

- Removed the closing RSVP request from generated English and Hindi WhatsApp invitations at the owner's request. Messages now end with the invitation link on its own line.
- Updated the existing bilingual message check to require the link as the final line and no RSVP request; it failed before the change.
- Verification: full suite 65/65 passed; core.js syntax and diff whitespace checks passed.

## 2026-12-12 · Product review follow-up

- Rebuilt the studio around one live draft with a personal note, current message and recipient summary, and one-at-a-time CSV imports. A new guest clears the last guest's number and note. Local addresses allow preview only.
- Brought selected events, dates, city, and directions into the hero. Fixed first-load section links and upfront recovery for malformed event links. Date-only countdowns now show calendar days or “Today · Time to be confirmed” inside each card. The shared link preview omits event-specific dates.
- Shortened the opening to 2.4 seconds. Centered the 3D spread, fixed the illustration inset, and added the invited events with dates and cities in English and Hindi. Verified the spread in Chromium at 320 × 568, 390 × 844, 844 × 390, and 1366 × 768. Long Hindi names moved to the inside cover when needed.
- The hinge now follows the projected width of the spread through the turn. The opening text fades before the invitation appears, and scroll lock reserves the space used by a visible scrollbar. The optional Chromium regression samples the whole animation every 10 ms.

## 2026-12-12 · Celebration cards and Hindi dates

- Centered the event actions and map controls. The desktop cards align their action rows while each map can open independently.
- Restored the live days, hours, minutes, and seconds display inside each eligible card. Date-only timers count down to the start of the date in the configured time zone and then show “Today · Time to be confirmed”.
- The Hindi hero schedule spells out the month. Added Chromium checks for card alignment, map expansion, and countdown transitions at 320px.
