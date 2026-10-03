# Wedding Passport

A mobile-first wedding invitation with English/Hindi, event-specific personalized links, a custom illustration, IST calendar downloads, Google Maps, and optional WhatsApp replies and music. No dependencies, accounts, or database.

## Preview

With Node.js 20 or newer, open a terminal in this folder and run:

```powershell
npm.cmd run dev
```

Open **http://127.0.0.1:4173/** for the invitation and **http://127.0.0.1:4173/create.html** to create guest links. No npm install is necessary. `npm.cmd` avoids PowerShell's script-execution restriction on this computer; other platforms can use `npm`. Opening HTML by double-click will not work reliably because browsers require a web server for JavaScript modules.

If the port is already occupied, set another port before starting:

```powershell
$env:PORT = '4174'
npm.cmd run dev
```

## One place to edit

Edit **dist/wedding.config.js**, save, and refresh the browser. `dist` contains the authored website source; do not delete it as build output. All guest invitations share this config, so names, dates, locations, calendar downloads, and reply messages update together. Keep the object keys and the event IDs `wedding` and `reception` unchanged.

- **Names and wording:** replace each `en` and `hi` string. An empty Hindi value falls back to English. `hosts` and `dressCode` are optional.
- **Dates:** replace `null` with a quoted ISO timestamp including its offset: `"2027-02-25T19:00:00+05:30"`. This example means **25 February 2027, 7 PM IST**; it is not your actual date. `endAt` is optional and must be later than `startAt`. All dates display using `Asia/Kolkata`, regardless of the guest's device timezone. Calendar files contain the equivalent UTC instant.
- **Venue:** update name and full address in both languages. Paste the Google Maps share link into `mapsUrl`.
- **Map embed:** in Google Maps choose **Share → Embed a map**. Copy the URL inside the iframe's `src="..."` into `mapsEmbedUrl`, not the entire `<iframe>`. Keep plain `&` characters rather than `&amp;`. Only HTTPS `www.google.com/maps/embed` URLs are accepted.
- **WhatsApp:** enter country code plus phone number as a **quoted string** of digits. For India: `91` followed by your 10-digit number. It becomes public through the reply button. Guests must fill in and send their replies; opening WhatsApp does not send anything or confirm attendance automatically.
- **Illustration:** the included fictional artwork is in `dist/assets/wedding-illustration.png`. Set `illustrationUrl` to another local asset path or HTTPS image URL if desired. It does not portray the real couple.
- **Music:** place your soundtrack in `dist/assets`, then set `soundtrackUrl: "assets/our-song.mp3"`. The Play button appears only when configured; audio always starts off. Leave the field empty for a silent experience.

Blank dates show “Details coming soon.” Missing optional URLs hide their controls. Invalid URLs and dates are not used. Diagnostics appear in the browser console with the config field to fix. The page still loads when values are invalid; if the JS file has a syntax error, it shows a load-error message instead. Preserve commas and quoted strings; escape embedded quote characters when editing.

## Guest links

Use `/create.html` to select ceremony, reception, or both and enter an optional guest/family name. Hindi names, apostrophes, and hyphens are supported. The generator keeps no guest list and does not store the entered names.

Example URL shapes:

```text
/?guest=The+Sharma+Family&events=wedding&lang=en
/?guest=The+Sharma+Family&events=reception&lang=hi
/?events=wedding,reception&lang=en
```

Without an `events` parameter, both events appear. A supplied selection with no known event displays a helpful message instead of revealing both. Event-specific links tailor the view; they are not access controls, and anyone can change or forward them. Your contact number and event details are public content; never store passwords in the config.

Local `127.0.0.1` links work only on this computer. After publishing, open the online `/create.html` page or enter your published website address in the generator. Config changes keep existing personalized URLs valid once the updated site is republished.

## Launch

The template version is intentionally **not published**. Before launch, replace names, dates and venues; check both maps; confirm the reply number; and view each invitation combination in both languages. Publishing was requested only after your real details are supplied and verified.

For Sites hosting, publish the complete `dist` directory as a static website, using `static.directory: "dist"` in the Sites hosting manifest created during registration. Set guest access so the shared website requires no login. No application build or runtime secrets are needed. Follow the Sites publishing workflow when launching or republishing. No Site has been registered for this local template yet.

Google Fonts are a visual enhancement; installed serif/system fonts are the offline fallback. Dates, text, guest links, and calendar creation do not need external services. Maps and WhatsApp links require those services to be reachable.

## Checks

```powershell
npm.cmd test
```

The dependency-free checks cover event selection, safe rendering and URLs, Hindi guest names, IST and UTC conversion, iCalendar escaping/UTF-8 line folding, config-driven updates, missing optional values, and the local server's public-file boundary.
