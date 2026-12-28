import { test, expect } from "@playwright/test";
import { enquiryRoutes, site } from "../../src/data/site";
import { PAGES } from "../pages";

/**
 * Enquiry routing. Every commercial CTA is a deep link into this form, so a
 * broken parameter is a lost enquiry, and nobody notices until a month of
 * them has gone missing.
 */
const [first, second] = enquiryRoutes;

test.describe("contact: enquiry routing", () => {
  test("a deep link arrives with that enquiry type selected", async ({ page }) => {
    test.skip(!second, "only one enquiry route");
    await page.goto(`/contact?enquiry=${second.id}`);

    await expect(page.locator(`#enquiry-${second.id}`)).toBeChecked();
    await expect(page.locator(`#enquiry-${first.id}`)).not.toBeChecked();
    await expect(page.locator("[data-subject-preview]")).toHaveText(second.subject);
  });

  test("the deep link lands on the form, not the top of the page", async ({ page }) => {
    test.skip(!second, "only one enquiry route");
    await page.goto(`/contact?enquiry=${second.id}`);

    await expect(page.locator(`#enquiry-${second.id}`)).toBeFocused();
    await expect(page.locator("#enquiry-form")).toBeInViewport();
  });

  test("without a parameter the form opens on the default", async ({ page }) => {
    await page.goto("/contact");
    await expect(page.locator(`#enquiry-${first.id}`)).toBeChecked();
    await expect(page.locator("[data-subject-preview]")).toHaveText(first.subject);
  });

  test("an unknown enquiry type still leaves a usable form", async ({ page }) => {
    await page.goto("/contact?enquiry=not-a-real-route");
    await expect(page.locator(`#enquiry-${first.id}`)).toBeChecked();
    await expect(page.locator("[data-subject-preview]")).toHaveText(first.subject);
  });

  test("choosing a type rewrites the subject the message will carry", async ({ page }) => {
    const last = enquiryRoutes[enquiryRoutes.length - 1];
    await page.goto("/contact");
    await page.locator(`label[for='enquiry-${last.id}']`).click();
    await expect(page.locator(`#enquiry-${last.id}`)).toBeChecked();
    await expect(page.locator("[data-subject-preview]")).toHaveText(last.subject);
  });

  test("the live state and the page agree", async ({ page }) => {
    await page.goto("/contact");
    const submit = page.locator("[data-contact-submit]");
    const status = page.locator("[data-status-text]");

    /* The invariant: an enabled submit, a challenge to clear, and a status
       line promising delivery all appear together, or none of them do. A
       build that enables the button without the challenge, or promises
       delivery it cannot make, loses real enquiries silently. */
    if (site.turnstileSiteKey) {
      await expect(submit).toBeEnabled();
      await expect(page.locator(".cf-turnstile")).toHaveAttribute("data-sitekey", site.turnstileSiteKey);
      await expect(status).toContainText(/inbox/i);
    } else {
      await expect(submit).toBeDisabled();
      await expect(page.locator(".cf-turnstile")).toHaveCount(0);
      await expect(status).toContainText(/preview/i);
    }
  });

  test("the delivery endpoint never accepts a message here", async ({ request }) => {
    /* astro preview has no Functions runtime, so the route 404s. What matters
       is that it is never a 2xx: that would mean an enquiry accepted and
       dropped. The Function's own paths are exercised against `wrangler pages
       dev` (docs/DEPLOYMENT.md, "Proving the form"). */
    const response = await request.post("/api/contact", {
      data: { name: "Ana", email: "ana@example.com", message: "Long enough to pass.", enquiry: first.id },
      failOnStatusCode: false,
    });
    expect(response.ok()).toBe(false);
  });

  test("every ?enquiry= link on the site names a route the form has", async ({ page }) => {
    const known = enquiryRoutes.map((route) => route.id as string);

    for (const { path } of PAGES) {
      await page.goto(path);
      // Collapsed or inert panels are still in the DOM, and their CTAs are the
      // deep links most likely to rot unnoticed.
      const hrefs = await page
        .locator("a[href*='enquiry=']")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));

      for (const href of hrefs) {
        const value = new URL(href, "https://example.com").searchParams.get("enquiry");
        expect(known, `${path} links to ?enquiry=${value}`).toContain(value);
      }
    }
  });
});
