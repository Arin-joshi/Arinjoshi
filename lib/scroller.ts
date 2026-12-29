import Lenis, { type VirtualScrollData } from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { careerStops, damp } from "./motion";
import { stage } from "./stage";

/** The page's one smooth scroller. Null until the page has mounted, or with reduced motion. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

/** How long a pinned chapter's text takes to leave, in screens of scrolling. */
export const LEAVE = 0.3;

/** Speeds in screens per second: between two scenes, and while a scene plays its own part. */
const CRUISE = 0.8;
const PLAY = 0.55;
const BRAKE = 1.5;
/** How far a hard flick may run ahead of the page, in screens. This is what limits its speed. */
const AHEAD = { moving: 0.22, resting: 0.34 };
/** Seconds without input before the page finishes a move by itself. */
const PATIENCE = { wheel: 0.18, touch: 0.12, keys: 0.25 };
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

/** Drops a move the page was finishing by itself, because a jump is about to start. */
let letGo = () => {};

/** A stretch of scroll where the picture is complete, in pixels. It holds from `top`, but its scene has only played out at `from`. */
interface Rest {
  top: number;
  from: number;
  to: number;
}

function measureRests(): Rest[] {
  const rests: Rest[] = [];
  let flowing = false;
  document.querySelectorAll<HTMLElement>("[data-chapter]").forEach((section) => {
    const box = section.getBoundingClientRect();
    const top = box.top + scrollY;
    const pin = section.querySelector<HTMLElement>(":scope > .pin");
    if (!pin) {
      // From here on the page is read like any other, so nothing holds it.
      if (!flowing) rests.push({ top: top - innerHeight * 0.15, from: top - innerHeight * 0.15, to: Infinity });
      flowing = true;
      return;
    }
    flowing = false;
    const screen = pin.offsetHeight;
    const travel = box.height - screen;
    const end = travel - screen * (LEAVE - 0.02);
    const stops = section.dataset.chapter === "career" ? careerStops() : [[0, 1]];
    stops.forEach(([a, b]) => {
      const from = Math.max(a, Number(section.dataset.ready ?? 0));
      rests.push({ top: top + a * travel, from: top + from * travel, to: top + Math.min(b * travel, end) });
    });
  });
  return rests;
}

/**
 * Starts smooth scrolling with one even pace. Every wheel and trackpad covers a scene in about the
 * same number of steps, a hard flick cannot skip one, and a scroll that stops between two scenes
 * carries on to the next complete picture by itself. Any new input takes over at once.
 */
export function startScroller() {
  let rests: Rest[] = [];
  let hand: keyof typeof PATIENCE | null = null;
  let held = false;
  let way = 0;
  let touchedAt = 0;
  let speed = 0;
  let gliding = false;
  let last = scrollY;

  const now = () => performance.now() / 1000;
  const input = (by: typeof hand, direction = 0) => {
    // A step the same way rides along with a glide instead of starting it over.
    if (by !== hand || direction !== way) gliding = false;
    hand = by;
    way = direction;
    touchedAt = now();
  };

  const wheel = (data: VirtualScrollData) => {
    const event = data.event;
    if (!("deltaMode" in event) || event.ctrlKey || !data.deltaY) return true;
    // Firefox counts lines, about half of what other browsers send for the same step.
    const step = data.deltaY * (event.deltaMode === 1 ? 2 : 1) * Math.min(1.5, Math.max(0.8, innerHeight / 820));
    const direction = Math.sign(step);
    const y = lenis.animatedScroll;
    const resting = rests.some((r) => y >= r.top && y <= r.to);
    const room = innerHeight * (resting ? AHEAD.resting : AHEAD.moving) - (lenis.targetScroll - y) * direction;
    // Never exactly zero, or the browser would do its own scrolling instead.
    data.deltaY = direction * Math.max(0.01, Math.min(Math.abs(step), room));
    held = false;
    // The last whisper of a trackpad flick is not a hand on the page any more.
    if (Math.abs(step) > 3 || hand !== "wheel") input("wheel", direction);
    return true;
  };

  const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, virtualScroll: wheel });
  scroller.lenis = lenis;
  lenis.on("scroll", ScrollTrigger.update);

  /** Where a scroll that stopped at `y` should end up. Null when it can stay. */
  const destination = (y: number) => {
    if (rests.some((r) => y >= (way > 0 ? r.from : r.top) - 1 && y <= r.to + 1)) return null;
    if (way > 0) return rests.find((r) => r.from > y)?.from ?? null;
    return rests.findLast((r) => r.to < y)?.to ?? null;
  };

  /** A phone's keyboard moves the page to show the field, which must then stay where it is. */
  const typing = () => {
    const field = document.activeElement;
    if (!field?.matches("input, textarea, select")) return false;
    const { top, bottom } = field.getBoundingClientRect();
    return bottom > 0 && top < innerHeight;
  };

  const glide = (dt: number) => {
    const moved = scrollY - last;
    last = scrollY;
    // Lenis can miss a jump the browser makes itself, such as "Skip to contact", and would pull the page back.
    if (lenis.isScrolling !== "native" && Math.abs(last - lenis.animatedScroll) > 4) {
      lenis.scrollTo(last, { immediate: true, force: true });
      letGo();
    }
    if (lenis.isStopped) hand = null;
    if (!hand || held) return;
    // Phones and keys scroll the page themselves, so there the page's own movement is the input.
    if (hand !== "wheel" && !gliding && Math.abs(moved) > 0.5) {
      way = Math.sign(moved);
      touchedAt = now();
    }
    if (!way || (!gliding && now() - touchedAt < PATIENCE[hand])) return;
    const y = lenis.targetScroll;
    const goal = (visualViewport?.scale ?? 1) > 1.05 || (hand === "touch" && typing()) ? null : destination(y);
    if (goal === null) {
      hand = null;
      gliding = false;
      return;
    }
    const inScene = rests.some((r) => y >= r.top && y < r.from);
    const top = (inScene ? PLAY : CRUISE) * innerHeight;
    // Takes over at the speed the page already has, so the change of hands cannot be felt.
    if (!gliding) speed = Math.min(top, Math.max(0, (y - lenis.animatedScroll) * way * 6));
    gliding = true;
    speed += (top - speed) * damp(5, dt);
    const left = Math.abs(goal - y);
    const step = Math.min(speed, Math.sqrt(2 * BRAKE * innerHeight * left)) * dt;
    lenis.scrollTo(left - step < 1 ? goal : y + way * step, { programmatic: false, lerp: 0.1 });
  };

  const touchStart = () => {
    // A finger on the glass stops the page where it is.
    if (gliding) lenis.scrollTo(lenis.animatedScroll, { immediate: true });
    letGo();
    held = true;
    input("touch");
  };
  const touchEnd = (e: TouchEvent) => {
    if (e.touches.length) return;
    held = false;
    touchedAt = now();
  };
  const keyDown = (e: KeyboardEvent) => {
    if (SCROLL_KEYS.includes(e.key) && !(e.target as Element).closest?.("input, textarea, select, button")) input("keys");
  };
  // Dragging the scroll bar or the coin.
  const pressed = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    held = true;
    if (!gliding) hand = null;
  };
  const released = (e: PointerEvent) => {
    if (e.pointerType !== "touch") held = false;
  };
  const measure = () => void (rests = measureRests());

  measure();
  ScrollTrigger.addEventListener("refresh", measure);
  const listeners = new AbortController();
  const quiet = { passive: true, capture: true, signal: listeners.signal };
  addEventListener("touchstart", touchStart, quiet);
  addEventListener("touchend", touchEnd, quiet);
  addEventListener("touchcancel", touchEnd, quiet);
  addEventListener("keydown", keyDown, quiet);
  addEventListener("pointerdown", pressed, quiet);
  addEventListener("pointerup", released, quiet);
  addEventListener("pointercancel", released, quiet);
  letGo = () => {
    hand = null;
    gliding = false;
  };

  return {
    /** Call once per frame, before anything that reads the scroll position. */
    tick(time: number, delta: number) {
      glide(Math.min(0.05, delta / 1000));
      lenis.raf(time * 1000);
    },
    stop() {
      listeners.abort();
      ScrollTrigger.removeEventListener("refresh", measure);
      lenis.destroy();
      scroller.lenis = null;
      letGo = () => {};
    },
  };
}

export function scrollToAnchor(anchor: string) {
  const el = document.getElementById(anchor);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY;
  letGo();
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
