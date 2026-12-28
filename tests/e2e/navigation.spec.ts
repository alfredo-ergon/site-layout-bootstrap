import { test, expect } from "@playwright/test";
import { navigation } from "../../src/data/navigation";

test.describe("navigation", () => {
  test("every primary link resolves", async ({ request }) => {
    for (const item of navigation) {
      const response = await request.get(item.href);
      expect(response.status(), item.href).toBe(200);
    }
  });

  test("the current page is marked aria-current", async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) < 900, "desktop nav only");
    await page.goto("/contact");
    await expect(
      page.locator(".site-header__nav a[aria-current='page']"),
    ).toHaveAttribute("href", "/contact");
  });

  test("mobile menu: opens, traps nothing, closes on Escape, returns focus", async ({
    page,
    viewport,
  }) => {
    test.skip((viewport?.width ?? 0) >= 900, "no mobile menu above the nav breakpoint");
    await page.goto("/");

    const toggle = page.locator("[data-menu-toggle]");
    const panel = page.locator("#site-menu");

    await expect(panel).toHaveAttribute("inert", "");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel).not.toHaveAttribute("inert", "");
    // Focus moves into the panel, so a keyboard user starts where the links are.
    await expect(panel.locator("a").first()).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toHaveAttribute("inert", "");
    await expect(toggle).toBeFocused();
  });

  test("skip link moves focus to main", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link");
    await expect(skip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });

  test("an unknown URL is a real 404, not a soft one", async ({ request }) => {
    const response = await request.get("/this-page-does-not-exist");
    expect(response.status()).toBe(404);
  });
});
