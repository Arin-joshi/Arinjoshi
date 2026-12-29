import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Many phone browsers resize the page when their address bar hides or shows. The chapters are
 * several screens long, so each would grow a little and everything below would slide away from
 * its animations. On touch screens the chapters are therefore measured once (--screen is one
 * hundredth of a screen) and only measured again when the phone is turned.
 */
export function holdScreen() {
  if (ScrollTrigger.isTouch !== 1) return () => {};
  const root = document.documentElement;
  let width = 0;
  let height = 0;
  let timer = 0;
  const measure = () => {
    const probe = document.createElement("div");
    probe.style.cssText = "position: absolute; height: 100svh; visibility: hidden";
    document.body.append(probe);
    root.style.setProperty("--screen", `${probe.offsetHeight / 100}px`);
    probe.remove();
    width = innerWidth;
    height = innerHeight;
  };
  const resized = () => {
    const turned = innerWidth !== width;
    // An open keyboard is not a new screen size.
    const typing = document.activeElement?.matches("input, textarea, select");
    if (turned || (!typing && Math.abs(innerHeight - height) > height * 0.25)) measure();
    // Lines the animations up with the new height, once scrolling has stopped.
    clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(true), 250);
  };
  measure();
  addEventListener("resize", resized);
  return () => {
    clearTimeout(timer);
    removeEventListener("resize", resized);
    root.style.removeProperty("--screen");
  };
}
