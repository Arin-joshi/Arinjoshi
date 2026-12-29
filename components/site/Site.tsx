"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { PROJECTS } from "@/constants";
import type { Project } from "@/types";
import { stage } from "@/lib/stage";
import { holdScreen } from "@/lib/screen";
import { scroller, scrollToAnchor } from "@/lib/scroller";
import Stage from "../scene/Stage";
import Backdrop from "./Backdrop";
import Hud from "./Hud";
import WarmUp from "./WarmUp";
import CaseStudy from "./CaseStudy";
import Intro from "../chapters/Intro";
import Face from "../chapters/Face";
import Career from "../chapters/Career";
import Paassly from "../chapters/Paassly";
import Laavo from "../chapters/Laavo";
import GyaniAstro from "../chapters/GyaniAstro";
import Games from "../chapters/Games";
import Work from "../chapters/Work";
import Skills from "../chapters/Skills";
import Contact from "../chapters/Contact";

export type OpenProject = (id: string) => void;

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export default function Site() {
  const root = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const [project, setProject] = useState<Project | null>(null);
  const open: OpenProject = useCallback((id) => setProject(PROJECTS.find((p) => p.id === id) ?? null), []);

  useEffect(() => {
    stage.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (stage.reduced) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
    scroller.lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    // Runs before the 3D frame, so text and scene always agree on the scroll position.
    gsap.ticker.add(tick, false, true);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, []);

  useGSAP(
    () => {
      const release = holdScreen();
      const q = gsap.utils.selector(root);
      const pinned = q<HTMLElement>(".ch-pinned");
      /** One scrubbed timeline per pinned chapter, measured in screen heights. */
      const film = (section: HTMLElement, scrub: number | true) => {
        const total = 0.85 + Number(section.dataset.length) - 1 - 0.03;
        const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: section, start: "top 85%", end: "bottom 103%", scrub } });
        return { tl, total, copy: section.querySelectorAll(".copy, [data-leave]") };
      };

      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        // Only transforms and opacity move here. The browser composites those without repainting,
        // which is what keeps lettering this large smooth.
        pinned.forEach((section) => {
          const { tl, total, copy } = film(section, 0.35);
          const letters = [...section.querySelectorAll<HTMLElement>("[data-letters]")].flatMap((el) => {
            const parts = el.children.length ? [...el.children] : [el];
            return SplitText.create(parts, { type: "chars", charsClass: "ltr", aria: el.closest("h1") ? "none" : "auto" }).chars;
          });
          if (letters.length && section.id !== "about") tl.fromTo(letters, { yPercent: 115 }, { yPercent: 0, duration: 0.6, stagger: { amount: 0.2 }, ease: "power3.out" }, 0);
          if (letters.length) tl.fromTo(letters, { yPercent: 0 }, { yPercent: -115, duration: 0.12, stagger: { amount: 0.05 }, ease: "power2.in", immediateRender: false }, total - 0.17);
          // The text goes just before its chapter starts to move, so it never slides under the
          // header. Any earlier and a scroll that stops there shows an empty screen.
          if (copy.length) tl.fromTo(copy, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -28, duration: 0.13, ease: "power1.in", immediateRender: false }, total - 0.13);
          tl.set({}, {}, total);
          // Each line waits until it is fully on the screen.
          const pin = section.querySelector<HTMLElement>(".pin")!;
          const room = (line: Element) => {
            const free = innerHeight - (line.getBoundingClientRect().bottom - Number(gsap.getProperty(line, "y")) - pin.getBoundingClientRect().top);
            return gsap.utils.clamp(0.5, 38, (free / innerHeight) * 100);
          };
          section.querySelectorAll(".copy").forEach((block) =>
            [...block.children].forEach((line, i) => {
              const rise = gsap.utils.clamp(6, 34, (room(line) / 100) * innerHeight);
              const arrive = gsap.from(line, { autoAlpha: 0, y: rise, duration: 0.9, delay: i * 0.07, ease: "expo.out", paused: true });
              // It arrives in its own time, but on the way back up it follows the scroll exactly.
              ScrollTrigger.create({
                trigger: section,
                start: () => `top ${room(line)}%`,
                end: "top top",
                onUpdate: (self) => (self.direction > 0 ? arrive.play() : arrive.pause().progress(Math.min(arrive.progress(), self.progress))),
              });
            })
          );
        });

        q("[data-rise]").forEach((el) => {
          const split = SplitText.create(el, { type: "words,chars", charsClass: "ltr", aria: "auto" });
          gsap.from(split.chars, { yPercent: 115, duration: 1.1, stagger: { amount: 0.28 }, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } });
        });
        // Screenshots tip up from lying flat, like picking a print off a table.
        q("[data-window]").forEach((frame) => {
          gsap.fromTo(frame, { rotateX: 34, scale: 0.86, y: 60, transformPerspective: 1400 }, { rotateX: 0, scale: 1, y: 0, ease: "power1.out", scrollTrigger: { trigger: frame.parentElement, start: "top 98%", end: "top 34%", scrub: 0.4 } });
        });
        gsap.from(q(".stack > div"), { opacity: 0, y: 32, "--draw": 0, duration: 1.1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: ".stack", start: "top 82%" } });
        gsap.from(q(".tools li"), { opacity: 0, y: 26, "--draw": 0, duration: 1.1, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: ".tools", start: "top 86%" } });
        q(".client > div").forEach((text) => gsap.from(text.children, { opacity: 0, y: 26, duration: 1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: text, start: "top 88%" } }));
        gsap.from(q(".learning > div"), { opacity: 0, y: 32, duration: 1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: ".learning", start: "top 86%" } });
        gsap.from(q(".follow .medals > li"), { scale: 0, y: 60, duration: 1.1, stagger: 0.07, ease: "expo.out", scrollTrigger: { trigger: ".follow", start: "top 84%" } });
        gsap.to(".guilloche", { rotation: 40, ease: "none", scrollTrigger: { trigger: "#face", start: "top bottom", end: "bottom top", scrub: 0.5 } });
        gsap.to(".hint", { autoAlpha: 0, scrollTrigger: { start: 40, end: 200, scrub: true } });
      });
      gsap.matchMedia().add("(prefers-reduced-motion: reduce)", () => {
        pinned.forEach((section) => {
          const { tl, total, copy } = film(section, true);
          if (copy.length) tl.fromTo(copy, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.13, immediateRender: false }, total - 0.13);
          tl.set({}, {}, total);
        });
      });

      // Screenshot that follows the pointer over the tools list.
      gsap.matchMedia().add("(hover: hover) and (min-width: 900px)", (context) => {
        const card = preview.current!;
        const image = card.querySelector("img")!;
        const x = gsap.quickTo(card, "x", { duration: 0.55, ease: "power3" });
        const y = gsap.quickTo(card, "y", { duration: 0.55, ease: "power3" });
        const tilt = gsap.quickTo(card, "rotation", { duration: 0.7, ease: "power3" });
        let scrolledAt = 0;
        let resting = 0;
        const hide = () => (card.dataset.on = "false");
        // Rows passing under a resting pointer must not open it, so scrolling puts it away.
        const scrolled = () => {
          scrolledAt = performance.now();
          hide();
        };
        // It hangs below the row it belongs to, or above when there is no room, so it never
        // covers the words you are reading.
        const move = (e: PointerEvent) => {
          if (performance.now() - scrolledAt < 140) return;
          const button = (e.target as HTMLElement).closest<HTMLElement>("[data-tool]");
          if (!button) return void hide();
          const row = button.getBoundingClientRect();
          const { offsetWidth: w, offsetHeight: h } = card;
          const left = gsap.utils.clamp(16, innerWidth - w - 16, e.clientX - w * 0.3);
          const top = row.bottom + 10 + h < innerHeight - 90 ? row.bottom + 10 : row.top - h - 10;
          if (card.dataset.on === "true") {
            x(left);
            y(top);
          } else {
            // It opens in place instead of flying in from where it was last.
            x(left, left);
            y(top, top);
          }
          // It leans with the movement and hangs straight again when the pointer rests.
          tilt(gsap.utils.clamp(-9, 9, e.movementX * 0.7));
          clearTimeout(resting);
          resting = window.setTimeout(() => tilt(0), 90);
          const src = button.dataset.tool!;
          if (!image.src.endsWith(src)) image.src = src;
          card.dataset.on = "true";
        };
        const list = root.current!.querySelector<HTMLElement>(".tools")!;
        list.addEventListener("pointermove", move);
        list.addEventListener("pointerleave", hide);
        addEventListener("scroll", scrolled, { passive: true });
        return () => {
          clearTimeout(resting);
          list.removeEventListener("pointermove", move);
          list.removeEventListener("pointerleave", hide);
          removeEventListener("scroll", scrolled);
        };
      });
      return release;
    },
    { scope: root }
  );

  return (
    <MotionConfig reducedMotion="user">
    <div ref={root} className="site">
      <a className="skip" href="#contact">Skip to contact</a>
      <Backdrop />
      <WarmUp />
      <Stage />
      <Hud />
      <main
        onClick={(e) => {
          const goto = (e.target as HTMLElement).closest<HTMLElement>("[data-goto]")?.dataset.goto;
          if (!goto) return;
          e.preventDefault();
          scrollToAnchor(goto);
        }}
      >
        <Intro />
        <Face />
        <Career />
        <Paassly onOpen={open} />
        <Laavo onOpen={open} />
        <GyaniAstro onOpen={open} />
        <Games onOpen={open} />
        <Work onOpen={open} />
        <Skills />
        <Contact />
      </main>
      <div ref={preview} className="tool-preview" aria-hidden="true">
        <img src="/work/jsx.webp" alt="" width={1600} height={1000} loading="lazy" />
      </div>
      <CaseStudy project={project} onClose={() => setProject(null)} />
    </div>
    </MotionConfig>
  );
}
