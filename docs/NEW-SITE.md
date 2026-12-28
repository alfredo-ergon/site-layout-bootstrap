# New site: kickoff checklist

Work top to bottom. Each step says where the value goes. Nothing here is
guessed: if the client has not confirmed it, it stays `null` or a
`KICKOFF` placeholder.

## 1. Names and places

- [ ] `package.json` → `name` (kebab-case, e.g. `acme-website`).
- [ ] `src/data/site.ts` → `name`, `url`, `description`, `locale`,
      `ogLocale`, `entityType` (`Person` or `Organization`).
- [ ] `astro.config.mjs` → `site`, the same origin as `site.url`.
- [ ] `public/robots.txt` → the sitemap line's domain (leave it commented
      until a sitemap exists).
- [ ] `CLAUDE.md` → title and the KICKOFF sections: goals, audience,
      navigation, pages, contact.
- [ ] `src/data/navigation.ts` → the agreed site map. The tests read it,
      so every page listed is scanned and screenshotted automatically.
- [ ] `src/data/site.ts` → `enquiryRoutes`: this client's enquiry types,
      `general` first. Every CTA deep-links to `/contact?enquiry=<id>`.

- [ ] `npm run skills:update` (dry run). If upstream has moved since the
      lock, read what changed and apply it now, before the site depends on it.

## 2. Identity (before any page design)

- [ ] Run the `brand-identity` skill. It researches the subject, writes
      `docs/BRAND.md`, proposes three directions that differ from each other
      and from every site in `docs/past-sites/registry.json`, and waits for
      the client to choose.
- [ ] Choose and license the typefaces; self-host them in `public/fonts/`.
- [ ] Replace the IDENTITY block in `src/styles/global.css`.
- [ ] Set `themeColor` in `src/data/site.ts` to the new ground colour.
- [ ] Set `identityStatus: "defined"` and run `npm run identity` until it
      passes. The DRAFT banner disappears.
- [ ] Favicon from the client's mark (SVG, plus a 180×180 PNG
      `apple-touch-icon` rasterised from the same SVG). Bump `?v=` in
      `BaseLayout.astro` whenever it changes.
- [ ] Share image: 1200×630 in `public/`, then `ogImage` and `ogImageAlt`
      in `site.ts`.

## 3. Content

- [ ] Fill `docs/CONTENT-REQUEST.md` with every claim and asset the pages
      need, and send it to the client.
- [ ] Raw originals go in `docs/originals/` (git-ignored) or cloud storage.
      Only web-ready derivatives go in `src/assets/`.
- [ ] Reviews and testimonials: written permission from each author, kept
      on file, before anything is published.

## 4. Services and accounts

Record the facts in `docs/DEPLOYMENT.md` under "Verified state", never
secrets and never personal email addresses or phone numbers.

- [ ] Domain registered; registrar and expiry noted.
- [ ] Mailbox decided (who hosts `contact@`); its MX and SPF records noted
      **before** any DNS move.
- [ ] DNS on Cloudflare (docs/DEPLOYMENT.md, "Moving DNS to Cloudflare").
- [ ] Cloudflare Pages project. Decide **Git integration vs direct upload**
      now: `wrangler pages project create` only makes direct-upload projects,
      and they cannot be converted later.
- [ ] Turnstile widget (Managed) for the production host and the
      `pages.dev` project host. Site key into `site.turnstileSiteKey`.
- [ ] Resend on a **sending subdomain** (`send.<domain>`). Set
      `site.email` (the inbox) and `site.mailFrom` (`noreply@send.<domain>`).
- [ ] Secrets `TURNSTILE_SECRET_KEY` and `RESEND_API_KEY` on the Pages
      project, Production and Preview, **before** the deploy that needs them.
- [ ] Custom domain attached, `www` → apex redirect rule.

## 5. Before the first production deploy

- [ ] `npm run verify` green.
- [ ] Screenshots in `tests/screenshots/` looked at, at every viewport,
      including the `-short` (700px tall) captures.
- [ ] No `TodoNote` left on pages that are going live, or the client has
      accepted the ones that remain.
- [ ] Approval to deploy production.
- [ ] After deploy, the checks in docs/DEPLOYMENT.md, "Verifying a
      deployment", against the real domain.

## 6. After launch

- [ ] Add this site to `docs/past-sites/registry.json` **in the bootstrap
      repo**: roles, fonts, and the devices that make it recognisable.
- [ ] Move new lessons into the bootstrap's `docs/LESSONS.md`.
