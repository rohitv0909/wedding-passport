# Wedding Passport — Setup and Editing Guide

A customizable wedding invitation with English/Hindi, a cinematic passport opening, personalized guest links, separate ceremony/reception details, maps, calendar downloads, and optional WhatsApp replies and music.

**Most updates happen in one file: [dist/wedding.config.js](dist/wedding.config.js).** Edit it, save, and refresh your browser.

The website currently runs locally. Making it available to guests online and releasing its source as an open-source template are separate future steps.

## 1. Start, open, and stop the website

### Where to run commands

In VS Code, choose **Terminal → New Terminal**. Use PowerShell and make sure you are inside the project folder:

```powershell
cd "F:\Learning Projects\wedding-passport"
```

You need Node.js installed. Development has been verified with **Node.js 24.12.0**. Check your installation with:

```powershell
node --version
npm.cmd --version
```

There are no external packages to install and no build step. You can start directly:

```powershell
npm.cmd run dev
```

Keep this terminal running. Open these addresses in your browser:

| What you want to do | Where to go |
| --- | --- |
| View the invitation and its opening animation | [http://127.0.0.1:4173/](http://127.0.0.1:4173/) |
| Create personalized invitation links | [http://127.0.0.1:4173/create.html](http://127.0.0.1:4173/create.html) |
| Jump straight to the event details | [http://127.0.0.1:4173/#events](http://127.0.0.1:4173/#events) |

Use the server address rather than double-clicking `index.html`: browser JavaScript modules need to be served over HTTP.

**To stop:** press **Ctrl+C** in the terminal that started the server. If asked `Terminate batch job (Y/N)?`, enter **Y**.

**If the server is already running:** save your changes and refresh its existing browser tab. You do not need to start another server.

### If port 4173 is already in use

`EADDRINUSE` means another process already occupies that port. First check whether the invitation is already open at the address above. You can use that running preview, stop it from its original terminal, or start your preview on another port:

```powershell
$env:PORT = '4174'
npm.cmd run dev
```

Then use `http://127.0.0.1:4174/` and `http://127.0.0.1:4174/create.html`.

After stopping the server, reset the port for future starts in the same terminal:

```powershell
Remove-Item Env:PORT -ErrorAction SilentlyContinue
```

On Windows, `npm.cmd` avoids PowerShell's restriction on running `npm.ps1`. On other platforms, use `npm run dev` and change into the equivalent project folder.

## 2. Find the setting you want to change

Open [dist/wedding.config.js](dist/wedding.config.js) in your editor. Use **Ctrl+F** to find a property from this table:

| What to change | Property inside the config | What to enter |
| --- | --- | --- |
| Couple's names | `couple.partner1` and `couple.partner2` | English and Hindi names |
| Invitation message | `invitation.message` | English and Hindi invitation wording |
| Family/host names | `invitation.hosts` | Optional names; leave empty to hide |
| Ceremony details | Entry with `id: "wedding"` in `events` | Its title, date/time, venue, and dress code |
| Reception details | Entry with `id: "reception"` in `events` | Its title, date/time, venue, and dress code |
| Start date/time | Event's `startAt` | Date only or a complete timestamp; see below |
| End time | Event's `endAt` | Optional complete timestamp; otherwise `null` |
| Venue name/address | Event's `venue.name` and `venue.address` | English and Hindi versions |
| Directions button | Event's `venue.mapsUrl` | Google Maps share URL |
| Expandable map | Event's `venue.mapsEmbedUrl` | Only the embed's `src` URL |
| Dress code | Event's `dressCode` | Optional English/Hindi text |
| WhatsApp replies | `rsvp.whatsappNumber` | Your number as a quoted string of digits, including country code |
| Main illustration | `media.illustrationUrl` | Local asset path or HTTPS image URL |
| Background music | `media.soundtrackUrl` | Optional audio path; empty hides the music button |
| Countdown | `countdown.wedding` and `countdown.reception` | `true` to show a countdown to that event, `false` to hide it |
| Animation settings | `animations` | Intro/replay/overall animation switches |
| Default language | `defaultLanguage` | `"en"` or `"hi"` |
| Timezone | `timeZone` | Keep `"Asia/Kolkata"` for IST |

### The normal editing routine

1. Change the relevant values in `dist/wedding.config.js`.
2. Save with **Ctrl+S**.
3. Refresh the invitation in your browser.
4. If you still see old content, use **Ctrl+F5**.

Config, JavaScript, CSS, and asset changes are picked up after a page refresh. Changes to the preview server itself, `scripts/serve.mjs`, need a server restart.

Keep the property names, braces, commas, and event IDs intact. Text values need quotes. Use `""` for empty optional text and `null` for an unknown date/time. Escape a double quote inside a double-quoted string as `\"`.

For translated fields, edit both versions:

```js
hosts: {
  en: "Together with our families",
  hi: "हमारे परिवारों की ओर से",
},
```

An empty Hindi value falls back to English. Guests can switch languages on the website independently of the configured default.

## 3. Set dates and times correctly

Edit each event's `startAt` in the config. Choose the format matching what is confirmed:

| Confirmed information | Example value | Website behavior |
| --- | --- | --- |
| No date yet | `null` | Shows “Details coming soon” |
| Date known; time unknown | `"2027-01-28"` | Shows the date and “Time to be confirmed” |
| Date and time known | `"2027-01-28T19:00:00+05:30"` | Shows the IST date/time and enables calendar download |

The timed example above means **28 January 2027 at 7 PM IST**. It illustrates the format; it does not confirm your event time.

To add a time, replace the existing date-only value in the same field:

```js
startAt: "2027-01-28T19:00:00+05:30",
endAt: null,
```

- Use 24-hour time: `19:00` is 7 PM; `09:30` is 9:30 AM.
- Keep `+05:30` for an IST timestamp. A timed value without a timezone offset is rejected.
- `endAt` is optional. If supplied, it needs a complete timestamp and must be later than a timed `startAt`.
- Timed events display in the configured timezone, regardless of the guest's device timezone.
- Date-only entries retain their named day. They do not create a midnight event or a calendar download.
- Calendar downloads contain the UTC equivalent of the supplied start time. There is no automatic calendar subscription or update to files guests already imported.

### Countdown

A countdown card can appear above the event details, one per event. Choose which in the config:

```js
countdown: {
  wedding: true,    // show a countdown to the wedding
  reception: true,  // show a countdown to the reception
},
```

- **Both:** set both to `true`. **One:** set the other to `false`. **None:** set both to `false`, or delete the `countdown` block. The section disappears when no card is left to show.
- A card needs a `startAt` (date-only or timed). With `startAt: null` there is nothing to count down to, so no card appears.
- **Timed `startAt`:** counts down to that exact moment. **Date-only `startAt`:** counts down to midnight at the start of that day in your `timeZone` (for `"2027-01-28"` in IST, that is 00:00 IST on 28 January).
- When the start passes, the card says “The celebrations have begun”. That lasts until `endAt` if you set one, otherwise until the end of that calendar day in `timeZone`. After that the card is hidden.
- **Guest links:** a guest only sees the countdown for events in their link. A link with `?e=r` shows only the reception countdown, even if the wedding one is enabled.
- The numbers use the guest's device clock to measure the time remaining, so a device with a wrong clock shows a wrong countdown.

## 4. Add directions and an embedded map

There are **two different URL fields for each event**. Repeat the steps for both venues.

### Directions: `mapsUrl`

1. Open the venue in Google Maps.
2. Choose **Share → Copy link**.
3. Paste that link between the quotes in the event's `mapsUrl`.

This enables the **Get directions** button.

### Expandable map: `mapsEmbedUrl`

1. In desktop Google Maps, choose **Share → Embed a map**.
2. Copy the HTML Google provides.
3. Locate the part starting with `src="https://www.google.com/maps/embed?..."`.
4. Copy **only the URL inside those quotes** into `mapsEmbedUrl`.

For example, if Google gives you:

```html
<iframe src="https://www.google.com/maps/embed?pb=YOUR_MAP_DATA" width="600" height="450"></iframe>
```

The config entry should contain just:

```js
mapsEmbedUrl: "https://www.google.com/maps/embed?pb=YOUR_MAP_DATA",
```

`YOUR_MAP_DATA` represents the complete data from your actual embed URL; the example is not a working map. Preserve the whole real URL, including its query parameters. Keep ordinary `&` characters rather than HTML-encoded `&amp;`.

Pasting the entire `<iframe>` can break the config's JavaScript quoting. The app creates the iframe for you. It accepts HTTPS `www.google.com/maps/embed` URLs for this field.

Save, refresh, and expand **View venue map** on each event card. Check that the two maps and directions buttons lead to the intended venues. Empty fields hide their corresponding controls.

## 5. Configure WhatsApp, the illustration, and music

### WhatsApp replies

Edit `rsvp.whatsappNumber` in the config:

- Enter your country code followed by your phone number, inside quotes.
- For India, use `91` followed by your 10-digit number.
- Do not include `+`, spaces, or dashes.
- Leave it as `""` to hide reply buttons.

This number is visible through the public reply link. The button prepares an editable WhatsApp message with the guest/event information. The guest fills in attendance/headcount and sends it. The website does not send automatically, save replies, or maintain an attendance dashboard.

### Illustration

1. Put your replacement image in [dist/assets](dist/assets).
2. Set `media.illustrationUrl` to its website-relative path, for example `"assets/our-illustration.webp"`.
3. Save and refresh.

Use `assets/...`, not a Windows path such as `F:\...` and not `dist/assets/...` in the config. The included image is a fictional couple, not a likeness of the real couple. Its generation details are in [docs/illustration-prompt.md](docs/illustration-prompt.md).

### Music

1. Put your audio file in `dist/assets`, for example `our-song.mp3`.
2. Update the corresponding config value:

```js
soundtrackUrl: "assets/our-song.mp3",
```

3. Save, refresh, and test **Play music**.

The control appears only when a soundtrack is configured. Audio always starts off and requires the guest to press Play. Set `soundtrackUrl: ""` for a silent invitation.

## 6. Preview and customize the animations

Edit this block in `dist/wedding.config.js`:

```js
animations: {
  enabled: true,
  intro: true,
  introOncePerSession: true,
},
```

| What you want | Setting |
| --- | --- |
| Replay the passport opening on every refresh while testing | `introOncePerSession: false` |
| Play it once during the browser tab's session | `introOncePerSession: true` |
| Skip the opening but keep the page/card reveals | `intro: false` |
| Disable decorative motion | `enabled: false` |

**To see the opening while testing:** set `introOncePerSession: false`, save, and visit **http://127.0.0.1:4173/**. Remove any `#events`, `#invitation`, or other fragment from the address. Section links deliberately bypass the intro, even when replay is enabled.

Before sharing with guests, restore `introOncePerSession: true` if you want repeat visits in that tab to skip the intro. Session storage contains only a seen flag, not guest names. If storage is unavailable, the site remains usable and the intro can play again.

Guests can click **Skip animation** or press **Escape**. System reduced-motion preferences bypass the opening and disable decorative animation. Browsers without native dialog support go directly to the invitation. The opening waits up to 0.6 seconds for the web fonts so text does not change shape mid-animation, and long names shrink to fit the small passport page.

## 7. Create invitations for guests

### Where

Open [the invitation studio](http://127.0.0.1:4173/create.html). Use port 4174 instead if that is where your server is running.

### How

1. Enter the guest or family name. Hindi names, apostrophes, and hyphens work. Leave it blank for a general invitation.
2. Select **Wedding Ceremony**, **Reception**, or both.
3. Select the invitation's starting language.
4. Check **Website address**. For local testing, keep the local invitation address. After publishing, enter your public invitation homepage URL, not the studio's `/create.html` URL.
5. Click **Create invitation link**.
6. Use **Open invitation** to verify the guest's name and selected events.
7. Click **Copy link** and send it personally when the website is online.

**A `127.0.0.1` or `localhost` link works only on your computer. It will not open your invitation on a guest's phone.** Publish first and generate links using the public website address before sending them to guests.

The generator does not save a guest list. Names and selections travel in the URL. Example URL shapes:

```text
/?g=The+Sharma+Family
/?g=The+Sharma+Family&e=r
/?g=The+Sharma+Family&e=w&l=hi
```

The link format is deliberately short:

| Parameter | Meaning | Left out when |
| --- | --- | --- |
| `g` | Guest or family name | The name is blank |
| `e` | Celebrations: `w` = wedding, `r` = reception (`wr` = both) | Every celebration is invited |
| `l` | Language, `en` or `hi` | It equals your `defaultLanguage` |

Without an `e` parameter, both configured events appear. Unknown letters in `e` are ignored; if none are recognised, the page shows the same “doesn't match an event” message as a bad legacy `events` value. **Older links keep working:** the previous long names `guest`, `events` (`wedding`, `reception`) and `lang` are still understood, for example `/?guest=The+Sharma+Family&events=wedding&lang=en`. If both forms are present, the short name wins. For the old `events` form, a selection with no recognised event shows a helpful message. These links tailor the invitation; anyone can edit or forward them. They do not enforce private access.

Existing guest links continue to use the latest website details after you update the config and republish. Keep the `wedding` and `reception` IDs unchanged so those links keep working.

## Sending invites on WhatsApp

The studio can also write the message you send with the link.

1. Create the link as above (steps 1 to 5).
2. Under the link you will see **Invite message**, already written in the language you chose. It names the guest, lists only the celebrations they are invited to with their dates, and puts the link alone on its own line so WhatsApp can build a preview from it. The studio also shows how many characters the link has.
3. Edit the message if you like. While you have not edited it, it updates when you change the guest, celebrations, language, or website address. Once you edit it, it stays as you wrote it until you press **Reset message**.
4. Optionally enter the **Guest's WhatsApp number** with the country code (spaces, `+`, `-` and brackets are fine). With a number, **Send on WhatsApp** opens that chat; without one, WhatsApp asks you to choose a chat. An invalid number is ignored and the studio says so.
5. Press **Send on WhatsApp**, or **Copy message** to paste it yourself.

Notes:

- **Emoji:** the message uses only simple, long-supported emoji (💌 💍 🥂 👇 🙏) so older phones and WhatsApp Web show them correctly. If you add your own, avoid heart emoji such as ❤️ and combined emoji, which some WhatsApp versions garble.
- **Test first:** send the message to yourself before sending it to guests, and check it on both a phone and WhatsApp Web.
- **Link preview card:** the preview card (picture and title under the link) needs Open Graph tags in `dist/index.html` and your final public website address. That is not set up yet, so for now WhatsApp shows only the link.

## 8. Check your changes and troubleshoot

### Commands to run from the project terminal

Check the config's JavaScript syntax:

```powershell
node --check dist/wedding.config.js
```

No output with a successful exit means the syntax is valid. This check catches broken quotes/commas; it does not verify that a venue or map is correct.

Run the project's automated checks:

```powershell
npm.cmd test
```

The tests cover event selection, safe rendering/URLs, Hindi and Unicode names, date-only and IST date handling, calendars, the countdown (including daylight-saving zones), compact and legacy invitation links, the WhatsApp invite message and share link, local-address detection, config-driven output, animation policy and opening lifecycle (motion), and the preview server. Behavior tests use their own example details, so they do not confirm the real names, addresses, map destinations, or music files you entered.

If a development sandbox blocks the test server's loopback connection with `EACCES`, run this command in your regular project terminal or allow the test process loopback access.

### Common issues

| Symptom | What to do |
| --- | --- |
| `npm.ps1 cannot be loaded` | Use `npm.cmd`, as shown above. No PowerShell policy change is needed. |
| `EADDRINUSE` on port 4173 | Use the running preview, stop it in its original terminal, or start on port 4174. |
| Browser says the site cannot be reached | Check that the server terminal is still running and the browser port matches it. |
| Changes are not showing | Save the file, refresh, and try Ctrl+F5. Verify you edited this project's config. |
| “We couldn't load the invitation” | Run `node --check dist/wedding.config.js`; fix syntax errors. Full iframe HTML and missing commas are common causes. |
| Opening animation does not replay | Set `introOncePerSession: false`, remove the URL's `#...` fragment, and check the animation/reduced-motion settings. |
| Calendar button is missing | Supply a full valid `startAt` timestamp including the timezone offset. Date-only entries intentionally have no calendar download. |
| Map or directions button is missing | Check the correct event's URL field. Empty or invalid values hide the control. |
| Music button is missing or playback fails | Check `soundtrackUrl`, the actual filename, and the file under `dist/assets`. Then press Play. |
| WhatsApp button is missing | Check that the number is a quoted string of digits with country code. |
| Guest cannot open a link you sent | Replace the local address with your published website URL and generate the link again. |

For field-level diagnostics, open your browser's developer tools with **F12 → Console** and look for **Wedding Passport configuration**. Fonts, embedded maps, and WhatsApp use external services; those need to be reachable. The website has system-font fallbacks if Google Fonts is unavailable.

## 9. Know which source file does what

Routine invitation content belongs in the config. Use this map when you want to change the site's behavior or design:

| File or folder | Responsibility |
| --- | --- |
| [dist/wedding.config.js](dist/wedding.config.js) | Names, dates, venues, URLs, messages, media, and animation settings |
| [dist/assets](dist/assets) | Illustration, replacement images, and optional audio |
| [dist/view.js](dist/view.js) | Invitation markup, opening markup, and built-in English/Hindi interface labels |
| [dist/styles.css](dist/styles.css) | Main colors, fonts, layout, event cards, and responsive styling |
| [dist/motion.css](dist/motion.css) | Passport animation, light sweeps, and page/card reveal styling |
| [dist/motion.js](dist/motion.js) | Intro/session behavior, Skip/Escape cleanup, and scroll reveal setup |
| [dist/app.js](dist/app.js) | Main-page actions: language switching, music, calendar downloads, and the one-second countdown ticker |
| [dist/core.js](dist/core.js) | Shared date, countdown, link, invite-message, URL-validation, calendar, local-address (`isLocalHost`), and localization helpers |
| [dist/create.html](dist/create.html) and [dist/create.js](dist/create.js) | Personalized guest-link and WhatsApp invite-message generator |
| [dist/index.html](dist/index.html) | Main HTML entry point, stylesheet references, and static page metadata |
| [scripts/serve.mjs](scripts/serve.mjs) | Local preview server and its port |
| [package.json](package.json) | `dev` and `test` commands |
| [tests](tests) | Automated behavior checks |
| [docs](docs) | Implementation notes, progress, and illustration prompt |

**`dist` is the authored website source in this project. Do not delete it as disposable build output.** There is currently no `npm run build` step.

## 10. Make the website available online

The local preview does not publish the site. The live invitation is at **https://rohitverma.site/wedding-invitation/**.

How it is hosted:

- **Cloudflare Worker `wedding-passport`** serves the `dist` folder as static assets (see `wrangler.jsonc`; there is no script). It is deployed by Workers Builds from the GitHub `main` branch with **no build command** and the deploy command `npx wrangler deploy`.
- A router Worker (`site-router`) has the service binding `WEDDING_INVITATION` and strips the `/wedding-invitation` prefix, so this Worker sees `/`, `/create`, `/assets/...`. Keep all page URLs relative.
- `siteUrl` in the config is the public address; the studio uses it as the default **Website address**, so links generated locally still point at the live site.
- `dist/404.html` is the not-found page. It has inline CSS and an absolute home link because it can be served at any depth.

**Changing names or dates:** the link-preview (Open Graph) tags in `dist/index.html` are static because WhatsApp does not run JavaScript. If you change the couple names or dates in the config, also update `og:title`, `og:description` and the matching description tags. A test enforces that the names match. `dist/assets/og-image.jpg` must stay 1200x630 and under 300 KB.

To publish a change: run the checks, commit, and push to `main`. Workers Builds deploys it.

### Public website versus open-source repository

Publishing the invitation website gives guests a URL. Publishing an open-source repository shares its source files and Git history. These are separate actions.

Your live config currently contains personal event details. Before an open-source release, prepare example content and a way to keep personal configuration out of the public template and its history. The broader event model, template setup, and release documentation are planned next; no repository has been published by this workflow.

The current app supports **wedding and reception**. Adding arbitrary event IDs or other celebration types needs the planned code changes; changing the config alone does not enable them.

## Everyday checklist

1. Open this project in VS Code.
2. Start `npm.cmd run dev` if a preview is not already running.
3. Edit `dist/wedding.config.js`.
4. Save and refresh the invitation.
5. Check the affected events and both languages.
6. Use `/create.html` to create or verify a guest link.
7. Republish when you want local changes to reach guests online.
