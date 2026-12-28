/**
 * Site-wide facts. Everything a new site has to change lives here first.
 *
 * `null` means "not yet verified" and every render site handles it explicitly.
 * Nothing here may be guessed: an invented social handle or mailbox is a
 * real-world error that sends people to the wrong place, not a placeholder.
 */
export const site = {
  /**
   * Where the visual identity stands. Read by scripts/check-identity.mjs and
   * by the draft banner in BaseLayout.
   *
   *   "starter"  - the neutral bootstrap look. A visible DRAFT banner renders
   *                on every page, and no production deploy should happen.
   *   "defined"  - docs/BRAND.md is approved and the tokens in
   *                src/styles/global.css are this site's own. The identity
   *                check then FAILS if the palette or display font collides
   *                with a past site in docs/past-sites/registry.json.
   */
  identityStatus: "starter" as "starter" | "defined",

  /** KICKOFF: display name, used in og:site_name, the header and the footer. */
  name: "Site Name",
  /** KICKOFF: production origin. Must match `site` in astro.config.mjs. */
  url: "https://example.com",
  description: "One sentence on who this is and what a visitor can do here.",
  /** BCP 47 for <html lang>. */
  locale: "en",
  /** Open Graph locale. */
  ogLocale: "en_GB",
  /** schema.org type for the JSON-LD block: "Person" or "Organization". */
  entityType: "Organization" as "Person" | "Organization",
  /** Browser UI colour. Set it to the identity's ground colour. */
  themeColor: "#f4f4f2",
  /** Path under public/ for the 1200x630 share image, once one exists. */
  ogImage: null as string | null,
  ogImageAlt: "",

  /**
   * The single mailbox every enquiry is delivered to. The type travels in the
   * subject line (see `subjectFor`), not in a routed address.
   */
  email: null as string | null,
  /**
   * The verified Resend sending address. Use a SUBDOMAIN of the site domain
   * (e.g. noreply@send.example.com): Resend publishes its own SPF on whatever
   * it verifies, and two SPF records on one name is a hard fail for the
   * mailbox on the apex. See docs/DEPLOYMENT.md.
   */
  mailFrom: null as string | null,
  /** Handle only, no @. Rendered as a link only when set. */
  instagram: null as string | null,
  /** Legal entity for the copyright line. Falls back to `name`. */
  legalEntity: null as string | null,

  /**
   * Turnstile site key. `null` keeps the contact form a labelled design
   * preview with the submit disabled.
   *
   * It lives here, committed, not in an environment variable. A direct-upload
   * Pages project builds on a developer machine, so a dashboard variable never
   * reaches the build, and Astro inlines PUBLIC_* at build time: the form would
   * look configured and silently do nothing. A site key is public by design;
   * Turnstile enforces which hostnames may use it.
   */
  turnstileSiteKey: null as string | null,
};

/**
 * Enquiry types.
 *
 * One mailbox takes everything, so the type has to travel in the subject line:
 * that is what makes the inbox filterable. `subject` is the prefix; the
 * sender's name is appended at send time. Each id is also the `?enquiry=` value
 * every deep link into the form uses.
 *
 * KICKOFF: replace with this site's own offers. Keep `general` first.
 */
export const enquiryRoutes = [
  { id: "general", label: "General", subject: "General enquiry" },
  { id: "project", label: "New project", subject: "Project enquiry" },
  { id: "press", label: "Press", subject: "Press enquiry" },
] as const;

export type EnquiryId = (typeof enquiryRoutes)[number]["id"];

/** The default when no type is chosen, and the fallback for an unknown id. */
export const defaultEnquiry = enquiryRoutes[0];

/**
 * The subject line the mail transport sends.
 *
 * Derived from the id server-side, never from anything the browser posts: a
 * form field is attacker-controlled, and mailbox rules would be trusting it.
 */
export function subjectFor(id: string, senderName?: string): string {
  const route = enquiryRoutes.find((r) => r.id === id) ?? defaultEnquiry;
  const name = senderName?.trim();
  return name ? `${route.subject}: ${name}` : route.subject;
}
