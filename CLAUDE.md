# wedding-passport — agent reference

Bilingual (en/hi) wedding invitation for **Rohit & Riya** (wedding 2027-01-28, reception 2027-01-30, Asia/Kolkata), plus a guest-link "studio" for sending personalised WhatsApp invites. The README is the owner's guide. This file is for agents: how the project is deployed, what conventions to keep, and what was decided and why. Last updated 2026-11-08.

## Live deployment

- **Live URL:** https://rohitverma.site/wedding-invitation/ (studio: `/wedding-invitation/create`)
- **Request path:** Cloudflare (zone `rohitverma.site`, Free plan) → **`site-router`** Worker (repo `rohitv0909/site-router`, local `F:\Learning Projects\site-router`) → strips the `/wedding-invitation` prefix → service binding `WEDDING_INVITATION` → Worker **`wedding-passport`**.
- **`wedding-passport` Worker:** static assets only, from `dist/`. See `wrangler.jsonc`: `not_found_handling: "404-page"`, `html_handling: "auto-trailing-slash"`. It has no script, so bindings and variables can't be added to it.
- **Deploys:** Cloudflare **Workers Builds** from GitHub `rohitv0909/wedding-passport` (private), branch `main`, on every push. No build command; the deploy command is `npx wrangler deploy`. A push to `main` is a production deploy.
- **site-router:** it also deploys on every push to its own `main`. Its `PROJECTS` map in `src/index.js` and the `services` list in `wrangler.jsonc` must stay in sync, and `test/router.test.js` covers the wedding routes. Its home page lists both projects.
- **Cloudflare account:** "12roh34@gmail.com's Account", id `5ccda490f6757101af6d396133d1b1c5`. Dashboard pages for the Worker: `https://dash.cloudflare.com/<id>/workers/services/view/wedding-passport/production`.
- **GitHub app:** the "Cloudflare Workers and Pages" app (installation 179640258) is set to *Only select repositories*: diwali-wishes, site-router, wedding-passport. Ask the owner before changing it.
- **Sibling project:** `diwali-wishes` runs the same way at `/diwali-wishes/`. Never break it, and recheck it after any router change.

### Consequences of the prefix being stripped
- **Relative URLs only.** Every asset and page URL in `dist/` must be relative (`styles.css`, `assets/x.jpg`, `new URL('./', location.href)`). A root-absolute `/x` would escape the prefix.
- **`dist/404.html`** is the one exception. It can be served at any depth, so it uses inline CSS only and an absolute home link, `/wedding-invitation/`.
- **Redirects:** `create.html` gets a 307 to `create`. The router re-adds the prefix to same-host `Location` headers.

## Layout and stack

- **No build, no npm dependencies.** Vanilla ES modules. **`dist/` is the source**, not build output. Node ≥21 (`package.json` `engines`).
- **`dist/wedding.config.js`** is the only file the owner normally edits. `dist/wedding.config.example.js` must keep the same top-level keys (a test checks this).
- **`dist/core.js`:** pure helpers: dates and time zones, countdown, links, the WhatsApp message, `validateConfig`, calendar `.ics`.
- **`dist/view.js`:** all markup, plus the `copy` strings in **both en and hi**. Escape every interpolated value with `h()`.
- **`dist/app.js`:** the invitation page controller: render, language switch, the countdown ticker, music, calendar. It sets `data-ready="1"` once the first render is done.
- **`dist/create.html` / `dist/create.js`:** the studio. It builds the short link, the WhatsApp message, Copy/Send, and the phone field.
- **`dist/motion.js` / `motion.css`:** the passport intro and scroll reveals.
- **`dist/index.html`:** static OG/Twitter tags (WhatsApp doesn't run JS), and an inline fallback that shows a bilingual "couldn't load" message if the app hasn't set `data-ready` within 8 seconds.
- **`scripts/serve.mjs`:** local preview at http://127.0.0.1:4173 (no-store headers).
- **`tests/*.test.mjs`:** `node:test`. As of 2026-11-08: 65 tests, all green.

## Commands

```bash
npm test                                   # node --test tests/*.test.mjs
for f in dist/*.js; do node --check "$f"; done
node scripts/serve.mjs                     # http://127.0.0.1:4173
```

- **Headless smoke test:** run msedge `--headless=new --virtual-time-budget=10000 --dump-dom <url>`.
- **Live checks:** the local DNS may not resolve the domain. Use `curl --resolve rohitverma.site:443:104.21.50.115 https://rohitverma.site/wedding-invitation/` (the other Cloudflare IP is `172.67.162.7`; refresh with `nslookup rohitverma.site 1.1.1.1`).

## Feature notes and decisions

### Countdown
- **Config:** `countdown: { wedding: bool, reception: bool }`. The owner can turn on one, both or neither; a missing key means off.
- **When it shows:** only for events that are switched on **and** included in the guest's link **and** have a valid `startAt`.
- **Date-only `startAt`** counts down to midnight in `config.timeZone`. `zonedMidnight` handles daylight saving, including zones where midnight is skipped (Santiago, Havana).
- **States:**
  - *upcoming*: days/hours/minutes/seconds
  - *live*: "celebrations have begun", until `endAt`, or the end of that day in the zone if there's no `endAt`
  - *past*: the card is hidden; the section disappears once every card is hidden
- **Ticker:** a 1-second interval in `app.js`, cleared on every `render()`. It updates `textContent` only.
- **Accessibility:** the grid has `role="timer"` and no `aria-live`. A screen-reader-only summary updates only when its text changes.

### Guest links (short format)
- **Parameters:**
  - `g`: guest name
  - `e`: event codes, `w` wedding, `r` reception; left out when all events are invited
  - `l`: language; left out when it equals `defaultLanguage`
  - Example: `?g=The+Sharma+Family&e=r`
- **Legacy links:** `?guest=&events=&lang=` must keep working. New names take precedence (`params.has('l') ? l : lang`, and the same for `g` and `e`).
- **Malformed `e`** (no recognised code) shows the same "doesn't match an event" message as a malformed legacy `events=`. It does not fall back to all events.
- **Language switch:** it writes `l` and deletes `lang` with `history.replaceState`.
- **`config.siteUrl`** (`https://rohitverma.site/wedding-invitation/`) is the studio's default base URL, so links generated locally still point at production.
- **No external shortener, by decision:** it would send guest names to a third party, WhatsApp flags shortener links as spam, the links can rot, and the preview card would be lost. Link length is now dominated by the domain.

### WhatsApp invite (studio)
- **Message:** `inviteMessage(config, {guest, eventIds, lang, url})` in core.js.
  - Name-first bold headline: `💌 *Name*, you're invited!`. `*`, `_` and `~` are stripped from the name.
  - Couple line: Hindi joins the names with **"और"**, English with "&".
  - One line per invited event, with its date. The URL sits alone on its own line, then the RSVP line.
- **Emojis:** only single-code-point, long-supported ones: 💌 💍 🥂 👇 🙏 (✨ is allowed but unused). Never use emojis that need U+FE0F or ZWJ sequences. Tests check that no U+FE0F, U+200D or U+FFFD appears.
- **Share URL:** `whatsappShareUrl(text, phone)` builds `https://api.whatsapp.com/send?[phone=…&]text=…`. It uses api.whatsapp.com, not `wa.me`, because the `wa.me` redirect has been reported to mangle emojis on Web and desktop. This hasn't been verified on real devices; test-send to yourself.
- **Phone numbers:** `normalizePhone` strips spaces, `+`, `-` and brackets, then requires `^[1-9]\d{6,14}$`. A bare 10-digit number typed without `+` gets an "Add the country code, e.g. +91" hint and is left out of the link (98… would otherwise go to Iran).
- **Studio behaviour:** the message is editable. A hand-edited message survives input changes, and "Reset message" regenerates it. Copy and Send are disabled when the inputs are invalid.
- **RSVP prefill:** `whatsappUrl`, the guest-to-host reply link on the invitation page, is separate and still uses `wa.me`.

### Link previews
- **Static tags:** the OG/Twitter tags in `dist/index.html` are hard-coded with absolute URLs. **If the couple names, dates or URL change, update them by hand.** A test checks that the og:title contains both English partner names from the config.
- **Image:** `dist/assets/og-image.jpg` is 1200×630, must stay **under 300 KB** (WhatsApp limit, enforced by a test), and is currently 215 KB.
- **Robots:** `index.html` and `create.html` are `noindex`, which doesn't affect WhatsApp previews.

### Other conventions
- **Optional config values:** when a value is blank, hide the element; never render a dead control. Use `""` for blank text and `null` for unknown dates.
- **Event IDs** `wedding` and `reception` are fixed, because shared links depend on them.
- **Calendar (.ics):** `DURATION:PT4H` when there's no `endAt`. The UID is `<eventId>-<ascii-slug>-<fnv1a hash of names, event id and date>@wedding-passport`, so it stays stable when only the time changes.
- **Music button:** no `aria-pressed`. The visible "Play music"/"Pause music" text is its accessible name.
- **TDD:** write a failing test first; the repo history follows that pattern. Keep `docs/progress.md` as a dated ledger.

## Git rules (from the owner)

- **Identity:** every commit must be authored **and** committed as **`Rohit Verma <12roh34@gmail.com>`**. Never use a work email. The local repo config is set this way; the global name is just "Rohit", so check before committing in other repos.
- **History:** check with the owner before rewriting history or force-pushing. Commit or push only when asked: **a push to `main` is a production deploy.**
- **Branches:** `main` is the deploy branch. `feature/wedding-passport` is the old working branch (same history). `worktree-agent-afa0381b6487a6b79` and `.claude/worktrees/` are a **stale, locked agent worktree**: never push it, and ask before removing it (`git worktree remove --force`).
- **Rewrite backup:** the 2026-11-08 history rewrite (re-authoring "Rohit" → "Rohit Verma") left a backup bundle in a temp scratchpad. It may no longer exist.

## Open items (not done)

1. **Extra public URLs:** `workers_dev` and `preview_urls` are on by default, so the site is also reachable at `*.workers.dev`. Set both to `false` in `wrangler.jsonc` if the owner wants it on the domain only.
2. **Old image in history:** the original 3.2 MB `wedding-illustration.png` is still in the early commits. Purging it needs a history rewrite and force-push (ask first).
3. **No CSP.** It's defence-in-depth only; it would need to allow fonts.googleapis.com/gstatic.com and google.com map frames.
4. **Real-device check:** WhatsApp emoji and preview rendering hasn't been checked on a phone or WhatsApp Web.
5. **Personal data in history:** real names and venues are committed. The repo is private; matters only if it's ever made public.

## Owner's agent setup quirk

The owner's global CLAUDE.md sends test runs to an `audit` subagent, which needs a git worktree. It fails when the session's root folder isn't a git repo (e.g. `F:\Learning Projects`). Open sessions in this repo directly, or fall back to a general-purpose agent on Haiku for test runs.

## Related projects

- `F:\Learning Projects\site-router`: the router (see above). README "Add a project" has 4 steps.
- `F:\Learning Projects\diwali-wishes`: sibling static site. Its wrangler settings live in the dashboard only.
- `F:\Learning Projects\mayank-wedding-invitation`: an older Next.js invitation (Mayank & Pritam, 25 Feb 2026, a past date). **Not deployed**, deliberately. It's a static export with `distDir: 'dist'`. If it's ever deployed under a prefix, it needs `basePath`, and two fixes: `MeetTheCouple.tsx` `<Image src="/couple.jpg">` and `InvitationGenerator.tsx` building links from `location.origin`. It also has about 50 MB of webpack cache in its history.
