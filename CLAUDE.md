# CLAUDE.md — Maison

Premium luxury restaurant website. Plain HTML/CSS/JS, no build step. The only libraries are the vendored GSAP, ScrollTrigger, SplitText and Lenis in `vendor/` (plain `<script>` tags, no CDN).
Files: `index.html`, `style.css`, `motion.css`, `script.js`, `404.html`, `vendor/`.

## How to work on this project

- **Inspect before editing.** Read the relevant file(s) first. Make targeted edits; don't rewrite working code.
- **Preserve existing functionality** and the visual identity unless asked to change it.
- **Return full files.** When the user asks for changes, deliver the *complete updated file*, with each code block clearly labelled by filename. Not snippets.
- **Keep explanations short.** Brief summary of meaningful changes; no line-by-line commentary.
- **Check after changes:** JS syntax (`node --check script.js`), balanced CSS braces, no duplicate IDs, every ID used in JS exists in HTML, no dead in-page anchors, no horizontal overflow at 390 / 820 / 1440 px, no console errors.
- **Don't claim something is tested unless it was.** Say what needs manual checking.
- No new dependencies beyond the vendored libs. Prefer simple over clever. Build for a real paying client.

## Design direction

- Minimalist luxury, editorial layouts, generous whitespace.
- Palette: warm ivory, charcoal/black, muted gold. Fonts: Cormorant Garamond (serif display) + Jost (sans body).
- Avoid generic AI-template looks: no gradient soup, no card-everywhere layouts, no heavy gold borders, no excessive uppercase/letter-spacing.
- Motion is subtle and restrained: curtain image reveals, count-up stats, light hero parallax, hover shifts. Always honour `prefers-reduced-motion`.

## Architecture notes (important, easy to break)

**Colour contexts.** `--c-bg`, `--c-text`, `--c-dim`, `--c-accent`, `--c-rule` are overridden by `.theme-ivory` / `.theme-charcoal` so one component works on both backgrounds. Use `--gold-ink` (#7a6235) for small gold text on ivory (contrast).

**`html.js` gating.** An inline script in `<head>` adds `js` to `<html>`. All hide-for-animation styles are prefixed `.js …` so content is fully visible without JS.

**Nav.** The backdrop blur lives on `.nav::before`, *not* `.nav`. `backdrop-filter` on `.nav` would make it the containing block for the `position:fixed` mobile menu and break full-screen layout.

**Reveal masks.** For `.reveal--mask`, the `clip-path` is applied to the child `<img>`, never the observed element. Clipping the observed element to 100% makes IntersectionObserver treat it as invisible, so it never reveals (this bug already happened in the gallery).

**Modal states.** While the mobile menu or lightbox is open, `main`, `footer`, `header` get `inert`; focus is trapped and returned on close.

**Anchor scrolling.** Delegated click handler with eased rAF scroll, cancels on wheel/touch, moves focus to the target, ignores `href="#"`.

**Menu.** Data lives in the `MENU` object in `script.js` (Starters, Mains, Desserts, Cellar) with a `NOTES` map; rendered into an ARIA tablist/tabpanel (Arrow/Home/End keys). Text is escaped via `esc()`. Edit dishes in the JS, not the HTML.

**Reservation form.** Party size = radio pills (1–6). Time slots are generated from the chosen date: closed Mondays; Tue–Sat 6:00–10:00 pm; Sun 5:00–8:30 pm; 30-day booking window; same-day slots need 30 min lead time. Honeypot field `#company`. Inline validation with `aria-invalid` / `aria-describedby`.

**Footer open/closed status** uses `Intl.DateTimeFormat` in `America/New_York`; update the time zone and hours together if the restaurant changes.

## Motion layer (GSAP + Lenis)

Lives in the MOTION section at the end of `script.js` plus `motion.css`; hooks are `data-*` attributes in `index.html` (`data-hero-window`, `data-depth`, `data-menu-card`, `#menuPeek`, `data-corridor` / `data-corridor-stage` / `data-z`, `data-plate`, `data-wordmark`, `data-split`).
- Everything runs inside `gsap.matchMedia()`. Reduced motion: no Lenis, pins or scrub, all content visible. Under 1024px: no pins, transform/opacity/clip-path only. Touch keeps native scrolling (`syncTouch:false`).
- Three signature moments: hero "window dolly" (pinned), menu card lift (rotateX to flat), gallery corridor (pinned, sets `html.corridor-on`, ends exactly on the static grid so the lightbox works).
- Modals (mobile menu, lightbox) must call `lenis.stop()/start()` as well as the `inert`/lock logic. Scrollable overlays carry `data-lenis-prevent`.
- Never put the clip-path on an observed/trigger element, and never leave content hidden if libraries fail to load.
- Unverified: real-device touch scrolling, reduced-motion path in a real browser.

## Deployment (Cloudflare)

Hosted on Cloudflare Workers static assets as the Worker `maison-restaurant` (https://maison-restaurant.omwebdev09.workers.dev). Deploy with `node deploy.mjs` (stages only the site files into `dist/`, then `cf deploy ./dist`; add `--dry-run` to preview). Do not use Vercel. Any new publishable file must be added to the list in `deploy.mjs`. Custom domain not connected yet.

## HARD RULE: reservations are never faked

There is **no backend**. The form must never say a booking is confirmed or submitted.
Current flow: "Review Request" → review panel stating *"Nothing has been sent yet"* → "Send by Email" (`mailto:` built from `data-email` on `#reserveForm`) + "Edit details" + phone fallback. Keep this honest. If a real booking system (e.g. an embed or API) is added later, only then change the wording.

## Concept-site disclosure (keep)

The footer states this is a concept site by Rovain and the contact details are deliberately fake and obviously unreal: phone `+00 (000) 000-0000`, emails `@not-a-real-restaurant.invalid`, address `1 Imaginary Lane, Nowhere, XX 00000`. Do not swap in realistic-looking details.

## Placeholders to replace before launch

All business details are fictional:

- Domain `www.maison-restaurant.com` (canonical, `og:url`, JSON-LD `url`/`hasMenu`)
- Emails: `reservations@`, `hello@`, `events@maison-restaurant.com` (the reservation one is `data-email` on `#reserveForm`)
- Phone `+1 (212) 555-0142` (555 number, fictional) and the street address
- Social links and legal links in the footer are `href="#"` placeholders
- Images are Unsplash stock URLs, so swap in the restaurant's own photography
- Stats in the About band (36 / 9 / 240) and chef/story copy are invented
- Do not add real awards, reviews or claims.

## Accessibility & SEO already in place (keep)

Skip link, semantic landmarks, `aria-labelledby` sections, `aria-current` on the active nav link, visible focus states, `.sr-only` dietary text, no-JS fallbacks, reduced-motion handling. Title, meta description, canonical, Open Graph/Twitter tags, `Restaurant` JSON-LD, inline SVG favicon.

## Known gaps / ideas (only if requested)

- Real photos and web fonts were never visually verified in the sandbox (network blocked). Check on a real browser.
- `mailto:` hand-off hasn't been tested in a real email client.
- Structured data (JSON-LD) is intentionally omitted until real business details and a domain exist.
- Testimonials were removed in the latest redesign (not requested). Add back only if asked, and only with clearly fictional/placeholder attribution.
- Custom 404 page and Open Graph image are not created yet.
- Compress/self-host images before launch.
