---
name: brand-identity
description: Use before designing or restyling any page, and whenever choosing colours, typefaces, layout, imagery or motion for this site. Builds a distinct identity for this client in docs/BRAND.md and keeps it from repeating any past site.
---

# Goal

A site that could only belong to this client. The bootstrap supplies the
engineering; the look is designed here, from the subject, every time.

# Hard rules

- No page design until `docs/BRAND.md` is approved and `identityStatus` in
  `src/data/site.ts` is `"defined"`.
- Never invent facts about the client while researching. Ask, or mark it
  unknown.
- The new identity must differ from every site in
  `docs/past-sites/registry.json` on at least 4 of the 10 axes in BRAND.md
  section 7, including at least one of: ground, type genre, layout grammar.
- None of a past site's `signatures` may reappear, even restyled.
- `npm run identity` must pass with `identityStatus: "defined"`.

# Defaults to resist

These are what comes out when nobody decides. Treat each as a choice that
needs a reason from the brief, never as a starting point.

- "Premium dark": near-black ground, condensed uppercase heavy display, one
  red/orange accent, film grain, mono uppercase micro-labels, numbered
  eyebrows, full-bleed photo headers with parallax. (This is the Rui Botelho
  site.)
- Generic AI/SaaS: purple-blue gradients, glassmorphism, Inter or a system
  font for everything, soft rounded cards with drop shadows, emoji icons,
  three-column feature grids, centred hero with two buttons.
- Template editorial: big serif headline, beige ground, thin rules, and
  nothing else.

# Process

1. **Read the material.** CLAUDE.md goals and audience; the client's logo,
   existing colours, photography, print, social. Note quality and quantity
   of imagery honestly: it decides whether the design can lean on photos.
2. **Interview, briefly.** If BRAND.md sections 1-6 cannot be filled from the
   material, ask the user. Up to four questions at once, each answerable in a
   line: who are the peers to stand apart from, three words it must feel
   like, three it must not, references they love.
3. **Write BRAND.md sections 1-6.**
4. **Read the registry.** List each past site's roles, fonts and signatures.
5. **Propose three directions** that differ from each other and from the
   registry. For each: a name, two sentences of intent, the 10-axis row,
   a palette (hex, by role) with contrast checked, a type pairing with
   source and licence, the signature device, and what it borrows from the
   subject (place, craft, era, material, sport, product). Present them side
   by side; a quick static mock per direction (one hero + one section) helps
   the client choose. Do not pre-select one.
6. **On approval**, complete BRAND.md 7-10, then:
   - replace the IDENTITY block in `src/styles/global.css`, keeping the
     token names (the check script reads them);
   - self-host the fonts (`public/fonts/`, `@font-face` with
     `unicode-range`, preload the above-the-fold file);
   - set `themeColor`, then `identityStatus: "defined"`;
   - run `npm run identity` and fix until it passes;
   - only then design pages, from BRAND.md, replacing the starter pages
     rather than restyling them.
7. **Restyle the shared components** (header, footer, contact, TodoNote,
   AssetSlot, VideoEmbed) to the identity. Keep their behaviour and ARIA.

# Contrast

Hard constraint, not a guideline. Text tokens >= 4.5:1 on ground and
surface. An accent under 4.5:1 is for graphics (rules, dots, focus rings)
and display type >= 24px only, never body text. When colour signals state,
put it on a rule or dot and keep the text in a text token.

# Motion

Pick a motion signature that fits the character, from the `emil-design-eng` skill's
curves and durations. Reduced motion keeps opacity and colour, drops
movement, and zeroes delays. Scroll-linked effects use CSS
`animation-timeline` with `@supports`, not scroll listeners. Read
docs/LESSONS.md "Images and cropping" before any parallax or zoom on photos.

# After launch

Add the site to `docs/past-sites/registry.json` in the **bootstrap** repo:
`roles` (ground, surface, text, accent as hex), `fonts` (display, text), and
`signatures` (the devices someone would recognise it by). That is what stops
the next site repeating this one.
