# Wedding Passport implementation plan

Goal: implement the user-approved static wedding passport with one commented config, IST times, English/Hindi, illustration, event links, directions, calendars, WhatsApp replies, and optional audio.

1. Write and run failing behavior tests for event selection, config-driven details, dates, calendar exports, safe URLs, Unicode guest names, and WhatsApp replies. Implement shared pure helpers and the editable config, then run tests.
2. Implement the responsive invitation and invitation-link generator. Add the generated illustration and accessible motion/audio behavior. Verify both pages in a browser at mobile and desktop widths.
3. Document local preview, config editing, URL sharing, and launch. Perform independent review and final verification.

Architecture: static HTML/CSS/JavaScript ES modules in dist, dependency-free Node preview server and node:test checks. dist is authored source, not disposable generated output.

Public inputs: dist/wedding.config.js; guest/events/lang URL parameters. Event IDs stay wedding and reception. Timestamp values require an explicit timezone offset. Unset values render coming-soon text or hide unavailable actions.

Constraints: preserve all existing projects; no guest database/login; audio off initially; reduced-motion support; safely render guest/config text; no publishing until real wedding details are supplied and verified.
