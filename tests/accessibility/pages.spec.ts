import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PAGES, WCAG_TAGS } from "../pages";

for (const { path, name } of PAGES) {
  test(`${name}: no WCAG 2.2 AA violations`, async ({ page }) => {
    // BEFORE goto. Switching after load does not stop reveal transitions
    // already running, and axe then reads text caught mid-fade as a contrast
    // failure, intermittently.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    // Print the detail so a failure is actionable, not just a count.
    if (results.violations.length > 0) {
      console.log(name, JSON.stringify(results.violations, null, 2));
    }
    expect(results.violations).toEqual([]);
  });

  test(`${name}: exactly one h1 and no skipped heading levels`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("h1")).toHaveCount(1);

    const levels = await page.$$eval("h1,h2,h3,h4,h5,h6", (nodes) =>
      nodes.map((n) => Number(n.tagName[1])),
    );
    for (let i = 1; i < levels.length; i += 1) {
      expect(
        levels[i] - levels[i - 1],
        `heading jumped from h${levels[i - 1]} to h${levels[i]}`,
      ).toBeLessThanOrEqual(1);
    }
  });

  test(`${name}: every image carries an alt attribute`, async ({ page }) => {
    await page.goto(path);
    const missing = await page.$$eval("img", (imgs) =>
      imgs.filter((i) => !i.hasAttribute("alt")).map((i) => i.getAttribute("src") ?? "?"),
    );
    expect(missing).toEqual([]);
  });

  test(`${name}: no horizontal overflow`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test(`${name}: every visible target meets 44px (WCAG 2.5.8 with margin)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);

    const undersized = await page.$$eval("a, button, input[type=radio] + label", (els) =>
      els
        .filter((el) => {
          const style = getComputedStyle(el);
          if (style.visibility === "hidden" || style.display === "none") return false;
          if (el.closest("[inert]")) return false;
          // Inline links inside running text are exempt under 2.5.8.
          if (el.tagName === "A" && el.closest("p") && style.display === "inline") return false;
          const box = el.getBoundingClientRect();
          return box.width > 0 && box.height > 0 && (box.height < 44 || box.width < 24);
        })
        .map((el) => {
          const box = el.getBoundingClientRect();
          return `${(el.textContent ?? "").trim().slice(0, 40)} -> ${Math.round(box.width)}x${Math.round(box.height)}`;
        }),
    );
    expect(undersized).toEqual([]);
  });
}

test("no WCAG violations with the mobile menu open", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) >= 900, "no mobile menu above the nav breakpoint");

  // The closed panel is inert, so the page scans above never reach inside it.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("[data-menu-toggle]").click();
  await expect(page.locator("#site-menu")).not.toHaveAttribute("inert", "");

  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  if (results.violations.length > 0) {
    console.log(JSON.stringify(results.violations, null, 2));
  }
  expect(results.violations).toEqual([]);
});

test("content is visible without JavaScript", async ({ browser }) => {
  // [data-reveal] starts at opacity 0. If the script never runs, the no-js
  // class must keep it visible rather than strand the page blank.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  const hidden = await page.$$eval("[data-reveal]", (nodes) =>
    nodes.filter((n) => getComputedStyle(n).opacity === "0").length,
  );
  expect(hidden).toBe(0);
  await context.close();
});
