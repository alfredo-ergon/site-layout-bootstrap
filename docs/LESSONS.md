# Lessons

What past builds got wrong, and what to do instead. Most of these cost hours
the first time. Read the section before touching that area. Add to it when a
site teaches something new.

Source: the Rui Botelho site (2026), unless noted.

---

## Content and the client

- **Never invent.** Not a result, award, client, role, audience figure,
  price or quote. A plausible invented line is a real-world error with the
  client's name on it. Unverified copy renders through `TodoNote` and is a
  row in `docs/CONTENT-REQUEST.md`; `null` in `site.ts` means "not
  confirmed", and every render site handles it.
- **Make fabrication a build error.** A content collection whose records
  state facts requires a `source` URL and the outcome fields, with no
  defaults (`src/content.config.ts`). A record without them fails
  `astro check` instead of rendering a blank.
- **The client's own account and a sourced record are different things.**
  A career story in their words can say what they remember. A results table
  needs a source per line. Do not cross-post one as the other.
- **Translations:** keep the original verbatim next to the translation in
  the data file, so the wording can be checked rather than trusted. Say on
  the page when a review is translated.
- **Reviews need written permission from each author.** Anything that names
  a diagnosis, family or money needs explicit consent, or it comes out.
- **Figures date.** Followers and reach carry the date measured and are
  refreshed with the media kit. A stale number in a pitch is worse than none.
- **Check downloadable PDFs** for personal mobile numbers and private email
  addresses before publishing. Label the link with format and size
  ("PDF, 3.3 MB"), serve it from `public/` so the name is stable, and use
  `download`.
- **Record the client's decisions where they would be undone.** A comment at
  the exact spot, with the date ("two clicks is the client's call,
  2026-09-19, here is why"), stops the next person "fixing" it.
- **One ask per page.** A closing "Let's work together" on every page turns
  the site's main CTA into wallpaper. Two commercial asks in a row is one
  too many.
- **A button's label and its destination must agree.** "Partner with us"
  lands on the form with Partnerships already selected
  (`/contact?enquiry=partnership`), not on General.
- **Decide house punctuation early** (em dashes or not, spelling variant).
  Sweeping it afterwards touches every string on the site.

## Images and cropping

- **Measure, don't eyeball.** Find where the subject's head starts as a % of
  the source, then set `object-position` from that. Verify with
  `getBoundingClientRect` at several viewports.
- **Check crops on a short viewport with motion ON.** A laptop with browser
  chrome is ~700px tall. Screenshots taken with reduced motion photograph a
  composition no visitor sees; that is how a cropped head shipped.
- **Parallax zoom eats the top of the frame.** `scale(s)` about the centre
  costs `(0.5 - 0.5/s)` of the box off the top before any drift: 5.4% at
  1.12. Keep it at ~1.06 with a ~2% drift, keep the drift symmetric and under
  half the overscale, or edges show.
- **Kill transforms where the band is taller than the image.** On phones a
  wide band can be taller than the photograph at that width; object-fit
  switches to height-driven, there is no overflow left, and the only crop
  left is the zoom, which slices off heads. Disable it below ~900px.
- **`overflow: clip`, not `hidden`, for `animation-timeline: view()`.**
  `hidden` creates a scroll container; view() then measures against it and
  the parallax silently freezes.
- **Stacked scrims bury subjects.** The header's legibility gradient plus a
  band's own top gradient covered a face that was never actually cropped.
- **Use each frame's own ratio.** A landscape shot forced into a portrait
  slot (or the reverse) cuts the subject either way. Let a landscape image
  take a wider column.
- **EXIF orientation is not applied by Astro's pipeline.** A photo flagged
  "rotate 90" renders sideways. Bake the rotation into the derivative.
- **Watch upscaling.** A 1024px-wide portrait in a full-bleed band is >2x
  upscaled on a retina screen. Ask for the camera original.
- **Hero and video poster should be different moments,** not the same shot
  twice. The poster should be the film's actual opening frame.
- **Originals stay out of git.** GitHub refuses files over 100MB and every
  clone pays for large binaries forever. Derivatives (~5MB total) in
  `src/assets`, originals in cloud storage or `docs/originals/` (ignored).

## Video (YouTube)

- **Facade:** nothing from YouTube loads until a click. Self-hosted poster,
  never YouTube's thumbnail (third-party request on every view).
- **One click with sound is usually impossible** in a cross-origin iframe on
  a site the visitor has no media history with. `allow="autoplay"` delegates
  the permission, not the sound exemption. All three tricks fail (see
  `VideoEmbed.astro`). It is a product decision: second click, muted start,
  real player up front, or self-hosting.
- **Never verify autoplay on 127.0.0.1.** Chrome trusts localhost for media.
  Headless Chromium is stricter than a real browser and headed localhost is
  more lenient: the two errors point in opposite directions. Verify in a
  headed browser against a deployed preview.
- **A test that passes locally and fails for every visitor must go.** The
  playback test did exactly that and is how the bug was reported as fixed.
- `allow` before `src`; no `loading="lazy"` on an iframe created by a click.
- **Rotated phone uploads** lose their rotation flag on YouTube and play
  sideways, pillarboxed. Nothing on the page fixes it; re-upload upright.
- **Non-16:9 films** (4:3) need their own ratio and a poster cropped to the
  frame, or a "featured" video ships with black bars.

## Logos (partner / client walls)

- `tools/logo-silhouette.py` turns any source (JPEG on white, PNG on black,
  link-share cards) into one-colour silhouettes. Key against the source's own
  background, not against black, or a light-on-grey card becomes a slab.
- Crop screenshot frames off first (`inset`): a 1px grey border keys to a
  half-opaque rectangle that becomes the bounding box.
- Pastel or thin marks need more gain, or they read as smudges.
- **Balance by cell, not per-logo multipliers.** Equal cells, three per row,
  wrapping, beat one long line where every mark is an eighth of the width.
  Square lockups get extra height; wide wordmarks cannot use it anyway.
- Ask for mono/horizontal lockups when a mark is busy at small sizes.
- **Written permission to display each mark.**

## CSS, Astro and SVG gotchas

- **Astro scoped styles stop at child components.** A class passed to a child
  lands on its root, which has no scope attribute, so the rule never matches.
  Use `:global()` anchored to a scoped ancestor:
  `.parent :global(.child-class) { }`.
- **`cqw` on the container itself resolves against the viewport,** while the
  same token inside its children resolves against the container. One token
  read in both places disagreed by 4px and silently dropped a row. Use `vw`
  when a value is read at both levels.
- **SVG `<path>` without `fill` is black,** not `currentColor`. A logo went
  invisible on a dark ground. Set `fill="currentColor"` explicitly.
- **Knockouts in a logo show whatever is behind them.** Over a photograph an
  evenodd hole shows the photo. Use separate opaque paths.
- **Negative tracking collapses word spaces** in multi-word headings. Add
  `word-spacing`.
- **Favicons cache past any header.** Version the URL (`?v=2`). Rasterise
  `apple-touch-icon.png` from the same SVG so the two cannot drift.
- **Reduced motion must zero delays too,** or staggered entrances sit
  invisible for the length of the delay.
- **Reveal needs a no-js escape:** `.no-js [data-reveal]` visible, and the
  class removed by an inline script before paint.
- **Native `<details>`** for long disclosures (full records, more reviews):
  keyboard, ARIA and find-in-page for free, content stays indexable, no JS.
- **Accordion scroll:** opening one panel closes another; if the closing one
  is above, everything moves up. Scroll after the `grid-template-rows`
  transition ends, with a timeout fallback, and `scroll-margin-top` to clear
  the header.
- **Closed panels are `inert`**, not `display:none`, to keep the transition.
  Move focus out before setting `inert`, or it drops to `<body>`.

## Contact form, Turnstile and Resend

- **Turnstile site key lives in the repo** (`site.turnstileSiteKey`). On a
  direct-upload project the build runs locally, so a dashboard variable never
  reaches it, and Astro inlines `PUBLIC_*` at build time: the form looks
  configured and silently does nothing. The key is public by design.
- **Secrets are bound when a deployment is created.** A secret added after
  the deploy is invisible to it: the dashboard lists it, `wrangler pages
  secret list` confirms it, and the endpoint still says `not_configured`.
  Set secrets first; if added after, redeploy.
- **Turnstile is account-level,** not in the zone sidebar:
  `https://dash.cloudflare.com/?to=/:account/turnstile` (`:account` is
  literal). Hostnames cover their subdomains, so the `pages.dev` project host
  covers every preview URL.
- **Turnstile does not render on localhost.** Use the test pair: site key
  `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
  They only accept each other. Never ship them.
- **The test secret answers `hostname: "example.com"`, no `action`,** and
  `metadata.result_with_testing_key: true`, for any token. A Function that
  holds the verdict to the site's hostname therefore rejects every local test
  once `site.url` is real. `functions/api/contact.ts` skips the
  action/hostname check for verdicts carrying that flag; only the test secret
  produces it. (Found while building the bootstrap, 2026-12.)
- **Turnstile will not mint a token for an automated browser,** so the happy
  path cannot be driven from Playwright. Test the Function's paths with curl
  against `wrangler pages dev`, and send one real message after deploy.
- **Dormant code hides bugs.** The submit handler referenced two undefined
  names; it never ran while the form was disabled, and only `astro check`
  knew. Live, the first enquiry would have thrown twice and sat on
  "Sending…" forever. Run `astro check` in CI and exercise the live path
  before switching it on.
- **The Function must never throw on visitor input.** An exception is a bare
  Cloudflare 500 with no code for the page to explain. Bounded body read
  (413 past 32 KB), 400 for non-object JSON (`null` once crashed it),
  outbound calls caught, every error a code with a sentence on the page.
- **A missing verdict field is not a mismatch.** Hold `action` and
  `hostname` to the expected values when present; absence means a cached page
  or a Cloudflare change, and failing it locks out every real visitor.
- **Subject derived server-side from the enquiry id,** never from a posted
  field. Reply-to is the sender.
- **Put the outcome where the eye is:** status line below the button, quiet
  at rest, a full-strength panel once used. Above the button it went unseen
  and the form looked dead.
- **On success, replace the form with its confirmation;** don't clear it.
  A blank form reads as "nothing happened".
- **Every failure message that might mean "not delivered" carries the
  mailbox,** so the visitor has a way forward.
- **Resend sends from a subdomain** (`send.<domain>`). The apex already has
  the mailbox's SPF; two SPF records on one name is a hard fail.
- **Resend's records (as of 2026-09) are a DKIM TXT and two CNAMEs, no MX.**
  Check the dashboard; this changes. In Cloudflare set the CNAMEs to
  **DNS only** (proxied fails verification silently), and enter names as
  Resend prints them: Cloudflare appends the zone, so a full name becomes
  `x.domain.com.domain.com`. Take the optional `p=none` DMARC; skip "Enable
  Receiving".
- The `from` domain must be exactly the verified one, or every send is
  rejected.

## DNS and the mailbox

- **The MX and SPF records are the mailbox.** Before moving nameservers,
  confirm the new zone has them all; without them mail bounces (it does not
  queue). Prove the mailbox works after the move before doing anything else.
- Cloudflare's import usually copies them; check anyway.
- `fwdN.<registrar>` hostnames can serve hosted mailboxes as well as
  forwarding; the name alone is not a misconfiguration.
- Remove the registrar's parking A records; the Pages custom domain replaces
  them.

## Cloudflare Pages

- **Decide Git integration vs direct upload up front.** `wrangler pages
  project create` only makes direct-upload projects, and they cannot be
  converted. Direct upload means a push publishes nothing; every release is
  `wrangler pages deploy`, and `--branch main` is production.
- Pass `--commit-hash` and `--commit-message` on every deploy, or the
  deployment list has no provenance.
- **`_headers`: never repeat a path pattern.** Two `/*` blocks do not merge;
  the last wins. Masked because Pages sends nosniff and Referrer-Policy by
  default. `wrangler pages dev` applies both (more lenient than the edge) and
  `astro preview` applies none: verify with curl on a real deployment.
- **A real 404 needs `src/pages/404.astro`.** Without it Pages serves the
  homepage with 200 for every unknown URL (soft 404s).
- **The `pages.dev` alias serves production** with none of the zone's WAF or
  rate limits. `functions/_middleware.ts` 301s the bare alias (three labels)
  to the real origin; previews (four labels) keep working.
  `public/_routes.json` keeps static assets out of the Function, so a page
  view is one invocation (free plan: 100,000/day).
- `./functions` is picked up by `wrangler pages deploy dist` from the working
  directory; the log says "Uploading Functions bundle".
- **`www` → apex is a zone Redirect Rule,** not `_redirects` (which only
  matches paths). Proxied `A www 192.0.2.1` plus a dynamic 301.
- **HSTS** six months with `includeSubDomains` once every subdomain is
  HTTPS-only. `preload` later; it takes months to undo.
- **Canonical and `og:url` come from `site`,** never the request, so
  previews advertise production and cannot be indexed in its place.
- `.nvmrc` pins Node to the Pages build image default (22.16.0 in 2026);
  CI reads the same file. Re-check the image default when starting a site.
- Do not point `robots.txt` at a sitemap that does not exist.
- GitHub Actions: use the `@v5` actions (Node 24); `@v4` runs on a
  deprecated runtime.

## Testing

- Playwright's server runs on **4325**, not 4321, and **never reuses** an
  existing server: a stale build reported green is worse than a failure,
  and sharing 4321 with `astro dev` kills someone's dev server.
- Five viewports as separate projects (390, 768, 1024, 1440, 1920).
- Chromium runs with `--autoplay-policy=document-user-activation-required`,
  the policy a real visitor has.
- **Emulate reduced motion before `page.goto`, not after.** Switching after
  load does not stop reveal transitions already running, and axe then reports
  text caught mid-fade as a contrast failure, intermittently. (Found building
  the bootstrap, 2026-12.)
- axe must scan **with the mobile menu open**; the closed panel is inert and
  otherwise never checked.
- **Guard tests against passing vacuously:** a loop over links should also
  assert it found some.
- Hold invariants, not values: "enabled submit, challenge and a promise of
  delivery appear together or not at all".
- Once a page has no placeholders left, add a test that keeps it that way
  (no "Content needed", no Lorem, the key claims render).
- **Look at the screenshots.** Crops and composition cannot be asserted.

## Security

- Never prefix a secret with `PUBLIC_`; Astro inlines it into the bundle.
- `.env`, `.dev.vars` are ignored; `.env.example` is the only env file in
  git and holds no values.
- CSP allows `'unsafe-inline'` scripts/styles for the no-js bootstrap,
  JSON-LD and Astro's inline styles; per-build hashes break silently. Every
  third party is a deliberate CSP edit.
- Logs never contain names, emails or message bodies; status codes only.
- JSON-LD carries only verified facts.

## Performance

- Static by default; the starter ships ~1 KB of gzipped JS.
- CSS first (transitions, scroll-driven animations); GSAP only where a CSS
  version cannot do it.
- Self-hosted variable fonts, `latin-ext` behind `unicode-range`, preload
  only the above-the-fold file.
- `astro:assets` for every image: AVIF/WebP, sized, lazy below the fold,
  `priority` only for the LCP image.
- No third-party social widgets (Instagram embeds and the like).
