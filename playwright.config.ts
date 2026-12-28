import { defineConfig } from "@playwright/test";

/**
 * Five viewports, each its own project, so a regression at 390px cannot hide
 * behind a passing 1440px run.
 */
const VIEWPORTS = {
  "mobile-390": { width: 390, height: 844 },
  "tablet-768": { width: 768, height: 1024 },
  "laptop-1024": { width: 1024, height: 768 },
  "desktop-1440": { width: 1440, height: 900 },
  "wide-1920": { width: 1920, height: 1080 },
} as const;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4325",
    trace: "on-first-retry",
    // Deterministic screenshots: no device-pixel-ratio surprises between machines.
    deviceScaleFactor: 1,
    launchOptions: {
      /* The autoplay policy a real visitor has. Playwright's default Chromium
         is more permissive, which lets a broken video facade pass here and
         still need two clicks on the deployed site. */
      args: ["--autoplay-policy=document-user-activation-required"],
    },
  },
  webServer: {
    // 4325, not astro dev's 4321: the two collide, and whoever clears the port
    // kills a dev server someone was using. Its own port costs nothing.
    command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4325",
    url: "http://127.0.0.1:4325",
    // Never reuse. Attaching to an already-running server would test a stale
    // build and report it green. Failing loudly on a busy port is correct.
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: Object.entries(VIEWPORTS).map(([name, viewport]) => ({
    name,
    use: { browserName: "chromium" as const, viewport, isMobile: false },
  })),
});
