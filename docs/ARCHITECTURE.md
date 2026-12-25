# Maison: architecture and reference (moved out of CLAUDE.md)

Read only when a task needs it. Not loaded automatically.

## Working style
- Inspect before editing; targeted edits; preserve functionality and visual identity.
- Checks after changes: `node --check script.js`, balanced CSS braces, no duplicate IDs, every JS-used ID exists in HTML, no dead in-page anchors, no horizontal overflow at 390/820/1440, no console errors.
- Do not claim something is tested unless it was.

## Design direction
Minimalist luxury, editorial layouts, generous whitespace. Warm ivory, charcoal/black, muted gold. Fonts now Bodoni Moda (display) + Instrument Sans (body). No gradient soup, no card-everywhere layouts, no heavy gold borders, no excessive uppercase. Motion subtle: curtain image reveals, count-up stats, light hero parallax, hover shifts.

## Architecture notes
- Colour contexts: `--c-bg/--c-text/--c-dim/--c-accent/--c-rule` overridden by `.theme-ivory` / `.theme-charcoal`. Use `--gold-ink` (#7a6235) for small gold text on ivory.
- `html.js` gating: inline head script adds `js`; all hide-for-animation styles are prefixed `.js` so content is visible without JS.
- Nav: blur lives on `.nav::before`, not `.nav` (would break the fixed mobile menu).
- Reveal masks: clip-path on the child `<img>`, never the observed element. About and gallery images are grouped (`data-reveal-group`) and reveal together once all are decoded.
- Modals: `main`, `footer`, `header` get `inert`; focus trapped and returned; call `lenis.stop()/start()`; scrollable overlays carry `data-lenis-prevent`.
- Anchor scrolling: delegated click handler, Lenis eased scroll, cancels on wheel/touch, focuses target, ignores `href="#"`.
- Menu: `MENU` object + `NOTES` map in `script.js`, rendered to an ARIA tablist; text escaped via `esc()`.
- Reservation form: party size radio pills (1-6); slots generated from date; closed Mondays; Tue-Sat 6-10 pm; Sun 5-8:30 pm; 30-day window; 30 min lead time; honeypot `#company`; inline validation with `aria-invalid`/`aria-describedby`.
- Footer open/closed status uses `Intl.DateTimeFormat` in `America/New_York`; change zone and hours together.

## Motion layer (GSAP + Lenis)
MOTION section at the end of `script.js` plus `motion.css`; hooks are `data-*` attributes (`data-hero-window`, `data-depth`, `data-menu-card`, `#menuPeek`, `data-corridor`/`data-corridor-stage`/`data-z`, `data-plate`, `data-wordmark`, `data-split`, `data-reveal-group`).
- All inside `gsap.matchMedia()`. Reduced motion: no Lenis, pins or scrub, all content visible. Under 1024px: no pins. Touch keeps native scroll.
- Signature moments: hero window dolly (pinned), menu card lift, gallery corridor (pinned `+=50%`, sets `html.corridor-on`, ends on the static grid so the lightbox works).
- Never leave content hidden if libraries fail to load. No intro splash screen (removed on request).
- Unverified: real-device touch scrolling, reduced-motion in a real browser.

## Deployment
Cloudflare Workers static assets, Worker `maison-restaurant` (https://maison-restaurant.omwebdev09.workers.dev). `node deploy.mjs` stages site files into `dist/` then `cf deploy ./dist`. Custom domain not connected.

## Concept-site disclosure
Footer states it is a concept site by Rovain. Fake contacts: phone `+00 (000) 000-0000`, emails `@not-a-real-restaurant.invalid`, address `1 Imaginary Lane, Nowhere, XX 00000`.

## Placeholders (all fictional)
Domain `www.maison-restaurant.com` (canonical, og:url), footer social/legal links `href="#"`, Unsplash stock images, About stats (36/9/240) and chef copy invented. No real awards or reviews.

## Accessibility and SEO in place
Skip link, landmarks, `aria-labelledby`, `aria-current`, focus states, `.sr-only` dietary text, no-JS fallbacks, reduced-motion handling, title/meta/canonical/OG tags, inline SVG favicon. JSON-LD intentionally omitted.

## Known gaps
Real photos/fonts not visually verified in sandbox; `mailto:` untested in a real client; no custom OG image; compress/self-host images before launch; testimonials removed (re-add only if asked, clearly fictional).
