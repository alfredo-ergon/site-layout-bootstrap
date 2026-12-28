import { enquiryRoutes, site, subjectFor } from "../../src/data/site";

/**
 * Contact form delivery: a Cloudflare Pages Function, shipped with the same
 * deploy as the site. Three things happen here and nowhere else:
 *
 * 1. Turnstile is verified server-side, and the verdict is held to this
 *    form's action and this site's hostname, so a token minted elsewhere
 *    cannot be spent here.
 * 2. The subject is DERIVED from the posted enquiry id, never taken from a
 *    field. A posted subject is attacker-controlled.
 * 3. Reply-to is the sender, so a reply goes to the person, not the relay.
 *
 * Without its secrets it returns 503 and says so rather than accepting a
 * message and dropping it.
 *
 * Every failure returns a JSON `error` code, and every code has a sentence in
 * src/scripts/contact.ts. Nothing throws on visitor input: an exception
 * surfaces as a bare Cloudflare 500 with no code to explain, which the visitor
 * sees as a form that did nothing.
 */

interface Env {
  RESEND_API_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  /** Overrides for staging. Default to the addresses in data/site.ts. */
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
}

const LIMITS = { name: 120, email: 254, organisation: 160, message: 5000 } as const;

/**
 * Well above the largest honest submission (every field at its limit plus a
 * Turnstile token is under 12 KB even in four-byte characters). Past this it
 * is not a form post, and it is refused before it is read into memory.
 */
const MAX_BODY_BYTES = 32 * 1024;

const TURNSTILE_VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const RESEND_SEND = "https://api.resend.com/emails";

/** Must match `data-action` on the widget in src/pages/contact.astro. */
const TURNSTILE_ACTION = "contact";

/**
 * Where a challenge may legitimately be solved. Turnstile enforces its own
 * hostname list when the widget renders; checking the verdict as well means a
 * token minted on a preview or the pages.dev alias cannot be spent against
 * production. localhost is `wrangler pages dev`.
 */
const CHALLENGE_HOSTS = new Set([new URL(site.url).hostname, "localhost", "127.0.0.1"]);

/**
 * Typed locally rather than through @cloudflare/workers-types: this touches
 * the Request and the env bindings, and a types-only dependency for that is
 * more surface than it earns. Widen it the day this needs waitUntil or KV.
 */
interface PagesContext {
  request: Request;
  env: Env;
}

/** The fields of the siteverify response this function reads. */
interface TurnstileVerdict {
  success?: boolean;
  action?: string;
  hostname?: string;
  "error-codes"?: string[];
  metadata?: { result_with_testing_key?: boolean };
}

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

/** Deliberately loose. Anything stricter rejects addresses that work. */
const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** C0 controls and DEL, keeping tab, newline and carriage return. */
// eslint-disable-next-line no-control-regex
const CONTROL = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g;

const clean = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(CONTROL, "").trim().slice(0, max) : "";

/** Single-line fields. The name becomes part of the subject, which is one line. */
const line = (value: unknown, max: number): string =>
  clean(value, max).replace(/[\r\n\t]+/g, " ").trim();

/**
 * Reads the body up to `max` bytes and stops. `request.text()` would buffer
 * whatever was sent before the size could be checked. Null when over.
 */
async function readBounded(request: Request, max: number): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

export const onRequestPost = async ({ request, env }: PagesContext): Promise<Response> => {
  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET_KEY) {
    return json({ error: "not_configured" }, 503);
  }

  /* Declared length first, so an honest oversize is refused without a read;
     the bounded read then covers chunked bodies and lying headers. */
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return json({ error: "too_large" }, 413);

  let raw: string | null;
  try {
    raw = await readBounded(request, MAX_BODY_BYTES);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  if (raw === null) return json({ error: "too_large" }, 413);

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  /* JSON.parse happily returns null, a number or an array; reading `.name`
     off null is the input that once threw. */
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return json({ error: "bad_request" }, 400);
  }
  const fields = payload as Record<string, unknown>;

  const name = line(fields.name, LIMITS.name);
  const email = line(fields.email, LIMITS.email);
  const organisation = line(fields.organisation, LIMITS.organisation);
  const message = clean(fields.message, LIMITS.message);
  const enquiry = line(fields.enquiry, 40);
  const token = line(fields.token, 4096);

  const known = enquiryRoutes.some((route) => route.id === enquiry);
  if (!name || !looksLikeEmail(email) || message.length < 10 || !known) {
    return json({ error: "invalid" }, 400);
  }
  if (!token) return json({ error: "challenge_missing" }, 400);

  let verdict: TurnstileVerdict;
  try {
    const verification = await fetch(TURNSTILE_VERIFY, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        remoteip: request.headers.get("CF-Connecting-IP") ?? undefined,
      }),
    });
    verdict = (await verification.json()) as TurnstileVerdict;
  } catch (error) {
    /* Turnstile unreachable or not answering JSON. Distinct from a failed
       challenge: the visitor did nothing wrong and should retry shortly. */
    console.error("turnstile siteverify unavailable", error);
    return json({ error: "challenge_unavailable" }, 502);
  }

  if (!verdict.success) {
    console.warn("turnstile rejected token", verdict["error-codes"] ?? []);
    return json({ error: "challenge_failed" }, 403);
  }
  /* Held to the documented fields when PRESENT. Absence is not a mismatch:
     nobody but Cloudflare writes this response, so a missing field means a
     widget rendered without data-action (a page cached from before it was
     added) or a change on their side, and treating it as failure would lock
     every real visitor out. */
  /* Cloudflare's test secret answers every token with hostname "example.com"
     and no action, flagged result_with_testing_key. Without this exception the
     whole local path dead-ends at challenge_failed the moment site.url is a
     real domain. It cannot weaken production: only the test secret produces
     that flag, and the test secret never goes on a deployed project. */
  const testing = verdict.metadata?.result_with_testing_key === true;
  const wrongAction =
    !testing && verdict.action !== undefined && verdict.action !== TURNSTILE_ACTION;
  const wrongHost =
    !testing && verdict.hostname !== undefined && !CHALLENGE_HOSTS.has(verdict.hostname);
  if (wrongAction || wrongHost) {
    console.warn("turnstile token from another context", {
      action: verdict.action,
      hostname: verdict.hostname,
    });
    return json({ error: "challenge_failed" }, 403);
  }

  const to = env.CONTACT_TO ?? site.email;
  const from = env.CONTACT_FROM ?? (site.mailFrom ? `${site.name} website <${site.mailFrom}>` : null);
  if (!to || !from) return json({ error: "not_configured" }, 503);

  const label = enquiryRoutes.find((route) => route.id === enquiry)?.label ?? enquiry;
  const body = [
    `Enquiry type: ${label}`,
    `Name: ${name}`,
    `Email: ${email}`,
    organisation ? `Organisation: ${organisation}` : null,
    "",
    message,
    "",
    `Sent from ${site.url}`,
  ]
    .filter((entry) => entry !== null)
    .join("\n");

  let sent: Response;
  try {
    sent = await fetch(RESEND_SEND, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: subjectFor(enquiry, name),
        text: body,
      }),
    });
  } catch (error) {
    console.error("resend unreachable", error);
    return json({ error: "send_failed" }, 502);
  }

  if (!sent.ok) {
    /* Status only in the log: the response body can echo the fields, which
       are someone's name and email. */
    console.error("resend refused the message", sent.status);
    return json({ error: "send_failed" }, 502);
  }

  return json({ ok: true }, 200);
};
