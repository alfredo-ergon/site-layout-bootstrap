import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * Content collections whose schemas make fabrication a BUILD error.
 *
 * The pattern: any record that states a fact about the real world (a result,
 * an award, an appearance, a client, a press mention) requires the fields that
 * make it checkable, with no defaults, including a `source` URL. An entry
 * without a documented outcome and a source fails `astro check` instead of
 * rendering as a plausible blank.
 *
 * `records` is the example. Rename it, copy it, or delete it per site.
 */
const records = defineCollection({
  loader: glob({ base: "./src/content/records", pattern: "**/*.md" }),
  schema: z.object({
    title: z.string().min(1),
    date: z.date(),
    /** Who or what this record is about, as the source names it. */
    subject: z.string().min(1),
    /** Required on purpose: an undocumented claim is not publishable. */
    outcome: z.string().min(1),
    source: z.string().url(),
  }),
});

export const collections = { records };
