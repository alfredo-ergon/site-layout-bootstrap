---
name: accessibility-review
description: Review user-facing changes for WCAG 2.2 AA.
---

Check, for every changed page and component:

- Keyboard: every action reachable, visible focus ring, logical order, no
  trap. Skip link works. Escape closes menus and dialogs and returns focus.
- Contrast: text >= 4.5:1, large text and UI parts >= 3:1. `npm run identity`
  covers the tokens; check any new pairing (text over photographs, state
  colours) by hand.
- Semantics: one `h1`, no skipped heading levels, landmarks, lists as lists,
  buttons for actions and links for navigation.
- Images: meaningful `alt`, or `alt=""` for decoration. Placeholders are
  `role="presentation"`.
- Forms: visible labels, `autocomplete`, errors announced (`role="status"`),
  outcome shown where the eye already is.
- Targets: 44×44 for anything tapped (the suite checks 44px height).
- Hidden UI: closed panels `inert`; scan them in their open state too.
- Motion: `prefers-reduced-motion` drops movement and delays; content never
  starts invisible without a no-js and reduced-motion escape.
- Media: captions and a transcript for self-hosted video; a named play
  button for embeds.
- Language: `lang` on `<html>`, and on passages in another language.

Then run `npm test` and read any axe output in full.
