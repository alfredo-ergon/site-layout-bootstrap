import { test } from "@playwright/test";
import { PAGES } from "../pages";

/**
 * Screenshots for human review, not pixel assertions. Composition, crops and
 * type can only be judged by looking.
 *
 * Motion is deliberately NOT reduced. Parallax and zooms change the live
 * crop; shooting with reduced motion photographs a composition no visitor
 * sees (that is how a cropped head once shipped). Reveals are forced to
 * their end state by scrolling through the page first.
 *
 * The short pass matters: a laptop with browser chrome is ~700px tall, and
 * full-bleed bands crop harder there than in a 900px test viewport.
 */
for (const { path, name } of PAGES) {
  test(`screenshot: ${name}`, async ({ page }, testInfo) => {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
        window.scrollTo(0, y);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(700);

    const project = testInfo.project.name;
    await page.screenshot({ path: `tests/screenshots/${name}-${project}.png`, fullPage: true });

    const viewport = page.viewportSize();
    if (!viewport || viewport.width < 1024) return;
    await page.setViewportSize({ width: viewport.width, height: 700 });
    await page.screenshot({ path: `tests/screenshots/${name}-${project}-short.png` });
  });
}
