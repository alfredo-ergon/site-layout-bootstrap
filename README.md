# site-bootstrap

Starting point for client websites: Astro 5, TypeScript, Tailwind CSS v4,
Cloudflare Pages, and a contact form on Pages Functions + Resend + Turnstile.

It carries the **engineering and the lessons** from building
[ruibotelho.com](https://ruibotelho.com), and deliberately **none of its
look**. Every site built from it designs its own identity first, and a check
in CI refuses a palette or display typeface that repeats a past site.

## What you get

| Area | What is in it |
| --- | --- |
| Pages | Starter home, contact, real 404. A visible DRAFT banner until the identity is defined. |
| Design tokens | One `@theme` block in `src/styles/global.css`, named by role (ground, text, accent...). Starter values are a plain wireframe. |
| Identity gate | `npm run identity`: contrast of every text token, plus distance from every past site in `docs/past-sites/registry.json`. |
| Components | Header with accessible mobile menu, footer, scroll reveal, image slot, YouTube facade, content-needed note. |
| Contact | Enquiry types with deep links (`/contact?enquiry=id`), subject derived server-side, Turnstile verified server-side, Resend delivery, dormant until keys exist. |
| Cloudflare | `_headers` (CSP, HSTS, caching), `_routes.json`, middleware that folds the `pages.dev` alias into the real origin. |
| Tests | Playwright at 5 viewports: axe WCAG 2.2 AA, headings, alt text, overflow, target size, menu, skip link, 404, enquiry routing, screenshots. |
| CI | GitHub Actions: identity, `astro check`, ESLint, Playwright. |
| Claude Code | `CLAUDE.md` and project skills: `new-site`, `brand-identity`, `content-accuracy`, `accessibility-review`, `performance`. |
| Lessons | `docs/LESSONS.md`: what went wrong on past builds and what to do instead. |

## Start a new site

Replace `client-website` with the new site's name, in PowerShell:

```powershell
gh auth switch -u alfredo-ergon     # the template and new repos live here
cd C:\Claude\ERGON
gh repo create alfredo-ergon/client-website --template alfredo-ergon/site-layout-bootstrap --private --clone
cd client-website
npm ci                              # Node 22; see .nvmrc
npx playwright install chromium
npm run verify                      # passes, with one warning: no typeface chosen yet
code .
```

The repo has to exist before anything else: every later command runs inside
the folder `--clone` creates. If git answers "Repository not found", the
active `gh` account is the wrong one.

In VS Code, open Claude Code and say: *"Kick off this site"*. The `new-site`
skill walks through `docs/NEW-SITE.md`: names and domain, then the identity
(three directions, you choose), then content.

By hand, the order is the same: `docs/NEW-SITE.md` → `docs/BRAND.md` →
`docs/CONTENT-REQUEST.md` → pages → `npm run verify` → `docs/DEPLOYMENT.md`.

## Commands

```bash
npm run dev        # dev server on :4321
npm run build      # static build to dist/
npm run preview    # serve the build
npm run identity   # contrast + distance from past sites
npm run check      # astro check (types + templates)
npm run lint       # eslint
npm test           # Playwright, 5 viewports; always builds fresh on :4325
npm run skills:verify  # vendored skills unchanged and clean
npm run verify     # all of the above, in order
```

`npm test` never attaches to a running server: a screenshot harness that
silently tests a stale build reports green when it should not.

## Vendored skills

Fourteen skills from [emilkowalski/skills](https://github.com/emilkowalski/skills)
(MIT, `licenses/emilkowalski-skills.txt`) are committed in `.claude/skills/`,
so every site made from this template has them from the first session.
`animate-expo`, `ask-sonner` and `write-swift` are left out: React Native,
React and Swift have no place on these sites.

They are pinned to one upstream commit and checked on every CI run:

```bash
npm run skills:verify   # hashes, licence, policy scan
npm run skills:update   # dry run: what upstream changed, and what the scan says
npm run skills:update -- --apply            # take it, if the scan is clean
npm run skills:update -- --ref <sha> --apply  # take a specific commit
```

`skills.lock.json` records the commit, the SHA-256 of every file, the licence
hash, the external domains the skills may link to, and each scanner hit a
person reviewed and let through, with the reason. The scan fails on
non-markdown files, frontmatter that grants tools or hooks, hidden Unicode,
HTML comments, remote scripts piped to a shell, global installs, deletes
outside the project, reads of user-level config, injection phrasing and
encoded blobs. A licence change or a new domain stops an update until someone
looks. The scan catches the obvious, not bad advice: read the diff too.

Where a skill clashes with the house rules (React, invented copy, endless
loops), `CLAUDE.md` says which wins. The motion tokens in `global.css`
(`--ease-out`, `--duration-*`) come from `emil-design-eng`.

## Keeping the bootstrap alive

When a site launches, bring back what it taught:

- Add its signature to `docs/past-sites/registry.json` (roles, fonts, and the
  devices that make it recognisable), so the next site cannot repeat it.
- Add new lessons to `docs/LESSONS.md`.
- Port generic fixes to components, functions or tests here.

## Layout

```
.claude/skills/        project skills for Claude Code
docs/                  NEW-SITE, BRAND, CONTENT-REQUEST, DEPLOYMENT, LESSONS
docs/past-sites/       registry of past identities (read by the identity check)
functions/             Cloudflare Pages Functions (middleware, /api/contact)
public/                _headers, _routes.json, robots.txt, favicon, fonts/
scripts/               check-identity.mjs
src/components/global  shared components
src/data/              site.ts (facts, enquiry types), navigation.ts
src/layouts/           BaseLayout (meta, canonical, JSON-LD, skip link)
src/pages/             index, contact, 404
src/scripts/           reveal, nav, contact (client-side, no framework)
src/styles/global.css  tokens and base styles
tests/                 accessibility, e2e, visual
tools/                 logo-silhouette.py (partner/client logo wall)
```
