/**
 * Contact form: enquiry routing and submission.
 *
 * Progressive enhancement: without JS the form still renders with General
 * selected and its subject shown. The server derives the subject from the
 * posted id; nothing here is trusted for that.
 */
import { site } from "../data/site";

/**
 * Deep links. Every "enquire about X" CTA points at /contact?enquiry=<id>.
 * Landing on a form with the wrong type selected makes the visitor redo a
 * choice they already made, so the parameter selects the matching radio and
 * brings the form into view.
 */
export function initContactForm(): void {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  if (!form) return;

  const radios = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="enquiry"]'));
  if (radios.length === 0) return;

  const preview = form.querySelector<HTMLElement>("[data-subject-preview]");

  const syncPreview = () => {
    const checked = radios.find((radio) => radio.checked);
    if (preview && checked?.dataset.subject) preview.textContent = checked.dataset.subject;
  };

  radios.forEach((radio) => radio.addEventListener("change", syncPreview));

  // Back-navigation can restore a different radio than the one rendered, so
  // reflect the live state before reading the URL.
  syncPreview();

  const requested = new URLSearchParams(location.search).get("enquiry");
  const match = requested ? radios.find((radio) => radio.value === requested) : undefined;

  // An unknown value is ignored rather than cleared: a stale or mistyped link
  // must still land on a usable form.
  if (!match) return;

  match.checked = true;
  syncPreview();

  // preventScroll, then scroll deliberately: focus() alone jumps the control
  // under the fixed header. html { scroll-padding-top } clears it, and the CSS
  // already turns smooth scrolling off under reduced motion.
  match.focus({ preventScroll: true });
  form.scrollIntoView({ block: "start" });
}

/** The hidden input the Turnstile widget injects into its form. */
const TOKEN_FIELD = "cf-turnstile-response";

/**
 * What the visitor is told, keyed by the `error` code the Function returns.
 * Every code in functions/api/contact.ts must appear here. `send_failed` is
 * also the fallback for anything unrecognised: the honest reading of an
 * unknown failure is that nothing arrived. Where the message may not have
 * arrived, the sentence carries the mailbox, because a dead end is how an
 * enquiry is actually lost.
 */
const DIRECT = site.email ? ` Email ${site.email} directly.` : "";

export const MESSAGES: Record<string, string> = {
  not_configured: `This form is not connected yet.${DIRECT}`,
  bad_request: "That did not come through. Try sending it again.",
  invalid: "Check the fields: a name, a working email, and a message of at least ten characters.",
  too_large: "That is too long to send. Shorten the message and try again.",
  challenge_missing: "Complete the challenge above the button, then send again.",
  challenge_failed: "The challenge did not pass. Try it once more.",
  challenge_unavailable: `The challenge could not be checked just now. Try again in a moment.${DIRECT}`,
  send_failed: `That did not send.${DIRECT}`,
  network: `No connection, so nothing was sent.${DIRECT}`,
};

/**
 * Submission. Only binds when the form is live: an unconfigured build has a
 * disabled submit and no challenge, and must stay a design preview rather
 * than posting into a void.
 */
export function initContactSubmit(): void {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  const submit = form?.querySelector<HTMLButtonElement>("[data-contact-submit]");
  if (!form || !submit || submit.disabled) return;

  const statusText = form.querySelector<HTMLElement>("[data-status-text]");
  const status = form.querySelector<HTMLElement>("[data-status]");

  const say = (text: string, state: "idle" | "sending" | "sent" | "error") => {
    if (statusText) statusText.textContent = text;
    if (status) status.dataset.state = state;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();

    /* The form carries novalidate so this handler always runs; the browser's
       own validation is then asked for explicitly. */
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    submit.disabled = true;
    say("Sending…", "sending");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: value("name"),
          email: value("email"),
          organisation: value("organisation"),
          message: value("message"),
          enquiry: value("enquiry"),
          token: value(TOKEN_FIELD),
        }),
      });

      if (response.ok) {
        /* Replace the form with its confirmation rather than clearing it: a
           blank form after sending reads as though nothing happened. */
        say("Sent. You will hear back at the address you gave.", "sent");
        form.querySelectorAll("input, textarea, button").forEach((el) => {
          (el as HTMLInputElement).disabled = true;
        });
        return;
      }

      const body = (await response.json().catch(() => ({}))) as { error?: string };
      say(MESSAGES[body.error ?? ""] ?? MESSAGES.send_failed, "error");
      submit.disabled = false;
      window.turnstile?.reset();
    } catch {
      say(MESSAGES.network, "error");
      submit.disabled = false;
      window.turnstile?.reset();
    }
  });
}

declare global {
  interface Window {
    turnstile?: { reset: (widget?: string) => void };
  }
}
