import type Lenis from "lenis";
import { stage } from "./stage";

/** The page's one smooth scroller. Null until the page has mounted, or with reduced motion. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export function scrollToAnchor(anchor: string) {
  const el = document.getElementById(anchor);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  if (scroller.lenis) scroller.lenis.scrollTo(top, { duration: 1.5, force: true });
  else window.scrollTo({ top, behavior: stage.reduced ? "auto" : "smooth" });
  // Keyboard and screen-reader users continue from the chapter they jumped to.
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  history.replaceState(null, "", `#${anchor}`);
}

export function lockScroll(locked: boolean) {
  if (locked) scroller.lenis?.stop();
  else scroller.lenis?.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}
