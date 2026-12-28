---
name: performance
description: Apply performance rules to every page.
---

Targets: Lighthouse Performance, Accessibility and SEO above 95 on mobile.

- Static rendering. No client framework; small modules in `src/scripts`.
- CSS for motion first (transitions, `animation-timeline`); GSAP only where
  CSS cannot do it, and only on the page that needs it.
- Images through `astro:assets`: AVIF/WebP, intrinsic size, lazy below the
  fold, `priority` only on the LCP image. Originals never in the repo.
- Self-hosted variable fonts, subset, `unicode-range`, one preload.
- Video: facade with a self-hosted poster; nothing third-party loads before
  a click.
- No third-party widgets (social feeds, chat bubbles, tag managers) without
  a measured reason and a CSP edit.
- Static assets excluded from Functions in `public/_routes.json`.
- Measure on the deployed site, mobile profile, not on localhost.
