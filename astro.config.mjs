import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // KICKOFF: the production origin. Must match `site.url` in src/data/site.ts.
  // Canonical URLs and og:url are built from it, so preview deployments always
  // advertise production and can never be indexed in its place.
  site: "https://example.com",
  output: "static",
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  image: {
    responsiveStyles: true,
    layout: "constrained",
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
