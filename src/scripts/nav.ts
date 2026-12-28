/**
 * Mobile menu: open/close, focus management, Escape, scroll lock.
 *
 * `inert` on the closed panel keeps it out of the tab order without a
 * display:none that would kill the transition. The toggle stays reachable
 * while the panel is open, so the menu can always be closed by keyboard.
 */
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Keep in step with the 900px breakpoint in SiteHeader.astro. */
const DESKTOP = "(min-width: 900px)";

export function initNav(): void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const panel = document.querySelector<HTMLElement>("[data-menu-panel]");
  const label = document.querySelector<HTMLElement>("[data-menu-toggle-label]");
  if (!toggle || !panel) return;

  let open = false;

  const setOpen = (next: boolean) => {
    if (next === open) return;
    open = next;

    toggle.setAttribute("aria-expanded", String(open));
    if (label) label.textContent = open ? "Close" : "Menu";
    document.documentElement.style.overflow = open ? "hidden" : "";

    if (open) {
      panel.removeAttribute("inert");
      panel.setAttribute("data-open", "");
      panel.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    } else {
      panel.removeAttribute("data-open");
      // Move focus out BEFORE making the subtree inert, or it silently drops
      // to <body> and the keyboard user loses their place.
      if (panel.contains(document.activeElement)) toggle.focus();
      panel.setAttribute("inert", "");
    }
  };

  toggle.addEventListener("click", () => setOpen(!open));

  panel.addEventListener("click", (event) => {
    if ((event.target as HTMLElement).closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) setOpen(false);
  });

  // The panel is mobile-only. If the viewport grows past the breakpoint while
  // it is open, close it so focus cannot be stranded in a hidden panel.
  matchMedia(DESKTOP).addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}
