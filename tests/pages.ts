import { navigation } from "../src/data/navigation";

/**
 * Every page the suite checks. Derived from the navigation so a new page is
 * scanned, heading-checked and screenshotted the moment it is linked. Add
 * pages that are not in the navigation (legal pages, landing pages) below.
 */
export const PAGES: { path: string; name: string }[] = [
  ...navigation.map((item) => ({
    path: item.href,
    name: item.href === "/" ? "home" : item.href.replace(/^\/|\/$/g, "").replace(/\//g, "-"),
  })),
  { path: "/404", name: "not-found" },
];

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
