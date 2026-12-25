# Maison
Fictional concept restaurant site by Rovain. Plain HTML/CSS/JS, no build, no CDN. Only libs: vendored GSAP, ScrollTrigger, SplitText, Lenis in `vendor/`.
Files: index.html, style.css, motion.css, script.js, 404.html, deploy.mjs. Menu data: `MENU` in script.js.

## Commands
- Dev: `python -m http.server 5173 --bind 127.0.0.1`
- Check: `node --check script.js`
- Deploy: `node deploy.mjs` (Cloudflare Worker `maison-restaurant`; `--dry-run` previews). New publishable files must be added to its list.

## Never
- Never use Vercel. Never push or deploy unless asked.
- Never fake reservations: no "confirmed/sent" wording; keep the "Nothing has been sent yet" mailto flow.
- Never use realistic contact details; keep the footer concept notice and fake phone/email/address.
- Never put clip-path on an observed `.reveal--mask` element (child `<img>` only).
- Never put backdrop-filter on `.nav` (use `.nav::before`).
- Never hide content without a `.js` prefix; honour prefers-reduced-motion.
- Modals: set `inert`, trap focus, call `lenis.stop()/start()`.
- No new dependencies, no italics for emphasis, never commit `.claude/skills/`.

Reference: docs/ARCHITECTURE.md (only when needed). WORKLOG.md: newest first, read/update top 30 lines only.

## CLAUDE.md limit
Keep this file under 1,500 characters. Never add status, logs or new sections; prune or move details to docs/ when editing.
