# WORKLOG — newest first, never delete history. Read only the top 30 lines.
Entry format (max 5-6 lines): `## YYYY-MM-DD — Title`, then Status/Live, Changed, Files, Next.
Keep live links, blockers and next steps inside the first 30 lines.

## 2026-12-20 — Compress CLAUDE.md
- Status/Live: Committed and pushed to GitHub main 2026-12-25. Live site (https://maison-restaurant.omwebdev09.workers.dev) unchanged since fb8b234.
- Changed: CLAUDE.md cut to 1,346 chars; details moved to docs/ARCHITECTURE.md; WORKLOG.md added.
- Files: CLAUDE.md, docs/ARCHITECTURE.md, WORKLOG.md
- Next: Vercel project still exists (user must delete in dashboard).

## 2026-12-19 — Concept-site disclosure
- Status/Live: Live on Cloudflare, version c3724dd3-01d2-410d-830a-5f3933d83981; GitHub main fb8b234.
- Changed: Footer states it is a concept site by Rovain; phone, emails (.invalid) and address made obviously fake.
- Files: index.html, style.css, CLAUDE.md
- Next: None open.

## 2026-12-17 — Splash removed, gallery and image reveals
- Status/Live: Deployed (versions 2011065b, b30b6c67, e7ed5e72); GitHub main bdf6b35.
- Changed: About and gallery images reveal together once decoded; corridor pin shortened to +=50%; intro splash removed.
- Files: index.html, script.js, style.css, motion.css, deploy.mjs
- Next: Haiku/Playwright not re-run after the corridor and splash changes.

## 2026-12-17 — Motion redesign, snappier type, Cloudflare move
- Status/Live: Merged to main; hosted on Cloudflare Workers (`node deploy.mjs`), no Vercel.
- Changed: Lenis + GSAP scroll layer, Bodoni Moda + Instrument Sans typography, Cloudflare deploy script.
- Files: index.html, style.css, motion.css, script.js, vendor/, deploy.mjs
- Next: Real-device touch and reduced-motion not verified; swap stock photos before any real launch.
