# Deployment: Cloudflare Pages

```
GitHub repo  ->  Cloudflare Pages  ->  <domain>
                 (build + host)        (DNS, SSL, CDN)
```

Static site plus two Pages Functions: `functions/_middleware.ts` (one public
origin) and `functions/api/contact.ts` (the form). The reasons behind every
step are in docs/LESSONS.md.

Never deploy production without approval.

---

## Verified state

Fill in as facts are confirmed. No secrets, no personal email addresses or
phone numbers, no account IDs in a public repository.

| Item | State | Checked |
| --- | --- | --- |
| Domain | registrar, expiry | |
| DNS | nameservers | |
| Mailbox | provider, address | |
| Pages project | name, Git integration or direct upload | |
| Custom domain | attached? | |
| Turnstile | widget mode, hostnames | |
| Resend | verified sending domain | |
| Pages secrets | which, on which environment | |

---

## 1. Moving DNS to Cloudflare

The mailbox must survive this.

1. Record the current MX, SPF (TXT) and any DKIM/DMARC records:
   ```bash
   nslookup -type=mx <domain> 1.1.1.1
   nslookup -type=txt <domain> 1.1.1.1
   ```
2. Cloudflare → **Add a site** → `<domain>` → Free.
3. Check the imported records contain every record from step 1. Add any
   that are missing. Delete the registrar's parking `A` records.
4. At the registrar, replace the nameservers with Cloudflare's two.
5. Wait for the zone to show **Active**, then repeat the lookups from step 1
   and send a test message to the mailbox. Only then continue.

## 2. Pages project

Decide first: **Git integration** (push to `main` deploys) or **direct
upload** (every release is a `wrangler` command). `wrangler pages project
create` only makes direct-upload projects, and they cannot be converted.

Git integration, from the dashboard: **Workers & Pages → Create → Pages →
Connect to Git**.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | Astro |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node | from `.nvmrc` |

With Git integration the build runs on Cloudflare, so values in `site.ts`
are still the only build-time configuration; nothing here reads build
variables.

## 3. Custom domain and `www`

1. Pages project → **Custom domains** → add `<domain>`. Cloudflare creates
   the record when the zone is in the same account.
2. `www`: DNS `A www 192.0.2.1`, **Proxied**. Then **Rules → Redirect
   Rules**: hostname equals `www.<domain>` → dynamic
   `concat("https://<domain>", http.request.uri.path)`, 301, preserve query
   string.

Attach the domain **before** the first production deploy that has the real
`site.url`: from then on the middleware redirects the `pages.dev` alias to
it.

## 4. Turning the contact form on

It ships dormant: with no secrets `/api/contact` answers **503
`not_configured`**, and with no site key the page is a design preview.

### Resend

1. **Add domain** → `send.<domain>` (a subdomain: the apex SPF belongs to
   the mailbox).
2. Add the records Resend shows in **Cloudflare DNS**, exactly as printed
   (Cloudflare appends the zone to the name). CNAMEs **DNS only**. Take the
   optional `_dmarc` `p=none`. Skip "Enable Receiving".
3. Wait for **Verified**.
4. **API Keys → Create**, Sending access only → `RESEND_API_KEY`.
5. `site.mailFrom = "noreply@send.<domain>"`, `site.email = "<inbox>"`.

### Turnstile

1. `https://dash.cloudflare.com/?to=/:account/turnstile` → add widget,
   **Managed**, hostnames `<domain>` and `<project>.pages.dev`.
2. Site key → `site.turnstileSiteKey` (committed; it is public).
3. Secret key → `TURNSTILE_SECRET_KEY`.

### Secrets

Pages project → **Settings → Variables and secrets**, type **Secret**, for
Production and Preview:

| Name | Value |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Turnstile secret |
| `RESEND_API_KEY` | Resend key |

Set them **before** the deploy that needs them. Added afterwards, they do not
reach the running deployment: redeploy.

### Proving the form

Locally, with the test keys:

```bash
# .dev.vars (git-ignored)
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
RESEND_API_KEY=re_test_placeholder
# only needed while site.email / site.mailFrom are still null:
CONTACT_TO=inbox@example.com
CONTACT_FROM=Site <noreply@send.example.com>

npm run build && npx wrangler pages dev ./dist --port 8788
```

```bash
URL=http://localhost:8788/api/contact
curl -s -X POST $URL -H 'content-type: application/json' -d 'null'                    # 400 bad_request
curl -s -X POST $URL -H 'content-type: application/json' -d '{"name":"T","email":"t@example.com","message":"short","enquiry":"general","token":"x"}'   # 400 invalid
curl -s -X POST $URL -H 'content-type: application/json' -d '{"name":"T","email":"t@example.com","message":"Long enough to pass.","enquiry":"general"}'  # 400 challenge_missing
curl -s -X POST $URL -H 'content-type: application/json' -d '{"name":"T","email":"t@example.com","message":"Long enough to pass.","enquiry":"general","token":"XXXX.DUMMY.TOKEN.XXXX"}'  # reaches Resend; 502 send_failed with a fake key proves the chain
curl -sI -H 'Host: myproject.pages.dev' http://localhost:8788/contact/ | grep -i '^location'   # 301 to site.url (once it is a real domain)
```

These were run against the bootstrap itself on 2026-12-28 and behaved as
commented.

After the production deploy: send one real message through the form, confirm
it arrives, and reply to it to confirm reply-to reaches the sender.

## 5. Deploying

```bash
npm run verify        # never deploy a red suite
npm run build
```

**Git integration:** merge to `main`.

**Direct upload:**

```bash
npx wrangler pages deploy dist \
  --project-name <project> \
  --branch main \
  --commit-hash "$(git rev-parse HEAD)" \
  --commit-message "$(git log -1 --format=%s)"
```

`--branch main` is production. Any other branch name makes a preview URL
and leaves production alone: the safe way to show work in progress.

## 6. Verifying a deployment

`astro preview` does not apply `_headers` and has no Functions. Check the
real edge:

```bash
curl -sI https://<domain>/ | grep -iE 'content-security-policy|strict-transport|x-frame|x-content-type|referrer-policy'
curl -sI https://<domain>/no-such-page | head -1                                  # 404
curl -sI https://<project>.pages.dev/contact/ | grep -iE '^HTTP|^location'       # 301 to <domain>
curl -sI https://www.<domain>/ | grep -iE '^HTTP|^location'                       # 301 to apex
```

Then open every page at phone and desktop width in a real browser, with the
console open: no errors, no CSP violations, the video facade plays, the form
sends.
