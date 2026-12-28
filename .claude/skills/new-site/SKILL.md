---
name: new-site
description: Use when starting a new website from this bootstrap ("kick off this site", "set up the new project"), or when site.ts, astro.config.mjs or CLAUDE.md still hold KICKOFF placeholders.
---

# Kickoff

Follow `docs/NEW-SITE.md` top to bottom. It is the checklist; this skill is
how to run it.

1. **Ask for what only the user knows**, in one round of up to four
   questions: client and site name, domain, goals and audience, the pages
   they expect, enquiry types. Do not invent any of it; leave a KICKOFF
   placeholder where the answer is "not yet".
2. **Fill section 1** of NEW-SITE.md: `package.json` name, `site.ts`,
   `astro.config.mjs`, `robots.txt`, `navigation.ts`, `enquiryRoutes`, and
   the KICKOFF sections of CLAUDE.md. Remove the "Started from
   site-bootstrap" note from CLAUDE.md once its sections are filled.
3. **Identity:** hand over to the `brand-identity` skill. No page design
   before it is approved.
4. **Content:** turn the agreed pages into rows of `docs/CONTENT-REQUEST.md`
   (skill `content-accuracy`), and give the user the list to send.
5. **Services:** walk section 4 with the user. Facts go in
   `docs/DEPLOYMENT.md` "Verified state"; secrets never go anywhere in the
   repo.
6. Run `npm run verify` and report the result plainly.

# Keep

The engineering is already proven: header/menu behaviour, contact form and
Function, middleware, `_headers`, tests, CI. Change their look freely; change
their behaviour only for a reason, and read docs/LESSONS.md first.

# Replace

The starter pages and the IDENTITY tokens. They are a wireframe, not a
design.
