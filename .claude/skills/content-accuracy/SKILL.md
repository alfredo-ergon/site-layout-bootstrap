---
name: content-accuracy
description: Use whenever adding or editing biography, career, client, partner, press, service, pricing or commercial content, or any claim about a real person or organisation.
---

Verify every factual claim. Unverified copy renders through `TodoNote` and is
a row in `docs/CONTENT-REQUEST.md`.

Never invent: titles, results, dates, roles, employers, clients, partners,
logos, prices, rates, audience or social metrics, press coverage, quotes or
testimonials.

- `null` in `src/data/site.ts` means "not confirmed". Handle it at the
  render site; never fill it with a plausible guess.
- Facts that can be checked (results, awards, appearances) go through a
  content collection whose schema requires a `source` URL.
- The client's own account of their story is quoted as theirs. A table of
  records needs a source per line. Keep the two apart.
- Translations: keep the original verbatim beside the translation in the
  data file; say on the page when a quote is translated.
- Edits to the client's words: only spelling, agreed house punctuation and
  obvious typos. Note them in the commit.
- Reviews: written permission from each author before publishing. Health,
  family or money details need explicit consent.
- Figures that date carry the date they were measured.
- JSON-LD and meta tags carry only verified facts.
