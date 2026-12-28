/**
 * Scroll reveal. ~20 lines, no library.
 *
 * The CSS owns the animation (a transition on opacity + transform); this only
 * flips an attribute. Under prefers-reduced-motion it does nothing: the
 * stylesheet already shows the content.
 */
export function initReveal(): void {
  const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
  if (nodes.length === 0) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    nodes.forEach((n) => n.setAttribute("data-revealed", ""));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-revealed", "");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.01 },
  );

  nodes.forEach((n) => observer.observe(n));
}
