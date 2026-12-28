# <Site name> website

> Started from site-bootstrap. Sections marked KICKOFF are filled in once, at
> the start of the project (see docs/NEW-SITE.md). Everything else applies as
> written.

## Goals (KICKOFF)
1. <What the site must achieve, in priority order>
2. <...>

## Audience (KICKOFF)
- <Who visits, what they came for, what we want them to do>

## Navigation (KICKOFF)
- Home
- <...>
- Contact

## Pages (KICKOFF)
One heading per page with its sections, in order. Record every cut or move
the client makes, with the date and the reason, so nobody re-adds it.

## Contact (KICKOFF)
One mailbox takes every enquiry; the type travels in the subject line.
Enquiry types live in `enquiryRoutes` in src/data/site.ts.

## Stack
Astro 5 + TypeScript + Tailwind CSS v4 + Astro Content Collections. GSAP is
installed but reserved: use CSS first and reach for it only where it earns
its weight. Hosted on Cloudflare Pages. Forms: Pages Functions + Resend +
Turnstile.

## Order of work
1. Kickoff: docs/NEW-SITE.md.
2. Identity: skill `brand-identity`. No page design before docs/BRAND.md is
   approved and `identityStatus` in src/data/site.ts is `"defined"`.
3. Content: docs/CONTENT-REQUEST.md. Collect, never invent.
4. Build pages from the brief, then `npm run verify`.
5. Deploy only with approval (docs/DEPLOYMENT.md).

## Identity rules
- Every site gets its own identity, designed from this client's subject,
  audience and material. The bootstrap supplies engineering, not a look.
- Never reuse a past site's palette, display typeface, layout grammar or
  signature devices. Past sites are listed with their signatures in
  docs/past-sites/registry.json; `npm run identity` enforces the palette and
  font part and fails CI on a collision.
- Do not restyle the starter pages into the new site. Design from BRAND.md.
- Do not default to "premium dark": near-black ground, condensed uppercase
  display, one red accent, film grain, mono micro-labels. That is the Rui
  Botelho site. Do not default to the generic AI look either: purple/blue
  gradients, glassmorphism, Inter on everything, soft rounded cards.
- Tokens live only in the `@theme` block of src/styles/global.css. No
  component hardcodes a colour, font, curve or duration.

## Rules
- Static rendering by default. No React unless genuinely required.
- Never invent facts about the client: results, awards, clients, partners,
  roles, audience numbers, prices, dates or testimonials. Unverified copy
  renders through `TodoNote` and is listed in docs/CONTENT-REQUEST.md.
- Never publish a review or testimonial without written permission from its
  author. Anything naming health, family or money needs explicit consent.
- Never commit secrets. Never prefix a secret with `PUBLIC_`.
- Never deploy production without approval.
- Use Playwright for every user-facing change, and look at the screenshots.
- Verify on a real deployment what only the edge does: headers, redirects,
  404s, the form, video playback. Local emulation lies in both directions.
- When the client makes a call someone might later "fix", record it in a
  comment at the place it would be undone, with the date.

## Before you touch...
Read the matching section of docs/LESSONS.md first. It is the record of
every mistake already paid for: image crops, video autoplay, Cloudflare
Pages, Turnstile/Resend, DNS, logos, Astro scoping, testing.
